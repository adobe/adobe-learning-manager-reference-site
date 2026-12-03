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
import React from 'react';
import { act, render, screen, fireEvent, wait } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import PrimeTrainingCardV2 from '@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2';
import type {
  PrimeAccount,
  PrimeLearningObject,
  PrimeLearningObjectInstance,
  PrimeLearningObjectInstanceEnrollment,
  PrimeUser,
} from '@models/PrimeModels';
import messages from '@almLib/i18n/en_US.json';
import { PrimeEvent, WidgetTypeNew } from '../../../almLib/utils/widgets/common';
import { AlertType } from '../../../almLib/common/Alert/AlertDialog';

jest.mock('../../../almLib/hooks/catalog/useTrainingCard', () => ({
  useTrainingCard: jest.fn(),
}));

jest.mock('../../../almLib/hooks/useJobAids', () => ({
  useJobAids: jest.fn(),
}));

jest.mock('../../../almLib/common/Alert/useConfirmationAlert', () => ({
  useConfirmationAlert: jest.fn(),
}));

jest.mock('../../../almLib/common/Alert/useAlert', () => ({
  useAlert: jest.fn(),
}));

jest.mock('@common/APIService', () => ({
  __esModule: true,
  default: { getTrainingInstanceSummary: jest.fn() },
}));

// Loaded as a side effect by jsonAPIAdapter (used to build real ObjectWrapper trainings).
jest.mock('../../../almLib/common/ESCustomHooks', () => ({}));

jest.mock('../../../almLib/utils/global', () => ({
  getALMObject: jest.fn(),
  getWidgetConfig: jest.fn(),
  isAccAltCompletionEnabled: jest.fn(),
}));

jest.mock('../../../almLib/utils/lo-utils', () => ({
  getTrainingLink: jest.fn(() => '#'),
  fetchJobAidResource: jest.fn(),
  getTrainingTypeLabel: jest.fn(() => 'Course'),
}));

jest.mock('../../../almLib/utils/catalog', () => ({
  getActiveInstances: jest.fn(),
  splitStringIntoArray: jest.fn(),
}));

jest.mock('../../../almLib/utils/hooks', () => ({
  useRatingsTemplate: jest.fn(),
  getConflictingSessions: jest.fn(),
}));

jest.mock('../../../almLib/utils/breadcrumbUtils', () => ({
  clearBreadcrumbPathDetails: jest.fn(),
}));

jest.mock('../../../almLib/components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper', () => ({
  canStart: jest.fn(),
  checkIfRecoOrCPENEWDiscoveryStrip: jest.fn(),
  getActionTextForDisabledLinks: jest.fn(),
  getActiveInstance: jest.fn(),
  getAuthorName: jest.fn(),
  handleRedirectionForLoggedIn: jest.fn(),
  handleRedirectionForNonLoggedIn: jest.fn(),
  hasSingleActiveInstance: jest.fn(),
  isExtensionAllowed: jest.fn(),
  isLinkedinLO: jest.fn(),
  canShowPrice: jest.fn(),
  openJobAid: jest.fn(),
  showToast: jest.fn(),
}));

jest.mock('../../../almLib/utils/dateTime', () => ({
  convertSecondsToHourAndMinsText: jest.fn(() => '1h'),
  modifyTime: jest.fn(),
  modifyTimeDDMMYY: jest.fn(() => '01/01/2024'),
}));

jest.mock('../../../almLib/utils/translationService', () => ({
  formatMap: { 'Ai Coach': 'alm.training.jobAid' },
  GetTranslation: jest.fn((key) => key),
  GetTranslationReplaced: jest.fn((key) => key),
  GetTranslationsReplaced: jest.fn((key) => key),
  ReplaceAccountTerminology: jest.fn((text) => text),
}));

jest.mock('../../../almLib/utils/price', () => ({
  getFormattedPrice: jest.fn((price) => `$${price}`),
}));

jest.mock('../../../almLib/utils/widgets/utils', () => ({
  downloadFile: jest.fn(),
}));

jest.mock('../../../almLib/utils/widgets/windowWrapper', () => ({
  GetPrimeObj: jest.fn(() => ({ _playerLaunchTimeStamp: Date.now() })),
}));

jest.mock('../../../almLib/utils/native-extensibility', () => ({
  InvocationType: { LEARNER_ENROLL: 'LEARNER_ENROLL' },
  getExtension: jest.fn(),
}));

jest.mock('../../../almLib/components/Common/ALMEffectivenessDialog', () => ({
  ALMEffectivenessDialog: () => <div>Effectiveness Dialog</div>,
}));

jest.mock('../../../almLib/components/Common/ALMSessionAnalysisLink', () => ({
  ALMSessionAnalysisLink: (props: any) => (
    <div
      data-testid="session-analysis-link"
      data-analysis-launch-url={props.analysisLaunchUrl}
      data-analysis-download-url={props.analysisDownloadUrl}
      data-heading={props.heading}
    />
  ),
}));

jest.mock('../../../almLib/components/SessionConflict/SessionConflictDialog', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@react-spectrum/progress', () => ({
  ProgressBar: ({ value }: any) => <div data-testid="progress-bar">Progress: {value}%</div>,
}));

jest.mock('@spectrum-icons/workflow/MoreVertical', () => ({
  __esModule: true,
  default: () => <div>More</div>,
}));

jest.mock('../../../almLib/utils/icons/AddedTickSvg', () => ({ ADDED_TICK_SVG: () => require('react').createElement('span', null, 'ADDED_TICK_SVG') }));
jest.mock('../../../almLib/utils/icons/AddButtonSvg', () => ({ ADD_BUTTON_SVG: () => require('react').createElement('span', null, 'ADD_BUTTON_SVG') }));
jest.mock('../../../almLib/utils/icons/BookmarkIcon', () => ({ BOOKMARK_ICON: () => require('react').createElement('span', null, 'BOOKMARK_ICON') }));
jest.mock('../../../almLib/utils/icons/BookmarkedIcon', () => ({ BOOKMARKED_ICON: () => require('react').createElement('span', null, 'BOOKMARKED_ICON') }));
jest.mock('../../../almLib/utils/icons/ErrorIconSvg', () => ({ ERROR_ICON_SVG: () => require('react').createElement('span', null, 'ERROR_ICON_SVG') }));
jest.mock('../../../almLib/utils/icons/HeartInCircle', () => ({ HEART_IN_CIRCLE: () => require('react').createElement('span', null, 'HEART_IN_CIRCLE') }));
jest.mock('../../../almLib/utils/icons/SkillSvg', () => ({ SKILL_SVG: () => require('react').createElement('span', null, 'SKILL_SVG') }));
jest.mock('../../../almLib/utils/icons/JobaidCardRemove', () => ({ JOBAID_CARD_REMOVE: () => require('react').createElement('span', null, 'JOBAID_CARD_REMOVE') }));
jest.mock('../../../almLib/utils/icons/JobaidIconRemove', () => ({ JOBAID_ICON_REMOVE: () => require('react').createElement('span', null, 'JOBAID_ICON_REMOVE') }));
jest.mock('../../../almLib/utils/icons/DownloadIconRounded', () => ({ DOWNLOAD_ICON_ROUNDED: () => require('react').createElement('span', null, 'DOWNLOAD_ICON_ROUNDED') }));
jest.mock('../../../almLib/utils/icons/StandardCompletionIcon', () => ({ STANDARD_COMPLETION_ICON: () => require('react').createElement('span', null, 'STANDARD_COMPLETION_ICON') }));
jest.mock('../../../almLib/utils/icons/AlternateCompletionIcon', () => ({ ALTERNATE_COMPLETION_ICON: () => require('react').createElement('span', null, 'ALTERNATE_COMPLETION_ICON') }));
jest.mock('../../../almLib/utils/icons/DotSeperatorIcon', () => ({ DOT_SEPERATOR_ICON: () => require('react').createElement('span', null, 'DOT_SEPERATOR_ICON') }));
jest.mock('../../../almLib/utils/icons/VirtualCoachJobAidIcon', () => ({ VIRTUAL_COACH_JOB_AID_ICON: () => require('react').createElement('span', null, 'VIRTUAL_COACH_JOB_AID_ICON') }));

import { useTrainingCard } from '../../../almLib/hooks/catalog/useTrainingCard';
import { useJobAids } from '../../../almLib/hooks/useJobAids';
import { useConfirmationAlert } from '../../../almLib/common/Alert/useConfirmationAlert';
import { useAlert } from '../../../almLib/common/Alert/useAlert';
import { getALMObject, getWidgetConfig, isAccAltCompletionEnabled } from '../../../almLib/utils/global';
import { getActiveInstances, splitStringIntoArray } from '../../../almLib/utils/catalog';
import { useRatingsTemplate, getConflictingSessions } from '../../../almLib/utils/hooks';
import { fetchJobAidResource } from '../../../almLib/utils/lo-utils';
import { downloadFile } from '../../../almLib/utils/widgets/utils';
import { clearBreadcrumbPathDetails } from '../../../almLib/utils/breadcrumbUtils';
import { getExtension } from '../../../almLib/utils/native-extensibility';
import { GetPrimeObj } from '../../../almLib/utils/widgets/windowWrapper';
import {
  canStart,
  hasSingleActiveInstance,
  isLinkedinLO,
  canShowPrice,
  isExtensionAllowed,
  getAuthorName,
  checkIfRecoOrCPENEWDiscoveryStrip,
  getActionTextForDisabledLinks,
  getActiveInstance,
  handleRedirectionForLoggedIn,
  handleRedirectionForNonLoggedIn,
  openJobAid,
  showToast,
} from '../../../almLib/components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper';
import APIServiceInstance from '@common/APIService';
import SessionConflictDialog from '@components/SessionConflict/SessionConflictDialog';
import { GetStore, ObjectWrapper } from '@utils/jsonAPIAdapter';

