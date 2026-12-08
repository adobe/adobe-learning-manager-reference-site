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

jest.mock('@utils/translationService', () => ({ GetTranslation: jest.fn() }));

import {
  checkIfCompletionDeadlineNotPassed,
  checkIfEnrollmentDeadlineNotPassed,
  checkIfUnenrollmentDeadlinePassed,
  filterInstanceList,
  getInstanceIdsForOfflineDownload,
  getLanguageDropdownObject,
  getLoInstanceLocales,
  getResourceBasedOnLocale,
  hasTeamBasedActivity,
  isTeamSubmissionSwitchBlocked,
} from '@utils/instance';
import { GetTranslation } from '@utils/translationService';

const NOW = new Date('2024-06-01T12:00:00.000Z');
const offset = (ms: number) => new Date(NOW.getTime() + ms).toISOString();

beforeEach(() => {
  (GetTranslation as jest.Mock).mockImplementation((key: string) => key);
});

describe('getInstanceIdsForOfflineDownload', () => {
  const inst = (id: string, state?: string): any => ({ id, enrollment: state ? { state } : undefined });

  it.each([['ENROLLED'], ['STARTED'], ['COMPLETED']])(
    'getInstanceIdsForOfflineDownload_instanceEnrollmentState_%s_isIncluded',
    state => {
      const lo: any = { instances: [inst('i1', state)] };

      expect(getInstanceIdsForOfflineDownload(lo)).toEqual(['i1']);
    }
  );

  it.each([['PENDING_APPROVAL'], ['PENDING_ACCEPTANCE'], ['REJECTED'], ['WAITING']])(
    'getInstanceIdsForOfflineDownload_instanceEnrollmentState_%s_isExcluded',
    state => {
      const lo: any = { instances: [inst('i1', state)] };

      expect(getInstanceIdsForOfflineDownload(lo)).toEqual([]);
    }
  );

  it('getInstanceIdsForOfflineDownload_mixedInstances_keepsOnlyActiveOnesInOrder', () => {
    const lo: any = {
      instances: [inst('i1', 'STARTED'), inst('i2'), inst('i3', 'PENDING_APPROVAL'), inst('i4', 'COMPLETED')],
    };

    expect(getInstanceIdsForOfflineDownload(lo)).toEqual(['i1', 'i4']);
  });

  it('getInstanceIdsForOfflineDownload_duplicateInstanceIds_areDeduplicated', () => {
    const lo: any = { instances: [inst('i1', 'ENROLLED'), inst('i2', 'ENROLLED'), inst('i1', 'STARTED')] };

    expect(getInstanceIdsForOfflineDownload(lo)).toEqual(['i1', 'i2']);
  });

  it('getInstanceIdsForOfflineDownload_activeInstancesPresent_ignoreFallbackAndPrimaryEnrollment', () => {
    const lo: any = {
      instances: [inst('i1', 'ENROLLED')],
      enrollment: { loInstance: { id: 'primary' } },
    };

    expect(getInstanceIdsForOfflineDownload(lo, 'fallback')).toEqual(['i1']);
  });

  it('getInstanceIdsForOfflineDownload_noActiveInstances_usesPrimaryEnrollmentInstanceId', () => {
    const lo: any = {
      instances: [inst('i1')],
      enrollment: { loInstance: { id: 'primary' } },
    };

    expect(getInstanceIdsForOfflineDownload(lo, 'fallback')).toEqual(['primary']);
  });

  it('getInstanceIdsForOfflineDownload_noPrimaryEnrollment_usesCallerFallbackAsString', () => {
    const lo: any = { instances: [] };

    expect(getInstanceIdsForOfflineDownload(lo, 123 as any)).toEqual(['123']);
  });

  it('getInstanceIdsForOfflineDownload_nothingAvailable_returnsEmptyList', () => {
    expect(getInstanceIdsForOfflineDownload({ instances: [] } as any)).toEqual([]);
  });

  it('getInstanceIdsForOfflineDownload_instancesMissing_fallsBackToPrimaryOrEmpty', () => {
    expect(getInstanceIdsForOfflineDownload({} as any)).toEqual([]);
    expect(
      getInstanceIdsForOfflineDownload({ enrollment: { loInstance: { id: 'p' } } } as any)
    ).toEqual(['p']);
  });

  it('getInstanceIdsForOfflineDownload_emptyFallbackString_returnsEmptyList', () => {
    expect(getInstanceIdsForOfflineDownload({ instances: [] } as any, '')).toEqual([]);
  });
});

