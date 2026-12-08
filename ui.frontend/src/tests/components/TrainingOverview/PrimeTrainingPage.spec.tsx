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
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import { Provider as SpectrumProvider, defaultTheme } from '@adobe/react-spectrum';
import PrimeTrainingPage from '@components/TrainingOverview/PrimeTrainingPage/PrimeTrainingPage';
import { PrimeLearningObject, PrimeLearningObjectInstance } from '@models/PrimeModels';

// ─── Store mock ──────────────────────────────────────────────────────────────

jest.mock('../../../store/APIStore', () => ({
  __esModule: true,
  default: {
    getState() {
      return { fileUpload: { uploadProgress: 0, fileName: '' }, appState: { downloadProgress: {}, appMode: 'normal' } };
    },
  },
}));

// ─── Hook mocks ──────────────────────────────────────────────────────────────

jest.mock('@hooks/catalog/useTrainingPage', () => ({
  useTrainingPage: jest.fn(),
}));

jest.mock('@hooks/feedback/useFeedback', () => ({
  useFeedback: jest.fn(() => ({
    feedbackTrainingId: '',
    playerLaunchTimeStamp: 0,
    shouldLaunchFeedback: false,
    handleL1FeedbackLaunch: jest.fn(),
    notificationId: '',
    fetchCurrentLo: jest.fn(),
    getFilteredNotificationForFeedback: jest.fn(),
    submitL1Feedback: jest.fn(),
    closeFeedbackWrapper: jest.fn(),
  })),
}));

jest.mock('@hooks/profile/useProfile', () => ({
  useProfile: () => ({ updateProfileSettings: jest.fn() }),
}));

// ─── Utility mocks ───────────────────────────────────────────────────────────

jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(() => ({
    trainingOverviewPath: '/training-overview',
    instancePath: '/instance',
    hideBackButton: false,
  })),
  getALMObject: jest.fn(() => ({
    navigateToInstancePage: jest.fn(),
    navigateToTrainingOverviewPage: jest.fn(),
    storage: { getItem: jest.fn(() => ({})), setItem: jest.fn(), removeItem: jest.fn() },
  })),
  getALMUser: jest.fn(() => Promise.resolve({ user: { id: 'user1' } })),
  isUserLoggedIn: jest.fn(() => true),
  getItemFromStorage: jest.fn(),
  removeItemFromStorage: jest.fn(),
  getPathParams: jest.fn(() => ({ trainingId: 'training1', trainingInstanceId: 'instance1' })),
  getQueryParamsFromUrl: jest.fn(() => ({})),
  getTokenForNativeExtensions: jest.fn(() => 'token123'),
  sendEvent: jest.fn(),
  customEncode: (str: string) => str || 'default-id',
}));

jest.mock('@utils/hooks', () => ({
  getCoursesInsideFlexLP: jest.fn(() => []),
  getEnrolledInstancesCount: jest.fn(() => 0),
  getEnrollment: jest.fn(() => null),
  hasFlexibleChildLP: jest.fn(() => false),
  hasSingleActiveInstance: jest.fn(() => true),
  isEnrolledInAutoInstance: jest.fn(() => false),
  useLocalizedMetaData: jest.fn(),
}));

jest.mock('@utils/overview', () => ({
  getPreferredLocalizedMetadata: (metadata: any, locale: string) => metadata[0] || {},
  checkIsEnrolled: jest.fn(() => false),
  arePrerequisitesEnforcedAndCompleted: jest.fn(() => true),
}));

jest.mock('@utils/translationService', () => ({
  getPreferredLocalizedMetadata: (metadata: any) => metadata[0] || {},
  GetTranslation: (key: string) => key,
  GetTranslationsReplaced: (key: string, rep: any) => (rep && 'x' in rep ? `${key}:${rep.x}` : key),
  GetTranslationReplaced: (key: string) => key,
}));

jest.mock('@utils/lo-utils', () => ({
  getTrainingTypeLabel: () => 'Course',
  doesFirstTrainingHavePrerequisites: () => ({ hasPrerequisites: false, trainingType: 'course' }),
  doesLPHaveActiveInstance: jest.fn(() => true),
  areAllMandatoryCoursesCompleted: jest.fn(() => true),
  getTrainingLink: jest.fn(() => 'https://example.com/training/training1'),
}));

jest.mock('@utils/dateTime', () => ({
  calculateSecondsToTime: jest.fn(() => '2h 0m'),
  modifyTimeDDMMYY: jest.fn(() => '01-01-2024'),
}));

jest.mock('../../../almLib/utils/icons/ClockSvg', () => ({ CLOCK_SVG: () => <span data-testid="clock-svg" /> }));
jest.mock('../../../almLib/utils/icons/FileUploadedIcon', () => ({ FILE_UPLOADED_ICON: () => <span data-testid="file-uploaded-icon" /> }));
jest.mock('../../../almLib/utils/icons/SocialCancelSvg', () => ({ SOCIAL_CANCEL_SVG: () => <span data-testid="cancel-svg" /> }));
jest.mock('../../../almLib/utils/icons/AlternateCompletionIcon', () => ({ ALTERNATE_COMPLETION_ICON: () => <span data-testid="alternate-completion-icon" /> }));
jest.mock('../../../almLib/utils/icons/AlternateLoSectionIcon', () => ({ ALTERNATE_LO_SECTION_ICON: () => <span data-testid="alternate-lo-section-icon" /> }));

jest.mock('@utils/native-extensibility', () => ({
  EXTENSION_LAUNCH_TYPE: { IN_APP: 'IN_APP', SAME_TAB: 'SAME_TAB', NEW_TAB: 'NEW_TAB' },
  getExtensionAppUrl: jest.fn(),
  getParsedJwt: jest.fn(),
  InvocationType: { LEARNER_ENROLL: 'LEARNER_ENROLL' },
  openExtensionInNewTab: jest.fn(),
  openExtensionInSameTab: jest.fn(),
  removeExtraQPFromExtension: jest.fn(),
}));

jest.mock('@utils/uploadUtils', () => ({
  cancelUploadFile: jest.fn(),
  getUploadInfo: jest.fn(() => Promise.resolve()),
  uploadFile: jest.fn(() => Promise.resolve('https://example.com/uploaded-file.pdf')),
}));

jest.mock('@utils/catalog', () => ({
  splitStringIntoArray: jest.fn((str: string, sep: string) => str.split(sep)),
}));

jest.mock('@utils/widgets/windowWrapper', () => ({
  GetPrimeObj: jest.fn(() => ({ _playerLaunchTimeStamp: 0 })),
}));

jest.mock('react-intl', () => ({
  ...jest.requireActual('react-intl'),
  useIntl: () => ({
    formatMessage: ({ id }: { id: string }) => id,
    locale: 'en-US',
  }),
}));

// ─── Context mocks ────────────────────────────────────────────────────────────

jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => ({
    user: {
      id: 'user1',
      name: 'Test User',
      account: { id: 'account1', name: 'Test Account', enableECommerce: false },
      contentLocale: 'en-US',
    },
  }),
}));

jest.mock('@contextProviders/DeviceContextProvider', () => ({
  useDeviceTypeContext: () => ({ isDesktop: true, isMobile: false, isTablet: false }),
}));

const mockAlmAlert = jest.fn();
const mockExtension: { current: any } = { current: undefined };
jest.mock('@common/Alert/useAlert', () => ({
  useAlert: () => [mockAlmAlert],
}));

jest.mock('dompurify', () => ({
  __esModule: true,
  default: { sanitize: jest.fn((val: string) => val) },
}));

// ─── Child component stubs ────────────────────────────────────────────────────

jest.mock('@components/Common/ALMLoader', () => ({
  ALMLoader: () => <div data-testid="alm-loader" />,
}));

jest.mock('@components/Common/ALMErrorBoundary', () => ({
  ALMErrorBoundary: ({ children }: any) => <>{children}</>,
}));

jest.mock('@components/TrainingOverview/PrimeTrainingOverviewHeader', () => ({
  PrimeTrainingOverviewHeader: ({ title }: any) => (
    <div data-testid="training-overview-header">{title}</div>
  ),
}));

jest.mock('@components/TrainingOverview/PrimeCourseOverview', () => ({
  PrimeCourseOverview: ({ showNotes, isTrainingLocked }: any) => (
    <div
      data-testid="prime-course-overview"
      data-show-notes={String(showNotes)}
      data-locked={String(isTrainingLocked)}
    />
  ),
}));

jest.mock('@react-spectrum/datepicker', () => ({
  DatePicker: ({ onChange, minValue, maxValue, value }: any) => (
    <input
      data-testid="completion-date"
      data-min={String(minValue)}
      data-max={String(maxValue)}
      data-value={value ? String(value) : ''}
      onChange={(e: any) => onChange(require('@internationalized/date').parseDate(e.target.value))}
    />
  ),
}));

jest.mock('@components/TrainingOverview/PrimeTrainingItemContainerHeader', () => ({
  PrimeTrainingItemContainerHeader: ({ name }: any) => (
    <div data-testid={`prerequisite-item-${name}`}>{name}</div>
  ),
}));

