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
const mockGetFormattedDate = jest.fn();
const mockGetPreferredLocalizedMetadata = jest.fn();
const mockUseUserContext = jest.fn();
const mockNavigateToTrainingOverviewPage = jest.fn();
const mockNavigateToMyLearningPage = jest.fn();

const mockTemplates: Record<string, string> = {
  'alm.badge.type.completed': 'Awarded on {formattedDate} for completing the {badgeAquiredForType}. Well done',
  'alm.badge.type.notCompleted': 'Complete the {badgeAquiredForType} to earn this badge',
  'alm.badge.type.notCompleted.label': 'Not completed: {badgeTypeName}',
  'alm.badge.downloadPdf': 'Download PDF for {badgeName}',
  'alm.badge.downloadImg': 'Download image for {badgeName}',
  'alm.badge.checkbox': 'Select {badgeName}',
};
const mockTypeNames: Record<string, string> = {
  'alm.text.course': 'course',
  'alm.text.learningProgram': 'learning path',
  'alm.text.certification': 'certification',
  'alm.text.skill': 'skill',
};

jest.mock('@utils/dateTime', () => ({
  GetFormattedDate: (...args: any[]) => mockGetFormattedDate(...args),
}));

jest.mock('@utils/global', () => ({
  getALMConfig: () => ({ learnerMobileApp: false }),
  getALMObject: () => ({
    navigateToTrainingOverviewPage: mockNavigateToTrainingOverviewPage,
    navigateToMyLearningPage: mockNavigateToMyLearningPage,
  }),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => mockTypeNames[key] || key,
  GetTranslationsReplaced: (key: string, replacements: Record<string, string>) =>
    Object.keys(replacements).reduce(
      (text, k) => text.split(`{${k}}`).join(replacements[k]),
      mockTemplates[key] || key
    ),
  getPreferredLocalizedMetadata: (...args: any[]) => mockGetPreferredLocalizedMetadata(...args),
}));

jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => mockUseUserContext(),
}));

import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Provider, lightTheme } from '@adobe/react-spectrum';
import BadgeElement from '@components/Badges/BadgeElement/BadgeElement';

const baseProps = {
  id: 'b1',
  badge: { name: 'Gold', imageUrl: 'https://example.com/g.png' },
  dateAchieved: '2024-12-31',
  loModel: { id: 'lo-1', loType: 'course', localizedMetadata: { en: 'meta' } },
  num: 0,
  setNum: jest.fn(),
  handleDownloadPdfClick: jest.fn(),
  handleDownloadImgClick: jest.fn(),
};

const renderBadge = (overrides: any = {}) =>
  render(
    <Provider theme={lightTheme} colorScheme="light">
      <BadgeElement {...baseProps} {...overrides} />
    </Provider>
  );

const sentence = (container: HTMLElement) => (container.querySelector('[class*="para"]') as HTMLElement).textContent;