describe('deadline checks — both sides of the boundary', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    [-1, false],
    [0, true],
    [1, true],
  ])('checkIfEnrollmentDeadlineNotPassed_deadlineOffset%ims_returns%p', (ms, expected) => {
    expect(checkIfEnrollmentDeadlineNotPassed({ enrollmentDeadline: offset(ms) } as any)).toBe(expected);
  });

  it.each([
    [-1, false],
    [0, true],
    [1, true],
  ])('checkIfCompletionDeadlineNotPassed_deadlineOffset%ims_returns%p', (ms, expected) => {
    expect(checkIfCompletionDeadlineNotPassed({ completionDeadline: offset(ms) } as any)).toBe(expected);
  });

  it.each([
    [-1, true],
    [0, false],
    [1, false],
  ])('checkIfUnenrollmentDeadlinePassed_deadlineOffset%ims_returns%p', (ms, expected) => {
    expect(checkIfUnenrollmentDeadlinePassed({ unenrollmentDeadline: offset(ms) } as any)).toBe(expected);
  });

  it('checkIfEnrollmentDeadlineNotPassed_noDeadline_returnsTrue', () => {
    expect(checkIfEnrollmentDeadlineNotPassed({} as any)).toBe(true);
  });

  it('checkIfCompletionDeadlineNotPassed_noDeadline_returnsTrue', () => {
    expect(checkIfCompletionDeadlineNotPassed({} as any)).toBe(true);
  });

  it('checkIfUnenrollmentDeadlinePassed_noDeadline_returnsTrue', () => {
    expect(checkIfUnenrollmentDeadlinePassed({} as any)).toBe(true);
  });

  it('deadlineChecks_eachReadsItsOwnField', () => {
    const instance: any = {
      enrollmentDeadline: offset(-1000),
      completionDeadline: offset(1000),
      unenrollmentDeadline: offset(1000),
    };

    expect(checkIfEnrollmentDeadlineNotPassed(instance)).toBe(false);
    expect(checkIfCompletionDeadlineNotPassed(instance)).toBe(true);
    expect(checkIfUnenrollmentDeadlinePassed(instance)).toBe(false);
  });
});

describe('getResourceBasedOnLocale', () => {
  const res = (locale: string, id: string): any => ({ locale, id });

  it('getResourceBasedOnLocale_exactLocaleMatch_isPreferred', () => {
    const target = res('fr-FR', 'fr');
    const resource: any = { resources: [res('en-US', 'en'), target, res('de-DE', 'de')] };

    expect(getResourceBasedOnLocale(resource, 'fr-FR')).toBe(target);
  });

  it('getResourceBasedOnLocale_firstOfDuplicateLocales_wins', () => {
    const first = res('fr-FR', 'first');
    const resource: any = { resources: [first, res('fr-FR', 'second')] };

    expect(getResourceBasedOnLocale(resource, 'fr-FR')).toBe(first);
  });

  it('getResourceBasedOnLocale_localeMissing_fallsBackToEnUsEvenWhenNotFirst', () => {
    const en = res('en-US', 'en');
    const resource: any = { resources: [res('de-DE', 'de'), en] };

    expect(getResourceBasedOnLocale(resource, 'fr-FR')).toBe(en);
  });

  it('getResourceBasedOnLocale_neitherLocaleNorEnUs_returnsFirstResource', () => {
    const first = res('de-DE', 'de');
    const resource: any = { resources: [first, res('es-ES', 'es')] };

    expect(getResourceBasedOnLocale(resource, 'fr-FR')).toBe(first);
  });

  it('getResourceBasedOnLocale_requestedEnUs_returnsEnUs', () => {
    const en = res('en-US', 'en');

    expect(getResourceBasedOnLocale({ resources: [res('de-DE', 'de'), en] } as any, 'en-US')).toBe(en);
  });

  it('getResourceBasedOnLocale_noResourceOrNoResourcesArray_returnsEmptyObject', () => {
    expect(getResourceBasedOnLocale(undefined as any, 'en-US')).toEqual({});
    expect(getResourceBasedOnLocale({} as any, 'en-US')).toEqual({});
  });

  it('getResourceBasedOnLocale_emptyResourcesArray_returnsUndefined', () => {
    expect(getResourceBasedOnLocale({ resources: [] } as any, 'en-US')).toBeUndefined();
  });
});

describe('filterInstanceList (getInstancesByLocale modes)', () => {
  const instances: any[] = [
    { id: 'a', locale: 'en-US' },
    { id: 'b', locale: 'fr-FR' },
    { id: 'c', locale: null },
    { id: 'd' },
    { id: 'e', locale: '' },
    { id: 'f', locale: 'fr-FR' },
  ];
  const ids = (list: any[]) => list.map(i => i.id);

  it('filterInstanceList_all_returnsEveryInstanceInOrder', () => {
    expect(ids(filterInstanceList(instances, 'all'))).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  });

  it('filterInstanceList_notAssigned_returnsInstancesWithFalsyLocale', () => {
    expect(ids(filterInstanceList(instances, 'notAssigned'))).toEqual(['c', 'd', 'e']);
  });

  it('filterInstanceList_specificLocale_returnsOnlyMatchingInstances', () => {
    expect(ids(filterInstanceList(instances, 'fr-FR'))).toEqual(['b', 'f']);
  });

  it('filterInstanceList_unknownLocale_returnsEmptyList', () => {
    expect(filterInstanceList(instances, 'ja-JP')).toEqual([]);
  });

  it('filterInstanceList_keyIsStringifiedBeforeComparison', () => {
    const numeric = [{ id: 'n', locale: '7' }];

    expect(ids(filterInstanceList(numeric, 7))).toEqual(['n']);
  });

  it('filterInstanceList_emptyInput_returnsEmptyList', () => {
    expect(filterInstanceList([], 'all')).toEqual([]);
  });
});

