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

// Value-asserting behaviour specs for utils/lo-utils.ts. Pure derivations (@utils/hooks,
// @utils/global.isAccAltCompletionEnabled, @utils/constants) run for real; only the REST /
// translation boundary is mocked.
jest.unmock('@utils/global');
jest.mock('@utils/restAdapter', () => ({ RestAdapter: { get: jest.fn(), ajax: jest.fn() } }));
jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn(),
  GetTranslationReplaced: jest.fn(),
  getPreferredLocalizedMetadata: jest.fn(),
}));

import {
  ACTIVITY,
  CERTIFICATION,
  COMPLETED,
  COMPLETION,
  CONTENT,
  COURSE,
  ELEARNING,
  JOBAID,
  LEARNING_PROGRAM,
  PERSONALIZED_PATH,
  PLAYER_CLOSE,
} from '@utils/constants';
import {
  areAllAttemptsDone,
  areAllMandatoryCoursesCompleted,
  checkIsLockedForDisplay,
  courseIsNotCrVcOrTimingEnabled,
  displayPendingRequirements,
  findSubLoToLaunchForFlexLp,
  getAllCoreContentModulesOfTraining,
  getAllCoursesOfTraining,
  getCourseToLaunchForFlexLP,
  getErrorMessage,
  getSubLoDetails,
  isAdminReset,
  isLockTimeOver,
  isReattemptAllowed,
  isTrainingIncomplete,
  remainingAttempts,
  remainingTime,
  shouldResetAttempt,
  shouldShowContinueButton,
} from '@utils/lo-utils';
import { GetTranslation } from '@utils/translationService';

const NOW = new Date('2024-06-01T12:00:00.000Z');

const grade = (over: any = {}) => ({ id: 'g', ...over }) as any;
const enrolledCourse = (id: string, startedModules: boolean, enrollment: any = {}): any => ({
  id,
  loType: COURSE,
  enrollment: {
    id: `enr:${id}`,
    state: 'STARTED',
    loResourceGrades: [grade({ dateStarted: startedModules ? '2024-01-01' : undefined })],
    ...enrollment,
  },
});
const lp = (id: string, subLOs: any[], over: any = {}): any => ({
  id,
  loType: LEARNING_PROGRAM,
  subLOs,
  ...over,
});

beforeEach(() => {
  (GetTranslation as jest.Mock).mockImplementation((key: string) => key);
});

