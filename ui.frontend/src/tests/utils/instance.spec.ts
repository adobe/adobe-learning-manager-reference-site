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
jest.mock('@almLib/utils/translationService', () => ({
  GetTranslation: jest.fn(k => k),
}));

import {
  checkIfEnrollmentDeadlineNotPassed,
  checkIfCompletionDeadlineNotPassed,
  checkIfUnenrollmentDeadlinePassed,
  getResourceBasedOnLocale,
  filterInstanceList,
  getLoInstanceLocales,
  getLanguageDropdownObject,
  getEnrollmentWindowState,
  getEnrollmentErrorCode,
  getEnrollmentErrorMessage,
  hasTeamBasedActivity,
} from '@almLib/utils/instance';
import { GetTranslation } from '@almLib/utils/translationService';

describe('instance', () => {
  beforeEach(() => {
    (GetTranslation as jest.Mock).mockClear();
    (GetTranslation as jest.Mock).mockImplementation((k: string) => k);
  });

  it('checkIfEnrollmentDeadlineNotPassed', () => {
    const future = new Date(Date.now() + 86400000).toISOString();
    const past = new Date(Date.now() - 86400000).toISOString();
    expect(checkIfEnrollmentDeadlineNotPassed({ enrollmentDeadline: future } as any)).toBe(true);
    expect(checkIfEnrollmentDeadlineNotPassed({ enrollmentDeadline: past } as any)).toBe(false);
  });

  it('checkIfCompletionDeadlineNotPassed', () => {
    const future = new Date(Date.now() + 86400000).toISOString();
    const past = new Date(Date.now() - 86400000).toISOString();
    expect(checkIfCompletionDeadlineNotPassed({ completionDeadline: future } as any)).toBe(true);
    expect(checkIfCompletionDeadlineNotPassed({ completionDeadline: past } as any)).toBe(false);
  });

  it('checkIfUnenrollmentDeadlinePassed', () => {
    const future = new Date(Date.now() + 86400000).toISOString();
    const past = new Date(Date.now() - 86400000).toISOString();
    expect(checkIfUnenrollmentDeadlinePassed({ unenrollmentDeadline: future } as any)).toBe(false);
    expect(checkIfUnenrollmentDeadlinePassed({ unenrollmentDeadline: past } as any)).toBe(true);
  });

  it('getResourceBasedOnLocale', () => {
    const loResource = {
      resources: [
        { locale: 'en-US', location: 'url1' },
        { locale: 'fr-FR', location: 'url2' },
      ],
    } as any;
    const result = getResourceBasedOnLocale(loResource, 'en-US');
    expect(result.locale).toBe('en-US');
  });

  it('filterInstanceList', () => {
    const instances = [{ locale: { name: 'en-US' } }, { locale: { name: 'fr-FR' } }] as any;
    const result = filterInstanceList(instances, 'en-US');
    expect(Array.isArray(result)).toBe(true);
  });

  it('getLoInstanceLocales', () => {
    const instances = [{ locale: 'en-US' }, { locale: 'fr-FR' }] as any;
    const result = getLoInstanceLocales(instances);
    expect(result).toBeInstanceOf(Set);
    expect(result.has('en-US')).toBe(true);
  });

  it('getLanguageDropdownObject', () => {
    const contentLocales = [
      { locale: 'en-US', name: 'English' },
      { locale: 'fr-FR', name: 'French' },
    ] as any;
    const loInstanceLocales = new Set(['en-US', 'fr-FR']);
    const result = getLanguageDropdownObject(contentLocales, loInstanceLocales);
    expect(typeof result).toBe('object');
    expect(result.all).toBe('alm.instance.all');
  });

  describe('hasTeamBasedActivity', () => {
    it('hasTeamBasedActivity_anyLoResourceTeamBased_returnsTrue', () => {
      const trainingInstance = {
        loResources: [{ teamBasedActivity: false }, { teamBasedActivity: true }],
      } as any;
      expect(hasTeamBasedActivity(trainingInstance)).toBe(true);
    });

    it('hasTeamBasedActivity_noLoResourceTeamBased_returnsFalse', () => {
      const trainingInstance = {
        loResources: [{ teamBasedActivity: false }, { teamBasedActivity: undefined }],
      } as any;
      expect(hasTeamBasedActivity(trainingInstance)).toBe(false);
    });

    it('hasTeamBasedActivity_trainingInstanceOrLoResourcesAbsent_returnsFalse', () => {
      expect(hasTeamBasedActivity(undefined)).toBe(false);
      expect(hasTeamBasedActivity({} as any)).toBe(false);
    });
  });
});

