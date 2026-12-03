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
jest.mock('@hooks/customPages/useALMCoursePathWidget');
jest.mock('@hooks/feedback');
jest.mock('@hooks/customPages/useStripScroll');
jest.mock('@hooks/customPages/useALMInspectMode');
jest.mock('@contextProviders/userContextProvider');
jest.mock('@utils/translationService');

jest.mock('@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper', () => ({
  showProgressBar: jest.fn(() => false),
  showSkills: jest.fn(() => false),
  showPRLInfo: jest.fn(() => false),
  showRating: jest.fn(() => false),
  showEffectivenessIndex: jest.fn(() => false),
  showAuthorInfo: jest.fn(() => false),
  showRecommendedReason: jest.fn(() => false),
}));

jest.mock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper', () => ({
  handleLinkCLick: jest.fn(),
  canShowPrice: jest.fn(() => false),
  launchPlayerHandler: jest.fn(),
  openJobAid: jest.fn(),
}));

const mockCardResults: Record<string, unknown> = {};
jest.mock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2', () => ({
  __esModule: true,
  default: (props: any) => {
    const id = props.training.id;
    return (
      <div
        data-testid={`card-${id}`}
        data-reason={props.recoReason}
        data-reason-model={props.recoReasonModel}
      >
        <button
          data-testid={`name-${id}`}
          onClick={() => props.handleLoNameClick(props.training, 'https://res.example/loc')}
        />
        <button data-testid={`name-noloc-${id}`} onClick={() => props.handleLoNameClick(props.training)} />
        <button data-testid={`action-${id}`} onClick={() => props.handleActionClick(props.training)} />
        <button
          data-testid={`add-${id}`}
          onClick={async () => {
            mockCardResults[`add-${id}`] = await props.handleAddBookmark(id);
          }}
        />
        <button
          data-testid={`remove-${id}`}
          onClick={async () => {
            mockCardResults[`remove-${id}`] = await props.handleRemoveBookmark(id);
          }}
        />
        <button
          data-testid={`enroll-${id}`}
          onClick={async () => {
            mockCardResults[`enroll-${id}`] = await props.handleLoEnrollment(id, 'inst-9');
          }}
        />
      </div>
    );
  },
}));

jest.mock('@components/ALMFeedback', () => ({
  PrimeFeedbackWrapper: () => <div />,
}));
jest.mock('@components/CustomPages/ALMStripWidgetHeader/ALMStripWidgetHeader', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@components/CustomPages/ALMNoAccessContainer/ALMNoAccessContainer', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@components/CustomPages/ALMWidgetInspectMode/ALMWidgetInspectMode', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@components/CustomPages/ALMWidgetLoader', () => ({
  ALMWidgetLoader: () => <div />,
}));
jest.mock('@components/CustomPages/ALMWidgetEmptyState', () => ({
  ALMWidgetEmptyState: () => <div />,
}));
jest.mock('@utils/global', () => ({
  ...jest.requireActual('@utils/global'),
  getALMObject: jest.fn(() => ({})),
}));

import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ALMCoursePathWidget from '@components/CustomPages/ALMCoursePathWidget/ALMCoursePathWidget';
import { useCoursePathWidget } from '@hooks/customPages/useALMCoursePathWidget';
import { useFeedback } from '@hooks/feedback';
import { useStripScroll } from '@hooks/customPages/useStripScroll';
import { useWidgetInspectMode } from '@hooks/customPages/useALMInspectMode';
import { useUserContext } from '@contextProviders/userContextProvider';
import { GetTranslation } from '@utils/translationService';
import { handleLinkCLick, openJobAid } from '@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper';

const mockUseCoursePathWidget = useCoursePathWidget as jest.Mock;
const mockUseFeedback = useFeedback as jest.Mock;
const mockUseStripScroll = useStripScroll as jest.Mock;
const mockUseWidgetInspectMode = useWidgetInspectMode as jest.Mock;
const mockUseUserContext = useUserContext as jest.Mock;
const mockGetTranslation = GetTranslation as jest.Mock;
const mockHandleLinkClick = handleLinkCLick as jest.Mock;
const mockOpenJobAid = openJobAid as jest.Mock;

const widget: any = { id: 'w1', widgetRef: 'cp-widget', attributes: {} };
const course = { id: 'c1', loType: 'course', name: 'Course 1' };
const jobAid = { id: 'j1', loType: 'jobAid', name: 'Job aid 1' };