describe('shouldShowContinueButton', () => {
  it('shouldShowContinueButton_notEnrolled_returnsFalseEvenWhenModulesWereLaunched', () => {
    const course = enrolledCourse('course:1', true);

    expect(shouldShowContinueButton(false, true, course, false)).toBe(false);
    expect(shouldShowContinueButton(false, false, lp('lp:1', [course]), false)).toBe(false);
  });

  it('shouldShowContinueButton_courseWithStartedModule_returnsTrue', () => {
    expect(shouldShowContinueButton(true, true, enrolledCourse('course:1', true), false)).toBe(
      true
    );
  });

  it('shouldShowContinueButton_courseWithOneStartedAndOneUnstartedModule_returnsTrue', () => {
    const course = enrolledCourse('course:1', false, {
      loResourceGrades: [grade({ dateStarted: undefined }), grade({ dateStarted: '2024-01-01' })],
    });

    expect(shouldShowContinueButton(true, true, course, false)).toBe(true);
  });

  it('shouldShowContinueButton_courseWithNoStartedModule_returnsFalse', () => {
    expect(shouldShowContinueButton(true, true, enrolledCourse('course:1', false), false)).toBe(
      false
    );
  });

  it('shouldShowContinueButton_courseWithoutEnrollmentGrades_returnsExactFalse', () => {
    const course: any = { id: 'course:1', loType: COURSE, enrollment: {} };

    expect(shouldShowContinueButton(true, true, course, false)).toBe(false);
  });

  it('shouldShowContinueButton_courseLaunchedFlagIgnoresIsFlexLp_stillUsesCourseRule', () => {
    expect(shouldShowContinueButton(true, true, enrolledCourse('course:1', false), true)).toBe(
      false
    );
  });

  it('shouldShowContinueButton_lpWithStartedCourseInProgress_returnsTrue', () => {
    const training = lp('lp:1', [enrolledCourse('course:1', false), enrolledCourse('course:2', true)], {
      enrollment: { state: 'STARTED', progressPercent: 10 },
    });

    expect(shouldShowContinueButton(true, false, training, false)).toBe(true);
  });

  it('shouldShowContinueButton_lpWithStartedCourseButCompleted_returnsFalse', () => {
    const training = lp('lp:1', [enrolledCourse('course:2', true)], {
      enrollment: { state: COMPLETED, progressPercent: 100 },
    });

    expect(shouldShowContinueButton(true, false, training, false)).toBe(false);
  });

  it('shouldShowContinueButton_lpWithNoStartedCourse_returnsFalse', () => {
    const training = lp('lp:1', [enrolledCourse('course:1', false)], {
      enrollment: { state: 'STARTED', progressPercent: 0 },
    });

    expect(shouldShowContinueButton(true, false, training, false)).toBe(false);
  });

  it('shouldShowContinueButton_certificationWithNestedLpCourseStarted_looksThroughNestedLevels', () => {
    const nested = lp('lp:1', [enrolledCourse('course:9', true)]);
    const cert: any = {
      id: 'cert:1',
      loType: CERTIFICATION,
      subLOs: [nested],
      enrollment: { state: 'STARTED', progressPercent: 30 },
    };

    expect(shouldShowContinueButton(true, false, cert, false)).toBe(true);
  });

  describe('flex LP with enforced sub-LO order and no progress', () => {
    const flexTraining = (subLOs: any[], over: any = {}) =>
      lp('lp:1', subLOs, {
        isSubLoOrderEnforced: true,
        enrollment: { state: 'STARTED', progressPercent: 0 },
        sections: [{ loIds: subLOs.map(s => s.id) }],
        ...over,
      });

    it('shouldShowContinueButton_flexFirstCourseStarted_returnsTrue', () => {
      const training = flexTraining([enrolledCourse('course:1', true), enrolledCourse('course:2', false)]);

      expect(shouldShowContinueButton(true, false, training, true)).toBe(true);
    });

    it('shouldShowContinueButton_flexFirstCourseNotStartedButLaterOneIs_returnsFalse', () => {
      const training = flexTraining([enrolledCourse('course:1', false), enrolledCourse('course:2', true)]);

      expect(shouldShowContinueButton(true, false, training, true)).toBe(false);
    });

    it('shouldShowContinueButton_flexFirstSubLoIsLpWithStartedCourse_usesItsFirstCourse', () => {
      const training = flexTraining([
        lp('lp:inner', [enrolledCourse('course:5', true)], { loType: LEARNING_PROGRAM }),
        enrolledCourse('course:6', false),
      ]);

      expect(shouldShowContinueButton(true, false, training, true)).toBe(true);
    });

    it('shouldShowContinueButton_flexFirstSubLoIsLpWhoseFirstCourseNotStarted_returnsFalse', () => {
      const training = flexTraining([
        lp('lp:inner', [enrolledCourse('course:5', false), enrolledCourse('course:7', true)]),
      ]);

      expect(shouldShowContinueButton(true, false, training, true)).toBe(false);
    });

    it('shouldShowContinueButton_flexButOrderNotEnforced_fallsBackToAnyCourseStartedRule', () => {
      const training = flexTraining(
        [enrolledCourse('course:1', false), enrolledCourse('course:2', true)],
        { isSubLoOrderEnforced: false }
      );

      expect(shouldShowContinueButton(true, false, training, true)).toBe(true);
    });

    it('shouldShowContinueButton_flexWithProgress_fallsBackToAnyCourseStartedRule', () => {
      const training = flexTraining(
        [enrolledCourse('course:1', false), enrolledCourse('course:2', true)],
        { enrollment: { state: 'STARTED', progressPercent: 20 } }
      );

      expect(shouldShowContinueButton(true, false, training, true)).toBe(true);
    });

    it('shouldShowContinueButton_enforcedOrderButNotFlex_fallsBackToAnyCourseStartedRule', () => {
      const training = flexTraining([enrolledCourse('course:1', false), enrolledCourse('course:2', true)]);

      expect(shouldShowContinueButton(true, false, training, false)).toBe(true);
    });
  });
});

describe('getAllCoursesOfTraining', () => {
  it('getAllCoursesOfTraining_nestedStructure_flattensCoursesInOrder', () => {
    const c1 = { id: 'course:1', loType: COURSE } as any;
    const c2 = { id: 'course:2', loType: COURSE } as any;
    const c3 = { id: 'course:3', loType: COURSE } as any;
    const training = lp('lp:1', [c1, lp('lp:2', [c2]), c3]);

    expect(getAllCoursesOfTraining(training)).toEqual([c1, c2, c3]);
  });

  it('getAllCoursesOfTraining_noSubLOs_returnsEmptyArray', () => {
    expect(getAllCoursesOfTraining({ id: 'lp:1', loType: LEARNING_PROGRAM } as any)).toEqual([]);
  });
});

