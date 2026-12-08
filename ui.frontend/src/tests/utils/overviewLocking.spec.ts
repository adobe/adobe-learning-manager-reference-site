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
jest.mock('@utils/global', () => jest.requireActual('@utils/global'));

import {
  arePrerequisitesEnforcedAndCompleted,
  checkIsTrainingLocked,
} from '@utils/overview';

const ALT_ON = { alternateCompletionEnabled: true } as any;
const ALT_OFF = { alternateCompletionEnabled: false } as any;

const done = (extra: any = {}) => ({ state: 'COMPLETED', progressPercent: 100, hasPassed: true, ...extra });
const started = (p = 0) => ({ state: 'STARTED', progressPercent: p, hasPassed: false });
const lo = (id: string, enrollment?: any, extra: any = {}) => ({ id, enrollment, ...extra }) as any;

describe('arePrerequisitesEnforcedAndCompleted: mandatory constraints', () => {
  const A = lo('A', done());
  const B = lo('B'); // not enrolled
  const training = (constraints: any, extra: any = {}) =>
    ({
      prerequisiteLOs: [A, B],
      isPrerequisiteEnforced: true,
      prequisiteConstraints: constraints,
      ...extra,
    }) as any;

  it('optionalIncompletePrereq_isIgnored', () => {
    const t = training([
      { prerequisiteLOId: 'A', mandatory: true },
      { prerequisiteLOId: 'B', mandatory: false },
    ]);
    expect(arePrerequisitesEnforcedAndCompleted(t, ALT_OFF)).toBe(true);
  });

  it('mandatoryIncompletePrereq_blocks', () => {
    const t = training([
      { prerequisiteLOId: 'A', mandatory: false },
      { prerequisiteLOId: 'B', mandatory: true },
    ]);
    expect(arePrerequisitesEnforcedAndCompleted(t, ALT_OFF)).toBe(false);
  });

  it('constraintsWithNoMandatoryEntry_requiresNothing', () => {
    const t = training([
      { prerequisiteLOId: 'A', mandatory: false },
      { prerequisiteLOId: 'B', mandatory: false },
    ]);
    expect(arePrerequisitesEnforcedAndCompleted(t, ALT_OFF)).toBe(true);
  });

  it('emptyConstraints_requireAllPrerequisites', () => {
    expect(arePrerequisitesEnforcedAndCompleted(training([]), ALT_OFF)).toBe(false);
  });

  it('missingConstraints_requireAllPrerequisites', () => {
    expect(arePrerequisitesEnforcedAndCompleted(training(undefined), ALT_OFF)).toBe(false);
  });

  it('mandatoryPrereqsAllCompleted_passes', () => {
    const t = training([{ prerequisiteLOId: 'A', mandatory: true }]);
    expect(arePrerequisitesEnforcedAndCompleted(t, ALT_OFF)).toBe(true);
  });

  it('mandatoryFilter_matchesByPrerequisiteLoId_notPosition', () => {
    const t = training([{ prerequisiteLOId: 'B', mandatory: true }], {
      prerequisiteLOs: [A, lo('B', done())],
    });
    expect(arePrerequisitesEnforcedAndCompleted(t, ALT_OFF)).toBe(true);
  });
});

describe('arePrerequisitesEnforcedAndCompleted: enforcement and completion state', () => {
  const t = (prereq: any, extra: any = {}) =>
    ({ prerequisiteLOs: [prereq], isPrerequisiteEnforced: true, ...extra }) as any;

  it('notEnforced_incompletePrereqsDoNotBlock', () => {
    expect(
      arePrerequisitesEnforcedAndCompleted(t(lo('B'), { isPrerequisiteEnforced: false }), ALT_OFF)
    ).toBe(true);
  });

  it('enrolledButNotCompletedPrereq_blocks', () => {
    expect(arePrerequisitesEnforcedAndCompleted(t(lo('B', started(40))), ALT_OFF)).toBe(false);
  });

  it('completedButFailedPrereq_blocksOnlyWhenPassStatusConsidered', () => {
    const failed = t(lo('B', done({ hasPassed: false })));
    expect(arePrerequisitesEnforcedAndCompleted(failed, ALT_OFF, false)).toBe(true);
    expect(arePrerequisitesEnforcedAndCompleted(failed, ALT_OFF, true)).toBe(false);
  });

  it('completedAndPassedPrereq_passesBothWays', () => {
    const ok = t(lo('B', done()));
    expect(arePrerequisitesEnforcedAndCompleted(ok, ALT_OFF, true)).toBe(true);
    expect(arePrerequisitesEnforcedAndCompleted(ok, ALT_OFF, false)).toBe(true);
  });

  it('noPrerequisiteList_true', () => {
    expect(
      arePrerequisitesEnforcedAndCompleted({ isPrerequisiteEnforced: true } as any, ALT_OFF)
    ).toBe(true);
  });
});