describe('BadgeElement — type sentence assembly with realistic translations', () => {
  beforeEach(() => {
    mockGetFormattedDate.mockReturnValue('12/31/2024');
    mockGetPreferredLocalizedMetadata.mockReturnValue({ name: 'Intro to Testing' });
    mockUseUserContext.mockReturnValue({ user: { uiLocale: 'fr-FR' } });
  });

  describe('achieved badge', () => {
    it('places the type word, then the link, between the translated prefix and suffix', () => {
      const { container } = renderBadge();
      expect(sentence(container)).toBe(
        'Awarded on 12/31/2024 for completing the course Intro to Testing. Well done'
      );
    });

    it('renders the link text as the badge type name with the name as its aria-label', () => {
      renderBadge();
      const link = screen.getByRole('button', { name: 'Intro to Testing' });
      expect(link.textContent).toBe('Intro to Testing');
    });

    it('uses the translated learning-program term for a learningProgram model', () => {
      const { container } = renderBadge({ loModel: { ...baseProps.loModel, loType: 'learningProgram' } });
      expect(sentence(container)).toBe(
        'Awarded on 12/31/2024 for completing the learning path Intro to Testing. Well done'
      );
    });

    it('formats the achieved date with the user ui locale', () => {
      renderBadge();
      expect(mockGetFormattedDate).toHaveBeenCalledWith('2024-12-31', 'fr-FR');
    });
  });

  describe('in-progress badge', () => {
    it('assembles the not-completed sentence around the type word and link', () => {
      const { container } = renderBadge({ dateAchieved: null });
      expect(sentence(container)).toBe('Complete the course Intro to Testing to earn this badge');
    });

    it('uses the not-completed aria-label with the type name on the link', () => {
      renderBadge({ dateAchieved: null });
      expect(screen.getByRole('button', { name: 'Not completed: Intro to Testing' })).toBeTruthy();
    });

    it('does not format any date', () => {
      renderBadge({ dateAchieved: null });
      expect(mockGetFormattedDate).not.toHaveBeenCalled();
    });
  });

  describe('skill badge (no loType)', () => {
    const skillModel = { id: 's1', type: 'skillLevel', skill: { name: 'JavaScript' } };

    it('uses the translated skill term and the skill name', () => {
      const { container } = renderBadge({ loModel: skillModel, dateAchieved: null });
      expect(sentence(container)).toBe('Complete the skill JavaScript to earn this badge');
    });

    it('navigates to My Learning with the skill name when the link is clicked', () => {
      renderBadge({ loModel: skillModel, dateAchieved: null });
      fireEvent.click(screen.getByText('JavaScript'));
      expect(mockNavigateToMyLearningPage).toHaveBeenCalledWith({ skillName: 'JavaScript' });
      expect(mockNavigateToTrainingOverviewPage).not.toHaveBeenCalled();
    });
  });

  describe('localized metadata', () => {
    it('resolves the name through getPreferredLocalizedMetadata with the ui locale', () => {
      renderBadge();
      expect(mockGetPreferredLocalizedMetadata).toHaveBeenCalledWith({ en: 'meta' }, 'fr-FR');
    });

    it('renders an empty type name when the model has no localizedMetadata', () => {
      mockGetPreferredLocalizedMetadata.mockClear();
      const { container } = renderBadge({ loModel: { id: 'lo-1', loType: 'course' }, dateAchieved: null });
      expect(mockGetPreferredLocalizedMetadata).not.toHaveBeenCalled();
      expect(sentence(container)).toBe('Complete the course  to earn this badge');
    });
  });

  describe('fallbacks', () => {
    it('falls back to the English locale when the user has no uiLocale', () => {
      mockUseUserContext.mockReturnValue({ user: {} });
      renderBadge();
      expect(mockGetFormattedDate).toHaveBeenCalledWith('2024-12-31', 'en-US');
      expect(mockGetPreferredLocalizedMetadata).toHaveBeenCalledWith({ en: 'meta' }, 'en-US');
    });

    it('falls back to the English locale when the user context is null', () => {
      mockUseUserContext.mockReturnValue(null);
      renderBadge();
      expect(mockGetFormattedDate).toHaveBeenCalledWith('2024-12-31', 'en-US');
    });

    it('uses an empty badge name in labels and the title when the badge has no name', () => {
      const { container } = renderBadge({ badge: { imageUrl: 'https://example.com/g.png' } });
      expect(screen.getByLabelText('Download PDF for')).toBeTruthy();
      expect(screen.getByLabelText('Download image for')).toBeTruthy();
      expect(container.querySelector('[class*="badgename"]')!.textContent).toBe('');
    });

    it('interpolates the badge name into the download and checkbox labels', () => {
      renderBadge();
      expect(screen.getByLabelText('Download PDF for Gold')).toBeTruthy();
      expect(screen.getByLabelText('Download image for Gold')).toBeTruthy();
      expect(screen.getByRole('checkbox').getAttribute('aria-label')).toBe('Select Gold');
    });
  });
});