const addBookmarkHandler = jest.fn();
const removeBookmarkHandler = jest.fn();
const enrollmentHandler = jest.fn();

const setHook = (overrides: Record<string, unknown> = {}) =>
  mockUseCoursePathWidget.mockReturnValue({
    fetchingData: false,
    items: [course, jobAid],
    fetchMore: jest.fn(),
    searchString: '',
    addBookmarkHandler,
    removeBookmarkHandler,
    enrollmentHandler,
    updateLearningObject: jest.fn(),
    firstFetchDone: true,
    fetchedAll: true,
    ...overrides,
  });

const renderWidget = (props: any = {}) =>
  render(<ALMCoursePathWidget widget={widget} {...props} />);

describe('ALMCoursePathWidget card interaction callbacks and wrapper props', () => {
  beforeEach(() => {
    Object.keys(mockCardResults).forEach(k => delete mockCardResults[k]);
    mockUseFeedback.mockReturnValue({ shouldLaunchFeedback: false });
    mockUseStripScroll.mockReturnValue({
      rollContainer: { current: null },
      onScroll: jest.fn(),
      rollAPage: jest.fn(),
      isLeftNavIconDisabled: () => false,
      isRightNavIconDisabled: () => false,
      updateItemsPerPage: jest.fn(),
      itemsPerPage: 4,
    });
    mockUseWidgetInspectMode.mockReturnValue({
      isHovered: false,
      widgetContainerWidth: 0,
      widgetContainerHeight: 0,
      changeHoverState: jest.fn(),
    });
    mockUseUserContext.mockReturnValue({ user: { id: 'u1', account: { id: 'acc-1' } } });
    mockGetTranslation.mockReturnValue('');
    addBookmarkHandler.mockReset();
    removeBookmarkHandler.mockReset();
    enrollmentHandler.mockReset();
    mockHandleLinkClick.mockReset();
    mockOpenJobAid.mockReset();
    setHook();
  });

  describe('name / action clicks', () => {
    it('nameClick_nonJobAidTraining_navigatesViaLinkClickWithWidget', () => {
      renderWidget();
      fireEvent.click(screen.getByTestId('name-c1'));

      expect(mockHandleLinkClick).toHaveBeenCalledTimes(1);
      expect(mockHandleLinkClick).toHaveBeenCalledWith(course, widget);
      expect(mockOpenJobAid).not.toHaveBeenCalled();
    });

    it('nameClick_jobAidTraining_opensJobAidWithResourceLocationAndDoesNotNavigate', () => {
      renderWidget();
      fireEvent.click(screen.getByTestId('name-j1'));

      expect(mockOpenJobAid).toHaveBeenCalledTimes(1);
      expect(mockOpenJobAid).toHaveBeenCalledWith(jobAid, 'https://res.example/loc');
      expect(mockHandleLinkClick).not.toHaveBeenCalled();
    });

    it('nameClick_jobAidWithoutResourceLocation_opensJobAidWithUndefinedLocation', () => {
      renderWidget();
      fireEvent.click(screen.getByTestId('name-noloc-j1'));

      expect(mockOpenJobAid).toHaveBeenCalledWith(jobAid, undefined);
    });

    it('actionClick_anyTraining_navigatesViaLinkClickEvenForJobAid', () => {
      renderWidget();
      fireEvent.click(screen.getByTestId('action-j1'));

      expect(mockHandleLinkClick).toHaveBeenCalledTimes(1);
      expect(mockHandleLinkClick).toHaveBeenCalledWith(jobAid, widget);
      expect(mockOpenJobAid).not.toHaveBeenCalled();
    });
  });

  describe('bookmark / enroll handlers', () => {
    it('addBookmark_handlerProvided_calledWithLoIdAndResultReturned', async () => {
      addBookmarkHandler.mockResolvedValue('added');
      renderWidget();
      await act(async () => {
        fireEvent.click(screen.getByTestId('add-c1'));
      });

      expect(addBookmarkHandler).toHaveBeenCalledTimes(1);
      expect(addBookmarkHandler).toHaveBeenCalledWith('c1');
      expect(mockCardResults['add-c1']).toBe('added');
    });

    it('removeBookmark_handlerProvided_calledWithLoIdAndResultReturned', async () => {
      removeBookmarkHandler.mockResolvedValue('removed');
      renderWidget();
      await act(async () => {
        fireEvent.click(screen.getByTestId('remove-c1'));
      });

      expect(removeBookmarkHandler).toHaveBeenCalledTimes(1);
      expect(removeBookmarkHandler).toHaveBeenCalledWith('c1');
      expect(addBookmarkHandler).not.toHaveBeenCalled();
      expect(mockCardResults['remove-c1']).toBe('removed');
    });

    it('enroll_handlerProvided_calledWithLoIdAndInstanceIdAndResultReturned', async () => {
      enrollmentHandler.mockResolvedValue('enrolled');
      renderWidget();
      await act(async () => {
        fireEvent.click(screen.getByTestId('enroll-c1'));
      });

      expect(enrollmentHandler).toHaveBeenCalledTimes(1);
      expect(enrollmentHandler).toHaveBeenCalledWith('c1', 'inst-9');
      expect(mockCardResults['enroll-c1']).toBe('enrolled');
    });

    it('bookmarkAndEnroll_handlersAbsent_resolveToUndefinedWithoutThrowing', async () => {
      setHook({
        addBookmarkHandler: undefined,
        removeBookmarkHandler: undefined,
        enrollmentHandler: undefined,
      });
      renderWidget();
      await act(async () => {
        fireEvent.click(screen.getByTestId('add-c1'));
        fireEvent.click(screen.getByTestId('remove-c1'));
        fireEvent.click(screen.getByTestId('enroll-c1'));
      });

      expect(Object.keys(mockCardResults).sort()).toEqual(['add-c1', 'enroll-c1', 'remove-c1']);
      expect(Object.values(mockCardResults)).toEqual([undefined, undefined, undefined]);
    });
  });

  describe('recommendation-wrapped items', () => {
    it('render_itemWithLearningObject_cardGetsInnerLoAndReasonFromWrapper', () => {
      setHook({
        items: [
          {
            id: 'rec-1',
            learningObject: { id: 'lo-inner', loType: 'course' },
            reason: 'Because you like X',
            reasonModel: 'model-7',
          },
        ],
      });
      renderWidget();

      const card = screen.getByTestId('card-lo-inner');
      expect(card).toHaveAttribute('data-reason', 'Because you like X');
      expect(card).toHaveAttribute('data-reason-model', 'model-7');
      expect(screen.queryByTestId('card-rec-1')).toBeNull();
    });

    it('render_plainItem_cardGetsItemItselfWithItsOwnReasonFields', () => {
      setHook({ items: [{ id: 'plain-1', loType: 'course', reason: 'r1', reasonModel: 'm1' }] });
      renderWidget();

      const card = screen.getByTestId('card-plain-1');
      expect(card).toHaveAttribute('data-reason', 'r1');
      expect(card).toHaveAttribute('data-reason-model', 'm1');
    });

    it('render_itemWithLearningObjectLackingId_cardGetsWrapperItem', () => {
      setHook({ items: [{ id: 'rec-2', learningObject: { loType: 'course' } }] });
      renderWidget();

      expect(screen.getByTestId('card-rec-2')).toBeInTheDocument();
    });
  });

  describe('onMetaReceived and hideList', () => {
    it('meta_presentWithCallback_callbackReceivesMetaOnce', () => {
      const onMetaReceived = jest.fn();
      const meta = { stripCount: 3 };
      setHook({ meta });
      renderWidget({ onMetaReceived });

      expect(onMetaReceived).toHaveBeenCalledTimes(1);
      expect(onMetaReceived).toHaveBeenCalledWith(meta);
    });

    it('meta_absent_callbackNotCalled', () => {
      const onMetaReceived = jest.fn();
      setHook({ meta: undefined });
      renderWidget({ onMetaReceived });

      expect(onMetaReceived).not.toHaveBeenCalled();
    });

    it('meta_presentWithoutCallback_rendersWithoutThrowing', () => {
      setHook({ meta: { stripCount: 1 } });
      renderWidget();

      expect(screen.getByTestId('card-c1')).toBeInTheDocument();
    });

    it('hideList_true_sectionIsDisplayNone', () => {
      setHook({ hideList: true });
      renderWidget();

      expect((document.getElementById('w1') as HTMLElement).style.display).toBe('none');
    });

    it('hideList_false_sectionDisplayIsNotOverridden', () => {
      setHook({ hideList: false });
      renderWidget();

      expect((document.getElementById('w1') as HTMLElement).style.display).toBe('');
    });
  });
});
