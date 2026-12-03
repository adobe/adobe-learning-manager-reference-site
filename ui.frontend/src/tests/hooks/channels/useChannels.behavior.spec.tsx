/**
Copyright 2026 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import React from 'react';
import { render, act } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { createStore, combineReducers } from 'redux';
import { Provider } from 'react-redux';
import channelsReducer from '@almStore/reducers/channels';
import { useChannels } from '@hooks/channels/useChannels';

const mockFetchChannels = jest.fn();
const mockToggleSubscription = jest.fn();
const mockFetchLikedPostIds = jest.fn();
const mockFetchViewedPosts = jest.fn();

jest.mock('@hooks/channels/useChannelsApi', () => ({
  fetchChannels: (...args: any[]) => mockFetchChannels(...args),
  toggleSubscription: (...args: any[]) => mockToggleSubscription(...args),
  fetchLikedPostIds: (...args: any[]) => mockFetchLikedPostIds(...args),
  fetchViewedPosts: (...args: any[]) => mockFetchViewedPosts(...args),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => `T:${key}`,
  GetTranslationsReplaced: (key: string) => key,
}));

jest.mock('@utils/global', () => ({
  getQueryParamsFromUrl: () => ({}),
  getWindowObject: () => globalThis,
}));

let hook: ReturnType<typeof useChannels>;

function TestComponent() {
  hook = useChannels();
  return null;
}

const renderHookWithStore = () =>
  render(
    <Provider store={createStore(combineReducers({ channels: channelsReducer }))}>
      <TestComponent />
    </Provider>
  );

const rec = (id: string, postId: string, publishedDateMs: number | null = null) => ({
  id,
  postId,
  title: id,
  publishedDateMs,
  createdDateMs: null,
});

const channel = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  name: `Channel ${id}`,
  description: '',
  boardId: null,
  isSubscribed: false,
  enabled: true,
  state: 'ACTIVE',
  recordingCount: 0,
  paletteIndex: 0,
  colorBase: '',
  newCount: 0,
  deletedCount: 0,
  recordings: [],
  newRecordings: [],
  deletedRecordings: [],
  ...over,
});

const mountWith = async (channels: any[], liked: string[] = [], viewed: Record<string, number> = {}) => {
  mockFetchChannels.mockResolvedValue({ channels });
  mockFetchLikedPostIds.mockResolvedValue(new Set(liked));
  mockFetchViewedPosts.mockResolvedValue(viewed);
  const utils = renderHookWithStore();
  await waitFor(() => expect(hook.channels).toHaveLength(channels.length));
  await waitFor(() => expect(hook.isLoading).toBe(false));
  return utils;
};

const ids = (list: any[]) => list.map(c => c.id);

beforeEach(() => {
  mockFetchChannels.mockResolvedValue({ channels: [] });
  mockToggleSubscription.mockResolvedValue(undefined);
  mockFetchLikedPostIds.mockResolvedValue(new Set());
  mockFetchViewedPosts.mockResolvedValue({});
});

// 'sub-empty' is subscribed but has no recordings; 'plain' is unsubscribed with a recording.
const catalog = () => [
  channel('sub-rec', { name: 'Alpha Talks', isSubscribed: true, recordings: [rec('r1', 'p1', 100)] }),
  channel('sub-empty', { name: 'Beta Empty', isSubscribed: true }),
  channel('plain', { name: 'Gamma Plain', recordings: [rec('r2', 'p2', 200)] }),
  channel('sub-new', {
    name: 'Delta New',
    isSubscribed: true,
    newRecordings: [rec('r3', 'p3', 300)],
  }),
  channel('sub-deleted', {
    name: 'Epsilon Gone',
    isSubscribed: true,
    deletedRecordings: [rec('r4', 'p4', 400)],
  }),
  channel('unsub-new', {
    name: 'Zeta Unsub',
    newRecordings: [rec('r5', 'p5', 500)],
    recordings: [rec('r6', 'p6', 600)],
  }),
];

describe('useChannels displayChannels', () => {
  it('displayChannels_allTab_onlyChannelsWithRecordings', async () => {
    await mountWith(catalog());
    act(() => hook.setTab('all'));
    expect(ids(hook.displayChannels)).toEqual(['sub-rec', 'plain', 'unsub-new']);
  });

  it('displayChannels_subscribedTab_onlySubscribedEvenWithoutRecordings', async () => {
    await mountWith(catalog());
    act(() => hook.setTab('subscribed'));
    expect(ids(hook.displayChannels)).toEqual(['sub-rec', 'sub-empty', 'sub-new', 'sub-deleted']);
  });

  it('displayChannels_newTab_subscribedWithNewOrDeletedRecordings', async () => {
    await mountWith(catalog());
    act(() => hook.setTab('new'));
    expect(ids(hook.displayChannels)).toEqual(['sub-new', 'sub-deleted']);
  });

  it('displayChannels_likedTab_isEmptyBecauseLikedStripRendersSeparately', async () => {
    await mountWith(catalog());
    act(() => hook.setTab('liked'));
    expect(hook.displayChannels).toEqual([]);
  });

  it('displayChannels_searchQuery_filtersByNameOnTopOfTab', async () => {
    await mountWith(catalog());
    act(() => hook.setTab('all'));
    act(() => hook.setSearch('gamma'));
    expect(ids(hook.displayChannels)).toEqual(['plain']);
    act(() => hook.setTab('subscribed'));
    expect(hook.displayChannels).toEqual([]);
    act(() => hook.setSearch('beta'));
    expect(ids(hook.displayChannels)).toEqual(['sub-empty']);
  });

  it('displayChannels_searchQuery_usesFuzzySubsequenceMatch', async () => {
    await mountWith(catalog());
    act(() => hook.setTab('all'));
    act(() => hook.setSearch('hlk')); // h..l..k in order within "alpha talks"
    expect(ids(hook.displayChannels)).toEqual(['sub-rec']);
  });

  it('displayChannels_searchQuery_appliesToNewTab', async () => {
    await mountWith(catalog());
    act(() => hook.setTab('new'));
    act(() => hook.setSearch('epsilon'));
    expect(ids(hook.displayChannels)).toEqual(['sub-deleted']);
  });

  it('displayChannels_searchWithNoMatch_isEmpty', async () => {
    await mountWith(catalog());
    act(() => hook.setTab('all'));
    act(() => hook.setSearch('qqq'));
    expect(hook.displayChannels).toEqual([]);
  });

  it('setSearch_updatesSearchQuery_andClearingRestoresAll', async () => {
    await mountWith(catalog());
    act(() => hook.setTab('all'));
    act(() => hook.setSearch('gamma'));
    expect(hook.searchQuery).toBe('gamma');
    act(() => hook.setSearch(''));
    expect(hook.searchQuery).toBe('');
    expect(ids(hook.displayChannels)).toEqual(['sub-rec', 'plain', 'unsub-new']);
  });

  it('counts_subscribedAndNew_reflectChannels', async () => {
    await mountWith(catalog());
    expect(hook.subscribedCount).toBe(4);
    expect(hook.newCount).toBe(2);
  });
});

describe('useChannels liked pseudo-channel (buildLikedChannel)', () => {
  it('refresh_withLikedIds_buildsPseudoChannelDedupedAndSortedNewestFirst', async () => {
    await mountWith(
      [
        channel('a', {
          recordings: [rec('old', 'p-old', 100), rec('dup', 'p-dup', 300), rec('skip', 'p-no', 900)],
        }),
        channel('b', {
          recordings: [rec('dup-again', 'p-dup', 300), rec('new', 'p-new', 500)],
        }),
      ],
      ['p-old', 'p-dup', 'p-new']
    );
    await waitFor(() => expect(hook.likedChannel).not.toBeNull());
    expect(ids(hook.likedChannel!.recordings)).toEqual(['new', 'dup', 'old']);
    expect(hook.likedChannel).toMatchObject({
      id: 'liked',
      name: 'T:evc.learner.liked.channel.name',
      description: 'T:evc.learner.strip.liked',
      boardId: null,
      isSubscribed: false,
      enabled: true,
      state: 'PSEUDO',
      recordingCount: 3,
      paletteIndex: 0,
      colorBase: 'var(--prime-channels-liked-color)',
      newCount: 0,
      deletedCount: 0,
      newRecordings: [],
      deletedRecordings: [],
      isPseudo: true,
    });
  });

  it('refresh_likedIdsMatchNoRecording_likedChannelNull', async () => {
    await mountWith([channel('a', { recordings: [rec('r', 'p1', 1)] })], ['other']);
    await act(async () => {});
    expect(hook.likedChannel).toBeNull();
  });

  it('refresh_recordingWithoutPostId_neverCountsAsLiked', async () => {
    await mountWith([channel('a', { recordings: [rec('r', '', 1)] })], ['']);
    await act(async () => {});
    expect(hook.likedChannel).toBeNull();
  });

  it('refresh_channelWithoutRecordingsArray_isSkippedWithoutThrowing', async () => {
    await mountWith(
      [channel('a', { recordings: undefined }), channel('b', { recordings: [rec('r', 'p1', 1)] })],
      ['p1']
    );
    await waitFor(() => expect(hook.likedChannel).not.toBeNull());
    expect(ids(hook.likedChannel!.recordings)).toEqual(['r']);
  });

  it('refreshLiked_afterUnlike_rebuildsFromNewIdsAndClearsWhenEmpty', async () => {
    await mountWith(
      [channel('a', { recordings: [rec('r1', 'p1', 1), rec('r2', 'p2', 2)] })],
      ['p1', 'p2']
    );
    await waitFor(() => expect(hook.likedChannel?.recordingCount).toBe(2));
    mockFetchLikedPostIds.mockResolvedValue(new Set(['p2']));
    await act(async () => {
      await hook.refreshLiked();
    });
    expect(ids(hook.likedChannel!.recordings)).toEqual(['r2']);
    mockFetchLikedPostIds.mockResolvedValue(new Set());
    await act(async () => {
      await hook.refreshLiked();
    });
    expect(hook.likedChannel).toBeNull();
  });

  it('refreshLiked_fetchFails_keepsExistingLikedChannel', async () => {
    await mountWith([channel('a', { recordings: [rec('r1', 'p1', 1)] })], ['p1']);
    await waitFor(() => expect(hook.likedChannel).not.toBeNull());
    mockFetchLikedPostIds.mockRejectedValue(new Error('x'));
    await act(async () => {
      await hook.refreshLiked();
    });
    expect(ids(hook.likedChannel!.recordings)).toEqual(['r1']);
  });
});

describe('useChannels actions and refresh', () => {
  it('toggleSubscription_success_callsApiAndFlipsChannelSubscription', async () => {
    await mountWith(catalog());
    await act(async () => {
      await hook.toggleSubscription('plain', true);
    });
    expect(mockToggleSubscription).toHaveBeenCalledTimes(1);
    expect(mockToggleSubscription).toHaveBeenCalledWith('plain', true);
    expect(hook.channels.find(c => c.id === 'plain')!.isSubscribed).toBe(true);
    expect(hook.subscribedCount).toBe(5);
    await act(async () => {
      await hook.toggleSubscription('plain', false);
    });
    expect(mockToggleSubscription).toHaveBeenLastCalledWith('plain', false);
    expect(hook.channels.find(c => c.id === 'plain')!.isSubscribed).toBe(false);
  });

  it('toggleSubscription_apiFails_rethrowsAndLeavesStateUntouched', async () => {
    await mountWith(catalog());
    mockToggleSubscription.mockRejectedValue(new Error('denied'));
    let caught: any;
    await act(async () => {
      try {
        await hook.toggleSubscription('plain', true);
      } catch (e) {
        caught = e;
      }
    });
    expect(caught.message).toBe('denied');
    expect(hook.channels.find(c => c.id === 'plain')!.isSubscribed).toBe(false);
  });

  it('refreshChannels_inFlight_isLoadingTrue', async () => {
    let release!: (v: any) => void;
    mockFetchChannels.mockReturnValue(new Promise(res => (release = res)));
    renderHookWithStore();
    await waitFor(() => expect(hook.isLoading).toBe(true));
    await act(async () => {
      release({ channels: [] });
    });
    await waitFor(() => expect(hook.isLoading).toBe(false));
  });

  it('refreshChannels_fetchFailsWithMessage_setsErrorAndStopsLoading', async () => {
    mockFetchChannels.mockRejectedValue(new Error('network down'));
    renderHookWithStore();
    await waitFor(() => expect(hook.error).toBe('network down'));
    expect(hook.isLoading).toBe(false);
  });

  it('refreshChannels_fetchFailsWithoutMessage_usesDefaultError', async () => {
    mockFetchChannels.mockRejectedValue({});
    renderHookWithStore();
    await waitFor(() => expect(hook.error).toBe('Failed to load channels'));
  });

  it('refreshChannels_success_storesViewedPostsAndReshapedChannels', async () => {
    await mountWith(
      [channel('a', { recordings: [rec('old', 'p1', 100), rec('new', 'p2', 200)] })],
      [],
      { p1: 12345 }
    );
    await waitFor(() => expect(hook.viewedByPostId).toEqual({ p1: 12345 }));
    expect(ids(hook.channels[0].recordings)).toEqual(['new', 'old']);
  });

  it('refreshChannels_secondRefresh_preservesUserSelectedTab', async () => {
    await mountWith(catalog());
    act(() => hook.setTab('new'));
    await act(async () => {
      await hook.refreshChannels();
    });
    expect(hook.selectedTab).toBe('new');
    expect(mockFetchChannels).toHaveBeenCalledTimes(2);
  });

  it('refreshViewed_success_updatesViewedMap', async () => {
    await mountWith(catalog());
    mockFetchViewedPosts.mockResolvedValue({ p9: 999 });
    await act(async () => {
      await hook.refreshViewed();
    });
    expect(hook.viewedByPostId).toEqual({ p9: 999 });
  });

  it('refreshViewed_fetchFails_keepsPreviousViewedMap', async () => {
    await mountWith(catalog(), [], { p1: 5 });
    await waitFor(() => expect(hook.viewedByPostId).toEqual({ p1: 5 }));
    mockFetchViewedPosts.mockRejectedValue(new Error('x'));
    await act(async () => {
      await hook.refreshViewed();
    });
    expect(hook.viewedByPostId).toEqual({ p1: 5 });
  });
});