describe('shouldResetAttempt', () => {
  const resource = (over: any = {}): any => ({
    id: 'course:1_2_3_0',
    multipleAttempt: { attemptDuration: 30, maxAttemptCount: 3, attemptEndCriteria: COMPLETION },
    learnerAttemptInfo: { currentAttemptNumber: 1 },
    ...over,
  });
  const training = { isMqaEnabled: true } as any;

  it('shouldResetAttempt_mqaDisabled_returnsNull', () => {
    expect(shouldResetAttempt({ isMqaEnabled: false } as any, resource(), {} as any)).toBeNull();
  });

  it('shouldResetAttempt_noGradeAndAttemptDurationSet_returnsTrue', () => {
    expect(shouldResetAttempt(training, resource(), { loResourceGrades: [] } as any)).toBe(true);
  });

  it('shouldResetAttempt_noGradeAndZeroAttemptDuration_returnsFalse', () => {
    const res = resource({ multipleAttempt: { attemptDuration: 0, maxAttemptCount: 3 } });

    expect(shouldResetAttempt(training, res, { loResourceGrades: [] } as any)).toBe(false);
  });

  it('shouldResetAttempt_noGradeAndNoMultipleAttemptConfig_returnsFalse', () => {
    expect(shouldResetAttempt(training, resource({ multipleAttempt: undefined }), undefined as any)).toBe(
      false
    );
  });

  it('shouldResetAttempt_matchingGradeStartedWithPlayerClose_returnsNotAdminReset', () => {
    const res = resource({
      multipleAttempt: { attemptDuration: 30, maxAttemptCount: 3, attemptEndCriteria: PLAYER_CLOSE },
      learnerAttemptInfo: { currentAttemptNumber: 2 },
    });
    const enrollment: any = {
      loResourceGrades: [grade({ id: 'course:1_2_3_0', dateStarted: '2024-01-01' })],
    };

    expect(shouldResetAttempt(training, res, enrollment)).toBe(true);
  });

  it('shouldResetAttempt_matchingGradeStartedWithPlayerCloseAndAdminReset_returnsFalse', () => {
    const res = resource({
      multipleAttempt: { attemptDuration: 30, maxAttemptCount: 3, attemptEndCriteria: PLAYER_CLOSE },
      learnerAttemptInfo: { currentAttemptNumber: 4 },
    });
    const enrollment: any = {
      loResourceGrades: [grade({ id: 'course:1_2_3_0', dateStarted: '2024-01-01' })],
    };

    expect(shouldResetAttempt(training, res, enrollment)).toBe(false);
  });

  it('shouldResetAttempt_onlyUnrelatedGradeStarted_treatsResourceAsNotStarted', () => {
    const res = resource({
      multipleAttempt: { attemptDuration: 30, maxAttemptCount: 3, attemptEndCriteria: PLAYER_CLOSE },
      learnerAttemptInfo: { currentAttemptNumber: 4 },
    });
    const enrollment: any = {
      loResourceGrades: [grade({ id: 'course:9_9_9_0', dateStarted: '2024-01-01' })],
    };

    expect(shouldResetAttempt(training, res, enrollment)).toBe(true);
  });

  it('shouldResetAttempt_firstMatchingGradeWins_ignoresLaterMatches', () => {
    const res = resource({
      multipleAttempt: { attemptDuration: 30, maxAttemptCount: 3, attemptEndCriteria: PLAYER_CLOSE },
      learnerAttemptInfo: { currentAttemptNumber: 4 },
    });
    const enrollment: any = {
      loResourceGrades: [
        grade({ id: 'course:1_2_3_0', dateStarted: undefined }),
        grade({ id: 'course:1_2_3_0', dateStarted: '2024-01-01' }),
      ],
    };

    expect(shouldResetAttempt(training, res, enrollment)).toBe(true);
  });
});

describe('remainingAttempts / areAllAttemptsDone / isAdminReset', () => {
  it('remainingAttempts_currentAttemptSet_subtractsCurrentFromMax', () => {
    expect(
      remainingAttempts({ maxAttemptCount: 5 } as any, { currentAttemptNumber: 2, attemptsFinishedCount: 4 } as any)
    ).toBe(3);
  });

  it('remainingAttempts_noCurrentAttempt_subtractsFinishedFromMax', () => {
    expect(
      remainingAttempts({ maxAttemptCount: 5 } as any, { attemptsFinishedCount: 4 } as any)
    ).toBe(1);
  });

  it('remainingAttempts_exactlyZeroLeft_returnsZero', () => {
    expect(
      remainingAttempts({ maxAttemptCount: 3 } as any, { attemptsFinishedCount: 3 } as any)
    ).toBe(0);
  });

  it('remainingAttempts_exactlyZeroLeftWithPlayerCloseAndCurrentAttempt_returnsZero', () => {
    expect(
      remainingAttempts(
        { maxAttemptCount: 3, attemptEndCriteria: PLAYER_CLOSE } as any,
        { currentAttemptNumber: 3 } as any
      )
    ).toBe(0);
  });

  it('remainingAttempts_overMaxWithPlayerCloseButNoCurrentAttempt_returnsZero', () => {
    expect(
      remainingAttempts(
        { maxAttemptCount: 3, attemptEndCriteria: PLAYER_CLOSE } as any,
        { attemptsFinishedCount: 4 } as any
      )
    ).toBe(0);
  });

  it('remainingAttempts_overMaxWithPlayerCloseAndCurrentAttempt_returnsOne', () => {
    expect(
      remainingAttempts(
        { maxAttemptCount: 3, attemptEndCriteria: PLAYER_CLOSE } as any,
        { currentAttemptNumber: 4 } as any
      )
    ).toBe(1);
  });

  it('remainingAttempts_overMaxWithCompletionCriteriaAndNoOpenAttempt_returnsZero', () => {
    expect(
      remainingAttempts(
        { maxAttemptCount: 3, attemptEndCriteria: COMPLETION } as any,
        { currentAttemptNumber: 4 } as any
      )
    ).toBe(0);
  });

  it('remainingAttempts_overMaxWithAttemptStartedButNotEnded_returnsOne', () => {
    expect(
      remainingAttempts(
        { maxAttemptCount: 3, attemptEndCriteria: COMPLETION } as any,
        { currentAttemptNumber: 4, currentAttemptStartTime: 't1' } as any
      )
    ).toBe(1);
  });

  it('remainingAttempts_overMaxWithAttemptStartedAndEnded_returnsZero', () => {
    expect(
      remainingAttempts(
        { maxAttemptCount: 3, attemptEndCriteria: COMPLETION } as any,
        { currentAttemptNumber: 4, currentAttemptStartTime: 't1', currentAttemptEndTime: 't2' } as any
      )
    ).toBe(0);
  });

  it('areAllAttemptsDone_infiniteAttempts_returnsFalseEvenWhenNoneRemain', () => {
    expect(
      areAllAttemptsDone(
        { maxAttemptCount: 1, infiniteAttempts: true } as any,
        { attemptsFinishedCount: 1 } as any
      )
    ).toBe(false);
  });

  it('areAllAttemptsDone_noneRemaining_returnsTrue', () => {
    expect(
      areAllAttemptsDone({ maxAttemptCount: 2 } as any, { attemptsFinishedCount: 2 } as any)
    ).toBe(true);
  });

  it('areAllAttemptsDone_someRemaining_returnsFalse', () => {
    expect(
      areAllAttemptsDone({ maxAttemptCount: 2 } as any, { attemptsFinishedCount: 1 } as any)
    ).toBe(false);
  });

  it.each([
    [{ maxAttemptCount: 3 }, { currentAttemptNumber: 4 }, true],
    [{ maxAttemptCount: 3 }, { currentAttemptNumber: 3 }, false],
    [{ maxAttemptCount: 3, infiniteAttempts: true }, { currentAttemptNumber: 9 }, false],
    [{ maxAttemptCount: 3 }, { currentAttemptNumber: 0 }, false],
    [{ maxAttemptCount: 3 }, undefined, false],
  ])('isAdminReset_%j_%j_returns%p', (multipleAttempt, learnerAttemptInfo, expected) => {
    expect(Boolean(isAdminReset({ multipleAttempt, learnerAttemptInfo } as any))).toBe(expected);
  });
});

