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
import { render, screen, act } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import PrimeFeedbackDialog from '@components/ALMFeedback/PrimeFeedbackDialog';
import { SendMessageToParent } from '@utils/widgets/base/EventHandlingBase';
import { emitL1FeedbackClosed } from '@components/ALMFeedback/FeedbackUtil';

// ─── Mocks ────────────────────────────────────────────────────────────────────

jest.mock('react-intl', () => ({
  useIntl: jest.fn(() => ({ locale: 'en-US' })),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn((key: string) => key),
  getPreferredLocalizedMetadata: jest.fn(() => ({ name: 'Test Course' })),
}));

jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  SendMessageToParent: jest.fn(),
}));

jest.mock('@utils/global', () => ({
  GetPrimeEmitEventLinks: jest.fn(() => []),
  getWidgetConfig: jest.fn(() => ({ isMobile: false })),
}));

jest.mock('@components/ALMFeedback/FeedbackUtil', () => ({
  emitL1FeedbackClosed: jest.fn(),
  getPrimeFeedbackAnswer: jest.fn((userAnswers: any, questions: any[], locale: string) =>
    questions.map((q: any) => ({
      questionId: q.questionId,
      mandatory: q.mandatory,
      questionType: q.questionType,
      answer: userAnswers[q.questionId] ?? '',
      userResponseLocale: locale.replace('-', '_'),
    }))
  ),
  mapQuestionType: jest.fn((q: any) => ({
    id: q.questionId,
    type: 'text',
    required: q.mandatory,
    questionText: q.localizedMetadata?.[0]?.name ?? '',
    translations: {},
  })),
}));

jest.mock('@components/ALMFeedback/PrimeFeedbackForm', () => ({
  __esModule: true,
  default: ({ questionItem }: any) => (
    <div data-testid={`feedback-form-${questionItem.questionId}`} />
  ),
}));

jest.mock('@components/ALMFeedbackV2', () => ({
  FormRenderer: ({ onFormSubmit, onCancel }: any) => (
    <div data-testid="form-renderer">
      <button data-testid="v2-submit" onClick={() => onFormSubmit({ 'q-scale': '7' })}>
        Submit
      </button>
      <button data-testid="v2-cancel" onClick={onCancel}>
        Cancel
      </button>
    </div>
  ),
}));

// The component imports hooks via '../../hooks' (a directory path), which Jest resolves
// differently from the '@hooks' alias (explicit index.ts). Mock the directory path directly.
jest.mock('../../../almLib/hooks', () => ({
  useAccount: jest.fn(),
  useNotifications: jest.fn(),
}));

jest.mock('@utils/widgets/utils', () => ({
  getUserId: jest.fn().mockResolvedValue('user123'),
}));

jest.mock('@contextProviders/DeviceContextProvider', () => ({
  useDeviceTypeContext: jest.fn(() => ({ isMobile: false })),
}));

jest.mock('react-redux', () => ({
  useDispatch: jest.fn(() => jest.fn()),
}));

jest.mock('@almStore/actions/notification/action', () => ({
  updateNotification: jest.fn(),
}));

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const mockScaleQuestion = {
  id: 'q1',
  questionId: 'q-scale',
  questionType: 'scaleTen',
  mandatory: true,
  answer: '',
  _transient: null,
  userResponseLocale: '',
  localizedMetadata: [{ locale: 'en-US', name: 'Rate this course' }],
};

const mockLikeabilityQuestion = {
  id: 'q2',
  questionId: 'q-likeability',
  questionType: 'likeability',
  mandatory: true,
  answer: '',
  _transient: null,
  userResponseLocale: '',
  localizedMetadata: [{ locale: 'en-US', name: 'Did you like this course?' }],
};

const mockQualitativeQuestion = {
  id: 'q3',
  questionId: 'q-qualitative',
  questionType: 'l1Qualitative',
  mandatory: false,
  answer: '',
  _transient: null,
  userResponseLocale: '',
  localizedMetadata: [{ locale: 'en-US', name: 'Any comments?' }],
};

const mockEnrollment = {
  id: 'enrollment1',
  loInstance: {
    id: 'instance1',
    enrollment: null,
    l1FeedbackInfo: {
      questions: [mockScaleQuestion],
      showAutomatically: false,
    },
  },
};