describe('getLoInstanceLocales / getLanguageDropdownObject', () => {
  const contentLocales: any[] = [
    { locale: 'en-US', name: 'English' },
    { locale: 'fr-FR', name: 'French' },
    { locale: 'de-DE', name: 'German' },
  ];

  it('getLoInstanceLocales_instances_collectsUniqueLocalesIncludingMissing', () => {
    const set = getLoInstanceLocales([
      { locale: 'en-US' },
      { locale: 'en-US' },
      { locale: undefined },
      { locale: 'fr-FR' },
    ] as any);

    expect(Array.from(set)).toEqual(['en-US', undefined, 'fr-FR']);
  });

  it('getLoInstanceLocales_undefinedInstances_returnsEmptySet', () => {
    expect(getLoInstanceLocales(undefined as any).size).toBe(0);
  });

  it('getLanguageDropdownObject_onlyLocalesPresentOnInstancesAreListedAfterAll', () => {
    const result = getLanguageDropdownObject(contentLocales, new Set(['fr-FR', 'en-US']));

    expect(result).toEqual({ all: 'alm.instance.all', 'en-US': 'English', 'fr-FR': 'French' });
    expect(GetTranslation).toHaveBeenCalledWith('alm.instance.all');
  });

  it('getLanguageDropdownObject_undefinedLocaleOnInstance_addsNotAssigned', () => {
    const result = getLanguageDropdownObject(contentLocales, new Set([undefined]));

    expect(result).toEqual({ all: 'alm.instance.all', notAssigned: 'alm.instance.notAssigned' });
  });

  it('getLanguageDropdownObject_nullLocaleOnInstance_addsNotAssigned', () => {
    const result = getLanguageDropdownObject(contentLocales, new Set([null, 'de-DE']));

    expect(result).toEqual({
      all: 'alm.instance.all',
      'de-DE': 'German',
      notAssigned: 'alm.instance.notAssigned',
    });
  });

  it('getLanguageDropdownObject_allInstancesHaveLocale_hasNoNotAssignedEntry', () => {
    const result = getLanguageDropdownObject(contentLocales, new Set(['en-US']));

    expect(result).not.toHaveProperty('notAssigned');
  });

  it('getLanguageDropdownObject_noContentLocales_onlyAll', () => {
    expect(getLanguageDropdownObject(undefined as any, new Set(['en-US']))).toEqual({
      all: 'alm.instance.all',
    });
  });
});

describe('team-based activity helpers', () => {
  it('hasTeamBasedActivity_anyModuleTeamBased_returnsTrue', () => {
    expect(
      hasTeamBasedActivity({ loResources: [{ teamBasedActivity: false }, { teamBasedActivity: true }] } as any)
    ).toBe(true);
  });

  it('hasTeamBasedActivity_noTeamModules_returnsFalse', () => {
    expect(hasTeamBasedActivity({ loResources: [{}, { teamBasedActivity: false }] } as any)).toBe(false);
  });

  it('hasTeamBasedActivity_noInstanceOrNoResources_returnsFalse', () => {
    expect(hasTeamBasedActivity(undefined)).toBe(false);
    expect(hasTeamBasedActivity({} as any)).toBe(false);
  });

  it('isTeamSubmissionSwitchBlocked_teamModuleWithSubmittedState_returnsTrue', () => {
    const instance: any = { loResources: [{ teamBasedActivity: true, submissionState: 'SUBMITTED' }] };

    expect(isTeamSubmissionSwitchBlocked(instance)).toBe(true);
  });

  it('isTeamSubmissionSwitchBlocked_onlyOneOfSeveralModulesHasSubmission_returnsTrue', () => {
    const instance: any = {
      loResources: [{ teamBasedActivity: false }, { teamBasedActivity: true, submissionState: 'SUBMITTED' }],
    };

    expect(isTeamSubmissionSwitchBlocked(instance)).toBe(true);
  });

  it('isTeamSubmissionSwitchBlocked_pendingSubmission_returnsFalse', () => {
    const instance: any = {
      loResources: [{ teamBasedActivity: true, submissionState: 'PENDING_SUBMISSION' }],
    };

    expect(isTeamSubmissionSwitchBlocked(instance)).toBe(false);
  });

  it('isTeamSubmissionSwitchBlocked_noSubmissionState_returnsFalse', () => {
    expect(isTeamSubmissionSwitchBlocked({ loResources: [{ teamBasedActivity: true }] } as any)).toBe(false);
  });

  it('isTeamSubmissionSwitchBlocked_submittedButNotTeamBased_returnsFalse', () => {
    const instance: any = { loResources: [{ teamBasedActivity: false, submissionState: 'SUBMITTED' }] };

    expect(isTeamSubmissionSwitchBlocked(instance)).toBe(false);
  });

  it('isTeamSubmissionSwitchBlocked_noInstance_returnsFalse', () => {
    expect(isTeamSubmissionSwitchBlocked(undefined)).toBe(false);
  });
});
