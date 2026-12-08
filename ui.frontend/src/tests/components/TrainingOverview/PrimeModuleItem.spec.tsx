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
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import '@testing-library/jest-dom';
import PrimeModuleItem from '@components/TrainingOverview/PrimeModuleItem/PrimeModuleItem';
import {
  LearnerAttemptInfo,
  PrimeRubricAssessment,
  PrimeEvaluationResult,
} from '@models/PrimeModels';
import { ELEARNING } from '@utils/constants';

// Module-level mocks — all wrapped so resetMocks:true is neutralized via beforeEach restoration
const mockUseAlert = jest.fn();
const mockUseConfirmationAlert = jest.fn();
const mockUseUserContext = jest.fn();
const mockUseResource = jest.fn();
const mockGetALMObject = jest.fn();
const mockGetALMConfig = jest.fn();
const mockGetEnrollment = jest.fn();
const mockCheckIsEnrolled = jest.fn();
const mockGetPreferredLocalizedMetadata = jest.fn();
const mockGetTranslation = jest.fn();
const mockGetEnrolledInstancesCount = jest.fn();
const mockHasSingleActiveInstance = jest.fn();
const mockArePrereqsEnforcedAndCompleted = jest.fn();
const mockShouldResetAttempt = jest.fn();
const mockExtractTrainingIdNum = jest.fn();
const mockNavigateToLoggedInLO = jest.fn();
const mockLaunchContentUrlInNewWindow = jest.fn();
const mockLaunchModuleInPopup = jest.fn();
const mockOpenPendingModulePopup = jest.fn();
const mockCheckIfLinkedIn = jest.fn();
const mockStoreActionInNonLoggedMode = jest.fn();
const mockDisplayPendingRequirements = jest.fn();
const mockIsReattemptAllowed = jest.fn();
const mockIsRevisitAllowed = jest.fn();
const mockAlmAlert = jest.fn();
const mockIsStructuredLocationEnabled = jest.fn();

jest.mock('@common/Alert/useAlert', () => ({
  useAlert: () => mockUseAlert(),
}));

jest.mock('@common/Alert/useConfirmationAlert', () => ({
  useConfirmationAlert: () => mockUseConfirmationAlert(),
}));

jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => mockUseUserContext(),
}));

// PrimeModuleItem now renders its inline team dialogs through ALMDialog, which reads
// device type (for its default direction/animation) — mock it here the same way
// ALMDialog's own spec file does, so importing it doesn't pull in the unrelated heavy
// utils/catalog -> ESCustomHooks eager-instantiation chain during module resolution.
jest.mock('@contextProviders/DeviceContextProvider', () => ({
  useDeviceTypeContext: () => ({ isDesktop: true, isMobile: false, isTablet: false }),
  DeviceTypeProvider: ({ children }: any) => <>{children}</>,
}));

jest.mock('@utils/hooks', () => ({
  useResource: (loResource: any, locale: string) => mockUseResource(loResource, locale),
  getEnrollment: (training: any, instance: any) => mockGetEnrollment(training, instance),
  getEnrolledInstancesCount: (training: any) => mockGetEnrolledInstancesCount(training),
  hasSingleActiveInstance: (training: any) => mockHasSingleActiveInstance(training),
}));

jest.mock('@utils/global', () => ({
  getALMObject: () => mockGetALMObject(),
  getALMConfig: () => mockGetALMConfig(),
  checkIfLinkedInLearningCourse: (...args: any[]) => mockCheckIfLinkedIn(...args),
  launchContentUrlInNewWindow: (...args: any[]) => mockLaunchContentUrlInNewWindow(...args),
  navigateToLoggedInLO: (...args: any[]) => mockNavigateToLoggedInLO(...args),
  isStructuredLocationEnabled: (...args: any[]) => mockIsStructuredLocationEnabled(...args),
}));

jest.mock('@utils/module-popup', () => ({
  LaunchModuleInPopup: (...args: any[]) => mockLaunchModuleInPopup(...args),
  OpenPendingModulePopup: (...args: any[]) => mockOpenPendingModulePopup(...args),
}));

jest.mock('@utils/overview', () => ({
  checkIsEnrolled: (enrollment: any) => mockCheckIsEnrolled(enrollment),
  arePrerequisitesEnforcedAndCompleted: (...args: any[]) =>
    mockArePrereqsEnforcedAndCompleted(...args),
  storeActionInNonLoggedMode: (...args: any[]) => mockStoreActionInNonLoggedMode(...args),
  notifyParentToCleanModuleParams: jest.fn(),
}));

jest.mock('@utils/translationService', () => ({
  getPreferredLocalizedMetadata: (metadata: any, locale: string) =>
    mockGetPreferredLocalizedMetadata(metadata, locale),
  GetTranslation: (key: string, returnKey?: boolean) => mockGetTranslation(key, returnKey),
  GetTranslationReplaced: (key: string, value: any) => `${key}: ${value}`,
  GetTranslationsReplaced: (key: string, params: any) => `${key}: ${JSON.stringify(params)}`,
  formatMap: {
    Classroom: 'alm.catalog.card.classroom',
    VirtualClassroom: 'alm.catalog.card.virtual.classroom',
    Elearning: 'alm.text.elearning',
    Activity: 'alm.catalog.card.activity',
  },
}));

jest.mock('@utils/uploadUtils', () => ({
  getUploadInfo: jest.fn().mockResolvedValue({}),
  uploadFile: jest.fn().mockResolvedValue('https://example.com/file.pdf'),
  cancelUploadFile: jest.fn(),
}));

jest.mock('@utils/lo-utils', () => ({
  displayPendingRequirements: (...args: any[]) => mockDisplayPendingRequirements(...args),
  extractTrainingIdNum: (...args: any[]) => mockExtractTrainingIdNum(...args),
  isReattemptAllowed: (...args: any[]) => mockIsReattemptAllowed(...args),
  isRevisitAllowed: (...args: any[]) => mockIsRevisitAllowed(...args),
  shouldResetAttempt: (...args: any[]) => mockShouldResetAttempt(...args),
  // Pure boolean gate — inlined rather than jest.requireActual'd, since lo-utils.ts
  // transitively imports ESCustomHooks (which calls getALMConfig at module-eval time),
  // and requireActual would eagerly evaluate that before this file's own
  // mockGetALMConfig const has initialized.
  shouldShowCreditDuration: (account: any, loResource: any) =>
    !!account?.enableCreditDuration && loResource.creditDuration != null,
}));

jest.mock('@utils/dateTime', () => ({
  convertSecondsToHourAndMinsText: jest.fn((s: number) => `${s}s`),
  GetFormattedDate: jest.fn((date: string) => date || '2024-01-01'),
  GetFormattedDateDayFirst: jest.fn((date: string) => date || '2024-01-01'),
}));

jest.mock('@utils/timezoneUtils', () => ({
  formatTimeRangeWithTimezone: () => ({ timeRange: '10:00 AM - 11:00 AM', timezoneDisplay: 'PST' }),
  getUserTimezoneInfo: jest.fn(),
  getFormattedTimezoneDisplay: jest.fn(),
  formatDateWithTimezone: jest.fn((date: string) => date || '2024-01-01'),
  isSameDayInTimezone: jest.fn(() => true),
}));

jest.mock('../../../store/APIStore', () => ({
  __esModule: true,
  default: {
    getState: () => ({ fileUpload: { uploadProgress: 0, fileName: 'test.pdf' } }),
  },
}));

jest.mock('@adobe/react-spectrum', () => ({
  ProgressBar: ({ label, value }: any) => (
    <div data-testid="progress-bar">
      {label}: {value}%
    </div>
  ),
}));

jest.mock('@spectrum-icons/workflow/Asterisk', () => ({
  __esModule: true,
  default: () => <span data-testid="asterisk-icon" />,
}));

jest.mock('@spectrum-icons/workflow/CheckmarkCircle', () => ({
  __esModule: true,
  default: () => <span data-testid="checkmark-icon" />,
}));

jest.mock('@spectrum-icons/workflow/LockClosed', () => ({
  __esModule: true,
  default: () => <span data-testid="lock-icon" />,
}));

jest.mock('@spectrum-icons/workflow/Visibility', () => ({
  __esModule: true,
  default: () => <span data-testid="visibility-icon" />,
}));

jest.mock('@spectrum-icons/workflow/Refresh', () => ({
  __esModule: true,
  default: () => <span data-testid="refresh-icon" />,
}));

jest.mock('@spectrum-icons/workflow/Info', () => ({
  __esModule: true,
  default: () => <span data-testid="info-icon" />,
}));

const makeInlineSvgMock = (testId: string) => () =>
  React.createElement('svg', { 'data-testid': testId });

jest.mock('../../../almLib/utils/icons/ClassroomSvg', () => ({ CLASSROOM_SVG: makeInlineSvgMock('classroom-svg') }));
jest.mock('../../../almLib/utils/icons/VirtualClassroomSvg', () => ({ VIRTUAL_CLASSROOM_SVG: makeInlineSvgMock('vc-svg') }));
jest.mock('../../../almLib/utils/icons/ScormSvg', () => ({ SCORM_SVG: makeInlineSvgMock('scorm-svg') }));
jest.mock('../../../almLib/utils/icons/ActivitySvg', () => ({ ACTIVITY_SVG: makeInlineSvgMock('activity-svg') }));
jest.mock('../../../almLib/utils/icons/ErrorIconSvg', () => ({ ERROR_ICON_SVG: makeInlineSvgMock('error-icon') }));
jest.mock('../../../almLib/utils/icons/SocialCancelSvg', () => ({ SOCIAL_CANCEL_SVG: makeInlineSvgMock('cancel-svg') }));
jest.mock('../../../almLib/utils/icons/CalendarSvg', () => ({ CALENDAR_SVG: makeInlineSvgMock('calendar-svg') }));
jest.mock('../../../almLib/utils/icons/ClockSvg', () => ({ CLOCK_SVG: makeInlineSvgMock('clock-svg') }));
jest.mock('../../../almLib/utils/icons/InstructorSvg', () => ({ INSTRUCTOR_SVG: makeInlineSvgMock('instructor-svg') }));
jest.mock('../../../almLib/utils/icons/VenueSvg', () => ({ VENUE_SVG: makeInlineSvgMock('venue-svg') }));
jest.mock('../../../almLib/utils/icons/SeatsSvg', () => ({ SEATS_SVG: makeInlineSvgMock('seats-svg') }));
jest.mock('../../../almLib/utils/icons/LinkSvg', () => ({ LINK_SVG: makeInlineSvgMock('link-svg') }));
jest.mock('../../../almLib/utils/icons/MovieCameraSvg', () => ({ MOVIE_CAMERA_SVG: makeInlineSvgMock('camera-svg') }));
jest.mock('../../../almLib/utils/icons/TranscriptSvg', () => ({ TRANSCRIPT_SVG: makeInlineSvgMock('transcript-svg') }));
jest.mock('../../../almLib/utils/icons/NoticeIcon', () => ({ NOTICE_ICON: makeInlineSvgMock('notice-icon') }));
jest.mock('../../../almLib/utils/icons/VideoSvg', () => ({ VIDEO_SVG: makeInlineSvgMock('video-svg') }));
jest.mock('../../../almLib/utils/icons/PdfSvg', () => ({ PDF_SVG: makeInlineSvgMock('pdf-svg') }));
jest.mock('../../../almLib/utils/icons/DocSvg', () => ({ DOC_SVG: makeInlineSvgMock('doc-svg') }));
jest.mock('../../../almLib/utils/icons/PptSvg', () => ({ PPT_SVG: makeInlineSvgMock('ppt-svg') }));
jest.mock('../../../almLib/utils/icons/XlsSvg', () => ({ XLS_SVG: makeInlineSvgMock('xls-svg') }));
jest.mock('../../../almLib/utils/icons/AudioSvg', () => ({ AUDIO_SVG: makeInlineSvgMock('audio-svg') }));
jest.mock('../../../almLib/utils/icons/CaptivateSvg', () => ({ CAPTIVATE_SVG: makeInlineSvgMock('captivate-svg') }));
jest.mock('../../../almLib/utils/icons/PresenterSvg', () => ({ PRESENTER_SVG: makeInlineSvgMock('presenter-svg') }));
jest.mock('../../../almLib/utils/icons/QuizSvg', () => ({ QUIZ_SVG: makeInlineSvgMock('quiz-svg') }));
jest.mock('../../../almLib/utils/icons/HtmlSvg', () => ({ HTML_SVG: makeInlineSvgMock('html-svg') }));
jest.mock('../../../almLib/utils/icons/LtiIcon', () => ({ LTI_ICON: makeInlineSvgMock('lti-icon') }));
jest.mock('../../../almLib/utils/icons/ModulePassedIcon', () => ({ MODULE_PASSED_ICON: makeInlineSvgMock('module-passed') }));
jest.mock('../../../almLib/utils/icons/ModuleFailedIcon', () => ({ MODULE_FAILED_ICON: makeInlineSvgMock('module-failed') }));
jest.mock('../../../almLib/utils/icons/ModuleInProgress', () => ({ MODULE_IN_PROGRESS: makeInlineSvgMock('module-progress') }));
jest.mock('../../../almLib/utils/icons/VirtualCoachModuleIcon', () => ({ VIRTUAL_COACH_MODULE_ICON: makeInlineSvgMock('virtual-coach-module-icon') }));

jest.mock('@components/Common/ALMTooltip', () => ({
  ALMTooltip: ({ message }: any) => <span data-testid="tooltip">{message}</span>,
}));

jest.mock('@components/Common/ALMSessionAnalysisLink', () => ({
  ALMSessionAnalysisLink: (props: any) => (
    <div
      data-testid="session-analysis-link"
      data-analysis-launch-url={props.analysisLaunchUrl}
      data-analysis-download-url={props.analysisDownloadUrl}
      data-heading={props.heading}
    />
  ),
}));

// ─── Fixtures ────────────────────────────────────────────────────────────────

const mockTraining = {
  id: 'training-1',
  loType: 'course',
  hasPreview: false,
} as any;

const mockTrainingInstance = { id: 'instance-1', state: 'ACTIVE' } as any;

const mockLoResource = {
  id: 'resource-1',
  launchMode: 'EMBED',
  resourceType: 'Elearning',
  resourceSubType: '',
  loResourceType: 'content',
  mandatory: false,
  previewEnabled: false,
  submissionEnabled: false,
  submissionState: 'PENDING_SUBMISSION',
  submissionUrl: '',
  multipleAttemptEnabled: false,
  hasContentDrivenAttemptTracking: false,
  timeSlot: null,
  localizedMetadata: [{ locale: 'en-US', name: 'Test Module', description: 'Desc', overview: '' }],
} as any;

const mockResource = {
  contentType: 'SCORM2004',
  authorDesiredDuration: 3600,
  desiredDuration: 3600,
  dateStart: null,
  completionDeadline: null,
  instructorNames: ['John Doe'],
  seatLimit: 20,
  location: 'Building A',
  roomLocation: 'Room 101',
  room: null,
  hasQuiz: false,
  allowLaunch: true,
};

const mockUser = {
  id: 'user-1',
  contentLocale: 'en-US',
  account: { id: 'account-1', expireSubmissionDuration: 30, enableLaunchMode: true },
};

const defaultProps = {
  training: mockTraining,
  trainingInstance: mockTrainingInstance,
  launchPlayerHandler: jest.fn(),
  loResource: mockLoResource,
  isPreviewEnabled: false,
  canPlay: true,
  updateFileSubmissionUrl: jest.fn(),
  isPartOfLP: false,
  isParentLOEnrolled: false,
  isRootLOEnrolled: false,
  isRootLoPreviewEnabled: false,
  isParentFlexLP: false,
  parentHasEnforcedPrerequisites: false,
  parentHasSubLoOrderEnforced: false,
  lastPlayingLoResourceId: '',
  setTimeBetweenAttemptEnabled: jest.fn(),
  timeBetweenAttemptEnabled: false,
  updatePlayerLoState: jest.fn(),
  isRootLoCompleted: false,
  setEnrollViaModuleClick: jest.fn(),
};