const mockTraining: any = {
  id: 'course1',
  loType: 'course',
  localizedMetadata: [{ locale: 'en-US', name: 'Test Course', description: '' }],
  enrollment: mockEnrollment,
};

const mockTrainingInstance: any = {
  id: 'instance1',
  enrollment: mockEnrollment,
};

const mockParentLo: any = {
  id: 'parent1',
  loType: 'course',
  localizedMetadata: [{ locale: 'en-US', name: 'Parent Course' }],
};

const mockUserNotification: any = {
  id: 'notif1',
  channel: 'email',
  modelIds: ['model1'],
  dateCreated: '2024-01-01',
  actionTaken: false,
  message: 'Feedback request',
  modelNames: ['Course Name'],
  modelTypes: ['learningObject'],
  read: false,
  role: 'learner',
};

const defaultProps = {
  training: mockTraining,
  trainingInstance: mockTrainingInstance,
  parentLo: mockParentLo,
  userNotification: mockUserNotification,
  closeFeedbackPopUp: jest.fn(),
  submitL1Feedback: jest.fn().mockResolvedValue(undefined),
};

const renderComponent = (props: Partial<typeof defaultProps> = {}) =>
  render(<PrimeFeedbackDialog {...defaultProps} {...props} />);

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('PrimeFeedbackDialog gaps', () => {
  // Resolved via jest.mock('../../../almLib/hooks') above
  const { useAccount, useNotifications } = require('../../../almLib/hooks');
  let mockUpdateNotificationAPI: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    // Re-establish all mock implementations after clearAllMocks()
    const reactIntl = require('react-intl');
    reactIntl.useIntl.mockReturnValue({ locale: 'en-US' });

    const translationService = require('@utils/translationService');
    translationService.GetTranslation.mockImplementation((key: string) => key);
    translationService.getPreferredLocalizedMetadata.mockReturnValue({ name: 'Test Course' });

    const globalUtils = require('@utils/global');
    globalUtils.GetPrimeEmitEventLinks.mockReturnValue([]);
    globalUtils.getWidgetConfig.mockReturnValue({ isMobile: false });

    const deviceContext = require('@contextProviders/DeviceContextProvider');
    deviceContext.useDeviceTypeContext.mockReturnValue({ isMobile: false });

    const widgetUtils = require('@utils/widgets/utils');
    widgetUtils.getUserId.mockResolvedValue('user123');

    mockUpdateNotificationAPI = jest.fn();
    useAccount.mockReturnValue({ account: { newFeedbackFormEnabled: false } });
    useNotifications.mockReturnValue({ updateNotification: mockUpdateNotificationAPI });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  const enrollmentWith = (showAutomatically: boolean) => {
    const enrollment = {
      id: 'enrollment1',
      loInstance: {
        id: 'instance1',
        enrollment: null,
        l1FeedbackInfo: { questions: [mockScaleQuestion], showAutomatically },
      },
    };
    return {
      training: { ...mockTraining, enrollment },
      trainingInstance: { ...mockTrainingInstance, enrollment },
    } as any;
  };

  const answerScale7 = () =>
    jest.spyOn(document, 'getElementById').mockImplementation((id: string) =>
      Object.assign(document.createElement('input'), {
        checked: id === 'scaleTen-q-scale-6',
        value: id === 'scaleTen-q-scale-6' ? '7' : '',
      })
    );

  describe('mobile layout', () => {
    const footerOf = (c: HTMLElement) => c.querySelector('.feedback_l1feedback_footer') as HTMLElement;

    it('desktop_footerHasSpacerColumnAndTwoColWrapper', () => {
      const { container } = renderComponent();
      expect(footerOf(container).querySelector('.feedback_tenCols')).not.toBeNull();
      expect(footerOf(container).querySelector('.feedback_twoCols')).not.toBeNull();
    });

    it('mobileWidgetConfig_footerDropsSpacerColumnAndTwoColWrapper', () => {
      require('@utils/global').getWidgetConfig.mockReturnValue({ isMobile: true });
      const { container } = renderComponent();
      expect(footerOf(container).querySelector('.feedback_tenCols')).toBeNull();
      expect(footerOf(container).querySelector('.feedback_twoCols')).toBeNull();
      expect(footerOf(container).querySelector('#l1Feedback-submit')).not.toBeNull();
    });
  });

  describe('dialog width', () => {
    const dialogOf = (c: HTMLElement) => c.querySelector('[role="dialog"]') as HTMLElement;

    it('newFormOnDesktop_dialogIs780pxWide', () => {
      useAccount.mockReturnValue({ account: { newFeedbackFormEnabled: true } });
      const { container } = renderComponent();
      expect(dialogOf(container).style.width).toBe('780px');
    });

    it('newFormOnMobileBreakpoint_dialogHasNoWidthOverride', () => {
      useAccount.mockReturnValue({ account: { newFeedbackFormEnabled: true } });
      require('@contextProviders/DeviceContextProvider').useDeviceTypeContext.mockReturnValue({ isMobile: true });
      const { container } = renderComponent();
      expect(dialogOf(container).style.width).toBe('');
    });

    it('oldFormOnDesktop_dialogHasNoWidthOverride', () => {
      const { container } = renderComponent();
      expect(dialogOf(container).style.width).toBe('');
    });
  });

  describe('showAutomatically in the submission payload', () => {
    it('oldForm_trueFlagIsForwarded', async () => {
      answerScale7();
      const submitL1Feedback = jest.fn().mockResolvedValue(undefined);
      renderComponent({ ...enrollmentWith(true), submitL1Feedback });
      await act(async () => { userEvent.click(screen.getByText('text.done')); });
      expect(submitL1Feedback.mock.calls[0][1].attributes.showAutomatically).toBe(true);
    });

    it('oldForm_falseFlagStaysFalse', async () => {
      answerScale7();
      const submitL1Feedback = jest.fn().mockResolvedValue(undefined);
      renderComponent({ ...enrollmentWith(false), submitL1Feedback });
      await act(async () => { userEvent.click(screen.getByText('text.done')); });
      expect(submitL1Feedback.mock.calls[0][1].attributes.showAutomatically).toBe(false);
    });

    it('newForm_trueFlagIsForwarded', async () => {
      useAccount.mockReturnValue({ account: { newFeedbackFormEnabled: true } });
      const submitL1Feedback = jest.fn().mockResolvedValue(undefined);
      renderComponent({ ...enrollmentWith(true), submitL1Feedback });
      await act(async () => { userEvent.click(screen.getByTestId('v2-submit')); });
      expect(submitL1Feedback.mock.calls[0][1].attributes.showAutomatically).toBe(true);
    });
  });

  describe('new form — error handling', () => {
    beforeEach(() => {
      useAccount.mockReturnValue({ account: { newFeedbackFormEnabled: true } });
    });
    const errorWith = (info: string) => ({ responseText: JSON.stringify({ source: { info } }) });

    it('unknownError_showsNoBannerDoesNotCloseAndDoesNotUpdateNotification', async () => {
      jest.useFakeTimers();
      const closeFeedbackPopUp = jest.fn();
      const submitL1Feedback = jest.fn().mockRejectedValue(errorWith('Some unexpected server error.'));
      renderComponent({ closeFeedbackPopUp, submitL1Feedback });
      await act(async () => { userEvent.click(screen.getByTestId('v2-submit')); });
      act(() => { jest.advanceTimersByTime(5000); });
      expect(screen.queryByText('succMsg.L1Feedback.submitted')).toBeNull();
      expect(screen.queryByText('errMsg.L1feedback')).toBeNull();
      expect(closeFeedbackPopUp).not.toHaveBeenCalled();
      expect(mockUpdateNotificationAPI).not.toHaveBeenCalled();
      expect(emitL1FeedbackClosed).not.toHaveBeenCalled();
    });

    it('alreadyGiven_updatesNotificationAndClosesAfterTimerWithoutEmitting', async () => {
      jest.useFakeTimers();
      const closeFeedbackPopUp = jest.fn();
      const submitL1Feedback = jest.fn().mockRejectedValue(errorWith('Feedback for the LO is already given.'));
      renderComponent({ closeFeedbackPopUp, submitL1Feedback });
      await act(async () => { userEvent.click(screen.getByTestId('v2-submit')); });
      expect(mockUpdateNotificationAPI).toHaveBeenCalledTimes(1);
      expect(closeFeedbackPopUp).not.toHaveBeenCalled();
      act(() => { jest.advanceTimersByTime(2000); });
      expect(closeFeedbackPopUp).toHaveBeenCalledWith('parent1', 'notif1');
      expect(emitL1FeedbackClosed).not.toHaveBeenCalled();
    });
  });
});