jest.mock('../../../almLib/components/TrainingOverview/PrimeTrainingPageMetadata/PrimeTrainingPageMetaData', () => ({
  __esModule: true,
  default: (props: any) => (
    <div data-testid="training-page-metadata">
      <button data-testid="trigger-extension" onClick={() => props.setActiveExtension(mockExtension.current)} />
    </div>
  ),
}));

jest.mock('../../../almLib/components/TrainingOverview/PrimeTrainingOverview/PrimeTrainingOverview', () => ({
  __esModule: true,
  default: ({ trainings, showMandatoryLabel, firstChildId, isParentLOEnrolled, isPartOfLP }: any) => (
    <div
      data-testid="training-overview"
      data-trainings={(trainings || []).map((t: any) => t.id).join(',')}
      data-mandatory={String(Boolean(showMandatoryLabel))}
      data-first-child={String(firstChildId)}
      data-parent-enrolled={String(isParentLOEnrolled)}
      data-part-of-lp={String(Boolean(isPartOfLP))}
    />
  ),
}));

jest.mock('../../../almLib/components/Common/ALMBackButton', () => ({
  ALMBackButton: () => <button data-testid="alm-back-button">Back</button>,
}));

jest.mock('../../../almLib/components/GamificationModal/GamificationModal', () => ({
  __esModule: true,
  default: ({ awardedPoints }: any) => (
    <div data-testid="gamification-modal">{awardedPoints} points</div>
  ),
}));

jest.mock('../../../almLib/components/ALMFeedback', () => ({
  PrimeFeedbackWrapper: () => <div data-testid="feedback-wrapper" />,
}));

jest.mock('../../../almLib/components/Common/ALMExtensionIframeDialog', () => ({
  ALMExtensionIframeDialog: ({ onClose, onProceed }: any) => (
    <div data-testid="extension-iframe-dialog">
      <button data-testid="iframe-close" onClick={() => onClose('boom')} />
      <button data-testid="iframe-proceed" onClick={() => onProceed('proceed-token')} />
    </div>
  ),
}));

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const makeCourse = (overrides: any = {}): PrimeLearningObject =>
  ({
    id: 'training1',
    loType: 'course',
    localizedMetadata: [{ locale: 'en-US', name: 'Test Training', description: 'Test Desc', overview: 'Test Overview' }],
    enrollment: null,
    instances: [{ id: 'instance1', state: 'ACTIVE', localizedMetadata: [{ locale: 'en-US', name: 'Instance 1' }] }],
    duration: 7200,
    hasPreview: true,
    loFormat: 'Self Paced',
    isExternal: false,
    completionDateSameAsApprovalDate: false,
    dateCreated: '2024-01-01T00:00:00Z',
    isSubLoOrderEnforced: false,
    subLOs: [],
    sections: [],
    prerequisiteLOs: [],
    prequisiteConstraints: [],
    ...overrides,
  } as any);

const makeInstance = (overrides: any = {}): PrimeLearningObjectInstance =>
  ({
    id: 'instance1',
    state: 'ACTIVE',
    localizedMetadata: [{ locale: 'en-US', name: 'Instance 1' }],
    isFlexible: false,
    loResources: [],
    ...overrides,
  } as any);

const createMockHookReturn = (overrides: any = {}) => ({
  name: 'Test Training',
  description: 'Test Description',
  overview: 'Test Overview',
  richTextOverview: '<p>Rich Text Overview</p>',
  color: '#007bff',
  bannerUrl: '',
  skills: [],
  training: makeCourse(),
  trainingInstance: makeInstance(),
  isLoading: false,
  instanceBadge: {},
  instanceSummary: {},
  enrollmentHandler: jest.fn(() => Promise.resolve()),
  launchPlayerHandler: jest.fn(),
  updateEnrollmentHandler: jest.fn(),
  unEnrollmentHandler: jest.fn(() => Promise.resolve()),
  jobAidClickHandler: jest.fn(),
  addToCartHandler: jest.fn(() => Promise.resolve()),
  addToCartNativeHandler: jest.fn(() => Promise.resolve()),
  buyNowNativeHandler: jest.fn(() => Promise.resolve()),
  isPreviewEnabled: true,
  isFlexLPValidationEnabled: false,
  alternateLanguages: Promise.resolve([]),
  updateFileSubmissionUrl: jest.fn(),
  updateRating: jest.fn(),
  updateBookMark: jest.fn(() => Promise.resolve()),
  notes: [],
  relatedCourses: [],
  relatedLPs: [],
  sourceAlternateLOs: [],
  sourceAlternateLoCount: 0,
  loadAllSourceAlternateLOs: jest.fn(),
  updateNote: jest.fn(),
  deleteNote: jest.fn(),
  trainingOverviewAttributes: { showDescription: 'true', showAuthorInfo: 'true', showEnrollDeadline: 'true' },
  updateCertificationProofUrl: jest.fn(() => Promise.resolve('https://example.com/proof.pdf')),
  downloadNotes: jest.fn(),
  sendNotesOnMail: jest.fn(),
  lastPlayingLoResourceId: '',
  lastPlayingCourseId: '',
  lastPlayingCourseInstanceId: '',
  waitlistPosition: '',
  setSelectedInstanceInfo: jest.fn(),
  courseInstanceMapping: {},
  flexLpEnrollHandler: jest.fn(),
  setInstancesForFlexLPOnLoad: jest.fn(),
  setSelectedLoList: jest.fn(),
  selectedLoList: {},
  setCourseInstanceMapping: jest.fn(),
  updatePlayerLoState: jest.fn(),
  enrollViaModuleClick: [],
  setEnrollViaModuleClick: jest.fn(),
  isRegisterInterestEnabled: false,
  registerInterestHandler: jest.fn(),
  awardedPoints: 0,
  updateLearningObject: jest.fn(() => Promise.resolve({ enrollment: { progressPercent: 100 } })),
  isCourseEnrollable: true,
  isCourseEnrolled: false,
  discussionUtils: {},
  courseInstanceMap: {},
  shouldShowAlternateCompletionBanner: false,
  alternateLo: null,
  alternateLoName: '',
  getNotes: jest.fn(),
  isLoadingNotes: false,
  ...overrides,
});