describe('isReattemptAllowed / remainingTime / isLockTimeOver', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60000).toISOString();
  const res = (multipleAttempt: any, learnerAttemptInfo: any = {}): any => ({
    multipleAttempt: { maxAttemptCount: 5, ...multipleAttempt },
    learnerAttemptInfo: { attemptsFinishedCount: 1, ...learnerAttemptInfo },
  });
  const started = grade({ dateStarted: '2024-01-01' });

  it('remainingTime_attemptEndedBeforeCoolOff_returnsExactSecondsLeft', () => {
    expect(remainingTime(20, minutesAgo(10))).toBe(600);
  });

  it('remainingTime_fractionalSecondsLeft_roundsDown', () => {
    const endTime = new Date(NOW.getTime() - 10 * 60000 - 500).toISOString();

    expect(remainingTime(20, endTime)).toBe(599);
  });

  it('remainingTime_coolOffAlreadyElapsed_returnsNegativeSeconds', () => {
    expect(remainingTime(5, minutesAgo(10))).toBe(-300);
  });

  it('isLockTimeOver_noAttemptEndTime_returnsTrue', () => {
    expect(isLockTimeOver(30, undefined as any)).toBe(true);
  });

  it('isLockTimeOver_exactlyAtBoundary_returnsTrue', () => {
    expect(isLockTimeOver(10, minutesAgo(10))).toBe(true);
  });

  it('isLockTimeOver_oneSecondBeforeBoundary_returnsFalse', () => {
    const endTime = new Date(NOW.getTime() - 10 * 60000 + 1000).toISOString();

    expect(isLockTimeOver(10, endTime)).toBe(false);
  });

  it('isReattemptAllowed_moduleNotStarted_returnsFalse', () => {
    expect(isReattemptAllowed(res({}), grade({}))).toBe(false);
  });

  it('isReattemptAllowed_stopOnSuccessAndCompletedWithSuccess_returnsFalse', () => {
    const completed = grade({ dateStarted: 'd', completed: true, dateSuccess: 'd2' });

    expect(isReattemptAllowed(res({ stopAttemptOnSuccessfulComplete: true }), completed)).toBe(false);
  });

  it('isReattemptAllowed_completedWithSuccessButStopFlagOff_returnsTrue', () => {
    const completed = grade({ dateStarted: 'd', completed: true, dateSuccess: 'd2' });

    expect(isReattemptAllowed(res({ stopAttemptOnSuccessfulComplete: false }), completed)).toBe(true);
  });

  it('isReattemptAllowed_stopOnSuccessButNotCompleted_returnsTrue', () => {
    expect(isReattemptAllowed(res({ stopAttemptOnSuccessfulComplete: true }), started)).toBe(true);
  });

  it('isReattemptAllowed_allAttemptsUsed_returnsFalse', () => {
    expect(
      isReattemptAllowed(res({ maxAttemptCount: 2 }, { attemptsFinishedCount: 2 }), started)
    ).toBe(false);
  });

  it('isReattemptAllowed_playerCloseWithLockElapsed_returnsTrue', () => {
    const r = res(
      { timeBetweenAttempts: 10, attemptEndCriteria: PLAYER_CLOSE },
      { lastAttemptEndTime: minutesAgo(11) }
    );

    expect(isReattemptAllowed(r, started)).toBe(true);
  });

  it('isReattemptAllowed_playerCloseWithLockStillRunning_returnsFalse', () => {
    const r = res(
      { timeBetweenAttempts: 10, attemptEndCriteria: PLAYER_CLOSE },
      { lastAttemptEndTime: minutesAgo(9) }
    );

    expect(isReattemptAllowed(r, started)).toBe(false);
  });

  it('isReattemptAllowed_completionCriteriaNoCurrentAttemptLockElapsed_returnsTrue', () => {
    const r = res(
      { timeBetweenAttempts: 10, attemptEndCriteria: COMPLETION },
      { lastAttemptEndTime: minutesAgo(11) }
    );

    expect(isReattemptAllowed(r, started)).toBe(true);
  });

  it('isReattemptAllowed_completionCriteriaNoCurrentAttemptLockRunning_returnsFalse', () => {
    const r = res(
      { timeBetweenAttempts: 10, attemptEndCriteria: COMPLETION },
      { lastAttemptEndTime: minutesAgo(1) }
    );

    expect(isReattemptAllowed(r, started)).toBe(false);
  });

  it('isReattemptAllowed_completionCriteriaWithAttemptInProgress_returnsFalseEvenAfterLock', () => {
    const r = res(
      { timeBetweenAttempts: 10, attemptEndCriteria: COMPLETION },
      { lastAttemptEndTime: minutesAgo(60), currentAttemptNumber: 2 }
    );

    expect(isReattemptAllowed(r, started)).toBe(false);
  });

  it('isReattemptAllowed_noLockPeriod_returnsTrue', () => {
    const r = res({ attemptEndCriteria: PLAYER_CLOSE }, { lastAttemptEndTime: minutesAgo(1) });

    expect(isReattemptAllowed(r, started)).toBe(true);
  });

  it('isReattemptAllowed_lockPeriodWithUnknownCriteria_returnsTrue', () => {
    const r = res(
      { timeBetweenAttempts: 10, attemptEndCriteria: 'OTHER' },
      { lastAttemptEndTime: minutesAgo(1) }
    );

    expect(isReattemptAllowed(r, started)).toBe(true);
  });
});

