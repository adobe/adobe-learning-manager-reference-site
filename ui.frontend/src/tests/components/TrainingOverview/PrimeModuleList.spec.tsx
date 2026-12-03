/**
Copyright 2021 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import PrimeModuleList from '@components/TrainingOverview/PrimeModuleList/PrimeModuleList';
import { PrimeLearningObject, PrimeLearningObjectInstance, PrimeLearningObjectResource } from '@models/PrimeModels';

jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => ({
    user: {
      id: 'user1',
      account: { id: 'account1', shouldPreReqConsiderPassStatus: false },
    },
  }),
}));

jest.mock('@utils/hooks', () => ({
  filterLoReourcesBasedOnResourceType: (instance: any, type: string) => {
    if (type === 'Content') {
      return instance.loResources?.filter((r: any) => r.loResourceType === 'Content') || [];
    }
    return instance.loResources || [];
  },
  filterChecklistResources: (instance: any) =>
    instance.loResources?.filter(
      (r: any) => r.resourceType === 'Activity' && r.resourceSubType === 'CHECKLIST'
    ) || [],
}));

jest.mock('@utils/overview', () => ({
  arePrerequisitesEnforcedAndCompleted: () => true,
  checkLoResourceForModuleLocking: jest.fn(),
  isNonBlockingChecklistModule: jest.fn(),
  isNLModulePreviewable: (_training: any, loResource: any) =>
    !!mockGetALMConfig().nlPublicContentConfig?.nlContentConsumption &&
    !!loResource?.publicallyConsumable,
}));

const mockGetALMConfig = jest.fn();
const mockIsUserLoggedIn = jest.fn();

jest.mock('@utils/global', () => ({
  getALMConfig: () => mockGetALMConfig(),
  isUserLoggedIn: () => mockIsUserLoggedIn(),
}));

jest.mock('@components/TrainingOverview/PrimeModuleItem', () => ({
  PrimeModuleItem: ({ loResource, canPlay, isNLModulePreviewable }: any) => (
    <div
      data-testid={`module-item-${loResource.id}`}
      data-can-play={canPlay}
      data-nl-previewable={isNLModulePreviewable}
    >
      Module: {loResource.localizedMetadata[0].name}
    </div>
  ),
}));

// ─── Fixtures ────────────────────────────────────────────────────────────────

const createMockLoResource = (
  id: string,
  name: string,
  loResourceType = 'Content',
  overrides: any = {}
): PrimeLearningObjectResource =>
  ({
    id,
    localizedMetadata: [{ locale: 'en-US', name, description: '' }],
    loResourceType,
    resourceType: 'Activity',
    resourceSubType: '',
    mandatory: true,
    ...overrides,
  } as any);

const createMockTraining = (overrides: any = {}): PrimeLearningObject =>
  ({
    id: 'training1',
    loType: 'course',
    localizedMetadata: [{ locale: 'en-US', name: 'Test Training', description: '', overview: '' }],
    isSubLoOrderEnforced: false,
    enrollment: null,
    instances: [],
    subLOs: [],
    sections: [],
    ...overrides,
  } as any);

const createMockInstance = (
  loResources: PrimeLearningObjectResource[] = []
): PrimeLearningObjectInstance =>
  ({
    id: 'instance1',
    state: 'ACTIVE',
    localizedMetadata: [{ locale: 'en-US', name: 'Instance 1' }],
    isFlexible: false,
    loResources,
    enrollment: null,
  } as any);

const defaultProps = {
  training: createMockTraining(),
  trainingInstance: createMockInstance(),
  launchPlayerHandler: jest.fn(),
  loResources: [],
  isPartOfLP: false,
  isPartOfCertification: false,
  isParentLOEnrolled: false,
  isRootLOEnrolled: false,
  isRootLoPreviewEnabled: false,
  isParentFlexLP: false,
  parentHasEnforcedPrerequisites: false,
  parentHasSubLoOrderEnforced: false,
  isContent: true,
  isPreviewEnabled: false,
  updateFileSubmissionUrl: jest.fn(),
  lastPlayingLoResourceId: '',
  setTimeBetweenAttemptEnabled: jest.fn(),
  timeBetweenAttemptEnabled: false,
  isLocked: false,
  updatePlayerLoState: jest.fn(),
  childLpId: '',
  isRootLoCompleted: false,
  setEnrollViaModuleClick: jest.fn(),
  isPartOfFirstChildTraining: false,
};

const renderComponent = (props: any = {}) =>
  render(<PrimeModuleList {...defaultProps} {...props} />);

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('PrimeModuleList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetALMConfig.mockReturnValue({ guest: false });
    mockIsUserLoggedIn.mockReturnValue(true);
    // resetMocks:true wipes jest.fn() implementations; restore the "not locked / blocking" defaults.
    const overview = jest.requireMock('@utils/overview');
    overview.checkLoResourceForModuleLocking.mockReturnValue(false);
    overview.isNonBlockingChecklistModule.mockReturnValue(false);
  });

  describe('Rendering', () => {
    it('emptyLoResources_rendersEmptyList', () => {
      const { container } = renderComponent({ loResources: [] });
      const list = container.querySelector('ul');
      expect(list).toBeTruthy();
      expect(list?.children.length).toBe(0);
    });

    it('multipleLoResources_allModulesRendered', () => {
      const loResources = [
        createMockLoResource('module1', 'Module 1'),
        createMockLoResource('module2', 'Module 2'),
        createMockLoResource('module3', 'Module 3'),
      ];

      renderComponent({ loResources });

      expect(screen.getByTestId('module-item-module1')).toHaveTextContent('Module: Module 1');
      expect(screen.getByTestId('module-item-module2')).toHaveTextContent('Module: Module 2');
      expect(screen.getByTestId('module-item-module3')).toHaveTextContent('Module: Module 3');
    });
  });

  describe('Module Item Rendering', () => {
    it('twoModules_renderedAsTwoListItems', () => {
      const loResources = [
        createMockLoResource('module1', 'Module 1'),
        createMockLoResource('module2', 'Module 2'),
      ];
      const { container } = renderComponent({ loResources });
      expect(container.querySelectorAll('li').length).toBe(2);
    });

    it('twoModules_eachHasHrSeparatorWithCorrectClass', () => {
      const loResources = [
        createMockLoResource('module1', 'Module 1'),
        createMockLoResource('module2', 'Module 2'),
      ];
      const { container } = renderComponent({ loResources });
      const separators = container.querySelectorAll('hr');
      expect(separators.length).toBe(2);
      separators.forEach(sep => expect(sep.className).toContain('loResourceSeparator'));
    });
  });

  describe('Module Locking — isLocked prop', () => {
    it('isLockedTrue_allModulesReceiveCanPlayFalse', () => {
      const loResources = [
        createMockLoResource('module1', 'Module 1'),
        createMockLoResource('module2', 'Module 2'),
      ];

      renderComponent({ loResources, isLocked: true });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('false');
      expect(screen.getByTestId('module-item-module2').getAttribute('data-can-play')).toBe('false');
    });
  });

  describe('Module Locking — Guest NL Preview', () => {
    beforeEach(() => {
      mockIsUserLoggedIn.mockReturnValue(false);
    });

    it('guest_nlContentConsumptionTrue_publicVisibleTrue_modulePreviewableAndUnlocked', () => {
      mockGetALMConfig.mockReturnValue({
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      });
      const training = createMockTraining({ publicVisible: true });
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content', { publicallyConsumable: true }),
      ];

      renderComponent({ training, loResources });

      const item = screen.getByTestId('module-item-module1');
      expect(item.getAttribute('data-can-play')).toBe('true');
      expect(item.getAttribute('data-nl-previewable')).toBe('true');
    });

    it('guest_loResourcePubliclyConsumableFalse_moduleLockedAndNotPreviewable', () => {
      mockGetALMConfig.mockReturnValue({
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      });
      const training = createMockTraining({ publicVisible: true });
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content', { publicallyConsumable: false }),
      ];

      renderComponent({ training, loResources });

      const item = screen.getByTestId('module-item-module1');
      expect(item.getAttribute('data-can-play')).toBe('false');
      expect(item.getAttribute('data-nl-previewable')).toBe('false');
    });

    it('guest_nlContentConsumptionFalse_moduleLockedEvenIfPublicVisibleTrue', () => {
      mockGetALMConfig.mockReturnValue({
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: false },
      });
      const training = createMockTraining({ publicVisible: true });
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content', { publicallyConsumable: true }),
      ];

      renderComponent({ training, loResources });

      const item = screen.getByTestId('module-item-module1');
      expect(item.getAttribute('data-can-play')).toBe('false');
      expect(item.getAttribute('data-nl-previewable')).toBe('false');
    });

    it.each(['aem-es', 'aem-sites', 'aem-commerce'])(
      'anonymousWithoutGuestFlag_doesNotRequireTrainingPublicVisible_in_%s',
      usageType => {
        mockGetALMConfig.mockReturnValue({
          usageType,
          nlPublicContentConfig: { nlContentConsumption: true },
        });
        const training = createMockTraining();
        const loResources = [
          createMockLoResource('module1', 'Module 1', 'Content', { publicallyConsumable: true }),
        ];

        renderComponent({ training, loResources });

        const item = screen.getByTestId('module-item-module1');
        expect(item.getAttribute('data-can-play')).toBe('true');
        expect(item.getAttribute('data-nl-previewable')).toBe('true');
      }
    );

    it('guest_containerIsLockedTrue_takesPrecedenceOverNLPreviewFlags', () => {
      mockGetALMConfig.mockReturnValue({
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      });
      const training = createMockTraining({ publicVisible: true });
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content', { publicallyConsumable: true }),
      ];

      renderComponent({ training, loResources, isLocked: true });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe(
        'false'
      );
    });

    it('loggedIn_ignoresNLPreviewFlags_usesExistingOrderEnforcementLogic', () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      mockGetALMConfig.mockReturnValue({ guest: false });
      // publicVisible/publicallyConsumable false, but no order enforcement → still unlocked for logged-in users
      const training = createMockTraining({ publicVisible: false, isSubLoOrderEnforced: false });
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content', { publicallyConsumable: false }),
      ];

      renderComponent({ training, loResources });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('true');
    });
  });

  describe('Module Locking — Order Enforcement', () => {
    it('noOrderEnforcement_allModulesUnlocked', () => {
      const loResources = [
        createMockLoResource('module1', 'Module 1'),
        createMockLoResource('module2', 'Module 2'),
      ];

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: false }),
        parentHasSubLoOrderEnforced: false,
      });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('true');
      expect(screen.getByTestId('module-item-module2').getAttribute('data-can-play')).toBe('true');
    });
  });

  describe('Module Locking — First Child Training', () => {
    it('notFirstChildTraining_parentOrderEnforced_allModulesLocked', () => {
      const loResources = [createMockLoResource('module1', 'Module 1')];

      renderComponent({
        loResources,
        isPartOfLP: true,
        isRootLOEnrolled: false,
        parentHasSubLoOrderEnforced: true,
        isPartOfFirstChildTraining: false,
      });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('false');
    });

    it('firstChildTraining_trainingOrderEnforced_firstModuleUnlocked_secondLocked', () => {
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content'),
        createMockLoResource('module2', 'Module 2', 'Content'),
      ];
      const instance = createMockInstance(loResources);

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
        isPartOfLP: true,
        isRootLOEnrolled: false,
        parentHasSubLoOrderEnforced: true,
        isPartOfFirstChildTraining: true,
      });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('true');
      expect(screen.getByTestId('module-item-module2').getAttribute('data-can-play')).toBe('false');
    });

    it('firstChildTraining_noTrainingOrderEnforced_allModulesUnlocked', () => {
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content'),
        createMockLoResource('module2', 'Module 2', 'Content'),
      ];
      const instance = createMockInstance(loResources);

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: false }),
        trainingInstance: instance,
        isPartOfLP: true,
        isRootLOEnrolled: false,
        parentHasSubLoOrderEnforced: true,
        isPartOfFirstChildTraining: true,
      });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('true');
      expect(screen.getByTestId('module-item-module2').getAttribute('data-can-play')).toBe('true');
    });
  });

  describe('Module Locking — Resource Types', () => {
    it('preworkResourceType_orderEnforced_moduleUnlocked', () => {
      const loResources = [createMockLoResource('module1', 'Prework', 'Prework')];
      const instance = createMockInstance(loResources);

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
      });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('true');
    });

    it('testoutResourceType_orderEnforced_moduleUnlocked', () => {
      const loResources = [createMockLoResource('module1', 'Testout', 'Testout')];
      const instance = createMockInstance(loResources);

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
      });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('true');
    });
  });

  describe('Module Locking — Enrollment', () => {
    it('noEnrollment_orderEnforced_firstModuleUnlocked', () => {
      const loResources = [createMockLoResource('module1', 'Module 1', 'Content')];
      const instance = createMockInstance(loResources);
      instance.enrollment = null;

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
        isParentLOEnrolled: false,
      });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('true');
    });

    it('noEnrollment_orderEnforced_secondModuleLocked', () => {
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content'),
        createMockLoResource('module2', 'Module 2', 'Content'),
      ];
      const instance = createMockInstance(loResources);
      instance.enrollment = null;

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
        isParentLOEnrolled: false,
      });

      expect(screen.getByTestId('module-item-module2').getAttribute('data-can-play')).toBe('false');
    });
  });

  describe('Module Locking — Checklist', () => {
    it('previousModuleIsChecklist_noOrderEnforcement_nextModuleUnlocked', () => {
      const checklistResource = createMockLoResource('checklist1', 'Checklist', 'Content');
      checklistResource.resourceType = 'Activity';
      checklistResource.resourceSubType = 'CHECKLIST';
      const contentResource = createMockLoResource('module1', 'Module 1', 'Content');
      const loResources = [checklistResource, contentResource];
      const instance = createMockInstance(loResources);
      instance.enrollment = { loResourceGrades: [] } as any;

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: false }),
        trainingInstance: instance,
        isParentLOEnrolled: true,
      });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('true');
    });

    it('previousChecklistPassed_orderEnforced_nextModuleUnlocked', () => {
      const checklistResource = createMockLoResource('checklist1', 'Checklist', 'Content');
      checklistResource.resourceType = 'Activity';
      checklistResource.resourceSubType = 'CHECKLIST';
      const contentResource = createMockLoResource('module1', 'Module 1', 'Content');
      const loResources = [checklistResource, contentResource];
      const instance = createMockInstance(loResources);
      instance.enrollment = {
        loResourceGrades: [{ id: 'grade-checklist1', hasPassed: true }],
      } as any;

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
        isParentLOEnrolled: true,
      });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('true');
    });
  });

  describe('Module Locking — Checklist (order enforced, enrolled)', () => {
    const makeChecklist = (overrides: any = {}) =>
      createMockLoResource('checklist1', 'Checklist', 'Content', {
        resourceType: 'Activity',
        resourceSubType: 'CHECKLIST',
        ...overrides,
      });

    const renderAfterChecklist = (checklist: any, loResourceGrades: any[]) => {
      const next = createMockLoResource('module1', 'Module 1', 'Content');
      const loResources = [checklist, next];
      const instance = createMockInstance(loResources);
      instance.enrollment = { loResourceGrades } as any;
      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
        isParentLOEnrolled: true,
      });
      return screen.getByTestId('module-item-module1').getAttribute('data-can-play');
    };

    beforeEach(() => {
      // Pure derivation over the resource's own fields — run the real implementation.
      jest
        .requireMock('@utils/overview')
        .isNonBlockingChecklistModule.mockImplementation(
          jest.requireActual('@utils/overview').isNonBlockingChecklistModule
        );
    });

    it('previousChecklistEvaluationPending_evenIfGradePassed_nextModuleLocked', () => {
      const canPlay = renderAfterChecklist(
        makeChecklist({ checklistEvaluationStatus: 'PENDING', isChecklistMandatory: true }),
        [{ id: 'grade-checklist1', hasPassed: true }]
      );
      expect(canPlay).toBe('false');
    });

    it('previousChecklistHasNoGrade_orderEnforced_nextModuleLocked', () => {
      const canPlay = renderAfterChecklist(makeChecklist({ isChecklistMandatory: false }), []);
      expect(canPlay).toBe('false');
    });

    it('previousChecklistNonBlocking_notPassed_nextModuleUnlocked', () => {
      const canPlay = renderAfterChecklist(makeChecklist({ isChecklistMandatory: false }), [
        { id: 'grade-checklist1', hasPassed: false },
      ]);
      expect(canPlay).toBe('true');
    });

    it('previousChecklistMandatory_notPassed_nextModuleLocked', () => {
      const canPlay = renderAfterChecklist(makeChecklist({ isChecklistMandatory: true }), [
        { id: 'grade-checklist1', hasPassed: false },
      ]);
      expect(canPlay).toBe('false');
    });
  });

  describe('Module Locking — checkLoResourceForModuleLocking', () => {
    beforeEach(() => {
      jest
        .requireMock('@utils/overview')
        .checkLoResourceForModuleLocking.mockImplementation(
          jest.requireActual('@utils/overview').checkLoResourceForModuleLocking
        );
    });

    it('orderEnforced_enrolledWithNoPreviousModuleGrades_secondModuleLocked_firstUnlocked', () => {
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content'),
        createMockLoResource('module2', 'Module 2', 'Content'),
      ];
      const instance = createMockInstance(loResources);
      instance.enrollment = { loResourceGrades: [] } as any;

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
        isParentLOEnrolled: true,
      });

      expect(screen.getByTestId('module-item-module1').getAttribute('data-can-play')).toBe('true');
      expect(screen.getByTestId('module-item-module2').getAttribute('data-can-play')).toBe('false');
    });

    it('orderEnforced_enrolledWithPreviousModuleCompleted_secondModuleUnlocked', () => {
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content'),
        createMockLoResource('module2', 'Module 2', 'Content'),
      ];
      const instance = createMockInstance(loResources);
      instance.enrollment = { loResourceGrades: [{ id: 'module1', completed: true }] } as any;

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
        isParentLOEnrolled: true,
      });

      expect(screen.getByTestId('module-item-module2').getAttribute('data-can-play')).toBe('true');
    });
  });

  describe('Module Locking — Prerequisites', () => {
    afterEach(() => {
      jest.requireMock('@utils/overview').arePrerequisitesEnforcedAndCompleted = jest.fn(() => true);
    });

    it('prerequisitesEnforcedAndNotCompleted_moduleLocked', () => {
      jest.requireMock('@utils/overview').arePrerequisitesEnforcedAndCompleted = jest.fn(
        () => false
      );
      const loResources = [
        createMockLoResource('module1', 'Module 1', 'Content'),
        createMockLoResource('module2', 'Module 2', 'Content'),
      ];
      const instance = createMockInstance(loResources);
      instance.enrollment = { loResourceGrades: [] } as any;

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
        isParentLOEnrolled: true,
      });

      expect(screen.getByTestId('module-item-module2').getAttribute('data-can-play')).toBe('false');
    });
  });

  describe('Module Locking — Mixed Resource Types', () => {
    it('preworkAndTestout_alwaysUnlocked_evenWithEnrollmentAndOrderEnforced', () => {
      const preworkResource = createMockLoResource('prework1', 'Prework', 'Prework');
      const contentResource1 = createMockLoResource('module1', 'Module 1', 'Content');
      const contentResource2 = createMockLoResource('module2', 'Module 2', 'Content');
      const testoutResource = createMockLoResource('testout1', 'Testout', 'Testout');
      const loResources = [preworkResource, contentResource1, contentResource2, testoutResource];
      const instance = createMockInstance(loResources);
      instance.enrollment = { loResourceGrades: [{ id: 'module1', hasPassed: true }] } as any;

      renderComponent({
        loResources,
        training: createMockTraining({ isSubLoOrderEnforced: true }),
        trainingInstance: instance,
        isParentLOEnrolled: true,
      });

      expect(screen.getByTestId('module-item-prework1').getAttribute('data-can-play')).toBe('true');
      expect(screen.getByTestId('module-item-testout1').getAttribute('data-can-play')).toBe('true');
    });
  });
});
