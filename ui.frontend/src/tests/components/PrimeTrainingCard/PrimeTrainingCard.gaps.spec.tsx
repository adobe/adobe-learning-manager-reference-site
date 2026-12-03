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
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as ReduxProvider } from 'react-redux';
import { Provider as SpectrumProvider, defaultTheme } from '@adobe/react-spectrum';
import { IntlProvider } from 'react-intl';
import PrimeTrainingCard from '@components/Catalog/PrimeTrainingCard/PrimeTrainingCard';
import '@testing-library/jest-dom/extend-expect';
import store from '../../../store/APIStore';

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => {
    const map: Record<string, string> = {
      'alm.training.course': 'Course',
      'alm.training.learningProgram': 'Learning Program',
      'alm.training.jobAid': 'Job Aid',
      'alm.format.selfPaced': 'Self Paced',
      'alm.catalog.card.skills.label': 'Skills',
      'alm.jobaid.view': 'View',
      'alm.text.download': 'Download',
    };
    return map[key] || key;
  },
  formatMap: { 'Self Paced': 'alm.format.selfPaced' },
}));

jest.mock('@utils/dateTime', () => ({
  modifyTimeDDMMYY: (date: string) => (date ? `fmt:${date}` : ''),
}));

jest.mock('@utils/price', () => ({
  getFormattedPrice: (price: string) => `$${price}`,
  isCommerceEnabled: jest.fn(() => true),
}));

jest.mock('@utils/global', () => ({
  navigateToLogin: jest.fn(),
}));

jest.mock('../../../almLib/utils/icons/SendSvg', () => ({ SEND_SVG: () => null }));
jest.mock('../../../almLib/utils/icons/ThreeDotsMenuSvg', () => ({ THREE_DOTS_MENU_SVG: () => null }));

// useCanShowRating is a jest.fn() — implementation restored in beforeEach (resetMocks: true clears it)
jest.mock('@utils/hooks', () => ({
  useCanShowRating: jest.fn(() => true),
}));

jest.mock('@components/ALMRatings', () => ({
  ALMStarRating: () => <div data-testid="star-rating" />,
}));

jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => ({ user: { id: 'user1', account: {} } }),
  UserContextProvider: ({ children }: any) => <>{children}</>,
}));

// Hook mocks — return values restored in beforeEach (resetMocks: true clears mockReturnValue)
jest.mock('@hooks/catalog/useTrainingCard', () => ({
  useTrainingCard: jest.fn(),
}));

jest.mock('@hooks', () => ({
  useTrainingPage: jest.fn(),
}));

jest.mock('@hooks/useJobAids', () => ({
  useJobAids: jest.fn(),
}));

// Messages for formatMessage calls that have no defaultMessage in the component source
const intlMessages = {
  'alm.catalog.card.due.date': 'Due: {0}',
  'alm.catalog.card.progress.percent': '{0}% complete',
  'alm.label.view': 'View {name}',
};

const renderCard = (props: any) =>
  render(
    <ReduxProvider store={store}>
      <SpectrumProvider theme={defaultTheme}>
        <IntlProvider locale="en" messages={intlMessages}>
          <PrimeTrainingCard {...props} />
        </IntlProvider>
      </SpectrumProvider>
    </ReduxProvider>
  );

const makeTraining = (overrides: object = {}) => ({
  id: 'training-1',
  loType: 'course',
  price: null,
  rating: null,
  instances: [],
  ...overrides,
});

const makeProps = (training: any = makeTraining()) => ({
  training,
  guest: false,
  signUpURL: '',
  almDomain: 'test.example.com',
});

const makeCardHookReturn = (overrides: object = {}) => ({
  format: 'Self Paced',
  type: 'course',
  skillNames: 'React, TypeScript',
  name: 'Test Training',
  description: 'Test Description',
  imageUrl: '',
  cardBgStyle: {},
  enrollment: null,
  cardClickHandler: jest.fn(),
  ...overrides,
});

const makeJobAidsHookReturn = (overrides: object = {}) => ({
  enroll: jest.fn(),
  unenroll: jest.fn(),
  jobAidAddToListMsg: 'Add to My Learning',
  jobAidRemoveToListMsg: 'Remove from My Learning',
  nameClickHandler: jest.fn(),
  isEnrolled: false,
  ...overrides,
});

