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
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import { Provider as SpectrumProvider, defaultTheme } from '@adobe/react-spectrum';
import PrimeTrainingsContainer from '@components/Catalog/PrimeTrainingsContainer/PrimeTrainingsContainer';
import { useLoadMore } from '@hooks';
import { useFeedback } from '@hooks/feedback';
import { navigateToLo } from '@utils/global';
import {
  showRating,
  showEffectivenessIndex,
} from '@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper';
import { openJobAid } from '@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper';
import { PrimeAccount, PrimeLearningObject, PrimeUser } from '@models/PrimeModels';

// Factory mocks prevent transitive module loading
jest.mock('@components/Catalog/PrimeTrainingList', () => ({
  PrimeTrainingList: ({ training }: any) => (
    <li data-testid="training-list-item" data-training-id={training.id} />
  ),
}));

jest.mock('@components/Catalog/PrimeTrainingCardV2', () => ({
  PrimeTrainingCardV2: ({ training, handleActionClick, handleLoNameClick, showProgressBar }: any) => (
    <div
      data-testid="training-card"
      data-training-id={training.id}
      data-show-progress={String(showProgressBar)}
    >
      <button data-testid="action-btn" onClick={handleActionClick}>Action</button>
      <button data-testid="name-btn" onClick={() => handleLoNameClick(training)}>Name</button>
    </div>
  ),
}));

jest.mock('@components/ALMFeedback', () => ({
  PrimeFeedbackWrapper: () => <div data-testid="feedback-wrapper" />,
}));

jest.mock('@hooks', () => ({ useLoadMore: jest.fn() }));
jest.mock('@hooks/feedback', () => ({ useFeedback: jest.fn() }));

jest.mock('@utils/global', () => ({
  navigateToLo: jest.fn(),
  getALMConfig: jest.fn(() => ({})),
}));

jest.mock('@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper', () => ({
  showRating: jest.fn(),
  showEffectivenessIndex: jest.fn(),
  showAuthorInfo: jest.fn(),
}));

jest.mock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper', () => ({
  canShowPrice: jest.fn(),
  launchPlayerHandler: jest.fn(),
  openJobAid: jest.fn(),
}));

jest.mock('@utils/widgets/common', () => ({
  CARD_WIDTH_EXCLUDING_PADDING: 300,
}));

const mockAccount = { id: 'account123' } as PrimeAccount;
const mockUser = { id: 'user1' } as PrimeUser;

const mockTrainings: PrimeLearningObject[] = [
  { id: 'training1', loType: 'course', enrollment: null } as any,
  { id: 'training2', loType: 'learningProgram', enrollment: { id: 'e1' } } as any,
  { id: 'training3', loType: 'course', enrollment: null } as any,
];

const defaultFeedbackReturn = {
  feedbackTrainingId: '',
  trainingInstanceId: '',
  playerLaunchTimeStamp: 0,
  shouldLaunchFeedback: false,
  handleL1FeedbackLaunch: jest.fn(),
  fetchCurrentLo: jest.fn(),
  getFilteredNotificationForFeedback: jest.fn(),
  submitL1Feedback: jest.fn(),
  closeFeedbackWrapper: jest.fn(),
};

beforeEach(() => {
  // useFeedback return value is destructured — must be restored with resetMocks: true
  (useFeedback as jest.Mock).mockReturnValue({ ...defaultFeedbackReturn });
});

const renderContainer = (props: Partial<React.ComponentProps<typeof PrimeTrainingsContainer>> = {}) =>
  render(
    <SpectrumProvider theme={defaultTheme}>
      <IntlProvider locale="en" messages={{ 'alm.catalog.no.result': 'No results found' }}>
        <PrimeTrainingsContainer
          trainings={mockTrainings}
          loadMoreTraining={jest.fn()}
          hasMoreItems={false}
          guest={false}
          user={mockUser}
          account={mockAccount}
          view="LIST_VIEW"
          enrollmentHandler={jest.fn() as any}
          updateLearningObject={jest.fn() as any}
          isloading={false}
          removeTrainingFromListById={jest.fn()}
          addBookmarkHandler={jest.fn()}
          removeBookmarkHandler={jest.fn()}
          {...props}
        />
      </IntlProvider>
    </SpectrumProvider>
  );

describe('PrimeTrainingsContainer: trainings === null', () => {
  // null means "not loaded yet" (distinct from a loaded-but-empty []): the no-results
  // message must not appear, and neither view may crash while rendering nothing.
  it('listView_nullTrainings_notLoading_showsNoMessageAndNoItems', () => {
    const { container } = renderContainer({ trainings: null, view: 'LIST_VIEW', isloading: false });
    expect(screen.queryByText('No results found')).not.toBeInTheDocument();
    expect(container.querySelector('[data-automationid="trainingsList"]')).toBeInTheDocument();
    expect(screen.queryAllByTestId('training-list-item')).toHaveLength(0);
  });

  it('tileView_nullTrainings_notLoading_showsNoMessageAndNoCards', () => {
    const { container } = renderContainer({ trainings: null, view: 'TILE_VIEW', isloading: false });
    expect(screen.queryByText('No results found')).not.toBeInTheDocument();
    expect(container.querySelector('[data-automationid="trainingsCard"]')).toBeInTheDocument();
    expect(screen.queryAllByTestId('training-card')).toHaveLength(0);
  });

  it('emptyArray_notLoading_stillShowsTheNoResultsMessage', () => {
    renderContainer({ trainings: [], isloading: false });
    expect(screen.getByText('No results found')).toBeInTheDocument();
  });

  it('emptyArray_whileLoading_hidesTheNoResultsMessage', () => {
    renderContainer({ trainings: [], isloading: true });
    expect(screen.queryByText('No results found')).not.toBeInTheDocument();
  });
});