describe('arePrerequisitesEnforcedAndCompleted: alternate completion', () => {
  const altDone = lo('B', undefined, { isAlternateComplete: true });
  const t = { prerequisiteLOs: [lo('A', done()), altDone], isPrerequisiteEnforced: true } as any;

  it('altCompleteAndFeatureEnabled_countsAsSatisfied', () => {
    expect(arePrerequisitesEnforcedAndCompleted(t, ALT_ON)).toBe(true);
  });

  it('altCompleteButFeatureDisabled_stillBlocks', () => {
    expect(arePrerequisitesEnforcedAndCompleted(t, ALT_OFF)).toBe(false);
  });

  it('featureEnabledButPrereqNotAltComplete_blocks', () => {
    const t2 = { ...t, prerequisiteLOs: [lo('A', done()), lo('B')] };
    expect(arePrerequisitesEnforcedAndCompleted(t2, ALT_ON)).toBe(false);
  });

  it('altCompleteBypassesPassStatusRequirement', () => {
    const t2 = {
      ...t,
      prerequisiteLOs: [lo('B', done({ hasPassed: false }), { isAlternateComplete: true })],
    };
    expect(arePrerequisitesEnforcedAndCompleted(t2, ALT_ON, true)).toBe(true);
    expect(arePrerequisitesEnforcedAndCompleted(t2, ALT_OFF, true)).toBe(false);
  });
});

describe('checkIsTrainingLocked: alternate completion', () => {
  const cert = (subLOs: any[], extra: any = {}) =>
    ({ enrollment: started(10), isSubLoOrderEnforced: true, subLOs, ...extra }) as any;

  it('trainingItselfAltComplete_enabled_unlockedEvenWhenPrevIncomplete', () => {
    const second = lo('B', undefined, { isAlternateComplete: true });
    const parent = cert([lo('A'), second]);
    expect(checkIsTrainingLocked(parent, second, false, ALT_ON)).toBe(false);
  });

  it('trainingItselfAltComplete_disabled_staysLocked', () => {
    const second = lo('B', undefined, { isAlternateComplete: true });
    const parent = cert([lo('A'), second]);
    expect(checkIsTrainingLocked(parent, second, false, ALT_OFF)).toBe(true);
  });

  it('previousSubLoAltComplete_enabled_unlocksNext', () => {
    const second = lo('B', started(0));
    const parent = cert([lo('A', undefined, { isAlternateComplete: true }), second]);
    expect(checkIsTrainingLocked(parent, second, false, ALT_ON)).toBe(false);
  });

  it('previousSubLoAltComplete_disabled_locksNext', () => {
    const second = lo('B', started(0));
    const parent = cert([lo('A', undefined, { isAlternateComplete: true }), second]);
    expect(checkIsTrainingLocked(parent, second, false, ALT_OFF)).toBe(true);
  });

  it('previousSubLoCompleted_unlocksNext_butNotWhenPassRequiredAndFailed', () => {
    const second = lo('B', started(0));
    const passed = cert([lo('A', done()), second]);
    const failed = cert([lo('A', done({ hasPassed: false })), second]);
    expect(checkIsTrainingLocked(passed, second, true, ALT_OFF)).toBe(false);
    expect(checkIsTrainingLocked(failed, second, true, ALT_OFF)).toBe(true);
    expect(checkIsTrainingLocked(failed, second, false, ALT_OFF)).toBe(false);
  });

  it('completedTrainingWithZeroProgress_neverLocked', () => {
    const second = lo('B', { state: 'COMPLETED', progressPercent: 0, hasPassed: true });
    expect(checkIsTrainingLocked(cert([lo('A'), second]), second, false, ALT_OFF)).toBe(false);
  });

  it('completedTrainingInUnenrolledParent_neverLocked', () => {
    const second = lo('B', done());
    const parent = { enrollment: undefined, isSubLoOrderEnforced: true, subLOs: [lo('A'), second] } as any;
    expect(checkIsTrainingLocked(parent, second, false, ALT_OFF)).toBe(false);
    const incomplete = lo('B', started(0));
    const parent2 = { ...parent, subLOs: [lo('A'), incomplete] };
    expect(checkIsTrainingLocked(parent2, incomplete, false, ALT_OFF)).toBe(true);
  });

  it('subLoOrderNotEnforced_neverLocksEvenIfPreviousIncomplete', () => {
    const second = lo('B', started(0));
    const parent = cert([lo('A'), second], { isSubLoOrderEnforced: false });
    expect(checkIsTrainingLocked(parent, second, false, ALT_OFF)).toBe(false);
  });

  it('currentTrainingCompleted_neverLocked', () => {
    const second = lo('B', done());
    expect(checkIsTrainingLocked(cert([lo('A'), second]), second, false, ALT_OFF)).toBe(false);
  });

  it('prerequisitesNotMet_locksEvenWhenAltCompleteUnrelated', () => {
    const second = lo('B', started(0));
    const parent = cert([lo('A', done()), second], {
      prerequisiteLOs: [lo('P')],
      isPrerequisiteEnforced: true,
    });
    expect(checkIsTrainingLocked(parent, second, false, ALT_OFF)).toBe(true);
  });
});

