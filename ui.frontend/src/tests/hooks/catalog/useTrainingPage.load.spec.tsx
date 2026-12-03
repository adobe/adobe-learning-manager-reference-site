/*
Copyright 2021 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
/**
 * useTrainingPage — loading / derivation side: getTrainingInstance success path,
 * the player-state / summary / breadcrumb / enrollable effects and the derived values
 * the hook returns. Shared boundary mocks live in useTrainingPage.testUtils.tsx.
 */
import {
  API_URL,
  linkInstances,
  makeCourse,
  makeLP,
  almObject,
  flush,
  mocks,
  renderTrainingPageHook,
  routeAjax,
  setupDefaultMocks,
} from './useTrainingPage.testUtils';
import {
  ADMIN_ENROLL,
  CERTIFICATION,
  COMPLETED,
  COURSE,
  DEFAULT_INCLUDE_LO_OVERVIEW,
  LEARNING_PROGRAM,
  PERSONALIZED_PATH,
  PREVIOUS_BREADCRUMB_PATH,
  RETIRED,
  WAITING,
} from '@utils/constants';

describe('useTrainingPage — loading and derived state', () => {
  beforeEach(() => {
    setupDefaultMocks();
  });

  describe('getTrainingInstance success path', () => {
    it('loadsTheTrainingAndSelectsTheDefaultInstance', async () => {
      const response = makeCourse();
      mocks.getTraining.mockResolvedValue(response);

      const { result, unmount } = renderTrainingPageHook('course:1');
      expect(result.current.isLoading).toBe(true);
      await flush();

      expect(result.current.isLoading).toBe(false);
      expect(result.current.errorCode).toBe('');
      expect(result.current.trainingInstance).toBe(response.instances[0]);
      expect(result.current.training).toBe(response);
      unmount();
    });

    it('selectsTheInstanceMatchingTheInstanceIdArgument', async () => {
      mocks.getTraining.mockResolvedValue(makeCourse());

      const { result, unmount } = renderTrainingPageHook('course:1', { instanceId: 'course:1_2' });
      await flush();

      expect(result.current.trainingInstance.id).toBe('course:1_2');
      unmount();
    });

    it('requestsTheTrainingWithTheDefaultIncludeAndCacheParams', async () => {
      mocks.getTraining.mockResolvedValue(makeCourse());

      const { unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      expect(mocks.getTraining).toHaveBeenCalledWith('course:1', {
        include: DEFAULT_INCLUDE_LO_OVERVIEW,
        useCache: true,
        'filter.ignoreEnhancedLP': false,
      });
      unmount();
    });

    it('requestsTheTrainingWithTheCallersIncludeWhenProvided', async () => {
      mocks.getTraining.mockResolvedValue(makeCourse());

      const { unmount } = renderTrainingPageHook('course:1', { params: { include: 'custom.inc' } });
      await flush();

      expect(mocks.getTraining).toHaveBeenCalledWith('course:1', {
        include: 'custom.inc',
        useCache: true,
        'filter.ignoreEnhancedLP': false,
      });
      unmount();
    });

    it.each([
      ['neither flag', {}, false, false],
      ['only module preview', { enableModulePreview: true }, true, false],
      ['only flexLP validations', { flexLPValidationsEnabled: true }, false, true],
      [
        'both flags',
        { enableModulePreview: true, flexLPValidationsEnabled: true },
        true,
        true,
      ],
    ])(
      'derivesThePreviewAndFlexLPFlagsFromTheAccount_%s',
      async (_label, account, expectedPreview, expectedFlex) => {
        mocks.getALMAccount.mockResolvedValue(account);
        mocks.getTraining.mockResolvedValue(makeCourse());

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(result.current.isPreviewEnabled).toBe(expectedPreview);
        expect(result.current.isFlexLPValidationEnabled).toBe(expectedFlex);
        unmount();
      }
    );

    it('keepsLoadingWhenTheApiReturnsNoTraining', async () => {
      mocks.getTraining.mockResolvedValue(undefined);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.isLoading).toBe(true);
      expect(result.current.errorCode).toBe('');
      expect(result.current.trainingInstance).toEqual({});
      unmount();
    });

    it('exposesTheErrorStatusAndEmptyInstanceWhenLoadingFails', async () => {
      mocks.getALMAccount.mockResolvedValue({
        enableModulePreview: true,
        flexLPValidationsEnabled: true,
      });
      mocks.getTraining.mockRejectedValue({ status: 403 });

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.errorCode).toBe(403);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.trainingInstance).toEqual({});
      expect(result.current.isPreviewEnabled).toBe(false);
      expect(result.current.isFlexLPValidationEnabled).toBe(false);
      expect(result.current.courseInstanceMap).toEqual({});
      unmount();
    });

    describe('personalized path', () => {
      it('wrapsTheLoInAnInstanceWithoutFilteringOrReadingAccountFlags', async () => {
        const response = { id: 'personalizedPath:1', loType: PERSONALIZED_PATH };
        mocks.getALMAccount.mockResolvedValue({
          enableModulePreview: true,
          flexLPValidationsEnabled: true,
        });
        mocks.getTraining.mockResolvedValue(response);

        const { result, unmount } = renderTrainingPageHook('personalizedPath:1');
        await flush();

        expect(result.current.isLoading).toBe(false);
        expect(result.current.errorCode).toBe('');
        expect(result.current.trainingInstance).toEqual({ learningObject: response });
        expect(result.current.training).toBe(response);
        expect(result.current.isPreviewEnabled).toBe(false);
        expect(result.current.isFlexLPValidationEnabled).toBe(false);
        expect(result.current.courseInstanceMap).toEqual({});
        expect(mocks.apiFetchCourseInstanceMapping).not.toHaveBeenCalled();
        unmount();
      });
    });

    describe('admin-enroll without enrollment', () => {
      const adminEnrolled = (extra: any = {}) =>
        makeCourse({ enrollmentType: ADMIN_ENROLL, ...extra });

      it('alertsAndNavigatesToTheCatalogWithoutLoadingTheTraining', async () => {
        mocks.getTraining.mockResolvedValue(adminEnrolled());

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(mocks.almAlert).toHaveBeenCalledWith(
          true,
          'alm.no.permission.error.text.course',
          'error'
        );
        expect(almObject.navigateToCatalogPage).toHaveBeenCalledWith({ timeOut: 300 });
        expect(result.current.isLoading).toBe(true);
        expect(result.current.trainingInstance).toEqual({});
        unmount();
      });

      it('usesTheLoTypeSpecificMessage', async () => {
        mocks.getTraining.mockResolvedValue(
          adminEnrolled({ id: 'certification:9', loType: CERTIFICATION })
        );

        const { unmount } = renderTrainingPageHook('certification:9');
        await flush();

        expect(mocks.almAlert).toHaveBeenCalledWith(
          true,
          'alm.no.permission.error.text.cert',
          'error'
        );
        unmount();
      });

      it('doesNothingWhenTheTrainingIdHasNoKnownLoType', async () => {
        mocks.getTraining.mockResolvedValue(adminEnrolled());

        const { result, unmount } = renderTrainingPageHook('unknown:1');
        await flush();

        expect(mocks.almAlert).not.toHaveBeenCalled();
        expect(almObject.navigateToCatalogPage).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(true);
        unmount();
      });

      it('doesNotNavigateWhenTheTrainingEnrollmentExists', async () => {
        const enrollment = { id: 'enr1', state: 'ENROLLED', loInstance: { id: 'course:1_1' } };
        mocks.getTraining.mockResolvedValue(adminEnrolled({ enrollment }));

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(almObject.navigateToCatalogPage).not.toHaveBeenCalled();
        expect(mocks.almAlert).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
        unmount();
      });

      it('doesNotNavigateForOtherEnrollmentTypesWithoutEnrollment', async () => {
        mocks.getTraining.mockResolvedValue(makeCourse({ enrollmentType: 'Self' }));

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(almObject.navigateToCatalogPage).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
        unmount();
      });
    });

    describe('course instance mapping', () => {
      it('buildsTheCourseInstanceMapForAnUnenrolledLearningProgram', async () => {
        mocks.getTraining.mockResolvedValue(makeLP());
        mocks.apiFetchCourseInstanceMapping.mockResolvedValue({
          learningObjectInstance: { subLoInstances: [{ id: 'course:10_5' }] },
        });

        const { result, unmount } = renderTrainingPageHook('learningProgram:1');
        await flush();

        expect(mocks.apiFetchCourseInstanceMapping).toHaveBeenCalledWith(
          expect.objectContaining({ id: 'learningProgram:1' }),
          'learningProgram:1_1'
        );
        expect(result.current.courseInstanceMap).toEqual({ 'course:10': 'course:10_5' });
        unmount();
      });

      it('skipsTheMappingForAnEnrolledLearningProgram', async () => {
        const enrollment = { id: 'enr1', loInstance: { id: 'learningProgram:1_1' } };
        mocks.getTraining.mockResolvedValue(makeLP({ enrollment }));

        const { result, unmount } = renderTrainingPageHook('learningProgram:1');
        await flush();

        expect(mocks.apiFetchCourseInstanceMapping).not.toHaveBeenCalled();
        expect(result.current.courseInstanceMap).toEqual({});
        unmount();
      });

      it('skipsTheMappingForACourse', async () => {
        mocks.getTraining.mockResolvedValue(makeCourse());

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(mocks.apiFetchCourseInstanceMapping).not.toHaveBeenCalled();
        expect(result.current.courseInstanceMap).toEqual({});
        unmount();
      });
    });

    describe('offline cache', () => {
      const cached = makeCourse();

      it('servesTheCachedTrainingWithoutCallingTheApiWhenOffline', async () => {
        mocks.getALMAccount.mockResolvedValue({
          enableModulePreview: true,
          flexLPValidationsEnabled: true,
        });
        mocks.getTraining.mockResolvedValue(makeCourse({ instances: [{ id: 'api_1', isDefault: true }] }));

        const { result, unmount } = renderTrainingPageHook('course:1', {
          isOnline: false,
          offlineTrainings: [cached],
        });
        await flush();

        expect(mocks.getTraining).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(false);
        expect(result.current.errorCode).toBe('');
        expect(result.current.trainingInstance).toBe(cached.instances[0]);
        expect(result.current.courseInstanceMap).toEqual({});
        expect(result.current.isPreviewEnabled).toBe(false);
        expect(result.current.isFlexLPValidationEnabled).toBe(false);
        unmount();
      });

      it('picksTheCachedInstanceMatchingTheInstanceId', async () => {
        const { result, unmount } = renderTrainingPageHook('course:1', {
          instanceId: 'course:1_2',
          isOnline: false,
          offlineTrainings: [cached],
        });
        await flush();

        expect(result.current.trainingInstance).toBe(cached.instances[1]);
        unmount();
      });

      it('buildsTheCourseInstanceMapForACachedUnenrolledLearningProgram', async () => {
        const cachedLP = makeLP();
        mocks.apiFetchCourseInstanceMapping.mockResolvedValue({
          learningObjectInstance: { subLoInstances: [{ id: 'course:10_5' }] },
        });

        const { result, unmount } = renderTrainingPageHook('learningProgram:1', {
          isOnline: false,
          offlineTrainings: [cachedLP],
        });
        await flush();

        expect(mocks.getTraining).not.toHaveBeenCalled();
        expect(result.current.courseInstanceMap).toEqual({ 'course:10': 'course:10_5' });
        unmount();
      });

      it('fallsBackToTheApiWhenOfflineAndTheTrainingIsNotCached', async () => {
        mocks.getTraining.mockResolvedValue(makeCourse());

        const { result, unmount } = renderTrainingPageHook('course:1', {
          isOnline: false,
          offlineTrainings: [makeCourse({ id: 'course:other' })],
        });
        await flush();

        expect(mocks.getTraining).toHaveBeenCalledTimes(1);
        expect(result.current.trainingInstance.id).toBe('course:1_1');
        unmount();
      });

      it('usesTheApiWhenOnlineEvenIfTheTrainingIsCached', async () => {
        mocks.getTraining.mockResolvedValue(makeCourse({ instances: [{ id: 'api_1', isDefault: true }] }));

        const { result, unmount } = renderTrainingPageHook('course:1', {
          isOnline: true,
          offlineTrainings: [cached],
        });
        await flush();

        expect(mocks.getTraining).toHaveBeenCalledTimes(1);
        expect(result.current.trainingInstance.id).toBe('api_1');
        unmount();
      });
    });

    describe('when the load is triggered', () => {
      it('doesNotLoadWithoutATrainingId', async () => {
        const { result, unmount } = renderTrainingPageHook('');
        await flush();

        expect(mocks.getTraining).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(true);
        unmount();
      });

      it('doesNotLoadWhenLoCallsAreSkipped', async () => {
        mocks.getTraining.mockResolvedValue(makeCourse());

        const { result, unmount } = renderTrainingPageHook('course:1', { shouldSkipLOCalls: true });
        await flush();

        expect(mocks.getTraining).not.toHaveBeenCalled();
        expect(result.current.isLoading).toBe(true);
        unmount();
      });

      it('reloadsWhenTheInstanceIdChanges', async () => {
        mocks.getTraining.mockResolvedValue(makeCourse());
        const { result, rerender, unmount } = renderTrainingPageHook('course:1');
        await flush();
        expect(result.current.trainingInstance.id).toBe('course:1_1');

        await rerender({ instanceId: 'course:1_2' });

        expect(mocks.getTraining).toHaveBeenCalledTimes(2);
        expect(result.current.trainingInstance.id).toBe('course:1_2');
        unmount();
      });

      it('reloadsWhenTheIncludeParamChanges', async () => {
        mocks.getTraining.mockResolvedValue(makeCourse());
        const { rerender, unmount } = renderTrainingPageHook('course:1');
        await flush();

        await rerender({ params: { include: 'other.inc' } });

        expect(mocks.getTraining).toHaveBeenCalledTimes(2);
        expect(mocks.getTraining).toHaveBeenLastCalledWith(
          'course:1',
          expect.objectContaining({ include: 'other.inc' })
        );
        unmount();
      });

      it('switchesToTheCachedTrainingWhenTheAppGoesOffline', async () => {
        const offlineCopy = makeCourse({ instances: [{ id: 'cached_1', isDefault: true }] });
        const offlineTrainings = [offlineCopy];
        mocks.getTraining.mockResolvedValue(makeCourse());
        const { result, setStoreState, unmount } = renderTrainingPageHook('course:1', {
          isOnline: true,
          offlineTrainings,
        });
        await flush();
        expect(result.current.trainingInstance.id).toBe('course:1_1');

        await setStoreState(false, offlineTrainings);

        expect(result.current.trainingInstance.id).toBe('cached_1');
        expect(mocks.getTraining).toHaveBeenCalledTimes(1);
        unmount();
      });

      it('picksUpTheCachedTrainingWhenTheOfflineCacheArrivesWhileOffline', async () => {
        const offlineCopy = makeCourse({ instances: [{ id: 'cached_1', isDefault: true }] });
        mocks.getTraining.mockResolvedValue(makeCourse());
        const { result, setStoreState, unmount } = renderTrainingPageHook('course:1', {
          isOnline: false,
          offlineTrainings: [],
        });
        await flush();
        expect(result.current.trainingInstance.id).toBe('course:1_1');

        await setStoreState(false, [offlineCopy]);

        expect(result.current.trainingInstance.id).toBe('cached_1');
        unmount();
      });
    });
  });

  describe('player-state effect', () => {
    const enrolledCourse = (state = 'STARTED', extra: any = {}) =>
      makeCourse({
        instances: [
          { id: 'course:1_1', isDefault: true, enrollment: { id: 'enr1', state } },
          { id: 'course:1_2', enrollment: { id: 'enr2', state } },
        ],
        ...extra,
      });
    const PLAYER_STATE_URL = `${API_URL}/users/user1/playerLOState`;
    const playerStateCalls = () =>
      mocks.ajax.mock.calls.map(c => c[0]).filter(c => c.url.includes('playerLOState'));

    it('readsTheLastPlayingResourceForAnEnrolledCourse', async () => {
      mocks.getTraining.mockResolvedValue(enrolledCourse());
      routeAjax([['playerLOState', () => '{"lastPlayingLoResourceId":"res1"}']]);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(playerStateCalls()).toEqual([
        { url: `${PLAYER_STATE_URL}?loId=course:1&loInstanceId=course:1_1`, method: 'GET' },
      ]);
      expect(result.current.lastPlayingLoResourceId).toBe('res1');
      expect(result.current.lastPlayingCourseId).toBe('');
      unmount();
    });

    it('usesTheInstanceIdArgumentForTheRequestedInstance', async () => {
      mocks.getTraining.mockResolvedValue(enrolledCourse());
      routeAjax([['playerLOState', () => '{"lastPlayingLoResourceId":"res2"}']]);

      const { result, unmount } = renderTrainingPageHook('course:1', { instanceId: 'course:1_2' });
      await flush();

      expect(playerStateCalls()).toEqual([
        { url: `${PLAYER_STATE_URL}?loId=course:1&loInstanceId=course:1_2`, method: 'GET' },
      ]);
      expect(result.current.lastPlayingLoResourceId).toBe('res2');
      unmount();
    });

    it('ignoresAnAnswerThatIsNotAJsonString', async () => {
      mocks.getTraining.mockResolvedValue(enrolledCourse());
      routeAjax([['playerLOState', () => undefined]]);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(playerStateCalls()).toHaveLength(1);
      expect(result.current.lastPlayingLoResourceId).toBe('');
      unmount();
    });

    it('survivesAFailingPlayerStateRequest', async () => {
      mocks.getTraining.mockResolvedValue(enrolledCourse());
      routeAjax([
        [
          'playerLOState',
          () => {
            throw new Error('boom');
          },
        ],
      ]);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.lastPlayingLoResourceId).toBe('');
      expect(result.current.isLoading).toBe(false);
      unmount();
    });

    it('followsTheLastPlayingCourseOfAnEnrolledLearningProgram', async () => {
      const lp = makeLP({
        instances: [
          {
            id: 'learningProgram:1_1',
            isDefault: true,
            enrollment: { id: 'enrLp', state: 'STARTED' },
          },
        ],
      });
      mocks.getTraining.mockResolvedValue(lp);
      mocks.findPrimaryEnrolledInstance.mockReturnValue('course:123_7');
      routeAjax([
        [
          'loId=learningProgram:1',
          () => '{"lastPlayingCourse":"123","lastPlayingLoResourceId":"ignored"}',
        ],
        ['loId=course:123', () => '{"lastPlayingLoResourceId":"resChild"}'],
      ]);

      const { result, unmount } = renderTrainingPageHook('learningProgram:1');
      await flush();

      expect(mocks.findPrimaryEnrolledInstance).toHaveBeenCalledWith(lp, 'course:123');
      expect(playerStateCalls()).toEqual([
        {
          url: `${PLAYER_STATE_URL}?loId=learningProgram:1&loInstanceId=learningProgram:1_1`,
          method: 'GET',
        },
        {
          url: `${PLAYER_STATE_URL}?loId=course:123&loInstanceId=course:123_7`,
          method: 'GET',
        },
      ]);
      expect(result.current.lastPlayingCourseId).toBe('course:123');
      expect(result.current.lastPlayingCourseInstanceId).toBe('course:123_7');
      expect(result.current.lastPlayingLoResourceId).toBe('resChild');
      unmount();
    });

    it('doesNotRecurseWhenNoEnrolledInstanceExistsForTheLastPlayingCourse', async () => {
      const lp = makeLP({
        instances: [
          {
            id: 'learningProgram:1_1',
            isDefault: true,
            enrollment: { id: 'enrLp', state: 'STARTED' },
          },
        ],
      });
      mocks.getTraining.mockResolvedValue(lp);
      mocks.findPrimaryEnrolledInstance.mockReturnValue(undefined);
      routeAjax([['playerLOState', () => '{"lastPlayingCourse":"123"}']]);

      const { result, unmount } = renderTrainingPageHook('learningProgram:1');
      await flush();

      expect(playerStateCalls()).toHaveLength(1);
      expect(result.current.lastPlayingCourseId).toBe('course:123');
      expect(result.current.lastPlayingCourseInstanceId).toBe('');
      unmount();
    });

    it('ignoresLastPlayingCourseForACourse', async () => {
      mocks.getTraining.mockResolvedValue(enrolledCourse());
      routeAjax([['playerLOState', () => '{"lastPlayingCourse":"123"}']]);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.lastPlayingCourseId).toBe('');
      expect(playerStateCalls()).toHaveLength(1);
      unmount();
    });

    it('doesNotSetLastPlayingCourseWhenTheLearningProgramResponseHasNone', async () => {
      const lp = makeLP({
        instances: [
          {
            id: 'learningProgram:1_1',
            isDefault: true,
            enrollment: { id: 'enrLp', state: 'STARTED' },
          },
        ],
      });
      mocks.getTraining.mockResolvedValue(lp);
      routeAjax([['playerLOState', () => '{"lastPlayingLoResourceId":"x"}']]);

      const { result, unmount } = renderTrainingPageHook('learningProgram:1');
      await flush();

      expect(result.current.lastPlayingCourseId).toBe('');
      expect(result.current.lastPlayingLoResourceId).toBe('');
      expect(mocks.findPrimaryEnrolledInstance).not.toHaveBeenCalled();
      unmount();
    });

    it('usesThePrimaryEnrollmentInstanceForAnLpWhoseInstanceCarriesNoEnrollment', async () => {
      const lp = makeLP({
        enrollment: { id: 'enrPrimary', loInstance: { id: 'learningProgram:1_9' } },
      });
      lp.enrollment.loInstance.learningObject = lp;
      mocks.getTraining.mockResolvedValue(lp);
      routeAjax([['playerLOState', () => '{"lastPlayingLoResourceId":"x"}']]);

      const { unmount } = renderTrainingPageHook('learningProgram:1');
      await flush();

      expect(playerStateCalls()).toEqual([
        {
          url: `${PLAYER_STATE_URL}?loId=learningProgram:1&loInstanceId=learningProgram:1_9`,
          method: 'GET',
        },
      ]);
      unmount();
    });

    it('doesNotReadPlayerStateForACourseWhoseOnlyEnrollmentIsOnTheTraining', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({ enrollment: { id: 'enr1', loInstance: { id: 'course:1_1' } } })
      );

      const { unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(playerStateCalls()).toHaveLength(0);
      unmount();
    });

    it('doesNotReadPlayerStateForAPersonalizedPathEvenWithAnEnrollment', async () => {
      mocks.getTraining.mockResolvedValue({
        id: 'personalizedPath:1',
        loType: PERSONALIZED_PATH,
        enrollment: { id: 'enr1', loInstance: { id: 'personalizedPath:1_1' } },
      });

      const { unmount } = renderTrainingPageHook('personalizedPath:1');
      await flush();

      expect(playerStateCalls()).toHaveLength(0);
      unmount();
    });

    it('doesNotReadPlayerStateWhenTheEnrolledInstanceHasNoId', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({ instances: [{ isDefault: true, enrollment: { id: 'enr1', state: 'STARTED' } }] })
      );

      const { unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(playerStateCalls()).toHaveLength(0);
      unmount();
    });

    it('readsTheWaitlistPositionWhenTheEnrollmentIsWaiting', async () => {
      mocks.getTraining.mockResolvedValue(enrolledCourse(WAITING));
      routeAjax([['waitlistPosition', () => 'Position 3']]);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}/enrollments/enr1/waitlistPosition`,
        method: 'GET',
        headers: { 'content-type': 'application/json' },
      });
      expect(result.current.waitlistPosition).toBe('Position 3');
      unmount();
    });

    it('keepsTheWaitlistPositionEmptyWhenTheRequestReturnsNothing', async () => {
      mocks.getTraining.mockResolvedValue(enrolledCourse(WAITING));
      routeAjax([['waitlistPosition', () => '']]);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.waitlistPosition).toBe('');
      unmount();
    });

    it('doesNotReadTheWaitlistPositionForOtherEnrollmentStates', async () => {
      mocks.getTraining.mockResolvedValue(enrolledCourse('ENROLLED'));
      routeAjax([['waitlistPosition', () => 'Position 3']]);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.ajax.mock.calls.some(c => c[0].url.includes('waitlistPosition'))).toBe(false);
      expect(result.current.waitlistPosition).toBe('');
      unmount();
    });
  });

  describe('instance summary effect', () => {
    it('loadsTheSummaryOfTheSelectedInstance', async () => {
      mocks.getTraining.mockResolvedValue(makeCourse());
      mocks.getTrainingInstanceSummary.mockResolvedValue({
        loInstanceSummary: { enrollmentCount: 12 },
      });

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.getTrainingInstanceSummary).toHaveBeenCalledTimes(1);
      expect(mocks.getTrainingInstanceSummary).toHaveBeenCalledWith('course:1', 'course:1_1');
      expect(result.current.instanceSummary).toEqual({ enrollmentCount: 12 });
      unmount();
    });

    it('keepsTheSummaryEmptyWhenTheApiReturnsNothing', async () => {
      mocks.getTraining.mockResolvedValue(makeCourse());
      mocks.getTrainingInstanceSummary.mockResolvedValue(null);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.getTrainingInstanceSummary).toHaveBeenCalledTimes(1);
      expect(result.current.instanceSummary).toEqual({});
      unmount();
    });

    it('doesNotLoadTheSummaryWhileOffline', async () => {
      mocks.getTrainingInstanceSummary.mockResolvedValue({ loInstanceSummary: { a: 1 } });

      const { result, unmount } = renderTrainingPageHook('course:1', {
        isOnline: false,
        offlineTrainings: [makeCourse()],
      });
      await flush();

      expect(result.current.trainingInstance.id).toBe('course:1_1');
      expect(mocks.getTrainingInstanceSummary).not.toHaveBeenCalled();
      expect(result.current.instanceSummary).toEqual({});
      unmount();
    });

    it('doesNotLoadASummaryForAPersonalizedPathWithoutAnInstanceId', async () => {
      mocks.getTraining.mockResolvedValue({ id: 'personalizedPath:1', loType: PERSONALIZED_PATH });

      const { unmount } = renderTrainingPageHook('personalizedPath:1');
      await flush();

      expect(mocks.getTrainingInstanceSummary).not.toHaveBeenCalled();
      unmount();
    });
  });

  describe('breadcrumb effect', () => {
    const setBreadcrumbs = (previousId: string, currentId: string) =>
      mocks.getBreadcrumbPath.mockImplementation((key?: string) => ({
        parentPath: [],
        currentTrainingId: key === PREVIOUS_BREADCRUMB_PATH ? previousId : currentId,
      }));

    it('restoresThePreviousBreadcrumbWhenReturningToThePreviouslyOpenedTraining', async () => {
      setBreadcrumbs('course:1', 'course:1');
      mocks.getTraining.mockResolvedValue(makeCourse());

      const { unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.getBreadcrumbPath).toHaveBeenCalledWith(PREVIOUS_BREADCRUMB_PATH);
      expect(mocks.restorePreviousBreadcrumbPath).toHaveBeenCalledTimes(1);
      expect(mocks.popFromBreadcrumbPath).not.toHaveBeenCalled();
      expect(mocks.clearBreadcrumbPathDetails).not.toHaveBeenCalled();
      unmount();
    });

    it('popsTheCurrentTrainingWhenThePreviousBreadcrumbIsADifferentTraining', async () => {
      setBreadcrumbs('course:other', 'course:1');
      mocks.getTraining.mockResolvedValue(makeCourse());

      const { unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.restorePreviousBreadcrumbPath).not.toHaveBeenCalled();
      expect(mocks.popFromBreadcrumbPath).toHaveBeenCalledTimes(1);
      expect(mocks.popFromBreadcrumbPath).toHaveBeenCalledWith('course:1');
      expect(mocks.clearBreadcrumbPathDetails).not.toHaveBeenCalled();
      unmount();
    });

    it('popsWhenThereIsNoPreviousBreadcrumb', async () => {
      setBreadcrumbs('', '');
      mocks.getTraining.mockResolvedValue(makeCourse());

      const { unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.restorePreviousBreadcrumbPath).not.toHaveBeenCalled();
      expect(mocks.popFromBreadcrumbPath).toHaveBeenCalledWith('course:1');
      expect(mocks.clearBreadcrumbPathDetails).not.toHaveBeenCalled();
      unmount();
    });

    it('clearsTheBreadcrumbDetailsWhenTheCurrentPathBelongsToAnotherTraining', async () => {
      setBreadcrumbs('', 'course:copied-from-url');
      mocks.getTraining.mockResolvedValue(makeCourse());

      const { unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.getBreadcrumbPath).toHaveBeenCalledWith();
      expect(mocks.popFromBreadcrumbPath).toHaveBeenCalledWith('course:1');
      expect(mocks.clearBreadcrumbPathDetails).toHaveBeenCalledTimes(1);
      expect(mocks.clearBreadcrumbPathDetails).toHaveBeenCalledWith('course:1');
      unmount();
    });

    it('doesNotClearTheBreadcrumbDetailsWhenTheCurrentPathIsThisTraining', async () => {
      setBreadcrumbs('', 'course:1');
      mocks.getTraining.mockResolvedValue(makeCourse());

      const { unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.popFromBreadcrumbPath).toHaveBeenCalledWith('course:1');
      expect(mocks.clearBreadcrumbPathDetails).not.toHaveBeenCalled();
      unmount();
    });

    it('fallsBackToTheRouteTrainingIdWhenTheLoHasNoId', async () => {
      setBreadcrumbs('', '');
      mocks.getTraining.mockResolvedValue(makeCourse({ id: undefined }));

      const { unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.popFromBreadcrumbPath).toHaveBeenCalledWith('course:1');
      unmount();
    });

    it('restoresThePreviousBreadcrumbForAPersonalizedPathReturnedTo', async () => {
      setBreadcrumbs('personalizedPath:1', '');
      mocks.getTraining.mockResolvedValue({ id: 'personalizedPath:1', loType: PERSONALIZED_PATH });

      const { unmount } = renderTrainingPageHook('personalizedPath:1');
      await flush();

      expect(mocks.restorePreviousBreadcrumbPath).toHaveBeenCalledTimes(1);
      expect(mocks.popFromBreadcrumbPath).not.toHaveBeenCalled();
      unmount();
    });

    it('doesNotCleanUpForAPersonalizedPathWithoutAnId', async () => {
      mocks.getTraining.mockResolvedValue({ loType: PERSONALIZED_PATH });

      const { unmount } = renderTrainingPageHook('personalizedPath:1');
      await flush();

      expect(mocks.popFromBreadcrumbPath).not.toHaveBeenCalled();
      expect(mocks.restorePreviousBreadcrumbPath).not.toHaveBeenCalled();
      unmount();
    });

    it('doesNotCleanUpForANonPersonalizedTrainingWhoseInstanceHasNoId', async () => {
      mocks.getTraining.mockResolvedValue(makeCourse({ instances: [{ isDefault: true }] }));

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.isLoading).toBe(false);
      expect(mocks.popFromBreadcrumbPath).not.toHaveBeenCalled();
      expect(mocks.restorePreviousBreadcrumbPath).not.toHaveBeenCalled();
      unmount();
    });
  });

  describe('course enrollability effect', () => {
    const enrollmentMetaUrl = `${API_URL}learningObjects/course:1/enrollmentMeta`;

    it('readsTheEnrollmentMetaOfALoadedCourse', async () => {
      mocks.getTraining.mockResolvedValue(makeCourse());
      mocks.restGet.mockResolvedValue({ loEnrollmentMeta: { enrollable: true, enrolled: false } });

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.restGet).toHaveBeenCalledTimes(1);
      expect(mocks.restGet).toHaveBeenCalledWith({ url: enrollmentMetaUrl });
      expect(result.current.isCourseEnrollable).toBe(true);
      expect(result.current.isCourseEnrolled).toBe(false);
      unmount();
    });

    it('reflectsAnEnrolledNonEnrollableCourse', async () => {
      mocks.getTraining.mockResolvedValue(makeCourse());
      mocks.restGet.mockResolvedValue({ loEnrollmentMeta: { enrollable: false, enrolled: true } });

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.isCourseEnrollable).toBe(false);
      expect(result.current.isCourseEnrolled).toBe(true);
      unmount();
    });

    it('treatsAGuestAsEnrollableAndNotEnrolledWithoutCallingTheApi', async () => {
      almObject.isPrimeUserLoggedIn.mockReturnValue(false);
      mocks.getTraining.mockResolvedValue(makeCourse());
      mocks.restGet.mockResolvedValue({ loEnrollmentMeta: { enrollable: false, enrolled: true } });

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.restGet).not.toHaveBeenCalled();
      expect(result.current.isCourseEnrollable).toBe(true);
      expect(result.current.isCourseEnrolled).toBe(false);
      unmount();
    });

    it('keepsTheDefaultsWhenTheEnrollmentMetaRequestFails', async () => {
      mocks.getTraining.mockResolvedValue(makeCourse());
      mocks.restGet.mockRejectedValue(new Error('boom'));

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.restGet).toHaveBeenCalledTimes(1);
      expect(result.current.isCourseEnrollable).toBe(false);
      expect(result.current.isCourseEnrolled).toBe(false);
      unmount();
    });

    it('doesNotReadTheEnrollmentMetaForANonCourse', async () => {
      mocks.getTraining.mockResolvedValue(makeLP());
      mocks.restGet.mockResolvedValue({ loEnrollmentMeta: { enrollable: true, enrolled: true } });

      const { result, unmount } = renderTrainingPageHook('learningProgram:1');
      await flush();

      expect(mocks.restGet).not.toHaveBeenCalled();
      expect(result.current.isCourseEnrollable).toBe(false);
      expect(result.current.isCourseEnrolled).toBe(false);
      unmount();
    });
  });

  describe('retired training interest effect', () => {
    it('loadsTheRegisteredInterestOfARetiredTraining', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({ instances: [{ id: 'course:1_1', isDefault: true, state: RETIRED }] })
      );
      routeAjax([['/interest', () => ({ loInterest: { interested: true } })]]);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}/learningObjects/course:1/interest`,
        method: 'GET',
        headers: { 'content-type': 'application/json' },
        params: {},
      });
      expect(result.current.isRegisterInterestEnabled).toBe(true);
      unmount();
    });

    it('doesNotLoadInterestForAnActiveTraining', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({ instances: [{ id: 'course:1_1', isDefault: true, state: 'Active' }] })
      );
      routeAjax([['/interest', () => ({ loInterest: { interested: true } })]]);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.ajax.mock.calls.some(c => c[0].url.includes('/interest'))).toBe(false);
      expect(result.current.isRegisterInterestEnabled).toBe(false);
      unmount();
    });
  });

  describe('training overview attributes', () => {
    it('refreshesTheAttributesOnlyOnceTheTrainingHasLoaded', async () => {
      let calls = 0;
      mocks.getPageAttributes.mockImplementation(() => ({ call: ++calls }));
      mocks.getTraining.mockResolvedValue(makeCourse());

      const { result, unmount } = renderTrainingPageHook('course:1', { shouldSkipLOCalls: true });
      await flush();
      expect(mocks.getPageAttributes).toHaveBeenCalledWith(
        'trainingOverviewPage',
        'trainingOverviewAttributes'
      );
      expect(result.current.trainingOverviewAttributes).toEqual({ call: 1 });
      unmount();

      calls = 0;
      const loaded = renderTrainingPageHook('course:1');
      expect(loaded.result.current.trainingOverviewAttributes).toEqual({ call: 1 });
      await flush();
      expect(loaded.result.current.trainingOverviewAttributes.call).toBeGreaterThan(1);
      loaded.unmount();
    });
  });

  describe('derived training values', () => {
    const metadata = [
      {
        locale: 'fr_FR',
        name: 'Nom',
        description: 'Desc FR',
        overview: 'Aperçu',
        richTextOverview: '<p>Riche FR</p>',
      },
      {
        locale: 'en_US',
        name: 'Name',
        description: 'Desc EN',
        overview: 'Overview',
        richTextOverview: '<p>Rich EN</p>',
      },
    ];

    it('exposesEmptyDefaultsBeforeTheTrainingLoads', async () => {
      const { result, unmount } = renderTrainingPageHook('course:1', { shouldSkipLOCalls: true });
      await flush();

      expect(result.current.name).toBe('');
      expect(result.current.description).toBe('');
      expect(result.current.overview).toBe('');
      expect(result.current.richTextOverview).toBe('');
      expect(result.current.skills).toEqual([]);
      unmount();
    });

    it('exposesTheMetadataInTheUsersContentLocale', async () => {
      mocks.getTraining.mockResolvedValue(makeCourse({ localizedMetadata: metadata }));

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.name).toBe('Name');
      expect(result.current.description).toBe('Desc EN');
      expect(result.current.overview).toBe('Overview');
      expect(result.current.richTextOverview).toBe('<p>Rich EN</p>');
      unmount();
    });

    it('usesTheUsersContentLocaleToPickTheMetadata', async () => {
      mocks.useUserContext.mockReturnValue({
        user: { id: 'user1', account: {}, contentLocale: 'fr-FR' },
      });
      mocks.getTraining.mockResolvedValue(makeCourse({ localizedMetadata: metadata }));

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.name).toBe('Nom');
      expect(result.current.description).toBe('Desc FR');
      unmount();
    });

    it('defaultsTheContentLocaleToEnglishWhenTheUserHasNone', async () => {
      mocks.useUserContext.mockReturnValue({ user: { id: 'user1', account: {} } });
      mocks.getTraining.mockResolvedValue(
        makeCourse({ localizedMetadata: [metadata[0], metadata[1]].reverse() })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.name).toBe('Name');
      unmount();
    });

    it('fallsBackToEmptyStringsForMissingMetadataFields', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({ localizedMetadata: [{ locale: 'en_US', name: 'Only name' }] })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.name).toBe('Only name');
      expect(result.current.description).toBe('');
      expect(result.current.overview).toBe('');
      expect(result.current.richTextOverview).toBe('');
      unmount();
    });

    it('passesTheLoadedTrainingToTheCardIconAndExposesItsValues', async () => {
      const cardBgStyle = { backgroundColor: 'red' };
      mocks.useCardIcon.mockReturnValue({
        cardIconUrl: 'icon.png',
        color: 'red',
        bannerUrl: 'banner.png',
        cardBgStyle,
      });
      const response = makeCourse();
      mocks.getTraining.mockResolvedValue(response);

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(mocks.useCardIcon).toHaveBeenLastCalledWith(response);
      expect(result.current.cardIconUrl).toBe('icon.png');
      expect(result.current.color).toBe('red');
      expect(result.current.bannerUrl).toBe('banner.png');
      expect(result.current.cardBgStyle).toBe(cardBgStyle);
      unmount();
    });

    it('exposesTheSkillsOfTheTraining', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({
          skills: [
            {
              learningObjectId: 'course:1',
              credits: 5,
              type: 'Primary',
              skillLevel: { name: 'Beginner', level: 1, maxCredits: 10, skill: { name: 'Python' } },
            },
          ],
        })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.skills).toEqual([
        {
          name: 'Python',
          levelName: 'Beginner',
          level: 1,
          credits: 5,
          maxCredits: 10,
          type: 'Primary',
        },
      ]);
      unmount();
    });

    it('exposesTheBadgeOfTheSelectedInstance', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({
          instances: [
            {
              id: 'course:1_1',
              isDefault: true,
              badge: { name: 'Gold', state: 'Earned', imageUrl: 'gold.png' },
            },
          ],
        })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      expect(result.current.instanceBadge).toEqual({
        badgeName: 'Gold',
        badgeState: 'Earned',
        badgeUrl: 'gold.png',
      });
      unmount();
    });
  });

  describe('alternate completion', () => {
    const altLo = {
      id: 'course:alt',
      localizedMetadata: [
        { locale: 'fr_FR', name: 'Alt FR' },
        { locale: 'en_US', name: 'Alt EN' },
      ],
    };
    const enableAltCompletion = (contentLocale = 'en-US') =>
      mocks.useUserContext.mockReturnValue({
        user: { id: 'user1', account: { alternateCompletionEnabled: true }, contentLocale },
      });
    const completedEnrollment = { id: 'enr1', state: COMPLETED, loInstance: { id: 'course:1_1' } };
    const relatedRoute = () =>
      routeAjax([
        [
          'relatedLOs',
          (call: any) => ({
            learningObjectList: [{ id: `${call.params.type}-lo` }],
            meta: { count: 7 },
          }),
        ],
      ]);
    const relatedTypes = () =>
      mocks.ajax.mock.calls
        .map(c => c[0])
        .filter(c => c.url.includes('relatedLOs'))
        .map(c => c.params.type);

    describe('source alternate LOs are fetched only for an incomplete training', () => {
      it('fetchesRelatedAndSourceAlternateLosWhenAlternateCompletionIsEnabled', async () => {
        enableAltCompletion();
        relatedRoute();
        mocks.getTraining.mockResolvedValue(makeCourse());

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(relatedTypes()).toEqual(['recommendations', 'learningPrograms', 'sourceAlternateLOs']);
        expect(mocks.ajax).toHaveBeenCalledWith({
          url: `${API_URL}learningObjects/course:1/relatedLOs`,
          method: 'GET',
          headers: { 'content-type': 'application/json' },
          params: { limit: 10, type: 'learningPrograms', include: '' },
        });
        expect(result.current.relatedCourses).toEqual([{ id: 'recommendations-lo' }]);
        expect(result.current.relatedLPs).toEqual([{ id: 'learningPrograms-lo' }]);
        expect(result.current.sourceAlternateLOs).toEqual([{ id: 'sourceAlternateLOs-lo' }]);
        expect(result.current.sourceAlternateLoCount).toBe(7);
        unmount();
      });

      it('skipsSourceAlternateLosWhenAlternateCompletionIsDisabledForTheAccount', async () => {
        relatedRoute();
        mocks.getTraining.mockResolvedValue(makeCourse());

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(relatedTypes()).toEqual(['recommendations', 'learningPrograms']);
        expect(result.current.sourceAlternateLOs).toEqual([]);
        expect(result.current.sourceAlternateLoCount).toBe(0);
        unmount();
      });

      it('skipsSourceAlternateLosWhenTheTrainingIsCompletedViaAnAlternate', async () => {
        enableAltCompletion();
        relatedRoute();
        mocks.getTraining.mockResolvedValue(
          makeCourse({ isAlternateComplete: true, alternateCompletions: [altLo] })
        );

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(relatedTypes()).toEqual(['recommendations', 'learningPrograms']);
        expect(result.current.sourceAlternateLOs).toEqual([]);
        unmount();
      });

      it('skipsSourceAlternateLosWhenTheEnrollmentIsCompleted', async () => {
        enableAltCompletion();
        relatedRoute();
        mocks.getTraining.mockResolvedValue(makeCourse({ enrollment: completedEnrollment }));

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(relatedTypes()).toEqual(['recommendations', 'learningPrograms']);
        expect(result.current.sourceAlternateLOs).toEqual([]);
        unmount();
      });

      it('fetchesSourceAlternateLosWhenTheEnrollmentIsStillInProgress', async () => {
        enableAltCompletion();
        relatedRoute();
        mocks.getTraining.mockResolvedValue(
          makeCourse({ enrollment: { ...completedEnrollment, state: 'STARTED' } })
        );

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(relatedTypes()).toContain('sourceAlternateLOs');
        expect(result.current.sourceAlternateLoCount).toBe(7);
        unmount();
      });

      it('fetchesOnlyRecommendationsForACertification', async () => {
        enableAltCompletion();
        relatedRoute();
        mocks.getTraining.mockResolvedValue(
          makeCourse({ id: 'certification:1', loType: CERTIFICATION })
        );

        const { result, unmount } = renderTrainingPageHook('certification:1');
        await flush();

        expect(relatedTypes()).toEqual(['recommendations']);
        expect(result.current.relatedCourses).toEqual([{ id: 'recommendations-lo' }]);
        expect(result.current.relatedLPs).toEqual([]);
        unmount();
      });

      it('fetchesNoRelatedLosForAGuest', async () => {
        almObject.isPrimeUserLoggedIn.mockReturnValue(false);
        enableAltCompletion();
        relatedRoute();
        mocks.getTraining.mockResolvedValue(makeCourse());

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(relatedTypes()).toEqual([]);
        expect(result.current.relatedCourses).toEqual([]);
        expect(result.current.sourceAlternateLoCount).toBe(0);
        unmount();
      });

      it('fetchesNoRelatedLosForAPersonalizedPath', async () => {
        relatedRoute();
        mocks.getTraining.mockResolvedValue({ id: 'personalizedPath:1', loType: PERSONALIZED_PATH });

        const { unmount } = renderTrainingPageHook('personalizedPath:1');
        await flush();

        expect(relatedTypes()).toEqual([]);
        unmount();
      });
    });

    describe('shouldShowAlternateCompletionBanner', () => {
      it('isTrueWhenAlternateCompleteAndNotCompletedNormally', async () => {
        enableAltCompletion();
        mocks.getTraining.mockResolvedValue(
          makeCourse({ isAlternateComplete: true, alternateCompletions: [altLo] })
        );

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(result.current.shouldShowAlternateCompletionBanner).toBe(true);
        unmount();
      });

      it('isFalseWhenAlternateCompletionIsDisabledForTheAccount', async () => {
        mocks.getTraining.mockResolvedValue(
          makeCourse({ isAlternateComplete: true, alternateCompletions: [altLo] })
        );

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(result.current.shouldShowAlternateCompletionBanner).toBe(false);
        unmount();
      });

      it('isFalseWhenTheEnrollmentIsAlreadyCompleted', async () => {
        enableAltCompletion();
        mocks.getTraining.mockResolvedValue(
          makeCourse({
            isAlternateComplete: true,
            alternateCompletions: [altLo],
            enrollment: completedEnrollment,
          })
        );

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(result.current.shouldShowAlternateCompletionBanner).toBe(false);
        unmount();
      });

      it('isFalseWhenTheTrainingIsNotAlternateComplete', async () => {
        enableAltCompletion();
        mocks.getTraining.mockResolvedValue(makeCourse({ isAlternateComplete: false }));

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(result.current.shouldShowAlternateCompletionBanner).toBe(false);
        unmount();
      });
    });

    describe('alternateLo and alternateLoName', () => {
      it('exposesTheFirstAlternateCompletionAndItsLocalizedName', async () => {
        const second = { id: 'course:alt2', localizedMetadata: [{ locale: 'en_US', name: 'Second' }] };
        mocks.getTraining.mockResolvedValue(
          makeCourse({ isAlternateComplete: true, alternateCompletions: [altLo, second] })
        );

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(result.current.alternateLo).toBe(altLo);
        expect(result.current.alternateLoName).toBe('Alt EN');
        unmount();
      });

      it('picksTheAlternateNameInTheUsersContentLocale', async () => {
        mocks.useUserContext.mockReturnValue({
          user: { id: 'user1', account: {}, contentLocale: 'fr-FR' },
        });
        mocks.getTraining.mockResolvedValue(
          makeCourse({ isAlternateComplete: true, alternateCompletions: [altLo] })
        );

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(result.current.alternateLoName).toBe('Alt FR');
        unmount();
      });

      it('isNullWithAnEmptyNameWhenTheTrainingIsNotAlternateComplete', async () => {
        mocks.getTraining.mockResolvedValue(
          makeCourse({ isAlternateComplete: false, alternateCompletions: [altLo] })
        );

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(result.current.alternateLo).toBeNull();
        expect(result.current.alternateLoName).toBe('');
        unmount();
      });

      it.each([
        ['an empty list', []],
        ['no list', undefined],
      ])('isNullWhenAlternateCompleteHas%s', async (_label, alternateCompletions) => {
        mocks.getTraining.mockResolvedValue(
          makeCourse({ isAlternateComplete: true, alternateCompletions })
        );

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(result.current.alternateLo).toBeNull();
        expect(result.current.alternateLoName).toBe('');
        unmount();
      });

      it('hasAnEmptyNameWhenTheAlternateHasNoLocalizedMetadataName', async () => {
        mocks.getTraining.mockResolvedValue(
          makeCourse({
            isAlternateComplete: true,
            alternateCompletions: [{ id: 'course:alt', localizedMetadata: [{ locale: 'en_US' }] }],
          })
        );

        const { result, unmount } = renderTrainingPageHook('course:1');
        await flush();

        expect(result.current.alternateLoName).toBe('');
        unmount();
      });
    });
  });

  describe('alternateLanguages', () => {
    const contentLocales = [
      { locale: 'en', name: 'English (UI locale)' },
      { locale: 'en-US', name: 'English' },
      { locale: 'fr-FR', name: 'French' },
      { locale: 'de-DE', name: 'German' },
      { locale: 'es-ES', name: 'Spanish' },
    ];
    const elearning = (...locales: string[]) => [
      { resourceType: 'Elearning', resources: locales.map(locale => ({ locale })) },
    ];

    beforeEach(() => {
      mocks.getALMAccount.mockResolvedValue({ contentLocales });
    });

    it('listsTheOtherLanguagesOfTheSelectedInstanceExcludingTheUsersContentLocale', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({
          instances: [
            { id: 'course:1_1', isDefault: true, loResources: elearning('en-US', 'fr-FR', 'zz-ZZ') },
          ],
        })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      await expect(result.current.alternateLanguages).resolves.toEqual(['French']);
      unmount();
    });

    it('ignoresResourcesThatAreNotSelfPaced', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({
          instances: [
            {
              id: 'course:1_1',
              isDefault: true,
              loResources: [
                ...elearning('en-US', 'fr-FR'),
                { resourceType: 'Classroom', resources: [{ locale: 'de-DE' }] },
              ],
            },
          ],
        })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      await expect(result.current.alternateLanguages).resolves.toEqual(['French']);
      unmount();
    });

    it('includesLanguagesOfSubLoInstances', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({
          instances: [{ id: 'course:1_1', isDefault: true, loResources: elearning('en-US') }],
          subLOs: [{ id: 'course:2', instances: [{ id: 'course:2_1', loResources: elearning('fr-FR') }] }],
        })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      await expect(result.current.alternateLanguages).resolves.toEqual(['French']);
      unmount();
    });

    it('includesLanguagesOfNestedSubLoInstances', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({
          instances: [{ id: 'course:1_1', isDefault: true, loResources: elearning('en-US') }],
          subLOs: [
            {
              id: 'learningProgram:2',
              subLOs: [
                { id: 'course:3', instances: [{ id: 'course:3_1', loResources: elearning('de-DE') }] },
              ],
            },
          ],
        })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      await expect(result.current.alternateLanguages).resolves.toEqual(['German']);
      unmount();
    });

    it('isEmptyWhenOnlyOneLanguageExists', async () => {
      mocks.getTraining.mockResolvedValue(
        makeCourse({
          instances: [{ id: 'course:1_1', isDefault: true, loResources: elearning('fr-FR') }],
        })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      await expect(result.current.alternateLanguages).resolves.toEqual([]);
      unmount();
    });

    it('fallsBackToTheUiLocaleWhenTheUserHasNoContentLocale', async () => {
      mocks.getALMUser.mockResolvedValue({ user: { id: 'user1' } });
      mocks.getTraining.mockResolvedValue(
        makeCourse({
          instances: [
            { id: 'course:1_1', isDefault: true, loResources: elearning('en', 'en-US', 'fr-FR') },
          ],
        })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      await expect(result.current.alternateLanguages).resolves.toEqual(['English', 'French']);
      unmount();
    });

    it('isEmptyWhenTheAccountDefinesNoContentLocales', async () => {
      mocks.getALMAccount.mockResolvedValue({});
      mocks.getTraining.mockResolvedValue(
        makeCourse({
          instances: [
            { id: 'course:1_1', isDefault: true, loResources: elearning('en-US', 'fr-FR') },
          ],
        })
      );

      const { result, unmount } = renderTrainingPageHook('course:1');
      await flush();

      await expect(result.current.alternateLanguages).resolves.toEqual([]);
      unmount();
    });
  });
});