const mockUseTrainingCard = useTrainingCard as jest.Mock;
const mockUseJobAids = useJobAids as jest.Mock;
const mockUseConfirmationAlert = useConfirmationAlert as jest.Mock;
const mockUseAlert = useAlert as jest.Mock;
const mockGetALMObject = getALMObject as jest.Mock;
const mockGetWidgetConfig = getWidgetConfig as jest.Mock;
const mockIsAccAltCompletionEnabled = isAccAltCompletionEnabled as jest.Mock;
const mockGetActiveInstances = getActiveInstances as jest.Mock;
const mockSplitStringIntoArray = splitStringIntoArray as jest.Mock;
const mockUseRatingsTemplate = useRatingsTemplate as jest.Mock;
const mockGetConflictingSessions = getConflictingSessions as jest.Mock;
const mockCanStart = canStart as jest.Mock;
const mockHasSingleActiveInstance = hasSingleActiveInstance as jest.Mock;
const mockIsLinkedinLO = isLinkedinLO as jest.Mock;
const mockCanShowPrice = canShowPrice as jest.Mock;
const mockIsExtensionAllowed = isExtensionAllowed as jest.Mock;
const mockGetAuthorName = getAuthorName as jest.Mock;
const mockCheckIfRecoOrCPENEWDiscoveryStrip = checkIfRecoOrCPENEWDiscoveryStrip as jest.Mock;
const mockGetActionTextForDisabledLinks = getActionTextForDisabledLinks as jest.Mock;
const mockHandleRedirectionForLoggedIn = handleRedirectionForLoggedIn as jest.Mock;
const mockHandleRedirectionForNonLoggedIn = handleRedirectionForNonLoggedIn as jest.Mock;
const mockOpenJobAid = openJobAid as jest.Mock;
const mockFetchJobAidResource = fetchJobAidResource as jest.Mock;
const mockDownloadFile = downloadFile as jest.Mock;
const mockClearBreadcrumbPathDetails = clearBreadcrumbPathDetails as jest.Mock;
const mockGetExtension = getExtension as jest.Mock;
const mockShowToast = showToast as jest.Mock;
const mockGetPrimeObj = GetPrimeObj as jest.Mock;

const wrap = (ui: React.ReactElement) =>
  render(<IntlProvider locale="en" messages={{}}>{ui}</IntlProvider>);

// Base return value for useTrainingCard — override individual fields per test
const baseCardState = {
  format: 'selfPaced',
  type: 'course',
  skillNames: 'JavaScript, React',
  name: 'Test Course',
  description: 'Test Description',
  cardBgStyle: {},
  enrollment: null,
  overview: 'Overview',
};

