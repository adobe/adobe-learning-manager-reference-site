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
 * useTrainingPage — rating, submissions, bookmark, interest, job aid, player state and
 * instance-mapping handlers returned by the hook.
 * Shared boundary mocks live in useTrainingPage.testUtils.tsx (import it first).
 */
import {
  API_URL,
  call,
  callAndCatch,
  loadCourse,
  makeCourse,
  mocks,
  routeAjax,
  setupDefaultMocks,
} from './useTrainingPage.testUtils';
import { AlertType } from '@common/Alert/AlertDialog';
import {
  DEFAULT_INCLUDE_LO_OVERVIEW,
  PERSONALIZED_PATH,
  SOURCE_ALTERNATE_LOS,
} from '@utils/constants';

const load = async (...args: Parameters<typeof loadCourse>) => {
  const rendered = await loadCourse(...args);
  mocks.ajax.mockClear();
  return rendered;
};

const JSON_HEADERS = { 'content-type': 'application/json' };
const callsTo = (method: string, fragment: string) =>
  mocks.ajax.mock.calls
    .map(([c]: any[]) => c)
    .filter((c: any) => c.method === method && c.url.includes(fragment));

describe('useTrainingPage — rating, submissions and bookmark', () => {
  beforeEach(() => {
    setupDefaultMocks();
  });

  describe('updateRating', () => {
    it('updateRating_awardedPoints_patchesTheRatingStoresPointsAndRefreshes', async () => {
      const { result, unmount } = await load();
      mocks.ajax.mockResolvedValue(JSON.stringify({ awardedPoints: 5 }));

      await call(() => result.current.updateRating(4, 'course:1_1'));

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}enrollments/course:1_1_user1/rate`,
        method: 'PATCH',
        body: JSON.stringify({ rating: 4 }),
        headers: JSON_HEADERS,
      });
      expect(result.current.awardedPoints).toBe(5);
      expect(mocks.getTraining).toHaveBeenCalledTimes(2);
      expect(mocks.almAlert).not.toHaveBeenCalled();
      unmount();
    });

    it('updateRating_emptyResponseObject_keepsPointsAtZeroButStillRefreshes', async () => {
      const { result, unmount } = await load();
      mocks.ajax.mockResolvedValue('{}');

      await call(() => result.current.updateRating(3, 'course:1_1'));

      expect(result.current.awardedPoints).toBe(0);
      expect(mocks.getTraining).toHaveBeenCalledTimes(2);
      unmount();
    });

    it('updateRating_userWithoutId_usesAnUndefinedUserSegment', async () => {
      const { result, unmount } = await load();
      mocks.getALMUser.mockResolvedValue(undefined);
      mocks.ajax.mockResolvedValue('{}');

      await call(() => result.current.updateRating(3, 'course:1_1'));

      expect(callsTo('PATCH', '/rate')[0].url).toBe(`${API_URL}enrollments/course:1_1_undefined/rate`);
      unmount();
    });

    it.each([
      ['request fails', () => mocks.ajax.mockRejectedValue(new Error('x'))],
      ['response is not json', () => mocks.ajax.mockResolvedValue('not json')],
    ])('updateRating_%s_alertsTheErrorAndDoesNotRefresh', async (_label, arrange) => {
      const { result, unmount } = await load();
      arrange();

      await call(() => result.current.updateRating(3, 'course:1_1'));

      expect(mocks.almAlert).toHaveBeenCalledTimes(1);
      expect(mocks.almAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error);
      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      unmount();
    });
  });

  describe('updateFileSubmissionUrl', () => {
    const lo = () => ({
      learningObject: {
        instances: [
          { id: 'course:9_1', loResources: [{ id: 'resA', submissionState: 'WRONG', submissionUrl: 'wrong' }] },
          {
            id: 'course:9_2',
            loResources: [
              { id: 'resA', submissionState: 'OTHER', submissionUrl: 'other' },
              { id: 'resB', submissionState: 'SUBMITTED', submissionUrl: 'https://file/b' },
            ],
          },
        ],
      },
    });

    it('updateFileSubmissionUrl_success_patchesRefetchesRefreshesAndReturnsTheStoredUrl', async () => {
      const { result, unmount } = await load();
      routeAjax([['/learningObjects/course:9', c => (c.method === 'GET' ? lo() : undefined)]]);
      const onState = jest.fn();

      const value = await call(() =>
        result.current.updateFileSubmissionUrl('https://file/b', 'course:9', 'course:9_2', 'resB', onState)
      );

      expect(mocks.ajax).toHaveBeenNthCalledWith(1, {
        url: `${API_URL}/learningObjects/course:9/loResources/resB`,
        method: 'PATCH',
        body: JSON.stringify({
          data: {
            id: 'resB',
            type: 'learningObjectResource',
            attributes: { submissionUrl: 'https://file/b' },
          },
        }),
        headers: JSON_HEADERS,
      });
      expect(mocks.ajax).toHaveBeenNthCalledWith(2, {
        url: `${API_URL}/learningObjects/course:9`,
        method: 'GET',
        headers: JSON_HEADERS,
        params: {
          include: 'instances.loResources.resources,enrollment.loInstance.loResources.resources',
        },
      });
      expect(value).toBe('https://file/b');
      expect(onState).toHaveBeenCalledTimes(1);
      expect(onState).toHaveBeenCalledWith('SUBMITTED');
      expect(mocks.getTraining).toHaveBeenCalledTimes(2);
      unmount();
    });

    it('updateFileSubmissionUrl_withoutCallback_stillReturnsTheStoredUrl', async () => {
      const { result, unmount } = await load();
      routeAjax([['/learningObjects/course:9', c => (c.method === 'GET' ? lo() : undefined)]]);

      const value = await call(() =>
        result.current.updateFileSubmissionUrl('u', 'course:9', 'course:9_2', 'resB')
      );

      expect(value).toBe('https://file/b');
      unmount();
    });

    it('updateFileSubmissionUrl_patchFails_alertsTheErrorAndSkipsTheRefetch', async () => {
      const { result, unmount } = await load();
      mocks.ajax.mockRejectedValue(new Error('x'));
      const onState = jest.fn();

      const value = await call(() =>
        result.current.updateFileSubmissionUrl('u', 'course:9', 'course:9_2', 'resB', onState)
      );

      expect(value).toBeUndefined();
      expect(mocks.almAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error);
      expect(mocks.ajax).toHaveBeenCalledTimes(1);
      expect(onState).not.toHaveBeenCalled();
      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      unmount();
    });

    it('updateFileSubmissionUrl_instanceMissingInResponse_alertsTheError', async () => {
      const { result, unmount } = await load();
      routeAjax([['/learningObjects/course:9', c => (c.method === 'GET' ? lo() : undefined)]]);

      const value = await call(() =>
        result.current.updateFileSubmissionUrl('u', 'course:9', 'course:9_404', 'resB')
      );

      expect(value).toBeUndefined();
      expect(mocks.almAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error);
      unmount();
    });
  });

  describe('updateCertificationProofUrl', () => {
    const enrollmentResponse = (url?: string) => ({ learningObject: { enrollment: { url } } });
    const arrangeSuccess = (url?: string) =>
      routeAjax([['/learningObjects/course:9', c => (c.method === 'GET' ? enrollmentResponse(url) : undefined)]]);

    it('updateCertificationProofUrl_success_patchesTheEnrollmentAndReturnsTheProofUrl', async () => {
      const { result, unmount } = await load();
      arrangeSuccess('https://proof/new');

      const value = await call(() =>
        result.current.updateCertificationProofUrl('https://proof/new', 'course:9', 'course:9_2')
      );

      expect(mocks.ajax).toHaveBeenNthCalledWith(1, {
        url: `${API_URL}/enrollments/course:9_2_user1`,
        method: 'PATCH',
        body: JSON.stringify({
          data: {
            id: 'course:9_2_user1',
            type: 'learningObjectInstanceEnrollment',
            attributes: { url: 'https://proof/new' },
          },
        }),
        headers: JSON_HEADERS,
      });
      expect(mocks.ajax).toHaveBeenNthCalledWith(2, {
        url: `${API_URL}/learningObjects/course:9`,
        method: 'GET',
        headers: JSON_HEADERS,
        params: { include: 'enrollment.loInstance' },
      });
      expect(value).toBe('https://proof/new');
      unmount();
    });

    it('updateCertificationProofUrl_dateCompleted_isIncludedInTheAttributes', async () => {
      const { result, unmount } = await load();
      arrangeSuccess('u');

      await call(() =>
        result.current.updateCertificationProofUrl('u', 'course:9', 'course:9_2', '2024-01-02')
      );

      expect(JSON.parse(callsTo('PATCH', '/enrollments/')[0].body).data.attributes).toEqual({
        url: 'u',
        dateCompleted: '2024-01-02',
      });
      unmount();
    });

    it('updateCertificationProofUrl_noStoredUrl_returnsAnEmptyString', async () => {
      const { result, unmount } = await load();
      arrangeSuccess(undefined);

      const value = await call(() =>
        result.current.updateCertificationProofUrl('u', 'course:9', 'course:9_2')
      );

      expect(value).toBe('');
      unmount();
    });

    const failWith = async (error: any) => {
      const { result, unmount } = await load();
      mocks.ajax.mockRejectedValue(error);
      const thrown = await callAndCatch(() =>
        result.current.updateCertificationProofUrl('u', 'course:9', 'course:9_2')
      );
      unmount();
      return thrown;
    };

    it('updateCertificationProofUrl_failureWithoutResponseText_throwsTheGenericError', async () => {
      const thrown = await failWith(new Error('x'));

      expect(thrown).toBeInstanceOf(Error);
      expect(thrown.message).toBe('alm.enrollment.error');
    });

    it('updateCertificationProofUrl_fileUploadFailure_throwsTheFileUploadError', async () => {
      const thrown = await failWith({
        responseText: JSON.stringify({ source: { info: 'Failed to upload file to storage' } }),
      });

      expect(thrown.message).toBe('alm.enrollment.error.fileUpload');
    });

    it.each([
      ['another source info', { source: { info: 'Something else' } }],
      ['no source', { errorId: 'X' }],
    ])('updateCertificationProofUrl_failureWith%s_throwsTheGenericError', async (_label, body) => {
      const thrown = await failWith({ responseText: JSON.stringify(body) });

      expect(thrown.message).toBe('alm.enrollment.error');
    });
  });

  describe('updateBookMark', () => {
    it.each([
      [true, 'POST'],
      [false, 'DELETE'],
    ])('updateBookMark_%s_sendsA%sRequestWithoutBody', async (isBookMarked, method) => {
      const { result, unmount } = await load();

      await call(() => result.current.updateBookMark(isBookMarked, 'course:9'));

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}/learningObjects/course:9/bookmark`,
        method,
      });
      unmount();
    });

    it('updateBookMark_failure_isSwallowed', async () => {
      const { result, unmount } = await load();
      mocks.ajax.mockRejectedValue(new Error('x'));

      const value = await call(() => result.current.updateBookMark(true, 'course:9'));

      expect(value).toBeUndefined();
      expect(mocks.almAlert).not.toHaveBeenCalled();
      unmount();
    });
  });

  describe('updateLearningObject', () => {
    it('updateLearningObject_success_returnsTheFreshlyFetchedTraining', async () => {
      const { result, unmount } = await load();
      const fresh = makeCourse({ id: 'course:9' });
      mocks.getTraining.mockClear();
      mocks.getTraining.mockResolvedValue(fresh);

      const value = await call(() => result.current.updateLearningObject('course:9'));

      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      expect(mocks.getTraining).toHaveBeenCalledWith('course:9', {
        loId: 'course:9',
        include: DEFAULT_INCLUDE_LO_OVERVIEW,
        useCache: true,
        'filter.ignoreEnhancedLP': false,
      });
      expect(value).toBe(fresh);
      unmount();
    });

    it('updateLearningObject_failure_throwsAnEmptyError', async () => {
      const { result, unmount } = await load();
      mocks.getTraining.mockRejectedValue(new Error('x'));

      const thrown = await callAndCatch(() => result.current.updateLearningObject('course:9'));

      expect(thrown).toBeInstanceOf(Error);
      expect(thrown.message).toBe('');
      unmount();
    });
  });
});

