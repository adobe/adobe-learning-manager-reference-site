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
import '@testing-library/jest-dom/extend-expect';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('@hooks/author', () => ({ useAuthor: jest.fn() }));
jest.mock('@hooks/feedback', () => ({ useFeedback: jest.fn() }));
jest.mock('@hooks', () => ({ useLoadMore: jest.fn() }));
jest.mock('@contextProviders/userContextProvider', () => ({ useUserContext: jest.fn() }));
jest.mock('@contextProviders/DeviceContextProvider', () => ({ useDeviceTypeContext: jest.fn() }));
jest.mock('@contextProviders/ALMDialogContextProvider', () => ({ useDialog: jest.fn() }));

jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getPathParams: jest.fn(),
  getQueryParamsFromUrl: jest.fn(),
  containsSubstr: jest.fn(),
  setTrainingsLayout: jest.fn(),
  navigateToLo: jest.fn(),
  customEncode: jest.fn(),
  getALMObject: jest.fn(),
}));
jest.mock('@utils/translationService', () => ({ GetTranslation: jest.fn() }));
jest.mock('@utils/catalog', () => ({ getInitialView: jest.fn() }));

jest.mock('../../../almLib/utils/icons/DefaultUserSvg', () => ({ DEFAULT_USER_SVG: () => null }));
jest.mock('../../../almLib/utils/icons/BackButtonIcon', () => ({ BACK_BUTTON_ICON: () => null }));

jest.mock('@components/Catalog/PrimeTrainingList', () => ({
  PrimeTrainingList: ({ training }: any) => <div data-testid={`training-list-${training.id}`} />,
}));

const mockCardProps: Record<string, any> = {};
const mockEnroll: { result: any } = { result: undefined };
jest.mock('@components/Catalog/PrimeTrainingCardV2', () => ({
  PrimeTrainingCardV2: (props: any) => {
    mockCardProps[props.training.id] = props;
    return (
      <div data-testid={`card-${props.training.id}`}>
        <button data-testid={`name-${props.training.id}`} onClick={props.handleLoNameClick} />
        <button
          data-testid={`enroll-${props.training.id}`}
          onClick={async () => {
            mockEnroll.result = await props.handleLoEnrollment('lo-9', 'inst-9');
          }}
        />
      </div>
    );
  },
}));

jest.mock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper', () => ({
  canShowPrice: jest.fn(),
  launchPlayerHandler: jest.fn(),
}));
jest.mock('@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper', () => ({
  showEffectivenessIndex: jest.fn(),
  showRating: jest.fn(),
}));
jest.mock('@components/Common/ALMCustomPicker', () => ({ ALMCustomPicker: () => <div /> }));
jest.mock('@components/Common/ALMLoader', () => ({ ALMLoader: () => <div /> }));
jest.mock('@components/ALMFeedback', () => ({ PrimeFeedbackWrapper: () => <div /> }));
jest.mock('@components/ALMGoToTop', () => ({ ALMGoToTop: () => <div /> }));

jest.mock('@components/ALMDialog', () => ({
  ALMDialog: ({ children, ...rest }: any) => (
    <div
      data-testid="alm-dialog"
      data-id={rest.id}
      data-height={String(rest.height)}
      data-sticky={String(rest.stickyPosition)}
      data-overlay-close={String(rest.overlayClose)}
      data-border-radius={rest.borderRadius}
    >
      {children}
    </div>
  ),
  ALMDialogHeader: ({ children }: any) => <div data-testid="dialog-header">{children}</div>,
}));

jest.mock('@react-spectrum/listbox', () => ({
  ListBox: ({ items, selectedKeys, selectionMode, onSelectionChange, children }: any) => (
    <div
      data-testid="listbox"
      data-selection-mode={selectionMode}
      data-selected={Array.from(selectedKeys).join(',')}
    >
      {items.map((item: any) => (
        <button
          key={item.id}
          data-testid={`option-${item.id}`}
          onClick={() => onSelectionChange(new Set([item.id]))}
        >
          {children(item)}
        </button>
      ))}
      <button data-testid="clear-selection" onClick={() => onSelectionChange(new Set())} />
    </div>
  ),
}));
jest.mock('@react-stately/collections', () => ({
  Item: ({ children }: any) => <span>{children}</span>,
}));

