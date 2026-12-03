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
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';

const mockFetchBoards = jest.fn();
const mockUseBoards = jest.fn();
const mockUsePosts = jest.fn();

jest.mock('@almLib/hooks/community', () => ({
  useBoards: (...args: any[]) => mockUseBoards(...args),
  usePosts: (...args: any[]) => mockUsePosts(...args),
}));
jest.mock('@almLib/utils/global', () => ({
  getQueryParamsFromUrl: () => ({ skill: '' }),
}));
jest.mock('@almLib/components/Common/ALMErrorBoundary', () => ({
  ALMErrorBoundary: ({ children }: any) => <div>{children}</div>,
}));
jest.mock('@almLib/components/Common/ALMLoader', () => ({
  ALMLoader: () => <div data-testid="loader">Loading...</div>,
}));
jest.mock('@almLib/components/Community/PrimeCommunityBoardFilters', () => ({
  PrimeCommunityBoardFilters: () => <div />,
}));
jest.mock('@almLib/components/Community/PrimeCommunityBoardsContainer', () => ({
  PrimeCommunityBoardsContainer: () => <div data-testid="boards-container" />,
}));
jest.mock('@almLib/components/Community/PrimeCommunityMobileBackBanner', () => ({
  PrimeCommunityMobileBackBanner: () => <div />,
}));
jest.mock('@almLib/components/Community/PrimeCommunityMobileScrollToTop', () => ({
  PrimeCommunityMobileScrollToTop: () => <div />,
}));
jest.mock('@almLib/components/Community/PrimeCommunityPost', () => ({
  PrimeCommunityPost: ({ post }: any) => <div data-testid={`post-${post.id}`} />,
}));
jest.mock('@almLib/components/Community/PrimeCommunitySearch', () => ({
  PrimeCommunitySearch: ({ searchCountHandler, showLoaderHandler, searchModeHandler }: any) => (
    <div>
      <button onClick={() => searchModeHandler(true)}>enter-search-mode</button>
      <button onClick={() => showLoaderHandler(true)}>loader-on</button>
      <button onClick={() => showLoaderHandler(false)}>loader-off</button>
      <button onClick={() => searchCountHandler(null, 'react')}>results-null</button>
      <button onClick={() => searchCountHandler(undefined, 'react')}>results-undefined</button>
      <button onClick={() => searchCountHandler([{ id: 'a' }, { id: 'b' }, { id: 'c' }], 'vue')}>results-three</button>
    </div>
  ),
}));

import PrimeCommunityBoardList from '@almLib/components/Community/PrimeCommunityBoardList/PrimeCommunityBoardList';

describe('PrimeCommunityBoardList – search status line', () => {
  const renderList = (messages: Record<string, string> = {}) =>
    render(
      <IntlProvider locale="en" messages={messages}>
        <PrimeCommunityBoardList />
      </IntlProvider>
    );

  const click = (name: string) => userEvent.click(screen.getByText(name));

  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockUseBoards.mockReturnValue({
      items: [{ id: 'b1' }],
      fetchBoards: mockFetchBoards,
      loadMoreBoards: jest.fn(),
      hasMoreItems: false,
      skills: [],
      currentSkill: '',
    });
    mockUsePosts.mockReturnValue({ posts: [] });
  });

  it.each([['results-null'], ['results-undefined']])(
    'searchCount_%s_showsNoLabelWithQuery',
    trigger => {
      renderList();
      click('enter-search-mode');
      click(trigger);

      expect(screen.getByText("No result(s) found for 'react'")).not.toBeNull();
    }
  );

  it('searchCount_noResults_usesTranslatedNoLabelKey', () => {
    renderList({ 'alm.community.search.no.label': 'Zero' });
    click('enter-search-mode');
    click('results-null');

    expect(screen.getByText("Zero result(s) found for 'react'")).not.toBeNull();
  });

  it('searchCount_resultsArray_showsCountNotNoLabel', () => {
    renderList();
    click('enter-search-mode');
    click('results-three');

    expect(screen.getByText("3 result(s) found for 'vue'")).not.toBeNull();
    expect(screen.queryByText(/^No result/)).toBeNull();
  });

  it('searchStatus_translationsProvided_usesResultFoundAndClearMessageIds', () => {
    renderList({
      'alm.community.search.resultFound': 'translated-found',
      'alm.community.search.clear.label': 'translated-clear',
    });
    click('enter-search-mode');
    click('results-three');

    expect(screen.getByText("3 translated-found 'vue'")).not.toBeNull();
    expect(screen.getByText(/translated-clear/)).not.toBeNull();
  });

  it('searchStatus_loaderStillShowingDuringSearch_hidesStatusLineUntilLoaderOff', () => {
    renderList();
    click('enter-search-mode');
    click('results-three');
    click('loader-on');

    expect(screen.getByTestId('loader')).not.toBeNull();
    expect(screen.queryByText(/result\(s\) found for/)).toBeNull();

    click('loader-off');

    expect(screen.queryByTestId('loader')).toBeNull();
    expect(screen.getByText("3 result(s) found for 'vue'")).not.toBeNull();
  });

  it('searchStatus_notInSearchMode_hidesStatusLineEvenWithResultsSet', () => {
    renderList();
    click('results-three');

    expect(screen.queryByText(/result\(s\) found for/)).toBeNull();
    expect(screen.getByTestId('boards-container')).not.toBeNull();
  });
});