describe('useTrainingPage — interest, job aids, source alternates and player state', () => {
  beforeEach(() => {
    setupDefaultMocks();
  });

  describe('registerInterestHandler', () => {
    it('registerInterestHandler_get_readsTheInterestFlagFromTheResponse', async () => {
      const { result, unmount } = await load({ params: { include: 'x' } });
      mocks.ajax.mockResolvedValue({ loInterest: { interested: true } });

      await call(() => result.current.registerInterestHandler('GET'));

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}/learningObjects/course:1/interest`,
        method: 'GET',
        headers: JSON_HEADERS,
        params: { include: 'x' },
      });
      expect(result.current.isRegisterInterestEnabled).toBe(true);
      unmount();
    });

    it('registerInterestHandler_getNotInterested_keepsTheFlagOff', async () => {
      const { result, unmount } = await load();
      mocks.ajax.mockResolvedValue({ loInterest: { interested: false } });

      await call(() => result.current.registerInterestHandler('GET'));

      expect(result.current.isRegisterInterestEnabled).toBe(false);
      unmount();
    });

    it.each(['POST', 'DELETE'] as const)(
      'registerInterestHandler_%s_sendsThatMethodAndTogglesTheFlag',
      async method => {
        const { result, unmount } = await load();
        expect(result.current.isRegisterInterestEnabled).toBe(false);

        await call(() => result.current.registerInterestHandler(method));
        expect(callsTo(method, '/interest')).toHaveLength(1);
        expect(result.current.isRegisterInterestEnabled).toBe(true);

        await call(() => result.current.registerInterestHandler(method));
        expect(result.current.isRegisterInterestEnabled).toBe(false);
        unmount();
      }
    );

    it('registerInterestHandler_failure_throwsAnEmptyErrorAndKeepsTheFlag', async () => {
      const { result, unmount } = await load();
      mocks.ajax.mockRejectedValue(new Error('x'));

      const thrown = await callAndCatch(() => result.current.registerInterestHandler('POST'));

      expect(thrown).toBeInstanceOf(Error);
      expect(thrown.message).toBe('');
      expect(result.current.isRegisterInterestEnabled).toBe(false);
      unmount();
    });
  });

  describe('jobAidClickHandler', () => {
    const jobAid = { id: 'jobAid:1', loType: 'jobAid' } as any;
    let openSpy: jest.SpyInstance;

    beforeEach(() => {
      openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
    });

    afterEach(() => {
      openSpy.mockRestore();
    });

    it('jobAidClickHandler_urlContent_opensTheLocalizedUrlInANewTab', async () => {
      mocks.isJobaidContentTypeUrl.mockReturnValue(true);
      mocks.getJobaidUrl.mockReturnValue('https://jobaid/url');
      const { result, unmount } = await load();

      callSync(() => result.current.jobAidClickHandler(jobAid));

      expect(mocks.getJobaidUrl).toHaveBeenCalledWith(jobAid, 'en-US');
      expect(openSpy).toHaveBeenCalledTimes(1);
      expect(openSpy).toHaveBeenCalledWith('https://jobaid/url', '_blank');
      expect(mocks.launchPlayer).not.toHaveBeenCalled();
      unmount();
    });

    it('jobAidClickHandler_otherContent_launchesThePlayerForTheJobAid', async () => {
      mocks.isJobaidContentTypeUrl.mockReturnValue(false);
      const { result, unmount } = await load();

      callSync(() => result.current.jobAidClickHandler(jobAid));

      expect(mocks.launchPlayer).toHaveBeenCalledTimes(1);
      expect(mocks.launchPlayer).toHaveBeenCalledWith({ trainingId: 'jobAid:1', lo: jobAid });
      expect(openSpy).not.toHaveBeenCalled();
      unmount();
    });
  });

  describe('loadAllSourceAlternateLOs', () => {
    const enableAltCompletion = () =>
      mocks.useUserContext.mockReturnValue({
        user: { id: 'user1', account: { alternateCompletionEnabled: true }, contentLocale: 'en-US' },
      });
    const relatedRoute = (count: number, list: any[] | null = [{ id: 'initial' }]) =>
      routeAjax([
        [
          'relatedLOs',
          (c: any) => ({
            learningObjectList: c.params.type === SOURCE_ALTERNATE_LOS ? list ?? undefined : [],
            meta: { count },
          }),
        ],
      ]);

    it('loadAllSourceAlternateLOs_moreThanThree_refetchesWithTheFullCountAndStoresThem', async () => {
      enableAltCompletion();
      relatedRoute(4);
      const { result, unmount } = await load();
      expect(result.current.sourceAlternateLoCount).toBe(4);
      relatedRoute(4, [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]);
      mocks.ajax.mockClear();

      await call(() => result.current.loadAllSourceAlternateLOs());

      expect(mocks.ajax).toHaveBeenCalledTimes(1);
      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}learningObjects/course:1/relatedLOs`,
        method: 'GET',
        headers: JSON_HEADERS,
        params: { limit: 4, type: SOURCE_ALTERNATE_LOS, include: '' },
      });
      expect(result.current.sourceAlternateLOs).toEqual([
        { id: 'a' },
        { id: 'b' },
        { id: 'c' },
        { id: 'd' },
      ]);
      unmount();
    });

    it('loadAllSourceAlternateLOs_exactlyThree_doesNotRefetch', async () => {
      enableAltCompletion();
      relatedRoute(3);
      const { result, unmount } = await load();
      expect(result.current.sourceAlternateLoCount).toBe(3);
      mocks.ajax.mockClear();

      await call(() => result.current.loadAllSourceAlternateLOs());

      expect(mocks.ajax).not.toHaveBeenCalled();
      expect(result.current.sourceAlternateLOs).toEqual([{ id: 'initial' }]);
      unmount();
    });

    it('loadAllSourceAlternateLOs_emptyResult_storesAnEmptyList', async () => {
      enableAltCompletion();
      relatedRoute(5);
      const { result, unmount } = await load();
      expect(result.current.sourceAlternateLOs).toEqual([{ id: 'initial' }]);
      relatedRoute(5, null);

      await call(() => result.current.loadAllSourceAlternateLOs());

      expect(result.current.sourceAlternateLOs).toEqual([]);
      unmount();
    });
  });

  describe('updatePlayerLoState', () => {
    const playerStatePosts = () => callsTo('POST', 'playerLOState');

    it('updatePlayerLoState_default_postsTheBodyForTheCurrentInstance', async () => {
      const { result, unmount } = await load();

      await call(() => result.current.updatePlayerLoState({ body: { lastPlayingLoResourceId: 'r1' } }));

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}/users/user1/playerLOState?loId=course:1&loInstanceId=course:1_1`,
        method: 'POST',
        body: JSON.stringify({ lastPlayingLoResourceId: 'r1' }),
        headers: JSON_HEADERS,
      });
      unmount();
    });

    it('updatePlayerLoState_instanceIdArgument_takesPrecedenceOverTheLoadedInstance', async () => {
      const single = makeCourse({
        instances: [{ id: 'course:1_1', isDefault: true, state: 'Active' }],
      });
      const { result, unmount } = await load({ instanceId: 'course:1_9' }, 'course:1', single);
      expect(result.current.trainingInstance.id).toBe('course:1_1');

      await call(() => result.current.updatePlayerLoState({ body: {} }));

      expect(playerStatePosts()[0].url).toBe(
        `${API_URL}/users/user1/playerLOState?loId=course:1&loInstanceId=course:1_9`
      );
      unmount();
    });

    it('updatePlayerLoState_noInstanceId_fallsBackToTheEnrollmentInstance', async () => {
      const path = {
        id: 'personalizedPath:1',
        loType: PERSONALIZED_PATH,
        enrollment: { loInstance: { id: 'pp_inst' } },
      };
      const { result, unmount } = await load({}, 'personalizedPath:1', path);

      await call(() => result.current.updatePlayerLoState({ body: {} }));

      expect(playerStatePosts()[0].url).toBe(
        `${API_URL}/users/user1/playerLOState?loId=personalizedPath:1&loInstanceId=pp_inst`
      );
      unmount();
    });

    it('updatePlayerLoState_failure_isSwallowed', async () => {
      const { result, unmount } = await load();
      mocks.ajax.mockRejectedValue(new Error('x'));

      const value = await call(() => result.current.updatePlayerLoState({ body: {} }));

      expect(value).toBeUndefined();
      expect(mocks.almAlert).not.toHaveBeenCalled();
      unmount();
    });
  });

  describe('course instance mapping', () => {
    it('setSelectedInstanceInfo_selection_storesTheSelectionUnderTheCourseId', async () => {
      const { result, unmount } = await load();

      await call(async () =>
        result.current.setSelectedInstanceInfo('course:2_3', 'course:2', 'Course 2', true, 'Inst 3', 90)
      );

      expect(result.current.courseInstanceMapping).toEqual({
        'course:2': {
          instanceId: 'course:2_3',
          name: 'Course 2',
          isInstanceUpdated: true,
          instanceName: 'Inst 3',
          courseDuration: 90,
          isInstanceSwitchAllowed: true,
        },
      });
      unmount();
    });

    it('setSelectedInstanceInfo_switchNotAllowed_storesTheFlag', async () => {
      const { result, unmount } = await load();

      await call(async () =>
        result.current.setSelectedInstanceInfo('i', 'course:2', 'n', false, 'in', 1, false)
      );

      expect(result.current.courseInstanceMapping['course:2'].isInstanceSwitchAllowed).toBe(false);
      expect(result.current.courseInstanceMapping['course:2'].isInstanceUpdated).toBe(false);
      unmount();
    });

    it('setSelectedInstanceInfo_secondCourse_keepsTheExistingSelections', async () => {
      const { result, unmount } = await load();
      await call(async () => result.current.setSelectedInstanceInfo('i2', 'course:2', 'n2', false, 'a', 1));

      await call(async () => result.current.setSelectedInstanceInfo('i3', 'course:3', 'n3', false, 'b', 2));

      expect(Object.keys(result.current.courseInstanceMapping)).toEqual(['course:2', 'course:3']);
      expect(result.current.courseInstanceMapping['course:2'].instanceId).toBe('i2');
      expect(result.current.courseInstanceMapping['course:3'].instanceId).toBe('i3');
      unmount();
    });

    it('setInstancesForFlexLPOnLoad_info_replacesTheWholeMappingWithACopy', async () => {
      const { result, unmount } = await load();
      await call(async () => result.current.setSelectedInstanceInfo('i2', 'course:2', 'n2', false, 'a', 1));
      const info = { 'course:7': { instanceId: 'i7' } };

      await call(async () => result.current.setInstancesForFlexLPOnLoad(info));

      expect(result.current.courseInstanceMapping).toEqual(info);
      expect(result.current.courseInstanceMapping).not.toBe(info);
      unmount();
    });
  });

  describe('refreshTraining', () => {
    it('refresh_afterAHandler_reloadsTheTrainingAndExposesTheFreshData', async () => {
      const { result, unmount } = await load();
      const fresh = makeCourse({ title: 'fresh' });
      mocks.getTraining.mockResolvedValue(fresh);
      mocks.ajax.mockResolvedValue('{}');

      await call(() => result.current.updateRating(3, 'course:1_1'));

      expect(mocks.getTraining).toHaveBeenCalledTimes(2);
      expect(result.current.training).toBe(fresh);
      unmount();
    });
  });
});

const callSync = (fn: () => void) => {
  fn();
};