describe('displayPendingRequirements', () => {
  const run = (
    pending: boolean,
    parentPrereq: boolean,
    parentOrder: boolean,
    isLP: boolean,
    isCert: boolean
  ) => {
    const alert = jest.fn();
    displayPendingRequirements(pending, parentPrereq, parentOrder, isLP, isCert, alert);
    return alert;
  };

  it('displayPendingRequirements_noPendingNoOrder_showsGenericSkipOrderedCourseMessage', () => {
    const alert = run(false, false, false, false, false);

    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert).toHaveBeenCalledWith(true, 'alm.overview.cannot.skip.ordered.course', 'error');
    expect(GetTranslation).toHaveBeenCalledWith('alm.overview.cannot.skip.ordered.course', true);
  });

  it('displayPendingRequirements_pendingWithParentEnforcedPrereqInLp_showsLpPrereqMessage', () => {
    expect(run(true, true, false, true, false)).toHaveBeenCalledWith(
      true,
      `alm.overview.error.unmetPreReqMessage.${LEARNING_PROGRAM}`,
      'error'
    );
  });

  it('displayPendingRequirements_pendingWithParentEnforcedButNotInLp_showsCoursePrereqMessage', () => {
    expect(run(true, true, false, false, true)).toHaveBeenCalledWith(
      true,
      `alm.overview.error.unmetPreReqMessage.${COURSE}`,
      'error'
    );
  });

  it('displayPendingRequirements_pendingInLpWithoutParentEnforcedPrereq_showsCoursePrereqMessage', () => {
    expect(run(true, false, false, true, false)).toHaveBeenCalledWith(
      true,
      `alm.overview.error.unmetPreReqMessage.${COURSE}`,
      'error'
    );
  });

  it('displayPendingRequirements_pendingAndParentOrder_prereqMessageTakesPriority', () => {
    expect(run(true, false, true, true, false)).toHaveBeenCalledWith(
      true,
      `alm.overview.error.unmetPreReqMessage.${COURSE}`,
      'error'
    );
  });

  it.each([
    [true, false, LEARNING_PROGRAM],
    [false, true, CERTIFICATION],
    [false, false, COURSE],
    [true, true, LEARNING_PROGRAM],
  ])('displayPendingRequirements_parentOrderEnforced_lp%p_cert%p_uses%s', (isLP, isCert, type) => {
    expect(run(false, false, true, isLP, isCert)).toHaveBeenCalledWith(
      true,
      `alm.overview.cannot.skip.ordered.${type}`,
      'error'
    );
  });
});