describe('checkIsTrainingLocked: sections', () => {
  const sectionParent = (sections: any[], subLOs: any[]) =>
    ({ enrollment: started(5), isSubLoOrderEnforced: true, sections, subLOs }) as any;

  describe('previous mandatory section completion', () => {
    const sections = [
      { id: 's0', mandatory: true, mandatoryLOCount: 2, loIds: ['a1', 'a2'] },
      { id: 's1', mandatory: true, mandatoryLOCount: 1, loIds: ['b1'] },
    ];
    const b1 = lo('b1', started(0));

    it('previousSectionAltCompleteCountsWhenEnabled', () => {
      const parent = sectionParent(sections, [
        lo('a1', done()),
        lo('a2', undefined, { isAlternateComplete: true }),
        b1,
      ]);
      expect(checkIsTrainingLocked(parent, b1, false, ALT_ON)).toBe(false);
      expect(checkIsTrainingLocked(parent, b1, false, ALT_OFF)).toBe(true);
    });

    it('previousSectionCompletedViaProgress100_countsAsComplete', () => {
      const parent = sectionParent(sections, [
        lo('a1', started(100)),
        lo('a2', started(100)),
        b1,
      ]);
      expect(checkIsTrainingLocked(parent, b1, false, ALT_OFF)).toBe(false);
    });

    it('previousSectionCompletedViaState_countsAsComplete', () => {
      const parent = sectionParent(sections, [
        lo('a1', { state: 'COMPLETED', progressPercent: 50 }),
        lo('a2', { state: 'COMPLETED', progressPercent: 50 }),
        b1,
      ]);
      expect(checkIsTrainingLocked(parent, b1, false, ALT_OFF)).toBe(false);
    });

    it('previousSectionBelowMandatoryCount_locks', () => {
      const parent = sectionParent(sections, [lo('a1', done()), lo('a2', started(50)), b1]);
      expect(checkIsTrainingLocked(parent, b1, false, ALT_OFF)).toBe(true);
    });

    it('previousSectionMeetsMandatoryCountWithFewerThanAll_unlocks', () => {
      const s = [
        { id: 's0', mandatory: true, mandatoryLOCount: 1, loIds: ['a1', 'a2'] },
        sections[1],
      ];
      const parent = sectionParent(s, [lo('a1', done()), lo('a2', started(0)), b1]);
      expect(checkIsTrainingLocked(parent, b1, false, ALT_OFF)).toBe(false);
    });

    it('previousOptionalSection_isIgnored', () => {
      const s = [{ id: 's0', mandatory: false, mandatoryLOCount: 2, loIds: ['a1', 'a2'] }, sections[1]];
      const parent = sectionParent(s, [lo('a1'), lo('a2'), b1]);
      expect(checkIsTrainingLocked(parent, b1, false, ALT_OFF)).toBe(false);
    });
  });

  describe('first section ordering', () => {
    const s0 = { id: 's0', mandatory: true, mandatoryLOCount: 3, loIds: ['a1', 'a2', 'a3'] };

    it('secondLoWithPreviousAltComplete_unlockedOnlyWhenEnabled', () => {
      const a2 = lo('a2', started(0));
      const parent = sectionParent(
        [s0],
        [lo('a1', undefined, { isAlternateComplete: true }), a2, lo('a3')]
      );
      expect(checkIsTrainingLocked(parent, a2, false, ALT_ON)).toBe(false);
      expect(checkIsTrainingLocked(parent, a2, false, ALT_OFF)).toBe(true);
    });

    it('thirdLoNeedsBothPreviousCompleted', () => {
      const a3 = lo('a3', started(0));
      const bothDone = sectionParent([s0], [lo('a1', done()), lo('a2', done()), a3]);
      const oneDone = sectionParent([s0], [lo('a1', done()), lo('a2', started(0)), a3]);
      expect(checkIsTrainingLocked(bothDone, a3, false, ALT_OFF)).toBe(false);
      expect(checkIsTrainingLocked(oneDone, a3, false, ALT_OFF)).toBe(true);
    });

    it('firstLo_neverLocked', () => {
      const a1 = lo('a1', started(0));
      const parent = sectionParent([s0], [a1, lo('a2'), lo('a3')]);
      expect(checkIsTrainingLocked(parent, a1, false, ALT_OFF)).toBe(false);
    });

    it('optionalSection_neverLocksAnyLo', () => {
      const a3 = lo('a3', started(0));
      const parent = sectionParent([{ ...s0, mandatory: false }], [lo('a1'), lo('a2'), a3]);
      expect(checkIsTrainingLocked(parent, a3, false, ALT_OFF)).toBe(false);
    });

    it('notAllLosRequired_followsNoOrder', () => {
      const a3 = lo('a3', started(0));
      const parent = sectionParent([{ ...s0, mandatoryLOCount: 2 }], [lo('a1'), lo('a2'), a3]);
      expect(checkIsTrainingLocked(parent, a3, false, ALT_OFF)).toBe(false);
    });

    it('trainingWithProgress_neverLocked', () => {
      const a3 = lo('a3', started(30));
      const parent = sectionParent([s0], [lo('a1'), lo('a2'), a3]);
      expect(checkIsTrainingLocked(parent, a3, false, ALT_OFF)).toBe(false);
    });
  });

  describe('later section ordering', () => {
    const sections = [
      { id: 's0', mandatory: true, mandatoryLOCount: 1, loIds: ['a1'] },
      { id: 's1', mandatory: true, mandatoryLOCount: 2, loIds: ['b1', 'b2'] },
    ];

    it('secondLoInLaterSection_lockedUntilPreviousInSectionCompleted', () => {
      const b2 = lo('b2', started(0));
      const locked = sectionParent(sections, [lo('a1', done()), lo('b1', started(0)), b2]);
      const unlocked = sectionParent(sections, [lo('a1', done()), lo('b1', done()), b2]);
      expect(checkIsTrainingLocked(locked, b2, false, ALT_OFF)).toBe(true);
      expect(checkIsTrainingLocked(unlocked, b2, false, ALT_OFF)).toBe(false);
    });

    it('secondLoInLaterSection_notAllRequired_followsNoOrder', () => {
      const b2 = lo('b2', started(0));
      const s = [sections[0], { ...sections[1], mandatoryLOCount: 1 }];
      const parent = sectionParent(s, [lo('a1', done()), lo('b1'), b2]);
      expect(checkIsTrainingLocked(parent, b2, false, ALT_OFF)).toBe(false);
    });

    it('secondLoInLaterSectionWithoutEnrollment_locked', () => {
      const b2 = lo('b2');
      const parent = sectionParent(sections, [lo('a1', done()), lo('b1'), b2]);
      expect(checkIsTrainingLocked(parent, b2, false, ALT_OFF)).toBe(true);
    });
  });

  describe('not enrolled in parent', () => {
    it('orderEnforcedLaterSubLo_locked', () => {
      const b = lo('b');
      const parent = { enrollment: undefined, isSubLoOrderEnforced: true, subLOs: [lo('a'), b] } as any;
      expect(checkIsTrainingLocked(parent, b, false, ALT_OFF)).toBe(true);
      expect(checkIsTrainingLocked(parent, parent.subLOs[0], false, ALT_OFF)).toBe(false);
    });

    it('orderNotEnforced_neverLocked', () => {
      const b = lo('b');
      const parent = { enrollment: undefined, isSubLoOrderEnforced: false, subLOs: [lo('a'), b] } as any;
      expect(checkIsTrainingLocked(parent, b, false, ALT_OFF)).toBe(false);
    });

    it('sectionsPosition_usedForIndexNotFlatList', () => {
      const x = lo('x');
      const parent = {
        enrollment: undefined,
        isSubLoOrderEnforced: true,
        sections: [{ loIds: ['a'] }, { loIds: ['x', 'y'] }],
        subLOs: [lo('a'), x, lo('y')],
      } as any;
      expect(checkIsTrainingLocked(parent, x, false, ALT_OFF)).toBe(false);
      expect(checkIsTrainingLocked(parent, lo('y'), false, ALT_OFF)).toBe(true);
    });
  });
});
