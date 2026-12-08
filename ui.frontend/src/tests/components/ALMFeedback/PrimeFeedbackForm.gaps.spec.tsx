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
import { render, fireEvent } from '@testing-library/react';
import PrimeFeedbackForm from '@components/ALMFeedback/PrimeFeedbackForm';

const mockGetTranslation = jest.fn((key: string) => key);
const mockGetTranslationReplaced = jest.fn((key: string, val: string) => `${key}:${val}`);

jest.mock('@utils/constants', () => ({
  ...jest.requireActual('@utils/constants'),
  SCALE_TEN: 'SCALE_TEN',
  LIKEABILITY: 'LIKEABILITY',
}));

const mockUseIntl = jest.fn(() => ({ locale: 'en-US' }));

jest.mock('react-intl', () => ({
  useIntl: () => mockUseIntl(),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => mockGetTranslation(key),
  GetTranslationReplaced: (key: string, val: string) => mockGetTranslationReplaced(key, val),
}));

const scaleTenQuestion: any = {
  id: 'q1',
  questionId: 'q1',
  questionType: 'SCALE_TEN',
  mandatory: true,
  localizedMetadata: [{ locale: 'en-US', name: 'Rate this course' }],
  answer: '',
  userResponseLocale: '',
  _transient: null,
};

const likeabilityQuestion: any = {
  ...scaleTenQuestion,
  questionId: 'q2',
  questionType: 'LIKEABILITY',
  localizedMetadata: [{ locale: 'en-US', name: 'Was content engaging?' }],
};

const textQuestion: any = {
  ...scaleTenQuestion,
  questionId: 'q3',
  questionType: 'L1_QUALITATIVE',
  localizedMetadata: [{ locale: 'en-US', name: 'What did you like?' }],
};

const scaleTenValues = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const likeabilityValues = ['Strongly Disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly Agree'];

const renderForm = (props: Partial<React.ComponentProps<typeof PrimeFeedbackForm>> = {}) =>
  render(
    <PrimeFeedbackForm
      questionItem={scaleTenQuestion}
      scaleTenQuestionValues={scaleTenValues}
      likeabilityQuestionValues={likeabilityValues}
      index={0}
      isMandatory={true}
      {...props}
    />
  );

describe('PrimeFeedbackForm gaps', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseIntl.mockReturnValue({ locale: 'en-US' });
  });

  const typeAndKeyUp = (container: HTMLElement, length: number) => {
    const textarea = container.querySelector('textarea') as HTMLTextAreaElement;
    // maxLength is not enforced for programmatic assignment, mirroring pasted/over-limit content
    textarea.value = 'a'.repeat(length);
    fireEvent.keyUp(textarea);
  };

  describe('question text locale resolution', () => {
    it('neitherCurrentLocaleNorEnUs_rendersNoQuestionText', () => {
      const { container } = renderForm({
        questionItem: {
          ...scaleTenQuestion,
          localizedMetadata: [{ locale: 'fr-FR', name: 'French only' }],
        },
      });

      expect(container.textContent).not.toContain('French only');
      expect(container.querySelector('.feedback_l1_question label')?.textContent).toBe('');
    });

    it('currentLocaleMissingButEnUsPresent_fallsBackToEnUs', () => {
      mockUseIntl.mockReturnValue({ locale: 'de-DE' });
      const { container } = renderForm({
        questionItem: {
          ...scaleTenQuestion,
          localizedMetadata: [
            { locale: 'fr-FR', name: 'French' },
            { locale: 'en-US', name: 'English fallback' },
          ],
        },
      });

      expect(container.querySelector('.feedback_l1_question label')?.textContent).toBe('English fallback');
    });
  });

  describe('500-character counter clamp', () => {
    it('keyUp_exactlyAtLimit_showsZeroRemaining', () => {
      const { container } = renderForm({ questionItem: textQuestion });
      typeAndKeyUp(container, 500);
      expect(mockGetTranslationReplaced).toHaveBeenLastCalledWith('text.numCharsLeft', '0');
    });

    it('keyUp_oneBelowLimit_showsOneRemaining', () => {
      const { container } = renderForm({ questionItem: textQuestion });
      typeAndKeyUp(container, 499);
      expect(mockGetTranslationReplaced).toHaveBeenLastCalledWith('text.numCharsLeft', '1');
    });

    it('keyUp_beyondLimit_clampsRemainingAtZeroNeverNegative', () => {
      const { container } = renderForm({ questionItem: textQuestion });
      typeAndKeyUp(container, 650);
      expect(mockGetTranslationReplaced).toHaveBeenLastCalledWith('text.numCharsLeft', '0');
    });

    it('textarea_declaresTheSameMaxLengthAsTheCounterLimit', () => {
      const { container } = renderForm({ questionItem: textQuestion });
      expect(container.querySelector('textarea')?.getAttribute('maxlength')).toBe('500');
    });
  });
});