describe('checkIsLockedForDisplay / isTrainingIncomplete', () => {
  const account = { alternateCompletionEnabled: false } as any;
  const incompleteInstance = {} as any;
  const completedInstance = { enrollment: { state: COMPLETED } } as any;
  const training = { id: 'course:1' } as any;

  const check = (over: {
    locked?: boolean;
    training?: any;
    instance?: any;
    enforced?: boolean;
    lp?: boolean;
    cert?: boolean;
    parentEnrolled?: boolean;
    prereqLO?: boolean | undefined;
    account?: any;
  }) =>
    checkIsLockedForDisplay(
      over.locked ?? false,
      over.training ?? training,
      over.instance ?? incompleteInstance,
      over.enforced ?? false,
      over.lp ?? false,
      over.cert ?? false,
      over.parentEnrolled ?? false,
      'prereqLO' in over ? (over.prereqLO as any) : undefined,
      over.account ?? account
    );

  it('checkIsLockedForDisplay_lockedAndIncomplete_returnsTrue', () => {
    expect(check({ locked: true })).toBe(true);
  });

  it('checkIsLockedForDisplay_lockedButCompleted_returnsFalse', () => {
    expect(check({ locked: true, instance: completedInstance })).toBe(false);
  });

  it('checkIsLockedForDisplay_lockedButCompletedAtFullProgress_returnsFalse', () => {
    const instance = { enrollment: { state: 'STARTED', progressPercent: 100 } } as any;

    expect(check({ locked: true, instance })).toBe(false);
  });

  it('checkIsLockedForDisplay_notLockedAndNoEnforcedPrereq_returnsFalse', () => {
    expect(check({ locked: false })).toBe(false);
  });

  it('checkIsLockedForDisplay_lockedButAlternateCompleteEnabled_returnsFalse', () => {
    const alt = { alternateCompletionEnabled: true } as any;

    expect(check({ locked: true, account: alt, training: { id: 'c', isAlternateComplete: true } })).toBe(
      false
    );
  });

  it('checkIsLockedForDisplay_alternateCompleteButAccountFeatureOff_stillLocked', () => {
    expect(check({ locked: true, training: { id: 'c', isAlternateComplete: true } })).toBe(true);
  });

  it('checkIsLockedForDisplay_alternateFeatureOnButCourseNotAlternateComplete_stillLocked', () => {
    const alt = { alternateCompletionEnabled: true } as any;

    expect(check({ locked: true, account: alt })).toBe(true);
  });

  it('checkIsLockedForDisplay_enforcedPrereqStandaloneCourse_returnsTrue', () => {
    expect(check({ enforced: true })).toBe(true);
  });

  it('checkIsLockedForDisplay_enforcedPrereqInLpWithEnrolledParent_returnsTrue', () => {
    expect(check({ enforced: true, lp: true, parentEnrolled: true })).toBe(true);
  });

  it('checkIsLockedForDisplay_enforcedPrereqInLpWithUnenrolledParent_returnsFalse', () => {
    expect(check({ enforced: true, lp: true, parentEnrolled: false })).toBe(false);
  });

  it('checkIsLockedForDisplay_enforcedPrereqInCertificationWithUnenrolledParent_returnsFalse', () => {
    expect(check({ enforced: true, cert: true, parentEnrolled: false })).toBe(false);
  });

  it('checkIsLockedForDisplay_enforcedPrereqInCertificationWithEnrolledParent_returnsTrue', () => {
    expect(check({ enforced: true, cert: true, parentEnrolled: true })).toBe(true);
  });

  it('checkIsLockedForDisplay_enforcedButItIsThePrerequisiteLo_returnsFalse', () => {
    expect(check({ enforced: true, prereqLO: true })).toBe(false);
  });

  it('checkIsLockedForDisplay_prerequisiteFlagOmitted_defaultsToNotPrerequisite', () => {
    expect(check({ enforced: true, prereqLO: undefined })).toBe(true);
  });

  it('isTrainingIncomplete_noEnrollmentOnInstance_returnsTrue', () => {
    expect(isTrainingIncomplete(training, incompleteInstance, account)).toBe(true);
  });

  it('isTrainingIncomplete_instanceEnrollmentCompleted_returnsFalse', () => {
    expect(isTrainingIncomplete(training, completedInstance, account)).toBe(false);
  });

  it('isTrainingIncomplete_instanceEnrollmentStarted_returnsTrue', () => {
    const instance = { enrollment: { state: 'STARTED', progressPercent: 50 } } as any;

    expect(isTrainingIncomplete(training, instance, account)).toBe(true);
  });
});