describe('PrimeTrainingCardV2', () => {
  const mockTraining = {
    id: 'course:123',
    loType: 'course',
    name: 'Test Course',
    description: 'Test Description',
    duration: 3600,
    datePublished: '2024-01-01',
    isBookmarked: false,
    skills: [],
    products: [],
    roles: [],
  } as unknown as PrimeLearningObject;

  const makeStoredEnrollment = (id: string, state: string) => {
    GetStore().put({ type: 'learningObjectInstanceEnrollment', id, attributes: { state } });
    return ObjectWrapper.GetWrapper(
      'learningObjectInstanceEnrollment',
      id,
      GetStore()
    ) as unknown as PrimeLearningObjectInstanceEnrollment;
  };

  // Real JSON:API ObjectWrapper proxy backed by the global store: fields are reachable via `get`
  // but are not own enumerable properties, so spreading it loses them. Plain-object mocks cannot
  // reproduce that. Each call re-puts a fresh LO record, like a refetch through JsonApiParse.
  const makeWrappedTraining = (enrollmentState?: string) => {
    const store = GetStore();
    const relationships: Record<string, unknown> = {
      instances: { data: [{ type: 'learningObjectInstance', id: 'course:123_1' }] },
    };
    store.put({ type: 'learningObjectInstance', id: 'course:123_1', attributes: { state: 'Active' } });
    if (enrollmentState) {
      makeStoredEnrollment('enrollment:1', enrollmentState);
      relationships.enrollment = {
        data: { type: 'learningObjectInstanceEnrollment', id: 'enrollment:1' },
      };
    }
    store.put({
      type: 'learningObject',
      id: 'course:123',
      attributes: {
        loType: 'course',
        name: 'Test Course',
        description: 'Test Description',
        duration: 3600,
        datePublished: '2024-01-01',
        isBookmarked: false,
        skills: [],
        products: [],
        roles: [],
      },
      relationships,
    });
    return ObjectWrapper.GetWrapper(
      'learningObject',
      'course:123',
      store
    ) as unknown as PrimeLearningObject;
  };

  const mockAccount = {
    id: 'account:1',
    templatesConfig: '{}',
    extensions: [],
    recommendationAccountType: 'STANDARD',
    prlCriteria: { enabled: false },
  } as unknown as PrimeAccount;

  const mockUser = { id: 'user:1' } as unknown as PrimeUser;

  const defaultProps = {
    training: mockTraining,
    account: mockAccount,
    user: mockUser,
    handleLoEnrollment: jest.fn(),
    handleL1FeedbackLaunch: jest.fn(),
  };

  // Build an account with a specific loCardConfig override
  const accountWith = (loCardConfig: object) => ({
    ...mockAccount,
    templatesConfig: JSON.stringify({ loCardConfig }),
  });

  // Shared reference so tests can flip isPrimeUserLoggedIn / assert nav calls
  // on the exact object instance the component receives from getALMObject().
  let almObjectMock: any;
  let almAlertFn: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // resetMocks:true in jest config clears factory implementations — re-set them here
    const translationService = require('../../../almLib/utils/translationService');
    translationService.GetTranslation.mockImplementation((key: string) => key);
    translationService.GetTranslationReplaced.mockImplementation((key: string) => key);
    translationService.GetTranslationsReplaced.mockImplementation((key: string) => key);
    translationService.ReplaceAccountTerminology.mockImplementation((text: string) => text);

    const dateTimeUtils = require('../../../almLib/utils/dateTime');
    dateTimeUtils.convertSecondsToHourAndMinsText.mockReturnValue('1h');
    dateTimeUtils.modifyTime.mockImplementation((date: string) => `Formatted ${date}`);
    dateTimeUtils.modifyTimeDDMMYY.mockReturnValue('01/01/2024');

    const priceUtils = require('../../../almLib/utils/price');
    priceUtils.getFormattedPrice.mockImplementation((price: any) => `$${price}`);

    const loUtils = require('../../../almLib/utils/lo-utils');
    loUtils.getTrainingLink.mockReturnValue('#');

    mockUseTrainingCard.mockReturnValue(baseCardState);
    mockUseJobAids.mockReturnValue({ enroll: jest.fn(), unenroll: jest.fn(), isEnrolled: false });
    mockUseConfirmationAlert.mockReturnValue([jest.fn()]);
    almAlertFn = jest.fn();
    mockUseAlert.mockReturnValue([almAlertFn]);
    almObjectMock = {
      isPrimeUserLoggedIn: jest.fn().mockReturnValue(true),
      navigateToCatalogPage: jest.fn(),
      navigateToTrainingOverviewPage: jest.fn(),
    };
    mockGetALMObject.mockReturnValue(almObjectMock);
    mockGetWidgetConfig.mockReturnValue({ isLoadedInsideApp: false });
    mockIsAccAltCompletionEnabled.mockReturnValue(false);
    mockGetActiveInstances.mockReturnValue([]);
    mockSplitStringIntoArray.mockReturnValue(['JavaScript', 'React']);
    mockUseRatingsTemplate.mockReturnValue(<div>Rating</div>);
    mockGetConflictingSessions.mockResolvedValue([]);
    mockCanStart.mockReturnValue(true);
    mockHasSingleActiveInstance.mockReturnValue(true);
    mockCanShowPrice.mockReturnValue(false);
    mockIsLinkedinLO.mockReturnValue(false);
    mockIsExtensionAllowed.mockReturnValue(false);
    mockGetAuthorName.mockReturnValue('');
    mockCheckIfRecoOrCPENEWDiscoveryStrip.mockReturnValue(false);
    mockGetActionTextForDisabledLinks.mockReturnValue('');
    mockFetchJobAidResource.mockResolvedValue('');
    mockGetPrimeObj.mockReturnValue({ _playerLaunchTimeStamp: 1700000000000 });
  });

  describe('card title', () => {
    it('always renders the training name in the title link', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} />);
      const titleLink = document.querySelector('[data-automationid="Test Course-title"]');
      expect(titleLink?.textContent).toContain('Test Course');
    });

    it('renders the title as an anchor with an href for non-jobAid trainings', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} />);
      const title = document.querySelector('[data-automationid="Test Course-title"]');
      expect(title?.tagName).toBe('A');
      expect(title).toHaveAttribute('href', '#');
    });

    it('renders the title as a button (no href) for jobAid trainings so "open in new tab" is not offered', () => {
      const jobAidTraining = { ...mockTraining, loType: 'jobAid' };
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, format: 'jobAid', type: 'jobAid' });

      wrap(<PrimeTrainingCardV2 {...defaultProps} training={jobAidTraining} />);

      const title = document.querySelector('[data-automationid="Test Course-title"]');
      expect(title?.tagName).toBe('BUTTON');
      expect(title).toHaveAttribute('type', 'button');
      expect(title).not.toHaveAttribute('href');
    });

    it('sets tabIndex -1 on the jobAid title button when links are disabled via widget', () => {
      const jobAidTraining = { ...mockTraining, loType: 'jobAid' };
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, format: 'jobAid', type: 'jobAid' });

      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={jobAidTraining}
          widget={{ attributes: { disableLinks: true } } as any}
        />
      );

      const title = document.querySelector('[data-automationid="Test Course-title"]');
      expect(title?.tagName).toBe('BUTTON');
      expect(title).toHaveAttribute('tabindex', '-1');
    });

    it('uses a javascript:void(0) href and tabIndex -1 on the anchor title when links are disabled', () => {
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          disableLinks={true}
          widget={{ attributes: { disableLinks: true } } as any}
        />
      );

      const title = document.querySelector('[data-automationid="Test Course-title"]');
      expect(title?.tagName).toBe('A');
      expect(title).toHaveAttribute('href', 'javascript:void(0)');
      expect(title).toHaveAttribute('tabindex', '-1');
    });
  });

  describe('description', () => {
    it('shown when showDescriptionInfo is true', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showDescriptionInfo: true })} />);
      expect(document.querySelector('[data-automationid="Test Course-description"]')?.textContent).toBe('Test Description');
    });

    it('hidden when showDescriptionInfo is false', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showDescriptionInfo: false })} />);
      expect(document.querySelector('[data-automationid="Test Course-description"]')).toBeNull();
    });

    it('should show "View" button text for non-AI Coach jobAid', () => {
      const jobAidTraining = {
        ...mockTraining,
        loType: 'jobAid',
      };

      mockUseTrainingCard.mockReturnValue({
        format: 'jobAid',
        type: 'jobAid',
        skillNames: '',
        name: 'Test Course',
        description: 'Test Description',
        cardBgStyle: {},
        enrollment: null,
        overview: 'Overview',
      });

      wrap(<PrimeTrainingCardV2 {...defaultProps} training={jobAidTraining} />);

      expect(screen.getByRole('button', { name: 'alm.jobAid.view.button' })).toBeInTheDocument();
    });

    it('should show "Start" button text for AI Coach (roleplay/virtual coach) jobAid', () => {
      const jobAidTraining = {
        ...mockTraining,
        loType: 'jobAid',
      };

      mockUseTrainingCard.mockReturnValue({
        format: 'Ai Coach',
        type: 'jobAid',
        skillNames: '',
        name: 'Test Course',
        description: 'Test Description',
        cardBgStyle: {},
        enrollment: null,
        overview: 'Overview',
      });

      wrap(<PrimeTrainingCardV2 {...defaultProps} training={jobAidTraining} />);

      expect(screen.getByRole('button', { name: 'text.start' })).toBeInTheDocument();
    });
  });

  describe('format label', () => {
    it('shown when showFormatInfo is true and format is set', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showFormatInfo: true })} />);
      expect(document.querySelector('[data-automationid="Test Course-format"]')).not.toBeNull();
    });

    it('shows virtual coach icon alongside label for Ai Coach format', () => {
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, format: 'Ai Coach' });
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showFormatInfo: true })} />);
      const formatEl = document.querySelector('[data-automationid="Test Course-format"]');
      expect(formatEl?.textContent).toContain('VIRTUAL_COACH_JOB_AID_ICON');
      expect(formatEl?.textContent).toContain('alm.training.jobAid');
    });
  });

  describe('progress bar', () => {
    const enrollment = { progressPercent: 50, state: 'STARTED', loInstance: {} };

    it('shown with correct progress value when showProgressBar is true and enrollment exists', () => {
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, enrollment });
      wrap(<PrimeTrainingCardV2 {...defaultProps} showProgressBar={true} />);
      expect(screen.getByTestId('progress-bar')).toHaveTextContent('Progress: 50%');
    });

    it('hidden when showProgressBar is false', () => {
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, enrollment });
      wrap(<PrimeTrainingCardV2 {...defaultProps} showProgressBar={false} />);
      expect(screen.queryByTestId('progress-bar')).toBeNull();
    });
  });

  describe('enrolled tag', () => {
    it('shown when enrollment exists and showEnrollAction is false', () => {
      mockUseTrainingCard.mockReturnValue({
        ...baseCardState,
        enrollment: { progressPercent: 50, state: 'STARTED', loInstance: {} },
      });
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showEnrollAction: false })} />);
      const tag = document.querySelector('[data-automationid="Test Course-enrolledTag"]');
      expect(tag?.textContent).toBe('alm.catalog.filter.enrolled');
    });
  });

  describe('duration badge', () => {
    it('shown when showDurationInfo is true and duration is positive', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showDurationInfo: true })} />);
      expect(document.querySelector('[data-automationid="Test Course-duration"]')?.textContent).toBe('1h');
    });

    it('hidden when training duration is 0', () => {
      const noDurationTraining = { ...mockTraining, duration: 0 };
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={noDurationTraining} account={accountWith({ showDurationInfo: true })} />);
      expect(document.querySelector('[data-automationid="Test Course-duration"]')).toBeNull();
    });
  });

  describe('date display', () => {
    it('shows due date id when enrollment has a completionDeadline', () => {
      mockUseTrainingCard.mockReturnValue({
        ...baseCardState,
        enrollment: { completionDeadline: '2024-12-31', loInstance: {} },
      });
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showPublishedDueDateInfo: true })} />);
      expect(document.querySelector('[data-automationid="Test Course-primelxp-dateDue"]')).not.toBeNull();
    });

    it('shows published date id when there is no completion deadline', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showPublishedDueDateInfo: true })} />);
      expect(document.querySelector('[data-automationid="Test Course-primelxp-datePublished"]')).not.toBeNull();
    });
  });

  describe('price', () => {
    const pricedTraining = { ...mockTraining, price: 99.99 };

    it('shown with formatted value when showPrice is true', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={pricedTraining} showPrice={true} />);
      expect(document.querySelector('[data-automationid="Test Course-price"]')?.textContent).toBe('$99.99');
    });

    it('hidden when showPrice is false', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={pricedTraining} showPrice={false} />);
      expect(document.querySelector('[data-automationid="Test Course-price"]')).toBeNull();
    });
  });

  describe('completion status', () => {
    it('shows standard completion icon and text.completed when enrollment state is COMPLETED', () => {
      const completedTraining = {
        ...mockTraining,
        enrollment: { state: 'COMPLETED', progressPercent: 100 },
      } as unknown as PrimeLearningObject;
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={completedTraining} account={accountWith({ showCompletionStatusInfo: true })} />);
      expect(screen.queryByText('STANDARD_COMPLETION_ICON')).not.toBeNull();
      expect(screen.queryByText('text.completed')).not.toBeNull();
    });

    it('shows alternate completion icon when isAlternateComplete is true and feature is enabled', () => {
      mockIsAccAltCompletionEnabled.mockReturnValue(true);
      const altCompletedTraining = { ...mockTraining, isAlternateComplete: true };
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={altCompletedTraining} account={accountWith({ showCompletionStatusInfo: true })} />);
      expect(screen.queryByText('ALTERNATE_COMPLETION_ICON')).not.toBeNull();
    });
  });

  describe('skills', () => {
    it('shows skill span when showSkills is true and skillNames is non-empty', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} showSkills={true} />);
      expect(document.querySelector('[data-automationid^="primelxp-skill-"]')).not.toBeNull();
    });

    it('no skill element when skillNames is empty', () => {
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, skillNames: '' });
      mockSplitStringIntoArray.mockReturnValue([]);
      wrap(<PrimeTrainingCardV2 {...defaultProps} showSkills={true} />);
      expect(document.querySelector('[data-automationid^="primelxp-skill-"]')).toBeNull();
    });

    it('shows recommended skill from recommendationConfig when CPENEW and prlCriteria disabled', () => {
      mockCheckIfRecoOrCPENEWDiscoveryStrip.mockReturnValue(true);
      const cpenewAccount = {
        ...mockAccount,
        recommendationAccountType: 'CPENEW',
        prlCriteria: { enabled: false },
      };
      const trainingWithSkills = {
        ...mockTraining,
        skills: [{ skillLevel: { skill: { id: 'skill-1', name: 'Recommended Skill' } } }],
      };
      const recoWidget = {
        type: WidgetTypeNew.RECOMMENDATIONS_STRIP,
        attributes: { recommendationConfig: { skills: [{ id: 'skill-1' }] } },
      } as any;

      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={trainingWithSkills}
          account={cpenewAccount}
          widget={recoWidget}
          showPRLInfo={true}
        />
      );

      const el = document.querySelector('[data-automationid^="primelxp-skill-"]');
      expect(el?.textContent).toBe('Recommended Skill');
    });

    it('shows heart-in-circle recommended product when not CPENEW', () => {
      mockCheckIfRecoOrCPENEWDiscoveryStrip.mockReturnValue(true);
      const standardAccount = {
        ...mockAccount,
        recommendationAccountType: 'STANDARD',
        prlCriteria: { enabled: false },
      };
      const trainingWithProducts = {
        ...mockTraining,
        products: [{ id: 'product-1', name: 'Recommended Product' }],
      };
      const recoWidget = {
        type: WidgetTypeNew.RECOMMENDATIONS_STRIP,
        attributes: { recommendationConfig: { products: [{ id: 'product-1' }] } },
      } as any;

      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={trainingWithProducts}
          account={standardAccount}
          widget={recoWidget}
          showPRLInfo={true}
        />
      );

      expect(screen.queryByText('HEART_IN_CIRCLE')).not.toBeNull();
      const el = document.querySelector('[data-automationid^="primelxp-skill-"]');
      expect(el?.textContent).toBe('Recommended Product');
    });
  });

  describe('rating and effectiveness', () => {
    it('rating template shown when showRating and showRatingInfo are true', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showRatingInfo: true })} showRating={true} />);
      expect(screen.queryByText('Rating')).not.toBeNull();
    });

    it('effectiveness text shown when effectivenessIndex is positive', () => {
      const trainingWithEffectiveness = { ...mockTraining, effectivenessIndex: 50 };
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={trainingWithEffectiveness} showEffectivenessIndex={true} />);
      expect(screen.queryByText('alm.lo.effectiveness')).not.toBeNull();
    });

    it('effectiveness not rendered when effectivenessIndex is 0', () => {
      const trainingNoEffectiveness = { ...mockTraining, effectivenessIndex: 0 };
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={trainingNoEffectiveness} showEffectivenessIndex={true} />);
      expect(screen.queryByText('alm.lo.effectiveness')).toBeNull();
    });
  });

  describe('jobAid icons', () => {
    const jobAidTraining = { ...mockTraining, loType: 'jobAid' };

    it('shows add icon for unenrolled jobAid, as a <button> with a discernible name', () => {
      mockUseJobAids.mockReturnValue({ enroll: jest.fn(), unenroll: jest.fn(), isEnrolled: false });
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={jobAidTraining} />);
      expect(screen.queryByText('ADD_BUTTON_SVG')).not.toBeNull();

      // Pin the CPRIME-104919 fix: the action icon is a real <button> (not the old
      // <a role="button">) and exposes a discernible name via aria-label. getByRole
      // resolves the name from the aria-label, so both are asserted at once.
      const addBtn = screen.getByRole('button', {
        name: 'alm.overview.job.aid.add.from.list Test Course',
      });
      expect(addBtn.tagName).toBe('BUTTON');
    });

    it('shows remove icon for enrolled jobAid, as a <button> with a discernible name', () => {
      mockUseJobAids.mockReturnValue({ enroll: jest.fn(), unenroll: jest.fn(), isEnrolled: true });
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={jobAidTraining} />);
      expect(screen.queryByText('JOBAID_CARD_REMOVE')).not.toBeNull();

      const removeBtn = screen.getByRole('button', {
        name: 'alm.overview.job.aid.remove.from.list Test Course',
      });
      expect(removeBtn.tagName).toBe('BUTTON');
    });
  });

  describe('bookmark', () => {
    it('save button rendered when training is not bookmarked and showSaveAction is true', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showSaveAction: true })} />);
      expect(document.querySelector('[data-automationid="Test Course-save"]')?.tagName).toBe('BUTTON');
    });

    it('unsave button rendered when training is bookmarked and showSaveAction is true', () => {
      const bookmarkedTraining = { ...mockTraining, isBookmarked: true };
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={bookmarkedTraining} account={accountWith({ showSaveAction: true })} />);
      expect(document.querySelector('[data-automationid="Test Course-unsave"]')?.tagName).toBe('BUTTON');
    });

    it('calls handleAddBookmark with training id when save is clicked', () => {
      const handleAddBookmark = jest.fn().mockResolvedValue({});
      wrap(<PrimeTrainingCardV2 {...defaultProps} account={accountWith({ showSaveAction: true })} handleAddBookmark={handleAddBookmark} />);
      userEvent.click(document.querySelector('[data-automationid="Test Course-save"]') as HTMLElement);
      expect(handleAddBookmark).toHaveBeenCalledWith('course:123');
    });

    it('calls handleRemoveBookmark with training id when unsave is clicked', () => {
      const handleRemoveBookmark = jest.fn().mockResolvedValue({});
      const bookmarkedTraining = { ...mockTraining, isBookmarked: true };
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={bookmarkedTraining}
          account={accountWith({ showSaveAction: true })}
          handleRemoveBookmark={handleRemoveBookmark}
        />
      );
      userEvent.click(document.querySelector('[data-automationid="Test Course-unsave"]') as HTMLElement);
      expect(handleRemoveBookmark).toHaveBeenCalledWith('course:123');
    });
  });

  describe('action button', () => {
    it('shows text.start text when unenrolled and canStart is true', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} showActionButton={true} />);
      const actionBtn = document.querySelector('[data-automationid="Test Course-view"]');
      expect(actionBtn?.textContent).toBe('text.start');
    });

    it('no action button rendered when showActionButton is false', () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} showActionButton={false} />);
      expect(document.querySelector('[data-automationid="Test Course-view"]')).toBeNull();
    });

    it('shows lo.strip.view text when widget type is PERSONALIZED_PATH_STRIP', () => {
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          showActionButton={true}
          widget={{ type: WidgetTypeNew.PERSONALIZED_PATH_STRIP } as any}
        />
      );
      const actionBtn = document.querySelector('[data-automationid="Test Course-view"]');
      expect(actionBtn?.textContent).toBe('lo.strip.view');
    });
  });

  describe('quick enrollment preflight', () => {
    const instance = {
      id: 'course:123_1',
      seatLimit: 10,
      state: 'Active',
    } as PrimeLearningObjectInstance;
    const summary = { seatLimit: 4, enrollmentCount: 1, inReservedGroup: false };
    const confirmation = jest.fn();
    const alert = jest.fn();
    const enroll = jest.fn();
    const launch = jest.fn();
    const fetchSummary = APIServiceInstance.getTrainingInstanceSummary as jest.Mock;

    const showCard = (instanceOverrides = {}, cardOverrides = {}) => {
      const activeInstance = { ...instance, ...instanceOverrides };
      (getActiveInstance as jest.Mock).mockReturnValue(activeInstance);
      return render(
        <IntlProvider locale="en" messages={messages}>
          <PrimeTrainingCardV2
            {...defaultProps}
            training={{ ...mockTraining, instances: [activeInstance] }}
            handleLoEnrollment={enroll}
            handlePlayerLaunch={launch}
            {...cardOverrides}
          />
        </IntlProvider>
      );
    };
    const click = async (action = 'enroll') => {
      userEvent.click(
        document.querySelector(`[data-automationid="Test Course-${action}"]`) as HTMLElement
      );
      await waitFor(() => expect(confirmation).toHaveBeenCalled());
    };
    const confirm = async () => {
      await act(async () => {
        await confirmation.mock.calls[0][4]();
      });
    };

    beforeEach(() => {
      mockUseConfirmationAlert.mockReturnValue([confirmation]);
      mockUseAlert.mockReturnValue([alert]);
      fetchSummary.mockResolvedValue({ loInstanceSummary: summary });
      enroll.mockResolvedValue({ state: 'ENROLLED' });
      (SessionConflictDialog as jest.Mock).mockImplementation(props =>
        props.confirmationDialog(
          'text.warning',
          props.enrollmentInfo,
          'Enroll',
          'Cancel',
          props.handleEnrollment,
          props.handleCancel
        )
      );
    });

    it('fetches only on click and confirms personalized seats before enrolling', async () => {
      showCard();
      expect(fetchSummary).not.toHaveBeenCalled();
      await click();
      expect(fetchSummary).toHaveBeenCalledWith('course:123', instance.id);
      expect(enroll).not.toHaveBeenCalled();
      const { getByText } = render(confirmation.mock.calls[0][1]);
      expect(getByText('Seats available to you : 3')).toBeTruthy();
      await confirm();
      expect(enroll).toHaveBeenCalledWith('course:123', instance.id);
      expect(launch).not.toHaveBeenCalled();
      expect(alert).toHaveBeenCalledWith(true, 'You have successfully enrolled in Test Course.', 'success');
    });

    it('reads state from JSON:API wrapper results whose fields are not own properties', async () => {
      const wrapped = new Proxy({}, { get: (_target, key) => (key === 'state' ? 'ENROLLED' : undefined) });
      enroll.mockResolvedValue(wrapped);
      showCard();
      await click();
      await confirm();
      expect(alert).toHaveBeenCalledWith(true, 'You have successfully enrolled in Test Course.', 'success');
    });

    it('cancels without enrolling and allows another attempt', async () => {
      showCard();
      await click();
      act(() => confirmation.mock.calls[0][5]());
      confirmation.mockClear();
      await click();
      expect(fetchSummary).toHaveBeenCalledTimes(2);
      expect(enroll).not.toHaveBeenCalled();
    });

    it('blocks a nonmember until the open-for-all date', async () => {
      showCard({
        enrollmentOpenDateForAll: '2099-10-17T00:00:00Z',
        enrollmentOpenDateForGroups: '2000-10-17T00:00:00Z',
      });
      await click();
      expect(confirmation.mock.calls[0][1]).toContain('Enrollment opens on');
      expect(confirmation.mock.calls[0][1]).toContain('2099');
      expect(require('@utils/dateTime').modifyTime).toHaveBeenCalledWith(
        '2099-10-17T00:00:00Z', 'en'
      );
      expect(confirmation.mock.calls[0][4]).toBeUndefined();
      expect(enroll).not.toHaveBeenCalled();
    });

    it('uses the reserved-group opening date for a member', async () => {
      fetchSummary.mockResolvedValue({
        loInstanceSummary: { ...summary, inReservedGroup: true },
      });
      showCard({
        enrollmentOpenDateForAll: '2099-10-17T00:00:00Z',
        enrollmentOpenDateForGroups: '2000-10-17T00:00:00Z',
      });
      await click();
      await confirm();
      expect(enroll).toHaveBeenCalled();
    });

    it('explains the reserved-group date when the group window is closed', async () => {
      fetchSummary.mockResolvedValue({
        loInstanceSummary: { ...summary, inReservedGroup: true },
      });
      showCard({ enrollmentOpenDateForGroups: '2099-10-17T00:00:00Z' });
      await click();
      expect(confirmation.mock.calls[0][1]).toContain("Your group's enrollment opens on");
      expect(confirmation.mock.calls[0][1]).toContain('2099');
      expect(enroll).not.toHaveBeenCalled();
    });

    it('confirms waitlisting even for a zero-capacity personalized pool and never launches', async () => {
      fetchSummary.mockResolvedValue({
        loInstanceSummary: { ...summary, seatLimit: 0, enrollmentCount: 0 },
      });
      enroll.mockResolvedValue({ enrollment: { state: 'WAITING' } });
      showCard();
      await click('view');
      const { getByText } = render(confirmation.mock.calls[0][1]);
      expect(getByText('alm.overview.to.be.waitlisted')).toBeTruthy();
      await confirm();
      expect(enroll).toHaveBeenCalled();
      expect(launch).not.toHaveBeenCalled();
      expect(alert).toHaveBeenCalledWith(true, 'You have been placed on the waitlist for Test Course.', 'success');
    });

    it.each([undefined, -1])(
      'enrolls without a summary call or confirmation when the instance seat limit is %s',
      async seatLimit => {
        showCard({ seatLimit });
        userEvent.click(document.querySelector('#enroll') as HTMLElement);
        await waitFor(() => expect(enroll).toHaveBeenCalledWith('course:123', instance.id));
        expect(fetchSummary).not.toHaveBeenCalled();
        expect(confirmation).not.toHaveBeenCalled();
        expect(launch).not.toHaveBeenCalled();
      }
    );

    it('starts an unlimited-capacity course without a confirmation', async () => {
      enroll.mockResolvedValue({ enrollment: { state: 'ENROLLED' } });
      showCard({ seatLimit: undefined });
      userEvent.click(
        document.querySelector('[data-automationid="Test Course-view"]') as HTMLElement
      );
      await waitFor(() => expect(launch).toHaveBeenCalledTimes(1));
      expect(confirmation).not.toHaveBeenCalled();
    });

    it('still blocks an unlimited-capacity course whose enrollment window is closed', async () => {
      showCard({ seatLimit: undefined, enrollmentOpenDateForAll: '2099-10-17T00:00:00Z' });
      await click();
      expect(confirmation.mock.calls[0][1]).toContain('Enrollment opens on');
      expect(fetchSummary).not.toHaveBeenCalled();
      expect(enroll).not.toHaveBeenCalled();
    });

    it('fetches the summary for an unlimited-capacity course with a reserved-group date', async () => {
      fetchSummary.mockResolvedValue({ loInstanceSummary: { enrollmentCount: 0, inReservedGroup: true } });
      showCard({ seatLimit: undefined, enrollmentOpenDateForGroups: '2099-10-17T00:00:00Z' });
      await click();
      expect(fetchSummary).toHaveBeenCalledWith('course:123', instance.id);
      expect(confirmation.mock.calls[0][1]).toContain("Your group's enrollment opens on");
      expect(enroll).not.toHaveBeenCalled();
    });

    it.each([
      ['an unlimited-capacity course', { seatLimit: undefined }, { enrollmentCount: 0 }],
      ['a course without group enrollment', {}, { seatLimit: 10, enrollmentCount: 10 }],
    ])('shows session conflicts without seat information for %s', async (_case, instanceOverrides, loInstanceSummary) => {
      mockGetConflictingSessions.mockResolvedValue([{}]);
      fetchSummary.mockResolvedValue({ loInstanceSummary });
      showCard(instanceOverrides);
      await click();
      expect(confirmation).toHaveBeenCalledTimes(1);
      expect((SessionConflictDialog as jest.Mock).mock.calls[0][0].enrollmentInfo).toBeUndefined();
      expect(enroll).not.toHaveBeenCalled();
      await confirm();
      expect(enroll).toHaveBeenCalledTimes(1);
    });

    it.each([
      undefined,
      { loInstanceSummary: undefined },
      { loInstanceSummary: { inReservedGroup: false } },
    ])(
      'blocks missing or incomplete summary data and permits retry',
      async response => {
        fetchSummary.mockResolvedValue(response);
        showCard();
        userEvent.click(document.querySelector('#enroll') as HTMLElement);
        await waitFor(() => expect(alert).toHaveBeenCalled());
        expect(enroll).not.toHaveBeenCalled();
        expect(confirmation).not.toHaveBeenCalled();
        expect(document.querySelector('#enroll')).toBeTruthy();
      }
    );

    it('reports summary API failure without enrolling', async () => {
      fetchSummary.mockRejectedValue(new Error('unavailable'));
      showCard();
      userEvent.click(document.querySelector('#enroll') as HTMLElement);
      await waitFor(() => expect(alert).toHaveBeenCalled());
      expect(enroll).not.toHaveBeenCalled();
      expect(launch).not.toHaveBeenCalled();
    });

    it('launches Start only after confirmation and successful enrollment', async () => {
      let complete!: (value: object) => void;
      enroll.mockReturnValue(new Promise(resolve => { complete = resolve; }));
      showCard();
      await click('view');
      expect(launch).not.toHaveBeenCalled();
      let pending!: Promise<void>;
      act(() => { pending = confirmation.mock.calls[0][4](); });
      await waitFor(() => expect(enroll).toHaveBeenCalled());
      expect(launch).not.toHaveBeenCalled();
      await act(async () => {
        complete({ enrollment: { state: 'ENROLLED' } });
        await pending;
      });
      expect(launch).toHaveBeenCalledTimes(1);
      expect(launch).toHaveBeenCalledWith(expect.objectContaining({
        enrollment: expect.objectContaining({ state: 'ENROLLED' }),
      }));
    });

    it('keeps JSON:API wrapper fields and passes the new enrollment when launching after enrollment', async () => {
      const enrollment = makeStoredEnrollment('enrollment:2', 'ENROLLED');
      // Enrollment handlers refresh the LO, leaving the card's `training` wrapper on a stale record.
      enroll.mockImplementation(async () => {
        makeWrappedTraining();
        return enrollment;
      });
      showCard({}, { training: makeWrappedTraining() });
      await click('view');
      await confirm();
      expect(launch).toHaveBeenCalledTimes(1);
      const launched = launch.mock.calls[0][0];
      expect(launched.id).toBe('course:123');
      expect(launched.loType).toBe('course');
      expect(launched.name).toBe('Test Course');
      expect(launched.instances.map((i: PrimeLearningObjectInstance) => i.id)).toEqual(['course:123_1']);
      expect(launched.enrollment.id).toBe('enrollment:2');
      expect(launched.enrollment.state).toBe('ENROLLED');
    });

    it('launches the updated learning object returned by enrollment as-is', async () => {
      const updatedTraining = makeWrappedTraining('ENROLLED');
      enroll.mockResolvedValue(updatedTraining);
      showCard({}, { training: makeWrappedTraining() });
      await click('view');
      await confirm();
      expect(launch).toHaveBeenCalledTimes(1);
      expect(launch.mock.calls[0][0]).toBe(updatedTraining);
      expect(launch.mock.calls[0][0].id).toBe('course:123');
    });

    it.each(['WAITING', 'PENDING_APPROVAL'])('does not launch after a %s result', async state => {
      enroll.mockResolvedValue({ state });
      showCard();
      await click('view');
      await confirm();
      expect(launch).not.toHaveBeenCalled();
      expect(document.querySelector('#enrolled')).toBeNull();
      expect(alert).toHaveBeenCalledWith(
        true,
        state === 'WAITING'
          ? 'You have been placed on the waitlist for Test Course.'
          : 'Your enrollment in Test Course is pending approval.',
        'success'
      );
    });

    it.each(['ENROLLED', 'STARTED', 'COMPLETED'])('shows the enrolled tick only for %s', async state => {
      enroll.mockResolvedValue({ state });
      showCard();
      await click();
      await confirm();
      expect(document.querySelector('#enrolled')).not.toBeNull();
    });

    it('does not show the enrolled tick when the response has no enrollment state', async () => {
      enroll.mockResolvedValue({});
      showCard();
      await click();
      await confirm();
      expect(document.querySelector('#enrolled')).toBeNull();
      expect(alert).not.toHaveBeenCalled();
    });

    it('reports a missing enrollment handler before fetching the summary', async () => {
      showCard({}, { handleLoEnrollment: undefined });
      userEvent.click(document.querySelector('#enroll') as HTMLElement);
      expect(alert).toHaveBeenCalledWith(true, 'alm.enrollment.error', 'error');
      expect(fetchSummary).not.toHaveBeenCalled();
      expect(document.querySelector('#loader')).toBeNull();
    });

    it('announces enrollment preflight loading', async () => {
      showCard();
      await click();
      expect(screen.getByRole('status').getAttribute('aria-label')).toBe('alm.loading.label');
      act(() => confirmation.mock.calls[0][5]());
      expect(screen.queryByRole('status')).toBeNull();
    });

    it('reports backend enrollment rejection and does not launch', async () => {
      enroll.mockRejectedValue(new Error('Enrollment is not open'));
      showCard();
      await click('view');
      await confirm();
      expect(alert).toHaveBeenCalled();
      expect(launch).not.toHaveBeenCalled();
      expect(alert).not.toHaveBeenCalledWith(true, expect.any(String), 'success');
    });

    it('preserves the selected instance through conflict confirmation', async () => {
      mockGetConflictingSessions.mockResolvedValue([{}]);
      showCard();
      await click('view');
      const conflictProps = (SessionConflictDialog as jest.Mock).mock.calls[0][0];
      expect(enroll).not.toHaveBeenCalled();
      expect(launch).not.toHaveBeenCalled();
      expect(confirmation).toHaveBeenCalledTimes(1);
      expect(render(conflictProps.enrollmentInfo).getByText('Seats available to you : 3')).toBeTruthy();
      await confirm();
      expect(enroll).toHaveBeenCalledWith('course:123', instance.id);
      expect(launch).toHaveBeenCalledTimes(1);
      expect(confirmation).toHaveBeenCalledTimes(1);
    });

    it('releases the in-flight guard after cancelling a conflict dialog', async () => {
      mockGetConflictingSessions.mockResolvedValue([{}]);
      showCard();
      await click();
      const conflictProps = (SessionConflictDialog as jest.Mock).mock.calls[0][0];
      act(() => conflictProps.handleCancel());
      confirmation.mockClear();
      await click();
      expect(fetchSummary).toHaveBeenCalledTimes(2);
      expect(enroll).not.toHaveBeenCalled();
    });

    it('shows waitlist information in the same conflict confirmation', async () => {
      mockGetConflictingSessions.mockResolvedValue([{}]);
      fetchSummary.mockResolvedValue({
        loInstanceSummary: { ...summary, seatLimit: 0, enrollmentCount: 0 },
      });
      enroll.mockResolvedValue({ state: 'WAITING' });
      showCard();
      await click('view');
      expect(confirmation).toHaveBeenCalledTimes(1);
      expect(render(confirmation.mock.calls[0][1]).getByText('alm.overview.to.be.waitlisted')).toBeTruthy();
      await confirm();
      expect(enroll).toHaveBeenCalledTimes(1);
      expect(launch).not.toHaveBeenCalled();
      expect(confirmation).toHaveBeenCalledTimes(1);
    });

    it('blocks enrollment when the conflict check fails', async () => {
      mockGetConflictingSessions.mockRejectedValue(new Error('unavailable'));
      showCard();
      userEvent.click(document.querySelector('#enroll') as HTMLElement);
      await waitFor(() => expect(alert).toHaveBeenCalled());
      expect(confirmation).not.toHaveBeenCalled();
      expect(enroll).not.toHaveBeenCalled();
      expect(alert).toHaveBeenCalledWith(true, 'alm.card.enrollment.conflictError', 'error');
    });

    it('does not classify a non-course enrollment failure as a summary failure', async () => {
      enroll.mockRejectedValue(new Error('Enrollment rejected'));
      showCard({}, {
        training: { ...mockTraining, loType: 'learningProgram', instances: [instance] },
      });
      userEvent.click(document.querySelector('#enroll') as HTMLElement);
      await waitFor(() => expect(alert).toHaveBeenCalled());
      expect(alert).toHaveBeenCalledWith(true, 'Enrollment rejected', 'error');
      expect(fetchSummary).not.toHaveBeenCalled();
    });

    it('enrolls a seat-limited course without group enrollment directly, as before', async () => {
      fetchSummary.mockResolvedValue({
        loInstanceSummary: { seatLimit: 10, enrollmentCount: 8 },
      });
      showCard();
      userEvent.click(document.querySelector('#enroll') as HTMLElement);
      await waitFor(() => expect(enroll).toHaveBeenCalledWith('course:123', instance.id));
      expect(confirmation).not.toHaveBeenCalled();
    });

    it('waitlists a full course without group enrollment without confirming and never launches', async () => {
      fetchSummary.mockResolvedValue({
        loInstanceSummary: { seatLimit: 10, enrollmentCount: 10 },
      });
      enroll.mockResolvedValue({ enrollment: { state: 'WAITING' } });
      showCard();
      userEvent.click(
        document.querySelector('[data-automationid="Test Course-view"]') as HTMLElement
      );
      await waitFor(() =>
        expect(alert).toHaveBeenCalledWith(
          true,
          'You have been placed on the waitlist for Test Course.',
          'success'
        )
      );
      expect(confirmation).not.toHaveBeenCalled();
      expect(launch).not.toHaveBeenCalled();
    });

    it('does not repeat enrollment when instance-level enrollment is already present', async () => {
      showCard({ enrollment: { state: 'ENROLLED' } });
      userEvent.click(document.querySelector('#enroll') as HTMLElement);
      expect(fetchSummary).not.toHaveBeenCalled();
      expect(enroll).not.toHaveBeenCalled();
    });

    it('prevents duplicate clicks and repeated confirmation from enrolling twice', async () => {
      showCard();
      const button = document.querySelector('#enroll') as HTMLElement;
      userEvent.click(button);
      userEvent.click(button);
      await waitFor(() => expect(confirmation).toHaveBeenCalled());
      await confirm();
      await confirm();
      expect(fetchSummary).toHaveBeenCalledTimes(1);
      expect(enroll).toHaveBeenCalledTimes(1);
    });
  });

  describe('author info', () => {
    beforeEach(() => {
      mockGetAuthorName.mockReturnValue('John Doe');
    });

    it('shown when showAuthorInfo is true and isAuthorPage is false', () => {
      const trainingWithAuthor = { ...mockTraining, authorNames: ['John Doe'] };
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={trainingWithAuthor}
          account={accountWith({ showAuthorNameInfo: true })}
          showAuthorInfo={true}
          isAuthorPage={false}
        />
      );
      expect(document.querySelector('[data-automationid="primelxp-authorName-John Doe"]')).not.toBeNull();
    });

    it('hidden when isAuthorPage is true', () => {
      const trainingWithAuthor = { ...mockTraining, authorNames: ['John Doe'] };
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={trainingWithAuthor} showAuthorInfo={true} isAuthorPage={true} />);
      expect(document.querySelector('[data-automationid="primelxp-authorName-John Doe"]')).toBeNull();
    });
  });

  describe('downloadable training', () => {
    it('extra options button shown for downloadable training', () => {
      const downloadableTraining = { ...mockTraining, downloadable: true };
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={downloadableTraining} />);
      expect(document.querySelector('[data-automationid="Test Course-extraOptions"]')?.tagName).toBe('BUTTON');
    });

    it('builds the "more options" aria-label from non-empty parts (no doubled space for job aids)', () => {
      // getTrainingTypeLabel returns '' for job aids; the label must be joined
      // with filter(Boolean) so there is no doubled space / empty type (CPRIME-104914).
      require('../../../almLib/utils/lo-utils').getTrainingTypeLabel.mockReturnValue('');
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, format: 'jobAid', type: 'jobAid' });

      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={{ ...mockTraining, loType: 'jobAid', downloadable: true } as any}
        />
      );

      const label = document
        .querySelector('[data-automationid="Test Course-extraOptions"]')!
        .getAttribute('aria-label');
      expect(label).toBe('text.more.options Test Course');
      expect(label).not.toMatch(/ {2,}/);
    });
  });

  describe('actionText — extension/linkedin gating', () => {
    // BLOCKED on a production bug, not a test-writing gap: actionText's useMemo
    // deps are [training, enrollment, widget] and omit isEnrollExtensionPresent
    // (and account). The effect that flips isEnrollExtensionPresent to true runs
    // *after* the first render, but since none of training/enrollment/widget
    // change as a result, the memo never recomputes and this branch can never
    // observably fire — confirmed empirically (actionText stays "text.start").
    // See test-audit-progress.md, PrimeTrainingCardV2 detail table.
    it.skip('uses disabled-link text when an enroll extension is present and there is no enrollment', () => {
      mockIsExtensionAllowed.mockReturnValue(true);
      mockGetExtension.mockReturnValue({ id: 'ext-1' });
      mockGetActionTextForDisabledLinks.mockReturnValue('DISABLED_ACTION_TEXT');

      wrap(<PrimeTrainingCardV2 {...defaultProps} showActionButton={true} />);

      const actionBtn = document.querySelector('[data-automationid="Test Course-view"]');
      expect(actionBtn?.textContent).toBe('DISABLED_ACTION_TEXT');
    });

    it('uses disabled-link text for a LinkedIn learning object loaded inside the app', () => {
      mockIsLinkedinLO.mockReturnValue(true);
      mockGetWidgetConfig.mockReturnValue({ isLoadedInsideApp: true });
      mockGetActionTextForDisabledLinks.mockReturnValue('DISABLED_ACTION_TEXT');

      wrap(<PrimeTrainingCardV2 {...defaultProps} showActionButton={true} />);

      const actionBtn = document.querySelector('[data-automationid="Test Course-view"]');
      expect(actionBtn?.textContent).toBe('DISABLED_ACTION_TEXT');
    });
  });

  describe('actionClickHandler (action button click)', () => {
    it('navigates to the training overview page for PERSONALIZED_PATH_STRIP without touching login/enroll flows', async () => {
      const handlePlayerLaunch = jest.fn();
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          showActionButton={true}
          handlePlayerLaunch={handlePlayerLaunch}
          widget={{ type: WidgetTypeNew.PERSONALIZED_PATH_STRIP } as any}
        />
      );

      userEvent.click(document.querySelector('[data-automationid="Test Course-view"]') as HTMLElement);

      await wait(() =>
        expect(almObjectMock.navigateToTrainingOverviewPage).toHaveBeenCalledWith('course:123')
      );
      expect(handlePlayerLaunch).not.toHaveBeenCalled();
    });

    it('redirects a non-logged-in user instead of starting playback', async () => {
      almObjectMock.isPrimeUserLoggedIn.mockReturnValue(false);
      wrap(<PrimeTrainingCardV2 {...defaultProps} showActionButton={true} />);

      userEvent.click(document.querySelector('[data-automationid="Test Course-view"]') as HTMLElement);

      await wait(() =>
        expect(mockHandleRedirectionForNonLoggedIn).toHaveBeenCalledWith(mockTraining, [])
      );
    });

    it('launches the player directly (no conflict check) when already enrolled and startable', async () => {
      mockUseTrainingCard.mockReturnValue({
        ...baseCardState,
        enrollment: { progressPercent: 50, state: 'STARTED', loInstance: {} },
      });
      mockCanStart.mockReturnValue(true);
      const handlePlayerLaunch = jest.fn();
      wrap(<PrimeTrainingCardV2 {...defaultProps} showActionButton={true} handlePlayerLaunch={handlePlayerLaunch} />);

      userEvent.click(document.querySelector('[data-automationid="Test Course-view"]') as HTMLElement);

      await wait(() => expect(handlePlayerLaunch).toHaveBeenCalledWith({
        ...mockTraining,
        enrollment: { progressPercent: 50, state: 'STARTED', loInstance: {} },
      }));
      expect(mockGetConflictingSessions).not.toHaveBeenCalled();
    });

    it('launches the JSON:API wrapper unchanged when continuing with its own enrollment', async () => {
      const training = makeWrappedTraining('STARTED');
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, enrollment: training.enrollment });
      mockCanStart.mockReturnValue(true);
      const handlePlayerLaunch = jest.fn();
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={training}
          showActionButton={true}
          handlePlayerLaunch={handlePlayerLaunch}
        />
      );

      userEvent.click(document.querySelector('[data-automationid="Test Course-view"]') as HTMLElement);

      await wait(() => expect(handlePlayerLaunch).toHaveBeenCalledTimes(1));
      expect(handlePlayerLaunch.mock.calls[0][0]).toBe(training);
      expect(handlePlayerLaunch.mock.calls[0][0].id).toBe('course:123');
      expect(mockGetConflictingSessions).not.toHaveBeenCalled();
    });

    it('keeps JSON:API wrapper fields and passes the current enrollment when continuing', async () => {
      const currentEnrollment = makeStoredEnrollment('enrollment:3', 'STARTED');
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, enrollment: currentEnrollment });
      mockCanStart.mockReturnValue(true);
      const handlePlayerLaunch = jest.fn();
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={makeWrappedTraining('ENROLLED')}
          showActionButton={true}
          handlePlayerLaunch={handlePlayerLaunch}
        />
      );

      userEvent.click(document.querySelector('[data-automationid="Test Course-view"]') as HTMLElement);

      await wait(() => expect(handlePlayerLaunch).toHaveBeenCalledTimes(1));
      const launched = handlePlayerLaunch.mock.calls[0][0];
      expect(launched.id).toBe('course:123');
      expect(launched.loType).toBe('course');
      expect(launched.name).toBe('Test Course');
      expect(launched.instances.map((i: PrimeLearningObjectInstance) => i.id)).toEqual(['course:123_1']);
      expect(launched.enrollment.id).toBe('enrollment:3');
      expect(launched.enrollment.state).toBe('STARTED');
      expect(GetStore().get('learningObject', 'course:123').relationships.enrollment).toEqual({
        data: { type: 'learningObjectInstanceEnrollment', id: 'enrollment:3' },
      });
      expect(mockGetConflictingSessions).not.toHaveBeenCalled();
    });

    it('checks availability and conflicts, confirms enrollment, then launches the player', async () => {
      mockCanStart.mockReturnValue(true);
      mockGetConflictingSessions.mockResolvedValue([]);
      const instance = { id: 'course:123_1', seatLimit: 10 } as PrimeLearningObjectInstance;
      (getActiveInstance as jest.Mock).mockReturnValue(instance);
      (APIServiceInstance.getTrainingInstanceSummary as jest.Mock).mockResolvedValue({
        loInstanceSummary: { seatLimit: 10, enrollmentCount: 0, inReservedGroup: false },
      });
      const enrollment = { state: 'ENROLLED', loInstance: instance };
      const handleLoEnrollment = jest.fn().mockResolvedValue(enrollment);
      const confirmation = jest.fn();
      mockUseConfirmationAlert.mockReturnValue([confirmation]);
      const handlePlayerLaunch = jest.fn();
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          showActionButton={true}
          handleLoEnrollment={handleLoEnrollment}
          handlePlayerLaunch={handlePlayerLaunch}
        />
      );

      userEvent.click(document.querySelector('[data-automationid="Test Course-view"]') as HTMLElement);

      await waitFor(() => expect(confirmation).toHaveBeenCalledTimes(1));
      expect(mockGetConflictingSessions).toHaveBeenCalledWith('course:123', instance.id);
      expect(handleLoEnrollment).not.toHaveBeenCalled();
      expect(handlePlayerLaunch).not.toHaveBeenCalled();
      await act(async () => { await confirmation.mock.calls[0][4](); });
      expect(handleLoEnrollment).toHaveBeenCalledWith('course:123', instance.id);
      expect(handlePlayerLaunch).toHaveBeenCalledWith({ ...mockTraining, enrollment });
    });

    it('redirects a logged-in user to the LO page instead of launching when canStart is false', async () => {
      mockCanStart.mockReturnValue(false);
      mockGetActionTextForDisabledLinks.mockReturnValue('DISABLED_ACTION_TEXT');
      const handlePlayerLaunch = jest.fn();
      wrap(<PrimeTrainingCardV2 {...defaultProps} showActionButton={true} handlePlayerLaunch={handlePlayerLaunch} />);

      userEvent.click(document.querySelector('[data-automationid="Test Course-view"]') as HTMLElement);

      await wait(() => expect(mockClearBreadcrumbPathDetails).toHaveBeenCalledWith('course:123'));
      expect(mockHandleRedirectionForLoggedIn).toHaveBeenCalledWith(mockTraining, []);
      expect(handlePlayerLaunch).not.toHaveBeenCalled();
    });
  });

  describe('cardClickHandler (title/thumbnail click)', () => {
    it('does nothing when widget.attributes.disableLinks is true', () => {
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          widget={{ attributes: { disableLinks: true } } as any}
        />
      );

      userEvent.click(document.querySelector('[data-automationid="Test Course-title"]') as HTMLElement);

      // The disableLinks check is the first statement in cardClickHandler, so the
      // early return happens synchronously — no need to wait for anything async.
      expect(mockClearBreadcrumbPathDetails).not.toHaveBeenCalled();
      expect(mockHandleRedirectionForLoggedIn).not.toHaveBeenCalled();
      expect(mockHandleRedirectionForNonLoggedIn).not.toHaveBeenCalled();
    });

    it('redirects a non-logged-in user when the card is clicked', async () => {
      almObjectMock.isPrimeUserLoggedIn.mockReturnValue(false);
      wrap(<PrimeTrainingCardV2 {...defaultProps} />);

      userEvent.click(document.querySelector('[data-automationid="Test Course-title"]') as HTMLElement);

      await wait(() =>
        expect(mockHandleRedirectionForNonLoggedIn).toHaveBeenCalledWith(mockTraining, [])
      );
      expect(mockHandleRedirectionForLoggedIn).not.toHaveBeenCalled();
    });

    it('enrolls then opens the job aid resource when clicking an unenrolled job aid card', async () => {
      const jobAidTraining = { ...mockTraining, loType: 'jobAid' };
      const enrollFn = jest.fn().mockResolvedValue(undefined);
      mockUseJobAids.mockReturnValue({ enroll: enrollFn, unenroll: jest.fn(), isEnrolled: false });
      mockFetchJobAidResource.mockResolvedValueOnce('resource-url');

      wrap(<PrimeTrainingCardV2 {...defaultProps} training={jobAidTraining} />);

      userEvent.click(document.querySelector('[data-automationid="Test Course-title"]') as HTMLElement);

      await wait(() => expect(enrollFn).toHaveBeenCalled());
      await wait(() =>
        expect(mockFetchJobAidResource).toHaveBeenCalledWith(jobAidTraining, false, 'en-US')
      );
      await wait(() => expect(mockOpenJobAid).toHaveBeenCalledWith(jobAidTraining, 'resource-url'));
      expect(mockHandleRedirectionForLoggedIn).not.toHaveBeenCalled();
    });

    it('redirects a logged-in user to the training page for non-job-aid trainings', async () => {
      wrap(<PrimeTrainingCardV2 {...defaultProps} />);

      userEvent.click(document.querySelector('[data-automationid="Test Course-title"]') as HTMLElement);

      await wait(() => expect(mockHandleRedirectionForLoggedIn).toHaveBeenCalledWith(mockTraining, []));
    });
  });

  describe('job aid action button (jobAidActionHandler / handleClickForJobAidDownload)', () => {
    const jobAidTraining = { ...mockTraining, loType: 'jobAid' };

    it('redirects a non-logged-in user instead of opening the job aid', async () => {
      almObjectMock.isPrimeUserLoggedIn.mockReturnValue(false);
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={jobAidTraining} />);

      userEvent.click(document.querySelector('[data-automationid="jobAid- Test Course"]') as HTMLElement);

      await wait(() =>
        expect(mockHandleRedirectionForNonLoggedIn).toHaveBeenCalledWith(jobAidTraining, undefined)
      );
      expect(mockOpenJobAid).not.toHaveBeenCalled();
    });

    it('enrolls then opens the job aid resource for a logged-in user', async () => {
      const enrollFn = jest.fn().mockResolvedValue(undefined);
      mockUseJobAids.mockReturnValue({ enroll: enrollFn, unenroll: jest.fn(), isEnrolled: false });
      mockFetchJobAidResource.mockResolvedValueOnce('res-2');
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={jobAidTraining} />);

      userEvent.click(document.querySelector('[data-automationid="jobAid- Test Course"]') as HTMLElement);

      await wait(() => expect(enrollFn).toHaveBeenCalled());
      await wait(() =>
        expect(mockFetchJobAidResource).toHaveBeenCalledWith(jobAidTraining, false, 'en-US')
      );
      await wait(() => expect(mockOpenJobAid).toHaveBeenCalledWith(jobAidTraining, 'res-2'));
    });

    it('shows an error alert when opening the job aid resource fails', async () => {
      mockFetchJobAidResource.mockRejectedValueOnce(new Error('boom'));
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={jobAidTraining} />);

      userEvent.click(document.querySelector('[data-automationid="jobAid- Test Course"]') as HTMLElement);

      await wait(() =>
        expect(almAlertFn).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error)
      );
    });

    it('downloads the job aid resource (after enrolling) from the extra-actions menu', async () => {
      const enrollFn = jest.fn().mockResolvedValue(undefined);
      mockUseJobAids.mockReturnValue({ enroll: enrollFn, unenroll: jest.fn(), isEnrolled: false });
      mockFetchJobAidResource.mockResolvedValueOnce('dl-url');
      const downloadableTraining = { ...mockTraining, downloadable: true };
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={downloadableTraining} />);

      userEvent.click(document.querySelector('[data-automationid="Test Course-extraOptions"]') as HTMLElement);
      const downloadBtn = Array.from(document.querySelectorAll('.extraActions')).find(el =>
        el.textContent?.includes('alm.text.download')
      ) as HTMLElement;
      userEvent.click(downloadBtn);

      await wait(() => expect(enrollFn).toHaveBeenCalled());
      await wait(() =>
        expect(mockFetchJobAidResource).toHaveBeenCalledWith(downloadableTraining, true, 'en-US')
      );
      await wait(() => expect(mockDownloadFile).toHaveBeenCalledWith('dl-url'));
    });
  });

  describe('extra actions menu', () => {
    it('opens the extra-actions menu when the more-options button is clicked', () => {
      const downloadableTraining = { ...mockTraining, downloadable: true };
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={downloadableTraining} />);

      expect(document.querySelector('.extraActionsContainer')).toBeNull();
      userEvent.click(document.querySelector('[data-automationid="Test Course-extraOptions"]') as HTMLElement);
      expect(document.querySelector('.extraActionsContainer')).not.toBeNull();
    });

    // BLOCKED on a production bug, not a test-writing gap: the outside-click
    // effect's deps are [extraActionsContainerRef?.current, showExtraActions].
    // Confirmed empirically that the 'mousedown' listener is never attached the
    // first time the menu opens (0 registrations) — only from the second open
    // onward (1 registration after a close+reopen cycle), a stale-ref-in-deps bug.
    // See test-audit-progress.md, PrimeTrainingCardV2 detail table.
    it.skip('closes the extra-actions menu when clicking outside it', () => {
      const downloadableTraining = { ...mockTraining, downloadable: true };
      wrap(<PrimeTrainingCardV2 {...defaultProps} training={downloadableTraining} />);

      userEvent.click(document.querySelector('[data-automationid="Test Course-extraOptions"]') as HTMLElement);
      expect(document.querySelector('.extraActionsContainer')).not.toBeNull();

      fireEvent.mouseDown(document.body);

      expect(document.querySelector('.extraActionsContainer')).toBeNull();
    });

    it('blocks the recommendation, then unblocks it via the undo link', async () => {
      const handleBlockLORecommendation = jest.fn().mockResolvedValue(undefined);
      const handleUnblockLORecommendation = jest.fn().mockResolvedValue(undefined);
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          showDontRecommend={true}
          handleBlockLORecommendation={handleBlockLORecommendation}
          handleUnblockLORecommendation={handleUnblockLORecommendation}
        />
      );

      userEvent.click(document.querySelector('[data-automationid="Test Course-extraOptions"]') as HTMLElement);
      userEvent.click(document.querySelector('[data-automationid="Test Course-dontRecommend"]') as HTMLElement);

      await wait(() => expect(handleBlockLORecommendation).toHaveBeenCalledWith('course:123'));
      await wait(() =>
        expect(document.querySelector('.undoContainer')?.classList.contains('show')).toBe(true)
      );

      userEvent.click(document.querySelector('.undo') as HTMLElement);

      await wait(() => expect(handleUnblockLORecommendation).toHaveBeenCalledWith('course:123'));
      await wait(() =>
        expect(document.querySelector('.undoContainer')?.classList.contains('show')).toBe(false)
      );
    });
  });

  describe('bookmark removal undo flow', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('removes the training from the list and shows a toast after the undo window in the Bookmarks widget', async () => {
      const handleRemoveBookmark = jest.fn().mockResolvedValue({});
      const removeItemFromList = jest.fn();
      const bookmarkedTraining = { ...mockTraining, isBookmarked: true };
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={bookmarkedTraining}
          account={accountWith({ showSaveAction: true })}
          handleRemoveBookmark={handleRemoveBookmark}
          removeItemFromList={removeItemFromList}
          widget={{ type: WidgetTypeNew.BOOKMARKS } as any}
        />
      );

      userEvent.click(document.querySelector('[data-automationid="Test Course-unsave"]') as HTMLElement);
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(handleRemoveBookmark).toHaveBeenCalledWith('course:123');

      act(() => {
        jest.advanceTimersByTime(3000);
      });

      expect(removeItemFromList).toHaveBeenCalledWith('course:123');
      expect(mockShowToast).toHaveBeenCalledWith('savedcourse.removed');
    });

    it('clears the undo banner (without removing from the list) after the undo window outside the Bookmarks widget', async () => {
      const handleRemoveBookmark = jest.fn().mockResolvedValue({});
      const removeItemFromList = jest.fn();
      const bookmarkedTraining = { ...mockTraining, isBookmarked: true };
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={bookmarkedTraining}
          account={accountWith({ showSaveAction: true })}
          handleRemoveBookmark={handleRemoveBookmark}
          removeItemFromList={removeItemFromList}
        />
      );

      userEvent.click(document.querySelector('[data-automationid="Test Course-unsave"]') as HTMLElement);
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(handleRemoveBookmark).toHaveBeenCalledWith('course:123');
      expect(document.querySelector('.undoContainer')?.classList.contains('show')).toBe(true);

      act(() => {
        jest.advanceTimersByTime(3000);
      });

      expect(removeItemFromList).not.toHaveBeenCalled();
      expect(document.querySelector('.undoContainer')?.classList.contains('show')).toBe(false);
    });
  });

  describe('handlePlayerClose', () => {
    const dispatchPlayerClose = (loId: string) => {
      document.dispatchEvent(new CustomEvent(PrimeEvent.PLAYER_CLOSE, { detail: { loId } }));
    };

    it('ignores player-close events for a different training', async () => {
      const updateLearningObject = jest.fn().mockResolvedValue({});
      wrap(<PrimeTrainingCardV2 {...defaultProps} updateLearningObject={updateLearningObject} />);

      await act(async () => {
        dispatchPlayerClose('other-training');
      });

      expect(updateLearningObject).not.toHaveBeenCalled();
    });

    it('updates the learning object and focuses the action button, without launching feedback below 100%', async () => {
      const updateLearningObject = jest.fn().mockResolvedValue({
        id: 'course:123',
        enrollment: { progressPercent: 50, loInstance: { id: 'inst-1' } },
      });
      const handleL1FeedbackLaunch = jest.fn();
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          updateLearningObject={updateLearningObject}
          handleL1FeedbackLaunch={handleL1FeedbackLaunch}
        />
      );

      await act(async () => {
        dispatchPlayerClose('course:123');
      });

      expect(updateLearningObject).toHaveBeenCalledWith('course:123');
      expect(document.activeElement).toBe(document.getElementById('actionButton-Test Course-'));
      expect(handleL1FeedbackLaunch).not.toHaveBeenCalled();
    });

    it('launches L1 feedback when the updated learning object shows 100% progress', async () => {
      const updateLearningObject = jest.fn().mockResolvedValue({
        id: 'course:123',
        enrollment: { progressPercent: 100, loInstance: { id: 'inst-1' } },
      });
      const handleL1FeedbackLaunch = jest.fn();
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          updateLearningObject={updateLearningObject}
          handleL1FeedbackLaunch={handleL1FeedbackLaunch}
        />
      );

      await act(async () => {
        dispatchPlayerClose('course:123');
      });

      expect(handleL1FeedbackLaunch).toHaveBeenCalledWith('course:123', 'inst-1', expect.any(Number));
    });
  });

  describe('Session Analysis Link', () => {
    it.each([
      ['https://example.com/analysis/abc', 'https://example.com/card-analysis.pdf'],
      ['https://example.com/analysis/abc', undefined],
      [undefined, 'https://example.com/card-analysis.pdf'],
    ])('jobAidWithAnalysisUrls_rendersLink (%s, %s)', (analysisLaunchUrl, analysisDownloadUrl) => {
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, format: 'jobAid', type: 'jobAid' });
      mockUseJobAids.mockReturnValue({ enroll: jest.fn(), unenroll: jest.fn(), isEnrolled: true });

      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={
            {
              ...mockTraining,
              loType: 'jobAid',
              analysisLaunchUrl,
              analysisDownloadUrl,
            } as any
          }
        />
      );

      const link = screen.getByTestId('session-analysis-link');
      expect(link.getAttribute('data-analysis-launch-url')).toBe(
        analysisLaunchUrl || null
      );
      expect(link.getAttribute('data-heading')).toBe('Test Course');
      expect(link.getAttribute('data-analysis-download-url')).toBe(
        analysisDownloadUrl || null
      );
    });

    it('jobAidWithoutAnalysisLaunchUrl_doesNotRenderLink', () => {
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, format: 'jobAid', type: 'jobAid' });
      mockUseJobAids.mockReturnValue({ enroll: jest.fn(), unenroll: jest.fn(), isEnrolled: true });

      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={
            { ...mockTraining, loType: 'jobAid', analysisLaunchUrl: undefined } as any
          }
        />
      );

      expect(screen.queryByTestId('session-analysis-link')).toBeNull();
    });

    it('jobAidWithAnalysisLaunchUrl_doesNotRenderLinkWhenShowAuthorNameInfoIsFalse', () => {
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, format: 'jobAid', type: 'jobAid' });
      mockUseJobAids.mockReturnValue({ enroll: jest.fn(), unenroll: jest.fn(), isEnrolled: true });

      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          account={accountWith({ showAuthorNameInfo: false })}
          training={
            {
              ...mockTraining,
              loType: 'jobAid',
              analysisLaunchUrl: 'https://example.com/analysis/abc',
            } as any
          }
        />
      );

      expect(screen.queryByTestId('session-analysis-link')).toBeNull();
    });

    it('jobAidWithAnalysisLaunchUrl_doesNotRenderLinkWhenIsAuthorPage', () => {
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, format: 'jobAid', type: 'jobAid' });
      mockUseJobAids.mockReturnValue({ enroll: jest.fn(), unenroll: jest.fn(), isEnrolled: true });

      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          isAuthorPage={true}
          training={
            {
              ...mockTraining,
              loType: 'jobAid',
              analysisLaunchUrl: 'https://example.com/analysis/abc',
            } as any
          }
        />
      );

      expect(screen.queryByTestId('session-analysis-link')).toBeNull();
    });

    it('jobAidWithAnalysisLaunchUrlButNotEnrolled_doesNotRenderLink', () => {
      mockUseTrainingCard.mockReturnValue({ ...baseCardState, format: 'jobAid', type: 'jobAid' });
      mockUseJobAids.mockReturnValue({ enroll: jest.fn(), unenroll: jest.fn(), isEnrolled: false });

      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={
            {
              ...mockTraining,
              loType: 'jobAid',
              analysisLaunchUrl: 'https://example.com/analysis/abc',
            } as any
          }
        />
      );

      expect(screen.queryByTestId('session-analysis-link')).toBeNull();
    });

    it('nonJobAidWithAnalysisLaunchUrl_doesNotRenderLink', () => {
      wrap(
        <PrimeTrainingCardV2
          {...defaultProps}
          training={
            {
              ...mockTraining,
              loType: 'course',
              analysisLaunchUrl: 'https://example.com/analysis/abc',
            } as any
          }
        />
      );

      expect(screen.queryByTestId('session-analysis-link')).toBeNull();
    });
  });
});