const renderWithIntl = (ui: React.ReactElement) =>
  render(
    <IntlProvider locale="en" messages={{}}>
      {ui}
    </IntlProvider>
  );

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('PrimeModuleItem', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockGetTranslation.mockImplementation((key: string) =>
      key === 'alm.overview.team.submittedByOn' ? '${name} on ${date}' : key
    );
    mockGetPreferredLocalizedMetadata.mockReturnValue({
      name: 'Test Module',
      description: 'Test Description',
      overview: '',
    });
    mockUseAlert.mockReturnValue([mockAlmAlert]);
    mockUseConfirmationAlert.mockReturnValue([jest.fn()]);
    mockUseUserContext.mockReturnValue({ user: mockUser });
    mockUseResource.mockReturnValue(mockResource);
    mockGetALMObject.mockReturnValue({ isPrimeUserLoggedIn: jest.fn(() => true) });
    mockGetALMConfig.mockReturnValue({ handleLinkedInContentExternally: false, guest: false });
    mockGetEnrollment.mockReturnValue({ state: 'ACTIVE', loResourceGrades: [] });
    mockCheckIsEnrolled.mockReturnValue(true);
    const timezoneUtils = require('@utils/timezoneUtils');
    timezoneUtils.isSameDayInTimezone.mockReturnValue(true);
    timezoneUtils.formatDateWithTimezone.mockImplementation((date: string) => date || '2024-01-01');
    require('@utils/dateTime').GetFormattedDate.mockImplementation(
      (date: string) => date || '2024-01-01'
    );
    require('@utils/dateTime').GetFormattedDateDayFirst.mockImplementation(
      (date: string) => date || '2024-01-01'
    );
    mockGetEnrolledInstancesCount.mockReturnValue(1);
    mockArePrereqsEnforcedAndCompleted.mockReturnValue(true);
    mockShouldResetAttempt.mockReturnValue(false);
    mockExtractTrainingIdNum.mockImplementation((id: string) => id);
    mockCheckIfLinkedIn.mockReturnValue(false);
    mockIsReattemptAllowed.mockReturnValue(true);
    mockIsRevisitAllowed.mockReturnValue(true);
    mockIsStructuredLocationEnabled.mockReturnValue(false);

    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024,
    });
  });

  describe('Module name', () => {
    it('displaysLocalizedName', () => {
      renderWithIntl(<PrimeModuleItem {...defaultProps} />);

      expect(screen.getByText('Test Module')).toBeInTheDocument();
    });
  });

  describe('Mandatory asterisk', () => {
    it('mandatoryModule_asteriskShown', () => {
      renderWithIntl(
        <PrimeModuleItem {...defaultProps} loResource={{ ...mockLoResource, mandatory: true }} />
      );

      expect(screen.getByTestId('asterisk-icon')).toBeInTheDocument();
    });

    it('nonMandatoryModule_asteriskHidden', () => {
      renderWithIntl(<PrimeModuleItem {...defaultProps} />);

      expect(screen.queryByTestId('asterisk-icon')).not.toBeInTheDocument();
    });
  });

  describe('Module type icon', () => {
    it('classroomContentType_showsClassroomIcon', () => {
      mockUseResource.mockReturnValue({ ...mockResource, contentType: 'Classroom' });

      renderWithIntl(<PrimeModuleItem {...defaultProps} />);

      expect(screen.getByTestId('classroom-svg')).toBeInTheDocument();
      expect(screen.queryByTestId('scorm-svg')).not.toBeInTheDocument();
    });

    it('elearningContentType_showsScormIcon', () => {
      renderWithIntl(<PrimeModuleItem {...defaultProps} />);

      expect(screen.getByTestId('scorm-svg')).toBeInTheDocument();
    });

    it('unmappedContentType_fallsBackToScormIconAndTitle', () => {
      // contentType not present in moduleIconMap -> optional chaining yields undefined,
      // exercising the `?? <SCORM_SVG />` / `?? 'alm.text.scorm12'` fallback branches.
      mockUseResource.mockReturnValue({ ...mockResource, contentType: 'UnknownType' });

      renderWithIntl(<PrimeModuleItem {...defaultProps} />);

      expect(screen.getByTestId('scorm-svg')).toBeInTheDocument();
    });
  });

  describe('Module state icons', () => {
    it('canPlayFalse_lockIconShown', () => {
      renderWithIntl(<PrimeModuleItem {...defaultProps} canPlay={false} />);

      expect(screen.getByTestId('lock-icon')).toBeInTheDocument();
      expect(screen.queryByTestId('checkmark-icon')).not.toBeInTheDocument();
    });

    it('passedAndCompletedGrade_checkmarkShown_noLock', () => {
      mockGetEnrollment.mockReturnValue({
        state: 'COMPLETED',
        loResourceGrades: [
          { id: 'resource-1_grade', hasPassed: true, completed: true, dateStarted: '2024-01-01' },
        ],
      });

      renderWithIntl(
        <PrimeModuleItem {...defaultProps} isRootLOEnrolled={true} isParentLOEnrolled={true} />
      );

      expect(screen.getByTestId('checkmark-icon')).toBeInTheDocument();
      expect(screen.queryByTestId('lock-icon')).not.toBeInTheDocument();
    });

    it('passedGrade_parentLPNotEnrolled_checkmarkHidden', () => {
      // isParentEnrollmentValid = (isPartOfParentLO && isParentLOEnrolled) || !isPartOfParentLO
      // when isPartOfLP=true and isParentLOEnrolled=false → false → checkmark suppressed
      mockGetEnrollment.mockReturnValue({
        state: 'COMPLETED',
        loResourceGrades: [
          { id: 'resource-1_grade', hasPassed: true, completed: true, dateStarted: '2024-01-01' },
        ],
      });

      renderWithIntl(
        <PrimeModuleItem {...defaultProps} isPartOfLP={true} isParentLOEnrolled={false} />
      );

      expect(screen.queryByTestId('checkmark-icon')).not.toBeInTheDocument();
    });

  });

  describe('Preview indicator', () => {
    it('unenrolledAndPreviewEnabled_visibilityIconShown', () => {
      mockCheckIsEnrolled.mockReturnValue(false);

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isPreviewEnabled={true}
          loResource={{ ...mockLoResource, previewEnabled: true }}
        />
      );

      expect(screen.getByTestId('visibility-icon')).toBeInTheDocument();
    });

    it('enrolledOrPreviewDisabled_visibilityIconHidden', () => {
      // enrolled user: isRootLoUnenrolled=false → isModulePreviewAble=false
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isPreviewEnabled={true}
          loResource={{ ...mockLoResource, previewEnabled: true }}
        />
      );

      expect(screen.queryByTestId('visibility-icon')).not.toBeInTheDocument();
    });
  });

  describe('Prework label', () => {
    it('preworkModuleInLP_preworkLabelShown', () => {
      mockGetTranslation.mockImplementation((key: string) => {
        if (key === 'alm.module.prework') return '(Prework)';
        return key;
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isPartOfLP={true}
          isParentLOEnrolled={true}
          loResource={{ ...mockLoResource, loResourceType: 'Pre Work' }}
        />
      );

      expect(screen.getByText(/\(Prework\)/)).toBeInTheDocument();
    });

    it('preworkModuleNotInLP_preworkLabelHidden', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isPartOfLP={false}
          loResource={{ ...mockLoResource, loResourceType: 'Pre Work' }}
        />
      );

      expect(screen.queryByText(/\(Prework\)/)).not.toBeInTheDocument();
    });
  });

  describe('Last played indicator', () => {
    it('matchingResourceId_lastVisitedIndicatorShown', () => {
      renderWithIntl(<PrimeModuleItem {...defaultProps} lastPlayingLoResourceId="resource-1" />);

      // IntlProvider with no messages falls back to the message ID
      expect(screen.getByText('alm.module.lastVisited')).toBeInTheDocument();
    });

    it('noEnrollment_lastVisitedIndicatorHidden', () => {
      // isLastPlayedModule requires a truthy enrollment — without it the indicator never shows
      mockGetEnrollment.mockReturnValue(null);
      mockCheckIsEnrolled.mockReturnValue(false);

      renderWithIntl(<PrimeModuleItem {...defaultProps} lastPlayingLoResourceId="resource-1" />);

      expect(screen.queryByText('alm.module.lastVisited')).not.toBeInTheDocument();
    });
  });

  describe('Click interactions', () => {
    it('enrolledElearningModule_launchPlayerCalledWithCorrectArgs', () => {
      const launchPlayerHandler = jest.fn();
      renderWithIntl(
        <PrimeModuleItem {...defaultProps} launchPlayerHandler={launchPlayerHandler} />
      );

      userEvent.click(screen.getByRole('button'));

      expect(launchPlayerHandler).toHaveBeenCalledTimes(1);
      expect(launchPlayerHandler).toHaveBeenCalledWith({
        id: 'training-1',
        moduleId: 'resource-1',
        trainingInstanceId: 'instance-1',
        isMultienrolled: false,
        isResetRequired: false,
        isAutoPlay: false,
      });
    });

    it('enrolledModule_popupLaunchMode_opensLtiLaunchUrlAndSkipsPlayer', () => {
      mockUseResource.mockReturnValue({ ...mockResource, internalResourceId: '1635138' });
      mockLaunchModuleInPopup.mockReturnValue(true);
      const launchPlayerHandler = jest.fn();
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, launchMode: 'POPUP' }}
          launchPlayerHandler={launchPlayerHandler}
        />
      );

      userEvent.click(screen.getByRole('button'));

      expect(mockLaunchModuleInPopup).toHaveBeenCalledTimes(1);
      expect(mockLaunchModuleInPopup).toHaveBeenCalledWith({
        internalResourceId: '1635138',
        courseId: 'training-1',
        instanceId: 'instance-1',
        moduleId: 'resource-1',
        moduleType: 'Elearning',
        userId: 'user-1',
        contentLocale: 'en-US',
        reportStart: true,
        preview: false,
      });
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('enrolledModule_popupBlocked_doesNotFallBackToPlayer', () => {
      mockUseResource.mockReturnValue({ ...mockResource, internalResourceId: '1635138' });
      mockLaunchModuleInPopup.mockReturnValue(false);
      const launchPlayerHandler = jest.fn();
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, launchMode: 'POPUP' }}
          launchPlayerHandler={launchPlayerHandler}
        />
      );

      userEvent.click(screen.getByRole('button'));

      expect(mockLaunchModuleInPopup).toHaveBeenCalledTimes(1);
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('enrolledModule_popupModeWithoutInternalResourceId_launchesNothing', () => {
      const launchPlayerHandler = jest.fn();
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, launchMode: 'POPUP' }}
          launchPlayerHandler={launchPlayerHandler}
        />
      );

      userEvent.click(screen.getByRole('button'));

      expect(mockLaunchModuleInPopup).not.toHaveBeenCalled();
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it.each(['EMBED', undefined])(
      'enrolledModule_launchModeIs_%s_launchesPlayerNotPopup',
      launchMode => {
        mockUseResource.mockReturnValue({ ...mockResource, internalResourceId: '1635138' });
        const launchPlayerHandler = jest.fn();
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{ ...mockLoResource, launchMode }}
            launchPlayerHandler={launchPlayerHandler}
          />
        );

        userEvent.click(screen.getByRole('button'));

        expect(mockLaunchModuleInPopup).not.toHaveBeenCalled();
        expect(launchPlayerHandler).toHaveBeenCalledTimes(1);
      }
    );

    it('unenrolledModule_popupMode_savesLaunchModeAndInternalResourceIdForPostEnrollmentLaunch', () => {
      mockCheckIsEnrolled.mockReturnValue(false);
      mockUseResource.mockReturnValue({ ...mockResource, internalResourceId: '1635138' });
      const setEnrollViaModuleClick = jest.fn();
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, launchMode: 'POPUP' }}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
        />
      );

      userEvent.click(screen.getByRole('button'));

      expect(setEnrollViaModuleClick).toHaveBeenCalledWith(
        expect.objectContaining({ launchMode: 'POPUP', internalResourceId: '1635138' })
      );
    });

    describe('enableLaunchMode account flag', () => {
      it.each([false, undefined])(
        'accountFlag_%s_popupModuleLaunchesPlayerAndShowsNoIcon',
        enableLaunchMode => {
          mockUseUserContext.mockReturnValue({
            user: { ...mockUser, account: { ...mockUser.account, enableLaunchMode } },
          });
          mockUseResource.mockReturnValue({ ...mockResource, internalResourceId: '1635138' });
          const launchPlayerHandler = jest.fn();
          renderWithIntl(
            <PrimeModuleItem
              {...defaultProps}
              loResource={{ ...mockLoResource, launchMode: 'POPUP' }}
              launchPlayerHandler={launchPlayerHandler}
            />
          );

          userEvent.click(screen.getByRole('button'));

          expect(mockLaunchModuleInPopup).not.toHaveBeenCalled();
          expect(launchPlayerHandler).toHaveBeenCalledTimes(1);
          expect(screen.queryByRole('img', { name: 'alm.module.opens.in.new.window' })).not.toBeInTheDocument();
        }
      );

      it('accountFlagOff_unenrolledPopupModuleDoesNotOpenBlankPopup', () => {
        mockUseUserContext.mockReturnValue({
          user: { ...mockUser, account: { ...mockUser.account, enableLaunchMode: false } },
        });
        mockCheckIsEnrolled.mockReturnValue(false);
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{ ...mockLoResource, launchMode: 'POPUP' }}
            setEnrollViaModuleClick={jest.fn()}
          />
        );

        userEvent.click(screen.getByRole('button'));

        expect(mockOpenPendingModulePopup).not.toHaveBeenCalled();
      });
    });

    it('previewableModule_popupMode_opensPreviewPopupWithoutPlayerOrReport', () => {
      mockCheckIsEnrolled.mockReturnValue(false);
      mockUseResource.mockReturnValue({ ...mockResource, internalResourceId: '1635138' });
      const launchPlayerHandler = jest.fn();
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          training={{ ...mockTraining, hasPreview: true }}
          launchPlayerHandler={launchPlayerHandler}
          isPreviewEnabled={true}
          loResource={{ ...mockLoResource, previewEnabled: true, launchMode: 'POPUP' }}
        />
      );

      userEvent.click(screen.getByRole('button'));

      expect(mockLaunchModuleInPopup).toHaveBeenCalledWith(
        expect.objectContaining({
          internalResourceId: '1635138',
          preview: true,
          reportStart: false,
        })
      );
      expect(launchPlayerHandler).not.toHaveBeenCalled();
      expect(mockOpenPendingModulePopup).not.toHaveBeenCalled();
    });

    it('popupLaunchMode_showsOpensInNewWindowIcon', () => {
      renderWithIntl(
        <PrimeModuleItem {...defaultProps} loResource={{ ...mockLoResource, launchMode: 'POPUP' }} />
      );

      expect(screen.getByRole('img', { name: 'alm.module.opens.in.new.window' })).toBeInTheDocument();
    });

    it.each(['EMBED', undefined])('launchMode_%s_hidesOpensInNewWindowIcon', launchMode => {
      renderWithIntl(
        <PrimeModuleItem {...defaultProps} loResource={{ ...mockLoResource, launchMode }} />
      );

      expect(screen.queryByRole('img', { name: 'alm.module.opens.in.new.window' })).not.toBeInTheDocument();
    });

    it('unenrolledModule_popupMode_enrollOnClick_opensBlankPopupInsideTheClick', () => {
      mockCheckIsEnrolled.mockReturnValue(false);
      mockUseUserContext.mockReturnValue({ user: { ...mockUser, enrollOnClick: true } });
      mockUseResource.mockReturnValue({ ...mockResource, internalResourceId: '1635138' });
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, launchMode: 'POPUP' }}
          setEnrollViaModuleClick={jest.fn()}
        />
      );

      userEvent.click(screen.getByRole('button'));

      expect(mockOpenPendingModulePopup).toHaveBeenCalledTimes(1);
      expect(mockLaunchModuleInPopup).not.toHaveBeenCalled();
    });

    it('unenrolledModule_popupMode_confirmationDialogNeeded_doesNotOpenPopupYet', () => {
      mockCheckIsEnrolled.mockReturnValue(false);
      mockUseUserContext.mockReturnValue({ user: { ...mockUser, enrollOnClick: false } });
      mockUseResource.mockReturnValue({ ...mockResource, internalResourceId: '1635138' });
      const setEnrollViaModuleClick = jest.fn();
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, launchMode: 'POPUP' }}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
        />
      );

      userEvent.click(screen.getByRole('button'));

      expect(setEnrollViaModuleClick).toHaveBeenCalledWith(
        expect.objectContaining({ launchMode: 'POPUP', internalResourceId: '1635138' })
      );
      expect(mockOpenPendingModulePopup).not.toHaveBeenCalled();
    });

    describe('enrollOnClick with a later confirmation dialog', () => {
      const multiEnrollmentTraining = {
        ...mockTraining,
        multienrollmentEnabled: true,
        enrollment: { state: 'ENROLLED', loInstance: { id: 'instance-2' } },
      };

      const clickPopupModule = (props: any = {}) => {
        mockCheckIsEnrolled.mockReturnValue(false);
        mockHasSingleActiveInstance.mockReturnValue(false);
        mockUseUserContext.mockReturnValue({ user: { ...mockUser, enrollOnClick: true } });
        mockUseResource.mockReturnValue({ ...mockResource, internalResourceId: '1635138' });
        const setEnrollViaModuleClick = jest.fn();
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{ ...mockLoResource, launchMode: 'POPUP' }}
            setEnrollViaModuleClick={setEnrollViaModuleClick}
            {...props}
          />
        );
        userEvent.click(screen.getByRole('button'));
        return setEnrollViaModuleClick;
      };

      it('multiEnrollmentDialogFollows_doesNotOpenPopupEarly', () => {
        const setEnrollViaModuleClick = clickPopupModule({ training: multiEnrollmentTraining });

        expect(setEnrollViaModuleClick).toHaveBeenCalledWith(
          expect.objectContaining({ launchMode: 'POPUP', internalResourceId: '1635138' })
        );
        expect(mockOpenPendingModulePopup).not.toHaveBeenCalled();
      });

      it('noDialogFollows_stillOpensPopupInsideTheClick', () => {
        clickPopupModule({
          training: { ...multiEnrollmentTraining, multienrollmentEnabled: false },
        });

        expect(mockOpenPendingModulePopup).toHaveBeenCalledTimes(1);
      });

      it('modulePartOfLP_keepsOpeningPopupEarly', () => {
        clickPopupModule({ training: multiEnrollmentTraining, isPartOfLP: true });

        expect(mockOpenPendingModulePopup).toHaveBeenCalledTimes(1);
      });
    });

    it('unenrolledModule_embedMode_doesNotOpenBlankPopup', () => {
      mockCheckIsEnrolled.mockReturnValue(false);
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, launchMode: 'EMBED' }}
          setEnrollViaModuleClick={jest.fn()}
        />
      );

      userEvent.click(screen.getByRole('button'));

      expect(mockOpenPendingModulePopup).not.toHaveBeenCalled();
    });

    it('partOfLP_rootEnrolled_immediateParentNotEnrolled_launchPlayerNotCalled', () => {
      const launchPlayerHandler = jest.fn();
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          launchPlayerHandler={launchPlayerHandler}
          isPartOfLP={true}
          isRootLOEnrolled={true}
          isParentLOEnrolled={false}
          isPreviewEnabled={false}
        />
      );

      userEvent.click(screen.getByRole('button'));

      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('unenrolledStandaloneCourse_enrollOnModuleClickCalled', () => {
      mockCheckIsEnrolled.mockReturnValue(false);
      const setEnrollViaModuleClick = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
          isPartOfLP={false}
        />
      );

      userEvent.click(screen.getByRole('button'));

      expect(setEnrollViaModuleClick).toHaveBeenCalledWith({
        id: 'training-1',
        moduleId: 'resource-1',
        instanceId: 'instance-1',
        isMultienrolled: false,
        isAutoPlay: false,
        skipPlayerLaunch: false,
        launchMode: 'EMBED',
        moduleType: 'Elearning',
      });
    });

    it('keydownEnter_triggersClickHandler', () => {
      const launchPlayerHandler = jest.fn();
      renderWithIntl(
        <PrimeModuleItem {...defaultProps} launchPlayerHandler={launchPlayerHandler} />
      );

      // fireEvent used because keydown on a non-input div is not covered by userEvent
      fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter', code: 'Enter' });

      expect(launchPlayerHandler).toHaveBeenCalledTimes(1);
    });
  });

  describe('resourceClickHandler — isParentFlexLP / LP-unenrolled formula', () => {
    // isNotEnrolled = isCourse ? !isEnrolled : (!isParentFlexLP && !isRootLOEnrolled).
    // Every other test in this file leaves isParentFlexLP at its default (false), so the
    // LP-specific formula was never distinguished from the course formula (!isEnrolled) —
    // with isEnrolled defaulting true, both formulas happened to agree in every prior case.
    it('partOfLP_rootNotEnrolled_notFlexLP_enrollOnModuleClickCalled', () => {
      // isEnrolled (checkIsEnrolled) stays true by default — deliberately irrelevant here,
      // since isCourse=false means the LP formula, not !isEnrolled, decides isNotEnrolled.
      const setEnrollViaModuleClick = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isPartOfLP={true}
          isRootLOEnrolled={false}
          isParentFlexLP={false}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
        />
      );
      userEvent.click(screen.getByRole('button'));

      expect(setEnrollViaModuleClick).toHaveBeenCalledWith({
        id: 'training-1',
        moduleId: 'resource-1',
        instanceId: 'instance-1',
        isMultienrolled: false,
        isAutoPlay: false,
        skipPlayerLaunch: false,
        launchMode: 'EMBED',
        internalResourceId: undefined,
        moduleType: 'Elearning',
      });
    });

    it('partOfLP_rootNotEnrolled_isFlexLP_enrollOnModuleClickNotCalled', () => {
      // Same isRootLOEnrolled=false as above, but isParentFlexLP=true now flips
      // isNotEnrolled back to false — enrollment must not be triggered.
      const setEnrollViaModuleClick = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isPartOfLP={true}
          isRootLOEnrolled={false}
          isParentFlexLP={true}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
        />
      );
      userEvent.click(screen.getByRole('button'));

      expect(setEnrollViaModuleClick).not.toHaveBeenCalled();
    });
  });

  describe('Module action inert state (aria-disabled) — classroom/VC modules', () => {
    const passedGrade = {
      id: 'resource-1_grade',
      hasPassed: true,
      completed: true,
      dateStarted: '2024-01-01',
    };
    const renderVC = (props = {}) =>
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, resourceType: 'Virtual Classroom' }}
          {...props}
        />
      );

    it('enrolledCompletedPassedVC_isAnnouncedUnavailable_clickIsNoOp', () => {
      // Completed+passed classroom/VC has no further action → announced unavailable
      // via aria-disabled. Handlers stay attached (no focusable dead control), but
      // itemClickHandler is a genuine no-op for classroom/VC, so click/Enter launch
      // nothing (WCAG 4.1.2, CPRIME-104856).
      mockGetALMConfig.mockReturnValue({ handleLinkedInContentExternally: false, guest: false });
      mockCheckIsEnrolled.mockReturnValue(true);
      mockGetEnrollment.mockReturnValue({ state: 'COMPLETED', loResourceGrades: [passedGrade] });
      const launchPlayerHandler = jest.fn();

      const { container } = renderVC({ launchPlayerHandler });
      const header = container.querySelector('[data-test="resource-1"]')!;

      expect(header).toHaveAttribute('aria-disabled', 'true');
      userEvent.click(header);
      fireEvent.keyDown(header, { key: 'Enter', code: 'Enter' });
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('submissionEnabledCompletedPassedVC_isNotInert', () => {
      // A completed+passed VC that still exposes a live file-submission control is
      // NOT actionless, so it must not be marked inert — otherwise the operable
      // Upload/Change control sits under a disabled/greyed affordance (WCAG 4.1.2).
      mockCheckIsEnrolled.mockReturnValue(true);
      mockGetEnrollment.mockReturnValue({ state: 'COMPLETED', loResourceGrades: [passedGrade] });

      const { container } = renderVC({
        canPlay: true,
        loResource: {
          ...mockLoResource,
          resourceType: 'Virtual Classroom',
          submissionEnabled: true,
        },
      });

      expect(container.querySelector('[data-test="resource-1"]')).not.toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });

    it('notEnrolledVC_isNotInert', () => {
      // Enrollment branch: not enrolled => not inert.
      mockCheckIsEnrolled.mockReturnValue(false);
      mockGetEnrollment.mockReturnValue({ state: 'ACTIVE', loResourceGrades: [] });

      const { container } = renderVC();
      expect(container.querySelector('[data-test="resource-1"]')).not.toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });

    it('canPlayButNotCompletedVC_isNotInert_clickStillShowsLockedAlert', () => {
      // Narrowing (dropped `|| canPlay`): a playable-but-not-completed module is
      // NOT inert, so its handler stays live and the locked-attempt alert fires.
      mockCheckIsEnrolled.mockReturnValue(true);
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [
          { id: 'resource-1_grade', hasPassed: false, completed: false, dateStarted: '2024-01-01' },
        ],
      });
      mockIsReattemptAllowed.mockReturnValue(false);
      mockIsRevisitAllowed.mockReturnValue(false);

      const { container } = renderVC({
        canPlay: true,
        loResource: {
          ...mockLoResource,
          resourceType: 'Virtual Classroom',
          multipleAttemptEnabled: true,
          multipleAttempt: true,
          learnerAttemptInfo: { attemptsFinishedCount: 1 },
        },
      });
      const header = container.querySelector('[data-test="resource-1"]')!;

      expect(header).not.toHaveAttribute('aria-disabled', 'true');
      userEvent.click(header);
      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'alm.mqa.module.locked.message',
        expect.anything()
      );
    });

    it('elearningCompletedPassed_isNotInert', () => {
      // Type gate: non-classroom/VC modules have an in-app player, never inert.
      mockCheckIsEnrolled.mockReturnValue(true);
      mockGetEnrollment.mockReturnValue({ state: 'COMPLETED', loResourceGrades: [passedGrade] });

      const { container } = renderWithIntl(
        <PrimeModuleItem {...defaultProps} loResource={{ ...mockLoResource }} />
      );
      expect(container.querySelector('[data-test="resource-1"]')).not.toHaveAttribute(
        'aria-disabled',
        'true'
      );
    });
  });

  describe('resourceClickHandler', () => {
    it('guestMode_navigateToLoggedInLOCalled_launchPlayerNotCalled', () => {
      mockGetALMConfig.mockReturnValue({ guest: true });
      mockGetALMObject.mockReturnValue({ isPrimeUserLoggedIn: () => false });
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem {...defaultProps} launchPlayerHandler={launchPlayerHandler} />
      );
      userEvent.click(screen.getByRole('button'));

      expect(mockNavigateToLoggedInLO).toHaveBeenCalledTimes(1);
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('anonymousWithoutGuestFlag_previewableModule_navigatesToModulePage', () => {
      const mockNavigateToModulePage = jest.fn();
      mockGetALMConfig.mockReturnValue({});
      mockGetALMObject.mockReturnValue({
        isPrimeUserLoggedIn: jest.fn(() => false),
        navigateToModulePage: mockNavigateToModulePage,
      });
      mockCheckIsEnrolled.mockReturnValue(false);
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          canPlay={true}
          isNLModulePreviewable={true}
          launchPlayerHandler={launchPlayerHandler}
        />
      );
      userEvent.click(screen.getByRole('button'));

      expect(screen.getByText('Preview')).toBeInTheDocument();
      expect(mockNavigateToModulePage).toHaveBeenCalledWith(
        mockTraining.id,
        mockLoResource.id,
        undefined,
        undefined
      );
      expect(launchPlayerHandler).not.toHaveBeenCalled();
      expect(mockNavigateToLoggedInLO).not.toHaveBeenCalled();
    });

    it.each([
      ['/overview.html/trainingId/course:1/trainingInstanceId/instance:1', false, false, undefined],
      ['/overview.html/instance/instance:1', true, false, 'learningProgram:10'],
      ['/overview.html/trainingInstanceId/instance:1', false, true, 'certification:10'],
    ])('preserves anonymous instance and parent context on %s', (path, isPartOfLP, isPartOfCertification, parentId) => {
      const previousUrl = window.location.href;
      window.history.replaceState({}, '', path);
      const navigateToModulePage = jest.fn();
      mockGetALMObject.mockReturnValue({
        isPrimeUserLoggedIn: () => false,
        navigateToModulePage,
      });
      mockCheckIsEnrolled.mockReturnValue(false);
      try {
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            canPlay={true}
            isNLModulePreviewable={true}
            isPartOfLP={isPartOfLP}
            isPartOfCertification={isPartOfCertification}
            childLpId={parentId}
          />
        );
        userEvent.click(screen.getByRole('button'));
        expect(navigateToModulePage).toHaveBeenCalledWith(
          mockTraining.id, mockLoResource.id, defaultProps.trainingInstance.id, parentId
        );
      } finally {
        window.history.replaceState({}, '', previousUrl);
      }
    });

    it('guestMode_NLModuleNotPreviewable_navigateToLoggedInLOCalled', () => {
      mockGetALMConfig.mockReturnValue({ guest: true });
      mockGetALMObject.mockReturnValue({ isPrimeUserLoggedIn: jest.fn(() => false) });
      mockCheckIsEnrolled.mockReturnValue(false);
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          canPlay={false}
          isNLModulePreviewable={false}
          launchPlayerHandler={launchPlayerHandler}
        />
      );
      userEvent.click(screen.getByRole('button'));

      expect(mockNavigateToLoggedInLO).toHaveBeenCalledTimes(1);
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('unenrolled_rootPreviewEnabled_moduleNotPreviewable_alertShown', () => {
      mockCheckIsEnrolled.mockReturnValue(false);
      // isRootLoPreviewEnabled=true but loResource.previewEnabled=false → isModulePreviewAble=false

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isRootLoPreviewEnabled={true}
          loResource={{ ...mockLoResource, previewEnabled: false }}
        />
      );
      userEvent.click(screen.getByRole('button'));

      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'alm.overview.error.module.no.preview',
        expect.any(String)
      );
    });

    it('unenrolled_retiredInstance_enrollOnModuleClickNotCalled', () => {
      mockCheckIsEnrolled.mockReturnValue(false);
      const setEnrollViaModuleClick = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          trainingInstance={{ id: 'instance-1', state: 'Retired' } as any}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
        />
      );
      userEvent.click(screen.getByRole('button'));

      expect(setEnrollViaModuleClick).not.toHaveBeenCalled();
    });

    it('canLaunchFalse_moduleLockedAlertShown', () => {
      // allowLaunch=false when both reattempt and revisit are disallowed
      mockIsReattemptAllowed.mockReturnValue(false);
      mockIsRevisitAllowed.mockReturnValue(false);
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [
          { id: 'resource-1', dateStarted: '2024-01-01', hasPassed: false, completed: false },
        ],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            multipleAttemptEnabled: true,
            multipleAttempt: {
              timeBetweenAttempts: 0,
              maxAttemptCount: 3,
              infiniteAttempts: false,
            },
            learnerAttemptInfo: { attemptsFinishedCount: 2, currentAttemptNumber: 2 },
          }}
        />
      );
      userEvent.click(screen.getByRole('button'));

      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'alm.mqa.module.locked.message',
        expect.any(String)
      );
    });

    it('linkedInCourse_handleExternally_launchContentUrlInNewWindow_playerNotCalled', () => {
      mockCheckIfLinkedIn.mockReturnValue(true);
      mockGetALMConfig.mockReturnValue({ handleLinkedInContentExternally: true, guest: false });
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem {...defaultProps} launchPlayerHandler={launchPlayerHandler} />
      );
      userEvent.click(screen.getByRole('button'));

      expect(mockLaunchContentUrlInNewWindow).toHaveBeenCalledTimes(1);
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });
  });

  describe('itemClickHandler — pending prerequisites', () => {
    it('enrolledWithPendingPrereqs_displayPendingRequirementsCalled', () => {
      // arePrerequisitesEnforcedAndCompleted returning false → isEnforcedPrerequisiteIncomplete=true
      mockArePrereqsEnforcedAndCompleted.mockReturnValue(false);

      renderWithIntl(<PrimeModuleItem {...defaultProps} />);
      // Wrap in act() to flush the setShowDialog(true) state update and its resulting useEffect
      act(() => {
        userEvent.click(screen.getByRole('button'));
      });

      expect(mockDisplayPendingRequirements).toHaveBeenCalledTimes(1);
      expect(mockDisplayPendingRequirements).toHaveBeenCalledWith(
        true, // hasPendingPrerequisites
        false, // parentHasEnforcedPrerequisites (defaultProps)
        false, // parentHasSubLoOrderEnforced (defaultProps)
        false, // isPartOfLP (defaultProps)
        false, // isPartOfCertification
        mockAlmAlert
      );
    });
  });

  describe('itemClickHandler — preview not logged in', () => {
    it('legacyPreviewFlagAlone_doesNotPermitAnonymousPlayback', () => {
      mockCheckIsEnrolled.mockReturnValue(false);
      mockGetALMObject.mockReturnValue({ isPrimeUserLoggedIn: jest.fn(() => false) });
      // training.hasPreview=true so unenrolled branch does NOT call enrollOnModuleClick
      const training = { ...mockTraining, hasPreview: true };
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          training={training}
          launchPlayerHandler={launchPlayerHandler}
          isPreviewEnabled={true}
          loResource={{ ...mockLoResource, previewEnabled: true }}
        />
      );
      userEvent.click(screen.getByRole('button'));

      expect(mockNavigateToLoggedInLO).toHaveBeenCalledTimes(1);
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('previewableModule_loggedIn_playerLaunchedWithArgs_storeActionNotCalled', () => {
      mockCheckIsEnrolled.mockReturnValue(false);
      mockGetALMConfig.mockReturnValue({ guest: true });
      // isPrimeUserLoggedIn=true (default)
      const training = { ...mockTraining, hasPreview: true };
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          training={training}
          launchPlayerHandler={launchPlayerHandler}
          isPreviewEnabled={true}
          loResource={{ ...mockLoResource, previewEnabled: true }}
        />
      );
      userEvent.click(screen.getByRole('button'));

      expect(mockStoreActionInNonLoggedMode).not.toHaveBeenCalled();
      expect(launchPlayerHandler).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'training-1' })
      );
    });
  });

  describe('updatePlayerLoState', () => {
    it('partOfLP_click_updatePlayerLoStateCalled', () => {
      const updatePlayerLoState = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isPartOfLP={true}
          isParentLOEnrolled={true}
          updatePlayerLoState={updatePlayerLoState}
        />
      );
      userEvent.click(screen.getByRole('button'));

      expect(updatePlayerLoState).toHaveBeenCalledTimes(1);
      expect(updatePlayerLoState).toHaveBeenCalledWith({
        body: { lastPlayingChildLp: '', lastPlayingCourse: 'training-1' },
      });
    });
  });

  describe('File submission states', () => {
    const submissionProps = {
      ...defaultProps,
      loResource: { ...mockLoResource, submissionEnabled: true },
    };

    it('submissionRejected_showsEvaluatedAndRejectedInlineLabel', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{ ...submissionProps.loResource, submissionState: 'REJECTED' }}
        />
      );

      expect(screen.getByText('alm.overview.team.evaluated')).toBeInTheDocument();
      expect(screen.getByText('alm.overview.team.submissionRejectedInline')).toBeInTheDocument();
      expect(screen.queryByText(/Submission Rejected/)).not.toBeInTheDocument();
    });

    it('submissionRejected_hasSeparatorDotBetweenCommentsButtonAndChangeButton', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{
            ...submissionProps.loResource,
            submissionState: 'REJECTED',
            submissionUrl: 'https://example.com/file.pdf',
          }}
        />
      );

      const commentsButton = document.querySelector(
        '[data-automationid="Test Module-evaluation-result"]'
      ) as HTMLElement;
      const changeButton = document.querySelector(
        '[data-automationid="Test Module-view-change-submission"]'
      ) as HTMLElement;
      const betweenThem = commentsButton.nextElementSibling;

      expect(betweenThem?.className).toContain('metadata_separator');
      // Confirms the separator sits strictly between the two, not elsewhere.
      expect(commentsButton.compareDocumentPosition(changeButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('submissionRejected_hidesInlineFileLink_usesViewChangeSubmissionDialog', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{
            ...submissionProps.loResource,
            submissionState: 'REJECTED',
            submissionUrl: 'https://example.com/file.pdf',
          }}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-submission-url"]')
      ).not.toBeInTheDocument();
      expect(
        document.querySelector('[data-automationid="Test Module-view-change-submission"]')
      ).toBeInTheDocument();
    });

    it('submissionRejected_viewChangeSubmissionClicked_opensSubmissionDialog', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{ ...submissionProps.loResource, submissionState: 'REJECTED' }}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-view-change-submission"]'
        ) as HTMLElement
      );

      expect(
        document.querySelector('[data-automationid="Test Module-submission-dialog"]')
      ).toBeInTheDocument();
      expect(screen.getByText('alm.overview.submissionDetails.body')).toBeInTheDocument();
      expect(
        screen.queryByText('alm.overview.team.submissionDetails.body')
      ).not.toBeInTheDocument();
    });

    it('submissionPendingApproval_showsEvaluationPendingLabel', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{ ...submissionProps.loResource, submissionState: 'PENDING_APPROVAL' }}
        />
      );

      expect(screen.getByText('alm.overview.team.reviewPending')).toBeInTheDocument();
      expect(screen.queryByText(/Submission Awaiting Approval/)).not.toBeInTheDocument();
    });

    it('submissionPendingApproval_hidesInlineFileLink_usesViewChangeSubmissionButton', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{
            ...submissionProps.loResource,
            submissionState: 'PENDING_APPROVAL',
            submissionUrl: 'https://example.com/file.pdf',
          }}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-submission-url"]')
      ).not.toBeInTheDocument();
      expect(
        document.querySelector('[data-automationid="Test Module-view-change-submission"]')
      ).toBeInTheDocument();
    });

    it('submissionPendingApproval_viewChangeSubmissionClicked_opensSubmissionDialog', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{ ...submissionProps.loResource, submissionState: 'PENDING_APPROVAL' }}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-view-change-submission"]'
        ) as HTMLElement
      );

      expect(
        document.querySelector('[data-automationid="Test Module-submission-dialog"]')
      ).toBeInTheDocument();
    });

    it('submissionApproved_showsEvaluatedAndApprovedInlineLabel', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{ ...submissionProps.loResource, submissionState: 'APPROVED' }}
        />
      );

      expect(screen.getByText('alm.overview.team.evaluated')).toBeInTheDocument();
      expect(screen.getByText('alm.overview.team.submissionApprovedInline')).toBeInTheDocument();
      expect(screen.queryByText('Submission Approved')).not.toBeInTheDocument();
    });

    it('submissionApproved_hidesInlineFileLink_downloadOnlyViaEvaluationResultDialog', () => {
      // View-only states don't need the link; REJECTED/PENDING_APPROVAL still need "Change".
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{
            ...submissionProps.loResource,
            submissionState: 'APPROVED',
            submissionUrl: 'https://example.com/file.pdf',
          }}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-submission-url"]')
      ).not.toBeInTheDocument();
    });

    it('completed_individualSubmission_showsEvaluatedLabelAndCommentsButton', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{ ...submissionProps.loResource, submissionState: 'COMPLETED' }}
        />
      );

      expect(screen.getByText('alm.overview.team.evaluated')).toBeInTheDocument();
      expect(screen.getByText('alm.overview.team.comments')).toBeInTheDocument();
      expect(screen.queryByText('Submission Pending')).not.toBeInTheDocument();
    });

    it('completed_hidesInlineFileLink_downloadOnlyViaEvaluationResultDialog', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{
            ...submissionProps.loResource,
            submissionState: 'COMPLETED',
            submissionUrl: 'https://example.com/file.pdf',
          }}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-submission-url"]')
      ).not.toBeInTheDocument();
    });

    it('submissionPending_showsNoSubmissionsLabel', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{ ...submissionProps.loResource, submissionState: 'PENDING_SUBMISSION' }}
        />
      );

      expect(screen.getByText('alm.overview.team.noSubmissions')).toBeInTheDocument();
    });

    it('submissionStateUndefined_fallsBackToPendingSubmissionDisplay', () => {
      // displaySubmissionState's `submissionState || PENDING_SUBMISSION` fallback — guards
      // against a falsy submissionState (e.g. not yet populated) crashing the switch below.
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{ ...submissionProps.loResource, submissionState: undefined }}
        />
      );

      expect(screen.getByText('alm.overview.team.noSubmissions')).toBeInTheDocument();
    });

    it('uploadOutsideTimeSlot_disablesUploadButton', () => {
      // The upload button must respect the same upload-window gating as the
      // "Change submission" button inside the dialog.
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{
            ...submissionProps.loResource,
            submissionState: 'PENDING_SUBMISSION',
            timeSlot: { startTime: '2020-01-01T10:00:00Z', endTime: '2020-01-01T11:00:00Z' },
          }}
        />
      );

      const uploadButton = document.querySelector(
        '[data-automationid="Test Module-upload-button"]'
      ) as HTMLButtonElement;
      expect(uploadButton.disabled).toBe(true);
      expect(uploadButton.className).toContain('clickDisabled');
    });

    it('fileSelected_uploadSucceeds_flipsStateToPendingApprovalAndStoresUrl', async () => {
      // resetMocks:true wipes the jest.mock(...) factory's inline mockResolvedValue
      // before every test, so restore it here rather than relying on the module default.
      const uploadUtils = require('@utils/uploadUtils');
      uploadUtils.getUploadInfo.mockResolvedValue({});
      uploadUtils.uploadFile.mockResolvedValue('https://example.com/file.pdf');
      const updateFileSubmissionUrl = jest.fn(
        (
          _fileUrl: string,
          _loId: string,
          _instanceId: string,
          _resourceId: string,
          onSubmissionState?: (state: string) => void
        ) => {
          onSubmissionState?.('PENDING_APPROVAL');
          return Promise.resolve('https://example.com/file.pdf');
        }
      );
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{ ...submissionProps.loResource, submissionState: 'PENDING_SUBMISSION' }}
          updateFileSubmissionUrl={updateFileSubmissionUrl}
        />
      );

      const input = document.querySelector(
        '[data-automationid="Test Module-upload-file-input"]'
      ) as HTMLInputElement;
      const file = new File(['content'], 'report.pdf', { type: 'application/pdf' });
      // jsdom's fireEvent doesn't build a real FileList (with .item()) from
      // `target: { files: [...] }` — the component reads files via .item(0), so
      // stub a minimal FileList-shaped object instead.
      Object.defineProperty(input, 'files', {
        value: { 0: file, length: 1, item: () => file },
      });

      await act(async () => {
        fireEvent.change(input);
      });

      expect(updateFileSubmissionUrl).toHaveBeenCalledWith(
        'https://example.com/file.pdf',
        'training-1',
        'instance-1',
        'resource-1',
        expect.any(Function)
      );
      // setSubmissionState('PENDING_APPROVAL') should now drive the status label.
      expect(screen.getByText('alm.overview.team.reviewPending')).toBeInTheDocument();
    });

    it('fileSelected_updateFileSubmissionUrlReturnsEmpty_leavesStatePending', async () => {
      const updateFileSubmissionUrl = jest.fn().mockResolvedValue('');
      renderWithIntl(
        <PrimeModuleItem
          {...submissionProps}
          loResource={{ ...submissionProps.loResource, submissionState: 'PENDING_SUBMISSION' }}
          updateFileSubmissionUrl={updateFileSubmissionUrl}
        />
      );

      const input = document.querySelector(
        '[data-automationid="Test Module-upload-file-input"]'
      ) as HTMLInputElement;
      const file = new File(['content'], 'report.pdf', { type: 'application/pdf' });
      // jsdom's fireEvent doesn't build a real FileList (with .item()) from
      // `target: { files: [...] }` — the component reads files via .item(0), so
      // stub a minimal FileList-shaped object instead.
      Object.defineProperty(input, 'files', {
        value: { 0: file, length: 1, item: () => file },
      });

      await act(async () => {
        fireEvent.change(input);
      });

      expect(screen.getByText('alm.overview.team.noSubmissions')).toBeInTheDocument();
      expect(screen.queryByText('alm.overview.team.reviewPending')).not.toBeInTheDocument();
    });
  });

  describe('Checklist status', () => {
    const checklistProps = {
      ...defaultProps,
      isRootLOEnrolled: true,
    };

    it('checklistPending_showsReviewerEvaluationPendingMessage', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...checklistProps}
          loResource={{ ...mockLoResource, checklistEvaluationStatus: 'PENDING' }}
        />
      );

      expect(screen.getByText('Reviewer evaluation is pending')).toBeInTheDocument();
    });

    it('checklistPassed_showsPassedStatus', () => {
      mockGetTranslation.mockImplementation((key: string) => {
        if (key === 'alm.overview.checklistReview.passed') return 'Passed';
        return key;
      });

      renderWithIntl(
        <PrimeModuleItem
          {...checklistProps}
          loResource={{ ...mockLoResource, checklistEvaluationStatus: 'PASSED' }}
        />
      );

      expect(screen.getByText('Passed')).toBeInTheDocument();
    });

    it('checklistFailed_showsFailedStatus', () => {
      mockGetTranslation.mockImplementation((key: string) => {
        if (key === 'alm.overview.checklistReview.failed') return 'Failed';
        return key;
      });

      renderWithIntl(
        <PrimeModuleItem
          {...checklistProps}
          loResource={{ ...mockLoResource, checklistEvaluationStatus: 'FAILED' }}
        />
      );

      expect(screen.getByText('Failed')).toBeInTheDocument();
    });

    it('noChecklistStatus_checklistTextNotShown', () => {
      renderWithIntl(<PrimeModuleItem {...checklistProps} />);

      expect(screen.queryByText('Reviewer evaluation is pending')).not.toBeInTheDocument();
    });

    it('checklistMandatoryFailed_rootEnrolled_failInfoShown', () => {
      mockGetTranslation.mockImplementation((key: string) => {
        if (key === 'alm.overview.checklistFailInfo') return 'Checklist fail info';
        return key;
      });

      renderWithIntl(
        <PrimeModuleItem
          {...checklistProps}
          loResource={{
            ...mockLoResource,
            isChecklistMandatory: true,
            checklistEvaluationStatus: 'failed',
          }}
        />
      );

      expect(screen.getByText('Checklist fail info')).toBeInTheDocument();
    });

    it('checklistMandatoryFailed_rootNotEnrolled_failInfoHidden', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isRootLOEnrolled={false}
          loResource={{
            ...mockLoResource,
            isChecklistMandatory: true,
            checklistEvaluationStatus: 'failed',
          }}
        />
      );

      expect(screen.queryByText('alm.overview.checklistFailInfo')).not.toBeInTheDocument();
    });
  });

  describe('LTI banner', () => {
    it('ltiModule_startedNotPassed_bannerShown', () => {
      mockUseResource.mockReturnValue({ ...mockResource, contentType: 'LTI' });
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [
          { id: 'resource-1', dateStarted: '2024-01-01', hasPassed: false, completed: false },
        ],
      });
      mockGetTranslation.mockImplementation((key: string) => {
        if (key === 'lti.grades.banner.header') return 'LTI Banner Header';
        return key;
      });

      renderWithIntl(<PrimeModuleItem {...defaultProps} />);

      expect(screen.getByText('LTI Banner Header')).toBeInTheDocument();
    });

    it('ltiModule_passed_bannerHidden', () => {
      mockUseResource.mockReturnValue({ ...mockResource, contentType: 'LTI' });
      mockGetEnrollment.mockReturnValue({
        state: 'COMPLETED',
        loResourceGrades: [
          { id: 'resource-1', dateStarted: '2024-01-01', hasPassed: true, completed: true },
        ],
      });

      renderWithIntl(<PrimeModuleItem {...defaultProps} />);

      expect(screen.queryByText('lti.grades.banner.header')).not.toBeInTheDocument();
    });

    describe('popup module', () => {
      const dispatchPopupEvent = (type: string, moduleId = 'resource-1') =>
        act(() => {
          document.dispatchEvent(new CustomEvent(type, { detail: { moduleId } }));
        });

      it('popupNeverOpened_bannerNotShown', () => {
        renderWithIntl(<PrimeModuleItem {...defaultProps} />);

        expect(screen.queryByText('lti.grades.banner.header')).not.toBeInTheDocument();
      });

      it('popupOpened_bannerShownBeforeAnyGradeExists', () => {
        renderWithIntl(<PrimeModuleItem {...defaultProps} />);

        dispatchPopupEvent('MODULE_POPUP_OPENED');

        expect(screen.getByText('lti.grades.banner.header')).toBeInTheDocument();
      });

      it('popupClosedAfterOpening_bannerPersists', () => {
        renderWithIntl(<PrimeModuleItem {...defaultProps} />);

        dispatchPopupEvent('MODULE_POPUP_OPENED');
        dispatchPopupEvent('MODULE_POPUP_CLOSED');

        expect(screen.getByText('lti.grades.banner.header')).toBeInTheDocument();
      });

      it('previewPopupOpened_bannerNotShown', () => {
        renderWithIntl(<PrimeModuleItem {...defaultProps} />);

        act(() => {
          document.dispatchEvent(
            new CustomEvent('MODULE_POPUP_OPENED', {
              detail: { moduleId: 'resource-1', preview: true },
            })
          );
        });

        expect(screen.queryByText('lti.grades.banner.header')).not.toBeInTheDocument();
      });

      it('popupOpenedForAnotherModule_bannerNotShown', () => {
        renderWithIntl(<PrimeModuleItem {...defaultProps} />);

        dispatchPopupEvent('MODULE_POPUP_OPENED', 'resource-2');

        expect(screen.queryByText('lti.grades.banner.header')).not.toBeInTheDocument();
      });

      it('popupOpened_moduleLaterPassed_bannerHidden', () => {
        mockGetEnrollment.mockReturnValue({
          state: 'COMPLETED',
          loResourceGrades: [
            { id: 'resource-1', dateStarted: '2024-01-01', hasPassed: true, completed: true },
          ],
        });
        renderWithIntl(<PrimeModuleItem {...defaultProps} />);

        dispatchPopupEvent('MODULE_POPUP_OPENED');

        expect(screen.queryByText('lti.grades.banner.header')).not.toBeInTheDocument();
      });
    });
  });

  describe('Access time section', () => {
    it('timeSlotPresent_accessTimeSectionRendered', () => {
      const loResourceWithTimeSlot = {
        ...mockLoResource,
        timeSlot: { startTime: '2024-01-01T10:00:00Z', endTime: '2024-01-01T11:00:00Z' },
      };

      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={loResourceWithTimeSlot} />);

      // The access limit section has id="access-limit-resource-1" and contains the Info icon
      expect(screen.getByTestId('info-icon')).toBeInTheDocument();
    });
  });

  describe('Reviewer block', () => {
    it('showChecklistComment_reviewerRemarksSectionShown', () => {
      mockGetTranslation.mockImplementation((key: string) => {
        if (key === 'alm.module.reviewerRemarks') return 'Reviewer Remarks';
        return key;
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            showChecklistComment: true,
            checklistComment: 'Good work',
          }}
        />
      );

      expect(screen.getByText('Reviewer Remarks')).toBeInTheDocument();
      expect(screen.getByText('Good work')).toBeInTheDocument();
    });
  });

  describe('attemptDescription', () => {
    const multipleAttemptLoResource = (overrides: any = {}) => ({
      ...mockLoResource,
      multipleAttemptEnabled: true,
      hasContentDrivenAttemptTracking: false,
      multipleAttempt: {
        timeBetweenAttempts: 0,
        maxAttemptCount: 3,
        infiniteAttempts: false,
        stopAttemptOnSuccessfulComplete: false,
        attemptEndCriteria: 'COMPLETION',
        attemptDuration: 0,
        ...overrides,
      },
    });

    it('multipleAttempt_noQuiz_attemptDescriptionNotShown', () => {
      mockUseResource.mockReturnValue({ ...mockResource, hasQuiz: false });

      renderWithIntl(
        <PrimeModuleItem {...defaultProps} loResource={multipleAttemptLoResource()} />
      );

      expect(screen.queryByText('alm.mqa.attempt')).not.toBeInTheDocument();
    });

    it('multipleAttempt_hasQuiz_finite_notStarted_showsMaxAttemptCount', () => {
      mockUseResource.mockReturnValue({ ...mockResource, hasQuiz: true });

      renderWithIntl(
        <PrimeModuleItem {...defaultProps} loResource={multipleAttemptLoResource()} />
      );

      // getAttemptInfo renders with data-automationid="Test Module-mqa-maxAttemptCount"
      const el = document.querySelector('[data-automationid="Test Module-mqa-maxAttemptCount"]');
      expect(el).not.toBeNull();
      expect(el!.textContent).toBe('3');
    });

    it('multipleAttempt_hasQuiz_infinite_notStarted_showsInfiniteAttemptText', () => {
      mockGetTranslation.mockImplementation((key: string) => {
        if (key === 'alm.mqa.infiniteAttempt') return 'Unlimited';
        return key;
      });
      mockUseResource.mockReturnValue({ ...mockResource, hasQuiz: true });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={multipleAttemptLoResource({ infiniteAttempts: true })}
        />
      );

      expect(screen.getByText('Unlimited')).toBeInTheDocument();
    });

    it('multipleAttempt_hasQuiz_infinite_startedWithAttemptInfo_showsReattemptButtonViaShowReattemptButton', () => {
      // attemptDescription's `infiniteAttempts && dateStarted` branch takes a further
      // ternary on loResource.learnerAttemptInfo: truthy -> showReattemptButton(), falsy ->
      // displayNoLimitAttempt(). Every other infinite-attempt test above leaves dateStarted
      // unset, so it never reaches this branch at all — showReattemptButton() was fully
      // dead code as far as this suite could tell.
      mockUseResource.mockReturnValue({ ...mockResource, hasQuiz: true });
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [
          { id: 'resource-1', dateStarted: '2024-01-01', hasPassed: false, completed: false },
        ],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...multipleAttemptLoResource({ infiniteAttempts: true }),
            learnerAttemptInfo: { attemptsFinishedCount: 1, currentAttemptNumber: 1 },
          }}
        />
      );

      expect(screen.getByText('alm.mqa.reattempt')).toBeInTheDocument();
    });

    it.each([4, 20])(
      'completed and passed with %i of 20 attempts finished shows the success state even during cooldown',
      attemptsFinishedCount => {
        const attemptEndTime = new Date().toISOString();
        mockGetTranslation.mockImplementation((key: string) => {
          if (key === 'alm.mqa.moduleCompletes') return 'Module Completed';
          return key;
        });
        mockUseResource.mockReturnValue({ ...mockResource, hasQuiz: true });
        mockGetEnrollment.mockReturnValue({
          state: 'COMPLETED',
          loResourceGrades: [
            { id: 'resource-1', dateStarted: '2024-01-01', hasPassed: true, completed: true },
          ],
        });

        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{
              ...multipleAttemptLoResource({
                maxAttemptCount: 20,
                stopAttemptOnSuccessfulComplete: true,
                timeBetweenAttempts: 1,
              }),
              learnerAttemptInfo: {
                attemptsFinishedCount,
                currentAttemptNumber: attemptsFinishedCount,
                currentAttemptStartTime: '2024-01-01T00:00:00Z',
                currentAttemptEndTime: attemptEndTime,
                lastAttemptEndTime: attemptEndTime,
              },
            }}
          />
        );

        expect(screen.getByText('Module Completed')).toBeInTheDocument();
        expect(screen.getByRole('img', { name: 'Module Completed' })).toHaveClass('modulePassed');
        expect(screen.getByTestId('checkmark-icon')).toBeInTheDocument();
        expect(screen.queryByText('alm.mqa.reattempt')).not.toBeInTheDocument();
        expect(screen.queryByText('alm.mqa.noAttemptLeft')).not.toBeInTheDocument();
        expect(screen.queryByText(/^alm\.mqa\.attemptsLeft:/)).not.toBeInTheDocument();
      }
    );
  });

  describe('reattemptHandler', () => {
    const reattemptSetup = (timeBetweenAttempts: number, lastAttemptEndTime: string) => {
      mockUseResource.mockReturnValue({ ...mockResource, hasQuiz: true });
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [
          { id: 'resource-1', dateStarted: '2024-01-01', hasPassed: false, completed: false },
        ],
      });
      return {
        ...mockLoResource,
        multipleAttemptEnabled: true,
        hasContentDrivenAttemptTracking: false,
        multipleAttempt: {
          timeBetweenAttempts,
          maxAttemptCount: 3,
          infiniteAttempts: false,
          stopAttemptOnSuccessfulComplete: false,
          attemptEndCriteria: 'COMPLETION',
          attemptDuration: 0,
        },
        learnerAttemptInfo: {
          attemptsFinishedCount: 1,
          currentAttemptNumber: 1,
          lastAttemptEndTime,
          currentAttemptStartTime: '2024-01-01T09:00:00Z',
          currentAttemptEndTime: lastAttemptEndTime,
        },
      };
    };

    it('reattemptButton_lockedBetweenAttempts_alertShown_playerNotLaunched', () => {
      const loResource = reattemptSetup(60, '2099-01-01T00:00:00Z');
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={loResource}
          launchPlayerHandler={launchPlayerHandler}
        />
      );

      const reattemptBtn = screen.getByText('alm.mqa.reattempt').closest('button')!;
      userEvent.click(reattemptBtn);

      expect(mockAlmAlert).toHaveBeenCalledWith(
        true,
        'alm.mqa.module.locked.message',
        expect.any(String)
      );
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('reattemptButton_notLocked_launchPlayerCalled', () => {
      const loResource = reattemptSetup(0, '2024-01-01T10:00:00Z');
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={loResource}
          launchPlayerHandler={launchPlayerHandler}
        />
      );

      const reattemptBtn = screen.getByText('alm.mqa.reattempt').closest('button')!;
      userEvent.click(reattemptBtn);

      expect(mockAlmAlert).not.toHaveBeenCalled();
      expect(launchPlayerHandler).toHaveBeenCalledTimes(1);
    });
  });

  describe('COMPLETION cooldown', () => {
    const attemptStartedAt = '2026-11-11T10:40:29.000Z';
    const attemptEndedAt = '2026-11-11T10:40:39.000Z';
    const makeResource = (
      attemptInfo: Partial<LearnerAttemptInfo> = {},
      attemptEndCriteria = 'COMPLETION'
    ) => ({
      ...mockLoResource,
      multipleAttemptEnabled: true,
      multipleAttempt: {
        maxAttemptCount: 20,
        infiniteAttempts: false,
        attemptEndCriteria,
        stopAttemptOnSuccessfulComplete: true,
        attemptDuration: 0,
        timeBetweenAttempts: 1,
      },
      learnerAttemptInfo: {
        attemptsFinishedCount: 4,
        currentAttemptNumber: 5,
        currentAttemptStartTime: attemptStartedAt,
        lastAttemptEndTime: attemptStartedAt,
        ...attemptInfo,
      },
    });

    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2026-11-11T10:40:49.000Z'));
      mockUseResource.mockReturnValue({ ...mockResource, hasQuiz: true });
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [
          { id: 'resource-1', dateStarted: attemptStartedAt, hasPassed: false, completed: false },
        ],
      });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it.each([0, 4])(
      'unfinished attempt after %i finished attempts allows Continue, module launch and Reattempt',
      attemptsFinishedCount => {
        const launchPlayerHandler = jest.fn();
        const setTimeBetweenAttemptEnabled = jest.fn();
        const { container } = renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={makeResource({
              attemptsFinishedCount,
              currentAttemptNumber: attemptsFinishedCount + 1,
            })}
            launchPlayerHandler={launchPlayerHandler}
            setTimeBetweenAttemptEnabled={setTimeBetweenAttemptEnabled}
          />
        );
        const header = container.querySelector('[data-test="resource-1"]')!;
        const reattempt = screen.getByText('alm.mqa.reattempt').closest('button')!;

        expect(setTimeBetweenAttemptEnabled).toHaveBeenLastCalledWith(false);
        expect(reattempt).not.toHaveClass('reattemptButtonDisabled');
        userEvent.click(header);
        expect(launchPlayerHandler).toHaveBeenLastCalledWith(
          expect.objectContaining({ isResetRequired: false })
        );
        fireEvent.keyDown(header, { key: 'Enter' });
        expect(launchPlayerHandler).toHaveBeenCalledTimes(2);
        userEvent.click(reattempt);
        expect(launchPlayerHandler).toHaveBeenLastCalledWith(
          expect.objectContaining({ isResetRequired: true })
        );
        expect(launchPlayerHandler).toHaveBeenCalledTimes(3);
        expect(mockAlmAlert).not.toHaveBeenCalled();
      }
    );

    it.each(['ended', 'cleared', 'counted'])(
      'finished attempt with %s current-attempt fields blocks all entry points until the cooldown expires',
      currentAttemptState => {
        mockGetEnrollment.mockReturnValue({
          state: 'ACTIVE',
          loResourceGrades: [
            { id: 'resource-1', dateStarted: attemptStartedAt, hasPassed: false, completed: true },
          ],
        });
        const loResource = makeResource({
          attemptsFinishedCount: 5,
          ...(currentAttemptState === 'ended'
            ? {
                currentAttemptEndTime: attemptEndedAt,
                lastAttemptEndTime: '2026-11-11T10:39:00.000Z',
              }
            : {
                ...(currentAttemptState === 'cleared'
                  ? { currentAttemptNumber: 0, currentAttemptStartTime: '' }
                  : {}),
                lastAttemptEndTime: attemptEndedAt,
              }),
        });
        const launchPlayerHandler = jest.fn();
        const setTimeBetweenAttemptEnabled = jest.fn();
        const module = (resource: typeof loResource) => (
          <IntlProvider locale="en" messages={{}}>
            <PrimeModuleItem
              {...defaultProps}
              loResource={resource}
              launchPlayerHandler={launchPlayerHandler}
              setTimeBetweenAttemptEnabled={setTimeBetweenAttemptEnabled}
            />
          </IntlProvider>
        );
        const { container, rerender } = render(module(makeResource()));
        expect(setTimeBetweenAttemptEnabled).toHaveBeenLastCalledWith(false);

        rerender(module(loResource));
        const header = container.querySelector('[data-test="resource-1"]')!;
        const reattempt = screen.getByText('alm.mqa.reattempt').closest('button')!;

        expect(setTimeBetweenAttemptEnabled).toHaveBeenLastCalledWith(true);
        expect(reattempt).toHaveClass('reattemptButtonDisabled');
        userEvent.click(header);
        fireEvent.keyDown(header, { key: 'Enter' });
        userEvent.click(reattempt);
        expect(launchPlayerHandler).not.toHaveBeenCalled();
        expect(mockAlmAlert).toHaveBeenCalledTimes(3);
        expect(mockAlmAlert).toHaveBeenLastCalledWith(
          true,
          'alm.mqa.module.locked.message',
          expect.any(String)
        );

        jest.setSystemTime(new Date(new Date(attemptEndedAt).getTime() + 60000));
        rerender(module({ ...loResource }));

        expect(setTimeBetweenAttemptEnabled).toHaveBeenLastCalledWith(false);
        expect(reattempt).not.toHaveClass('reattemptButtonDisabled');
        userEvent.click(header);
        expect(launchPlayerHandler).toHaveBeenLastCalledWith(
          expect.objectContaining({ isResetRequired: false })
        );
        userEvent.click(reattempt);
        expect(launchPlayerHandler).toHaveBeenLastCalledWith(
          expect.objectContaining({ isResetRequired: true })
        );
        expect(launchPlayerHandler).toHaveBeenCalledTimes(2);
      }
    );

    it('PLAYER_CLOSE still applies the cooldown even with a current attempt', () => {
      const launchPlayerHandler = jest.fn();
      const setTimeBetweenAttemptEnabled = jest.fn();
      const { container } = renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={makeResource({}, 'PLAYER_CLOSE')}
          launchPlayerHandler={launchPlayerHandler}
          setTimeBetweenAttemptEnabled={setTimeBetweenAttemptEnabled}
        />
      );

      expect(setTimeBetweenAttemptEnabled).toHaveBeenLastCalledWith(true);
      userEvent.click(container.querySelector('[data-test="resource-1"]')!);
      userEvent.click(screen.getByText('alm.mqa.reattempt').closest('button')!);
      expect(launchPlayerHandler).not.toHaveBeenCalled();
      expect(mockAlmAlert).toHaveBeenCalledTimes(2);
    });
  });

  describe('calculateAttemptsLeft / attemptDescription — attempts-exhausted branches', () => {
    const baseAttemptLoResource = (overrides: any) => {
      mockUseResource.mockReturnValue({ ...mockResource, hasQuiz: true });
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [
          { id: 'resource-1', dateStarted: '2024-01-01', hasPassed: false, completed: false },
        ],
      });
      return {
        ...mockLoResource,
        multipleAttemptEnabled: true,
        hasContentDrivenAttemptTracking: false,
        ...overrides,
      };
    };

    it('PLAYER_CLOSE criteria with attempts over the max → 1 attempt left, reattempt button shown (not locked out)', () => {
      // remainingCount = maxAttemptCount(2) - currentAttemptNumber(5) = -3 (< 0), so
      // calculateAttemptsLeft falls through to the PLAYER_CLOSE branch and returns 1
      // (not the final `return 0` fallback) — the branch the audit named as UNCOVERED.
      const loResource = baseAttemptLoResource({
        multipleAttempt: {
          maxAttemptCount: 2,
          infiniteAttempts: false,
          attemptEndCriteria: 'PLAYER_CLOSE',
          stopAttemptOnSuccessfulComplete: false,
          attemptDuration: 0,
        },
        learnerAttemptInfo: {
          attemptsFinishedCount: 0,
          currentAttemptNumber: 5,
          currentAttemptStartTime: '2024-01-01T09:00:00Z',
          currentAttemptEndTime: '2024-01-01T10:00:00Z',
        },
      });

      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={loResource} />);

      expect(document.querySelector('.noAttemptLeft')).toBeNull();
      expect(screen.getByText('alm.mqa.reattempt')).toBeInTheDocument();
      expect(screen.getByText('alm.mqa.attemptsLeft: 1')).toBeInTheDocument();
    });

    it('non-PLAYER_CLOSE criteria with attempts exhausted exactly → shows the no-attempts-left label', () => {
      // remainingCount = maxAttemptCount(1) - attemptsFinished(1) = 0 (>= 0), so this
      // returns 0 directly without ever reaching the PLAYER_CLOSE branch above —
      // attemptsLeft<=0 then drives attemptDescription's noAttemptLeft branch, which
      // the audit flagged as EXEC-ONLY (reached by other tests but never asserted).
      const loResource = baseAttemptLoResource({
        multipleAttempt: {
          maxAttemptCount: 1,
          infiniteAttempts: false,
          attemptEndCriteria: 'COMPLETION',
          stopAttemptOnSuccessfulComplete: false,
          attemptDuration: 0,
        },
        learnerAttemptInfo: {
          attemptsFinishedCount: 1,
          currentAttemptNumber: 1,
          currentAttemptStartTime: '2024-01-01T09:00:00Z',
          currentAttemptEndTime: '2024-01-01T10:00:00Z',
        },
      });

      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={loResource} />);

      expect(document.querySelector('.noAttemptLeft')?.textContent).toBe('alm.mqa.noAttemptLeft');
      expect(screen.queryByText('alm.mqa.reattempt')).not.toBeInTheDocument();
    });
  });

  describe('timeBetweenAttempt lockout effect', () => {
    it('futureLockoutTime_setTimeBetweenAttemptEnabledTrue', () => {
      const setTimeBetweenAttemptEnabled = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          setTimeBetweenAttemptEnabled={setTimeBetweenAttemptEnabled}
          loResource={{
            ...mockLoResource,
            multipleAttemptEnabled: true,
            multipleAttempt: {
              timeBetweenAttempts: 60,
              maxAttemptCount: 3,
              infiniteAttempts: false,
            },
            learnerAttemptInfo: {
              attemptsFinishedCount: 1,
              lastAttemptEndTime: '2099-01-01T00:00:00Z',
              currentAttemptNumber: 1,
            },
          }}
        />
      );

      expect(setTimeBetweenAttemptEnabled).toHaveBeenCalledWith(true);
    });

    it('noLearnerAttemptInfo_setTimeBetweenAttemptEnabledFalse', () => {
      const setTimeBetweenAttemptEnabled = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          setTimeBetweenAttemptEnabled={setTimeBetweenAttemptEnabled}
          loResource={{ ...mockLoResource, multipleAttemptEnabled: true }}
        />
      );

      expect(setTimeBetweenAttemptEnabled).toHaveBeenCalledWith(false);
    });
  });

  describe('Resize listener cleanup', () => {
    it('unmount_removesResizeEventListener', () => {
      const removeListenerSpy = jest.spyOn(window, 'removeEventListener');
      const { unmount } = renderWithIntl(<PrimeModuleItem {...defaultProps} />);

      unmount();

      expect(removeListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function));
      removeListenerSpy.mockRestore();
    });
  });

  describe('Deep Link Auto-Play', () => {
    const deepLinkLoResource = {
      ...mockLoResource,
      id: 'course:12345_67890_13549656_0',
    };

    afterEach(() => {
      act(() => cleanup());
      window.location.hash = '';
    });

    it('deepLinkModuleIdMatch_notEnrolled_enrollOnModuleClickCalled', () => {
      window.location.hash = '#/course/12345/instance/67890?moduleId=13549656_0';
      mockCheckIsEnrolled.mockReturnValue(false);
      mockGetEnrollment.mockReturnValue(null);
      const setEnrollViaModuleClick = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={deepLinkLoResource}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
        />
      );

      expect(setEnrollViaModuleClick).toHaveBeenCalledWith({
        id: 'training-1',
        moduleId: 'course:12345_67890_13549656_0',
        instanceId: 'instance-1',
        isMultienrolled: false,
        isAutoPlay: true,
        skipPlayerLaunch: false,
        launchMode: 'EMBED',
        moduleType: 'Elearning',
      });
    });

    it('deepLinkModuleIdMatch_enrolled_playerLaunchedWithoutEnroll', () => {
      window.location.hash = '#/course/12345/instance/67890?moduleId=13549656_0';
      const launchPlayerHandler = jest.fn();
      const setEnrollViaModuleClick = jest.fn();
      const overview = require('@utils/overview');

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={deepLinkLoResource}
          launchPlayerHandler={launchPlayerHandler}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
        />
      );

      expect(setEnrollViaModuleClick).not.toHaveBeenCalled();
      expect(launchPlayerHandler).toHaveBeenCalledWith({
        id: 'training-1',
        moduleId: 'course:12345_67890_13549656_0',
        trainingInstanceId: 'instance-1',
        isMultienrolled: false,
        isResetRequired: false,
        isAutoPlay: true,
      });
      expect(overview.notifyParentToCleanModuleParams).toHaveBeenCalled();
    });

    it('deepLinkModuleInPathFormat_enrolled_urlCleanedAndPostMessageSent', () => {
      window.location.hash = '#/course/12345/instance/67890/module/13549656_0';
      const overview = require('@utils/overview');

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={deepLinkLoResource}
        />
      );

      expect(overview.notifyParentToCleanModuleParams).toHaveBeenCalled();
    });

    it('deepLinkModuleIdMatch_moduleLocked_alertShownAndNoUrlCleanup', () => {
      // allowLaunch is false when multipleAttemptEnabled=true, attempts exhausted (reattempt+revisit both false)
      window.location.hash = '#/course/12345/instance/67890?moduleId=13549656_0';
      const lockedLoResource = {
        ...deepLinkLoResource,
        multipleAttemptEnabled: true,
        multipleAttempt: { maxAttemptCount: 3, infiniteAttempts: false, timeBetweenAttempts: 0 },
      };
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'course:12345_67890_13549656_0', dateStarted: '2024-01-01', completed: false }],
      });
      mockIsReattemptAllowed.mockReturnValue(false);
      mockIsRevisitAllowed.mockReturnValue(false);
      const overview = require('@utils/overview');

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={lockedLoResource}
        />
      );

      expect(mockAlmAlert).toHaveBeenCalledWith(true, expect.anything(), expect.anything());
      expect(overview.notifyParentToCleanModuleParams).not.toHaveBeenCalled();
    });

    it('deepLinkModuleIdMismatch_autoPlayNotTriggered', () => {
      window.location.hash = '#/course/12345/instance/67890?moduleId=99999_0';
      mockCheckIsEnrolled.mockReturnValue(false);
      mockGetEnrollment.mockReturnValue(null);
      const setEnrollViaModuleClick = jest.fn();
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={deepLinkLoResource}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
          launchPlayerHandler={launchPlayerHandler}
        />
      );

      expect(setEnrollViaModuleClick).not.toHaveBeenCalled();
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('noModuleIdInUrl_autoPlayNotTriggered', () => {
      window.location.hash = '#/course/12345/instance/67890';
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={deepLinkLoResource}
          launchPlayerHandler={launchPlayerHandler}
        />
      );

      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('retiredInstance_deepLinkModuleIdMatch_autoPlayNotTriggered', () => {
      window.location.hash = '#/course/12345/instance/67890?moduleId=13549656_0';
      mockCheckIsEnrolled.mockReturnValue(false);
      mockGetEnrollment.mockReturnValue(null);
      const setEnrollViaModuleClick = jest.fn();
      const launchPlayerHandler = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={deepLinkLoResource}
          trainingInstance={{ ...mockTrainingInstance, state: 'Retired' }}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
          launchPlayerHandler={launchPlayerHandler}
        />
      );

      expect(setEnrollViaModuleClick).not.toHaveBeenCalled();
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('deepLinkModuleIdWithoutSuffix_normalized_enrollOnModuleClickCalled', () => {
      window.location.hash = '#/course/12345/instance/67890?moduleId=13549656';
      mockCheckIsEnrolled.mockReturnValue(false);
      mockGetEnrollment.mockReturnValue(null);
      const setEnrollViaModuleClick = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={deepLinkLoResource}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
        />
      );

      expect(setEnrollViaModuleClick).toHaveBeenCalledWith({
        id: 'training-1',
        moduleId: 'course:12345_67890_13549656_0',
        instanceId: 'instance-1',
        isMultienrolled: false,
        isAutoPlay: true,
        skipPlayerLaunch: false,
        launchMode: 'EMBED',
        moduleType: 'Elearning',
      });
    });

    it('deepLinkModuleInPathFormat_enrollOnModuleClickCalled', () => {
      window.location.hash = '#/course/12345/instance/67890/module/13549656_0';
      mockCheckIsEnrolled.mockReturnValue(false);
      mockGetEnrollment.mockReturnValue(null);
      const setEnrollViaModuleClick = jest.fn();

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={deepLinkLoResource}
          setEnrollViaModuleClick={setEnrollViaModuleClick}
        />
      );

      expect(setEnrollViaModuleClick).toHaveBeenCalledWith({
        id: 'training-1',
        moduleId: 'course:12345_67890_13549656_0',
        instanceId: 'instance-1',
        isMultienrolled: false,
        isAutoPlay: true,
        skipPlayerLaunch: false,
        launchMode: 'EMBED',
        moduleType: 'Elearning',
      });
    });

    it('deepLinkModuleIdMatch_errorCase_notifyParentCalledOnUnmount', async () => {
      // Error case (locked module): notifyParentToCleanModuleParams is never called by resourceClickHandler.
      // Unmount cleanup is the fallback — calls it so back navigation doesn't re-trigger autoplay.
      window.location.hash = '#/course/12345/instance/67890?moduleId=13549656_0';
      const lockedLoResource = {
        ...deepLinkLoResource,
        multipleAttemptEnabled: true,
        multipleAttempt: { maxAttemptCount: 3, infiniteAttempts: false, timeBetweenAttempts: 0 },
      };
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'course:12345_67890_13549656_0', dateStarted: '2024-01-01', completed: false }],
      });
      mockIsReattemptAllowed.mockReturnValue(false);
      mockIsRevisitAllowed.mockReturnValue(false);

      const overview = require('@utils/overview');
      const { unmount } = renderWithIntl(
        <PrimeModuleItem {...defaultProps} loResource={lockedLoResource} />
      );

      await act(async () => {});
      overview.notifyParentToCleanModuleParams.mockClear();
      act(() => {
        unmount();
      });

      expect(overview.notifyParentToCleanModuleParams).toHaveBeenCalledTimes(1);
    });

    it('deepLinkModuleIdMatch_playerLaunched_notifyParentCalledOnUnmount', async () => {
      // Success case: notifyParentToCleanModuleParams was called by resourceClickHandler on player launch.
      // Unmount cleanup calls it again — idempotent because notifyParentToCleanModuleParams only
      // calls replaceState when hash is still dirty.
      window.location.hash = '#/course/12345/instance/67890?moduleId=13549656_0';

      const overview = require('@utils/overview');
      const { unmount } = renderWithIntl(
        <PrimeModuleItem {...defaultProps} loResource={deepLinkLoResource} />
      );

      await act(async () => {});
      overview.notifyParentToCleanModuleParams.mockClear();
      act(() => { unmount(); });

      expect(overview.notifyParentToCleanModuleParams).toHaveBeenCalledTimes(1);
    });

    it('noDeepLink_noCleanupOnUnmount', () => {
      // Normal navigation — no moduleId, autoPlayTriggered stays false, unmount does nothing.
      window.location.hash = '#/course/12345/instance/67890';

      const overview = require('@utils/overview');
      const { unmount } = renderWithIntl(
        <PrimeModuleItem {...defaultProps} loResource={deepLinkLoResource} />
      );

      act(() => {
        unmount();
      });

      expect(overview.notifyParentToCleanModuleParams).not.toHaveBeenCalled();
    });
  });

  describe('Weightage badge', () => {
    beforeEach(() => {
      mockUseUserContext.mockReturnValue({
        user: { ...mockUser, account: { ...mockUser.account, gradebookVisibleLearner: true } },
      });
    });

    it('shows the weight percent label when the gradebook is enabled and the module has positive weight', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          training={{ ...mockTraining, gradebookEnabled: true, gradebookVisibleLearner: true }}
          loResource={{
            ...mockLoResource,
            weight: 40,
            resources: [{ contentType: 'SCORM2004' }],
          }}
        />
      );
      const badge = document.querySelector('[data-automationid="Test Module-weightage"]');
      expect(badge).not.toBeNull();
      expect(badge?.textContent).toContain('alm.overview.weightage.percent');
    });

    it('shows the weight percent label when the gradebook is enabled and the module has positive weight for Video', () => {
      mockUseResource.mockReturnValue({ ...mockResource, contentType: 'VIDEO' });
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          training={{ ...mockTraining, gradebookEnabled: true, gradebookVisibleLearner: true }}
          loResource={{
            ...mockLoResource,
            resourceType: ELEARNING,
            weight: 40,
            resources: [{ contentType: 'SCORM2004' }],
          }}
        />
      );
      const badge = document.querySelector('[data-automationid="Test Module-weightage"]');
      expect(badge).not.toBeNull();
      expect(badge?.textContent).toContain('alm.overview.weightage.percent');
    });

    it('shows the no-weightage label when the gradebook is enabled and module weight is unset', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          training={{ ...mockTraining, gradebookEnabled: true, gradebookVisibleLearner: true }}
          loResource={{ ...mockLoResource, weight: undefined }}
        />
      );
      const badge = document.querySelector('[data-automationid="Test Module-weightage"]');
      expect(badge).not.toBeNull();
      expect(badge?.textContent).toBe('alm.overview.weightage.none');
    });

    it('shows the zero percent label when the gradebook is enabled and module weight is zero', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          training={{ ...mockTraining, gradebookEnabled: true, gradebookVisibleLearner: true }}
          loResource={{
            ...mockLoResource,
            resourceType: ELEARNING,
            weight: 0,
            resources: [{ contentType: 'SCORM2004' }],
          }}
        />
      );
      const badge = document.querySelector('[data-automationid="Test Module-weightage"]');
      expect(badge).not.toBeNull();
      expect(badge?.textContent).toBe('alm.overview.weightage.none');
    });

    it.each(['Pre Work', 'Test Out'])(
      'does not render the weightage badge for %s modules',
      loResourceType => {
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            training={{ ...mockTraining, gradebookEnabled: true, gradebookVisibleLearner: true }}
            loResource={{ ...mockLoResource, loResourceType, weight: 40 }}
          />
        );
        expect(document.querySelector('[data-automationid="Test Module-weightage"]')).toBeNull();
      }
    );

    it('does not render the weightage badge when the gradebook is disabled', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          training={{ ...mockTraining, gradebookEnabled: false, gradebookVisibleLearner: true }}
          loResource={{
            ...mockLoResource,
            weight: 40,
            resources: [{ contentType: 'SCORM2004' }],
          }}
        />
      );
      expect(document.querySelector('[data-automationid="Test Module-weightage"]')).toBeNull();
    });
  });

  describe('Module scoring label', () => {
    it.each([
      ['HIGHEST', 'alm.overview.moduleScoring.highest'],
      ['LATEST', 'alm.overview.moduleScoring.latest'],
    ])(
      'shows %s scoring label when multipleAttemptEnabled and moduleScoring is set',
      (moduleScoring, expectedKey) => {
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{
              ...mockLoResource,
              multipleAttemptEnabled: true,
              multipleAttempt: {
                moduleScoring,
                maxAttemptCount: 3,
                infiniteAttempts: false,
              },
            }}
          />
        );
        expect(screen.getByText(expectedKey)).toBeInTheDocument();
      }
    );

    it('hides scoring label when multipleAttemptEnabled is false even if moduleScoring is set', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            multipleAttemptEnabled: false,
            multipleAttempt: {
              moduleScoring: 'LATEST',
              maxAttemptCount: 3,
              infiniteAttempts: false,
            },
          }}
        />
      );
      expect(screen.queryByText('alm.overview.moduleScoring.highest')).not.toBeInTheDocument();
      expect(screen.queryByText('alm.overview.moduleScoring.latest')).not.toBeInTheDocument();
    });

    it('does not load highest or latest scoring labels when module scoring is not defined', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            multipleAttemptEnabled: true,
            multipleAttempt: { maxAttemptCount: 3, infiniteAttempts: false },
          }}
        />
      );
      expect(screen.queryByText('alm.overview.moduleScoring.highest')).not.toBeInTheDocument();
      expect(screen.queryByText('alm.overview.moduleScoring.latest')).not.toBeInTheDocument();
    });
  });

  describe('Session location geography (line 3)', () => {
    // A classroom module with session details renders the location block.
    const classroomResource = {
      ...mockResource,
      contentType: 'Classroom',
      dateStart: '2024-01-01T10:00:00Z',
      completionDeadline: '2024-01-01T11:00:00Z',
      room: {
        roomName: 'Berlin Workshop Hall',
        roomInfo: 'Main workshop space',
        city: 'Munich',
        countryName: 'Germany',
        stateName: 'Bavaria',
        url: 'https://rooms.example.com/berlin',
      },
    };
    const classroomLoResource = { ...mockLoResource, resourceType: 'Classroom' };

    const renderClassroom = () => {
      mockUseResource.mockReturnValue(classroomResource);
      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={classroomLoResource} />);
    };

    describe('instructor names', () => {
      it('rendersEachInstructorOnItsOwnTruncatedRow_commaOutsideNameExceptLast', () => {
        const longName = 'Pemberton Kensington Alexander '.repeat(8).trim();
        mockUseResource.mockReturnValue({
          ...classroomResource,
          instructorNames: [longName, 'Bjørn Håkon Larsen'],
        });
        const { container } = renderWithIntl(
          <PrimeModuleItem {...defaultProps} loResource={classroomLoResource} />
        );

        const rows = container.querySelectorAll('.instructorNames > .instructorNameRow');
        expect(rows).toHaveLength(2);
        const [first, last] = Array.from(rows);
        expect(first.querySelector('.instructorName')).toHaveAttribute('title', longName);
        expect(first.querySelector('.instructorName')).toHaveTextContent(longName);
        expect(first).toHaveTextContent(`${longName},`);
        expect(last.querySelector('.instructorName')).toHaveAttribute('title', 'Bjørn Håkon Larsen');
        expect(last.textContent).toBe('Bjørn Håkon Larsen');
      });

      it('noInstructors_showsNotAvailableWithoutRows', () => {
        mockUseResource.mockReturnValue({ ...classroomResource, instructorNames: [] });
        const { container } = renderWithIntl(
          <PrimeModuleItem {...defaultProps} loResource={classroomLoResource} />
        );

        const list = container.querySelector('.instructorNames');
        expect(list?.querySelectorAll('.instructorNameRow')).toHaveLength(0);
        expect(list?.textContent).not.toBe('');
      });
    });

    it('renders the country > state > city breadcrumb when structured location is enabled', () => {
      mockIsStructuredLocationEnabled.mockReturnValue(true);
      renderClassroom();
      expect(screen.getByText('Germany > Bavaria > Munich')).toBeInTheDocument();
    });

    it('renders only the city when structured location is disabled', () => {
      mockIsStructuredLocationEnabled.mockReturnValue(false);
      renderClassroom();
      expect(screen.getByText('Munich')).toBeInTheDocument();
      expect(screen.queryByText(/Germany >/)).not.toBeInTheDocument();
    });

    it('hides the geography line when there is no location data', () => {
      mockIsStructuredLocationEnabled.mockReturnValue(true);
      mockUseResource.mockReturnValue({
        ...classroomResource,
        room: { roomName: 'Berlin Workshop Hall', roomInfo: '', city: '', url: '' },
      });
      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={classroomLoResource} />);
      // Room block still renders (room name shown) but no geography row.
      expect(screen.getByText('Berlin Workshop Hall')).toBeInTheDocument();
      expect(screen.queryByText(/Munich|Germany/)).not.toBeInTheDocument();
    });

    it('renders the room block without crashing when structured location is off and no city', () => {
      // Legacy account, room has no city → geography row hidden, no error.
      mockIsStructuredLocationEnabled.mockReturnValue(false);
      mockUseResource.mockReturnValue({
        ...classroomResource,
        room: { roomName: 'Berlin Workshop Hall', roomInfo: 'Main space', city: '', url: '' },
      });
      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={classroomLoResource} />);
      expect(screen.getByText('Berlin Workshop Hall')).toBeInTheDocument();
      expect(screen.queryByText(/Germany >/)).not.toBeInTheDocument();
    });
  });

  describe('VC session link — completion-deadline guard (handleVcUrlClick)', () => {
    // isConnectorTypeModule && isSessionPassed gates whether clicking the session link
    // shows a "session completed" confirmation instead of opening the meeting location.
    const connectorResource = (completionDeadline: string) => ({
      ...mockResource,
      contentType: 'Virtual Classroom',
      dateStart: '2024-01-01T10:00:00Z', // in the past, so canStartVcModule() stays true
      completionDeadline,
      location: 'https://vc.example.com/session',
    });
    const connectorLoResource = {
      ...mockLoResource,
      resourceType: 'Virtual Classroom',
      vcHostingSystem: 'CONNECTOR',
    };

    it('session past its completion deadline → shows the session-completed confirmation, does not open the window', () => {
      const confirmationFn = jest.fn();
      mockUseConfirmationAlert.mockReturnValue([confirmationFn]);
      mockUseResource.mockReturnValue(connectorResource('2000-01-01T00:00:00Z'));
      const windowOpenSpy = jest.spyOn(window, 'open').mockImplementation(() => null);

      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={connectorLoResource} />);
      fireEvent.click(document.querySelector('[data-automationid="Test Module-url"]')!);

      expect(confirmationFn).toHaveBeenCalledWith('Information', 'alm.vc.url.sessionCompleted', 'Ok');
      expect(windowOpenSpy).not.toHaveBeenCalled();
      windowOpenSpy.mockRestore();
    });

    it('session before its completion deadline → opens the session location, shows no confirmation', () => {
      const confirmationFn = jest.fn();
      mockUseConfirmationAlert.mockReturnValue([confirmationFn]);
      mockUseResource.mockReturnValue(connectorResource('2999-01-01T00:00:00Z'));
      const windowOpenSpy = jest.spyOn(window, 'open').mockImplementation(() => null);

      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={connectorLoResource} />);
      fireEvent.click(document.querySelector('[data-automationid="Test Module-url"]')!);

      expect(confirmationFn).not.toHaveBeenCalled();
      expect(windowOpenSpy).toHaveBeenCalledWith(
        'https://vc.example.com/session',
        '_blank',
        'noreferrer'
      );
      windowOpenSpy.mockRestore();
    });
  });

  describe('VC session recordings', () => {
    // The recordings block is gated by isVC && (isEnrolled || isParentFlexLP) &&
    // sessionRecordingInfo?.length > 0, and the component's own sessionRecordingInfo
    // useMemo filters out entries with isHidden. No test in this file has ever set
    // loResource.sessionRecordingInfo, so this whole block — including the isHidden
    // filter and the real buildRecordingLaunchUrl/isALMVC helpers — was untested.
    const vcResourceWithSession = {
      ...mockResource,
      contentType: 'Virtual Classroom',
      dateStart: '2024-01-01T10:00:00Z',
      completionDeadline: '2024-01-01T11:00:00Z',
    };
    const vcLoResource = { ...mockLoResource, resourceType: 'Virtual Classroom' };

    it('enrolledVCWithRecordings_showsVisibleRecording_hidesHiddenRecording', () => {
      mockUseResource.mockReturnValue(vcResourceWithSession);

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...vcLoResource,
            sessionRecordingInfo: [
              { name: 'Session 1 Recording', url: 'https://rec.example.com/1', isHidden: false },
              { name: 'Hidden Recording', url: 'https://rec.example.com/2', isHidden: true },
            ],
          }}
        />
      );

      expect(screen.getByText('Session 1 Recording')).toBeInTheDocument();
      expect(screen.queryByText('Hidden Recording')).not.toBeInTheDocument();
    });
  });

  describe('getTimeInfo — same-day vs multi-day date formatting', () => {
    const sessionResource = () => ({
      ...mockResource,
      contentType: 'Classroom',
      dateStart: '2024-03-10T09:00:00Z',
      completionDeadline: '2024-03-12T17:00:00Z',
    });
    const classroomLoResource = { ...mockLoResource, resourceType: 'Classroom' };

    it('same day → shows only the single formatted start date, not a range', () => {
      const timezoneUtils = require('@utils/timezoneUtils');
      timezoneUtils.isSameDayInTimezone.mockReturnValue(true);
      mockUseResource.mockReturnValue(sessionResource());
      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={classroomLoResource} />);

      const dateSpan = document.querySelector('[data-automationid="Test Module-dateAndTime"]');
      expect(dateSpan?.textContent).toContain('2024-03-10T09:00:00Z');
      expect(dateSpan?.textContent).not.toContain('2024-03-12T17:00:00Z');
    });

    it('spans multiple days → shows the start/end date-range message instead', () => {
      const timezoneUtils = require('@utils/timezoneUtils');
      timezoneUtils.isSameDayInTimezone.mockReturnValue(false);
      mockUseResource.mockReturnValue(sessionResource());
      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={classroomLoResource} />);

      const dateSpan = document.querySelector('[data-automationid="Test Module-dateAndTime"]');
      expect(dateSpan?.textContent).toContain('alm.overview.vc.date');
    });
  });

  describe('Credit duration', () => {
    // Credit duration is gated by the account-level enableCreditDuration flag.
    // For a classroom/VC module with session details it renders inside the sessions
    // metadata template (with the credit-duration icon); for every other module type
    // it renders as a compact line (no icon) beside the module duration.
    const withCreditDurationFlag = (enabled: boolean) =>
      mockUseUserContext.mockReturnValue({
        user: { ...mockUser, account: { ...mockUser.account, enableCreditDuration: enabled } },
      });

    const classroomResource = {
      ...mockResource,
      contentType: 'Classroom',
      dateStart: '2024-01-01T10:00:00Z',
      completionDeadline: '2024-01-01T11:00:00Z',
    };
    const classroomLoResource = { ...mockLoResource, resourceType: 'Classroom' };

    describe('when enableCreditDuration is on', () => {
      beforeEach(() => withCreditDurationFlag(true));

      it('renders the session credit duration block when creditDuration is greater than zero', () => {
        mockUseResource.mockReturnValue(classroomResource);

        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{ ...classroomLoResource, creditDuration: 60 }}
          />
        );

        expect(screen.getByTestId('credit-duration')).toBeInTheDocument();
        expect(screen.getByText('alm.overview.session.creditDuration.header')).toBeInTheDocument();
        expect(screen.getByText('60')).toBeInTheDocument();
      });

      it('renders the credit duration when creditDuration is zero (zero is a valid value)', () => {
        mockUseResource.mockReturnValue(classroomResource);

        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{ ...classroomLoResource, creditDuration: 0 }}
          />
        );

        expect(screen.getByTestId('credit-duration')).toBeInTheDocument();
        expect(screen.getByText('0')).toBeInTheDocument();
      });

      it('renders the compact credit duration for a self-paced (elearning) module', () => {
        // Elearning has no sessions metadata template, so credit duration appears as
        // the compact line beside the duration — without the session icon.
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{ ...mockLoResource, resourceType: ELEARNING, creditDuration: 45 }}
          />
        );

        const compact = document.querySelector('[data-automationid="Test Module-creditDuration"]');
        expect(compact).not.toBeNull();
        expect(compact!.textContent).toContain('45');
        expect(screen.queryByTestId('credit-duration')).not.toBeInTheDocument();
      });

      it('does not render the credit duration when creditDuration is not set', () => {
        mockUseResource.mockReturnValue(classroomResource);

        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{ ...classroomLoResource, creditDuration: undefined }}
          />
        );

        expect(screen.queryByTestId('credit-duration')).not.toBeInTheDocument();
        expect(
          document.querySelector('[data-automationid="Test Module-creditDuration"]')
        ).toBeNull();
      });

      it('renders the compact credit duration for a classroom/VC module without session details', () => {
        // isClassroomOrVC && !hasSessionDetails: getSessionsTemplate bails out early and
        // renders '', so the compact block (guarded on the inverse condition) must be
        // the one to fill in here — the trickiest edge of the two mutually exclusive
        // render paths.
        mockUseResource.mockReturnValue({
          ...classroomResource,
          dateStart: null,
          completionDeadline: null,
        });

        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{ ...classroomLoResource, creditDuration: 45 }}
          />
        );

        const compact = document.querySelector('[data-automationid="Test Module-creditDuration"]');
        expect(compact).not.toBeNull();
        expect(compact!.textContent).toContain('45');
        expect(screen.queryByTestId('credit-duration')).not.toBeInTheDocument();
      });
    });

    describe('when enableCreditDuration is off', () => {
      beforeEach(() => withCreditDurationFlag(false));

      it('does not render the session credit duration even when creditDuration is set', () => {
        mockUseResource.mockReturnValue(classroomResource);

        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{ ...classroomLoResource, creditDuration: 60 }}
          />
        );

        expect(screen.queryByTestId('credit-duration')).not.toBeInTheDocument();
      });

      it('does not render the compact credit duration for a self-paced module even when creditDuration is set', () => {
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{ ...mockLoResource, resourceType: ELEARNING, creditDuration: 45 }}
          />
        );

        expect(
          document.querySelector('[data-automationid="Test Module-creditDuration"]')
        ).toBeNull();
      });
    });
  });

  describe('Session Analysis Link', () => {
    it.each([
      ['https://example.com/analysis/abc', 'https://example.com/module-analysis.pdf'],
      ['https://example.com/analysis/abc', undefined],
      [undefined, 'https://example.com/module-analysis.pdf'],
    ])('aiCoachWithAnalysisUrls_rendersLink (%s, %s)', (analysisLaunchUrl, analysisDownloadUrl) => {
      mockUseResource.mockReturnValue({ ...mockResource, contentType: 'AI_COACH' });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            analysisLaunchUrl,
            analysisDownloadUrl,
          }}
        />
      );

      const link = screen.getByTestId('session-analysis-link');
      expect(link.getAttribute('data-analysis-launch-url')).toBe(
        analysisLaunchUrl || null
      );
      expect(link.getAttribute('data-heading')).toBe('Test Module');
      expect(link.getAttribute('data-analysis-download-url')).toBe(
        analysisDownloadUrl || null
      );
    });

    it('aiCoachWithoutAnalysisLaunchUrl_doesNotRenderLink', () => {
      mockUseResource.mockReturnValue({ ...mockResource, contentType: 'AI_COACH' });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, analysisLaunchUrl: undefined }}
        />
      );

      expect(screen.queryByTestId('session-analysis-link')).toBeNull();
    });

    it('aiCoachWithAnalysisLaunchUrlButNotEnrolled_doesNotRenderLink', () => {
      mockUseResource.mockReturnValue({ ...mockResource, contentType: 'AI_COACH' });
      mockGetEnrollment.mockReturnValue(null);

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            analysisLaunchUrl: 'https://example.com/analysis/abc',
          }}
        />
      );

      expect(screen.queryByTestId('session-analysis-link')).toBeNull();
    });

    it('nonAiCoachWithAnalysisLaunchUrl_doesNotRenderLink', () => {
      mockUseResource.mockReturnValue({ ...mockResource, contentType: 'SCORM2004' });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            analysisLaunchUrl: 'https://example.com/analysis/abc',
          }}
        />
      );

      expect(screen.queryByTestId('session-analysis-link')).toBeNull();
    });
  });

  describe('Seat limit', () => {
    // showSeatLimit = resource.seatLimit >= 0 — 0 means "0 seats left", which is meaningfully
    // different from a negative/unset seatLimit ("no limit configured"). The boundary at
    // exactly 0 is the case a >=0 -> >0 typo would silently break.
    // Rendering this metadata block at all requires isClassroomOrVC && hasSessionDetails
    // (dateStart + completionDeadline both set), same fixture shape as the
    // "Session location geography" describe above.
    const classroomLoResource = { ...mockLoResource, resourceType: 'Classroom' };
    const sessionResource = (seatLimit: number) => ({
      ...mockResource,
      contentType: 'Classroom',
      dateStart: '2024-01-01T10:00:00Z',
      completionDeadline: '2024-01-01T11:00:00Z',
      seatLimit,
    });

    it('shows the numeric seat limit when seatLimit is a positive number', () => {
      mockUseResource.mockReturnValue(sessionResource(20));
      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={classroomLoResource} />);

      expect(
        document.querySelector('[data-automationid="Test Module-seatLimit"]')?.textContent
      ).toBe('20');
    });

    it('shows the numeric seat limit, not "no limit" text, when seatLimit is exactly 0', () => {
      mockUseResource.mockReturnValue(sessionResource(0));
      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={classroomLoResource} />);

      expect(
        document.querySelector('[data-automationid="Test Module-seatLimit"]')?.textContent
      ).toBe('0');
    });

    it('shows "no seat limit" text when seatLimit is negative', () => {
      mockUseResource.mockReturnValue(sessionResource(-1));
      renderWithIntl(<PrimeModuleItem {...defaultProps} loResource={classroomLoResource} />);

      expect(
        document.querySelector('[data-automationid="Test Module-seatLimit"]')?.textContent
      ).toBe('alm.overview.no.seat.limit');
    });
  });

  // Team submissions: this describe block and the three below had zero test coverage before.
  describe('Team activity — assignment gating', () => {
    const teamLoResource = {
      ...mockLoResource,
      submissionEnabled: true,
      teamBasedActivity: true,
    };

    it('notAssignedToTeam_showsTeamActivityLabelButHidesSubmissionUi', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={teamLoResource}
          trainingInstance={{ ...mockTrainingInstance, team: null }}
        />
      );

      expect(screen.getByText('alm.module.teamActivity')).toBeInTheDocument();
      expect(screen.queryByText('alm.overview.team.noSubmissions')).not.toBeInTheDocument();
      expect(
        document.querySelector('[data-automationid="Test Module-upload-button"]')
      ).not.toBeInTheDocument();
    });

    it('partOfLP_assignedToTeam_showsSubmissionUi', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isPartOfLP={true}
          isParentLOEnrolled={true}
          loResource={teamLoResource}
          trainingInstance={{
            ...mockTrainingInstance,
            team: { id: 'team:1', name: 'Team Falcons', memberNames: ['Clark Kent'] },
          }}
        />
      );

      expect(screen.getByText('alm.overview.team.noSubmissions')).toBeInTheDocument();
      expect(
        document.querySelector('[data-automationid="Test Module-upload-button"]')?.textContent
      ).toBe('alm.module.upload');
    });

    it('partOfLP_notAssignedToTeam_stillHidesSubmissionUi', () => {
      // isNotAssignedToTeam must still apply inside an LP.
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isPartOfLP={true}
          isParentLOEnrolled={true}
          loResource={teamLoResource}
          trainingInstance={{ ...mockTrainingInstance, team: null }}
        />
      );

      expect(screen.queryByText('alm.overview.team.noSubmissions')).not.toBeInTheDocument();
      expect(
        document.querySelector('[data-automationid="Test Module-upload-button"]')
      ).not.toBeInTheDocument();
    });
  });

  describe('Team submission-state branches', () => {
    // All 4 states below use an assigned team.
    const teamAssignedProps = {
      ...defaultProps,
      trainingInstance: {
        ...mockTrainingInstance,
        team: { id: 'team:1', name: 'Team Falcons', memberNames: ['Clark Kent'] },
      },
      loResource: {
        ...mockLoResource,
        submissionEnabled: true,
        teamBasedActivity: true,
      },
    };

    it('pendingSubmission_assignedToTeam_showsNoSubmissionsLabelAndUploadButton', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{ ...teamAssignedProps.loResource, submissionState: 'PENDING_SUBMISSION' }}
        />
      );

      expect(screen.getByText('alm.overview.team.noSubmissions')).toBeInTheDocument();
      expect(
        document.querySelector('[data-automationid="Test Module-upload-button"]')?.textContent
      ).toBe('alm.module.upload');
    });

    describe('teamActivity_fileUploadSucceeds_usesRealSubmissionStateWithoutReload', () => {
      let reloadMock: jest.Mock;

      beforeEach(() => {
        // Reload was removed entirely in favor of onSubmissionState — this spy stays
        // here purely as a regression guard proving it never comes back.
        reloadMock = jest.fn();
        Object.defineProperty(window, 'location', {
          value: { ...window.location, reload: reloadMock },
          writable: true,
          configurable: true,
        });
        const uploadUtils = require('@utils/uploadUtils');
        uploadUtils.getUploadInfo.mockResolvedValue({});
        uploadUtils.uploadFile.mockResolvedValue('https://example.com/file.pdf');
      });

      const selectFile = async () => {
        const input = document.querySelector(
          '[data-automationid="Test Module-upload-file-input"]'
        ) as HTMLInputElement;
        const file = new File(['content'], 'report.pdf', { type: 'application/pdf' });
        Object.defineProperty(input, 'files', {
          value: { 0: file, length: 1, item: () => file },
        });
        await act(async () => {
          fireEvent.change(input);
        });
      };

      // Simulates updateFileSubmissionUrl's real (string-returning) contract, invoking
      // the caller-supplied onSubmissionState callback with the given state.
      const mockUpdateFileSubmissionUrl = (submissionState: string) =>
        jest.fn(
          (
            _fileUrl: string,
            _loId: string,
            _instanceId: string,
            _resourceId: string,
            onSubmissionState?: (state: string) => void
          ) => {
            onSubmissionState?.(submissionState);
            return Promise.resolve('https://example.com/file.pdf');
          }
        );

      it('backendSkipsApproval_showsCompletedStateWithoutReload', async () => {
        // Backend returns a state other than PENDING_APPROVAL (e.g. it went straight
        // to a rubric-evaluated COMPLETED outcome) — no reviewer approval was required.
        const updateFileSubmissionUrl = mockUpdateFileSubmissionUrl('COMPLETED');
        renderWithIntl(
          <PrimeModuleItem
            {...teamAssignedProps}
            loResource={{ ...teamAssignedProps.loResource, submissionState: 'PENDING_SUBMISSION' }}
            updateFileSubmissionUrl={updateFileSubmissionUrl}
          />
        );

        await selectFile();

        expect(reloadMock).not.toHaveBeenCalled();
        expect(
          document.querySelector('[data-automationid="Test Module-submission-evaluated"]')
        ).toBeInTheDocument();
      });

      it('backendRequiresApproval_showsPendingApprovalWithoutReload', async () => {
        const updateFileSubmissionUrl = mockUpdateFileSubmissionUrl('PENDING_APPROVAL');
        renderWithIntl(
          <PrimeModuleItem
            {...teamAssignedProps}
            loResource={{ ...teamAssignedProps.loResource, submissionState: 'PENDING_SUBMISSION' }}
            updateFileSubmissionUrl={updateFileSubmissionUrl}
          />
        );

        await selectFile();

        expect(reloadMock).not.toHaveBeenCalled();
        expect(screen.getByText('alm.overview.team.reviewPending')).toBeInTheDocument();
      });

      it('backendOmitsSubmissionState_defaultsToPendingApprovalWithoutReload', async () => {
        // onSubmissionState is never called (e.g. a backend/mocking gap) — must still
        // fall back to the optimistic PENDING_APPROVAL default, not stay stuck/blank.
        const updateFileSubmissionUrl = jest.fn().mockResolvedValue('https://example.com/file.pdf');
        renderWithIntl(
          <PrimeModuleItem
            {...teamAssignedProps}
            loResource={{ ...teamAssignedProps.loResource, submissionState: 'PENDING_SUBMISSION' }}
            updateFileSubmissionUrl={updateFileSubmissionUrl}
          />
        );

        await selectFile();

        expect(reloadMock).not.toHaveBeenCalled();
        expect(screen.getByText('alm.overview.team.reviewPending')).toBeInTheDocument();
      });

      it('uploadFails_emptySubmissionUrl_doesNotUpdateStateOrReload', async () => {
        const updateFileSubmissionUrl = jest.fn().mockResolvedValue('');
        renderWithIntl(
          <PrimeModuleItem
            {...teamAssignedProps}
            loResource={{ ...teamAssignedProps.loResource, submissionState: 'PENDING_SUBMISSION' }}
            updateFileSubmissionUrl={updateFileSubmissionUrl}
          />
        );

        await selectFile();

        expect(reloadMock).not.toHaveBeenCalled();
        expect(screen.getByText('alm.overview.team.noSubmissions')).toBeInTheDocument();
      });

      it('individualActivity_backendSkipsApproval_doesNotReload', async () => {
        // The removed-reload regression guard applies to individual submissions too.
        const updateFileSubmissionUrl = mockUpdateFileSubmissionUrl('COMPLETED');
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{
              ...mockLoResource,
              submissionEnabled: true,
              teamBasedActivity: false,
              submissionState: 'PENDING_SUBMISSION',
            }}
            updateFileSubmissionUrl={updateFileSubmissionUrl}
          />
        );

        await selectFile();

        expect(reloadMock).not.toHaveBeenCalled();
      });

      it('individualActivity_backendReportsCompleted_showsRealEvaluatedState', async () => {
        // Individual now trusts the real backend state too, same as team.
        const updateFileSubmissionUrl = mockUpdateFileSubmissionUrl('COMPLETED');
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            loResource={{
              ...mockLoResource,
              submissionEnabled: true,
              teamBasedActivity: false,
              submissionState: 'PENDING_SUBMISSION',
            }}
            updateFileSubmissionUrl={updateFileSubmissionUrl}
          />
        );

        await selectFile();

        expect(screen.getByText('alm.overview.team.evaluated')).toBeInTheDocument();
        expect(screen.queryByText(/Submission Awaiting Approval/)).not.toBeInTheDocument();
        expect(screen.queryByText('Submission Pending')).not.toBeInTheDocument();
      });
    });

    it('pendingApproval_showsReviewPendingAndViewChangeSubmissionLink', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{ ...teamAssignedProps.loResource, submissionState: 'PENDING_APPROVAL' }}
        />
      );

      expect(screen.getByText('alm.overview.team.reviewPending')).toBeInTheDocument();
      expect(
        document.querySelector('[data-automationid="Test Module-view-change-submission"]')
          ?.textContent
      ).toBe('alm.overview.team.viewChangeSubmission');
    });

    it('pendingApproval_viewChangeSubmissionClicked_escapeKeyPressed_closesSubmissionDialog', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{ ...teamAssignedProps.loResource, submissionState: 'PENDING_APPROVAL' }}
        />
      );

      // Wrap in act() to flush the setShowSubmissionDialog(true) state update and its
      // resulting useFocusTrap effect (keydown listener) before Escape is dispatched below.
      act(() => {
        userEvent.click(
          document.querySelector(
            '[data-automationid="Test Module-view-change-submission"]'
          ) as HTMLElement
        );
      });
      expect(
        document.querySelector('[data-automationid="Test Module-submission-dialog"]')
      ).toBeInTheDocument();

      fireEvent.keyDown(document.querySelector('[role="dialog"]') as HTMLElement, {
        key: 'Escape',
      });

      expect(
        document.querySelector('[data-automationid="Test Module-submission-dialog"]')
      ).not.toBeInTheDocument();
    });

    it('pendingApproval_enterKeyPressedOnViewChangeSubmissionOrDialog_doesNotLaunchPlayer', () => {
      // Enter on nested controls must not bubble up and launch the module.
      const launchPlayerHandler = jest.fn();
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          launchPlayerHandler={launchPlayerHandler}
          loResource={{ ...teamAssignedProps.loResource, submissionState: 'PENDING_APPROVAL' }}
        />
      );

      const viewChangeSubmissionLink = document.querySelector(
        '[data-automationid="Test Module-view-change-submission"]'
      ) as HTMLElement;
      fireEvent.keyDown(viewChangeSubmissionLink, { key: 'Enter' });
      expect(launchPlayerHandler).not.toHaveBeenCalled();

      act(() => {
        userEvent.click(viewChangeSubmissionLink);
      });

      const cancelButton = document.querySelector(
        '[data-automationid="Test Module-cancel-submission"]'
      ) as HTMLElement;
      fireEvent.keyDown(cancelButton, { key: 'Enter' });
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('pendingApproval_clickingDialogOverlayToDismiss_doesNotLaunchPlayer', () => {
      // The submission-details dialog is nested inside the module's clickable header
      // row — clicking its own overlay backdrop to dismiss it must not bubble up and
      // also launch the module (same class of bug as the Enter-key regression above,
      // via ALMDialog's overlay click instead of a keydown).
      const launchPlayerHandler = jest.fn();
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          launchPlayerHandler={launchPlayerHandler}
          loResource={{ ...teamAssignedProps.loResource, submissionState: 'PENDING_APPROVAL' }}
        />
      );

      act(() => {
        userEvent.click(
          document.querySelector(
            '[data-automationid="Test Module-view-change-submission"]'
          ) as HTMLElement
        );
      });

      userEvent.click(
        document.querySelector('[data-automationid="Test Module-submission-dialog"]') as HTMLElement
      );

      expect(launchPlayerHandler).not.toHaveBeenCalled();
      expect(
        document.querySelector('[data-automationid="Test Module-submission-dialog"]')
      ).not.toBeInTheDocument();
    });

    it('pendingApproval_timeSlotExpired_changeSubmissionDisabledAndDoesNotOpenFileBrowser', () => {
      // Change submission must respect the same upload-window gating as the normal button.
      const clickSpy = jest.spyOn(HTMLInputElement.prototype, 'click');
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            submissionState: 'PENDING_APPROVAL',
            timeSlot: { startTime: '2020-01-01T10:00:00Z', endTime: '2020-01-01T11:00:00Z' },
          }}
        />
      );

      act(() => {
        userEvent.click(
          document.querySelector(
            '[data-automationid="Test Module-view-change-submission"]'
          ) as HTMLElement
        );
      });

      const changeSubmissionButton = document.querySelector(
        '[data-automationid="Test Module-change-submission"]'
      ) as HTMLButtonElement;
      expect(changeSubmissionButton.disabled).toBe(true);

      userEvent.click(changeSubmissionButton);
      expect(clickSpy).not.toHaveBeenCalled();
      clickSpy.mockRestore();
    });

    it('pendingApproval_changeSubmissionClicked_noTimeSlot_opensFileBrowser', () => {
      // No timeSlot -> enableUploadButton() defaults to true, so Change is enabled
      // and clicking it opens the OS file browser via the hidden upload input.
      const clickSpy = jest.spyOn(HTMLInputElement.prototype, 'click').mockImplementation();
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{ ...teamAssignedProps.loResource, submissionState: 'PENDING_APPROVAL' }}
        />
      );

      act(() => {
        userEvent.click(
          document.querySelector(
            '[data-automationid="Test Module-view-change-submission"]'
          ) as HTMLElement
        );
      });

      const changeSubmissionButton = document.querySelector(
        '[data-automationid="Test Module-change-submission"]'
      ) as HTMLButtonElement;
      expect(changeSubmissionButton.disabled).toBe(false);

      userEvent.click(changeSubmissionButton);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      // The submission dialog closes as soon as Change is clicked.
      expect(
        document.querySelector('[data-automationid="Test Module-submission-dialog"]')
      ).not.toBeInTheDocument();
      clickSpy.mockRestore();
    });

    it('pendingApproval_downloadSubmissionClicked_opensSubmissionUrlInNewWindow', () => {
      const windowOpenSpy = jest.spyOn(window, 'open').mockImplementation();
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            submissionState: 'PENDING_APPROVAL',
            submissionUrl: 'https://example.com/report.pdf',
          }}
        />
      );

      act(() => {
        userEvent.click(
          document.querySelector(
            '[data-automationid="Test Module-view-change-submission"]'
          ) as HTMLElement
        );
      });

      userEvent.click(
        document.querySelector('[data-automationid="Test Module-download-submission"]') as HTMLElement
      );

      expect(windowOpenSpy).toHaveBeenCalledWith(
        'https://example.com/report.pdf',
        '_blank',
        'noopener,noreferrer'
      );
      // The submission dialog closes as soon as Download is clicked.
      expect(
        document.querySelector('[data-automationid="Test Module-submission-dialog"]')
      ).not.toBeInTheDocument();
      windowOpenSpy.mockRestore();
    });

    it('pendingApproval_downloadSubmissionClicked_unsafeUrl_doesNotOpenWindow', () => {
      // submissionUrl is teammate-supplied — a non-http(s) scheme (e.g. javascript:)
      // must be blocked by safeHttpUrl rather than handed straight to window.open.
      const windowOpenSpy = jest.spyOn(window, 'open').mockImplementation();
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            submissionState: 'PENDING_APPROVAL',
            submissionUrl: 'javascript:alert(1)',
          }}
        />
      );

      act(() => {
        userEvent.click(
          document.querySelector(
            '[data-automationid="Test Module-view-change-submission"]'
          ) as HTMLElement
        );
      });

      userEvent.click(
        document.querySelector('[data-automationid="Test Module-download-submission"]') as HTMLElement
      );

      expect(windowOpenSpy).not.toHaveBeenCalled();
      windowOpenSpy.mockRestore();
    });

    it('approved_showsEvaluatedAndApprovedInlineLabelAndEvaluationOutcomeLink', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            submissionState: 'APPROVED',
          }}
        />
      );

      expect(screen.getByText('alm.overview.team.evaluated')).toBeInTheDocument();
      expect(screen.getByText('alm.overview.team.submissionApprovedInline')).toBeInTheDocument();
      // No rubric attached -> reviewOutcomeLabel falls back to the comments-only label.
      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-result"]')?.textContent
      ).toBe('alm.overview.team.comments');
    });

    it('rejected_showsEvaluatedAndRejectedInlineLabelAndCommentsLink', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{ ...teamAssignedProps.loResource, submissionState: 'REJECTED' }}
        />
      );

      expect(screen.getByText('alm.overview.team.evaluated')).toBeInTheDocument();
      expect(screen.getByText('alm.overview.team.submissionRejectedInline')).toBeInTheDocument();
      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-result"]')?.textContent
      ).toBe('alm.overview.team.comments');
    });

    it('rejected_showsViewChangeSubmissionLink_allowsResubmission', () => {
      // A team must be able to correct and resubmit after a REJECTED verdict. The dialog
      // always shows the standard body copy now, regardless of REJECTED — a dedicated
      // rejected-specific message was removed per product decision (same dialog/buttons
      // for every reviewed state, just the standard "already submitted" copy).
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{ ...teamAssignedProps.loResource, submissionState: 'REJECTED' }}
        />
      );

      const viewChangeSubmissionLink = document.querySelector(
        '[data-automationid="Test Module-view-change-submission"]'
      ) as HTMLButtonElement;
      expect(viewChangeSubmissionLink?.textContent).toBe('alm.overview.team.viewChangeSubmission');

      userEvent.click(viewChangeSubmissionLink);

      expect(
        document.querySelector('[data-automationid="Test Module-submission-dialog"]')
      ).toBeInTheDocument();
      expect(
        screen.getByText('alm.overview.team.submissionDetails.body')
      ).toBeInTheDocument();
      expect(
        screen.queryByText('alm.overview.team.submissionDetails.rejectedBody')
      ).not.toBeInTheDocument();
    });

    it('completed_reviewerApprovalNotRequired_showsPlainEvaluatedLabelWithoutColoredSuffix', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{ ...teamAssignedProps.loResource, submissionState: 'COMPLETED' }}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-submission-evaluated"]')
          ?.textContent
      ).toBe('alm.overview.team.evaluated');
      expect(
        screen.queryByText('alm.overview.team.submissionApprovedInline')
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText('alm.overview.team.submissionRejectedInline')
      ).not.toBeInTheDocument();
      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-result"]')?.textContent
      ).toBe('alm.overview.team.comments');
    });
  });

  describe('Evaluation plan enrollment visibility', () => {
    beforeEach(() => {
      mockGetEnrollment.mockImplementation(jest.requireActual('@utils/hooks').getEnrollment);
      mockCheckIsEnrolled.mockImplementation(
        jest.requireActual('@utils/overview').checkIsEnrolled
      );
    });

    it.each([
      ['notEnrolled', undefined, undefined, false],
      [
        'enrolledInAnotherInstance',
        undefined,
        { state: 'ENROLLED', loInstance: { id: 'another-instance' }, loResourceGrades: [] },
        false,
      ],
      [
        'enrolledInDisplayedInstance',
        { state: 'ENROLLED', loResourceGrades: [] },
        undefined,
        true,
      ],
      [
        'primaryEnrollmentMatchesDisplayedInstance',
        undefined,
        { state: 'ENROLLED', loInstance: { id: 'instance-1' }, loResourceGrades: [] },
        true,
      ],
    ])(
      'render_%s_evaluationPlanMatchesInstanceAccess',
      (_scenario, instanceEnrollment, primaryEnrollment, visible) => {
        renderWithIntl(
          <PrimeModuleItem
            {...defaultProps}
            training={{ ...mockTraining, enrollment: primaryEnrollment }}
            trainingInstance={{ ...mockTrainingInstance, enrollment: instanceEnrollment }}
            loResource={{
              ...mockLoResource,
              teamBasedActivity: true,
              hasRubric: true,
              canLearnerSeeEvaluationPlan: true,
            }}
          />
        );

        const link = screen.queryByRole('button', { name: 'alm.module.evaluationPlan' });
        if (visible) {
          expect(link).toHaveTextContent('alm.module.evaluationPlan');
        } else {
          expect(link).not.toBeInTheDocument();
        }
      }
    );

    it('render_parentLearningPathEnrolledButCourseNotEnrolled_hidesEvaluationPlan', () => {
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          isPartOfLP={true}
          isParentLOEnrolled={true}
          isRootLOEnrolled={true}
          trainingInstance={{ ...mockTrainingInstance, enrollment: undefined }}
          loResource={{
            ...mockLoResource,
            teamBasedActivity: true,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: true,
          }}
        />
      );

      expect(screen.getByText('alm.module.teamActivity')).toHaveTextContent(
        'alm.module.teamActivity'
      );
      expect(
        screen.queryByRole('button', { name: 'alm.module.evaluationPlan' })
      ).not.toBeInTheDocument();
    });
  });

  describe('Evaluation plan (rubric) dialog — handleEvaluationPlan / getRubricAssessment', () => {
    it('noRubricAttached_hidesEvaluationPlanLink', () => {
      // enableEvaluationPlan = loResource.hasRubric ?? false.
      renderWithIntl(<PrimeModuleItem {...defaultProps} />);

      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-plan"]')
      ).not.toBeInTheDocument();
    });

    it('rubricRelationshipPresentButHasRubricAbsent_hidesLink', () => {
      // rubric relationship alone never enables the link; hasRubric is the sole signal.
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            hasRubric: undefined,
            rubric: { rubricAssessmentId: 1, rubricDetails: { title: {}, rubricQuestions: [] } },
            canLearnerSeeEvaluationPlan: true,
          }}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-plan"]')
      ).not.toBeInTheDocument();
    });

    it('rubricAttachedButLearnerCannotSeePlan_hidesLinkDespiteRubric', () => {
      // Author-controlled visibility flag can suppress the link even with a rubric attached.
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: false,
          }}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-plan"]')
      ).not.toBeInTheDocument();
    });

    it('rubricAttachedButCanLearnerSeeEvaluationPlanFieldMissing_hidesLinkByDefault', () => {
      // The permission flag must fail closed (hidden) when absent, not open.
      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: undefined,
          }}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-plan"]')
      ).not.toBeInTheDocument();
    });

    it('rubricAttachedAndVisible_clickingLinkFetchesAndRendersRubricQuestions', async () => {
      const mockGetRubricAssessment = jest.fn().mockResolvedValue({
        rubricAssessmentId: 1,
        rubricDetails: {
          title: { en_US: 'Assessment' },
          rubricQuestions: [{ questionId: 1, questionText: { en_US: 'Assessment question text' } }],
        },
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: true,
          }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      const evalPlanLink = document.querySelector(
        '[data-automationid="Test Module-evaluation-plan"]'
      ) as HTMLButtonElement;
      userEvent.click(evalPlanLink);

      await waitFor(() => {
        expect(screen.getByText('Assessment question text')).toBeInTheDocument();
      });
      expect(mockGetRubricAssessment).toHaveBeenCalledWith('training-1', 'resource-1', 'en_US');
    });

    it('loResourceRubricFieldEntirelyAbsent_linkStillRendersAndFetchesViaHasRubric', async () => {
      // Link/fetch must work purely off hasRubric, with no loResource.rubric key present.
      expect('rubric' in mockLoResource).toBe(false);
      const mockGetRubricAssessment = jest.fn().mockResolvedValue({
        rubricAssessmentId: 1,
        rubricDetails: {
          title: { en_US: 'Assessment' },
          rubricQuestions: [{ questionId: 1, questionText: { en_US: 'Assessment question text' } }],
        },
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, hasRubric: true, canLearnerSeeEvaluationPlan: true }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-plan"]')
      ).toBeInTheDocument();
      userEvent.click(
        document.querySelector('[data-automationid="Test Module-evaluation-plan"]') as HTMLElement
      );

      await waitFor(() => {
        expect(screen.getByText('Assessment question text')).toBeInTheDocument();
      });
    });

    it('reopeningDialogAfterSuccessfulFetch_rendersFromCacheWithoutRefetching', async () => {
      // Reopening after a successful fetch must reuse the cache, not refetch.
      const mockGetRubricAssessment = jest.fn().mockResolvedValue({
        rubricAssessmentId: 1,
        rubricDetails: {
          title: { en_US: 'Assessment' },
          rubricQuestions: [{ questionId: 1, questionText: { en_US: 'Assessment question text' } }],
        },
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, hasRubric: true, canLearnerSeeEvaluationPlan: true }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      const evalPlanLink = document.querySelector(
        '[data-automationid="Test Module-evaluation-plan"]'
      ) as HTMLButtonElement;
      userEvent.click(evalPlanLink);
      await waitFor(() => {
        expect(screen.getByText('Assessment question text')).toBeInTheDocument();
      });
      expect(mockGetRubricAssessment).toHaveBeenCalledTimes(1);

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-plan-close"]'
        ) as HTMLElement
      );
      userEvent.click(evalPlanLink);

      expect(screen.getByText('Assessment question text')).toBeInTheDocument();
      expect(mockGetRubricAssessment).toHaveBeenCalledTimes(1);
    });

    it('reopeningDialogAfterFailedFetch_retriesAndRendersOnSecondAttempt', async () => {
      // A failed fetch must not be cached; reopening the dialog must retry.
      const mockGetRubricAssessment = jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          rubricAssessmentId: 1,
          rubricDetails: {
            title: { en_US: 'Assessment' },
            rubricQuestions: [
              { questionId: 1, questionText: { en_US: 'Assessment question text' } },
            ],
          },
        });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{ ...mockLoResource, hasRubric: true, canLearnerSeeEvaluationPlan: true }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      const evalPlanLink = document.querySelector(
        '[data-automationid="Test Module-evaluation-plan"]'
      ) as HTMLButtonElement;
      userEvent.click(evalPlanLink);
      await waitFor(() => {
        expect(screen.getByText('alm.error.message')).toBeInTheDocument();
      });
      expect(mockGetRubricAssessment).toHaveBeenCalledTimes(1);

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-plan-close"]'
        ) as HTMLElement
      );
      userEvent.click(evalPlanLink);

      await waitFor(() => {
        expect(screen.getByText('Assessment question text')).toBeInTheDocument();
      });
      expect(mockGetRubricAssessment).toHaveBeenCalledTimes(2);
    });

    it('getRubricAssessmentResolvesUndefined_showsNoCriteriaAvailableMessage', async () => {
      // undefined = 404 (rubric not available) — must not silently render an empty list.
      const mockGetRubricAssessment = jest.fn().mockResolvedValue(undefined);

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: true,
          }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      userEvent.click(
        document.querySelector('[data-automationid="Test Module-evaluation-plan"]') as HTMLElement
      );

      await waitFor(() => {
        expect(screen.getByText('alm.overview.team.noCriteriaAvailable')).toBeInTheDocument();
      });
      expect(screen.queryByText('alm.error.message')).not.toBeInTheDocument();
    });

    it('getRubricAssessmentResolvesNull_showsGenericErrorMessage', async () => {
      // null = a genuine fetch failure, distinct from the "not available" (404) case above.
      const mockGetRubricAssessment = jest.fn().mockResolvedValue(null);

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: true,
          }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      userEvent.click(
        document.querySelector('[data-automationid="Test Module-evaluation-plan"]') as HTMLElement
      );

      await waitFor(() => {
        expect(screen.getByText('alm.error.message')).toBeInTheDocument();
      });
      expect(
        screen.queryByText('alm.overview.team.noCriteriaAvailable')
      ).not.toBeInTheDocument();
    });

    it('getRubricAssessmentResolvesRealButEmptyQuestionList_showsNoCriteriaAvailableMessage', async () => {
      // A successful response with zero questions must get the same explanatory
      // message as the 404 case, not a silently-empty list.
      const mockGetRubricAssessment = jest.fn().mockResolvedValue({
        rubricAssessmentId: 1,
        rubricDetails: { title: { en_US: 'Assessment' }, rubricQuestions: [] },
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: true,
          }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      userEvent.click(
        document.querySelector('[data-automationid="Test Module-evaluation-plan"]') as HTMLElement
      );

      await waitFor(() => {
        expect(screen.getByText('alm.overview.team.noCriteriaAvailable')).toBeInTheDocument();
      });
    });

    it('rubricAssessmentLoading_criteriaAreaIsAnAriaLiveRegion', () => {
      // aria-live="polite" lets a screen reader announce the Loading -> criteria
      // list/error/empty-state swap even though focus stays inside the already-open
      // dialog throughout.
      const mockGetRubricAssessment = jest.fn<
        Promise<PrimeRubricAssessment | null | undefined>,
        [string, string, string?]
      >(() => new Promise(() => {})); // never resolves

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: true,
          }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      act(() => {
        userEvent.click(
          document.querySelector('[data-automationid="Test Module-evaluation-plan"]') as HTMLElement
        );
      });

      const liveRegion = document.querySelector(
        '[data-automationid="Test Module-evaluation-plan-dialog"] [aria-live="polite"]'
      );
      expect(liveRegion?.textContent).toBe('alm.loading.label');
    });

    it('rubricAttachedAndVisible_escapeKeyPressed_closesEvaluationPlanDialog', async () => {
      const mockGetRubricAssessment = jest.fn().mockResolvedValue({
        rubricAssessmentId: 1,
        rubricDetails: {
          title: { en_US: 'Assessment' },
          rubricQuestions: [{ questionId: 1, questionText: { en_US: 'Assessment question text' } }],
        },
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: true,
          }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      userEvent.click(
        document.querySelector('[data-automationid="Test Module-evaluation-plan"]') as HTMLElement
      );
      await waitFor(() => {
        expect(screen.getByText('Assessment question text')).toBeInTheDocument();
      });

      fireEvent.keyDown(document.querySelector('[role="dialog"]') as HTMLElement, {
        key: 'Escape',
      });

      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-plan-dialog"]')
      ).not.toBeInTheDocument();
    });

    it('rubricAttachedAndVisible_enterKeyPressedOnLinkOrDialog_doesNotLaunchPlayer', async () => {
      // Enter on nested controls must not bubble up and launch the module.
      const launchPlayerHandler = jest.fn();
      const mockGetRubricAssessment = jest.fn().mockResolvedValue({
        rubricAssessmentId: 1,
        rubricDetails: {
          title: { en_US: 'Assessment' },
          rubricQuestions: [{ questionId: 1, questionText: { en_US: 'Assessment question text' } }],
        },
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          launchPlayerHandler={launchPlayerHandler}
          loResource={{
            ...mockLoResource,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: true,
          }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      const evalPlanLink = document.querySelector(
        '[data-automationid="Test Module-evaluation-plan"]'
      ) as HTMLElement;
      fireEvent.keyDown(evalPlanLink, { key: 'Enter' });
      expect(launchPlayerHandler).not.toHaveBeenCalled();

      act(() => {
        userEvent.click(evalPlanLink);
      });
      await waitFor(() => {
        expect(screen.getByText('Assessment question text')).toBeInTheDocument();
      });

      const closeButton = document.querySelector(
        '[data-automationid="Test Module-evaluation-plan-close"]'
      ) as HTMLElement;
      fireEvent.keyDown(closeButton, { key: 'Enter' });
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('rubricAttachedAndVisible_clickingDialogOverlayToDismiss_doesNotLaunchPlayer', async () => {
      // Same class of bug as the Enter-key regression above, via overlay click instead.
      const launchPlayerHandler = jest.fn();
      const mockGetRubricAssessment = jest.fn().mockResolvedValue({
        rubricAssessmentId: 1,
        rubricDetails: {
          title: { en_US: 'Assessment' },
          rubricQuestions: [{ questionId: 1, questionText: { en_US: 'Assessment question text' } }],
        },
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          launchPlayerHandler={launchPlayerHandler}
          loResource={{
            ...mockLoResource,
            hasRubric: true,
            canLearnerSeeEvaluationPlan: true,
          }}
          getRubricAssessment={mockGetRubricAssessment}
        />
      );

      act(() => {
        userEvent.click(
          document.querySelector('[data-automationid="Test Module-evaluation-plan"]') as HTMLElement
        );
      });
      await waitFor(() => {
        expect(screen.getByText('Assessment question text')).toBeInTheDocument();
      });

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-plan-dialog"]'
        ) as HTMLElement
      );

      expect(launchPlayerHandler).not.toHaveBeenCalled();
      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-plan-dialog"]')
      ).not.toBeInTheDocument();
    });
  });

  describe('Evaluation result dialog — handleEvaluationResult / getEvaluationResult', () => {
    const teamAssignedProps = {
      ...defaultProps,
      trainingInstance: {
        ...mockTrainingInstance,
        team: { id: 'team:1', name: 'Team Falcons', memberNames: ['Clark Kent'] },
      },
      loResource: {
        ...mockLoResource,
        submissionEnabled: true,
        teamBasedActivity: true,
        submissionState: 'APPROVED',
      },
    };

    it('click_fetchesWithLoResourceGradeIdAndLocale_rendersRealSubmittedBy', async () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        // Realistic epoch SECONDS (backend UInteger DB columns), not milliseconds — a
        // 13-digit ms-scale fixture here would mask a seconds/ms mix-up bug.
        submissionDate: 1700000000,
        reviewDate: 1700100000,
        submissionState: 'APPROVED',
        remarks: 'Nice job',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      const evalResultLink = document.querySelector(
        '[data-automationid="Test Module-evaluation-result"]'
      ) as HTMLButtonElement;
      userEvent.click(evalResultLink);

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(mockGetEvaluationResult).toHaveBeenCalledWith('resource-1_grade', 'en_US');
      // GetFormattedDateDayFirst is mocked to echo its input — asserts the epoch-seconds
      // value was actually multiplied by 1000 before being handed to Date, not passed
      // through raw.
      expect(screen.getByText('2023-11-14T22:13:20.000Z')).toBeInTheDocument();
      expect(screen.getByText('2023-11-16T02:00:00.000Z')).toBeInTheDocument();
    });

    it('rendered_escapeKeyPressed_closesEvaluationResultDialog', async () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );
      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      // Flush the extra render/passive-effect tick so PrimeEvaluationResultDialog's own
      // useFocusTrap (mounted only once evaluationResult is set) has attached its keydown
      // listener before Escape is dispatched below.
      await act(async () => {
        await Promise.resolve();
      });

      fireEvent.keyDown(document.querySelector('[role="dialog"]') as HTMLElement, {
        key: 'Escape',
      });

      expect(
        document.querySelector('[data-automationid="evaluation-result-dialog"]')
      ).not.toBeInTheDocument();
    });

    it('rendered_enterKeyPressedOnLinkOrCloseButton_doesNotLaunchPlayer', async () => {
      // Enter on nested controls must not bubble up and launch the module.
      const launchPlayerHandler = jest.fn();
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          launchPlayerHandler={launchPlayerHandler}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      const evalResultLink = document.querySelector(
        '[data-automationid="Test Module-evaluation-result"]'
      ) as HTMLElement;
      fireEvent.keyDown(evalResultLink, { key: 'Enter' });
      expect(launchPlayerHandler).not.toHaveBeenCalled();

      act(() => {
        userEvent.click(evalResultLink);
      });
      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });

      const closeButton = document.querySelector(
        '[data-automationid="evaluation-result-close"]'
      ) as HTMLElement;
      fireEvent.keyDown(closeButton, { key: 'Enter' });
      expect(launchPlayerHandler).not.toHaveBeenCalled();
    });

    it('rendered_clickingDialogOverlayToDismiss_doesNotLaunchPlayer', async () => {
      // Same class of bug as the Enter-key regression above, via overlay click instead.
      const launchPlayerHandler = jest.fn();
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          launchPlayerHandler={launchPlayerHandler}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      act(() => {
        userEvent.click(
          document.querySelector(
            '[data-automationid="Test Module-evaluation-result"]'
          ) as HTMLElement
        );
      });
      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });

      userEvent.click(
        document.querySelector('[data-automationid="evaluation-result-dialog"]') as HTMLElement
      );

      expect(launchPlayerHandler).not.toHaveBeenCalled();
      expect(
        document.querySelector('[data-automationid="evaluation-result-dialog"]')
      ).not.toBeInTheDocument();
    });

    it('whileFetchPending_showsLoadingState', () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn<
        Promise<PrimeEvaluationResult | null | undefined>,
        [string, string?]
      >(() => new Promise(() => {})); // never resolves

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      const evalResultLink = document.querySelector(
        '[data-automationid="Test Module-evaluation-result"]'
      ) as HTMLButtonElement;
      // Wrap in act() to flush the setShowEvaluationResult(true) state update and its
      // resulting useFocusTrap effect (keydown listener) before Escape is dispatched below.
      act(() => {
        userEvent.click(evalResultLink);
      });

      expect(
        document.querySelector('[data-automationid="evaluation-result-dialog"]')
          ?.textContent
      ).toContain('alm.loading.label');

      fireEvent.keyDown(document.querySelector('[role="dialog"]') as HTMLElement, {
        key: 'Escape',
      });

      expect(
        document.querySelector('[data-automationid="evaluation-result-dialog"]')
      ).not.toBeInTheDocument();
    });

    it('loadingResolvesToResult_dialogRootElementIdentityIsPreserved', async () => {
      // The loading and loaded states must render through the SAME persistent dialog
      // element (see getEvaluationResultDialogEl) rather than swapping between two
      // differently-shelled dialogs — swapping would remount the dialog mid-flight and
      // silently drop its focus trap/scroll lock. Reference-equality on the dialog root
      // node across the transition is a direct way to catch a regression back to that.
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      let resolveFetch: (value: PrimeEvaluationResult | null | undefined) => void = () => {};
      const mockGetEvaluationResult = jest.fn<
        Promise<PrimeEvaluationResult | null | undefined>,
        [string, string?]
      >(
        () =>
          new Promise(resolve => {
            resolveFetch = resolve;
          })
      );

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      act(() => {
        userEvent.click(
          document.querySelector(
            '[data-automationid="Test Module-evaluation-result"]'
          ) as HTMLButtonElement
        );
      });

      const dialogWhileLoading = document.querySelector(
        '[data-automationid="evaluation-result-dialog"]'
      );
      expect(dialogWhileLoading).not.toBeNull();

      await act(async () => {
        resolveFetch({
          submittedBy: 'Jane Doe',
          submissionState: 'APPROVED',
          rubricGrades: [],
        });
        await Promise.resolve();
      });

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });

      const dialogAfterLoaded = document.querySelector(
        '[data-automationid="evaluation-result-dialog"]'
      );
      expect(dialogAfterLoaded).toBe(dialogWhileLoading);
    });

    it('whileFetchPending_clickingDialogOverlayToDismiss_doesNotLaunchPlayer', () => {
      // Same class of bug as the Enter-key/overlay-click regressions above — this is
      // PrimeModuleItem's own inline loading-variant dialog (not the standalone
      // PrimeEvaluationResultDialog), also nested inside the module's clickable header.
      const launchPlayerHandler = jest.fn();
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn<
        Promise<PrimeEvaluationResult | null | undefined>,
        [string, string?]
      >(() => new Promise(() => {})); // never resolves

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          launchPlayerHandler={launchPlayerHandler}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      act(() => {
        userEvent.click(
          document.querySelector(
            '[data-automationid="Test Module-evaluation-result"]'
          ) as HTMLButtonElement
        );
      });

      userEvent.click(
        document.querySelector(
          '[data-automationid="evaluation-result-dialog"]'
        ) as HTMLElement
      );

      expect(launchPlayerHandler).not.toHaveBeenCalled();
      expect(
        document.querySelector('[data-automationid="evaluation-result-dialog"]')
      ).not.toBeInTheDocument();
    });

    it('getEvaluationResultResolvesUndefined_showsNotYetEvaluatedMessage', async () => {
      // getEvaluationResult resolves to undefined specifically on a 404 (not yet
      // evaluated) — must render a distinct message from a real fetch error.
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue(undefined);

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(
          document.querySelector('[data-automationid="evaluation-result-dialog"]')
            ?.textContent
        ).toContain('alm.overview.team.notYetEvaluated');
      });
    });

    it('getEvaluationResultResolvesNull_showsGenericErrorMessage', async () => {
      // getEvaluationResult resolves to null on any non-404 failure — must keep the
      // generic error message, not the "not yet evaluated" one.
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue(null);

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(
          document.querySelector('[data-automationid="evaluation-result-dialog"]')
            ?.textContent
        ).toContain('alm.error.message');
      });
    });

    it('loResourceGradeScoreZero_showsScoringSectionAsZeroOverMaxScore', async () => {
      // score is deliberately 0 here: only maxScore drives scoringEnabled, so the
      // score line still shows — as "0/100", not hidden just because the achieved score
      // is falsy.
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 0, maxScore: 100 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(document.querySelector('.score')?.textContent).toBe(
        'alm.overview.team.submissionScoreValue: {"score":0,"maxScore":100}'
      );
    });

    it('loResourceGradeMaxScoreZero_hidesScoringSectionDespiteNonZeroScore', async () => {
      // score is deliberately non-zero here: maxScore === 0 must still hide the
      // section (scoring was never actually enabled for this module).
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 67, maxScore: 0 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(document.querySelector('.score')).not.toBeInTheDocument();
    });

    it('resultRemarksPresent_showsRealRemarksNotPlaceholder', async () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        remarks: 'Nice job',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Nice job')).toBeInTheDocument();
      });
      expect(screen.queryByText('alm.overview.team.noComments')).not.toBeInTheDocument();
    });

    it('resultRemarksAbsent_showsNoCommentsPlaceholder', async () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(screen.getByText('alm.overview.team.noComments')).toBeInTheDocument();
    });

    it('submissionUrlEmpty_hidesDownloadButton', async () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{ ...teamAssignedProps.loResource, submissionUrl: '' }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(
        document.querySelector('[data-automationid="evaluation-result-download"]')
      ).not.toBeInTheDocument();
    });

    it('submissionUrlPresent_showsDownloadButton', async () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            submissionUrl: 'https://example.com/report.pdf',
          }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(
        document.querySelector('[data-automationid="evaluation-result-download"]')
      ).toBeInTheDocument();
    });

    it('scoringEnabledButScoreUndefined_hidesScoreLine', async () => {
      // maxScore > 0 drives scoringEnabled, but the grade itself may still lack a
      // resolved score (e.g. not yet computed) — must not render "...score: undefined".
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', maxScore: 100 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(document.querySelector('.score')).not.toBeInTheDocument();
    });

    it('rubricGradesPresent_optionBasedGrade_mapsAnswerViaSelectedOptionTitleAndComments', async () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [
          {
            questionId: 1,
            questionText: { en_US: 'Was the code readable?' },
            selectedOptionId: 2,
            selectedOptionTitle: { en_US: 'Yes' },
            remark: 'Nice formatting',
          },
        ],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            rubric: { rubricAssessmentId: 1, rubricDetails: { title: {}, rubricQuestions: [] } },
            hasRubric: true,
          }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Was the code readable?')).toBeInTheDocument();
      });
      // OBJECTIVE answer comes from selectedOptionTitle, not reviewerText.
      expect(screen.getByText('Yes')).toBeInTheDocument();
      // selectedOptionId is set -> remark maps to "comments", labeled accordingly.
      expect(screen.getByText('Nice formatting')).toBeInTheDocument();
      expect(screen.getByText('alm.overview.team.comments')).toBeInTheDocument();
      expect(screen.queryByText('alm.overview.team.remarks')).not.toBeInTheDocument();
    });

    it('rubricGradesPresent_freeTextGrade_mapsAnswerViaReviewerTextAndRemarks', async () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [
          {
            questionId: 1,
            questionText: { en_US: 'Describe your approach' },
            selectedOptionId: null,
            reviewerText: 'Iterative and test-driven',
            remark: 'Good depth',
          },
        ],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            rubric: { rubricAssessmentId: 1, rubricDetails: { title: {}, rubricQuestions: [] } },
            hasRubric: true,
          }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Describe your approach')).toBeInTheDocument();
      });
      // SUBJECTIVE answer comes from reviewerText, since selectedOptionTitle is absent.
      expect(screen.getByText('Iterative and test-driven')).toBeInTheDocument();
      // selectedOptionId is null -> remark maps to "remarks", labeled accordingly.
      expect(screen.getByText('Good depth')).toBeInTheDocument();
      expect(screen.getByText('alm.overview.team.remarks')).toBeInTheDocument();
      expect(screen.queryByText('alm.overview.team.comments')).not.toBeInTheDocument();
    });

    it('rubricGradesPresentButLoResourceRubricAbsent_stillRendersEvaluationParameters', async () => {
      // Regression test for a real production bug: when canLearnerSeeEvaluationPlan is
      // false, the backend omits the loResource.rubric relationship entirely — even when
      // the submission genuinely was graded against a rubric. Confirmed via a live QE
      // repro where evaluationResult.rubricGrades came back fully populated with real
      // Q&A while loResource.rubric was completely absent. The dialog must still show
      // the Q&A breakdown here, since result.rubricGrades (already fetched, ground truth)
      // is what actually drives it now — not the unreliable loResource.rubric relationship.
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Himanshi Prakash',
        submissionState: 'APPROVED',
        remarks: 'Remarks',
        rubricGrades: [
          {
            questionId: 1,
            questionText: { en_US: 'This is for the case when eval plan is on' },
            reviewerText: 'Answer for question1 This is for the case when eval plan is on',
          },
          {
            questionId: 2,
            questionText: {
              en_US: 'This is for the case when eval plan is on AND learners cannot see eval plan',
            },
            reviewerText:
              'Answer for question 2 This is for the case when eval plan is on AND learners cannot see eval plan',
          },
        ],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            canLearnerSeeEvaluationPlan: false,
            rubric: undefined,
          }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(
          screen.getByText('This is for the case when eval plan is on')
        ).toBeInTheDocument();
      });
      expect(
        screen.getByText('Answer for question1 This is for the case when eval plan is on')
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          'This is for the case when eval plan is on AND learners cannot see eval plan'
        )
      ).toBeInTheDocument();
      // Regression guard for the same bug class: the pill must also use rubricGrades
      // presence (not canSeeEvaluatedRubrics), or it silently disappears for a
      // genuinely rubric-graded, approved submission in this exact setup.
      expect(screen.getByText('alm.overview.team.submissionApproved')).toBeInTheDocument();
    });

    it('hasRubricTrueButLoResourceRubricAbsent_showsEvaluationResultLabelNotComments', () => {
      // hasRubric is the reliable signal, independent of the unreliable `rubric` relationship.
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            canLearnerSeeEvaluationPlan: false,
            rubric: undefined,
            hasRubric: true,
          }}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-result"]')?.textContent
      ).toBe('alm.overview.team.evaluationResult');
    });

    it('rubricRelationshipPresentButHasRubricAbsent_showsCommentsLabel', () => {
      // rubric relationship alone never shows the label; hasRubric is the sole signal.
      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            rubric: { rubricAssessmentId: 1, rubricDetails: { title: {}, rubricQuestions: [] } },
            hasRubric: undefined,
          }}
        />
      );

      expect(
        document.querySelector('[data-automationid="Test Module-evaluation-result"]')?.textContent
      ).toBe('alm.overview.team.comments');
    });

    it('approvedWithRubric_showsApprovedPillInsideEvaluationResultDialog', async () => {
      // Per Figma: the "Submission approved" pill only ever shows in the rubric-based
      // "Evaluation Result" dialog — never in the comments-only "Comments" dialog (see
      // the next test), which relies on the module row's own inline label instead. The
      // pill is driven by actual rubricGrades content (not loResource.rubric), so this
      // fixture must include real grades — an empty array is equivalent to comments-only.
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [
          { questionId: 1, questionText: { en_US: 'Was the code readable?' }, reviewerText: 'Yes' },
        ],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            rubric: { rubricAssessmentId: 1, rubricDetails: { title: {}, rubricQuestions: [] } },
          }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(screen.getByText('alm.overview.team.submissionApproved')).toBeInTheDocument();
    });

    it('approvedWithoutRubric_hidesApprovedPillInsideCommentsDialog', async () => {
      // The comments-only outcome must never repeat the approval pill inside the dialog
      // — approval status is only communicated inline on the module row in this case.
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{ ...teamAssignedProps.loResource, rubric: undefined, hasRubric: false }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(
        screen.queryByText('alm.overview.team.submissionApproved')
      ).not.toBeInTheDocument();
    });

    it('rubricGradeQuestionTextMissingContentLocale_fallsBackToEnUsThenFirstValue', async () => {
      mockUseUserContext.mockReturnValue({
        user: { ...mockUser, contentLocale: 'fr-FR' },
      });
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [
          // No fr_FR or en_US key -> falls back to the first available value.
          { questionId: 1, questionText: { de_DE: 'German only question' }, reviewerText: 'A' },
        ],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            rubric: { rubricAssessmentId: 1, rubricDetails: { title: {}, rubricQuestions: [] } },
          }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('German only question')).toBeInTheDocument();
      });
    });

    it('rejectedSubmission_clearsParametersDespiteRubricGradesPresent', async () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'REJECTED',
        rubricGrades: [
          { questionId: 1, questionText: { en_US: 'Was the code readable?' }, reviewerText: 'A' },
        ],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{
            ...teamAssignedProps.loResource,
            submissionState: 'REJECTED',
            rubric: { rubricAssessmentId: 1, rubricDetails: { title: {}, rubricQuestions: [] } },
          }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(screen.queryByText('Was the code readable?')).not.toBeInTheDocument();
      expect(screen.getByText('alm.overview.team.noComments')).toBeInTheDocument();
    });

    it('rejectedSubmissionWithScore_stillShowsScoreLine', async () => {
      // A rejected submission can still carry a real assigned score (e.g. manual
      // scoring) — only the rubric Q&A/approval pill are suppressed for REJECTED,
      // not the score itself.
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 40, maxScore: 100 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'REJECTED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...teamAssignedProps}
          loResource={{ ...teamAssignedProps.loResource, submissionState: 'REJECTED' }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(document.querySelector('.score')?.textContent).toBe(
        'alm.overview.team.submissionScoreValue: {"score":40,"maxScore":100}'
      );
    });

    it('individualRejectedSubmissionWithScore_showsScoreLine', async () => {
      // Guards the individual-submission path specifically (the bug this fix targets):
      // the shared view-model must not gate scoring on REJECTED for individual either.
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 40, maxScore: 100 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'REJECTED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem
          {...defaultProps}
          loResource={{
            ...mockLoResource,
            submissionEnabled: true,
            teamBasedActivity: false,
            submissionState: 'REJECTED',
            hasRubric: false,
          }}
          getEvaluationResult={mockGetEvaluationResult}
        />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(document.querySelector('.score')?.textContent).toBe(
        'alm.overview.team.submissionScoreValue: {"score":40,"maxScore":100}'
      );
    });

    it('scoreLowerThanHighestScore_displaysLatestScoreNotHistoricalBest', async () => {
      // Dialog must show the latest score (81), not the higher-but-stale highestScore (90).
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 81, highestScore: 90, maxScore: 100 }],
      });
      const mockGetEvaluationResult = jest.fn().mockResolvedValue({
        submittedBy: 'Jane Doe',
        submissionState: 'APPROVED',
        rubricGrades: [],
      });

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      userEvent.click(
        document.querySelector(
          '[data-automationid="Test Module-evaluation-result"]'
        ) as HTMLButtonElement
      );

      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
      expect(document.querySelector('.score')?.textContent).toBe(
        'alm.overview.team.submissionScoreValue: {"score":81,"maxScore":100}'
      );
    });

    it('getEvaluationResultFails_reclickingRetriesTheFetch', async () => {
      mockGetEnrollment.mockReturnValue({
        state: 'ACTIVE',
        loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
      });
      const mockGetEvaluationResult = jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          submittedBy: 'Jane Doe',
          submissionState: 'APPROVED',
          rubricGrades: [],
        });

      renderWithIntl(
        <PrimeModuleItem {...teamAssignedProps} getEvaluationResult={mockGetEvaluationResult} />
      );

      const evalResultLink = document.querySelector(
        '[data-automationid="Test Module-evaluation-result"]'
      ) as HTMLButtonElement;

      userEvent.click(evalResultLink);
      await waitFor(() => {
        expect(
          document.querySelector('[data-automationid="evaluation-result-dialog"]')
            ?.textContent
        ).toContain('alm.error.message');
      });
      expect(mockGetEvaluationResult).toHaveBeenCalledTimes(1);

      // Re-clicking after a failed fetch (evaluationResult is still falsy) retries.
      userEvent.click(evalResultLink);
      expect(mockGetEvaluationResult).toHaveBeenCalledTimes(2);
      await waitFor(() => {
        expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      });
    });

    // Guards against this wiring being re-gated behind isTeamActivity again.
    describe.each([['APPROVED'], ['REJECTED'], ['COMPLETED']])(
      'individual submission — %s',
      submissionState => {
        it(`${submissionState}_evaluationResultButtonClicked_fetchesAndRendersRealData`, async () => {
          mockGetEnrollment.mockReturnValue({
            state: 'ACTIVE',
            loResourceGrades: [{ id: 'resource-1_grade', score: 88 }],
          });
          const mockGetEvaluationResult = jest.fn().mockResolvedValue({
            submittedBy: 'Jane Doe',
            submissionState,
            rubricGrades: [],
          });

          renderWithIntl(
            <PrimeModuleItem
              {...defaultProps}
              loResource={{
                ...mockLoResource,
                submissionEnabled: true,
                teamBasedActivity: false,
                submissionState,
                // Explicit precondition: no rubric means the button reads "Comments",
                // not "Evaluation result".
                hasRubric: false,
              }}
              getEvaluationResult={mockGetEvaluationResult}
            />
          );

          expect(screen.getByText('alm.overview.team.comments')).toBeInTheDocument();
          userEvent.click(
            document.querySelector(
              '[data-automationid="Test Module-evaluation-result"]'
            ) as HTMLButtonElement
          );

          await waitFor(() => {
            expect(screen.getByText('Jane Doe')).toBeInTheDocument();
          });
          expect(mockGetEvaluationResult).toHaveBeenCalledWith('resource-1_grade', 'en_US');
        });
      }
    );
  });
});