jest.mock('@spectrum-icons/workflow/ViewList', () => ({ __esModule: true, default: () => <svg /> }));
jest.mock('@spectrum-icons/workflow/ClassicGridView', () => ({ __esModule: true, default: () => <svg /> }));
jest.mock('@spectrum-icons/workflow/SortOrderDown', () => ({ __esModule: true, default: () => <svg /> }));
jest.mock('react-intl', () => ({ useIntl: jest.fn() }));

import PrimeAuthorPage from '@components/Author/PrimeAuthorPage';
import { useAuthor } from '@hooks/author';
import { useFeedback } from '@hooks/feedback';
import { useUserContext } from '@contextProviders/userContextProvider';
import { useDeviceTypeContext } from '@contextProviders/DeviceContextProvider';
import { useDialog } from '@contextProviders/ALMDialogContextProvider';
import { useIntl } from 'react-intl';
import { getALMConfig, getPathParams, getQueryParamsFromUrl, containsSubstr, navigateToLo } from '@utils/global';
import { GetTranslation } from '@utils/translationService';
import { getInitialView } from '@utils/catalog';
import { canShowPrice } from '@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper';
import { showRating, showEffectivenessIndex } from '@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper';

const TRAININGS = [
  { id: 't1', name: 'T1', enrollment: null },
  { id: 't2', name: 'T2', enrollment: { id: 'e2' } },
];
const AUTHOR_DETAILS = { name: 'John Doe', avatarUrl: 'a.jpg', bio: 'bio' };