describe('PrimeTrainingCard', () => {
  let mockUseTrainingCard: jest.Mock;
  let mockUseTrainingPage: jest.Mock;
  let mockUseJobAids: jest.Mock;

  beforeEach(() => {
    mockUseTrainingCard = require('@hooks/catalog/useTrainingCard').useTrainingCard;
    mockUseTrainingPage = require('@hooks').useTrainingPage;
    mockUseJobAids = require('@hooks/useJobAids').useJobAids;

    mockUseTrainingCard.mockReturnValue(makeCardHookReturn());
    mockUseTrainingPage.mockReturnValue({
      enrollmentHandler: jest.fn(),
      unEnrollmentHandler: jest.fn(),
      jobAidClickHandler: jest.fn(),
    });
    mockUseJobAids.mockReturnValue(makeJobAidsHookReturn());

    require('@utils/price').isCommerceEnabled.mockReturnValue(true);
    require('@utils/hooks').useCanShowRating.mockReturnValue(true);

    jest.spyOn(store, 'getState').mockReturnValue({} as any);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const hookWith = (overrides: object) => mockUseTrainingCard.mockReturnValue(makeCardHookReturn(overrides));
  const extra = (c: HTMLElement) => c.querySelector('.extra') as HTMLElement;

  describe('Due date source (completionDeadline memo)', () => {
    it('enrollmentDeadline_isUsed', () => {
      hookWith({ enrollment: { progressPercent: 50, hasPassed: false, completionDeadline: '2024-01-01' } });
      renderCard(makeProps());
      expect(screen.getByText('Due: fmt:2024-01-01')).toBeInTheDocument();
    });

    it('enrollmentDeadline_winsOverLoInstanceDeadline', () => {
      hookWith({
        enrollment: {
          progressPercent: 50,
          hasPassed: false,
          completionDeadline: '2024-01-01',
          loInstance: { completionDeadline: '2025-02-02' },
        },
      });
      renderCard(makeProps());
      expect(screen.getByText('Due: fmt:2024-01-01')).toBeInTheDocument();
      expect(screen.queryByText('Due: fmt:2025-02-02')).not.toBeInTheDocument();
    });

    it('loInstanceDeadline_usedWhenEnrollmentHasNone', () => {
      hookWith({
        enrollment: {
          progressPercent: 50,
          hasPassed: false,
          completionDeadline: null,
          loInstance: { completionDeadline: '2025-02-02' },
        },
      });
      renderCard(makeProps());
      expect(screen.getByText('Due: fmt:2025-02-02')).toBeInTheDocument();
    });

    it('noDeadlineAnywhere_dueDateNotRendered', () => {
      hookWith({
        enrollment: { progressPercent: 50, hasPassed: false, completionDeadline: null, loInstance: {} },
      });
      renderCard(makeProps());
      expect(screen.queryByText(/Due:/)).not.toBeInTheDocument();
    });

    it('notEnrolled_dueDateNotRendered', () => {
      renderCard(makeProps());
      expect(screen.queryByText(/Due:/)).not.toBeInTheDocument();
    });
  });

  describe('description and backdrop', () => {
    it('description_present_rendersParagraphWithText', () => {
      hookWith({ description: 'Some details' });
      const { container } = renderCard(makeProps());
      expect(container.querySelector('p.description')?.textContent).toBe('Some details');
    });

    it('description_empty_rendersNoParagraph', () => {
      hookWith({ description: '' });
      const { container } = renderCard(makeProps());
      expect(container.querySelector('p.description')).toBeNull();
    });

    it('imageUrl_present_rendersBackdrop', () => {
      hookWith({ imageUrl: 'https://img/x.png' });
      const { container } = renderCard(makeProps());
      expect(container.querySelectorAll('.backdrop')).toHaveLength(1);
    });

    it('imageUrl_empty_rendersNoBackdrop', () => {
      hookWith({ imageUrl: '' });
      const { container } = renderCard(makeProps());
      expect(container.querySelector('.backdrop')).toBeNull();
    });
  });

  describe('extra header exclusivity', () => {
    it('notEnrolledWithSkills_showsSkillsHeader', () => {
      const { container } = renderCard(makeProps());
      expect(extra(container).querySelector('.extraWrapper')).not.toBeNull();
      expect(extra(container).querySelector('.extraLabel')?.textContent).toContain('React, TypeScript');
      expect(within(extra(container)).queryByRole('progressbar')).toBeNull();
    });

    it('notEnrolledWithoutSkills_showsOnlyTheMenuIcon', () => {
      hookWith({ skillNames: '' });
      const { container } = renderCard(makeProps());
      expect(extra(container).querySelector('.extraIcon')).not.toBeNull();
      expect(extra(container).querySelector('.extraWrapper')).toBeNull();
    });

    it('enrolledInProgress_progressBarReplacesSkillsHeader', () => {
      hookWith({ enrollment: { progressPercent: 40, hasPassed: false } });
      const { container } = renderCard(makeProps());
      expect(within(extra(container)).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
      expect(extra(container).querySelector('.extraWrapper')).toBeNull();
      expect(extra(container).querySelector('.extraIcon')).toBeNull();
    });

    it('enrolledPassed_completeLabelReplacesSkillsHeader', () => {
      hookWith({ enrollment: { progressPercent: 100, hasPassed: true } });
      const { container } = renderCard(makeProps());
      expect(extra(container).querySelector('.completed')?.textContent).toBe('Complete');
      expect(extra(container).querySelector('.extraWrapper')).toBeNull();
    });

    it('jobAidPassed_fallsBackToSkillsHeaderWithoutCompleteLabel', () => {
      hookWith({ type: 'jobAid', enrollment: { progressPercent: 100, hasPassed: true } });
      const { container } = renderCard(makeProps(makeTraining({ loType: 'jobAid' })));
      expect(extra(container).querySelector('.completed')).toBeNull();
      expect(extra(container).querySelector('.extraWrapper')).not.toBeNull();
    });
  });
});