describe('getEnrollmentWindowState', () => {
  const now = new Date('2026-06-15T00:00:00Z');
  const past = '2026-06-01T00:00:00Z';
  const groupsDate = '2026-06-20T00:00:00Z';
  const allDate = '2026-06-25T00:00:00Z';

  it('is open when open-for-all date has passed or is not set', () => {
    expect(getEnrollmentWindowState({ enrollmentOpenDateForAll: past }, {}, now).isOpen).toBe(true);
    expect(getEnrollmentWindowState({}, { inReservedGroup: false }, now).isOpen).toBe(true);
  });

  it('uses open-for-all date for non-group learners', () => {
    expect(
      getEnrollmentWindowState(
        { enrollmentOpenDateForAll: allDate, enrollmentOpenDateForGroups: groupsDate },
        { inReservedGroup: false },
        now
      )
    ).toEqual({ isOpen: false, opensOn: allDate, isGroupOpenDate: false });
  });

  it('gates reserved-group learners on the group date alone, even when it is after open-for-all', () => {
    expect(
      getEnrollmentWindowState(
        { enrollmentOpenDateForAll: allDate, enrollmentOpenDateForGroups: groupsDate },
        { inReservedGroup: true },
        now
      )
    ).toEqual({ isOpen: false, opensOn: groupsDate, isGroupOpenDate: true });
    expect(
      getEnrollmentWindowState(
        { enrollmentOpenDateForAll: past, enrollmentOpenDateForGroups: groupsDate },
        { inReservedGroup: true },
        now
      )
    ).toEqual({ isOpen: false, opensOn: groupsDate, isGroupOpenDate: true });
    expect(
      getEnrollmentWindowState(
        { enrollmentOpenDateForAll: allDate, enrollmentOpenDateForGroups: past },
        { inReservedGroup: true },
        now
      ).isOpen
    ).toBe(true);
  });

  it('falls back to open-for-all for reserved-group learners when no group date is set', () => {
    expect(
      getEnrollmentWindowState({ enrollmentOpenDateForAll: allDate }, { inReservedGroup: true }, now)
    ).toEqual({ isOpen: false, opensOn: allDate, isGroupOpenDate: false });
  });
});

describe('getEnrollmentErrorCode / getEnrollmentErrorMessage', () => {
  beforeEach(() => {
    (GetTranslation as jest.Mock).mockImplementation((k: string) => k);
  });

  it('reads course errorId, instance-switch message and flex LP per-course codes (public-api shapes)', () => {
    expect(
      getEnrollmentErrorCode({
        responseText: JSON.stringify({ errorId: 'ERROR_ENROLLMENT_WINDOW_NOT_OPEN' }),
      })
    ).toBe('ERROR_ENROLLMENT_WINDOW_NOT_OPEN');
    expect(
      getEnrollmentErrorCode({
        responseText: JSON.stringify({
          status: 'BAD_REQUEST',
          title: 'BAD_REQUEST',
          source: { info: 'Enrollment is not open yet for the instance' },
        }),
      })
    ).toBe('ERROR_ENROLLMENT_WINDOW_NOT_OPEN');
    expect(
      getEnrollmentErrorCode({
        responseText: JSON.stringify({
          status: 'FAILED_DEPENDENCY',
          title: 'CREATION_FAILED',
          errors: {
            enrollments: [
              {
                errorCode: 'ENROLLMENT_WINDOW_NOT_OPEN',
                errorDetails: 'Enrollment is not open yet for the instance',
                courseId: 'course:1',
              },
            ],
          },
        }),
      })
    ).toBe('ENROLLMENT_WINDOW_NOT_OPEN');
  });

  it('falls back to errorId for unknown codes and tolerates non-JSON responses', () => {
    expect(getEnrollmentErrorCode({ responseText: '{"errorId":"SOMETHING_ELSE"}' })).toBe(
      'SOMETHING_ELSE'
    );
    expect(getEnrollmentErrorCode({ responseText: '<html>502</html>' })).toBe('');
    expect(getEnrollmentErrorCode(undefined)).toBe('');
  });

  it('maps window errors to specific messages and others to the generic one', () => {
    expect(
      getEnrollmentErrorMessage({ responseText: '{"errorId":"ERROR_ENROLLMENT_WINDOW_NOT_OPEN"}' })
    ).toBe('alm.enrollment.error.windowNotOpen');
    expect(
      getEnrollmentErrorMessage({
        responseText: '{"errors":{"enrollments":[{"errorCode":"ENROLLMENT_WINDOW_NOT_OPEN"}]}}',
      })
    ).toBe('alm.enrollment.error.flexLp.windowNotOpen');
    expect(getEnrollmentErrorMessage({ responseText: '{"errorId":"OTHER"}' })).toBe(
      'alm.enrollment.error'
    );
  });
});