describe('PrimeAuthorPage — mobile sort dialog, URL-param fallbacks and card callbacks', () => {
  let fetchTrainings: jest.Mock;
  let enrollmentHandler: jest.Mock | undefined;
  let openDialog: jest.Mock;
  let closeDialog: jest.Mock;
  let isOpen: jest.Mock;
  let authorHook: Record<string, any>;

  beforeEach(() => {
    mockEnroll.result = undefined;
    Object.keys(mockCardProps).forEach(k => delete mockCardProps[k]);
    fetchTrainings = jest.fn();
    enrollmentHandler = jest.fn().mockResolvedValue('enrolled-ok');
    openDialog = jest.fn();
    closeDialog = jest.fn();
    isOpen = jest.fn(() => false);

    (getALMConfig as jest.Mock).mockReturnValue({ authorPath: '/author/:author' });
    (getPathParams as jest.Mock).mockReturnValue({ author: 'url-author' });
    (getQueryParamsFromUrl as jest.Mock).mockReturnValue({ authorName: 'Query Name', isLegacyAuthor: false });
    (containsSubstr as jest.Mock).mockReturnValue(false);
    (getInitialView as jest.Mock).mockReturnValue('TILE_VIEW');
    (GetTranslation as jest.Mock).mockImplementation((key: string) => key);
    (canShowPrice as jest.Mock).mockReturnValue(true);
    (showRating as jest.Mock).mockReturnValue(true);
    (showEffectivenessIndex as jest.Mock).mockReturnValue(true);

    authorHook = {
      trainings: TRAININGS,
      totalTrainings: 2,
      hasMoreItems: false,
      loadMoreTraining: jest.fn(),
      enrollmentHandler,
      updateLearningObject: jest.fn(),
      fetchTrainings,
      authorDetails: AUTHOR_DETAILS,
      isLoading: false,
      addBookmarkHandler: jest.fn(),
      removeBookmarkHandler: jest.fn(),
    };
    (useAuthor as jest.Mock).mockImplementation(() => authorHook);
    (useFeedback as jest.Mock).mockReturnValue({
      shouldLaunchFeedback: false,
      handleL1FeedbackLaunch: jest.fn(),
    });
    (useUserContext as jest.Mock).mockReturnValue({ user: { account: { viewType: 'GRID' } } });
    (useIntl as jest.Mock).mockReturnValue({
      formatMessage: ({ id, defaultMessage }: any) => defaultMessage || id,
    });
    (useDeviceTypeContext as jest.Mock).mockReturnValue({ isDesktop: false, isMobile: true, isTablet: false });
    (useDialog as jest.Mock).mockReturnValue({ isOpen, openDialog, closeDialog });
  });

  describe('mobile sort dialog', () => {
    const sortButton = () => screen.getByLabelText('alm.picker.sortBy');

    it('opens the sort dialog by id when the sort icon button is clicked', () => {
      render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
      userEvent.click(sortButton());
      expect(openDialog).toHaveBeenCalledTimes(1);
      expect(openDialog).toHaveBeenCalledWith('alm-sort-dialog');
    });

    it('wires aria-controls and reflects dialog state in aria-expanded', () => {
      isOpen.mockImplementation((id: string) => id === 'alm-sort-dialog');
      render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
      expect(sortButton()).toHaveAttribute('aria-controls', 'alm-sort-dialog');
      expect(sortButton()).toHaveAttribute('aria-expanded', 'true');
    });

    it('reports aria-expanded=false and renders no dialog while the dialog is closed', () => {
      render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
      expect(sortButton()).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByTestId('alm-dialog')).toBeNull();
    });

    describe('when open', () => {
      beforeEach(() => {
        isOpen.mockImplementation((id: string) => id === 'alm-sort-dialog');
      });

      it('renders the dialog with its sticky/overlay/height configuration and a top-rounded mobile border', () => {
        render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
        const dialog = screen.getByTestId('alm-dialog');
        expect(dialog).toHaveAttribute('data-id', 'alm-sort-dialog');
        expect(dialog).toHaveAttribute('data-height', '30');
        expect(dialog).toHaveAttribute('data-sticky', 'true');
        expect(dialog).toHaveAttribute('data-overlay-close', 'true');
        expect(dialog).toHaveAttribute('data-border-radius', 'top');
        expect(screen.getByTestId('dialog-header')).toHaveTextContent('alm.community.board.sortBy');
      });

      it('uses fully rounded borders on tablet', () => {
        (useDeviceTypeContext as jest.Mock).mockReturnValue({ isDesktop: false, isMobile: false, isTablet: true });
        render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
        expect(screen.getByTestId('alm-dialog')).toHaveAttribute('data-border-radius', 'all');
      });

      it('lists the three sort options as a single-select ListBox with the first option selected', () => {
        render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
        const listbox = screen.getByTestId('listbox');
        expect(listbox).toHaveAttribute('data-selection-mode', 'single');
        expect(listbox).toHaveAttribute('data-selected', '-date');
        expect(screen.getByTestId('option-name')).toHaveTextContent('alm.picker.sort.nameAZ');
        expect(screen.getByTestId('option-%2Dname'.replace('%2D', '-'))).toHaveTextContent('alm.picker.sort.nameZA');
        expect(screen.getByTestId('option--date')).toHaveTextContent('alm.picker.sort.recentlyPublished');
      });

      it('fetches with the chosen sort, closes the dialog and updates the selected key on a real selection', () => {
        render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
        userEvent.click(screen.getByTestId('option-name'));
        expect(fetchTrainings).toHaveBeenCalledTimes(1);
        expect(fetchTrainings).toHaveBeenCalledWith('name');
        expect(closeDialog).toHaveBeenCalledTimes(1);
        expect(closeDialog).toHaveBeenCalledWith('alm-sort-dialog');
        expect(screen.getByTestId('listbox')).toHaveAttribute('data-selected', 'name');
      });

      it('only closes the dialog (no fetch, selection unchanged) when the selection is empty', () => {
        render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
        userEvent.click(screen.getByTestId('clear-selection'));
        expect(fetchTrainings).not.toHaveBeenCalled();
        expect(closeDialog).toHaveBeenCalledTimes(1);
        expect(closeDialog).toHaveBeenCalledWith('alm-sort-dialog');
        expect(screen.getByTestId('listbox')).toHaveAttribute('data-selected', '-date');
      });
    });
  });

  describe('authorId / name / legacy resolution', () => {
    it('strips the query string from the URL author id when it contains "?"', () => {
      (getPathParams as jest.Mock).mockReturnValue({ author: 'abc123?authorName=Zed' });
      (containsSubstr as jest.Mock).mockReturnValue(true);
      render(<PrimeAuthorPage />);
      expect(containsSubstr).toHaveBeenCalledWith('abc123?authorName=Zed', '?');
      expect(useAuthor).toHaveBeenCalledWith('abc123', 'Internal');
    });

    it('keeps the URL author id intact when it has no "?"', () => {
      (getPathParams as jest.Mock).mockReturnValue({ author: 'abc123' });
      render(<PrimeAuthorPage />);
      expect(useAuthor).toHaveBeenCalledWith('abc123', 'Internal');
    });

    it('does not read path params at all when all three props are supplied', () => {
      render(<PrimeAuthorPage authorId="p1" authorName="Prop" isLegacyAuthor={true} />);
      expect(getPathParams).not.toHaveBeenCalled();
      expect(getQueryParamsFromUrl).not.toHaveBeenCalled();
    });

    it('takes authorName and legacy flag from the query when only authorId is a prop', () => {
      (getQueryParamsFromUrl as jest.Mock).mockReturnValue({ authorName: 'Query Ext', isLegacyAuthor: true });
      render(<PrimeAuthorPage authorId="p1" />);
      expect(useAuthor).toHaveBeenCalledWith('p1', 'External');
      expect(screen.getByText('Query Ext')).toHaveAttribute('aria-label', 'Author name Query Ext');
    });

    it('takes the author id from the URL when only authorName is a prop', () => {
      render(<PrimeAuthorPage authorName="Prop Name" />);
      expect(useAuthor).toHaveBeenCalledWith('url-author', 'Internal');
    });

    it('keeps an explicit isLegacyAuthor=false prop even when the query says true', () => {
      (getQueryParamsFromUrl as jest.Mock).mockReturnValue({ authorName: 'Q', isLegacyAuthor: true });
      render(<PrimeAuthorPage authorId="p1" isLegacyAuthor={false} />);
      expect(useAuthor).toHaveBeenCalledWith('p1', 'Internal');
    });

    it('prefers authorName from props over the query', () => {
      (getQueryParamsFromUrl as jest.Mock).mockReturnValue({ authorName: 'Query Name', isLegacyAuthor: true });
      render(<PrimeAuthorPage authorId="p1" authorName="Prop Name" />);
      expect(screen.getByText('Prop Name')).toBeInTheDocument();
      expect(screen.queryByText('Query Name')).toBeNull();
    });
  });

  describe('tile-view card callbacks', () => {
    it('navigates to the clicked training via navigateToLo', () => {
      render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
      userEvent.click(screen.getByTestId('name-t2'));
      expect(navigateToLo).toHaveBeenCalledTimes(1);
      expect(navigateToLo).toHaveBeenCalledWith(TRAININGS[1]);
    });

    it('delegates enrollment to the hook handler with the lo/instance ids and returns its result', async () => {
      render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
      await act(async () => {
        userEvent.click(screen.getByTestId('enroll-t1'));
      });
      expect(enrollmentHandler).toHaveBeenCalledTimes(1);
      expect(enrollmentHandler).toHaveBeenCalledWith('lo-9', 'inst-9');
      expect(mockEnroll.result).toBe('enrolled-ok');
    });

    it('resolves to a falsy value without throwing when the hook provides no enrollment handler', async () => {
      authorHook.enrollmentHandler = undefined;
      render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
      await act(async () => {
        userEvent.click(screen.getByTestId('enroll-t1'));
      });
      expect(mockEnroll.result).toBeFalsy();
    });

    it('passes hook callbacks, author details and derived flags through to each card', () => {
      render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
      const noEnroll = mockCardProps['t1'];
      const enrolled = mockCardProps['t2'];
      expect(noEnroll.showProgressBar).toBe(false);
      expect(enrolled.showProgressBar).toBe(true);
      expect(noEnroll.user).toBe(AUTHOR_DETAILS);
      expect(noEnroll.updateLearningObject).toBe(authorHook.updateLearningObject);
      expect(noEnroll.handleAddBookmark).toBe(authorHook.addBookmarkHandler);
      expect(noEnroll.handleRemoveBookmark).toBe(authorHook.removeBookmarkHandler);
      expect(noEnroll.isAuthorPage).toBe(true);
      expect(noEnroll.showPrice).toBe(true);
      expect(noEnroll.showRating).toBe(true);
      expect(noEnroll.showEffectivenessIndex).toBe(true);
      expect(noEnroll.account).toEqual({ viewType: 'GRID' });
    });

    it('renders without throwing when the user context is null and passes an undefined account', () => {
      (useUserContext as jest.Mock).mockReturnValue(null);
      render(<PrimeAuthorPage authorId="a" authorName="n" isLegacyAuthor={false} />);
      expect(mockCardProps['t1'].account).toBeUndefined();
    });
  });
});
