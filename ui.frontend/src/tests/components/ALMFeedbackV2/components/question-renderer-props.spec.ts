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
import { getErrorMessagehandler } from '@components/ALMFeedbackV2/components/question-renderer-props';
import { QuestionType } from '@models/FeedbackModel';

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => `translated:${key}`,
}));

describe('getErrorMessagehandler', () => {
  describe('TEXT question', () => {
    it('invalid_returnsTextRequiredMessage', () => {
      const handler = getErrorMessagehandler(QuestionType.TEXT);

      expect(handler({ isInvalid: true })).toBe('translated:alm.feedback.text.required');
    });

    it('valid_returnsNull', () => {
      const handler = getErrorMessagehandler(QuestionType.TEXT);

      expect(handler({ isInvalid: false })).toBeNull();
    });
  });

  describe.each([QuestionType.NPS, QuestionType.LIKERT, QuestionType.COURSE_EFFECTIVENESS])(
    '%s question',
    questionType => {
      it('invalid_returnsLikertRequiredMessage', () => {
        const handler = getErrorMessagehandler(questionType);

        expect(handler({ isInvalid: true })).toBe('translated:alm.feedback.text.likert.required');
      });

      it('valid_returnsNull', () => {
        const handler = getErrorMessagehandler(questionType);

        expect(handler({ isInvalid: false })).toBeNull();
      });
    }
  );
});
