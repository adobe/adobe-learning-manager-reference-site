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
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';

const mockPosts: any[] = [{ id: 'p1' }];
const mockFetchBoardModerators = jest.fn();
const mockGetALMUser = jest.fn();

jest.mock('@hooks/community', () => ({
  usePosts: () => ({
    posts: mockPosts,
    fetchPosts: jest.fn(),
    loadMorePosts: jest.fn(),
    hasMoreItems: false,
    fetchBoardModerators: (...args: any[]) => mockFetchBoardModerators(...args),
  }),
}));
jest.mock('@utils/global', () => ({
  getALMUser: () => mockGetALMUser(),
}));
jest.mock('@components/Community/PrimeCommunityPostsContainer', () => ({
  PrimeCommunityPostsContainer: () => <div data-testid="posts-container" />,
}));
jest.mock('@components/Community/PrimeCommunityPostFilters', () => ({
  PrimeCommunityPostFilters: () => <div />,
}));
jest.mock('@components/Community/PrimeCommunityAddPost', () => ({
  PrimeCommunityAddPost: () => <div />,
}));
jest.mock('@components/Common/ALMLoader', () => ({
  ALMLoader: () => <div data-testid="loader">Loading</div>,
}));
jest.mock('@components/Community/PrimeCommunitySearch', () => ({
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

import PrimeCommunityPosts from '@components/Community/PrimeCommunityPosts/PrimeCommunityPosts';

describe('PrimeCommunityPosts – search status line', () => {
  const board = { id: 'board1', visibility: 'PUBLIC', postingAllowed: false };

  const renderPosts = async (messages: Record<string, string> = {}) => {
    await act(async () => {
      render(
        <IntlProvider locale="en" messages={messages}>
          <PrimeCommunityPosts board={board} />
        </IntlProvider>
      );
    });
  };

  const click = (name: string) => userEvent.click(screen.getByText(name));

  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockGetALMUser.mockResolvedValue({ user: { id: 'u1' } });
    mockFetchBoardModerators.mockResolvedValue({ userList: [] });
  });

  it.each([['results-null'], ['results-undefined']])(
    'searchCount_%s_showsNoLabelWithQuery',
    async trigger => {
      await renderPosts();
      click('enter-search-mode');
      click(trigger);

      expect(screen.getByText("No result(s) found for 'react'")).not.toBeNull();
    }
  );

  it('searchCount_noResults_usesTranslatedNoLabelKey', async () => {
    await renderPosts({ 'alm.community.search.no.label': 'Zero' });
    click('enter-search-mode');
    click('results-null');

    expect(screen.getByText("Zero result(s) found for 'react'")).not.toBeNull();
  });

  it('searchCount_resultsArray_showsCountNotNoLabel', async () => {
    await renderPosts();
    click('enter-search-mode');
    click('results-three');

    expect(screen.getByText("3 result(s) found for 'vue'")).not.toBeNull();
    expect(screen.queryByText(/^No result/)).toBeNull();
  });

  it('searchStatus_translationsProvided_usesResultFoundAndClearMessageIds', async () => {
    await renderPosts({
      'alm.community.search.resultFound': 'translated-found',
      'alm.community.search.clear.label': 'translated-clear',
    });
    click('enter-search-mode');
    click('results-three');

    expect(screen.getByText("3 translated-found 'vue'")).not.toBeNull();
    expect(screen.getByText(/translated-clear/)).not.toBeNull();
  });

  it('searchStatus_loaderStillShowingDuringSearch_hidesStatusLineUntilLoaderOff', async () => {
    await renderPosts();
    click('enter-search-mode');
    click('results-three');
    click('loader-on');

    expect(screen.getByTestId('loader')).not.toBeNull();
    expect(screen.queryByText(/result\(s\) found for/)).toBeNull();

    click('loader-off');

    expect(screen.queryByTestId('loader')).toBeNull();
    expect(screen.getByText("3 result(s) found for 'vue'")).not.toBeNull();
  });

  it('searchStatus_notInSearchMode_hidesStatusLineEvenWithResultsSet', async () => {
    await renderPosts();
    click('results-three');

    expect(screen.queryByText(/result\(s\) found for/)).toBeNull();
    expect(screen.getByTestId('posts-container')).not.toBeNull();
  });
});
