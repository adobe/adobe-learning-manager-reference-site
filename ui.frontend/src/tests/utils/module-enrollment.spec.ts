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
const mockHasSingleActiveInstance = jest.fn();
jest.mock('@utils/hooks', () => ({
  hasSingleActiveInstance: (training: any) => mockHasSingleActiveInstance(training),
}));

import { hasEnrollmentConfirmationDialog, isInstanceSwitchEnabledFor } from '@utils/module-enrollment';

const makeTraining = (overrides: any = {}): any => ({
  id: 'course:1',
  enrollment: { state: 'ENROLLED', progressPercent: 10 },
  instanceSwitchEnabled: false,
  multienrollmentEnabled: false,
  ...overrides,
});

describe('module-enrollment', () => {
  beforeEach(() => {
    mockHasSingleActiveInstance.mockReturnValue(false);
  });

  describe('hasEnrollmentConfirmationDialog', () => {
    it('noPrimaryEnrollment_noDialog', () => {
      expect(hasEnrollmentConfirmationDialog(makeTraining({ enrollment: undefined }))).toBe(false);
    });

    it('singleActiveInstance_noDialogEvenWithMultiEnrollment', () => {
      mockHasSingleActiveInstance.mockReturnValue(true);

      expect(hasEnrollmentConfirmationDialog(makeTraining({ multienrollmentEnabled: true }))).toBe(
        false
      );
    });

    it('multipleInstances_multiEnrollmentEnabled_dialog', () => {
      expect(hasEnrollmentConfirmationDialog(makeTraining({ multienrollmentEnabled: true }))).toBe(
        true
      );
    });

    it('multipleInstances_instanceSwitchEnabled_dialog', () => {
      expect(hasEnrollmentConfirmationDialog(makeTraining({ instanceSwitchEnabled: true }))).toBe(
        true
      );
    });

    it('multipleInstances_waitlisted_updateEnrollmentDialog', () => {
      expect(
        hasEnrollmentConfirmationDialog(makeTraining({ enrollment: { state: 'WAITING' } }))
      ).toBe(true);
    });

    it('multipleInstances_neitherEnabled_noDialog', () => {
      expect(hasEnrollmentConfirmationDialog(makeTraining())).toBe(false);
    });

    it('instanceSwitchEnabled_completedBelow100_noDialogUnlessMultiEnrollment', () => {
      const completed = { state: 'COMPLETED', progressPercent: 90 };

      expect(
        hasEnrollmentConfirmationDialog(
          makeTraining({ instanceSwitchEnabled: true, enrollment: completed })
        )
      ).toBe(false);
      expect(
        hasEnrollmentConfirmationDialog(
          makeTraining({
            instanceSwitchEnabled: true,
            multienrollmentEnabled: true,
            enrollment: completed,
          })
        )
      ).toBe(true);
    });
  });

  describe('isInstanceSwitchEnabledFor', () => {
    it.each([
      ['switch off', { instanceSwitchEnabled: false }, false],
      ['switch on, in progress', { instanceSwitchEnabled: true }, true],
      [
        'switch on, completed at 100',
        { instanceSwitchEnabled: true, enrollment: { state: 'COMPLETED', progressPercent: 100 } },
        true,
      ],
      [
        'switch on, completed under 100',
        { instanceSwitchEnabled: true, enrollment: { state: 'COMPLETED', progressPercent: 50 } },
        false,
      ],
    ])('%s', (_name, overrides, expected) => {
      expect(isInstanceSwitchEnabledFor(makeTraining(overrides))).toBe(expected);
    });
  });
});
