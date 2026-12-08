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
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { Provider as SpectrumProvider, defaultTheme } from '@adobe/react-spectrum';
import { createStore } from 'redux';
import PrimeTrainingPageMetaData from '@components/TrainingOverview/PrimeTrainingPageMetadata/PrimeTrainingPageMetaData';
import { AlertType } from '@common/Alert/AlertDialog';
import { AppMode, DownloadStatus } from '@utils/mobileAppUtils/appConstants';
import { PrimeLearningObject } from '@models/PrimeModels';
import {
  CONTENT,
  ADOBE_COMMERCE,
  ERROR_ALREADY_ADDED,
  ALM_FETCH_CART,
  PAPI_ERROR_CODES,
} from '@utils/constants';

let mockRenderRealPopup = false;

// ─── Redux store ─────────────────────────────────────────────────────────────

const mockStore = createStore((state: any = {}) => state, {
  appState: { downloadProgress: [], appMode: 'ONLINE' },
});

// A store whose appState can be updated mid-test via SET_APP_STATE, used by the
// download-alert-gating tests where downloadProgress changes after mount.
const createDownloadTestStore = (appState: any) =>
  createStore(
    (state: any = { appState }, action: any) =>
      action.type === 'SET_APP_STATE'
        ? { ...state, appState: { ...state.appState, ...action.payload } }
        : state,
    { appState }
  );

// ─── window.ALM (must be set before component import resolution) ──────────────

const mockALMConfig = {
  guest: false,
  trainingOverviewPath: '/training',
  instancePath: '/instance',
  usageType: 'SELF',
  learnerDesktopApp: false,
  learnerMobileApp: false,
  handleLinkedInContentExternally: false,
  handleShareExternally: false,
  accountId: 'test-account-id',
  baseUrl: 'https://test.example.com',
  locale: 'en-US',
  accessToken: 'test-token',
  csrfToken: 'test-csrf',
  almBaseURL: 'https://test.example.com',
  primeApiURL: 'https://test.example.com/primeapi/v2',
};

// Referenced by the delete-personalized-path success flow (setTimeout(() =>
// getALMObject().navigateToHomePage(), 300)); declared here so the "delete path" test
// below can flush and assert on it deterministically instead of leaking a real timer.
const mockNavigateToHomePage = jest.fn();

// Referenced by addToCart's success path (getALMObject().updateCart(totalQuantity)).
// Without this, the call throws inside addToCart's try/catch and is silently
// swallowed, making the success path look untestable.
const mockUpdateCart = jest.fn();

// Referenced by the real utils/global.ts#isExtensionAllowed (`typeof
// getALMObject().isExtensionAllowed === 'function' && getALMObject().isExtensionAllowed(...)`
// — @utils/global is only partially mocked, spreading in the real isExtensionAllowed).
// Without this, isExtensionAllowed is permanently false and showNativeExtensions can never render.
const mockIsExtensionAllowed = jest.fn(() => false);

// Referenced by renderAuthorDetails's getAuthorDetails/navigateToAuthorPage click handler.
const mockNavigateToAuthorPage = jest.fn();

// Referenced by the real utils/global.ts#navigateToLoggedInLO (guest-mode enroll click).
const mockHandleLogIn = jest.fn();
const mockIsPrimeUserLoggedIn = jest.fn();

Object.defineProperty(window, 'ALM', {
  value: {
    getALMConfig: () => mockALMConfig,
    getAccessToken: () => 'test-token',
    getCsrfToken: () => 'test-csrf',
    isPrimeUserLoggedIn: () => mockIsPrimeUserLoggedIn(),
    handleLogOut: () => {},
    handleLogIn: mockHandleLogIn,
    storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    ALMConfig: mockALMConfig,
    navigateToHomePage: mockNavigateToHomePage,
    updateCart: mockUpdateCart,
    isExtensionAllowed: mockIsExtensionAllowed,
    navigateToAuthorPage: mockNavigateToAuthorPage,
  },
  writable: true,
  configurable: true,
});

// jsdom has no real clipboard API; mock it per test-rules.md's "mock browser APIs" guidance
// (same established pattern as PrimeTrainingOverviewHeader.spec.tsx's Share describe).
Object.assign(navigator, {
  clipboard: { writeText: jest.fn(() => Promise.resolve()) },
});

// ─── Child component stubs ────────────────────────────────────────────────────

jest.mock('@components/StarRatingSubmitDialog', () => ({
  StarRatingSubmitDialog: () => <div data-testid="star-rating-dialog" />,
}));

jest.mock('@components/Common/ALMTooltip', () => ({
  ALMTooltip: ({ message }: any) => <span data-testid="tooltip">{message}</span>,
}));

jest.mock('@components/ALMPopup', () => ({
  ALMPopup: (props: any) => {
    if (mockRenderRealPopup) {
      const { ALMPopup } = jest.requireActual('@components/ALMPopup/ALMPopup');
      return <ALMPopup {...props} />;
    }
    return props.isOpen ? <div id={props.id} data-testid="popup">{props.children}</div> : null;
  },
  ALMPopupContent: ({ children }: any) => <div>{children}</div>,
}));

jest.mock('@components/TrainingOverview/PrimeTrainingPageExtraDetailsJobAids', () => ({
  PrimeTrainingPageExtraJobAid: () => <div data-testid="job-aid" />,
}));

jest.mock('@components/TrainingOverview/PrimeTrainingRelatedLoList', () => ({
  PrimeTrainingRelatedLoList: () => <div data-testid="related-lo-list" />,
}));

jest.mock('@components/ALMLpLeaderBoard', () => ({
  PrimeLoLeaderBoard: () => <div data-testid="leaderboard" />,
}));

jest.mock('@components/SessionConflict/SessionConflictDialog', () => ({
  __esModule: true,
  default: jest.fn(),
}));

// ─── Context mocks ────────────────────────────────────────────────────────────

const defaultUserContext = {
  user: {
    id: 'user123',
    contentLocale: 'en-US',
    enrollOnClick: false,
    account: {
      id: 'account123',
      shouldPreReqConsiderPassStatus: false,
      enableECommerce: false,
      multiItemCartEnabled: false,
      enableOffline: false,
    },
  },
};
// jest.fn()-backed (rather than a static factory return) so account fields like
// alternateCompletionEnabled can be overridden per test — matching the same
// static-mock-to-jest.fn() conversion already applied to @utils/hooks/@utils/lo-utils
// exports elsewhere in this file (see the "Start button disable logic" ledger note).
const mockUseUserContext = jest.fn(() => defaultUserContext);
jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => mockUseUserContext(),
}));

const mockUseDeviceTypeContext = jest.fn();
jest.mock('@contextProviders/DeviceContextProvider', () => ({
  useDeviceTypeContext: () => mockUseDeviceTypeContext(),
}));

// ─── Hook / utility mocks ─────────────────────────────────────────────────────

jest.mock('@hooks', () => ({
  ...jest.requireActual('@hooks'),
  useProfile: jest.fn(),
}));

const mockAlmAlert = jest.fn();
jest.mock('@common/Alert/useAlert', () => ({
  useAlert: () => [mockAlmAlert],
}));

const mockConfirmationAlert = jest.fn();
jest.mock('@common/Alert/useConfirmationAlert', () => ({
  useConfirmationAlert: () => [mockConfirmationAlert],
  VariantType: { WARNING: 'warning', ERROR: 'error' },
}));

jest.mock('@utils/hooks', () => ({
  useCanShowRating: () => false,
  filterLoReourcesBasedOnResourceType: jest.fn(() => []),
  hasSingleActiveInstance: jest.fn(() => true),
  getEnrolledInstancesCount: () => 0,
  getEnrollment: jest.fn(() => null),
  isEnrolledInAutoInstance: () => false,
  getCoursesInsideFlexLP: () => [],
  getCourseInstanceMapping: jest.fn(() => ({})),
  checkIfEntityIsValid: jest.fn(() => false),
  getConflictingSessions: jest.fn(() => Promise.resolve([])),
  isValidSubLoForFlexLpToLaunch: () => false,
  isEnrolledInstanceAutoInstance: () => false,
  getTrainingUrl: (url: string) => url,
}));

const mockGetALMAccount = jest.fn();
jest.mock('@utils/global', () => {
  const actual = jest.requireActual('@utils/global');
  return {
    ...actual,
    getALMAccount: () => mockGetALMAccount(),
    sendEvent: jest.fn(),
  };
});

// launchContentUrlInNewWindow (real, from @utils/global) calls RestAdapter.ajax — mock the
// I/O boundary so the LinkedIn-redirect branch can run for real without a live network call.
jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { ajax: jest.fn(() => Promise.resolve(null)) },
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationReplaced: (key: string) => key,
  GetTranslationsReplaced: (key: string, params?: Record<string, any>) =>
    params ? `${key}::${JSON.stringify(params)}` : key,
  getPreferredLocalizedMetadata: (items: any[]) => items?.[0] || {},
}));

jest.mock('@utils/overview', () => ({
  arePrerequisitesEnforcedAndCompleted: jest.fn(() => true),
  checkIsEnrolled: jest.fn(() => false),
  storeActionInNonLoggedMode: jest.fn(),
  notifyParentToCleanModuleParams: jest.fn(),
}));

jest.mock('@utils/lo-utils', () => ({
  getTrainingTypeLabel: () => 'Course',
  shouldResetAttempt: () => false,
  shouldShowContinueButton: () => false,
  shouldShowOnlyExternalAuthor: jest.fn(() => false),
  subLoHasResources: () => false,
  getTrainingLink: () => 'https://test.com',
  doesFirstTrainingHavePrerequisites: jest.fn(() => ({
    hasPrerequisites: false,
    trainingType: 'course',
  })),
  getAllCoreContentModulesOfTraining: () => [],
  getAllCoursesOfTraining: () => [],
  getAllJobAidsInTraining: () => [],
  getAllPreviewableModules: () => [],
  getSectionLOsOrder: () => [],
  courseIsNotCrVcOrTimingEnabled: jest.fn(() => true),
  disableStart: jest.fn(() => false),
  findSubLoToLaunchForFlexLp: () => ({}),
  getFirstSubLoOfParentLo: (lo: any) => lo,
  // jest.fn()-backed so shouldDisableRevisit's !isReattemptAllowed && !isRevisitAllowed
  // branch can be driven false per test (see the "Revisit button disable logic" describe).
  isReattemptAllowed: jest.fn(() => true),
  isRevisitAllowed: jest.fn(() => true),
  getCourseIdAndInstanceIdFromResourceId: () => ({ courseId: '', instanceId: '' }),
  getInstanceIdToLaunch: () => '',
  getModuleIdToLaunch: jest.fn().mockReturnValue(''),
}));

jest.mock('@utils/instance', () => ({
  ...jest.requireActual('@utils/instance'),
  checkIfEnrollmentDeadlineNotPassed: () => true,
  checkIfUnenrollmentDeadlinePassed: () => false,
  hasTeamBasedActivity: (trainingInstance: any) =>
    trainingInstance?.loResources?.some((res: any) => res.teamBasedActivity ?? false) ?? false,
  isTeamSubmissionSwitchBlocked: (currentInstance: any) =>
    !!currentInstance?.loResources?.some(
      (loResource: any) =>
        loResource.teamBasedActivity &&
        loResource.submissionState &&
        loResource.submissionState !== 'PENDING_SUBMISSION'
    ),
}));

jest.mock('@utils/native-extensibility', () => ({
  InvocationType: { LEARNER_OVERVIEW: 'LEARNER_OVERVIEW', LEARNER_ENROLL: 'LEARNER_ENROLL' },
  // jest.fn()-backed (rather than a static return) so the native-extensions section
  // (showNativeExtensions) can be driven to its truthy branch per test — see the
  // "Recommendations / job-aids / ..." describe block.
  getExtension: jest.fn(() => null),
  isExtensionAllowedForLO: jest.fn(() => false),
}));

jest.mock('@utils/price', () => ({
  getFormattedPrice: (price: any) => `$${price}`,
}));

jest.mock('@utils/dateTime', () => ({
  modifyTime: () => '01/01/2024',
  modifyTimeDDMMYY: () => '01/01/2024',
}));

jest.mock('@utils/catalog', () => ({ debounce: (fn: any) => fn }));

jest.mock('@utils/mobileAppUtils/downloadUtils', () => ({
  getDownloadLinks: () => Promise.resolve([]),
  sendDownloadContentEvent: jest.fn(),
  showDownloadButton: jest.fn(() => false),
  // Referenced by removeOfflineContentAfterUnenroll (PrimeTrainingPageMetaData.tsx:799-802),
  // which chains a bare .catch(() => {}) onto the call — without this, the call throws
  // synchronously (undefined is not a function) *inside* unEnrollmentClickHandler's own
  // try block, silently flipping every unenroll-success test into the error branch.
  deleteDownloadedContentForTraining: jest.fn(() => Promise.resolve()),
}));

jest.mock('@utils/widgets/utils', () => ({ downloadFile: jest.fn() }));

const mockLaunchModuleInPopup = jest.fn();
const mockCancelPendingModulePopup = jest.fn();
const mockOpenPendingModulePopup = jest.fn();
jest.mock('@utils/module-popup', () => ({
  LaunchModuleInPopup: (...args: any[]) => mockLaunchModuleInPopup(...args),
  CancelPendingModulePopup: (...args: any[]) => mockCancelPendingModulePopup(...args),
  OpenPendingModulePopup: (...args: any[]) => mockOpenPendingModulePopup(...args),
}));

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const makeInstance = (overrides: any = {}): any => ({
  id: 'instance1',
  state: 'ACTIVE',
  localizedMetadata: [{ name: 'Default Instance', locale: 'en-US' }],
  loResources: [],
  isFlexible: false,
  seatLimit: 0,
  enrollmentDeadline: null,
  unenrollmentDeadline: null,
  completionDeadline: null,
  ...overrides,
});

const makeTraining = (overrides: any = {}): any => ({
  id: 'course1',
  loType: 'course',
  localizedMetadata: [{ name: 'Test Course', description: 'Test Desc', locale: 'en-US' }],
  enrollment: null,
  instances: [{ id: 'instance1', state: 'ACTIVE', localizedMetadata: [{ name: 'Instance 1' }] }],
  subLOs: [],
  sections: [],
  isBookmarked: false,
  hasPreview: false,
  price: 0,
  unenrollmentAllowed: true,
  instanceSwitchEnabled: false,
  multienrollmentEnabled: false,
  enrollmentType: 'SELF',
  isExternal: false,
  authorNames: [],
  supplementaryLOs: [],
  supplementaryResources: [],
  products: [],
  roles: [],
  hasOptionalLoResources: false,
  loResourceCompletionCount: 0,
  isSubLoOrderEnforced: false,
  extensionOverrides: [],
  dateCreated: '2024-01-01',
  showAggregatedResources: false,
  ...overrides,
});

const defaultProps = {
  trainingInstance: makeInstance(),
  skills: [],
  training: makeTraining(),
  badge: { badgeUrl: '' } as any,
  instanceSummary: { enrollmentCount: 0, seatLimit: 0 } as any,
  showAuthorInfo: 'true',
  showEnrollDeadline: 'true',
  enrollmentHandler: jest.fn(() => Promise.resolve({ id: 'enrollment1' })),
  flexLpEnrollHandler: jest.fn(),
  updateRating: jest.fn(() => Promise.resolve()),
  updateLearningObject: jest.fn(() => Promise.resolve({} as any)),
  updateBookMark: jest.fn(() => Promise.resolve()),
  alternateLanguages: Promise.resolve([]),
  launchPlayerHandler: jest.fn(),
  addToCartHandler: jest.fn(() => Promise.resolve({ items: [], totalQuantity: 0, error: null })),
  addToCartNativeHandler: jest.fn(() => Promise.resolve({ redirectionUrl: '', error: null })),
  buyNowNativeHandler: jest.fn(() => Promise.resolve({ redirectionUrl: '', error: null })),
  updateEnrollmentHandler: jest.fn(),
  unEnrollmentHandler: jest.fn(() => Promise.resolve()),
  jobAidClickHandler: jest.fn(),
  isPreviewEnabled: false,
  waitlistPosition: '',
  setActiveExtension: jest.fn(),
  timeBetweenAttemptEnabled: false,
  courseInstanceMapping: {},
  isFlexLPOrContainsFlexLP: false,
  areAllInstancesSelected: jest.fn(() => true),
  lastPlayingLoResourceId: '',
  lastPlayingCourseId: '',
  lastPlayingCourseInstanceId: '',
  relatedCoursesList: [],
  relatedLpList: [],
  sourceAlternateLOs: [],
  sourceAlternateLoCount: 0,
  loadAllSourceAlternateLOs: jest.fn(),
  setCourseInstanceMapping: jest.fn(),
  enrollViaModuleClick: {},
  setEnrollViaModuleClick: jest.fn(),
  isRegisterInterestEnabled: false,
  registerInterestHandler: jest.fn(),
  isCourseEnrollable: true,
  isCourseEnrolled: false,
};