describe('flex LP launch target resolution', () => {
  const validCourse = (id: string): any => ({
    id,
    loType: COURSE,
    enrollment: { id: `enr:${id}`, loInstance: { id: `inst:${id}` } },
  });
  const course = (id: string, enrollment?: any): any => ({ id, loType: COURSE, enrollment });

  it('getCourseToLaunchForFlexLP_firstValidEnrolledCourse_isReturned', () => {
    const target = validCourse('course:2');
    const training = lp('lp:1', [course('course:1'), target, validCourse('course:3')]);

    expect(getCourseToLaunchForFlexLP(training)).toBe(target);
  });

  it('getCourseToLaunchForFlexLP_skipsEnrollmentWithPlaceholderId', () => {
    const target = validCourse('course:3');
    const invalid = course('course:1', { id: 'enr:-1', loInstance: { id: 'inst:1' } });

    expect(getCourseToLaunchForFlexLP(lp('lp:1', [invalid, target]))).toBe(target);
  });

  it('getCourseToLaunchForFlexLP_skipsPlaceholderInstanceId', () => {
    const target = validCourse('course:3');
    const invalid = course('course:1', { id: 'enr:1', loInstance: { id: 'inst:-1' } });

    expect(getCourseToLaunchForFlexLP(lp('lp:1', [invalid, target]))).toBe(target);
  });

  it('getCourseToLaunchForFlexLP_skipsEnrollmentWithoutLoInstance', () => {
    const target = validCourse('course:3');
    const invalid = course('course:1', { id: 'enr:1' });

    expect(getCourseToLaunchForFlexLP(lp('lp:1', [invalid, target]))).toBe(target);
  });

  it('getCourseToLaunchForFlexLP_findsCourseInsideNestedLp', () => {
    const target = validCourse('course:5');

    expect(getCourseToLaunchForFlexLP(lp('lp:1', [lp('lp:2', [target])]))).toBe(target);
  });

  it('getCourseToLaunchForFlexLP_noValidCourse_returnsUndefined', () => {
    expect(getCourseToLaunchForFlexLP(lp('lp:1', [course('course:1')]))).toBeUndefined();
  });

  it('findSubLoToLaunchForFlexLp_emptySection_returnsEmptyObject', () => {
    expect(findSubLoToLaunchForFlexLp([])).toEqual({});
  });

  it('findSubLoToLaunchForFlexLp_firstCourseValid_returnsItAndIgnoresLaterOnes', () => {
    const first = validCourse('course:1');

    expect(findSubLoToLaunchForFlexLp([first, validCourse('course:2')])).toBe(first);
  });

  it('findSubLoToLaunchForFlexLp_firstCourseInvalid_returnsNextValidCourse', () => {
    const second = validCourse('course:2');

    expect(findSubLoToLaunchForFlexLp([course('course:1'), second])).toBe(second);
  });

  it('findSubLoToLaunchForFlexLp_allCoursesInvalid_returnsEmptyObject', () => {
    expect(findSubLoToLaunchForFlexLp([course('course:1'), course('course:2')])).toEqual({});
  });

  it('findSubLoToLaunchForFlexLp_lpWithLaunchableCourse_returnsThatCourse', () => {
    const inner = validCourse('course:7');

    expect(findSubLoToLaunchForFlexLp([lp('lp:1', [inner]), validCourse('course:8')])).toBe(inner);
  });

  it('findSubLoToLaunchForFlexLp_lpWithoutLaunchableCourse_continuesToNextSubLo', () => {
    const next = validCourse('course:8');

    expect(findSubLoToLaunchForFlexLp([lp('lp:1', [course('course:7')]), next])).toBe(next);
  });

  it('findSubLoToLaunchForFlexLp_onlyLpWithoutLaunchableCourse_returnsUndefined', () => {
    expect(findSubLoToLaunchForFlexLp([lp('lp:1', [course('course:7')])])).toBeUndefined();
  });

  it('findSubLoToLaunchForFlexLp_certificationSubLo_isIgnored', () => {
    const cert: any = { id: 'cert:1', loType: CERTIFICATION, enrollment: validCourse('x').enrollment };
    const target = validCourse('course:2');

    expect(findSubLoToLaunchForFlexLp([cert, target])).toBe(target);
  });

  it('getSubLoDetails_idPresent_returnsThatSubLo', () => {
    const a = { id: 'course:1' } as any;
    const b = { id: 'course:2' } as any;

    expect(getSubLoDetails([a, b], 'course:2')).toBe(b);
  });

  it('getSubLoDetails_idMissing_returnsEmptyObject', () => {
    expect(getSubLoDetails([{ id: 'course:1' } as any], 'course:9')).toEqual({});
  });
});

describe('areAllMandatoryCoursesCompleted', () => {
  const done = (over: any = {}): any => ({ enrollment: { state: COMPLETED }, ...over });
  const open = (over: any = {}): any => ({ enrollment: { state: 'STARTED', progressPercent: 10 }, ...over });
  const accountOff = { alternateCompletionEnabled: false } as any;
  const accountOn = { alternateCompletionEnabled: true } as any;

  it('areAllMandatoryCoursesCompleted_modulesNotMandatory_returnsTrueWithNothingDone', () => {
    expect(
      areAllMandatoryCoursesCompleted({ modulesMandatory: false, subLOs: [open()] } as any, accountOff)
    ).toBe(true);
  });

  it('areAllMandatoryCoursesCompleted_noSubLos_returnsTrue', () => {
    expect(areAllMandatoryCoursesCompleted({ modulesMandatory: true } as any, accountOff)).toBe(true);
  });

  it('areAllMandatoryCoursesCompleted_noCompletionCountAndOneOpen_returnsFalse', () => {
    expect(
      areAllMandatoryCoursesCompleted(
        { modulesMandatory: true, subLOs: [done(), done(), open()] } as any,
        accountOff
      )
    ).toBe(false);
  });

  it('areAllMandatoryCoursesCompleted_noCompletionCountAndAllDone_returnsTrue', () => {
    expect(
      areAllMandatoryCoursesCompleted(
        { modulesMandatory: true, subLOs: [done(), done()] } as any,
        accountOff
      )
    ).toBe(true);
  });

  it('areAllMandatoryCoursesCompleted_completionCountReached_returnsTrueDespiteOpenCourse', () => {
    expect(
      areAllMandatoryCoursesCompleted(
        { modulesMandatory: true, loResourceCompletionCount: 2, subLOs: [done(), done(), open()] } as any,
        accountOff
      )
    ).toBe(true);
  });

  it('areAllMandatoryCoursesCompleted_oneBelowCompletionCount_returnsFalse', () => {
    expect(
      areAllMandatoryCoursesCompleted(
        { modulesMandatory: true, loResourceCompletionCount: 2, subLOs: [done(), open(), open()] } as any,
        accountOff
      )
    ).toBe(false);
  });

  it('areAllMandatoryCoursesCompleted_courseAtFullProgressWithoutCompletedState_counts', () => {
    const full = { enrollment: { state: 'STARTED', progressPercent: 100 } } as any;

    expect(
      areAllMandatoryCoursesCompleted({ modulesMandatory: true, subLOs: [full] } as any, accountOff)
    ).toBe(true);
  });

  it('areAllMandatoryCoursesCompleted_alternateCompleteWithFeatureOn_counts', () => {
    const alt = { isAlternateComplete: true } as any;

    expect(
      areAllMandatoryCoursesCompleted({ modulesMandatory: true, subLOs: [alt] } as any, accountOn)
    ).toBe(true);
  });

  it('areAllMandatoryCoursesCompleted_alternateCompleteWithFeatureOff_doesNotCount', () => {
    const alt = { isAlternateComplete: true } as any;

    expect(
      areAllMandatoryCoursesCompleted({ modulesMandatory: true, subLOs: [alt] } as any, accountOff)
    ).toBe(false);
  });

  it('areAllMandatoryCoursesCompleted_featureOnButCourseNotAlternateComplete_doesNotCount', () => {
    expect(
      areAllMandatoryCoursesCompleted({ modulesMandatory: true, subLOs: [open()] } as any, accountOn)
    ).toBe(false);
  });
});