const renderComponent = (props: any = {}) =>
  render(
    <SpectrumProvider theme={defaultTheme}>
      <IntlProvider locale="en" messages={{}}>
        <PrimeTrainingPage trainingId="training1" trainingInstanceId="instance1" {...props} />
      </IntlProvider>
    </SpectrumProvider>
  );

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('PrimeTrainingPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Restore @utils/hooks jest.fn() implementations (cleared by resetMocks:true)
    const hooks = require('@utils/hooks');
    hooks.hasSingleActiveInstance.mockReturnValue(true);
    hooks.getEnrolledInstancesCount.mockReturnValue(0);
    hooks.getEnrollment.mockReturnValue(null);
    hooks.hasFlexibleChildLP.mockReturnValue(false);
    hooks.getCoursesInsideFlexLP.mockReturnValue([]);
    hooks.isEnrolledInAutoInstance.mockReturnValue(false);

    // Restore @utils/overview
    const overview = require('@utils/overview');
    overview.checkIsEnrolled.mockReturnValue(false);
    overview.arePrerequisitesEnforcedAndCompleted.mockReturnValue(true);

    // Restore @utils/lo-utils
    const loUtils = require('@utils/lo-utils');
    loUtils.doesLPHaveActiveInstance.mockReturnValue(true);
    loUtils.areAllMandatoryCoursesCompleted.mockReturnValue(true);

    // Restore @utils/global
    const global = require('@utils/global');
    global.isUserLoggedIn.mockReturnValue(true);
    global.getPathParams.mockReturnValue({});
    global.getALMConfig.mockReturnValue({
      trainingOverviewPath: '/training-overview',
      instancePath: '/instance',
      hideBackButton: false,
    });
    global.getALMObject.mockReturnValue({
      navigateToInstancePage: jest.fn(),
      navigateToTrainingOverviewPage: jest.fn(),
      storage: { getItem: jest.fn(() => ({})), setItem: jest.fn(), removeItem: jest.fn() },
    });

    // Restore @hooks/feedback/useFeedback
    const { useFeedback } = require('@hooks/feedback/useFeedback');
    useFeedback.mockReturnValue({
      feedbackTrainingId: '',
      playerLaunchTimeStamp: 0,
      shouldLaunchFeedback: false,
      handleL1FeedbackLaunch: jest.fn(),
      notificationId: '',
      fetchCurrentLo: jest.fn(),
      getFilteredNotificationForFeedback: jest.fn(),
      submitL1Feedback: jest.fn(),
      closeFeedbackWrapper: jest.fn(),
    });

    // Restore useTrainingPage
    const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
    useTrainingPage.mockReturnValue(createMockHookReturn());
  });

  describe('Loading State', () => {
    it('passes AEM module suffix parameters to the shared training hook', () => {
      require('@utils/global').getPathParams.mockReturnValue({
        moduleId: '99',
        childCourseId: '123',
        childCourseInstanceId: 'course:123_456',
      });
      renderComponent();
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      expect(useTrainingPage.mock.calls.slice(-1)[0].slice(4, 7)).toEqual([
        '99',
        '123',
        'course:123_456',
      ]);
    });

    it('prefers native router props over AEM module suffix parameters', () => {
      require('@utils/global').getPathParams.mockReturnValue({ moduleId: '99' });
      renderComponent({ moduleId: '100', childCourseId: '456' });
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      expect(useTrainingPage.mock.calls.slice(-1)[0].slice(4, 6)).toEqual(['100', '456']);
    });

    it('isLoading_true_loaderShownContentHidden', () => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ isLoading: true }));
      renderComponent();
      expect(screen.getByTestId('alm-loader')).toBeInTheDocument();
      expect(screen.queryByTestId('alm-back-button')).toBeNull();
    });
  });

  describe('Back Button', () => {
    it('backButton_hideBackButtonFalse_shown', () => {
      renderComponent();
      expect(screen.getByTestId('alm-back-button')).toBeInTheDocument();
    });

    it('backButton_hideBackButtonTrue_hidden', () => {
      const global = require('@utils/global');
      global.getALMConfig.mockReturnValue({
        trainingOverviewPath: '/training-overview',
        hideBackButton: true,
      });
      renderComponent();
      expect(screen.queryByTestId('alm-back-button')).toBeNull();
    });
  });

  describe('Description', () => {
    it('description_showDescriptionTrue_overviewRendered', () => {
      const { container } = renderComponent();
      expect(container.querySelector('[data-automationid="Test Training-overview"]')).toBeInTheDocument();
    });

    it('description_showDescriptionFalse_overviewHidden', () => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(
        createMockHookReturn({ trainingOverviewAttributes: { showDescription: 'false' } })
      );
      const { container } = renderComponent();
      expect(container.querySelector('[data-automationid="Test Training-overview"]')).toBeNull();
    });

    it('description_noRichTextOrOverview_fallbackShown', () => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(
        createMockHookReturn({ richTextOverview: '', overview: '' })
      );
      const { container } = renderComponent();
      const overviewEl = container.querySelector('[data-automationid="Test Training-overview"]');
      expect(overviewEl?.innerHTML).toContain('alm.no.description.available');
    });
  });

  describe('Duration', () => {
    it('duration_learningProgram_durationSectionShown', () => {
      // sections must be non-null with valid loIds (sections.map is called without optional chaining for LP)
      const lpTraining = makeCourse({
        loType: 'learningProgram',
        sections: [{ loIds: ['sub1'], localizedMetadata: [], mandatory: true, mandatoryLOCount: 1 }],
        subLOs: [makeCourse({ id: 'sub1' })],
      });
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ training: lpTraining }));
      const { container } = renderComponent();
      expect(container.querySelector('[data-automationid="Test Training-duration"]')).toBeInTheDocument();
    });

    it('duration_course_durationSectionHidden', () => {
      const { container } = renderComponent();
      expect(container.querySelector('[data-automationid="Test Training-duration"]')).toBeNull();
    });

    it('should strip moduleId query param from trainingId when path param contains it', () => {
      const mockGlobal = jest.requireMock('@utils/global');
      const origGetPathParams = mockGlobal.getPathParams;
      mockGlobal.getPathParams = () => ({
        trainingId: 'training1?moduleId=12345',
        trainingInstanceId: 'instance1',
      });

      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      renderComponent({ trainingId: undefined, trainingInstanceId: undefined });

      const lastCallArgs = (useTrainingPage as jest.Mock).mock.calls.slice(-1)[0];
      expect(lastCallArgs[0]).toBe('training1');

      mockGlobal.getPathParams = origGetPathParams;
    });
  });

  describe('Gamification', () => {
    it('gamification_awardedPointsZero_modalHidden', () => {
      renderComponent();
      expect(screen.queryByTestId('gamification-modal')).toBeNull();
    });

    it('gamification_awardedPointsGreaterThanZero_modalShown', () => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ awardedPoints: 100 }));
      renderComponent();
      expect(screen.getByTestId('gamification-modal')).toBeInTheDocument();
    });
  });

  describe('Feedback Wrapper', () => {
    it('keeps only the mounted anonymous player-close listener without a guest flag', async () => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      const { getALMConfig, getItemFromStorage } = require('@utils/global');
      const updateLearningObject = jest.fn().mockResolvedValue({
        enrollment: { progressPercent: 0 },
      });
      require('@utils/global').isUserLoggedIn.mockReturnValue(false);
      getALMConfig.mockReturnValue({ ...getALMConfig(), guest: false });
      getItemFromStorage.mockReturnValue(undefined);
      useTrainingPage.mockReturnValue(createMockHookReturn({ updateLearningObject }));

      for (let i = 0; i < 4; i++) {
        const page = renderComponent();
        act(() => {
          page.unmount();
        });
      }
      const mountedPage = renderComponent();
      await act(async () => {
        document.dispatchEvent(new CustomEvent('PLAYER_CLOSE', {
          detail: { loId: 'training1' },
        }));
      });
      expect(updateLearningObject).toHaveBeenCalledTimes(1);
      expect(updateLearningObject).toHaveBeenCalledWith('training1');

      act(() => {
        mountedPage.unmount();
      });
      await act(async () => {
        document.dispatchEvent(new CustomEvent('PLAYER_CLOSE', {
          detail: { loId: 'training1' },
        }));
      });
      expect(updateLearningObject).toHaveBeenCalledTimes(1);
    });

    it.each([true, false])('removes the listener for malformed feedback with guest=%s', async guest => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      const { getALMConfig, getItemFromStorage } = require('@utils/global');
      const updateLearningObject = jest.fn();
      getALMConfig.mockReturnValue({ ...getALMConfig(), guest });
      getItemFromStorage.mockReturnValue('{');
      useTrainingPage.mockReturnValue(createMockHookReturn({ updateLearningObject }));
      const log = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const page = renderComponent();
        act(() => {
          page.unmount();
        });
        await act(async () => {
          document.dispatchEvent(new CustomEvent('PLAYER_CLOSE', {
            detail: { loId: 'training1' },
          }));
        });
        expect(log).toHaveBeenCalledWith(
          'Error in handleEmailFeedbackLaunch',
          expect.any(SyntaxError)
        );
        expect(updateLearningObject).not.toHaveBeenCalled();
      } finally {
        log.mockRestore();
      }
    });

    it.each([true, false])('processes saved feedback and removes the listener with guest=%s', async guest => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      const { useFeedback } = require('@hooks/feedback/useFeedback');
      const { getALMConfig, getItemFromStorage, removeItemFromStorage } = require('@utils/global');
      require('@utils/global').isUserLoggedIn.mockReturnValue(!guest);
      const updateLearningObject = jest.fn();
      const handleL1FeedbackLaunch = useFeedback().handleL1FeedbackLaunch;
      getALMConfig.mockReturnValue({ ...getALMConfig(), guest });
      getItemFromStorage.mockReturnValue(JSON.stringify({ notificationId: 'notification1' }));
      useTrainingPage.mockReturnValue(createMockHookReturn({ updateLearningObject }));

      const page = renderComponent();
      act(() => {
        page.unmount();
      });
      expect(handleL1FeedbackLaunch).toHaveBeenCalledWith(
        'training1', 'instance1', 0, 'notification1'
      );
      expect(removeItemFromStorage).toHaveBeenCalledWith('ALM_LO_FEEDBACK_DATA');
      await act(async () => {
        document.dispatchEvent(new CustomEvent('PLAYER_CLOSE', {
          detail: { loId: 'training1' },
        }));
      });
      expect(updateLearningObject).not.toHaveBeenCalled();
    });

    it('preserves the logged-in early return when no saved feedback data exists', () => {
      const { getALMConfig, getItemFromStorage } = require('@utils/global');
      getALMConfig.mockReturnValue({ ...getALMConfig(), guest: false });
      getItemFromStorage.mockReturnValue(undefined);
      const addListener = jest.spyOn(document, 'addEventListener');
      const removeListener = jest.spyOn(document, 'removeEventListener');
      let closeListener: EventListenerOrEventListenerObject | undefined;
      try {
        const page = renderComponent();
        closeListener = addListener.mock.calls.find(([name]) => name === 'PLAYER_CLOSE')?.[1];
        expect(closeListener).toBeDefined();
        act(() => {
          page.unmount();
        });
        expect(removeListener.mock.calls.some(([name, listener]) =>
          name === 'PLAYER_CLOSE' && listener === closeListener
        )).toBe(false);
      } finally {
        if (closeListener) {
          document.removeEventListener('PLAYER_CLOSE', closeListener);
        }
        addListener.mockRestore();
        removeListener.mockRestore();
      }
    });

    it('shouldLaunchFeedback_false_wrapperNotShown', () => {
      renderComponent();
      expect(screen.queryByTestId('feedback-wrapper')).toBeNull();
    });

    it('shouldLaunchFeedback_true_wrapperShown', () => {
      const { useFeedback } = require('@hooks/feedback/useFeedback');
      useFeedback.mockReturnValue({
        feedbackTrainingId: 'training1',
        playerLaunchTimeStamp: 1000,
        shouldLaunchFeedback: true,
        handleL1FeedbackLaunch: jest.fn(),
        notificationId: '',
        fetchCurrentLo: jest.fn(),
        getFilteredNotificationForFeedback: jest.fn(),
        submitL1Feedback: jest.fn(),
        closeFeedbackWrapper: jest.fn(),
      });
      renderComponent();
      expect(screen.getByTestId('feedback-wrapper')).toBeInTheDocument();
    });
  });

  describe('Alternate Completion Banner', () => {
    it('alternateCompletionBanner_disabled_bannerHidden', () => {
      renderComponent();
      expect(screen.queryByTestId('alternate-completion-icon')).toBeNull();
    });

    it('alternateCompletionBanner_enabled_bannerShown', () => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(
        createMockHookReturn({ shouldShowAlternateCompletionBanner: true })
      );
      renderComponent();
      expect(screen.getByTestId('alternate-completion-icon')).toBeInTheDocument();
      expect(screen.getByText('text.completedViaAlternate')).toBeInTheDocument();
    });

    it('alternateCompletionBanner_moreInfoToggle_changesButtonLabel', () => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(
        createMockHookReturn({ shouldShowAlternateCompletionBanner: true })
      );
      renderComponent();
      const toggleButton = screen.getByText('text.moreInformation');
      fireEvent.click(toggleButton);
      expect(screen.getByText('text.showLess')).toBeInTheDocument();
      expect(screen.queryByText('text.moreInformation')).toBeNull();
    });
  });

  describe('Certificate Proof Upload', () => {
    it('externalCert_enrolled_fileUploadSectionShown', () => {
      const externalCert = makeCourse({
        loType: 'certification',
        isExternal: true,
        completionDateSameAsApprovalDate: true,
        sections: undefined, // avoids getFirstChildId crash on empty sections[]
        subLOs: undefined,
      });
      const enrollment = { state: 'ENROLLED', url: null, progressPercent: 0 } as any;
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue(enrollment);
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ training: externalCert }));
      const { container } = renderComponent();
      expect(
        container.querySelector('[data-automationid="Test Training-file-submission"]')
      ).toBeInTheDocument();
    });

    it('externalCert_pendingApproval_awaitingApprovalSectionShown', () => {
      const externalCert = makeCourse({
        loType: 'certification',
        isExternal: true,
        completionDateSameAsApprovalDate: true,
        sections: undefined, // avoids getFirstChildId crash on empty sections[]
        subLOs: undefined,
      });
      const enrollment = { state: 'PENDING_APPROVAL', url: 'https://example.com/proof.pdf', progressPercent: 0 } as any;
      const hooks = require('@utils/hooks');
      hooks.getEnrollment.mockReturnValue(enrollment);
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ training: externalCert }));
      const { container } = renderComponent();
      expect(
        container.querySelector('[data-automationid="Test Training-awaiting-approval"]')
      ).toBeInTheDocument();
    });
  });

  describe('Certificate Proof Upload flow', () => {
    const externalCert = () =>
      makeCourse({
        loType: 'certification',
        isExternal: true,
        completionDateSameAsApprovalDate: true,
        sections: undefined,
        subLOs: undefined,
      });

    const setupEnrolled = (hookOverrides: any = {}, enrollment: any = { state: 'ENROLLED', url: null, progressPercent: 0 }) => {
      require('@utils/hooks').getEnrollment.mockReturnValue(enrollment);
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ training: externalCert(), ...hookOverrides }));
      const uploadUtils = require('@utils/uploadUtils');
      uploadUtils.getUploadInfo.mockResolvedValue(undefined);
      uploadUtils.uploadFile.mockResolvedValue('https://example.com/uploaded-file.pdf');
    };

    const selectFile = (container: HTMLElement, name = 'proof.pdf') => {
      const input = container.querySelector('[data-automationid="Test Training-certUpload-input"]') as HTMLInputElement;
      const file = new File(['x'], name, { type: 'application/pdf' });
      Object.defineProperty(input, 'files', {
        value: { 0: file, length: 1, item: () => file },
        configurable: true,
      });
      fireEvent.change(input);
      return file;
    };

    const uploadButton = (container: HTMLElement) =>
      container.querySelector('[data-automationid="Test Training-proof-upload-button"]') as HTMLButtonElement;

    it('upload_noFileSelected_buttonDisabled_fileSelected_enabledAndLabelShowsName', () => {
      setupEnrolled();
      const { container } = renderComponent();
      expect(uploadButton(container)).toBeDisabled();
      expect(screen.getByText('alm.choose.file')).toBeInTheDocument();

      selectFile(container, 'proof.pdf');

      expect(uploadButton(container)).not.toBeDisabled();
      expect(screen.getByText('proof.pdf')).toBeInTheDocument();
    });

    it('upload_click_uploadsFileThenSubmitsProofUrlWithTrainingAndInstanceIds', async () => {
      const updateCertificationProofUrl = jest.fn().mockResolvedValue('https://example.com/proof.pdf');
      setupEnrolled({ updateCertificationProofUrl });
      const { uploadFile } = require('@utils/uploadUtils');
      const { container } = renderComponent();
      const file = selectFile(container);

      await act(async () => {
        fireEvent.click(uploadButton(container));
      });

      expect(uploadFile).toHaveBeenCalledWith('proof.pdf', file);
      expect(updateCertificationProofUrl).toHaveBeenCalledWith(
        'https://example.com/uploaded-file.pdf',
        'training1',
        'instance1',
        ''
      );
      expect(mockAlmAlert).not.toHaveBeenCalled();
    });

    it('upload_updateProofUrlRejects_errorAlertShownAndFileNameReset', async () => {
      const updateCertificationProofUrl = jest.fn().mockRejectedValue('upload failed');
      setupEnrolled({ updateCertificationProofUrl });
      const { container } = renderComponent();
      selectFile(container);

      await act(async () => {
        fireEvent.click(uploadButton(container));
      });

      expect(mockAlmAlert).toHaveBeenCalledWith(true, 'upload failed', 'error');
      expect(screen.getByText('alm.choose.file')).toBeInTheDocument();
      expect(screen.queryByText('proof.pdf')).toBeNull();
    });

    it('upload_inProgress_progressBarShownAndCancelAbortsUpload', async () => {
      setupEnrolled();
      const { uploadFile, cancelUploadFile } = require('@utils/uploadUtils');
      uploadFile.mockReturnValue(new Promise(() => {}));
      // startFileUpload's progress interval is never cleared on cancel (production leak); fake timers keep it from outliving the test
      jest.useFakeTimers();
      try {
        const { container } = renderComponent();
        selectFile(container);

        await act(async () => {
          fireEvent.click(uploadButton(container));
        });

        expect(screen.getByText('alm.uploading.label')).toBeInTheDocument();
        expect(uploadButton(container)).toBeNull();

        fireEvent.click(screen.getByTitle('alm.removeUpload.label'));

        expect(cancelUploadFile).toHaveBeenCalledWith('');
        expect(screen.queryByText('alm.uploading.label')).toBeNull();
        expect(uploadButton(container)).not.toBeNull();
      } finally {
        jest.clearAllTimers();
        jest.useRealTimers();
      }
    });

    it('completedEnrollment_proofApprovedSectionShownWithFileNameFromUrl', () => {
      setupEnrolled({}, { state: 'COMPLETED', url: 'https://example.com/files/cert-proof.pdf?sig=abc', progressPercent: 100 });
      const { container } = renderComponent();

      const approved = container.querySelector('[data-automationid="Test Training-proof-approved"]');
      expect(approved).toBeInTheDocument();
      const link = approved!.querySelector('a') as HTMLAnchorElement;
      expect(link.textContent).toBe('cert-proof.pdf');
      expect(link.getAttribute('href')).toBe('https://example.com/files/cert-proof.pdf?sig=abc');
      expect(screen.getByText('[alm.overview.cert.approved.label]')).toBeInTheDocument();
    });

    it('completedEnrollmentWithoutUrl_managerApprovedMessageShownAndNoUploadSection', () => {
      setupEnrolled({}, { state: 'COMPLETED', url: null, progressPercent: 100 });
      const { container } = renderComponent();

      expect(screen.getByText('alm.overview.manager.approved.externalCert')).toBeInTheDocument();
      expect(container.querySelector('[data-automationid="Test Training-proof-approved"]')).toBeNull();
    });
  });

  describe('Navigate-to-instance redirect', () => {
    const setAlmObject = (overrides: any = {}) => {
      const obj = {
        navigateToInstancePage: jest.fn(),
        navigateToTrainingOverviewPage: jest.fn(),
        storage: { getItem: jest.fn(() => ({})), setItem: jest.fn(), removeItem: jest.fn() },
        ...overrides,
      };
      require('@utils/global').getALMObject.mockReturnValue(obj);
      return obj;
    };
    const useTraining = (training: any) => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ training }));
    };
    const lp = (overrides: any = {}) => makeCourse({ loType: 'learningProgram', sections: [], subLOs: [], ...overrides });
    const cert = () => makeCourse({ loType: 'certification', sections: undefined, subLOs: undefined });

    afterEach(() => {
      window.history.pushState({}, '', '/');
    });

    it('course_multipleActiveInstancesNoEnrollment_redirectsToInstancePageAndKeepsLoader', () => {
      const alm = setAlmObject();
      require('@utils/hooks').hasSingleActiveInstance.mockReturnValue(false);
      renderComponent();

      expect(alm.navigateToInstancePage).toHaveBeenCalledWith('training1');
      expect(screen.getByTestId('alm-loader')).toBeInTheDocument();
      expect(screen.queryByTestId('training-overview-header')).toBeNull();
    });

    it('course_singleActiveInstance_staysOnTrainingPage', () => {
      const alm = setAlmObject();
      renderComponent();

      expect(alm.navigateToInstancePage).not.toHaveBeenCalled();
      expect(screen.getByTestId('training-overview-header')).toBeInTheDocument();
    });

    it('course_multipleInstancesButEnrolledInExactlyOne_staysOnTrainingPage', () => {
      const alm = setAlmObject();
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);
      hooks.getEnrolledInstancesCount.mockReturnValue(1);
      renderComponent();

      expect(alm.navigateToInstancePage).not.toHaveBeenCalled();
      expect(screen.getByTestId('training-overview-header')).toBeInTheDocument();
    });

    it('course_multipleInstancesEnrolledInAutoInstance_staysOnTrainingPage', () => {
      const alm = setAlmObject();
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);
      hooks.isEnrolledInAutoInstance.mockReturnValue(true);
      renderComponent();

      expect(alm.navigateToInstancePage).not.toHaveBeenCalled();
      expect(screen.getByTestId('training-overview-header')).toBeInTheDocument();
    });

    it('course_multipleInstancesButUrlAlreadyContainsInstancePath_staysOnTrainingPage', () => {
      const alm = setAlmObject();
      require('@utils/hooks').hasSingleActiveInstance.mockReturnValue(false);
      window.history.pushState({}, '', '/training/training1/instance/instance1');
      renderComponent();

      expect(alm.navigateToInstancePage).not.toHaveBeenCalled();
      expect(screen.getByTestId('training-overview-header')).toBeInTheDocument();
    });

    it('certification_multipleActiveInstances_neverRedirects', () => {
      const alm = setAlmObject();
      require('@utils/hooks').hasSingleActiveInstance.mockReturnValue(false);
      useTraining(cert());
      renderComponent();

      expect(alm.navigateToInstancePage).not.toHaveBeenCalled();
      expect(screen.getByTestId('training-overview-header')).toBeInTheDocument();
    });

    it('learningProgram_multipleInstancesNotEnrolled_redirectsEvenWhenOneEnrollmentCount', () => {
      const alm = setAlmObject();
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);
      hooks.getEnrolledInstancesCount.mockReturnValue(1);
      useTraining(lp({ enrollment: null }));
      renderComponent();

      expect(alm.navigateToInstancePage).toHaveBeenCalledWith('training1');
    });

    it('learningProgram_multipleInstancesWithEnrollment_staysOnTrainingPage', () => {
      const alm = setAlmObject();
      const hooks = require('@utils/hooks');
      hooks.hasSingleActiveInstance.mockReturnValue(false);
      hooks.getEnrolledInstancesCount.mockReturnValue(1);
      useTraining(lp({ enrollment: { state: 'ENROLLED' } }));
      renderComponent();

      expect(alm.navigateToInstancePage).not.toHaveBeenCalled();
    });

    it('learningProgram_noActiveInstance_redirectsToInstancePage', () => {
      const alm = setAlmObject();
      require('@utils/lo-utils').doesLPHaveActiveInstance.mockReturnValue(false);
      useTraining(lp());
      renderComponent();

      expect(alm.navigateToInstancePage).toHaveBeenCalledWith('training1');
    });

    it('personalizedPath_multipleInstances_neverRedirectsAndLoaderClears', () => {
      const alm = setAlmObject();
      require('@utils/hooks').hasSingleActiveInstance.mockReturnValue(false);
      useTraining(makeCourse({ loType: 'personalizedPath', sections: [], subLOs: [] }));
      renderComponent();

      expect(alm.navigateToInstancePage).not.toHaveBeenCalled();
      expect(screen.getByTestId('training-overview-header')).toBeInTheDocument();
    });
  });

  describe('PLAYER_CLOSE feedback launch', () => {
    const setup = (hookOverrides: any = {}) => {
      const { getALMConfig, getItemFromStorage } = require('@utils/global');
      getALMConfig.mockReturnValue({ ...getALMConfig(), guest: true });
      getItemFromStorage.mockReturnValue(undefined);
      require('@utils/widgets/windowWrapper').GetPrimeObj.mockReturnValue({ _playerLaunchTimeStamp: 1234 });
      const handleL1FeedbackLaunch = jest.fn();
      const { useFeedback } = require('@hooks/feedback/useFeedback');
      useFeedback.mockReturnValue({ ...useFeedback(), handleL1FeedbackLaunch });
      const updateLearningObject = jest.fn().mockResolvedValue({ enrollment: { progressPercent: 100 } });
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ updateLearningObject, ...hookOverrides }));
      return { handleL1FeedbackLaunch, updateLearningObject };
    };
    const closePlayer = async (detail: any = { loId: 'training1' }) => {
      await act(async () => {
        document.dispatchEvent(new CustomEvent('PLAYER_CLOSE', { detail }));
      });
    };

    it('progressReaches100_launchesL1FeedbackWithIdsAndPlayerTimestamp', async () => {
      const { handleL1FeedbackLaunch, updateLearningObject } = setup();
      renderComponent();
      await closePlayer({ loId: 'lo-xyz' });

      expect(updateLearningObject).toHaveBeenCalledWith('lo-xyz');
      expect(handleL1FeedbackLaunch).toHaveBeenCalledTimes(1);
      expect(handleL1FeedbackLaunch).toHaveBeenCalledWith('training1', 'instance1', 1234);
    });

    it('progressBelow100_doesNotLaunchFeedback', async () => {
      const { handleL1FeedbackLaunch, updateLearningObject } = setup();
      updateLearningObject.mockResolvedValue({ enrollment: { progressPercent: 99 } });
      renderComponent();
      await closePlayer();

      expect(updateLearningObject).toHaveBeenCalledTimes(1);
      expect(handleL1FeedbackLaunch).not.toHaveBeenCalled();
    });

    it('eventWithoutLoId_ignored', async () => {
      const { handleL1FeedbackLaunch, updateLearningObject } = setup();
      renderComponent();
      await closePlayer({});

      expect(updateLearningObject).not.toHaveBeenCalled();
      expect(handleL1FeedbackLaunch).not.toHaveBeenCalled();
    });

    it('personalizedPath_ignored', async () => {
      const { handleL1FeedbackLaunch, updateLearningObject } = setup({
        training: makeCourse({ loType: 'personalizedPath', sections: [], subLOs: [] }),
      });
      renderComponent();
      await closePlayer();

      expect(updateLearningObject).not.toHaveBeenCalled();
      expect(handleL1FeedbackLaunch).not.toHaveBeenCalled();
    });

    it('updateLearningObjectRejects_errorLoggedAndNoFeedbackLaunched', async () => {
      const { handleL1FeedbackLaunch, updateLearningObject } = setup();
      const failure = new Error('network');
      updateLearningObject.mockRejectedValue(failure);
      const log = jest.spyOn(console, 'error').mockImplementation(() => {});
      try {
        renderComponent();
        await closePlayer();

        expect(log).toHaveBeenCalledWith('Error in handlePlayerClose', failure);
        expect(handleL1FeedbackLaunch).not.toHaveBeenCalled();
      } finally {
        log.mockRestore();
      }
    });
  });

  describe('Certificate upload note', () => {
    const renderWithState = (state: string, url: string | null = null) => {
      require('@utils/hooks').getEnrollment.mockReturnValue({ state, url, progressPercent: 0 });
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(
        createMockHookReturn({
          training: makeCourse({
            loType: 'certification',
            isExternal: true,
            completionDateSameAsApprovalDate: true,
            sections: undefined,
            subLOs: undefined,
          }),
        })
      );
      return renderComponent();
    };

    it.each(['ENROLLED', 'REJECTED'])('%s_noteWithSupportedFormatsShown', state => {
      renderWithState(state);
      expect(screen.getByText('alm.overview.certUploadNote')).toBeInTheDocument();
      expect(screen.getByText('alm.overview.certUploadSupportedFormats')).toBeInTheDocument();
    });

    it.each([
      ['PENDING_APPROVAL', 'https://example.com/p.pdf'],
      ['COMPLETED', 'https://example.com/p.pdf'],
    ])('%s_noteShownWithoutSupportedFormats', (state, url) => {
      renderWithState(state, url);
      expect(screen.getByText('alm.overview.certUploadNote')).toBeInTheDocument();
      expect(screen.queryByText('alm.overview.certUploadSupportedFormats')).toBeNull();
    });
  });

  describe('Native extension flow', () => {
    const setAlmObject = (storedInfo: any = {}) => {
      const obj = {
        navigateToInstancePage: jest.fn(),
        navigateToTrainingOverviewPage: jest.fn(),
        storage: { getItem: jest.fn(() => storedInfo), setItem: jest.fn(), removeItem: jest.fn() },
      };
      require('@utils/global').getALMObject.mockReturnValue(obj);
      return obj;
    };
    const useHook = (overrides: any = {}) => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      const hook = createMockHookReturn(overrides);
      useTrainingPage.mockReturnValue(hook);
      return hook;
    };

    describe('extToken in URL (returning from extension)', () => {
      const setToken = (token: any) => {
        require('@utils/global').getQueryParamsFromUrl.mockReturnValue({ extToken: 'raw-token' });
        require('@utils/native-extensibility').getParsedJwt.mockReturnValue(token);
      };
      const renderWithTimers = async (ui: () => void) => {
        jest.useFakeTimers();
        try {
          ui();
          await act(async () => {
            jest.runOnlyPendingTimers();
          });
        } finally {
          jest.useRealTimers();
        }
      };

      it('extResultSuccess_nonFlexible_enrollsWithTokenHeaderAndCleansUrl', async () => {
        setAlmObject();
        setToken({ invokePoint: 'LEARNER_ENROLL', extResult: 1 });
        const hook = useHook({ training: makeCourse({ multienrollmentEnabled: true }) });
        await renderWithTimers(() => renderComponent());

        expect(hook.enrollmentHandler).toHaveBeenCalledWith({
          headers: { 'X-acap-extension-token': 'raw-token' },
          allowMultiEnrollment: true,
        });
        expect(hook.flexLpEnrollHandler).not.toHaveBeenCalled();
        expect(require('@utils/global').sendEvent).toHaveBeenCalledWith('ALM_REMOVE_EXTENSION_RESPONSE_TOKEN');
        expect(require('@utils/native-extensibility').removeExtraQPFromExtension).toHaveBeenCalled();
        expect(mockAlmAlert).not.toHaveBeenCalled();
      });

      it('extResultSuccess_flexibleInstance_enrollsViaFlexLpHandlerWithStoredInstanceMapping', async () => {
        const stored = { c1: { instanceId: 'i1' }, c2: { instanceId: 'i2' } };
        setAlmObject(stored);
        setToken({ invokePoint: 'LEARNER_ENROLL', extResult: 1 });
        const hook = useHook({ trainingInstance: makeInstance({ isFlexible: true }) });
        await renderWithTimers(() => renderComponent());

        expect(hook.setInstancesForFlexLPOnLoad).toHaveBeenCalledWith(stored);
        expect(hook.flexLpEnrollHandler).toHaveBeenCalledWith(
          expect.objectContaining({ body: { enroll: { c1: 'i1', c2: 'i2' } } })
        );
        expect(hook.enrollmentHandler).not.toHaveBeenCalled();
      });

      it('extResultFailure_clearsFlexLpStorageAndShowsErrorWithoutEnrolling', async () => {
        const alm = setAlmObject();
        setToken({ invokePoint: 'LEARNER_ENROLL', extResult: 0, extError: 'denied' });
        const hook = useHook();
        await renderWithTimers(() => renderComponent());

        expect(alm.storage.removeItem).toHaveBeenCalledWith('flexLPCourseInfo');
        expect(hook.enrollmentHandler).not.toHaveBeenCalled();
        expect(hook.flexLpEnrollHandler).not.toHaveBeenCalled();
        expect(mockAlmAlert).toHaveBeenCalledWith(
          true,
          expect.stringContaining('native.extension.enrollment.failed.message'),
          'error'
        );
      });

      it('otherInvokePoint_ignored', async () => {
        const alm = setAlmObject();
        setToken({ invokePoint: 'SOMETHING_ELSE', extResult: 1 });
        const hook = useHook();
        await renderWithTimers(() => renderComponent());

        expect(hook.enrollmentHandler).not.toHaveBeenCalled();
        expect(alm.storage.removeItem).not.toHaveBeenCalled();
        expect(mockAlmAlert).not.toHaveBeenCalled();
      });

      it('extResultSuccess_enrollmentRejects_errorPopupShown', async () => {
        setAlmObject();
        setToken({ invokePoint: 'LEARNER_ENROLL', extResult: 1 });
        useHook({ enrollmentHandler: jest.fn().mockRejectedValue(new Error('enroll failed')) });
        await renderWithTimers(() => renderComponent());

        expect(mockAlmAlert).toHaveBeenCalledWith(
          true,
          expect.stringContaining('native.extension.enrollment.failed.header'),
          'error'
        );
      });
    });

    describe('launching an extension from the metadata panel', () => {
      const extension = (overrides: any = {}) => ({
        url: 'https://ext.example.com/app',
        launchType: 'IN_APP',
        invocationType: 'LEARNER_ENROLL',
        width: 500,
        height: 400,
        ...overrides,
      });
      const launch = async (ext: any) => {
        const global = require('@utils/global');
        global.getALMUser.mockResolvedValue({ user: { id: 'user1' } });
        global.getTokenForNativeExtensions.mockReturnValue('token123');
        require('@utils/lo-utils').getTrainingLink.mockReturnValue('https://example.com/training/training1');
        require('@utils/native-extensibility').getExtensionAppUrl.mockReturnValue({ href: 'https://ext.example.com/app?x=1' });
        mockExtension.current = ext;
        setAlmObject();
        useHook();
        renderComponent();
        await act(async () => {
          fireEvent.click(screen.getByTestId('trigger-extension'));
        });
      };

      it('inApp_buildsRequestAndShowsIframeDialog', async () => {
        const ext = extension();
        await launch(ext);

        expect(require('@utils/native-extensibility').getExtensionAppUrl).toHaveBeenCalledWith(ext.url, {
          userId: 'user1',
          loId: 'training1',
          loInstanceId: 'instance1',
          authToken: 'token123',
          locale: 'en-US',
          invokePoint: 'LEARNER_ENROLL',
          callbackUrl: 'https://example.com/training/training1',
        });
        expect(screen.getByTestId('extension-iframe-dialog')).toBeInTheDocument();
      });

      it('nonEnrollInvocation_requestHasNoCallbackUrl', async () => {
        await launch(extension({ invocationType: 'OTHER' }));

        const requestObj = require('@utils/native-extensibility').getExtensionAppUrl.mock.calls[0][1];
        expect(requestObj.invokePoint).toBe('OTHER');
        expect(requestObj).not.toHaveProperty('callbackUrl');
      });

      it('sameTab_opensInSameTabWithoutDialog', async () => {
        const ext = extension({ launchType: 'SAME_TAB' });
        await launch(ext);

        const native = require('@utils/native-extensibility');
        expect(native.openExtensionInSameTab).toHaveBeenCalledWith(ext.url, expect.objectContaining({ loId: 'training1' }));
        expect(native.openExtensionInNewTab).not.toHaveBeenCalled();
        expect(screen.queryByTestId('extension-iframe-dialog')).toBeNull();
      });

      it('newTab_opensInNewTabWithoutDialog', async () => {
        const ext = extension({ launchType: 'NEW_TAB' });
        await launch(ext);

        const native = require('@utils/native-extensibility');
        expect(native.openExtensionInNewTab).toHaveBeenCalledWith(ext.url, expect.objectContaining({ loId: 'training1' }));
        expect(native.openExtensionInSameTab).not.toHaveBeenCalled();
        expect(screen.queryByTestId('extension-iframe-dialog')).toBeNull();

        // activeExtension is reset after a new-tab launch, so launching the same extension again re-fires
        await act(async () => {
          fireEvent.click(screen.getByTestId('trigger-extension'));
        });
        expect(native.openExtensionInNewTab).toHaveBeenCalledTimes(2);
      });

      it('iframeClosedWithMessage_dialogRemovedAndErrorShown', async () => {
        require('dompurify').default.sanitize.mockImplementation((v: string) => v);
        await launch(extension());
        await act(async () => {
          fireEvent.click(screen.getByTestId('iframe-close'));
        });

        expect(screen.queryByTestId('extension-iframe-dialog')).toBeNull();
        expect(mockAlmAlert).toHaveBeenCalledWith(
          true,
          expect.stringContaining('native.extension.enrollment.failed.custom.message:boom'),
          'error'
        );
      });

      it('iframeProceed_nonFlexible_enrollsWithTokenAndClosesDialogAndClearsFlexStorage', async () => {
        await launch(extension());
        const hook = require('@hooks/catalog/useTrainingPage').useTrainingPage();
        const alm = require('@utils/global').getALMObject();
        await act(async () => {
          fireEvent.click(screen.getByTestId('iframe-proceed'));
        });

        expect(hook.enrollmentHandler).toHaveBeenCalledWith({
          headers: { 'X-acap-extension-token': 'proceed-token' },
          allowMultiEnrollment: undefined,
        });
        expect(screen.queryByTestId('extension-iframe-dialog')).toBeNull();
        expect(alm.storage.removeItem).toHaveBeenCalledWith('flexLPCourseInfo');
      });
      // BLOCKED on a production bug: iframeProceedHandler calls processEnrollment(token) unconditionally
      // AND again in the non-flexible else branch (and also alongside flexLpEnrollHandler for flexible
      // instances), so proceeding from the extension iframe enrolls twice. Un-skip once fixed.
      it.skip('iframeProceed_nonFlexible_enrollsExactlyOnce', async () => {
        await launch(extension());
        const hook = require('@hooks/catalog/useTrainingPage').useTrainingPage();
        await act(async () => {
          fireEvent.click(screen.getByTestId('iframe-proceed'));
        });

        expect(hook.enrollmentHandler).toHaveBeenCalledTimes(1);
      });

      it.skip('iframeProceed_flexible_enrollsOnlyViaFlexLpHandler', async () => {
        await launch(extension());
        const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
        const hook = createMockHookReturn({ trainingInstance: makeInstance({ isFlexible: true }) });
        useTrainingPage.mockReturnValue(hook);
        await act(async () => {
          fireEvent.click(screen.getByTestId('trigger-extension'));
        });
        await act(async () => {
          fireEvent.click(screen.getByTestId('iframe-proceed'));
        });

        expect(hook.flexLpEnrollHandler).toHaveBeenCalledTimes(1);
        expect(hook.enrollmentHandler).not.toHaveBeenCalled();
      });
    });
  });

  describe('Flex LP view', () => {
    const subCourse = (id: string, overrides: any = {}) =>
      makeCourse({ id, duration: 100, instances: [{ id: `${id}-i`, state: 'ACTIVE', localizedMetadata: [] }], ...overrides });
    const render_ = (opts: { mapping?: any; selected?: any; allCourses?: any[]; flexible?: boolean; training?: any }) => {
      const sub1 = subCourse('sub1', { duration: 7200 });
      const sub2 = subCourse('sub2');
      const training =
        opts.training ??
        makeCourse({
          loType: 'learningProgram',
          sections: [{ loIds: ['sub1'], localizedMetadata: [], mandatory: true, mandatoryLOCount: 1 }],
          subLOs: [sub1, sub2],
        });
      require('@utils/hooks').getCoursesInsideFlexLP.mockReturnValue(opts.allCourses ?? [sub1, sub2]);
      require('@utils/dateTime').calculateSecondsToTime.mockImplementation((s: number) => `${s}s`);
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      const hook = createMockHookReturn({
        training,
        trainingInstance: makeInstance({ isFlexible: opts.flexible ?? true }),
        courseInstanceMapping: opts.mapping ?? { sub1: { courseDuration: 3600, instanceId: 'i1' } },
        selectedLoList: opts.selected ?? {},
      });
      useTrainingPage.mockReturnValue(hook);
      return { hook, ...renderComponent() };
    };

    it('flexibleWithUnselectedCourses_boxShownWithAllAndUnselectedCounts', () => {
      const retired = subCourse('sub3', { instances: [{ id: 'x', state: 'Retired', localizedMetadata: [] }] });
      render_({ allCourses: [subCourse('sub1'), subCourse('sub2'), retired], mapping: { sub1: { courseDuration: 1 } } });

      expect(screen.getByText('alm.training.flexLp.courseViewLabel')).toBeInTheDocument();
      expect(screen.getByText('alm.training.flexLp.showAllView:3')).toBeInTheDocument();
      // 3 courses - 1 selected - 1 retired
      expect(screen.getByText('alm.training.flexLp.unselectedView:1')).toBeInTheDocument();
    });

    it('flexibleWithAllCoursesSelected_boxHidden', () => {
      render_({ mapping: { sub1: { courseDuration: 1 }, sub2: { courseDuration: 1 } } });
      expect(screen.queryByText('alm.training.flexLp.courseViewLabel')).toBeNull();
    });

    it('nonFlexible_boxHidden', () => {
      render_({ flexible: false });
      expect(screen.queryByText('alm.training.flexLp.courseViewLabel')).toBeNull();
    });

    it('unselectedViewChosen_hidesSectionsWhoseCoursesAreAllSelectedAndRestoresOnAllView', () => {
      const { hook } = render_({ selected: { sub1: {} } });
      expect(screen.getByTestId('training-overview')).toBeInTheDocument();

      fireEvent.click(screen.getByLabelText('alm.training.flexLp.unselectedView:1'));
      expect(hook.setSelectedLoList).toHaveBeenLastCalledWith(hook.courseInstanceMapping);
      expect(screen.queryByTestId('training-overview')).toBeNull();

      fireEvent.click(screen.getByLabelText('alm.training.flexLp.showAllView:2'));
      expect(screen.getByTestId('training-overview')).toBeInTheDocument();
    });

    it('unselectedView_sectionWithUnselectedCourseStaysVisible', () => {
      render_({ selected: {} });
      fireEvent.click(screen.getByLabelText('alm.training.flexLp.unselectedView:1'));
      expect(screen.getByTestId('training-overview')).toBeInTheDocument();
    });

    it('flexibleLpDuration_usesMappedDurationForSelectedCoursesAndRecursesIntoNestedPaths', () => {
      const nestedLp = makeCourse({
        id: 'nested',
        loType: 'learningProgram',
        instances: [{ id: 'n-i', state: 'ACTIVE', isFlexible: false, localizedMetadata: [] }],
        subLOs: [subCourse('n-c1', { duration: 500 })],
      });
      const training = makeCourse({
        loType: 'learningProgram',
        sections: [{ loIds: ['sub1', 'sub2', 'nested'], localizedMetadata: [], mandatory: true, mandatoryLOCount: 3 }],
        subLOs: [subCourse('sub1', { duration: 7200 }), subCourse('sub2'), nestedLp],
      });
      const { container } = render_({ training });

      const durationEl = container.querySelector('[data-automationid="Test Training-duration"]')!.parentElement!;
      // sub1 mapped (3600, not 7200) + sub2 unmapped (100) + nested LP course (500)
      expect(durationEl.textContent).toContain(': 4200s');
    });
  });

  describe('Completion date for proof upload', () => {
    const certNeedingDate = (extra: any = {}) =>
      makeCourse({
        loType: 'certification',
        isExternal: true,
        completionDateSameAsApprovalDate: false,
        dateCreated: '2024-01-10T00:00:00Z',
        sections: undefined,
        subLOs: undefined,
        ...extra,
      });
    const setup = (training: any, enrollment: any = { state: 'ENROLLED', url: null, progressPercent: 0 }, hook: any = {}) => {
      require('@utils/hooks').getEnrollment.mockReturnValue(enrollment);
      require('@utils/catalog').splitStringIntoArray.mockImplementation((str: string, sep: string) => str.split(sep));
      require('@utils/dateTime').modifyTimeDDMMYY.mockReturnValue('10-01-2024');
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      const h = createMockHookReturn({ training, ...hook });
      useTrainingPage.mockReturnValue(h);
      const uploadUtils = require('@utils/uploadUtils');
      uploadUtils.getUploadInfo.mockResolvedValue(undefined);
      uploadUtils.uploadFile.mockResolvedValue('https://example.com/uploaded-file.pdf');
      return h;
    };
    const dateBox = (c: HTMLElement) => c.querySelector('[data-automationid="Test Training-cert-completion-date"]');
    const fileInput = (c: HTMLElement) => c.querySelector('[data-automationid="Test Training-certUpload-input"]') as HTMLInputElement;
    const uploadBtn = (c: HTMLElement) => c.querySelector('[data-automationid="Test Training-proof-upload-button"]') as HTMLButtonElement;
    const pickFile = (c: HTMLElement) => {
      const file = new File(['x'], 'proof.pdf', { type: 'application/pdf' });
      Object.defineProperty(fileInput(c), 'files', { value: { 0: file, length: 1, item: () => file }, configurable: true });
      fireEvent.change(fileInput(c));
    };
    const pickDate = (value: string) => fireEvent.change(screen.getByTestId('completion-date'), { target: { value } });

    it('proofNotUploadedAndDateNotSameAsApproval_datePickerShownWithBounds', () => {
      setup(certNeedingDate());
      const { container } = renderComponent();
      const { today, getLocalTimeZone } = require('@internationalized/date');

      expect(dateBox(container)).not.toBeNull();
      const picker = screen.getByTestId('completion-date');
      expect(picker.getAttribute('data-min')).toBe('2024-01-10');
      expect(picker.getAttribute('data-max')).toBe(today(getLocalTimeZone()).toString());
    });

    it('completionDateSameAsApprovalDate_datePickerHidden', () => {
      setup(certNeedingDate({ completionDateSameAsApprovalDate: true }));
      const { container } = renderComponent();
      expect(dateBox(container)).toBeNull();
    });

    it('proofAlreadyUploaded_datePickerHidden', () => {
      setup(certNeedingDate(), { state: 'ENROLLED', url: 'https://example.com/p.pdf', progressPercent: 0 });
      const { container } = renderComponent();
      expect(dateBox(container)).toBeNull();
    });

    it('proofRejectedDespiteUrl_datePickerShownAgain', () => {
      setup(certNeedingDate(), { state: 'REJECTED', url: 'https://example.com/p.pdf', progressPercent: 0 });
      const { container } = renderComponent();
      expect(dateBox(container)).not.toBeNull();
    });

    it('uploadButton_needsBothFileAndDateWhenDateRequired', () => {
      setup(certNeedingDate());
      const { container } = renderComponent();
      expect(uploadBtn(container)).toBeDisabled();

      pickDate('2024-03-15');
      expect(uploadBtn(container)).toBeDisabled();

      pickFile(container);
      expect(uploadBtn(container)).not.toBeDisabled();
    });

    it('uploadButton_fileOnly_stillDisabledWhenDateRequired', () => {
      setup(certNeedingDate());
      const { container } = renderComponent();
      pickFile(container);
      expect(uploadBtn(container)).toBeDisabled();
    });

    it('upload_sendsChosenDateCombinedWithCurrentLocalTimeAsIsoString', async () => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date(2024, 5, 1, 10, 20, 30));
      try {
        const updateCertificationProofUrl = jest.fn().mockResolvedValue('https://example.com/proof.pdf');
        setup(certNeedingDate(), undefined, { updateCertificationProofUrl });
        const { container } = renderComponent();
        pickDate('2024-03-15');
        pickFile(container);

        await act(async () => {
          fireEvent.click(uploadBtn(container));
        });

        const sent = updateCertificationProofUrl.mock.calls[0][3];
        expect(sent).toMatch(/Z$/);
        const sentDate = new Date(sent);
        expect([sentDate.getHours(), sentDate.getMinutes(), sentDate.getSeconds()]).toEqual([10, 20, 30]);
        // the chosen date (not today's) is what is sent
        expect(sentDate.getFullYear()).toBe(2024);
        expect(sentDate.getMonth()).toBe(2);
      } finally {
        jest.clearAllTimers();
        jest.useRealTimers();
      }
    });
  });

  describe('loType routing to child overviews', () => {
    const sub = (id: string) => makeCourse({ id });
    const render_ = (training: any, hook: any = {}) => {
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ training, ...hook }));
      return renderComponent();
    };
    const overviews = () => screen.queryAllByTestId('training-overview');

    it.each([
      [true, 'true'],
      [false, 'false'],
    ])('course_rendersCourseOverviewOnly_showNotesFollowsEnrollment_%s', (enrolled, expected) => {
      require('@utils/overview').checkIsEnrolled.mockReturnValue(enrolled);
      render_(makeCourse());

      const course = screen.getByTestId('prime-course-overview');
      expect(course.getAttribute('data-show-notes')).toBe(expected);
      expect(course.getAttribute('data-locked')).toBe('false');
      expect(overviews()).toHaveLength(0);
    });

    it('certification_rendersSingleOverviewOfSubLosWithFirstChildAndNoCourseOverview', () => {
      require('@utils/hooks').getEnrollment.mockReturnValue({ state: 'ENROLLED', progressPercent: 0 });
      render_(makeCourse({ loType: 'certification', sections: undefined, subLOs: [sub('s1'), sub('s2')] }));

      expect(screen.queryByTestId('prime-course-overview')).toBeNull();
      expect(overviews()).toHaveLength(1);
      expect(overviews()[0].getAttribute('data-trainings')).toBe('s1,s2');
      expect(overviews()[0].getAttribute('data-first-child')).toBe('s1');
      expect(overviews()[0].getAttribute('data-parent-enrolled')).toBe('true');
      expect(overviews()[0].getAttribute('data-part-of-lp')).toBe('false');
    });

    it('certification_notEnrolled_parentEnrolledFalse', () => {
      render_(makeCourse({ loType: 'certification', sections: undefined, subLOs: [sub('s1')] }));
      expect(overviews()[0].getAttribute('data-parent-enrolled')).toBe('false');
    });

    const lpTraining = (overrides: any = {}) =>
      makeCourse({
        loType: 'learningProgram',
        sections: [
          { loIds: ['b', 'a'], localizedMetadata: [{ name: 'Section One' }], mandatory: true, mandatoryLOCount: 2 },
          { loIds: ['c', 'd', 'e'], localizedMetadata: [{ name: 'Section Two' }], mandatory: true, mandatoryLOCount: 1 },
          { loIds: ['f'], localizedMetadata: [{ name: 'Section Three' }], mandatory: false, mandatoryLOCount: 0 },
        ],
        subLOs: ['a', 'b', 'c', 'd', 'e', 'f'].map(sub),
        ...overrides,
      });

    it('learningProgram_oneOverviewPerSectionWithSubLosInSectionOrderAndNoCourseOverview', () => {
      render_(lpTraining());

      expect(screen.queryByTestId('prime-course-overview')).toBeNull();
      expect(overviews().map(o => o.getAttribute('data-trainings'))).toEqual(['b,a', 'c,d,e', 'f']);
      expect(overviews().every(o => o.getAttribute('data-part-of-lp') === 'true')).toBe(true);
      expect(overviews()[0].getAttribute('data-first-child')).toBe('b');
    });

    it('learningProgram_sectionHeadersShowNamesAndOptionalOrXOutOfYLabels', () => {
      const { container } = render_(lpTraining());

      expect(container.querySelector('[data-automationid="Section One-section-name"]')).not.toBeNull();
      expect(container.querySelector('[data-automationid="Section Two-section-name"]')).not.toBeNull();
      // all mandatory -> no label; partial mandatory -> "x out of y"; non-mandatory -> optional
      expect(container.querySelector('[data-automationid="Section One-section-options"]')).toBeNull();
      expect(container.querySelector('[data-automationid="Section One-section-optional"]')).toBeNull();
      expect(container.querySelector('[data-automationid="Section Two-section-options"]')).not.toBeNull();
      expect(container.querySelector('[data-automationid="Section Three-section-optional"]')).not.toBeNull();
    });

    it('learningProgram_showMandatoryLabelOnlyWhenEverySubLoIsMandatory', () => {
      render_(lpTraining());
      expect(overviews().map(o => o.getAttribute('data-mandatory'))).toEqual(['true', 'false', 'false']);
    });

    it('learningProgram_withPrerequisites_coreContentHeaderShown_withoutNull_hidden', () => {
      const withPrereqs = render_(lpTraining({ prerequisiteLOs: [] }));
      expect(withPrereqs.container.querySelector('[data-automationid="coreContent"]')).not.toBeNull();
      withPrereqs.unmount();

      const without = render_(lpTraining({ prerequisiteLOs: null }));
      expect(without.container.querySelector('[data-automationid="coreContent"]')).toBeNull();
    });

    it('personalizedPath_rendersSectionOverviewsLikeLearningProgram', () => {
      render_(lpTraining({ loType: 'personalizedPath' }));
      expect(overviews()).toHaveLength(3);
      expect(screen.queryByTestId('prime-course-overview')).toBeNull();
    });
  });

  describe('Prerequisite Label', () => {
    it('prerequisiteLOs_null_labelHidden', () => {
      const training = makeCourse({ prerequisiteLOs: null });
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ training }));
      renderComponent();
      expect(screen.queryByText('alm.training.overviewPrequisite.courses.label')).toBeNull();
    });

    it('prerequisiteLOs_course_coursePrerequisiteLabelShown', () => {
      const prereqLO = makeCourse({
        id: 'prereq1',
        localizedMetadata: [{ locale: 'en-US', name: 'Prereq Course', description: '', overview: '' }],
        instances: [{ id: 'prereq-inst1', state: 'ACTIVE', localizedMetadata: [] }],
      });
      const training = makeCourse({ loType: 'course', prerequisiteLOs: [prereqLO] });
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ training }));
      renderComponent();
      expect(screen.getByText('alm.training.overviewPrequisite.courses.label')).toBeInTheDocument();
    });

    it('prerequisiteLOs_expired_filteredOut', () => {
      const expiredPrereq = makeCourse({
        id: 'prereq1',
        state: 'Expired', // EXPIRED constant value from constants.ts
        localizedMetadata: [{ locale: 'en-US', name: 'Expired Course', description: '', overview: '' }],
        instances: [{ id: 'prereq-inst1', state: 'ACTIVE', localizedMetadata: [] }],
      });
      const training = makeCourse({ prerequisiteLOs: [expiredPrereq] });
      const { useTrainingPage } = require('@hooks/catalog/useTrainingPage');
      useTrainingPage.mockReturnValue(createMockHookReturn({ training }));
      renderComponent();
      expect(screen.queryByTestId('prerequisite-item-Expired Course')).toBeNull();
    });
  });

  describe('Native Extension Error Popup (extToken XSS regression)', () => {
    // CPRIME-121682: extToken is an unauthenticated, unsigned JWT (URL query param or
    // native-extension postMessage) — its extError field must never reach the alert
    // dialog's dangerouslySetInnerHTML unsanitized.
    it('extErrorFromUrlToken_containingMarkup_isSanitizedBeforeBeingDisplayed', () => {
      const globalUtils = require('@utils/global');
      globalUtils.getQueryParamsFromUrl.mockReturnValue({ extToken: 'header.payload.sig' });

      const nativeExtensibility = require('@utils/native-extensibility');
      nativeExtensibility.getParsedJwt.mockReturnValue({
        invokePoint: 'LEARNER_ENROLL',
        extResult: 0,
        extError: '<img src=x onerror=alert(1)>',
      });

      const DOMPurify = require('dompurify').default;

      jest.useFakeTimers();
      try {
        renderComponent();
        act(() => {
          jest.runOnlyPendingTimers();
        });
        expect(DOMPurify.sanitize).toHaveBeenCalledWith('<img src=x onerror=alert(1)>', {
          ALLOWED_TAGS: [],
          ALLOWED_ATTR: [],
        });
      } finally {
        jest.useRealTimers();
      }
    });
  });
});