const renderComponent = (props: any = {}, store: any = mockStore) =>
  render(
    <Provider store={store}>
      <IntlProvider locale="en-US">
        <PrimeTrainingPageMetaData {...defaultProps} {...props} />
      </IntlProvider>
    </Provider>
  );

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('PrimeTrainingPageMetaData', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsPrimeUserLoggedIn.mockReturnValue(true);
    require('@hooks').useProfile.mockReturnValue({ updateProfileSettings: jest.fn() });
    // Restore jest.fn() implementations cleared by resetMocks:true
    const hooks = require('@utils/hooks');
    hooks.getEnrollment.mockReturnValue(null);
    hooks.hasSingleActiveInstance.mockReturnValue(true);
    hooks.filterLoReourcesBasedOnResourceType.mockReturnValue([]);
    hooks.getCourseInstanceMapping.mockReturnValue({});
    hooks.checkIfEntityIsValid.mockReturnValue(false);

    const overview = require('@utils/overview');
    overview.checkIsEnrolled.mockReturnValue(false);
    overview.arePrerequisitesEnforcedAndCompleted.mockReturnValue(true);

    mockUseUserContext.mockReturnValue(defaultUserContext);

    const loUtils = require('@utils/lo-utils');
    loUtils.courseIsNotCrVcOrTimingEnabled.mockReturnValue(true);
    loUtils.disableStart.mockReturnValue(false);
    loUtils.isReattemptAllowed.mockReturnValue(true);
    loUtils.isRevisitAllowed.mockReturnValue(true);
    loUtils.doesFirstTrainingHavePrerequisites.mockReturnValue({
      hasPrerequisites: false,
      trainingType: 'course',
    });
    loUtils.shouldShowOnlyExternalAuthor.mockReturnValue(false);

    require('@utils/native-extensibility').getExtension.mockReturnValue(null);
    require('@utils/native-extensibility').isExtensionAllowedForLO.mockReturnValue(false);
    mockIsExtensionAllowed.mockReturnValue(false);

    const almHooks = require('../../../almLib/hooks');

    mockGetALMAccount.mockResolvedValue({
      id: 'account123',
      multiItemCartEnabled: false,
      enableECommerce: false,
      enableOffline: false,
      contentLocales: [],
      extensions: [],
    });

    const downloadUtils = require('@utils/mobileAppUtils/downloadUtils');
    downloadUtils.showDownloadButton.mockReturnValue(false);

    mockUseDeviceTypeContext.mockReturnValue({ isDesktop: true, isTablet: false, isMobile: false });
  });

  describe('Metadata CSS customization', () => {
    it('render_courseMetadata_exposesUniqueSelectorsOnWholeSections', async () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);
      hooks.getEnrollment.mockReturnValue({ state: 'STARTED', dateEnrolled: '2024-01-01' });
      mockGetALMAccount.mockResolvedValue({
        id: 'account123',
        enableECommerce: true,
        contentLocales: [],
        extensions: [],
      });
      require('@utils/native-extensibility').getExtension.mockReturnValue({
        localizedMetadata: [{ label: 'My Extension' }],
      });
      mockIsExtensionAllowed.mockReturnValue(true);

      const { container } = renderComponent({
        training: makeTraining({
          price: 10,
          loResourceCompletionCount: 1,
          whoShouldTake: ['Developers'],
          authorNames: ['Metadata Author'],
          supplementaryLOs: [{ id: 'job-aid-1' }],
          supplementaryResources: [{ id: 'resource-1', name: 'Reference Guide' }],
          products: [{ id: 'product-1', name: 'Photoshop', levels: [] }],
          roles: undefined,
        }),
        trainingInstance: makeInstance({ completionDeadline: '2099-01-01' }),
        skills: [{ name: 'React', levelName: 'Intermediate', level: 'INTERMEDIATE', credits: 10 }],
        badge: { badgeUrl: 'https://example.com/badge.png' },
        alternateLanguages: Promise.resolve(['Spanish']),
      });
      expect(await screen.findByText('Spanish')).toBeInTheDocument();
      expect(await screen.findByText('alm.purchase.details')).toBeInTheDocument();

      const sections = [
        ['purchase-details', 'alm.purchase.details'],
        ['instance-configuration', 'Default Instance'],
        ['alternate-languages', 'Spanish'],
        ['completion-status', 'alm.minimum.module.required'],
        ['who-should-attend', 'Developers'],
        ['skills', 'React'],
        ['deadlines', 'alm.overview.deadline'],
        ['badges', 'alm.overview.badge'],
        ['recommendations', 'Photoshop'],
        ['native-extensions', 'My Extension'],
        ['job-aids', 'alm.training.jobAid'],
        ['resources', 'Reference Guide'],
        ['authors', 'Metadata Author'],
      ];
      expect(
        Array.from(container.querySelectorAll('[data-id]')).map(section =>
          section.getAttribute('data-id')
        )
      ).toEqual(sections.map(([id]) => id));
      sections.forEach(([id, text]) => {
        const section = container.querySelector(`[data-id="${id}"]`);
        expect(section).toHaveClass('paddingSeperator');
        expect(section).toHaveTextContent(text);
      });
    });

    it('render_autoInstance_exposesOneInstanceConfigurationSelector', () => {
      const hooks = require('@utils/hooks');
      const actualHooks = jest.requireActual('@utils/hooks');
      const autoEnrollmentSpy = jest
        .spyOn(hooks, 'isEnrolledInAutoInstance')
        .mockImplementation(actualHooks.isEnrolledInAutoInstance);
      const autoInstanceSpy = jest
        .spyOn(hooks, 'isEnrolledInstanceAutoInstance')
        .mockImplementation(actualHooks.isEnrolledInstanceAutoInstance);
      try {
        const { container } = renderComponent({
          training: makeTraining({
            enrollment: { enrollmentSource: 'AUTO_ENROLL', loInstance: { isAET: true } },
            instances: [
              makeInstance(),
              makeInstance({ id: 'instance2' }),
              makeInstance({ id: 'instance3' }),
            ],
          }),
        });

        expect(container.querySelectorAll('[data-id="instance-configuration"]')).toHaveLength(1);
        expect(container.querySelector('[data-id="instance-configuration"]')).toHaveTextContent(
          'alm.text.autoInstance'
        );
      } finally {
        autoEnrollmentSpy.mockRestore();
        autoInstanceSpy.mockRestore();
      }
    });

    it('render_unavailableMetadata_doesNotExposeEmptySectionWrappers', async () => {
      const { container } = renderComponent({
        training: makeTraining({ products: undefined, roles: undefined }),
      });
      await act(async () => {
        await defaultProps.alternateLanguages;
      });

      expect(container.querySelector('[data-id]')).toBeNull();
    });

    it.each([
      ['skills', 'React', 'authors', 'Metadata Author'],
      ['authors', 'Metadata Author', 'skills', 'React'],
    ])(
      'render_customCss_hidesOnlyTheTargetedMetadataSection_%s',
      (id, text, otherId, otherText) => {
        const { container } = renderComponent({
          training: makeTraining({ authorNames: ['Metadata Author'] }),
          skills: [
            { name: 'React', levelName: 'Intermediate', level: 'INTERMEDIATE', credits: 10 },
          ],
        });
        const section = container.querySelector(`[data-id="${id}"]`);
        const otherSection = container.querySelector(`[data-id="${otherId}"]`);
        expect(section).toBeVisible();
        expect(otherSection).toBeVisible();

        const stylesheet = document.createElement('style');
        stylesheet.textContent = `[data-id="${id}"] { display: none; }`;
        document.head.appendChild(stylesheet);
        try {
          expect(section).not.toBeVisible();
          expect(screen.getByText(text, { exact: false })).not.toBeVisible();
          expect(otherSection).toBeVisible();
          expect(screen.getByText(otherText, { exact: false })).toBeVisible();
        } finally {
          stylesheet.remove();
        }
        expect(section).toBeVisible();
      }
    );
  });

  describe('Skills Section', () => {
    const makeSkill = (
      name: string,
      state: string,
      credits = 10,
      learningObjectId = 'course1'
    ) => ({
      learningObjectId,
      credits,
      type: 'learningObjectSkill',
      skillLevel: {
        name: 'Intermediate',
        level: '2',
        maxCredits: 100,
        skill: { name, state },
      },
    });

    const renderTrainingSkills = (training: PrimeLearningObject) => {
      const { useTrainingSkills } =
        jest.requireActual<typeof import('@utils/hooks')>('@utils/hooks');
      const MetadataWithTrainingSkills = () => {
        const skills = useTrainingSkills(training);
        return (
          <PrimeTrainingPageMetaData
            {...defaultProps}
            training={training}
            skills={skills}
            deletePersonalizedPathHandler={jest.fn(async () => {})}
            personalizedPathEnrollmentHandler={jest.fn(async () => {})}
          />
        );
      };

      return render(
        <Provider store={mockStore}>
          <IntlProvider
            locale="en-US"
            messages={{ 'alm.training.skill.credits': '{x} credits' }}
          >
            <MetadataWithTrainingSkills />
          </IntlProvider>
        </Provider>
      );
    };

    it('skills_nonEmpty_skillsSectionShown', () => {
      const skills = [
        { name: 'React', levelName: 'Intermediate', level: 'INTERMEDIATE', credits: 10 },
      ];
      const { container } = renderComponent({ skills });
      expect(container.querySelector('[data-automationid="skills-achieved"]')).toBeInTheDocument();
      expect(container.querySelector('[data-id="skills"]')).toHaveTextContent('React');
      expect(container.querySelector('[data-automationid="React"]')).toBeInTheDocument();
    });

    it('skills_empty_skillsSectionHidden', () => {
      const { container } = renderComponent({ skills: [] });
      expect(container.querySelector('[data-automationid="skills-achieved"]')).toBeNull();
    });

    it.each(['Deleted', 'DELETED'])(
      'skills_%sSkillsExcluded_activeAndRetiredRowsKeepTheirCredits',
      state => {
        const training = makeTraining({
          skills: [
            makeSkill('React', 'Active'),
            makeSkill('React', state, 90),
            makeSkill('Obsolete skill', state),
            makeSkill('Legacy skill', 'Retired', 4),
          ],
        });
        const { container } = renderTrainingSkills(training);

        expect(within(container).getByText('React -')).toHaveTextContent(
          'React - Intermediate 10 credits'
        );
        expect(within(container).getByText('Legacy skill -')).toHaveTextContent(
          'Legacy skill - Intermediate 4 credits'
        );
        expect(container).not.toHaveTextContent('Obsolete skill');
      }
    );

    it('skills_allDeleted_skillsSectionAndHeadingHidden', () => {
      const { container } = renderTrainingSkills(
        makeTraining({ skills: [makeSkill('Obsolete skill', 'Deleted')] })
      );

      expect(container.querySelector('[data-id="skills"]')).toBeNull();
      expect(container.querySelector('[data-automationid="skills-achieved"]')).toBeNull();
      expect(container).not.toHaveTextContent('Obsolete skill');
    });

    it('skills_deletedParentWithActiveChild_skillsSectionAndHeadingHidden', () => {
      const { container } = renderTrainingSkills(
        makeTraining({
          loType: 'learningProgram',
          skills: [makeSkill('Deleted parent skill', 'Deleted')],
          subLOs: [
            makeTraining({
              id: 'child-course',
              skills: [makeSkill('Child skill', 'Active', 5, 'child-course')],
            }),
          ],
        })
      );

      expect(container.querySelector('[data-id="skills"]')).toBeNull();
      expect(container.querySelector('[data-automationid="skills-achieved"]')).toBeNull();
      expect(container).not.toHaveTextContent('Deleted parent skill');
      expect(container).not.toHaveTextContent('Child skill');
    });

    it('skills_inheritedFromChildCourse_deletedSkillsHidden', () => {
      const { container } = renderTrainingSkills(
        makeTraining({
          skills: [],
          subLOs: [
            makeTraining({
              id: 'child-course',
              skills: [
                makeSkill('Child skill', 'Active', 5, 'child-course'),
                makeSkill('Deleted child skill', 'Deleted', 10, 'child-course'),
              ],
            }),
          ],
        })
      );

      expect(container).toHaveTextContent('Child skill - Intermediate 5 credits');
      expect(container).not.toHaveTextContent('Deleted child skill');
    });
  });

  describe('Badge Section', () => {
    it('badge_withBadgeUrl_badgeSectionShown', () => {
      const { container } = renderComponent({
        badge: { badgeUrl: 'https://example.com/badge.png' },
      });
      expect(container.querySelector('[data-automationid="badgeUrl"]')).toBeInTheDocument();
      expect(container.querySelector('[data-id="badges"] img')).toHaveAttribute(
        'src',
        'https://example.com/badge.png'
      );
    });

    it('badge_noBadgeUrl_badgeSectionHidden', () => {
      const { container } = renderComponent({ badge: { badgeUrl: '' } });
      expect(container.querySelector('[data-automationid="badgeUrl"]')).toBeNull();
    });
  });

  describe('Certification Sections', () => {
    it('certification_showsCertificationTypeSections', () => {
      const { container } = renderComponent({
        training: makeTraining({ loType: 'certification' }),
      });
      expect(screen.getByText('alm.overview.certification.type')).toBeInTheDocument();
      expect(screen.getByText('alm.overview.certification.validity')).toBeInTheDocument();
      expect(container.querySelectorAll('[data-id="certification-type"]')).toHaveLength(1);
      expect(container.querySelector('[data-id="certification-type"]')).toHaveTextContent(
        'alm.overview.certification.type'
      );
      expect(container.querySelectorAll('[data-id="certification-validity"]')).toHaveLength(1);
      expect(container.querySelector('[data-id="certification-validity"]')).toHaveTextContent(
        'alm.overview.certification.validity'
      );
    });

    it('notCertification_certificationSectionsHidden', () => {
      renderComponent({ training: makeTraining({ loType: 'course' }) });
      expect(screen.queryByText('alm.overview.certification.type')).toBeNull();
      expect(screen.queryByText('alm.overview.certification.validity')).toBeNull();
    });
  });

  describe('Author Section', () => {
    it('showAuthorInfo_true_withAuthors_authorsShown', () => {
      const { container } = renderComponent({
        training: makeTraining({ authorNames: ['John Doe'] }),
        showAuthorInfo: 'true',
      });
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(container.querySelector('[data-id="authors"]')).toHaveTextContent('John Doe');
    });

    it('showAuthorInfo_false_authorsSectionHidden', () => {
      renderComponent({
        training: makeTraining({ authorNames: ['John Doe'] }),
        showAuthorInfo: 'false',
      });
      expect(screen.queryByText('John Doe')).toBeNull();
    });

    it('showAuthorInfo_true_noAuthorNames_authorsSectionHidden', () => {
      renderComponent({
        training: makeTraining({ authorNames: [] }),
        showAuthorInfo: 'true',
      });
      expect(screen.queryByText('alm.text.author(s)')).toBeNull();
    });

    it('training.authorDetails with an external author → renders via getAuthorDetails(author, true) with default avatar, click navigates with the external args', () => {
      renderComponent({
        showAuthorInfo: 'true',
        training: makeTraining({
          authorNames: ['Placeholder'], // only needed to satisfy the showAuthors gate
          authorDetails: [
            { authorId: 'ext1', authorName: 'External Author', authorType: 'External' },
          ],
        }),
      });

      fireEvent.click(screen.getByText('External Author'));

      expect(mockNavigateToAuthorPage).toHaveBeenCalledWith('ext1', true, 'External Author');
    });

    it('training.authors (new-style, avatar image) → renders via getAuthorDetails(author, false), click navigates with just the author id', () => {
      renderComponent({
        showAuthorInfo: 'true',
        training: makeTraining({
          authorNames: ['Placeholder'],
          authors: [{ id: 'auth1', name: 'Jane Smith', avatarUrl: 'https://example.com/jane.png' }],
        }),
      });

      fireEvent.click(screen.getByText('Jane Smith'));

      expect(mockNavigateToAuthorPage).toHaveBeenCalledWith('auth1');
    });

    it('shouldShowOnlyExternalAuthor=true → shows only the external-author placeholder card', () => {
      require('@utils/lo-utils').shouldShowOnlyExternalAuthor.mockReturnValue(true);
      renderComponent({
        showAuthorInfo: 'true',
        training: makeTraining({ authorNames: ['Some Real Author'] }),
      });

      expect(screen.getByText('alm.text.externalAuthor')).toBeInTheDocument();
      expect(screen.queryByText('Some Real Author')).toBeNull();
    });

    // AuthorNameLink surfaces the native tooltip (full name) ONLY when the name is
    // actually clamped to two lines. jsdom reports scrollHeight/clientHeight as 0,
    // so we stub the getters to drive the two branches deterministically.
    it('author name clamped (content overflows the 2-line clamp) → button carries the full-name title', () => {
      const scrollSpy = jest
        .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
        .mockReturnValue(100);
      const clientSpy = jest
        .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
        .mockReturnValue(40);
      try {
        renderComponent({
          showAuthorInfo: 'true',
          training: makeTraining({
            authorNames: ['Placeholder'], // satisfies the showAuthors gate
            authors: [
              { id: 'auth1', name: 'A Very Long Author Name', avatarUrl: 'https://x/a.png' },
            ],
          }),
        });
        const authorButton = screen.getByText('A Very Long Author Name').closest('button');
        expect(authorButton).toHaveAttribute('title', 'A Very Long Author Name');
      } finally {
        scrollSpy.mockRestore();
        clientSpy.mockRestore();
      }
    });

    it('author name fits (no overflow) → button has no title attribute', () => {
      const scrollSpy = jest
        .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
        .mockReturnValue(20);
      const clientSpy = jest
        .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
        .mockReturnValue(40);
      try {
        renderComponent({
          showAuthorInfo: 'true',
          training: makeTraining({
            authorNames: ['Placeholder'],
            authors: [{ id: 'auth1', name: 'Jane Smith', avatarUrl: 'https://x/a.png' }],
          }),
        });
        const authorButton = screen.getByText('Jane Smith').closest('button');
        expect(authorButton).not.toHaveAttribute('title');
      } finally {
        scrollSpy.mockRestore();
        clientSpy.mockRestore();
      }
    });

    it('author name → observes resizes and disconnects the ResizeObserver on unmount', () => {
      const observe = jest.fn();
      const disconnect = jest.fn();
      const originalResizeObserver = (global as any).ResizeObserver;
      (global as any).ResizeObserver = jest.fn(() => ({ observe, disconnect }));
      try {
        const { unmount } = renderComponent({
          showAuthorInfo: 'true',
          training: makeTraining({
            authorNames: ['Placeholder'],
            authors: [{ id: 'auth1', name: 'Jane Smith', avatarUrl: 'https://x/a.png' }],
          }),
        });
        expect(observe).toHaveBeenCalledWith(screen.getByText('Jane Smith'));
        // React 17 defers passive-effect cleanup on unmount; act() flushes it.
        act(() => {
          unmount();
        });
        expect(disconnect).toHaveBeenCalled();
      } finally {
        (global as any).ResizeObserver = originalResizeObserver;
      }
    });
  });

  describe('Action Button', () => {
    it('notEnrolled_enrollable_enrollButtonShown', () => {
      renderComponent();
      // action=ENROLL_ACTION → button with actionText = formatMessage id
      expect(screen.getByText('alm.overview.button.enroll')).toBeInTheDocument();
    });

    it('courseNotEnrollable_notEnrolled_noEnrollButton', () => {
      // isCourse && !isCourseEnrollable && !isCourseEnrolled → action='' → no button
      renderComponent({ isCourseEnrollable: false, isCourseEnrolled: false });
      expect(screen.queryByText('alm.overview.button.enroll')).toBeNull();
    });
  });

  describe('Enrollment Window (reserved-group open date)', () => {
    // modifyTime is mocked to a constant; formatMessage falls back to the message
    // id (IntlProvider has no messages), so we assert on the id strings emitted by
    // the enrollmentOpensOn / .reservedGroup branches.
    const OPENS_ON = 'alm.training.overview.enrollmentOpensOn';
    const OPENS_ON_GROUP = 'alm.training.overview.enrollmentOpensOn.reservedGroup';
    const DEADLINE_PASSED = 'alm.training.overview.enrollmentDeadline.passed';

    const FUTURE_DATE = new Date(Date.now() + 30 * 86400000).toISOString();
    const PAST_DATE = new Date(Date.now() - 30 * 86400000).toISOString();

    const enrollButton = (container: HTMLElement) =>
      container.querySelector('[data-automationid="alm.overview.button.enroll"]');

    it('openForAllInFuture_notInReservedGroup_showsGenericOpensOnMessage', () => {
      renderComponent({
        trainingInstance: makeInstance({ enrollmentOpenDateForAll: FUTURE_DATE }),
      });
      expect(screen.getByText(OPENS_ON)).toBeInTheDocument();
      expect(screen.queryByText(OPENS_ON_GROUP)).toBeNull();
    });

    it('openForAllInFuture_enrollButtonDisabled', () => {
      const { container } = renderComponent({
        trainingInstance: makeInstance({ enrollmentOpenDateForAll: FUTURE_DATE }),
      });
      expect(enrollButton(container)).toBeDisabled();
      expect(enrollButton(container)?.getAttribute('aria-describedby')).toBe(
        screen.getByText(OPENS_ON).id
      );
      expect(screen.getByText(OPENS_ON).id).not.toBe('');
    });

    it('keeps enrollment disabled while group membership is unresolved', () => {
      const { container } = renderComponent({
        trainingInstance: makeInstance({
          enrollmentOpenDateForAll: PAST_DATE,
          enrollmentOpenDateForGroups: FUTURE_DATE,
        }),
        instanceSummary: {},
      });
      expect(enrollButton(container)).toBeDisabled();
      expect(enrollButton(container)).toHaveAttribute('aria-busy', 'true');
    });

    it('openForAllInPast_noMessage_enrollButtonEnabled', () => {
      const { container } = renderComponent({
        trainingInstance: makeInstance({ enrollmentOpenDateForAll: PAST_DATE }),
      });
      expect(screen.queryByText(OPENS_ON)).toBeNull();
      expect(enrollButton(container)).not.toBeDisabled();
    });

    it('noOpenDates_noMessage_enrollButtonEnabled', () => {
      const { container } = renderComponent();
      expect(screen.queryByText(OPENS_ON)).toBeNull();
      expect(screen.queryByText(OPENS_ON_GROUP)).toBeNull();
      expect(enrollButton(container)).not.toBeDisabled();
    });

    it('inReservedGroup_groupDateInFuture_showsReservedGroupMessage', () => {
      renderComponent({
        trainingInstance: makeInstance({
          enrollmentOpenDateForGroups: FUTURE_DATE,
          enrollmentOpenDateForAll: FUTURE_DATE,
        }),
        instanceSummary: { enrollmentCount: 0, seatLimit: 0, inReservedGroup: true },
      });
      expect(screen.getByText(OPENS_ON_GROUP)).toBeInTheDocument();
      expect(screen.queryByText(OPENS_ON)).toBeNull();
    });

    it('inReservedGroup_noGroupDate_fallsBackToOpenForAll_windowNotOpen', () => {
      // server-core EnrollmentWindowPolicy: without an open-for-groups date, reserved-group
      // members are gated on open-for-all like everyone else.
      const { container } = renderComponent({
        trainingInstance: makeInstance({
          enrollmentOpenDateForGroups: undefined,
          enrollmentOpenDateForAll: FUTURE_DATE,
        }),
        instanceSummary: { enrollmentCount: 0, seatLimit: 0, inReservedGroup: true },
      });
      expect(screen.getByText(OPENS_ON)).toBeInTheDocument();
      expect(screen.queryByText(OPENS_ON_GROUP)).toBeNull();
      expect(enrollButton(container)).toBeDisabled();
    });

    it('inReservedGroup_groupOpensEarlier_windowOpen_noMessage_enrollEnabled', () => {
      // Reserved-group date already passed while open-for-all is still in the
      // future: the group learner can enroll now.
      const { container } = renderComponent({
        trainingInstance: makeInstance({
          enrollmentOpenDateForGroups: PAST_DATE,
          enrollmentOpenDateForAll: FUTURE_DATE,
        }),
        instanceSummary: { enrollmentCount: 0, seatLimit: 0, inReservedGroup: true },
      });
      expect(screen.queryByText(OPENS_ON_GROUP)).toBeNull();
      expect(screen.queryByText(OPENS_ON)).toBeNull();
      expect(enrollButton(container)).not.toBeDisabled();
    });

    it('notInReservedGroup_groupDateIgnored_usesOpenForAll_windowNotOpen', () => {
      // Non-group learner: the (past) group date is ignored; only the (future)
      // open-for-all date applies, so the window is still closed.
      const { container } = renderComponent({
        trainingInstance: makeInstance({
          enrollmentOpenDateForGroups: PAST_DATE,
          enrollmentOpenDateForAll: FUTURE_DATE,
        }),
        instanceSummary: { enrollmentCount: 0, seatLimit: 0, inReservedGroup: false },
      });
      expect(screen.getByText(OPENS_ON)).toBeInTheDocument();
      expect(enrollButton(container)).toBeDisabled();
    });

    it('windowNotOpen_seatCountHidden_UIL04', () => {
      // UI-L04: personal seat count must not appear alongside the "opens on" message.
      const { container } = renderComponent({
        trainingInstance: makeInstance({ seatLimit: 10, enrollmentOpenDateForAll: FUTURE_DATE }),
        instanceSummary: { enrollmentCount: 2, seatLimit: 10 },
      });
      expect(screen.getByText(OPENS_ON)).toBeInTheDocument();
      expect(container.querySelector('[data-automationid="seats-available"]')).toBeNull();
    });

    it('windowOpen_seatCountShown', () => {
      const { container } = renderComponent({
        trainingInstance: makeInstance({ seatLimit: 10, enrollmentOpenDateForAll: PAST_DATE }),
        instanceSummary: { enrollmentCount: 2, seatLimit: 10 },
      });
      expect(container.querySelector('[data-automationid="seats-available"]')).toBeInTheDocument();
    });

    it('groupEnrollment_zeroPersonalSeats_showsNoSeatsInsteadOfZero', () => {
      // Pool-reconciled seatLimit of 0 (all seats reserved for other groups) must render the
      // "no seats" message, not a bare "0".
      const { container } = renderComponent({
        trainingInstance: makeInstance({ seatLimit: 10 }),
        instanceSummary: { enrollmentCount: 0, seatLimit: 0, inReservedGroup: false },
      });
      expect(
        container.querySelector('[data-automationid="seats-unavailable"]')
      ).toBeInTheDocument();
      expect(screen.queryByText('0')).toBeNull();
    });

    it('groupEnrollment_seatsAvailable_usesPersonalSeatLabel', () => {
      const { container } = renderComponent({
        trainingInstance: makeInstance({ seatLimit: 10 }),
        instanceSummary: { enrollmentCount: 1, seatLimit: 4, inReservedGroup: true },
      });
      expect(container.querySelector('[data-automationid="seats-available"]')?.textContent).toBe(
        'alm.overview.seatsAvailable.personal'
      );
    });

    it('instanceRetired_windowMessageHidden', () => {
      renderComponent({
        trainingInstance: makeInstance({
          state: 'Retired',
          enrollmentOpenDateForAll: FUTURE_DATE,
        }),
      });
      expect(screen.queryByText(OPENS_ON)).toBeNull();
    });

    it('enrollmentDeadlinePassed_takesPrecedenceOverWindowMessage', () => {
      // When both the enrollment deadline has passed and the window has not opened,
      // only the deadline-passed message is shown.
      renderComponent({
        trainingInstance: makeInstance({
          enrollmentDeadline: PAST_DATE,
          enrollmentOpenDateForAll: FUTURE_DATE,
        }),
      });
      expect(screen.getByText(DEADLINE_PASSED)).toBeInTheDocument();
      expect(screen.getByText('alm.overview.button.enroll')).toHaveAttribute(
        'aria-describedby',
        screen.getByText(DEADLINE_PASSED).id
      );
      expect(screen.queryByText(OPENS_ON)).toBeNull();
    });
  });

  describe('Action memo — other enrollment/interest states', () => {
    // The `action` useMemo dispatches to a different button per enrollment.state /
    // progress combination. Only ENROLL_ACTION and '' were previously exercised; each
    // branch below is a distinct, previously-untested outcome of that same memo.
    //
    // getEnrollment(training, trainingInstance) is a pure derivation over those two
    // props: for a course (the default loType here) it's just `trainingInstance.enrollment`.
    // So instead of mocking a canned return value (a lower seam than necessary), restore
    // the real implementation and drive every state below through the `trainingInstance`
    // prop — the same seam the real app uses to reach this state.
    beforeEach(() => {
      require('@utils/hooks').getEnrollment.mockImplementation(
        jest.requireActual('@utils/hooks').getEnrollment
      );
    });

    it('enrollment.state=PENDING_APPROVAL → shows the disabled pending-approval button', () => {
      renderComponent({
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'PENDING_APPROVAL', progressPercent: 0 },
        }),
      });
      expect(screen.getByText('alm.overview.button.pendingApproval')).toBeInTheDocument();
      // pendingApprovalMssgId()'s default/fallback branch (single active instance, deadline not
      // passed, not retired) — the message div next to the disabled button was previously never
      // asserted on.
      expect(screen.getByText('alm.overview.manager.approval.pending')).toBeInTheDocument();
    });

    it('enrollment.state=PENDING_ACCEPTANCE → shows the disabled pending-acceptance button', () => {
      renderComponent({
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'PENDING_ACCEPTANCE', progressPercent: 0 },
        }),
      });
      expect(screen.getByText('alm.overview.button.pendingAcceptance')).toBeInTheDocument();
    });

    it('enrollment.state=WAITING → shows the disabled waiting button', () => {
      const { container } = renderComponent({
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'WAITING', progressPercent: 0 },
        }),
      });
      expect(screen.getByText('alm.overview.button.waiting')).toBeInTheDocument();
      expect(
        container.querySelector('[data-automationid="alm.overview.button.waiting"]')
      ).toBeDisabled();
    });

    it('enrollment.state=STARTED, progress<100 → shows the continue button', () => {
      renderComponent({
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'STARTED', progressPercent: 40 },
        }),
      });
      expect(screen.getByText('alm.overview.button.continue')).toBeInTheDocument();
    });

    it('enrollment.state=ENROLLED (not started), progress=0 → shows the start button', () => {
      // Must NOT be STARTED (that takes the CONTINUE branch first) to reach the
      // progressPercent===0 branch.
      renderComponent({
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'ENROLLED', progressPercent: 0 },
        }),
      });
      expect(screen.getByText('alm.overview.button.start')).toBeInTheDocument();
    });

    it('enrollment.state=COMPLETED (even with progress<100) → shows the revisit button', () => {
      // progressPercent deliberately != 100 so this isolates the `state === COMPLETED`
      // disjunct from the `trainingProgressPercent === 100` one — both independently
      // lead to REVISIT, and a test using progress=100 here wouldn't notice if the
      // state check broke.
      renderComponent({
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'COMPLETED', progressPercent: 50 },
        }),
      });
      expect(screen.getByText('alm.overview.button.revisit')).toBeInTheDocument();
    });

    it('flex-LP instance update pending → shows the update-enrollment button', () => {
      renderComponent({
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'ENROLLED', progressPercent: 50 },
        }),
        isFlexLPOrContainsFlexLP: true,
        courseInstanceMapping: { c1: { isInstanceUpdated: true } },
      });
      expect(screen.getByText('alm.overview.button.updateEnrollment')).toBeInTheDocument();
    });

    it('retired instance, register-interest disabled → shows the register-interest button', () => {
      // makeInstance() has no `enrollment` field, so getEnrollment's real derivation
      // returns undefined here — the same "no enrollment" state the app itself starts in.
      renderComponent({
        trainingInstance: makeInstance({ state: 'Retired' }),
        isRegisterInterestEnabled: false,
      });
      expect(document.querySelector('[data-automationid="registerInterest"]')).toBeInTheDocument();
    });

    it('retired instance, register-interest already enabled → shows the unregister-interest button', () => {
      renderComponent({
        trainingInstance: makeInstance({ state: 'Retired' }),
        isRegisterInterestEnabled: true,
      });
      expect(
        document.querySelector('[data-automationid="unregisterInterest"]')
      ).toBeInTheDocument();
    });

    it('clicking register-interest → calls registerInterestHandler(POST) and shows the success alert', async () => {
      const registerInterestHandler = jest.fn(() => Promise.resolve());
      renderComponent({
        trainingInstance: makeInstance({ state: 'Retired' }),
        isRegisterInterestEnabled: false,
        registerInterestHandler,
      });

      fireEvent.click(document.querySelector('[data-automationid="registerInterest"]')!);
      await act(async () => {});

      expect(registerInterestHandler).toHaveBeenCalledWith('POST');
      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'learner.registerInterestSuccessMessage',
        AlertType.success
      );
    });

    it('clicking register-interest, handler rejects → shows the error alert', async () => {
      const registerInterestHandler = jest.fn(() => Promise.reject(new Error('fail')));
      renderComponent({
        trainingInstance: makeInstance({ state: 'Retired' }),
        isRegisterInterestEnabled: false,
        registerInterestHandler,
      });

      fireEvent.click(document.querySelector('[data-automationid="registerInterest"]')!);
      await act(async () => {});

      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'learner.registerInterestErrorMessage',
        AlertType.error
      );
    });

    it('clicking unregister-interest → calls registerInterestHandler(DELETE) and shows the success alert', async () => {
      const registerInterestHandler = jest.fn(() => Promise.resolve());
      renderComponent({
        trainingInstance: makeInstance({ state: 'Retired' }),
        isRegisterInterestEnabled: true,
        registerInterestHandler,
      });

      fireEvent.click(document.querySelector('[data-automationid="unregisterInterest"]')!);
      await act(async () => {});

      expect(registerInterestHandler).toHaveBeenCalledWith('DELETE');
      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'learner.unregisterInterestSuccessMessage',
        AlertType.success
      );
    });
  });

  describe('pendingApprovalMssgId — message variants', () => {
    // getEnrollment is a pure derivation over training/trainingInstance (see the "Action memo"
    // describe above) — restore it to real so trainingInstance.enrollment actually drives
    // `action` to PENDING_APPROVAL_ACTION.
    // hasSingleActiveInstance/checkIfEnrollmentDeadlineNotPassed/isInstanceRetired are likewise
    // pure derivations reachable via fixtures — drive them directly rather than mocking the
    // component's own logic. checkIfEnrollmentDeadlineNotPassed isn't a jest.fn() in the
    // module factory, so it's overridden here via jest.spyOn.
    beforeEach(() => {
      require('@utils/hooks').getEnrollment.mockImplementation(
        jest.requireActual('@utils/hooks').getEnrollment
      );
    });
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('single active instance, enrollment deadline passed → deadline-passed message', () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(true);
      jest
        .spyOn(require('@utils/instance'), 'checkIfEnrollmentDeadlineNotPassed')
        .mockReturnValue(false);

      renderComponent({
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'PENDING_APPROVAL', progressPercent: 0 },
        }),
      });

      expect(
        screen.getByText('alm.overview.manager.approval.pending.enrollment.deadline.passed')
      ).toBeInTheDocument();
    });

    it('single active instance, deadline not passed, instance retired → single-instance-retired message', () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(true);

      renderComponent({
        trainingInstance: makeInstance({
          state: 'Retired',
          enrollment: { id: 'e1', state: 'PENDING_APPROVAL', progressPercent: 0 },
        }),
      });

      expect(
        screen.getByText('alm.overview.manager.approval.pending.singleInstance')
      ).toBeInTheDocument();
    });

    it('multiple active instances, enrollment deadline passed → change-instance deadline-passed message', () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);
      jest
        .spyOn(require('@utils/instance'), 'checkIfEnrollmentDeadlineNotPassed')
        .mockReturnValue(false);

      renderComponent({
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'PENDING_APPROVAL', progressPercent: 0 },
        }),
      });

      expect(
        screen.getByText(
          'alm.overview.manager.approval.pending.enrollment.deadline.passed.change.instance'
        )
      ).toBeInTheDocument();
    });

    it('multiple active instances, deadline not passed, instance retired → instance-retired message', () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);

      renderComponent({
        trainingInstance: makeInstance({
          state: 'Retired',
          enrollment: { id: 'e1', state: 'PENDING_APPROVAL', progressPercent: 0 },
        }),
      });

      expect(
        screen.getByText('alm.overview.manager.approval.pending.instance.retired')
      ).toBeInTheDocument();
    });
  });

  describe('Enrollment info text (showEnrollmentInfoText)', () => {
    // Rendered whenever !isCertification && !isMobile (default fixture state) — this
    // describe drives each of the function's own branches directly via training.enrollment
    // (primaryEnrollment) / trainingInstance.enrollment (enrollment), pure props.
    // getEnrollment must be restored to real: branches E/F check `enrollment === undefined`
    // by strict equality, but the outer beforeEach's default mock returns `null`, which
    // would never satisfy that check regardless of what trainingInstance.enrollment is set to.
    beforeEach(() => {
      require('@utils/hooks').getEnrollment.mockImplementation(
        jest.requireActual('@utils/hooks').getEnrollment
      );
    });

    it('courseInstanceNotSelected → shows the instance-not-selected warning text', () => {
      renderComponent({
        training: makeTraining({ enrollment: { id: 'e1', state: 'ENROLLED' } }), // no loInstance
      });
      expect(
        screen.getByText('alm.overview.flexlp.course.instance.not.selected')
      ).toBeInTheDocument();
    });

    it('primaryEnrollment pending manager approval, viewing a different (non-pending) instance → shows pending-approval text + navigate-to-enrolled-instance link', () => {
      renderComponent({
        training: makeTraining({
          enrollment: { id: 'e1', state: 'PENDING_APPROVAL', loInstance: { id: 'instance-x' } },
        }),
      });
      expect(screen.getByText('alm.overview.pending.approval')).toBeInTheDocument();
      expect(screen.getByText('alm.visit.enrolled.instance')).toBeInTheDocument();
    });

    it('primaryEnrollment on waiting list, viewing the same waiting instance → shows the waitlist-position text + change-instance link', () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false); // hasMultipleInstances -> changeInstanceText renders too
      hooks.getEnrollment.mockReturnValue({ id: 'e2', state: 'WAITING' });
      renderComponent({
        training: makeTraining({
          enrollment: { id: 'e1', state: 'WAITING', loInstance: { id: 'instance-x' } },
        }),
        waitlistPosition: '5',
      });
      expect(screen.getByText(/alm\.overview\.waitlist\.position/)).toBeInTheDocument();
      expect(screen.getByText('alm.overview.waitlist.change.instance')).toBeInTheDocument();
    });

    it('primaryEnrollment on waiting list, viewing a different (non-waiting) instance → shows the instance-enrolled-elsewhere text', () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);
      renderComponent({
        training: makeTraining({
          enrollment: { id: 'e1', state: 'WAITING', loInstance: { id: 'instance-x' } },
        }),
      });
      expect(screen.getByText('alm.instance.enrolled')).toBeInTheDocument();
    });

    it('no primary enrollment, manager-approval enrollment type → shows the manager-approval request text', () => {
      renderComponent({
        training: makeTraining({ enrollmentType: 'Manager Approval' }),
      });
      expect(screen.getByText('alm.overview.request.manager.approval')).toBeInTheDocument();
    });

    it('no primary enrollment, enrollment deadline already passed → shows the enrollment-deadline-passed text', () => {
      renderComponent({
        trainingInstance: makeInstance({ enrollmentDeadline: '2000-01-01T00:00:00Z' }),
      });
      expect(
        screen.getByText('alm.training.overview.enrollmentDeadline.passed')
      ).toBeInTheDocument();
    });

    it('primaryEnrollment already completed on another instance, instance-switch enabled → shows the instance-already-completed text', () => {
      renderComponent({
        training: makeTraining({
          instanceSwitchEnabled: true,
          enrollment: {
            id: 'e1',
            state: 'COMPLETED',
            progressPercent: 100,
            loInstance: { id: 'primary-instance' },
          },
        }),
      });
      expect(screen.getByText('alm.instance.completed')).toBeInTheDocument();
      expect(screen.getByText('alm.visit.enrolled.instance')).toBeInTheDocument();
    });

    it('primaryEnrollment on another instance, instance-switch and multi-enrollment both disabled → shows the enrolled-elsewhere text', () => {
      renderComponent({
        training: makeTraining({
          instanceSwitchEnabled: false,
          multienrollmentEnabled: false,
          enrollment: {
            id: 'e1',
            state: 'STARTED',
            progressPercent: 30,
            loInstance: { id: 'primary-instance' },
          },
        }),
      });
      expect(screen.getByText('alm.instance.enrolled')).toBeInTheDocument();
      expect(screen.getByText('alm.visit.enrolled.instance')).toBeInTheDocument();
      expect(screen.getByText('alm.overview.button.enroll')).toBeDisabled();
    });
  });

  describe('Start button disable logic (disableStartForCourse)', () => {
    // isButtonDisabled(), for action===START, reduces to disableStartForLo(training) once
    // prerequisites are satisfied (arePrerequisitesEnforcedAndCompleted defaults true,
    // hasPrerequisites defaults false — see top-of-file mocks). That in turn depends on
    // the CR/VC-first-module + order-enforced logic inside disableStartForCourse.
    //
    // filterLoReourcesBasedOnResourceType/disableStart/courseIsNotCrVcOrTimingEnabled are
    // all pure derivations over trainingInstance.loResources (disableStart also reads the
    // real clock, so fixtures use far-past/future dates rather than mocking time). Mocking
    // their return values directly can assert combinations the real functions could never
    // produce together (e.g. disableStart(firstModule)=false while
    // courseIsNotCrVcOrTimingEnabled — which itself calls the real disableStart per module
    // — is independently forced to a contradictory result). Restore the real
    // implementations and drive every case through trainingInstance.loResources instead.
    beforeEach(() => {
      const hooksReal = jest.requireActual('@utils/hooks');
      const loUtilsReal = jest.requireActual('@utils/lo-utils');
      require('@utils/hooks').getEnrollment.mockImplementation(hooksReal.getEnrollment);
      require('@utils/hooks').filterLoReourcesBasedOnResourceType.mockImplementation(
        hooksReal.filterLoReourcesBasedOnResourceType
      );
      require('@utils/lo-utils').disableStart.mockImplementation(loUtilsReal.disableStart);
      require('@utils/lo-utils').courseIsNotCrVcOrTimingEnabled.mockImplementation(
        loUtilsReal.courseIsNotCrVcOrTimingEnabled
      );
    });

    const renderStartAction = (loResources: any[], trainingOverrides: any = {}) =>
      renderComponent({
        training: makeTraining(trainingOverrides),
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'ENROLLED', progressPercent: 0 },
          loResources,
        }),
      });

    it('order-enforced course, CR/VC first module not startable within 15 minutes → Start button disabled', () => {
      const { container } = renderStartAction(
        [
          {
            loResourceType: CONTENT,
            resourceType: 'Virtual Classroom',
            // >15 min in the future -> disableStart(firstModule) = true
            resources: [{ dateStart: '2099-01-01T00:00:00Z' }],
          },
          { loResourceType: CONTENT, resourceType: 'Elearning' },
        ],
        { isSubLoOrderEnforced: true }
      );

      expect(
        container.querySelector('[data-automationid="alm.overview.button.start"]')
      ).toBeDisabled();
    });

    it('order not enforced, every core-content module is a not-yet-open CR/VC session → Start button still disabled', () => {
      // Distinct from the previous test: isSubLoOrderEnforced=false skips the
      // first-module special case entirely and falls straight to the shared
      // `!courseIsNotCrVcOrTimingEnabled(...)` fallback, which is disabled only when
      // *every* core-content module is a CR/VC session that isn't launchable yet.
      const { container } = renderStartAction(
        [
          {
            loResourceType: CONTENT,
            resourceType: 'Virtual Classroom',
            resources: [{ dateStart: '2099-01-01T00:00:00Z' }],
          },
          {
            loResourceType: CONTENT,
            resourceType: 'Classroom',
            resources: [{ dateStart: '2099-01-01T00:00:00Z' }],
          },
        ],
        { isSubLoOrderEnforced: false }
      );

      expect(
        container.querySelector('[data-automationid="alm.overview.button.start"]')
      ).toBeDisabled();
    });

    it('a launchable course (single Elearning core-content module) → Start button enabled', () => {
      const { container } = renderStartAction(
        [{ loResourceType: CONTENT, resourceType: 'Elearning' }],
        { isSubLoOrderEnforced: false }
      );

      expect(
        container.querySelector('[data-automationid="alm.overview.button.start"]')
      ).not.toBeDisabled();
    });

    // The 4 tests below drive isButtonDisabled()'s own top-level OR-terms directly, each
    // against an otherwise-launchable fixture — the 3 tests above only ever reach it via
    // the disableStartForLo(training) term, with every other term held at its no-op default.

    it('prerequisites not enforced/completed (arePrerequisitesEnforcedAndCompleted=false) → Start button disabled even though otherwise launchable', () => {
      require('@utils/overview').arePrerequisitesEnforcedAndCompleted.mockReturnValue(false);

      const { container } = renderStartAction(
        [{ loResourceType: CONTENT, resourceType: 'Elearning' }],
        { isSubLoOrderEnforced: false }
      );

      expect(
        container.querySelector('[data-automationid="alm.overview.button.start"]')
      ).toBeDisabled();
    });

    it('hasPrerequisites (doesFirstTrainingHavePrerequisites) → Start button disabled even though otherwise launchable', () => {
      require('@utils/lo-utils').doesFirstTrainingHavePrerequisites.mockReturnValue({
        hasPrerequisites: true,
        trainingType: 'course',
      });

      const { container } = renderStartAction(
        [{ loResourceType: CONTENT, resourceType: 'Elearning' }],
        { isSubLoOrderEnforced: false }
      );

      expect(
        container.querySelector('[data-automationid="alm.overview.button.start"]')
      ).toBeDisabled();
    });

    it('courseInstanceNotSelected (primary enrollment with no loInstance) → Start button disabled even though otherwise launchable', () => {
      const { container } = renderComponent({
        training: makeTraining({ enrollment: { id: 'e1', state: 'ENROLLED', progressPercent: 0 } }), // no loInstance
        trainingInstance: makeInstance({
          loResources: [{ loResourceType: CONTENT, resourceType: 'Elearning' }],
        }),
      });

      expect(
        container.querySelector('[data-automationid="alm.overview.button.start"]')
      ).toBeDisabled();
    });

    it('flex-LP with an unselected course instance (courseInstanceInsideFlexLPSelected=false) → Start button disabled even though otherwise launchable', () => {
      const { container } = renderComponent({
        isFlexLPOrContainsFlexLP: true,
        training: makeTraining({
          enrollment: { id: 'e1', state: 'ENROLLED', loInstance: { id: 'instance1' } },
        }),
        trainingInstance: makeInstance({
          enrollment: { id: 'e2', state: 'ENROLLED', progressPercent: 0 },
          loResources: [{ loResourceType: CONTENT, resourceType: 'Elearning' }],
        }),
      });

      expect(
        container.querySelector('[data-automationid="alm.overview.button.start"]')
      ).toBeDisabled();
    });

    it('timeBetweenAttemptEnabled → Start button disabled even though otherwise launchable', () => {
      const { container } = renderComponent({
        timeBetweenAttemptEnabled: true,
        trainingInstance: makeInstance({
          enrollment: { id: 'e1', state: 'ENROLLED', progressPercent: 0 },
          loResources: [{ loResourceType: CONTENT, resourceType: 'Elearning' }],
        }),
      });

      expect(
        container.querySelector('[data-automationid="alm.overview.button.start"]')
      ).toBeDisabled();
    });
  });

  describe('Start button disable logic — LP/cert dispatch (disableStartForLPOrCert)', () => {
    // disableStartForLo dispatches to disableStartForLPOrCert for a non-course loType.
    // disableStartForCourse's own internals (filterLoReourcesBasedOnResourceType,
    // courseIsNotCrVcOrTimingEnabled) are already exercised via real fixtures in the
    // describe above; here the goal is only the LP-level recursive dispatch itself, so
    // courseIsNotCrVcOrTimingEnabled is driven directly (seam 3 — mocking is justified
    // since building a full nested subLO.enrollment.loInstance.loResources fixture chain
    // would test disableStartForCourse a second time, not this dispatch).
    const renderLpStartAction = () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ id: 'e1', state: 'ENROLLED', progressPercent: 0 });
      return renderComponent({
        training: makeTraining({
          loType: 'learningProgram',
          subLOs: [{ id: 'course-a', loType: 'course' }],
        }),
      });
    };

    it('single sub-course, launchable → Start button enabled', () => {
      require('@utils/lo-utils').courseIsNotCrVcOrTimingEnabled.mockReturnValue(true);
      const { container } = renderLpStartAction();

      expect(
        container.querySelector('[data-automationid="alm.overview.button.start"]')
      ).not.toBeDisabled();
    });

    it('single sub-course, not launchable → Start button disabled', () => {
      require('@utils/lo-utils').courseIsNotCrVcOrTimingEnabled.mockReturnValue(false);
      const { container } = renderLpStartAction();

      expect(
        container.querySelector('[data-automationid="alm.overview.button.start"]')
      ).toBeDisabled();
    });
  });

  describe('Revisit button disable logic (shouldDisableRevisit)', () => {
    // Reachable only via action===REVISIT (enrollment.state===COMPLETED or progress===100)
    // and a lastPlayedloResource resolved from trainingInstance.loResources.
    const renderRevisitAction = (reattemptAllowed: boolean, revisitAllowed: boolean) => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({
        id: 'e1',
        state: 'COMPLETED',
        progressPercent: 100,
        loResourceGrades: [{ id: 'resource-1_grade', dateStarted: '2024-01-01' }],
      });
      const loUtils = require('@utils/lo-utils');
      loUtils.isReattemptAllowed.mockReturnValue(reattemptAllowed);
      loUtils.isRevisitAllowed.mockReturnValue(revisitAllowed);

      return renderComponent({
        trainingInstance: makeInstance({
          loResources: [
            {
              id: 'resource-1',
              multipleAttemptEnabled: true,
              multipleAttempt: { maxAttemptCount: 3 },
            },
          ],
        }),
        lastPlayingLoResourceId: 'resource-1',
      });
    };

    it('last-played module has multiple attempts, reattempt and revisit both disallowed → Revisit button disabled', () => {
      const { container } = renderRevisitAction(false, false);

      expect(
        container.querySelector('[data-automationid="alm.overview.button.revisit"]')
      ).toBeDisabled();
    });

    it('last-played module has multiple attempts, revisit still allowed → Revisit button enabled', () => {
      const { container } = renderRevisitAction(false, true);

      expect(
        container.querySelector('[data-automationid="alm.overview.button.revisit"]')
      ).not.toBeDisabled();
    });

    it('no last-played module resolved (empty loResources) → Revisit button enabled regardless of reattempt/revisit flags', () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ id: 'e1', state: 'COMPLETED', progressPercent: 100 });
      const loUtils = require('@utils/lo-utils');
      loUtils.isReattemptAllowed.mockReturnValue(false);
      loUtils.isRevisitAllowed.mockReturnValue(false);

      const { container } = renderComponent({
        trainingInstance: makeInstance({ loResources: [] }),
        lastPlayingLoResourceId: 'resource-1',
      });

      expect(
        container.querySelector('[data-automationid="alm.overview.button.revisit"]')
      ).not.toBeDisabled();
    });

    it('last-played module does not have multipleAttemptEnabled → Revisit button enabled regardless of reattempt/revisit flags', () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({
        id: 'e1',
        state: 'COMPLETED',
        progressPercent: 100,
        loResourceGrades: [{ id: 'resource-1_grade', dateStarted: '2024-01-01' }],
      });
      const loUtils = require('@utils/lo-utils');
      loUtils.isReattemptAllowed.mockReturnValue(false);
      loUtils.isRevisitAllowed.mockReturnValue(false);

      const { container } = renderComponent({
        trainingInstance: makeInstance({
          // multipleAttempt must be truthy too, so multipleAttemptEnabled:false is the only
          // reason the guard is false (isolates the term from the other two AND operands).
          loResources: [
            {
              id: 'resource-1',
              multipleAttemptEnabled: false,
              multipleAttempt: { maxAttemptCount: 3 },
            },
          ],
        }),
        lastPlayingLoResourceId: 'resource-1',
      });

      expect(
        container.querySelector('[data-automationid="alm.overview.button.revisit"]')
      ).not.toBeDisabled();
    });
  });

  describe('Cart actions (addToCart / addToCartNative / buyNowNative)', () => {
    // isPricingEnabled = training.price && (getALMConfig().usageType === ADOBE_COMMERCE ||
    // learnerDesktopApp || learnerMobileApp). getALMConfig() itself is never mocked in this
    // file — it reads window.ALM.getALMConfig(), which returns this shared mockALMConfig
    // object — so it's mutated directly per test and restored after, the same seam the
    // real app uses to read config, not a mocked hook return value. account comes from the
    // real getALMAccount() effect (mockGetALMAccount), same pattern the "Download alert
    // gating" describe below already uses.
    const originalALMConfig = { ...mockALMConfig };
    afterEach(() => {
      Object.assign(mockALMConfig, originalALMConfig);
    });

    const renderCartAction = async (
      almConfigOverrides: any,
      propsOverrides: any = {},
      accountOverrides: any = {}
    ) => {
      Object.assign(mockALMConfig, almConfigOverrides);
      mockGetALMAccount.mockResolvedValue({
        id: 'account123',
        multiItemCartEnabled: false,
        enableECommerce: false,
        enableOffline: false,
        contentLocales: [],
        extensions: [],
        // computeIsSynced's separate getALMAccount()-driven effect (PrimeTrainingPageMetaData.tsx:1808-1822)
        // disables the cart button unless training.dateCreated <= this date.
        lastSyncedDateCreatedForMagento: '2099-01-01',
        ...accountOverrides,
      });
      const result = renderComponent({ training: makeTraining({ price: 10 }), ...propsOverrides });
      await act(async () => {}); // flush the getALMAccount effects that populate `account`/`isTrainingSynced`
      return result;
    };

    describe('addToCart (web checkout, ADOBE_COMMERCE)', () => {
      it('success → updates the cart badge and shows the success alert', async () => {
        const addToCartHandler = jest.fn(() => Promise.resolve({ error: null, totalQuantity: 3 }));
        await renderCartAction({ usageType: ADOBE_COMMERCE }, { addToCartHandler });

        fireEvent.click(screen.getByText('alm.addToCart'));
        await act(async () => {});

        expect(mockUpdateCart).toHaveBeenCalledWith(3);
        expect(mockAlmAlert).toHaveBeenCalledWith(true, 'alm.addedToCart', AlertType.success);
      });

      it('error mentioning "exceeds the maximum qty allowed" → shows the qty-specific error alert', async () => {
        const addToCartHandler = jest.fn(() =>
          Promise.resolve({
            error: [{ message: 'exceeds the maximum qty allowed' }],
            totalQuantity: 0,
          })
        );
        await renderCartAction({ usageType: ADOBE_COMMERCE }, { addToCartHandler });

        fireEvent.click(screen.getByText('alm.addToCart'));
        await act(async () => {});

        expect(mockAlmAlert).toHaveBeenCalledWith(
          true,
          'alm.overview.added.to.cart.error',
          AlertType.error
        );
        expect(mockUpdateCart).not.toHaveBeenCalled();
      });

      it('error with an unrelated message → falls back to the generic error alert', async () => {
        const addToCartHandler = jest.fn(() =>
          Promise.resolve({ error: [{ message: 'some other failure' }], totalQuantity: 0 })
        );
        await renderCartAction({ usageType: ADOBE_COMMERCE }, { addToCartHandler });

        fireEvent.click(screen.getByText('alm.addToCart'));
        await act(async () => {});

        expect(mockAlmAlert).toHaveBeenCalledWith(
          true,
          'alm.addToCart.general.error',
          AlertType.error
        );
      });
    });

    describe('addToCartNative (learnerMobileApp, multi-item cart)', () => {
      it('success → fetches the cart and shows the success alert', async () => {
        const addToCartNativeHandler = jest.fn(() =>
          Promise.resolve({ redirectionUrl: '', error: null })
        );
        await renderCartAction(
          { learnerMobileApp: true },
          { addToCartNativeHandler },
          { multiItemCartEnabled: true }
        );

        fireEvent.click(screen.getByText('alm.addToCartNative'));
        await act(async () => {});

        expect(require('@utils/global').sendEvent).toHaveBeenCalledWith(ALM_FETCH_CART);
        expect(mockAlmAlert).toHaveBeenCalledWith(true, 'alm.addedToCart', AlertType.success);
      });

      it('error matching the already-added sentinel → shows the qty-specific error alert', async () => {
        const addToCartNativeHandler = jest.fn(() =>
          Promise.resolve({ redirectionUrl: '', error: [ERROR_ALREADY_ADDED] })
        );
        await renderCartAction(
          { learnerMobileApp: true },
          { addToCartNativeHandler },
          { multiItemCartEnabled: true }
        );

        fireEvent.click(screen.getByText('alm.addToCartNative'));
        await act(async () => {});

        expect(mockAlmAlert).toHaveBeenCalledWith(
          true,
          'alm.overview.added.to.cart.error',
          AlertType.error
        );
      });
    });

    describe('buyNowNative (learnerMobileApp, single-item cart)', () => {
      // window.parent === window by default in jsdom; swap in a plain mutable object per
      // test.rules.md's "mock browser APIs" guidance rather than letting the real
      // navigation assignment hit jsdom's unimplemented navigation handling.
      const withFakeWindowParent = (run: (fakeParent: { location: string }) => Promise<void>) => {
        const fakeParent = { location: '' };
        const originalParent = window.parent;
        Object.defineProperty(window, 'parent', {
          value: fakeParent,
          writable: true,
          configurable: true,
        });
        return run(fakeParent).finally(() => {
          Object.defineProperty(window, 'parent', {
            value: originalParent,
            writable: true,
            configurable: true,
          });
        });
      };

      it('success with a redirection URL → navigates window.parent to it', async () => {
        await withFakeWindowParent(async fakeParent => {
          const buyNowNativeHandler = jest.fn(() =>
            Promise.resolve({ redirectionUrl: 'https://checkout.example.com/pay', error: null })
          );
          await renderCartAction(
            { learnerMobileApp: true },
            { buyNowNativeHandler },
            { multiItemCartEnabled: false }
          );

          fireEvent.click(screen.getByText('alm.buyNowNative'));
          await act(async () => {});

          expect(fakeParent.location).toBe('https://checkout.example.com/pay');
        });
      });

      it('error → shows the generic error alert and does not navigate', async () => {
        await withFakeWindowParent(async fakeParent => {
          const buyNowNativeHandler = jest.fn(() =>
            Promise.resolve({ redirectionUrl: '', error: ['failed'] })
          );
          await renderCartAction(
            { learnerMobileApp: true },
            { buyNowNativeHandler },
            { multiItemCartEnabled: false }
          );

          fireEvent.click(screen.getByText('alm.buyNowNative'));
          await act(async () => {});

          expect(mockAlmAlert).toHaveBeenCalledWith(
            true,
            'alm.addToCart.general.error',
            AlertType.error
          );
          expect(fakeParent.location).toBe('');
        });
      });
    });
  });

  describe('Share menu (shareButtonHTML — mobile sticky popup)', () => {
    // shareButtonHTML() only renders inside the mobile sticky popup (isMobile &&
    // <ALMPopup isOpen={true}>...), the same seam the "Download alert gating" describe
    // below already uses for the same popup, including its console.error suppression for
    // the same unrelated formatMessage() noise from rendering that popup's other sections.
    let consoleErrorSpy: jest.SpyInstance;
    const originalHandleShareExternally = mockALMConfig.handleShareExternally;
    const originalParentPostMessage = window.parent.postMessage;

    beforeEach(() => {
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      mockUseDeviceTypeContext.mockReturnValue({
        isDesktop: false,
        isTablet: false,
        isMobile: true,
      });
      window.parent.postMessage = jest.fn();
    });
    afterEach(() => {
      consoleErrorSpy.mockRestore();
      mockRenderRealPopup = false;
      mockALMConfig.handleShareExternally = originalHandleShareExternally;
      window.parent.postMessage = originalParentPostMessage;
    });

    const clickShareButton = () =>
      fireEvent.click(document.querySelector('[data-automationid="share"]')!.closest('button')!);

    it('opens the real Share popup without changing Preview action eligibility', async () => {
      mockRenderRealPopup = true;
      CSS.escape = (value: string) =>
        String(value).replace(/[^a-zA-Z0-9_-]/g, character => '\\' + character);
      require('@utils/hooks').getEnrollment.mockReturnValue({
        id: 'enrollment1',
        state: 'ENROLLED',
      });
      mockGetALMAccount.mockResolvedValue({
        id: 'account123',
        enableOffline: true,
        contentLocales: [],
        extensions: [],
      });
      require('@utils/mobileAppUtils/downloadUtils').showDownloadButton.mockReturnValue(true);
      const store = createStore(() => ({
        ...mockStore.getState(),
        appState: { appMode: AppMode.INSIDEAPP, downloadProgress: [] },
      }));
      render(
        <SpectrumProvider theme={defaultTheme}>
          <Provider store={store}>
            <IntlProvider locale="en-US">
              <PrimeTrainingPageMetaData
                {...defaultProps}
                isPreviewEnabled={true}
                training={makeTraining({ hasPreview: true })}
              />
            </IntlProvider>
          </Provider>
        </SpectrumProvider>
      );
      await act(async () => {});
      expect(document.querySelector('[data-automationid="bookmark"]')).not.toBeInTheDocument();
      expect(document.querySelector('[data-automationid="delete-path"]')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'alm.instance.actions' })).not.toBeInTheDocument();
      const share = document.querySelector('[data-automationid="share"]')!.closest('button')!;
      share.getBoundingClientRect = jest.fn(() => ({ top: 500, bottom: 532, height: 32 }) as DOMRect);
      fireEvent.click(share);
      const popup = document.getElementById('share-popup')!;
      expect(popup).toBeInTheDocument();
      expect(popup.style.top).toBe('476px');
      fireEvent.mouseDown(popup);
      expect(popup).toBeInTheDocument();
      expect(screen.getByText('alm.text.shareViaEmail')).toBeInTheDocument();
      expect(screen.getByText('alm.text.shareLink')).toBeInTheDocument();
      fireEvent.click(screen.getByText('alm.text.shareLink').closest('button')!);
      expect(screen.queryByText('alm.text.shareViaEmail')).not.toBeInTheDocument();
    });

    it('handleShareExternally=false, click share → opens the popup with email/link actions', () => {
      renderComponent();
      const actionRow = document.querySelector('[data-automationid="share"]')!
        .closest('button')!.parentElement!.parentElement!.parentElement!;
      const footerLayout = actionRow.parentElement!;
      clickShareButton();

      expect(screen.getByText('alm.text.shareViaEmail')).toBeInTheDocument();
      expect(screen.getByText('alm.text.shareLink')).toBeInTheDocument();
      expect(document.getElementById('share-popup')!.parentElement).toBe(footerLayout);
    });

    it('handleShareExternally=true, click share → posts a shareLoInTeams message instead of opening the menu', () => {
      mockALMConfig.handleShareExternally = true;
      renderComponent();
      clickShareButton();

      expect(window.parent.postMessage).toHaveBeenCalledWith(
        {
          eventType: 'shareLoInTeams',
          data: { url: window.location.href, name: 'Test Course', description: 'Test Desc' },
        },
        '*'
      );
      expect(screen.queryByText('alm.text.shareViaEmail')).not.toBeInTheDocument();
    });

    it('copyURL → writes the link to the clipboard, closes the menu, and shows a success alert', () => {
      jest.useFakeTimers();
      try {
        renderComponent();
        clickShareButton();
        fireEvent.click(screen.getByText('alm.text.shareLink').closest('button')!);

        expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://test.com');
        expect(screen.queryByText('alm.text.shareViaEmail')).not.toBeInTheDocument(); // menu closed
        expect(mockAlmAlert).toHaveBeenCalledWith(
          true,
          'URL copied successfully',
          AlertType.success
        );
      } finally {
        jest.runOnlyPendingTimers();
        jest.useRealTimers();
      }
    });

    it('sendEmail → sets a mailto: link and closes the menu', () => {
      // Replace window.location wholesale (same technique as
      // PrimeTrainingOverviewHeader.spec.tsx's equivalent test) so the mailto: assignment
      // doesn't hit jsdom's real, unimplemented navigation handling — restored in
      // `finally` so later describes' window.location.hash-based tests are unaffected.
      const originalLocation = window.location;
      delete (window as any).location;
      (window as any).location = { href: '' };
      try {
        renderComponent();
        clickShareButton();
        fireEvent.click(screen.getByText('alm.text.shareViaEmail').closest('button')!);

        expect(window.location.href).toContain('mailto:');
        expect(screen.queryByText('alm.text.shareViaEmail')).not.toBeInTheDocument();
      } finally {
        (window as any).location = originalLocation;
      }
    });
  });

  describe('Guest mode', () => {
    beforeEach(() => {
      mockIsPrimeUserLoggedIn.mockReturnValue(false);
    });
    const originalGuest = mockALMConfig.guest;
    afterEach(() => {
      mockALMConfig.guest = originalGuest;
    });

    it('anonymous visitor with guest=false → bookmark and overview preview buttons are hidden', () => {
      mockALMConfig.guest = false;
      renderComponent({ isPreviewEnabled: true, training: makeTraining({ hasPreview: true }) });

      expect(document.querySelector('[data-automationid="bookmark"]')).toBeNull();
      expect(document.querySelector('[data-automationid="preview"]')).toBeNull();
    });

    it('guest=true, click enroll → dispatches navigateToLoggedInLO instead of enrolling', () => {
      mockALMConfig.guest = true;
      const enrollmentHandler = jest.fn();
      renderComponent({ enrollmentHandler });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));

      expect(require('@utils/overview').storeActionInNonLoggedMode).toHaveBeenCalledWith('enroll');
      expect(mockHandleLogIn).toHaveBeenCalled();
      expect(enrollmentHandler).not.toHaveBeenCalled();
    });
  });

  describe('Enroll-time extension blocks enrollment (enrollButtonNotAvailableText)', () => {
    it('an enroll-time extension exists but is not directly launchable (isExtensionAllowed=false) → replaces the action button with the not-available text', async () => {
      const nativeExt = require('@utils/native-extensibility');
      nativeExt.getExtension.mockReturnValue({ id: 'ext1', name: 'My Extension' });
      nativeExt.isExtensionAllowedForLO.mockReturnValue(true);
      mockIsExtensionAllowed.mockReturnValue(false);
      mockGetALMAccount.mockResolvedValue({
        id: 'account123',
        multiItemCartEnabled: false,
        enableECommerce: false,
        enableOffline: false,
        contentLocales: [],
        extensions: [{ id: 'ext1' }],
      });

      renderComponent();
      await act(async () => {});

      expect(
        screen.getByText(
          'This feature is currently not available on teams app, please login to ALM to access this feature.'
        )
      ).toBeInTheDocument();
      expect(screen.queryByText('alm.overview.button.enroll')).not.toBeInTheDocument();
    });
  });

  describe('Preview Button', () => {
    it('previewEnabled_hasPreview_notEnrolled_previewButtonShown', () => {
      const { container } = renderComponent({
        isPreviewEnabled: true,
        training: makeTraining({ hasPreview: true }),
      });
      expect(container.querySelector('[data-automationid="preview"]')).toBeInTheDocument();
    });

    it('previewDisabled_previewButtonHidden', () => {
      const { container } = renderComponent({ isPreviewEnabled: false });
      expect(container.querySelector('[data-automationid="preview"]')).toBeNull();
    });

    it('previewEnabled_courseEnrolled_previewButtonHidden', () => {
      const overview = require('@utils/overview');
      overview.checkIsEnrolled.mockReturnValue(true);
      const { container } = renderComponent({
        isPreviewEnabled: true,
        training: makeTraining({ hasPreview: true, enrollment: { id: 'e1', state: 'STARTED' } }),
      });
      expect(container.querySelector('[data-automationid="preview"]')).toBeNull();
    });

    it('areAllInstancesSelected()=false → Preview button disabled', () => {
      const { container } = renderComponent({
        isPreviewEnabled: true,
        training: makeTraining({ hasPreview: true }),
        areAllInstancesSelected: jest.fn(() => false),
      });
      expect(container.querySelector('[data-automationid="preview"]')).toBeDisabled();
    });
  });

  describe('Bookmark Button', () => {
    it('enrollable_bookmarkButtonShown', () => {
      const { container } = renderComponent();
      expect(container.querySelector('[data-automationid="bookmark-status"]')).toBeInTheDocument();
    });

    it('courseNotEnrollable_bookmarkButtonHidden', () => {
      const { container } = renderComponent({
        isCourseEnrollable: false,
        isCourseEnrolled: false,
      });
      expect(container.querySelector('[data-automationid="bookmark-status"]')).toBeNull();
    });

    it('bookmarkClick_callsUpdateBookMarkWithToggledValue', () => {
      const updateBookMark = jest.fn(() => Promise.resolve());
      const { container } = renderComponent({ updateBookMark });
      const bookmarkButton = container
        .querySelector('[data-automationid="bookmark-status"]')
        ?.closest('button') as HTMLElement;
      fireEvent.click(bookmarkButton);
      // training.isBookmarked = false → toggles to true
      expect(updateBookMark).toHaveBeenCalledWith(true, 'course1');
    });
  });

  describe('Unenroll Button', () => {
    it('enrolled_unenrollAllowed_notCompleted_unenrollButtonShown', () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ id: 'e1', state: 'STARTED', progressPercent: 50 });
      renderComponent({ training: makeTraining({ unenrollmentAllowed: true }) });
      expect(screen.getByText('alm.text.unenroll.course')).toBeInTheDocument();
    });

    it('notEnrolled_unenrollButtonHidden', () => {
      // getEnrollment returns null by default → canUnenroll=false
      renderComponent();
      expect(screen.queryByText('alm.text.unenroll.course')).toBeNull();
    });

    it('enrolled_completed_unenrollButtonHidden', () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ id: 'e1', state: 'COMPLETED', progressPercent: 100 });
      renderComponent({ training: makeTraining({ unenrollmentAllowed: true }) });
      expect(screen.queryByText('alm.text.unenroll.course')).toBeNull();
    });
  });

  describe('Unenroll click → confirmation dialog (unEnrollConfirmationClickHandler)', () => {
    const confirmAction = async () => {
      const primaryAction = mockConfirmationAlert.mock.calls[0][4];
      await act(async () => {
        await primaryAction();
      });
    };

    it('default course (no multi-instance, no pricing) → opens the standard confirmation copy', () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ id: 'e1', state: 'STARTED', progressPercent: 50 });
      renderComponent({ training: makeTraining({ unenrollmentAllowed: true }) });

      fireEvent.click(screen.getByText('alm.text.unenroll.course'));

      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'Confirmation Required',
        expect.anything(),
        'Yes',
        'No',
        expect.any(Function)
      );
      const confirmationMessage = mockConfirmationAlert.mock.calls[0][1];
      expect(confirmationMessage.props.dangerouslySetInnerHTML.__html).toContain(
        'Are you sure you want to continue?'
      );
    });

    it('unenrolling a priced course (isPricingEnabled) → uses the refund-info confirmation copy', () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ id: 'e1', state: 'STARTED', progressPercent: 50 });
      mockALMConfig.usageType = ADOBE_COMMERCE;
      try {
        renderComponent({ training: makeTraining({ unenrollmentAllowed: true, price: 10 }) });
        fireEvent.click(screen.getByText('alm.text.unenroll.course'));

        const confirmationMessage = mockConfirmationAlert.mock.calls[0][1];
        expect(confirmationMessage.props.dangerouslySetInnerHTML.__html).toContain(
          'receive a refund'
        );
      } finally {
        mockALMConfig.usageType = 'SELF';
      }
    });

    it('confirming → calls unEnrollmentHandler, shows the success alert, and cleans up offline content', async () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ id: 'e1', state: 'STARTED', progressPercent: 50 });
      const unEnrollmentHandler = jest.fn(() => Promise.resolve());
      renderComponent({
        training: makeTraining({ unenrollmentAllowed: true }),
        unEnrollmentHandler,
      });

      fireEvent.click(screen.getByText('alm.text.unenroll.course'));
      await confirmAction();

      expect(unEnrollmentHandler).toHaveBeenCalledWith({ enrollmentId: 'e1', isFlexLp: false });
      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'succMsg.learner.course.unenroll',
        AlertType.success
      );
      expect(
        require('@utils/mobileAppUtils/downloadUtils').deleteDownloadedContentForTraining
      ).toHaveBeenCalled();
    });

    it('confirming when unEnrollmentHandler rejects → shows the error alert', async () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ id: 'e1', state: 'STARTED', progressPercent: 50 });
      const unEnrollmentHandler = jest.fn(() => Promise.reject(new Error('unenroll failed')));
      renderComponent({
        training: makeTraining({ unenrollmentAllowed: true }),
        unEnrollmentHandler,
      });

      fireEvent.click(screen.getByText('alm.text.unenroll.course'));
      await confirmAction();

      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'errMsg.learner.course.unenroll',
        AlertType.error
      );
    });
  });

  describe('Enroll click → instance-switch / multi-enrollment confirmation (handleEnrollment dispatch)', () => {
    // handleEnrollment's `hasMultipleInstances && primaryEnrollment` branch is reached when
    // the learner (enrolled via training.enrollment, on a *different* instance than the one
    // being viewed) clicks the enroll button on a training with multiple active instances.
    // trainingInstance.enrollment stays unset so the `action` memo's getEnrollment() derivation
    // still resolves to ENROLL_ACTION (see the getEnrollment seam note on "Action memo" above) —
    // training.enrollment (primaryEnrollment) is the separate, real seam this branch reads.
    it('instance-switch enabled, enrolled on another instance, click enroll → opens the instance-switch confirmation', async () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false); // hasMultipleInstances = true

      renderComponent({
        training: makeTraining({
          instanceSwitchEnabled: true,
          enrollment: {
            id: 'e1',
            state: 'ENROLLED',
            progressPercent: 20,
            loInstance: { id: 'other-instance', localizedMetadata: [{ name: 'Other Instance' }] },
          },
        }),
      });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'Confirmation Required',
        'alm.instance.switch.confirmation::{"x":"Other Instance","y":"Default Instance"}',
        'alm.overview.confirm',
        'alm.overview.cancel',
        expect.any(Function)
      );
    });

    it('multi-enrollment enabled (instance-switch off), enrolled on another instance, click enroll → opens the multi-enrollment confirmation', async () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);

      renderComponent({
        training: makeTraining({
          instanceSwitchEnabled: false,
          multienrollmentEnabled: true,
          enrollment: {
            id: 'e1',
            state: 'ENROLLED',
            progressPercent: 20,
            loInstance: { id: 'other-instance', localizedMetadata: [{ name: 'Other Instance' }] },
          },
        }),
      });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'Confirmation Required',
        'alm.multi.enrollment.confirmation',
        'alm.overview.confirm',
        'alm.overview.cancel',
        expect.any(Function)
      );
    });

    it('primary instance already has a team submission → alerts instead of switching, and shows the blocked banner', async () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);

      renderComponent({
        training: makeTraining({
          instanceSwitchEnabled: true,
          enrollment: {
            id: 'e1',
            state: 'ENROLLED',
            progressPercent: 20,
            loInstance: {
              id: 'other-instance',
              localizedMetadata: [{ name: 'Other Instance' }],
              loResources: [{ teamBasedActivity: true, submissionState: 'PENDING_APPROVAL' }],
            },
          },
        }),
      });

      expect(
        screen.getByText(
          'alm.overview.team.instanceSwitchBlocked::{"instanceName":"Other Instance"}'
        )
      ).toBeInTheDocument();

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'alm.overview.team.instanceSwitchBlocked::{"instanceName":"Other Instance"}',
        AlertType.error
      );
      expect(mockConfirmationAlert).not.toHaveBeenCalled();
    });

    it('viewing own already-enrolled instance (same id as primary enrollment) with a team submission → does not show the blocked banner, but the enroll-click alert gate is unaffected', async () => {
      // Default trainingInstance id is 'instance1' (see makeInstance), so matching
      // loInstance.id simulates viewing your own enrolled instance.
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);

      renderComponent({
        training: makeTraining({
          instanceSwitchEnabled: true,
          enrollment: {
            id: 'e1',
            state: 'ENROLLED',
            progressPercent: 20,
            loInstance: {
              id: 'instance1',
              localizedMetadata: [{ name: 'Default Instance' }],
              loResources: [{ teamBasedActivity: true, submissionState: 'PENDING_APPROVAL' }],
            },
          },
        }),
      });

      expect(
        screen.queryByText(
          'alm.overview.team.instanceSwitchBlocked::{"instanceName":"Default Instance"}'
        )
      ).not.toBeInTheDocument();

      // Guards against isTeamSubmissionInstanceSwitchBlocked (the handleEnrollment guard)
      // being re-coupled to the banner's !isEnrolledInPrimaryInstance condition — the guard
      // must keep alerting here exactly like it did before the banner was scoped, regardless
      // of which instance is currently being viewed.
      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'alm.overview.team.instanceSwitchBlocked::{"instanceName":"Default Instance"}',
        AlertType.error
      );
      expect(mockConfirmationAlert).not.toHaveBeenCalled();
    });

    it('primary instance team activity has no submission yet → switch confirmation still opens, no blocked banner', async () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);

      renderComponent({
        training: makeTraining({
          instanceSwitchEnabled: true,
          enrollment: {
            id: 'e1',
            state: 'ENROLLED',
            progressPercent: 20,
            loInstance: {
              id: 'other-instance',
              localizedMetadata: [{ name: 'Other Instance' }],
              loResources: [{ teamBasedActivity: true, submissionState: 'PENDING_SUBMISSION' }],
            },
          },
        }),
      });

      expect(
        screen.queryByText(
          'alm.overview.team.instanceSwitchBlocked::{"instanceName":"Other Instance"}'
        )
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'Confirmation Required',
        'alm.instance.switch.confirmation::{"x":"Other Instance","y":"Default Instance"}',
        'alm.overview.confirm',
        'alm.overview.cancel',
        expect.any(Function)
      );
      expect(mockAlmAlert).not.toHaveBeenCalled();
    });

    it('primary instance has a submission but on a non-team-based module → switch confirmation still opens, no blocked banner', async () => {
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);

      renderComponent({
        training: makeTraining({
          instanceSwitchEnabled: true,
          enrollment: {
            id: 'e1',
            state: 'ENROLLED',
            progressPercent: 20,
            loInstance: {
              id: 'other-instance',
              localizedMetadata: [{ name: 'Other Instance' }],
              loResources: [{ teamBasedActivity: false, submissionState: 'PENDING_APPROVAL' }],
            },
          },
        }),
      });

      expect(
        screen.queryByText(
          'alm.overview.team.instanceSwitchBlocked::{"instanceName":"Other Instance"}'
        )
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'Confirmation Required',
        'alm.instance.switch.confirmation::{"x":"Other Instance","y":"Default Instance"}',
        'alm.overview.confirm',
        'alm.overview.cancel',
        expect.any(Function)
      );
      expect(mockAlmAlert).not.toHaveBeenCalled();
    });

    it('single-instance course with a real team submission → never shows the blocked banner', () => {
      // Found via live QE testing: a course with only one instance can never have an
      // instance switch to block in the first place, so the banner must not render even
      // though the submission data alone would otherwise satisfy the gate.
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(true);

      renderComponent({
        training: makeTraining({
          instanceSwitchEnabled: true,
          enrollment: {
            id: 'e1',
            state: 'ENROLLED',
            progressPercent: 20,
            loInstance: {
              id: 'only-instance',
              localizedMetadata: [{ name: 'Default Instance' }],
              loResources: [{ teamBasedActivity: true, submissionState: 'PENDING_APPROVAL' }],
            },
          },
        }),
      });

      expect(
        screen.queryByText(
          'alm.overview.team.instanceSwitchBlocked::{"instanceName":"Default Instance"}'
        )
      ).not.toBeInTheDocument();
    });

    it('multi-instance course with instance switching disabled by the author → never shows the blocked banner', () => {
      // Multiple instances exist, but the author never turned on instance switching for
      // this course, so switching was never reachable via handleEnrollment either.
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);

      renderComponent({
        training: makeTraining({
          instanceSwitchEnabled: false,
          enrollment: {
            id: 'e1',
            state: 'ENROLLED',
            progressPercent: 20,
            loInstance: {
              id: 'other-instance',
              localizedMetadata: [{ name: 'Other Instance' }],
              loResources: [{ teamBasedActivity: true, submissionState: 'PENDING_APPROVAL' }],
            },
          },
        }),
      });

      expect(
        screen.queryByText(
          'alm.overview.team.instanceSwitchBlocked::{"instanceName":"Other Instance"}'
        )
      ).not.toBeInTheDocument();
    });

    it("neither the instance nor the training has metadata for contentLocale → falls back to the training's raw first localizedMetadata entry instead of an empty instance name", () => {
      // Simulates getPreferredLocalizedMetadata finding nothing for contentLocale at
      // either level (e.g. a training only authored in a locale the learner isn't
      // browsing in) — the blocked-switch message must still name an instance rather
      // than rendering "...in ''".
      // Only make the two specific arrays used by THIS test's fixture "miss" — every
      // other call site in this large component (badge/extension/etc. lookups, plus a
      // second unrelated read of training.localizedMetadata for the page's own title)
      // must keep the module's real default (`items?.[0] || {}`) behavior, or
      // unguarded destructuring elsewhere in the component throws instead of just
      // rendering blank. Returning {} (not undefined) preserves that safety while
      // still making `?.name` resolve to undefined for this test's fallback chain.
      const instanceLevelMetadata = [{ name: 'Other Instance' }];
      const trainingLevelMetadata = [{ name: 'Authored Locale Name' }];
      const translationService = require('@utils/translationService');
      const getPreferredLocalizedMetadataSpy = jest
        .spyOn(translationService, 'getPreferredLocalizedMetadata')
        .mockImplementation((...args: unknown[]) => {
          const items = args[0] as any[];
          return items === instanceLevelMetadata || items === trainingLevelMetadata
            ? {}
            : items?.[0] || {};
        });
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);

      try {
        renderComponent({
          training: makeTraining({
            instanceSwitchEnabled: true,
            localizedMetadata: trainingLevelMetadata,
            enrollment: {
              id: 'e1',
              state: 'ENROLLED',
              progressPercent: 20,
              loInstance: {
                id: 'other-instance',
                localizedMetadata: instanceLevelMetadata,
                loResources: [{ teamBasedActivity: true, submissionState: 'PENDING_APPROVAL' }],
              },
            },
          }),
        });

        expect(
          screen.getByText(
            'alm.overview.team.instanceSwitchBlocked::{"instanceName":"Authored Locale Name"}'
          )
        ).toBeInTheDocument();
      } finally {
        // Guaranteed even if an assertion above throws — otherwise the mocked
        // implementation leaks into every later test in this file.
        getPreferredLocalizedMetadataSpy.mockRestore();
      }
    });
  });

  describe('Plain enrollment (enrollmentClickHandler / personalizedPathEnrollmentHandler)', () => {
    // checkIsEnrolled is a pure derivation over `enrollment` alone (see the seam note on
    // "Action memo" above) — restore it to real so the prereqs/linkedIn tests, which need
    // enrollmentClickHandler's post-enrollment success path, actually reach it.
    beforeEach(() => {
      require('@utils/overview').checkIsEnrolled.mockImplementation(
        jest.requireActual('@utils/overview').checkIsEnrolled
      );
    });

    it('enrollmentHandler rejects with ERROR_ENROLLMENT_WAITLIST_FULL → shows the waitlist-limit confirmation', async () => {
      const enrollmentHandler = jest.fn(() =>
        Promise.reject({ message: PAPI_ERROR_CODES.ERROR_ENROLLMENT_WAITLIST_FULL })
      );
      renderComponent({ enrollmentHandler });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'alm.error.waitlist.limit.title',
        'alm.error.waitlist.limit.message',
        'alm.community.ok.label'
      );
    });

    it('enrollmentHandler rejects with ERROR_BL_ENROLLMENT_ACQUIRED_COURSE_LIMIT → shows the course-limit error alert', async () => {
      const enrollmentHandler = jest.fn(() =>
        Promise.reject({ message: PAPI_ERROR_CODES.ERROR_BL_ENROLLMENT_ACQUIRED_COURSE_LIMIT })
      );
      renderComponent({ enrollmentHandler });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'enrollment.limit.reached.error.course',
        AlertType.error
      );
    });

    it('enrollmentHandler rejects with an unrecognized error → shows the generic enrollment-error alert', async () => {
      const enrollmentHandler = jest.fn(() => Promise.reject({ message: 'SOME_OTHER_ERROR' }));
      renderComponent({ enrollmentHandler });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockAlmAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error);
    });

    it('training has pending prerequisites → blocks the player launch with the unmet-prerequisite alert', async () => {
      const loUtils = require('@utils/lo-utils');
      loUtils.doesFirstTrainingHavePrerequisites.mockReturnValue({
        hasPrerequisites: true,
        trainingType: 'course',
      });
      // getInstanceIdToLaunch/getModuleIdToLaunch are stubbed to always return '' at file scope
      // (see jest.mock('@utils/lo-utils', ...)); restore their real implementations so
      // launchPlayerForNewEnrollmentOrRevisit can actually resolve a loResourceId. Without this,
      // it bails out on its own (no loResourceId) before the hasPrerequisites guard is ever
      // meaningfully exercised, making `launchPlayerHandler` not-called for a reason unrelated to
      // prerequisites.
      jest
        .spyOn(loUtils, 'getInstanceIdToLaunch')
        .mockImplementation(jest.requireActual('@utils/lo-utils').getInstanceIdToLaunch);
      loUtils.getModuleIdToLaunch.mockImplementation(
        jest.requireActual('@utils/lo-utils').getModuleIdToLaunch
      );
      // coreContentModules[0] (filterLoReourcesBasedOnResourceType(trainingInstance, CONTENT))
      // must be non-empty — otherwise getModuleIdToLaunch resolves no loResourceId.
      require('@utils/hooks').filterLoReourcesBasedOnResourceType.mockReturnValue([
        { id: 'mod1', loResourceType: CONTENT },
      ]);
      const launchPlayerHandler = jest.fn();
      const enrollmentHandler = jest.fn(() => Promise.resolve({ state: 'ENROLLED' }));
      renderComponent({ enrollmentHandler, launchPlayerHandler });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'alm.overview.error.unmetPreReqMessage.course',
        AlertType.error
      );
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('a LinkedIn Learning course with handleLinkedInContentExternally enabled → opens the external content URL instead of the player', async () => {
      const restAdapter = require('@utils/restAdapter').RestAdapter;
      restAdapter.ajax.mockResolvedValue(
        JSON.stringify({ location: 'https://linkedin.example.com/course' })
      );
      // coreContentModules[0] (filterLoReourcesBasedOnResourceType(trainingInstance, CONTENT))
      // must be non-empty — launchContentUrlInNewWindow reads module.id/module.resources[0].id.
      require('@utils/hooks').filterLoReourcesBasedOnResourceType.mockReturnValue([
        { id: 'mod1', resources: [{ id: 'res1' }] },
      ]);
      const openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
      const originalHandleLinkedIn = mockALMConfig.handleLinkedInContentExternally;
      mockALMConfig.handleLinkedInContentExternally = true;
      const launchPlayerHandler = jest.fn();
      const enrollmentHandler = jest.fn(() => Promise.resolve({ state: 'ENROLLED' }));

      try {
        renderComponent({
          enrollmentHandler,
          launchPlayerHandler,
          training: makeTraining({ authorNames: ['LinkedIn Learning'] }),
        });

        fireEvent.click(screen.getByText('alm.overview.button.enroll'));
        await act(async () => {});

        expect(openSpy).toHaveBeenCalledWith('https://linkedin.example.com/course', '_blank');
        expect(launchPlayerHandler).not.toHaveBeenCalled();
      } finally {
        mockALMConfig.handleLinkedInContentExternally = originalHandleLinkedIn;
        openSpy.mockRestore();
      }
    });

    it('a personalized-path training dispatches personalizedPathEnrollmentHandler with the training id', async () => {
      const personalizedPathEnrollmentHandler = jest.fn(() => Promise.resolve());
      renderComponent({
        personalizedPathEnrollmentHandler,
        training: makeTraining({ loType: 'personalizedPath', id: 'pp1' }),
      });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(personalizedPathEnrollmentHandler).toHaveBeenCalledWith('pp1');
    });
  });

  describe('Flex-LP enrollment engine (handleEnrollment isFlexLPOrContainsFlexLP branch)', () => {
    const confirmEnrollment = async () => {
      const primaryAction = mockConfirmationAlert.mock.calls[0][4];
      await act(async () => {
        await primaryAction();
      });
    };

    it('click enroll on a flex-LP → opens the flex-LP confirmation with flexLpEnrollmentHandler as the primary action', async () => {
      renderComponent({ isFlexLPOrContainsFlexLP: true });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'Proceed with enrollment',
        expect.anything(),
        'alm.overview.button.enroll',
        'alm.overview.cancel',
        expect.any(Function)
      );
    });

    it("flex-LP confirmation dialog lists each section's courses with their selected instance name (flexLPInstanceConfirmationMessage)", async () => {
      // getCourseInstanceMapping/checkIfEntityIsValid are pure lookups over the
      // courseInstanceMapping prop — restore them to real so the fixture actually drives
      // the rendered instance name, instead of the static "always {}" mock.
      const hooks = require('@utils/hooks');
      hooks.getCourseInstanceMapping.mockImplementation(
        jest.requireActual('@utils/hooks').getCourseInstanceMapping
      );
      hooks.checkIfEntityIsValid.mockImplementation(
        jest.requireActual('@utils/hooks').checkIfEntityIsValid
      );

      renderComponent({
        isFlexLPOrContainsFlexLP: true,
        training: makeTraining({
          sections: [{ loIds: ['course-a'] }],
          subLOs: [
            {
              id: 'course-a',
              loType: 'course',
              localizedMetadata: [{ name: 'Course A' }],
              enrollment: null,
            },
          ],
        }),
        trainingInstance: makeInstance({ isFlexible: true }),
        courseInstanceMapping: { 'course-a': { instanceName: 'Morning Batch' } },
      });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});

      // almConfirmationAlert is a bare mock, so the message JSX it's called with is never
      // mounted by the component under test — render it directly to assert its contents.
      const messageElement = mockConfirmationAlert.mock.calls[0][1];
      render(messageElement);

      expect(screen.getByText('Course A')).toBeInTheDocument();
      expect(screen.getByText(/Morning Batch/)).toBeInTheDocument();
    });

    it('an enroll-time extension is allowed for this LO → redirects to the extension instead of enrolling (flexLpEnrollmentHandler extension-redirect branch)', async () => {
      const nativeExt = require('@utils/native-extensibility');
      nativeExt.isExtensionAllowedForLO.mockReturnValue(true);
      nativeExt.getExtension.mockReturnValue({ id: 'ext1', name: 'My Extension' });
      mockIsExtensionAllowed.mockReturnValue(true);
      mockGetALMAccount.mockResolvedValue({
        id: 'account123',
        multiItemCartEnabled: false,
        enableECommerce: false,
        enableOffline: false,
        contentLocales: [],
        extensions: [{ id: 'ext1', name: 'My Extension' }],
      });
      const setActiveExtension = jest.fn();
      const enrollmentHandler = jest.fn(() => Promise.resolve({ id: 'enrollment1' }));

      renderComponent({ isFlexLPOrContainsFlexLP: true, setActiveExtension, enrollmentHandler });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});
      await confirmEnrollment();

      expect(setActiveExtension).toHaveBeenCalledWith({ id: 'ext1', name: 'My Extension' });
      // The redirect returns early -> the normal enroll dispatch must not also fire.
      expect(enrollmentHandler).not.toHaveBeenCalled();
    });

    it("primaryEnrollment is waitlisted (UPDATE_ENROLLMENT_ACTION) → confirming dispatches updateEnrollmentHandler with the non-empty request (updateOrEnrollFlexLP's non-ENROLL_ACTION branch)", async () => {
      const updateEnrollmentHandler = jest.fn(() => Promise.resolve({}));
      renderComponent({
        isFlexLPOrContainsFlexLP: true,
        updateEnrollmentHandler,
        training: makeTraining({
          // loInstance must be set, otherwise courseInstanceNotSelected forces action=START
          // ahead of the isPrimaryEnrollmentWaitlisted check.
          enrollment: { id: 'enr-1', state: 'WAITING', loInstance: { id: 'instance1' } },
          subLOs: [{ id: 'course-a', loType: 'course' }],
        }),
        courseInstanceMapping: {
          // isInstanceUpdated must be explicit here: getFlexLpPayload's isInstanceUpdated =
          // (action === ENROLL_ACTION || course.isInstanceUpdated) — for UPDATE_ENROLLMENT_ACTION
          // the first operand is false, so without this the course is silently excluded.
          'course-a': {
            name: 'Course A',
            instanceId: 'inst-a',
            isInstanceSwitchAllowed: true,
            isInstanceUpdated: true,
          },
        },
      });

      fireEvent.click(screen.getByText('alm.overview.button.updateEnrollment'));
      await act(async () => {});
      await confirmEnrollment();

      expect(updateEnrollmentHandler).toHaveBeenCalledWith({
        enrollmentId: 'enr-1',
        instanceEnrollList: { enroll: { 'course-a': 'inst-a' } },
        isFlexLp: true,
      });
    });

    it('confirming with an empty courseInstanceMapping → enrolls directly via enrollmentHandler (empty flex-LP request)', async () => {
      const enrollmentHandler = jest.fn(() => Promise.resolve({ id: 'enrollment1' }));
      renderComponent({ isFlexLPOrContainsFlexLP: true, enrollmentHandler });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});
      await confirmEnrollment();

      expect(enrollmentHandler).toHaveBeenCalledWith({
        id: 'course1',
        instanceId: 'instance1',
        allowMultiEnrollment: false,
      });
      // No course was left unenrolled, so the failure alert must not fire a second time.
      expect(mockConfirmationAlert).toHaveBeenCalledTimes(1);
    });

    it('confirming with a nested flex-LP sub-LO → recurses and enrolls the nested LP via flexLpEnrollHandler (updateOrEnrollFlexibleSubLOs recursion)', async () => {
      const enrollmentHandler = jest.fn(() => Promise.resolve({ id: 'enrollment1' }));
      const flexLpEnrollHandler = jest.fn(() => Promise.resolve({ id: 'enrollment2' }));
      renderComponent({
        isFlexLPOrContainsFlexLP: true,
        enrollmentHandler,
        flexLpEnrollHandler,
        training: makeTraining({
          // a sub-LO that is itself a flex-LP, containing its own course — the
          // subLO.loType===LEARNING_PROGRAM && subLO.instances[0].isFlexible branch.
          subLOs: [
            {
              id: 'nested-lp',
              loType: 'learningProgram',
              instances: [{ id: 'nested-instance', isFlexible: true }],
              multienrollmentEnabled: false,
              subLOs: [{ id: 'course-x', loType: 'course' }],
            },
          ],
        }),
        courseInstanceMapping: {
          'course-x': { name: 'Course X', instanceId: 'inst-x', isInstanceSwitchAllowed: true },
        },
      });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});
      await confirmEnrollment();

      // The nested LP's own course isn't among the root's direct subLOs, so the root's
      // request is empty -> enrolls directly.
      expect(enrollmentHandler).toHaveBeenCalledWith({
        id: 'course1',
        instanceId: 'instance1',
        allowMultiEnrollment: false,
      });
      // The nested LP's request contains course-x's mapped instance -> non-empty ->
      // dispatched through flexLpEnrollHandler instead, proving the recursive branch ran.
      expect(flexLpEnrollHandler).toHaveBeenCalledWith({
        id: 'nested-lp',
        instanceId: 'nested-instance',
        allowMultiEnrollment: false,
        body: { enroll: { 'course-x': 'inst-x' } },
      });
    });

    it('confirming when a mapped course disallows an instance switch → shows the flex-LP enrollment-failed alert', async () => {
      renderComponent({
        isFlexLPOrContainsFlexLP: true,
        training: makeTraining({
          subLOs: [{ id: 'course-a', loType: 'course' }],
        }),
        courseInstanceMapping: {
          'course-a': { name: 'Course A', instanceId: 'inst-a', isInstanceSwitchAllowed: false },
        },
      });

      fireEvent.click(screen.getByText('alm.overview.button.enroll'));
      await act(async () => {});
      await confirmEnrollment();

      expect(mockConfirmationAlert).toHaveBeenCalledTimes(2);
      const [title, , okLabel, , , , variant] = mockConfirmationAlert.mock.calls[1];
      expect(title).toBe('alm.flexlp.text.unsuccess.enrollment');
      expect(okLabel).toBe('alm.community.ok.label');
      expect(variant).toBe('error');
    });
  });

  describe('Completion Deadline', () => {
    it('completionDeadline_present_deadlineSectionShown', () => {
      const { container } = renderComponent({
        trainingInstance: makeInstance({ completionDeadline: '2025-12-31T23:59:59Z' }),
      });
      expect(
        container.querySelector('[data-automationid^="completion-deadline-info"]')
      ).toBeInTheDocument();
    });

    it('completionDeadline_absent_deadlineSectionHidden', () => {
      const { container } = renderComponent({
        trainingInstance: makeInstance({ completionDeadline: null }),
      });
      expect(container.querySelector('[data-automationid^="completion-deadline-info"]')).toBeNull();
    });
  });

  describe('Completion status (showCompletionStatus)', () => {
    // isEnrolled = checkIsEnrolled(enrollment) is a pure function of `enrollment` alone
    // (utils/overview.ts) — restore its real implementation here and drive isEnrolled
    // through the enrollment object (via getEnrollment), rather than a canned boolean.
    beforeEach(() => {
      require('@utils/overview').checkIsEnrolled.mockImplementation(
        jest.requireActual('@utils/overview').checkIsEnrolled
      );
    });

    it('mandatoryModulesCount > 0 (loResourceCompletionCount) → shows the mandatory-module-required block', () => {
      renderComponent({ training: makeTraining({ loResourceCompletionCount: 2 }) });
      expect(screen.getByText('alm.minimum.module.required')).toBeInTheDocument();
      // totalCount = coreContentModules?.length, mocked filterLoReourcesBasedOnResourceType → []
      expect(screen.getByText('alm.modules.required::{"x":2,"y":0}')).toBeInTheDocument();
    });

    it('mandatoryModulesCount === 0 → hides the mandatory-module-required block', () => {
      renderComponent({ training: makeTraining({ loResourceCompletionCount: 0 }) });
      expect(screen.queryByText('alm.minimum.module.required')).not.toBeInTheDocument();
    });

    it('enrolled course with a completed core-content grade → shows the completion-status count (loResourceGrades branch)', () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({
        state: 'STARTED', // any non-pending/waiting state — checkIsEnrolled's real logic
        loResourceGrades: [
          { completed: true, loResource: { loResourceType: CONTENT } },
          { completed: false, loResource: { loResourceType: CONTENT } },
        ],
      });
      renderComponent();
      expect(screen.getByText('alm.catalog.card.completion.status')).toBeInTheDocument();
      // coreContentCompleted counts only completed CONTENT grades (1 of 2) — proves the
      // real .forEach body, not just that the block rendered; totalCount = mocked filter → 0.
      expect(screen.getByText('alm.modules.required::{"x":1,"y":0}')).toBeInTheDocument();
    });

    it('not enrolled → hides the completion-status count even with mandatoryModulesCount set', () => {
      renderComponent({ training: makeTraining({ loResourceCompletionCount: 2 }) });
      expect(screen.queryByText('alm.catalog.card.completion.status')).not.toBeInTheDocument();
      expect(screen.getByText('alm.minimum.module.required')).toBeInTheDocument(); // unaffected by isEnrolled
    });

    it('learning program with completed sub-LOs → shows the completion-status count (subLOs branch, distinct from the course loResourceGrades branch)', () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ state: 'STARTED' });
      renderComponent({
        training: makeTraining({
          loType: 'learningProgram',
          subLOs: [
            { enrollment: { state: 'COMPLETED' } },
            { enrollment: { state: 'STARTED', progressPercent: 40 } },
          ],
        }),
      });
      expect(screen.getByText('alm.catalog.card.completion.status')).toBeInTheDocument();
      // coreContentCompleted's subLOs branch counts state===COMPLETED OR progressPercent===100
      // (1 of 2 sub-LOs qualifies); totalCount = training.subLOs.length = 2.
      expect(screen.getByText('alm.modules.completed::{"x":1,"y":2}')).toBeInTheDocument();
    });

    it('learning program with an alternate-completed sub-LO (account alternateCompletionEnabled) → shows the alternate-completed count', () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ state: 'STARTED' });
      mockUseUserContext.mockReturnValue({
        user: {
          ...defaultUserContext.user,
          account: { ...defaultUserContext.user.account, alternateCompletionEnabled: true } as any,
        },
      });
      renderComponent({
        training: makeTraining({
          loType: 'learningProgram',
          // 3 sub-LOs so coreContentCompleted (2) and alternateCompletedCount (1) differ —
          // proves each count independently instead of two blocks coincidentally matching.
          subLOs: [
            { isAlternateComplete: true, enrollment: { state: 'STARTED' } }, // alt-complete only
            { isAlternateComplete: false, enrollment: { state: 'COMPLETED' } }, // core-complete only
            { isAlternateComplete: true, enrollment: { state: 'COMPLETED' } }, // core-complete; excluded from alt (state===COMPLETED)
          ],
        }),
      });
      expect(screen.getByText('alm.catalog.filter.completedViaAlternate')).toBeInTheDocument();
      // alternateCompletedCount's .filter counts isAlternateComplete && state!==COMPLETED (1 of 3).
      expect(screen.getByText('alm.modules.completed::{"x":1,"y":3}')).toBeInTheDocument();
      // coreContentCompleted's subLOs branch counts state===COMPLETED (2 of 3) — distinct value
      // proves the two counts aren't just echoing each other.
      expect(screen.getByText('alm.modules.completed::{"x":2,"y":3}')).toBeInTheDocument();
    });
  });

  describe('Who Should Attend', () => {
    it('whoShouldTake_nonEmpty_sectionShown', () => {
      const { container } = renderComponent({
        training: makeTraining({ whoShouldTake: ['Developers', 'Designers'] }),
      });
      expect(screen.getByText('Developers, Designers')).toBeInTheDocument();
      expect(container.querySelector('[data-id="who-should-attend"]')).toHaveTextContent(
        'Developers, Designers'
      );
    });

    it('whoShouldTake_absent_sectionHidden', () => {
      renderComponent({ training: makeTraining({ whoShouldTake: undefined }) });
      expect(screen.queryByText('alm.overview.who.should.attend')).toBeNull();
    });
  });

  describe('Deep Link Auto-Play (enrollViaModuleClick with isAutoPlay)', () => {
    it('isAutoPlay_enrollOnClickFalse_enrollmentCalledWithoutDialog', async () => {
      const mockSetEnrollViaModuleClick = jest.fn();
      const mockEnrollHandler = jest.fn(() => Promise.resolve({ id: 'enrollment1' }));

      renderComponent({
        enrollViaModuleClick: {
          id: 'course1',
          moduleId: 'resource1',
          instanceId: 'instance1',
          isMultienrolled: false,
          isAutoPlay: true,
        },
        setEnrollViaModuleClick: mockSetEnrollViaModuleClick,
        enrollmentHandler: mockEnrollHandler,
        isCourseEnrollable: true,
      });

      await act(async () => {});
      expect(mockEnrollHandler).toHaveBeenCalled();
    });

    it('isAutoPlay_courseNotEnrollable_enrollmentNotCalled', () => {
      const mockEnrollHandler = jest.fn(() => Promise.resolve({ id: 'enrollment1' }));

      renderComponent({
        enrollViaModuleClick: {
          id: 'course1',
          moduleId: 'resource1',
          instanceId: 'instance1',
          isMultienrolled: false,
          isAutoPlay: true,
        },
        enrollmentHandler: mockEnrollHandler,
        isCourseEnrollable: false,
      });

      expect(mockEnrollHandler).not.toHaveBeenCalled();
    });

    it('non-autoplay module click → shows a confirmation dialog; confirming enrolls and persists enrollOnClick', async () => {
      const mockEnrollHandler = jest.fn(() => Promise.resolve({ state: 'ENROLLED' }));
      const mockUpdateProfileSettings = jest.fn();
      jest
        .spyOn(require('@hooks'), 'useProfile')
        .mockReturnValue({ updateProfileSettings: mockUpdateProfileSettings });

      renderComponent({
        enrollViaModuleClick: {
          id: 'course1',
          moduleId: 'resource1',
          instanceId: 'instance1',
          isMultienrolled: false,
          isAutoPlay: false,
        },
        enrollmentHandler: mockEnrollHandler,
        isCourseEnrollable: true,
      });

      // enrollOnClick is false and isAutoPlay is false → almConfirmationAlert is shown instead of
      // enrolling immediately.
      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'Confirmation Required',
        'alm.module.click.description',
        'text.continue',
        'alm.overview.cancel',
        expect.any(Function)
      );
      expect(mockEnrollHandler).not.toHaveBeenCalled();

      const confirmCallback = mockConfirmationAlert.mock.calls[0][4];
      await act(async () => {
        await confirmCallback();
      });

      expect(mockEnrollHandler).toHaveBeenCalled();
      expect(mockUpdateProfileSettings).toHaveBeenCalledWith({ shouldEnrollOnClick: true });

      jest.restoreAllMocks();
    });

    it('enrollViaModuleClickNoId_enrollmentNotCalled', () => {
      const mockEnrollHandler = jest.fn(() => Promise.resolve({ id: 'enrollment1' }));

      renderComponent({
        enrollViaModuleClick: {},
        enrollmentHandler: mockEnrollHandler,
      });

      expect(mockEnrollHandler).not.toHaveBeenCalled();
    });

    it('isAutoPlay_enrollmentError_enrollViaModuleClickCleared', async () => {
      const mockSetEnrollViaModuleClick = jest.fn();
      const mockEnrollHandler = jest.fn(() => Promise.reject(new Error('enrollment_failed')));

      renderComponent({
        enrollViaModuleClick: {
          id: 'course1',
          moduleId: 'resource1',
          instanceId: 'instance1',
          isMultienrolled: false,
          isAutoPlay: true,
        },
        setEnrollViaModuleClick: mockSetEnrollViaModuleClick,
        enrollmentHandler: mockEnrollHandler,
        isCourseEnrollable: true,
      });

      await act(async () => {});
      expect(mockSetEnrollViaModuleClick).toHaveBeenCalledWith([]);
    });

    it('retiredInstance_isAutoPlay_enrollmentNotCalled', () => {
      const mockEnrollHandler = jest.fn(() => Promise.resolve({ id: 'enrollment1' }));

      renderComponent({
        trainingInstance: {
          ...defaultProps.trainingInstance,
          state: 'Retired',
        },
        enrollViaModuleClick: {
          id: 'course1',
          moduleId: 'resource1',
          instanceId: 'instance1',
          isMultienrolled: false,
          isAutoPlay: true,
        },
        enrollmentHandler: mockEnrollHandler,
        isCourseEnrollable: false,
      });

      expect(mockEnrollHandler).not.toHaveBeenCalled();
    });
  });

  describe('Deep Link URL cleanup after enrollment (enrollViaModuleClick)', () => {
    afterEach(() => {
      window.location.hash = '';
    });

    it('isAutoPlay_enrollmentSuccess_playerLaunchedAndUrlCleaned', async () => {
      window.location.hash = '#/course/12345/instance/67890?moduleId=resource1';
      const mockLaunchPlayerHandler = jest.fn();
      const mockEnrollHandler = jest.fn(() => Promise.resolve({ id: 'enrollment1' }));
      const overview = require('@utils/overview');
      overview.checkIsEnrolled.mockReturnValue(true);

      renderComponent({
        enrollViaModuleClick: {
          id: 'course1',
          moduleId: 'resource1',
          instanceId: 'instance1',
          isMultienrolled: false,
          isAutoPlay: true,
        },
        launchPlayerHandler: mockLaunchPlayerHandler,
        enrollmentHandler: mockEnrollHandler,
        isCourseEnrollable: true,
      });

      await act(async () => {});

      expect(mockLaunchPlayerHandler).toHaveBeenCalledWith({
        id: 'course1',
        moduleId: 'resource1',
        trainingInstanceId: 'instance1',
        isMultienrolled: false,
        isAutoPlay: true,
      });
      expect(overview.notifyParentToCleanModuleParams).toHaveBeenCalled();
    });

    it('isAutoPlay_noModuleIdInHash_notifyParentCalled', async () => {
      // notifyParentToCleanModuleParams always fires when isAutoPlay=true, even if iframe hash has no moduleId.
      // The outer Ember URL may still have moduleId and needs to be cleaned.
      window.location.hash = '#/course/12345/instance/67890';
      const mockEnrollHandler = jest.fn(() => Promise.resolve({ id: 'enrollment1' }));
      const overview = require('@utils/overview');
      overview.checkIsEnrolled.mockReturnValue(true);

      renderComponent({
        enrollViaModuleClick: {
          id: 'course1',
          moduleId: 'resource1',
          instanceId: 'instance1',
          isMultienrolled: false,
          isAutoPlay: true,
        },
        enrollmentHandler: mockEnrollHandler,
        isCourseEnrollable: true,
      });

      await act(async () => {});

      expect(overview.notifyParentToCleanModuleParams).toHaveBeenCalled();
    });
  });

  describe('Download alert gating (downloadInitiatedRef)', () => {
    const trainingId = 'course1';

    // Rendering the mobile sticky popup exercises real formatMessage() calls
    // (share/sync copy) for which IntlProvider has no messages loaded; that's
    // expected noise here and unrelated to what these tests assert.
    let consoleErrorSpy: jest.SpyInstance;
    beforeEach(() => {
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => {
      consoleErrorSpy.mockRestore();
    });

    const renderWithDownloadButton = async (
      initialDownloadProgress: any[] = [],
      showDownload = true
    ) => {
      // downloadButtonDisplay() is only rendered inside the mobile sticky popup.
      mockUseDeviceTypeContext.mockReturnValue({
        isDesktop: false,
        isTablet: false,
        isMobile: true,
      });

      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ id: 'enrollment1', state: 'ENROLLED' });

      mockGetALMAccount.mockResolvedValue({
        id: 'account123',
        multiItemCartEnabled: false,
        enableECommerce: false,
        enableOffline: true,
        contentLocales: [],
        extensions: [],
      });

      const downloadUtils = require('@utils/mobileAppUtils/downloadUtils');
      downloadUtils.showDownloadButton.mockReturnValue(showDownload);

      const store = createDownloadTestStore({
        appMode: AppMode.INSIDEAPP,
        downloadProgress: initialDownloadProgress,
      });

      const result = renderComponent({ training: makeTraining({ id: trainingId }) }, store);
      // Flush the getALMAccount effect so `account.enableOffline` takes effect.
      await act(async () => {});

      return { ...result, store };
    };

    const setDownloadProgress = (store: any, downloadProgress: any[]) => {
      act(() => {
        store.dispatch({ type: 'SET_APP_STATE', payload: { downloadProgress } });
      });
    };

    it('renders the download button when showDownloadButton returns true', async () => {
      const { container } = await renderWithDownloadButton([]);

      const downloadButton = container.querySelector('[data-automationid="download-lo"]');
      expect(downloadButton).toBeInTheDocument();
    });

    it('updates the Download action label and disabled state as the download progresses', async () => {
      const { container, store } = await renderWithDownloadButton([]);
      const button = () => container.querySelector('[data-automationid="download-lo"]')!;
      expect(button()).toHaveAttribute('aria-label', expect.stringContaining('alm.text.downloadTraining'));
      setDownloadProgress(store, [{ loId: trainingId, downloadStatus: DownloadStatus.STARTED, downloadProgressValue: 25 }]);
      expect(button()).toHaveAttribute('aria-label', 'app.download.progressText');
      expect(button()).toBeDisabled();
      setDownloadProgress(store, [{ loId: trainingId, downloadStatus: DownloadStatus.COMPLETED, downloadProgressValue: 100 }]);
      expect(button()).toHaveAttribute('aria-label', 'alm.app.offline.deleteDownload.title');
      expect(button()).not.toBeDisabled();
      fireEvent.click(button());
      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'alm.app.offline.deleteDownload.title', expect.anything(),
        'alm.app.offline.deleteDownload.ok', 'text.cancel', expect.any(Function)
      );
    });

    it('does not render the download button when showDownloadButton returns false', async () => {
      const { container } = await renderWithDownloadButton([], false);

      const downloadButton = container.querySelector('[data-automationid="download-lo"]');
      expect(downloadButton).not.toBeInTheDocument();
    });

    it('downloadCompleted_userInitiated_successAlertShown', async () => {
      const { container, store } = await renderWithDownloadButton([]);

      const downloadButton = container.querySelector(
        '[data-automationid="download-lo"]'
      ) as HTMLElement;
      expect(downloadButton).toBeInTheDocument();

      fireEvent.click(downloadButton);
      await act(async () => {});

      setDownloadProgress(store, [
        { loId: trainingId, downloadStatus: DownloadStatus.COMPLETED, downloadProgressValue: 100 },
      ]);

      expect(mockAlmAlert).toHaveBeenCalledWith(true, 'alm.download.completed', AlertType.success);
    });

    it('downloadFailed_userInitiated_errorAlertShown', async () => {
      const { container, store } = await renderWithDownloadButton([]);

      const downloadButton = container.querySelector(
        '[data-automationid="download-lo"]'
      ) as HTMLElement;
      fireEvent.click(downloadButton);
      await act(async () => {});

      setDownloadProgress(store, [
        { loId: trainingId, downloadStatus: DownloadStatus.FAILED, downloadProgressValue: 0 },
      ]);

      expect(mockAlmAlert).toHaveBeenCalledWith(true, 'alm.download.failed', AlertType.error);
    });

    it('downloadAlreadyCompleted_notUserInitiated_alertNotShown', async () => {
      // Revisiting a training whose download already completed in a previous
      // session: downloadProgress is COMPLETED from the very first render.
      await renderWithDownloadButton([
        { loId: trainingId, downloadStatus: DownloadStatus.COMPLETED, downloadProgressValue: 100 },
      ]);

      expect(mockAlmAlert).not.toHaveBeenCalled();
    });

    it('downloadProgressChangesExternally_notUserInitiated_alertNotShown', async () => {
      // Someone/something else drives downloadProgress from STARTED to COMPLETED
      // without this component instance ever calling startDownload.
      const { store } = await renderWithDownloadButton([
        { loId: trainingId, downloadStatus: DownloadStatus.STARTED, downloadProgressValue: 40 },
      ]);

      setDownloadProgress(store, [
        { loId: trainingId, downloadStatus: DownloadStatus.COMPLETED, downloadProgressValue: 100 },
      ]);

      expect(mockAlmAlert).not.toHaveBeenCalled();
    });

    it('clicking the download button when the download is already completed → shows the delete-confirmation dialog', async () => {
      const { container } = await renderWithDownloadButton([
        { loId: trainingId, downloadStatus: DownloadStatus.COMPLETED, downloadProgressValue: 100 },
      ]);

      const downloadButton = container.querySelector(
        '[data-automationid="download-lo"]'
      ) as HTMLElement;
      fireEvent.click(downloadButton);
      await act(async () => {});

      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'alm.app.offline.deleteDownload.title',
        'alm.app.offline.deleteDownload.confirmMessage::{"name":"Test Course"}',
        'alm.app.offline.deleteDownload.ok',
        'text.cancel',
        expect.any(Function)
      );
    });

    it('confirming the delete-download dialog → calls deleteDownloadedContentForTraining', async () => {
      // resetMocks:true wipes the module-scope default implementation before every test.
      require('@utils/mobileAppUtils/downloadUtils').deleteDownloadedContentForTraining.mockReturnValue(
        Promise.resolve()
      );
      const { container } = await renderWithDownloadButton([
        { loId: trainingId, downloadStatus: DownloadStatus.COMPLETED, downloadProgressValue: 100 },
      ]);

      const downloadButton = container.querySelector(
        '[data-automationid="download-lo"]'
      ) as HTMLElement;
      fireEvent.click(downloadButton);
      await act(async () => {});

      const confirmCallback = mockConfirmationAlert.mock.calls[0][4];
      await act(async () => {
        confirmCallback();
      });

      const downloadUtils = require('@utils/mobileAppUtils/downloadUtils');
      expect(downloadUtils.deleteDownloadedContentForTraining).toHaveBeenCalled();
    });
  });

  describe('Supplementary resources', () => {
    it('rendersLinkIconForExternalAndDownloadIconForLocalResources', () => {
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue({ id: 'e1', state: 'STARTED' });

      const training = makeTraining({
        supplementaryResources: [
          { name: 'External Doc', isExternalUrl: true, location: 'http://ext.com', id: 'r1' },
          { name: 'Local Doc', isExternalUrl: false, location: 'local.pdf', id: 'r2' },
        ],
      });

      renderComponent({ training });

      expect(document.querySelector('[data-automationid="External Doc"]')).not.toBeNull();
      expect(document.querySelector('[data-automationid="Local Doc"]')).not.toBeNull();
    });
  });

  describe('Recommendations / job-aids / alternate-languages / native-extensions / instance-configuration sections', () => {
    describe('Job aids (showJobAidsForLO)', () => {
      it('course with supplementary LOs → shows the job-aids section', () => {
        const { container } = renderComponent({
          training: makeTraining({ supplementaryLOs: [{ id: 'jobaid-1' }] }),
        });
        expect(screen.getByText('alm.training.jobAid')).toBeInTheDocument();
        expect(container.querySelector('[data-id="job-aids"]')).toHaveTextContent(
          'alm.training.jobAid'
        );
      });

      it('learning program with a sub-LO that has its own supplementaryLOs → shows the job-aids section', () => {
        renderComponent({
          training: makeTraining({ loType: 'learningProgram', subLOs: [{ supplementaryLOs: [] }] }),
        });
        expect(screen.getByText('alm.training.jobAid')).toBeInTheDocument();
      });

      it('course with no supplementary LOs → hides the job-aids section', () => {
        renderComponent({ training: makeTraining({ supplementaryLOs: [] }) });
        expect(screen.queryByText('alm.training.jobAid')).not.toBeInTheDocument();
      });
    });

    describe('Supplementary resources render-gate (showLOResources)', () => {
      it('no supplementary resources → hides the resources section entirely', () => {
        renderComponent({ training: makeTraining({ supplementaryResources: [] }) });
        expect(screen.queryByText('Resources')).not.toBeInTheDocument();
      });
    });

    describe('Alternate languages (showAlternateLanguages)', () => {
      it('alternateLanguages resolves to a non-empty list → shows each language', async () => {
        const { container } = renderComponent({
          alternateLanguages: Promise.resolve(['English', 'Spanish']),
        });
        await act(async () => {});

        expect(
          document.querySelector('[data-automationid="alternate-languages-available"]')
        ).toBeInTheDocument();
        expect(container.querySelector('[data-id="alternate-languages"]')).toHaveTextContent(
          'Spanish'
        );
        expect(screen.getByText('English')).toBeInTheDocument();
        expect(screen.getByText('Spanish')).toBeInTheDocument();
      });

      it('alternateLanguages resolves empty (default) → hides the section', async () => {
        renderComponent();
        await act(async () => {});

        expect(
          document.querySelector('[data-automationid="alternate-languages-available"]')
        ).toBeNull();
      });
    });

    describe('Native extensions (showNativeExtensions)', () => {
      it('an allowed overview extension is available → shows its label', async () => {
        const nativeExt = require('@utils/native-extensibility');
        nativeExt.getExtension.mockReturnValue({ localizedMetadata: [{ label: 'My Extension' }] });
        mockIsExtensionAllowed.mockReturnValue(true);

        const { container } = renderComponent();
        await act(async () => {});

        expect(screen.getByText('My Extension')).toBeInTheDocument();
        expect(container.querySelector('[data-id="native-extensions"]')).toHaveTextContent(
          'My Extension'
        );
      });

      it('no allowed overview extension (default) → hides the native-extensions section', async () => {
        renderComponent();
        await act(async () => {});

        expect(screen.queryByText('alm.extension.overview.other.details')).not.toBeInTheDocument();
      });
    });

    describe('Post-enrollment module launch (enrollViaModuleClick)', () => {
      const popupState = {
        id: 'course1',
        moduleId: 'course1_inst_mod_0',
        instanceId: 'instance1',
        isMultienrolled: false,
        isAutoPlay: true,
        launchMode: 'POPUP',
        internalResourceId: '1635138',
        moduleType: 'Elearning',
      };

      beforeEach(() => {
        const overview = require('@utils/overview');
        overview.checkIsEnrolled.mockReturnValue(true);
      });

      it('popupMode_afterEnrollment_opensPopupAndSkipsPlayer', async () => {
        const mockLaunchPlayerHandler = jest.fn();
        mockLaunchModuleInPopup.mockReturnValue(true);

        renderComponent({
          enrollViaModuleClick: popupState,
          launchPlayerHandler: mockLaunchPlayerHandler,
          enrollmentHandler: jest.fn(() => Promise.resolve({ id: 'enrollment1' })),
          isCourseEnrollable: true,
        });
        await act(async () => {});

        expect(mockLaunchModuleInPopup).toHaveBeenCalledWith({
          internalResourceId: '1635138',
          courseId: 'course1',
          instanceId: 'instance1',
          moduleId: 'course1_inst_mod_0',
          moduleType: 'Elearning',
          userId: 'user123',
          contentLocale: 'en-US',
          usePending: true,
        });
        expect(mockLaunchPlayerHandler).not.toHaveBeenCalled();
      });

      it('popupMode_withoutInternalResourceId_launchesNothing', async () => {
        const mockLaunchPlayerHandler = jest.fn();

        renderComponent({
          enrollViaModuleClick: { ...popupState, internalResourceId: undefined },
          launchPlayerHandler: mockLaunchPlayerHandler,
          enrollmentHandler: jest.fn(() => Promise.resolve({ id: 'enrollment1' })),
          isCourseEnrollable: true,
        });
        await act(async () => {});

        expect(mockLaunchModuleInPopup).not.toHaveBeenCalled();
        expect(mockLaunchPlayerHandler).not.toHaveBeenCalled();
      });

      it('popupMode_skipPlayerLaunch_opensNothing', async () => {
        const mockLaunchPlayerHandler = jest.fn();

        renderComponent({
          enrollViaModuleClick: { ...popupState, skipPlayerLaunch: true },
          launchPlayerHandler: mockLaunchPlayerHandler,
          enrollmentHandler: jest.fn(() => Promise.resolve({ id: 'enrollment1' })),
          isCourseEnrollable: true,
        });
        await act(async () => {});

        expect(mockLaunchModuleInPopup).not.toHaveBeenCalled();
        expect(mockLaunchPlayerHandler).not.toHaveBeenCalled();
      });

      it('popupMode_confirmationDialogShown_popupOpensOnlyOnContinue', async () => {
        const setEnrollViaModuleClick = jest.fn();

        renderComponent({
          enrollViaModuleClick: { ...popupState, isAutoPlay: false },
          setEnrollViaModuleClick,
          launchPlayerHandler: jest.fn(),
          enrollmentHandler: jest.fn(() => Promise.resolve({ id: 'enrollment1' })),
          isCourseEnrollable: true,
        });
        await act(async () => {});

        expect(mockConfirmationAlert).toHaveBeenCalled();
        expect(setEnrollViaModuleClick).toHaveBeenCalledWith([]);
        expect(mockOpenPendingModulePopup).not.toHaveBeenCalled();

        const onContinue = mockConfirmationAlert.mock.calls[0][4];
        await act(async () => {
          onContinue();
        });

        expect(mockOpenPendingModulePopup).toHaveBeenCalledTimes(1);
      });

      it('popupMode_confirmationDialogShown_cancelOpensNoPopup', async () => {
        renderComponent({
          enrollViaModuleClick: { ...popupState, isAutoPlay: false },
          setEnrollViaModuleClick: jest.fn(),
          launchPlayerHandler: jest.fn(),
          enrollmentHandler: jest.fn(() => Promise.resolve({ id: 'enrollment1' })),
          isCourseEnrollable: true,
        });
        await act(async () => {});

        expect(mockConfirmationAlert.mock.calls[0][5]).toBeUndefined();
        expect(mockOpenPendingModulePopup).not.toHaveBeenCalled();
      });

      it.each([
        ['embedMode', { launchMode: 'EMBED' }],
        ['withoutInternalResourceId', { internalResourceId: undefined }],
        ['skipPlayerLaunch', { skipPlayerLaunch: true }],
      ])('%s_confirmationDialogContinue_opensNoPopup', async (_name, override) => {
        renderComponent({
          enrollViaModuleClick: { ...popupState, isAutoPlay: false, ...override },
          setEnrollViaModuleClick: jest.fn(),
          launchPlayerHandler: jest.fn(),
          enrollmentHandler: jest.fn(() => Promise.resolve({ id: 'enrollment1' })),
          isCourseEnrollable: true,
        });
        await act(async () => {});

        const onContinue = mockConfirmationAlert.mock.calls[0][4];
        await act(async () => {
          onContinue();
        });

        expect(mockOpenPendingModulePopup).not.toHaveBeenCalled();
      });

      it('popupMode_enrollmentFails_closesPendingPopup', async () => {
        renderComponent({
          enrollViaModuleClick: popupState,
          launchPlayerHandler: jest.fn(),
          enrollmentHandler: jest.fn(() => Promise.reject(new Error('boom'))),
          isCourseEnrollable: true,
        });
        await act(async () => {});

        expect(mockLaunchModuleInPopup).not.toHaveBeenCalled();
        expect(mockCancelPendingModulePopup).toHaveBeenCalled();
      });

      it('popupMode_enrollmentBlocked_closesPendingPopupAndClearsState', async () => {
        const setEnrollViaModuleClick = jest.fn();

        // Enrolled in another instance, no multi-enrollment or instance switch: the Enroll button is disabled.
        renderComponent({
          training: makeTraining({
            enrollment: {
              id: 'enr1',
              state: 'ENROLLED',
              loInstance: { id: 'instance2', localizedMetadata: [{ name: 'Instance 2' }] },
            },
          }),
          enrollViaModuleClick: { ...popupState, isAutoPlay: true },
          setEnrollViaModuleClick,
          launchPlayerHandler: jest.fn(),
          enrollmentHandler: jest.fn(),
          isCourseEnrollable: true,
        });
        await act(async () => {});

        expect(mockCancelPendingModulePopup).toHaveBeenCalled();
        expect(setEnrollViaModuleClick).toHaveBeenCalledWith([]);
        expect(mockConfirmationAlert).not.toHaveBeenCalled();
        expect(mockLaunchModuleInPopup).not.toHaveBeenCalled();
      });

      it('popupMode_courseEnrollabilityStillLoading_keepsPendingPopupAndState', async () => {
        const setEnrollViaModuleClick = jest.fn();

        renderComponent({
          enrollViaModuleClick: { ...popupState, isAutoPlay: true },
          setEnrollViaModuleClick,
          launchPlayerHandler: jest.fn(),
          enrollmentHandler: jest.fn(),
          isCourseEnrollable: false,
        });
        await act(async () => {});

        expect(mockCancelPendingModulePopup).not.toHaveBeenCalled();
        expect(setEnrollViaModuleClick).not.toHaveBeenCalled();
      });

      describe('further confirmation dialogs after Continue', () => {
        // Real state so the first dialog appears once, as in the app where the module click is cleared.
        const StatefulMetaData = ({ initial, ...props }: any) => {
          const [enrollViaModuleClick, setEnrollViaModuleClick] = React.useState(initial);
          return (
            <PrimeTrainingPageMetaData
              {...defaultProps}
              {...props}
              enrollViaModuleClick={enrollViaModuleClick}
              setEnrollViaModuleClick={setEnrollViaModuleClick}
            />
          );
        };

        const renderAndContinue = async (props: any = {}, initial: any = {}) => {
          render(
            <Provider store={mockStore}>
              <IntlProvider locale="en-US">
                <StatefulMetaData
                  initial={{ ...popupState, isAutoPlay: false, ...initial }}
                  launchPlayerHandler={jest.fn()}
                  enrollmentHandler={jest.fn(() => Promise.resolve({ id: 'enrollment1' }))}
                  isCourseEnrollable={true}
                  {...props}
                />
              </IntlProvider>
            </Provider>
          );
          await act(async () => {});
          expect(mockConfirmationAlert).toHaveBeenCalledTimes(1);
          await act(async () => {
            mockConfirmationAlert.mock.calls[0][4]();
          });
        };

        const enrolledElsewhere = {
          id: 'enr1',
          state: 'ENROLLED',
          progressPercent: 10,
          loInstance: { id: 'instance2', localizedMetadata: [{ name: 'Instance 2' }] },
        };

        const SessionConflictDialog = () =>
          require('@components/SessionConflict/SessionConflictDialog').default;

        it('sessionConflict_popupClosedForDialogAndReopenedOnItsEnrollClick', async () => {
          require('@utils/hooks').getConflictingSessions.mockResolvedValue([{ id: 's1' }]);

          await renderAndContinue();

          expect(mockOpenPendingModulePopup).toHaveBeenCalledTimes(1);
          const { confirmationDialog } = SessionConflictDialog().mock.calls[0][0];
          const onEnroll = jest.fn();
          confirmationDialog('title', 'body', 'enroll', 'cancel', onEnroll);

          expect(mockCancelPendingModulePopup).toHaveBeenCalledTimes(1);
          expect(mockOpenPendingModulePopup).toHaveBeenCalledTimes(1);

          mockConfirmationAlert.mock.calls[1][4]();

          expect(mockOpenPendingModulePopup).toHaveBeenCalledTimes(2);
          expect(onEnroll).toHaveBeenCalledTimes(1);
        });

        it('sessionConflict_embedMode_enrollClickOpensNoPopup', async () => {
          require('@utils/hooks').getConflictingSessions.mockResolvedValue([{ id: 's1' }]);

          await renderAndContinue({}, { launchMode: 'EMBED' });

          const { confirmationDialog } = SessionConflictDialog().mock.calls[0][0];
          const onEnroll = jest.fn();
          confirmationDialog('title', 'body', 'enroll', 'cancel', onEnroll);
          mockConfirmationAlert.mock.calls[1][4]();

          expect(mockOpenPendingModulePopup).not.toHaveBeenCalled();
          expect(onEnroll).toHaveBeenCalledTimes(1);
        });

        it('multiEnrollmentDialog_popupClosedForDialogAndReopenedOnConfirm', async () => {
          require('@utils/hooks').hasSingleActiveInstance.mockReturnValue(false);

          await renderAndContinue({
            training: makeTraining({ multienrollmentEnabled: true, enrollment: enrolledElsewhere }),
          });

          expect(mockOpenPendingModulePopup).toHaveBeenCalledTimes(1);
          expect(mockCancelPendingModulePopup).toHaveBeenCalledTimes(1);
          expect(mockConfirmationAlert).toHaveBeenCalledTimes(2);

          await act(async () => {
            mockConfirmationAlert.mock.calls[1][4]();
          });

          expect(mockOpenPendingModulePopup).toHaveBeenCalledTimes(2);
        });

        it('instanceSwitchDialog_popupClosedAndNotReopenedOnConfirm', async () => {
          require('@utils/hooks').hasSingleActiveInstance.mockReturnValue(false);

          await renderAndContinue({
            training: makeTraining({ instanceSwitchEnabled: true, enrollment: enrolledElsewhere }),
          });

          expect(mockCancelPendingModulePopup).toHaveBeenCalledTimes(1);
          expect(mockConfirmationAlert).toHaveBeenCalledTimes(2);

          await act(async () => {
            mockConfirmationAlert.mock.calls[1][4]();
          });

          expect(mockOpenPendingModulePopup).toHaveBeenCalledTimes(1);
        });
      });
    });

    describe('Instance configuration (showInstanceConfiguration)', () => {
      it('multiple active instances (course) → shows the instance-configuration block with the instance name', () => {
        const hooks = require('@utils/hooks');
        hooks.hasSingleActiveInstance.mockReturnValue(false);
        const { container } = renderComponent({
          trainingInstance: makeInstance({ localizedMetadata: [{ name: 'Spring Cohort' }] }),
        });

        expect(document.querySelector('[data-automationid="instance-name"]')).toBeInTheDocument();
        expect(container.querySelector('[data-id="instance-configuration"]')).toHaveTextContent(
          'Spring Cohort'
        );
        expect(screen.getByText('Spring Cohort')).toBeInTheDocument();
      });

      it('a single active instance → hides the instance-configuration block', () => {
        renderComponent();
        expect(document.querySelector('[data-automationid="instance-name"]')).toBeNull();
      });

      it('instance has a locale → getInstanceLanguage resolves the name via account.contentLocales', async () => {
        const hooks = require('@utils/hooks');
        hooks.hasSingleActiveInstance.mockReturnValue(false);
        mockGetALMAccount.mockResolvedValue({
          id: 'account123',
          multiItemCartEnabled: false,
          enableECommerce: false,
          enableOffline: false,
          contentLocales: [{ locale: 'fr-FR', name: 'French' }],
          extensions: [],
        });

        renderComponent({ trainingInstance: makeInstance({ locale: 'fr-FR' }) });
        await act(async () => {});

        expect(screen.getByText('French')).toBeInTheDocument();
      });
    });

    describe('Instance switch / multi-enrollment description (showInstanceContainerDetail)', () => {
      // getEnrollment is a pure derivation over training/trainingInstance — restore it to real
      // (see the "Action memo" describe above) so trainingInstance.enrollment actually drives the
      // local `enrollment` var this function branches on.
      beforeEach(() => {
        require('@utils/hooks').getEnrollment.mockImplementation(
          jest.requireActual('@utils/hooks').getEnrollment
        );
      });

      it('primaryEnrollment on the current instance, instance-switch enabled, not completed → shows the instance-switch description', () => {
        require('@utils/hooks').hasSingleActiveInstance.mockReturnValue(false);
        renderComponent({
          training: makeTraining({
            instanceSwitchEnabled: true,
            enrollment: {
              id: 'e1',
              state: 'ENROLLED',
              progressPercent: 20,
              loInstance: { id: 'instance1' },
            },
          }),
          trainingInstance: makeInstance({
            enrollment: { id: 'e1', state: 'ENROLLED', progressPercent: 20 },
          }),
        });

        expect(
          document.querySelector('[data-automationid="instance-switch-description"]')
        ).toBeInTheDocument();
      });

      it('primaryEnrollment enrolled, multi-enrollment enabled, enroll button not disabled → shows the enrolled multi-enrollment description', () => {
        require('@utils/hooks').hasSingleActiveInstance.mockReturnValue(false);
        renderComponent({
          training: makeTraining({
            multienrollmentEnabled: true,
            enrollment: {
              id: 'e1',
              state: 'ENROLLED',
              progressPercent: 20,
              loInstance: { id: 'instance1' },
            },
          }),
          trainingInstance: makeInstance({
            enrollment: { id: 'e1', state: 'ENROLLED', progressPercent: 20 },
          }),
        });

        expect(
          screen.getByText('alm.multi.enrollment.enrolled.instance.detail')
        ).toBeInTheDocument();
      });
    });

    describe('Continue/Start button dispatch (playerHandler routing)', () => {
      // action===CONTINUE requires enrollment.state===STARTED (or shouldShowContinueButton) and
      // progressPercent!=100 (see the "Action memo" useMemo). getEnrollment is mocked at file
      // scope to return null by default; drive it with a canned STARTED enrollment the same way
      // the "Revisit button disable logic" describe above already does, since we're not
      // exercising getEnrollment's own derivation here.
      afterEach(() => {
        require('@utils/hooks').getEnrollment.mockReset();
        require('@utils/hooks').getEnrollment.mockReturnValue(null);
      });

      it('existing enrollment, single instance, a last-played module resolved → Continue routes into that exact module via launchPlayerForExistingEnrollment', () => {
        const hooks = require('@utils/hooks');
        hooks.getEnrollment.mockReturnValue({ state: 'STARTED', progressPercent: 40 });
        const loUtils = require('@utils/lo-utils');
        // getCourseIdAndInstanceIdFromResourceId is a plain arrow function (not jest.fn()) stubbed
        // to always return empty strings at file scope; restore its real implementation so the
        // resourceId is actually parsed instead of the branch being reached vacuously.
        jest
          .spyOn(loUtils, 'getCourseIdAndInstanceIdFromResourceId')
          .mockImplementation(
            jest.requireActual('@utils/lo-utils').getCourseIdAndInstanceIdFromResourceId
          );
        const launchPlayerHandler = jest.fn();

        renderComponent({
          launchPlayerHandler,
          lastPlayingLoResourceId: 'instance1_res1',
          trainingInstance: makeInstance({
            enrollment: { state: 'STARTED', progressPercent: 40 },
          }),
        });

        fireEvent.click(screen.getByText('alm.overview.button.continue'));

        expect(launchPlayerHandler).toHaveBeenCalledWith({
          id: 'instance1',
          moduleId: 'instance1_res1',
          trainingInstanceId: 'instance1',
          isResetRequired: false,
        });
      });

      it('multi-enrollment-enabled training → Continue routes through the isMultiEnrollmentEnabled branch (moduleId cleared, isMultienrolled flag included)', () => {
        const hooks = require('@utils/hooks');
        hooks.getEnrollment.mockReturnValue({ state: 'STARTED', progressPercent: 40 });
        const launchPlayerHandler = jest.fn();

        renderComponent({
          launchPlayerHandler,
          // A non-empty lastPlayingLoResourceId is set to prove the isMultiEnrollmentEnabled
          // branch is taken *instead of* launchPlayerForExistingEnrollment's last-played-module
          // path above — real code checks isMultiEnrollmentEnabled before that path, and this
          // branch always launches with moduleId: '' regardless of lastPlayingLoResourceId.
          lastPlayingLoResourceId: 'instance1_res1',
          training: makeTraining({ multienrollmentEnabled: true }),
          trainingInstance: makeInstance({
            enrollment: { state: 'STARTED', progressPercent: 40 },
          }),
        });

        fireEvent.click(screen.getByText('alm.overview.button.continue'));

        expect(launchPlayerHandler).toHaveBeenCalledWith({
          id: 'course1',
          moduleId: '',
          trainingInstanceId: 'instance1',
          isMultienrolled: undefined,
          isResetRequired: false,
        });
      });
    });

    describe('Recommendations (isRecommendationAvailable / showRecomendations)', () => {
      it('no products or roles → hides the recommendation container entirely', () => {
        renderComponent({ training: makeTraining({ products: undefined, roles: undefined }) });
        expect(screen.queryByText('alm.lo.recommended.for')).not.toBeInTheDocument();
      });

      it('products present with a level → shows the products card with name and level text', () => {
        const { container } = renderComponent({
          training: makeTraining({
            products: [{ id: 'p1', name: 'Photoshop', levels: ['INTERMEDIATE'] }],
            roles: undefined, // isolate from the default roles:[] (also truthy → would render its own header)
          }),
        });
        expect(screen.getByText('alm.lo.recommended.for')).toBeInTheDocument();
        expect(container.querySelector('[data-id="recommendations"]')).toHaveTextContent(
          'Photoshop'
        );
        // showLevels(products)=true here, so the header renders "alm.lo.products alm.level" —
        // match on the automationid attribute (set to just headerText) instead of full text.
        expect(document.querySelector('[data-automationid="alm.lo.products"]')).toBeInTheDocument();
        expect(screen.getByText('Photoshop')).toBeInTheDocument();
        // getProductOrRoleLevel maps the real INTERMEDIATE constant to its label —
        // proves showLevels()/getProductOrRoleLevel actually ran, not just the name.
        expect(screen.getByText('(Intermediate)')).toBeInTheDocument();
        expect(screen.queryByText('alm.lo.roles')).not.toBeInTheDocument();
      });

      it('roles present without a level → shows the roles card without a level suffix', () => {
        renderComponent({
          training: makeTraining({
            products: undefined,
            roles: [{ id: 'r1', name: 'Designer' }],
          }),
        });
        expect(screen.getByText('alm.lo.roles')).toBeInTheDocument();
        expect(screen.getByText('Designer')).toBeInTheDocument();
        // showLevels() returns false when no role has a `levels` array — no level span rendered.
        expect(screen.queryByText(/^\(.*\)$/)).not.toBeInTheDocument();
        expect(screen.queryByText('alm.lo.products')).not.toBeInTheDocument();
      });

      it('an unrecognized level value falls back to the Beginner label (getProductOrRoleLevel default branch)', () => {
        renderComponent({
          training: makeTraining({
            products: [{ id: 'p2', name: 'Illustrator', levels: ['SOMETHING_ELSE'] }],
          }),
        });
        expect(screen.getByText('(Beginner)')).toBeInTheDocument();
      });
    });
  });

  describe('Delete personalized path', () => {
    it.each([
      ['course', 'someone-else', false, false],
      ['personalizedPath', 'user123', false, false],
      ['personalizedPath', 'someone-else', false, false],
    ])('mobile Preview hides path actions for %s created by %s', (loType, createdByUserId, bookmarkVisible, deleteVisible) => {
      mockUseDeviceTypeContext.mockReturnValue({ isDesktop: false, isTablet: false, isMobile: true });
      renderComponent({
        isPreviewEnabled: true,
        training: makeTraining({ loType, createdByUserId, hasPreview: true }),
      });
      expect(document.querySelector('button[data-automationid="preview"]')).toBeInTheDocument();
      expect(Boolean(document.querySelector('[data-automationid="bookmark"]'))).toBe(bookmarkVisible);
      expect(Boolean(document.querySelector('[data-automationid="delete-path"]'))).toBe(deleteVisible);
      expect(document.querySelector('[data-automationid="share"]')).toBeInTheDocument();
    });

    it.each(['user123', 'someone-else'])(
      'mobilePersonalizedPath_createdBy_%s_doesNotShowBookmark',
      createdByUserId => {
        mockUseDeviceTypeContext.mockReturnValue({
          isDesktop: false,
          isTablet: false,
          isMobile: true,
        });
        renderComponent({
          training: makeTraining({ loType: 'personalizedPath', createdByUserId }),
        });

        expect(document.querySelector('[data-automationid="bookmark"]')).toBeNull();
        expect(document.querySelector('[data-automationid="share"]')).toBeInTheDocument();
        if (createdByUserId === 'user123') {
          expect(document.querySelector('[data-automationid="delete-path"]')).toBeInTheDocument();
        } else {
          expect(document.querySelector('[data-automationid="delete-path"]')).not.toBeInTheDocument();
        }
      }
    );

    // isCreatedByCurrentUser = isPersonalizedPath && training.createdByUserId === user?.id
    // (mocked user.id is 'user123' — see userContextProvider mock above).
    const ownedPathTraining = () =>
      makeTraining({ loType: 'personalizedPath', createdByUserId: 'user123' });

    // almConfirmationAlert (mockConfirmationAlert) is a bare jest.fn(): calling it only
    // records the call, it does not invoke the primary-action callback itself. Grab that
    // callback (5th arg) from the mock's captured call and invoke it directly to simulate
    // the user confirming the dialog.
    const confirmDelete = async () => {
      const primaryAction = mockConfirmationAlert.mock.calls[0][4];
      await act(async () => {
        await primaryAction();
      });
    };

    it('does not render the delete-path button for a personalized path the current user did not create', () => {
      const training = makeTraining({
        loType: 'personalizedPath',
        createdByUserId: 'someone-else',
      });
      renderComponent({ training, deletePersonalizedPathHandler: jest.fn() });

      expect(document.querySelector('[data-automationid="delete-path"]')).toBeNull();
    });

    it('opens a confirmation dialog with the delete copy when the delete-path button is clicked', () => {
      renderComponent({ training: ownedPathTraining(), deletePersonalizedPathHandler: jest.fn() });

      fireEvent.click(document.querySelector('[data-automationid="delete-path"]')!);

      expect(mockConfirmationAlert).toHaveBeenCalledWith(
        'alm.personalizedPath.delete.confirmation.title',
        'alm.personalizedPath.delete.confirmation.message',
        'alm.personalizedPath.delete.button',
        'alm.overview.cancel',
        expect.any(Function)
      );
    });

    it('deletes the path, shows a success alert, and navigates home after confirming', async () => {
      jest.useFakeTimers();
      const deletePersonalizedPathHandler = jest.fn().mockResolvedValue(undefined);
      renderComponent({ training: ownedPathTraining(), deletePersonalizedPathHandler });

      fireEvent.click(document.querySelector('[data-automationid="delete-path"]')!);
      await confirmDelete();

      expect(deletePersonalizedPathHandler).toHaveBeenCalledWith('course1');
      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'alm.personalizedPath.delete.success',
        AlertType.success
      );
      expect(mockNavigateToHomePage).not.toHaveBeenCalled();

      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(mockNavigateToHomePage).toHaveBeenCalledTimes(1);

      jest.useRealTimers();
    });

    it('shows an error alert and does not navigate when the delete request fails', async () => {
      jest.useFakeTimers();
      const deletePersonalizedPathHandler = jest.fn().mockRejectedValue(new Error('network error'));
      renderComponent({ training: ownedPathTraining(), deletePersonalizedPathHandler });

      fireEvent.click(document.querySelector('[data-automationid="delete-path"]')!);
      await confirmDelete();

      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'alm.personalizedPath.delete.error',
        AlertType.error
      );

      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(mockNavigateToHomePage).not.toHaveBeenCalled();

      jest.useRealTimers();
    });
  });

  describe('Team panel (showTeamPanel)', () => {
    const teamInstance = makeInstance({
      loResources: [{ id: 'resource1', teamBasedActivity: true }],
      team: { id: 'team:1', name: 'Team Falcons', memberNames: ['Clark Kent'] },
    });

    beforeEach(() => {
      mockALMConfig.guest = false;
      require('@utils/overview').checkIsEnrolled.mockReturnValue(true);
    });

    afterEach(() => {
      mockALMConfig.guest = false;
    });

    it('guest_hidesTeamPanel', () => {
      mockIsPrimeUserLoggedIn.mockReturnValue(false);
      mockALMConfig.guest = true;
      renderComponent({ training: makeTraining(), trainingInstance: teamInstance });

      expect(
        document.querySelector('[data-automationid="team-panel-container"]')
      ).not.toBeInTheDocument();
    });

    it('notEnrolled_hidesTeamPanel', () => {
      require('@utils/overview').checkIsEnrolled.mockReturnValue(false);
      renderComponent({ training: makeTraining(), trainingInstance: teamInstance });

      expect(
        document.querySelector('[data-automationid="team-panel-container"]')
      ).not.toBeInTheDocument();
    });

    it('notCourse_hidesTeamPanel', () => {
      // An LP/certification shows the inline banner (PrimeCourseItemContainer) instead.
      renderComponent({
        training: makeTraining({ loType: 'learningProgram' }),
        trainingInstance: teamInstance,
      });

      expect(
        document.querySelector('[data-automationid="team-panel-container"]')
      ).not.toBeInTheDocument();
    });

    it('noTeamBasedActivity_hidesTeamPanel', () => {
      renderComponent({
        training: makeTraining(),
        trainingInstance: makeInstance({ loResources: [] }),
      });

      expect(
        document.querySelector('[data-automationid="team-panel-container"]')
      ).not.toBeInTheDocument();
    });

    it('guestFalse_enrolled_courseWithTeamActivity_showsTeamPanel', () => {
      renderComponent({ training: makeTraining(), trainingInstance: teamInstance });

      expect(
        document.querySelector('[data-automationid="team-panel-container"]')
      ).toBeInTheDocument();
      expect(
        document.querySelector('[data-automationid="team-panel-team-name"]')?.textContent
      ).toBe('Team Falcons');
    });
  });

  describe('Instance-switch-blocked message instance name fallback', () => {
    beforeEach(() => {
      const hooks = require('@utils/hooks');
      hooks.checkIfEntityIsValid.mockReturnValue(true);
      hooks.hasSingleActiveInstance.mockReturnValue(false);
    });

    it('primaryEnrollmentInstanceHasNoLocalizedName_fallsBackToTrainingName', () => {
      // getPreferredLocalizedMetadata(primaryEnrollment?.loInstance?.localizedMetadata, ...)
      // resolves to nothing here (no matching locale) -> must fall back to the training's
      // own name rather than a hardcoded placeholder like "Instance name 1".
      const training = makeTraining({
        instanceSwitchEnabled: true,
        instances: [
          makeInstance({ id: 'instance1' }),
          makeInstance({ id: 'instance2', localizedMetadata: [] }),
        ],
        enrollment: {
          state: 'STARTED',
          loInstance: {
            id: 'instance2',
            localizedMetadata: [],
            loResources: [{ teamBasedActivity: true, submissionState: 'APPROVED' }],
          },
        },
      });

      renderComponent({ training, trainingInstance: makeInstance({ id: 'instance1' }) });

      expect(
        document.querySelector('[data-automationid="team-instance-switch-blocked"]')?.textContent
      ).toContain('Test Course');
    });
  });
});