describe('courseIsNotCrVcOrTimingEnabled', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  const minutesAhead = (m: number) => new Date(NOW.getTime() + m * 60000).toISOString();
  const classroom = (minutes?: number): any => ({
    resourceType: 'Classroom',
    resources: [{ dateStart: minutes === undefined ? undefined : minutesAhead(minutes) }],
  });

  it('courseIsNotCrVcOrTimingEnabled_elearningModule_returnsTrue', () => {
    expect(courseIsNotCrVcOrTimingEnabled([{ resourceType: ELEARNING } as any])).toBe(true);
  });

  it('courseIsNotCrVcOrTimingEnabled_activityModule_returnsTrue', () => {
    expect(courseIsNotCrVcOrTimingEnabled([{ resourceType: ACTIVITY } as any])).toBe(true);
  });

  it('courseIsNotCrVcOrTimingEnabled_noModules_returnsFalse', () => {
    expect(courseIsNotCrVcOrTimingEnabled([])).toBe(false);
  });

  it('courseIsNotCrVcOrTimingEnabled_classroomMoreThan15MinutesAway_returnsFalse', () => {
    expect(courseIsNotCrVcOrTimingEnabled([classroom(60)])).toBe(false);
  });

  it('courseIsNotCrVcOrTimingEnabled_classroomExactly15MinutesAway_returnsFalse', () => {
    expect(courseIsNotCrVcOrTimingEnabled([classroom(15)])).toBe(false);
  });

  it('courseIsNotCrVcOrTimingEnabled_classroomJustUnder15MinutesAway_returnsTrue', () => {
    expect(courseIsNotCrVcOrTimingEnabled([classroom(14.9)])).toBe(true);
  });

  it('courseIsNotCrVcOrTimingEnabled_classroomAlreadyStarted_returnsTrue', () => {
    expect(courseIsNotCrVcOrTimingEnabled([classroom(-30)])).toBe(true);
  });

  it('courseIsNotCrVcOrTimingEnabled_classroomWithoutStartDate_returnsFalse', () => {
    expect(courseIsNotCrVcOrTimingEnabled([classroom(undefined)])).toBe(false);
  });

  it('courseIsNotCrVcOrTimingEnabled_futureClassroomPlusElearning_returnsTrue', () => {
    expect(
      courseIsNotCrVcOrTimingEnabled([classroom(120), { resourceType: ELEARNING } as any])
    ).toBe(true);
  });

  it('courseIsNotCrVcOrTimingEnabled_onlyOneOfSeveralClassroomsIsOpen_returnsTrue', () => {
    expect(courseIsNotCrVcOrTimingEnabled([classroom(120), classroom(5)])).toBe(true);
  });
});

describe('getAllCoreContentModulesOfTraining / getErrorMessage', () => {
  const mod = (id: string, type: string): any => ({ id, loResourceType: type });

  it('getAllCoreContentModulesOfTraining_course_returnsOnlyContentModulesOfGivenInstance', () => {
    const content = mod('m1', CONTENT);
    const instance: any = { loResources: [content, mod('m2', 'Prework'), mod('m3', CONTENT)] };

    const result = getAllCoreContentModulesOfTraining({ loType: COURSE } as any, instance);

    expect(result.map(m => m.id)).toEqual(['m1', 'm3']);
  });

  it('getAllCoreContentModulesOfTraining_lp_concatenatesContentFromFirstInstanceOfEachCourse', () => {
    const c1: any = {
      loType: COURSE,
      instances: [{ loResources: [mod('a', CONTENT)] }, { loResources: [mod('zz', CONTENT)] }],
    };
    const c2: any = { loType: COURSE, instances: [{ loResources: [mod('b', 'Test'), mod('c', CONTENT)] }] };
    const lpTraining = lp('lp:1', [c1, lp('lp:2', [c2])]);

    const result = getAllCoreContentModulesOfTraining(lpTraining, undefined as any);

    expect(result.map(m => m.id)).toEqual(['a', 'c']);
  });

  it.each([
    [COURSE, 'alm.no.permission.error.text.course'],
    [LEARNING_PROGRAM, 'alm.no.permission.error.text.lp'],
    [CERTIFICATION, 'alm.no.permission.error.text.cert'],
    [JOBAID, 'alm.no.permission.error.text.jobAid'],
    [PERSONALIZED_PATH, 'alm.personalizedPath.no.access.error'],
  ])('getErrorMessage_%s_translatesExpectedKeyWithTerminology', (loType, key) => {
    expect(getErrorMessage(loType)).toBe(key);
    expect(GetTranslation).toHaveBeenCalledWith(key, true);
  });

  it('getErrorMessage_unknownType_returnsUndefinedWithoutTranslating', () => {
    expect(getErrorMessage('other')).toBeUndefined();
    expect(GetTranslation).not.toHaveBeenCalled();
  });
});
