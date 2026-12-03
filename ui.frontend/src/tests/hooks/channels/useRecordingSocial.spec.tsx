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
import { act } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { renderHook } from './renderHookHelper';
import { RestAdapter } from '@utils/restAdapter';
import { useRecordingSocial } from '@hooks/channels/useRecordingSocial';

// Plain function (not jest.fn) so resetMocks does not strip the return value.
jest.mock('@utils/global', () => ({
  getALMConfig: () => ({ primeApiURL: 'https://test.example.com/primeapi/v2/' }),
}));

jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { get: jest.fn(), ajax: jest.fn() },
}));

const mockGet = RestAdapter.get as jest.Mock;
const mockAjax = RestAdapter.ajax as jest.Mock;

const BASE = 'https://test.example.com/primeapi/v2/';

// The hook keeps a module-level cache, so every test uses a unique channel id.
let seq = 0;
let ch: string;

const serverStats = (meta: Record<string, unknown> = {}) => ({
  meta: { likeCount: 4, viewCount: 9, isLiked: false, postId: 'srv-1', ...meta },
});

interface Props {
  channelId: string;
  boardId: number | null;
  postId: string;
  sourceKey: string;
  enabled: boolean;
  recordingId?: string;
}

const setup = (over: Partial<Props> = {}) => {
  const initialProps: Props = {
    channelId: ch,
    boardId: 7,
    postId: 'p1',
    sourceKey: 'sk1',
    enabled: true,
    ...over,
  };
  return renderHook(
    (p: Props) => useRecordingSocial(p.channelId, p.boardId, p.postId, p.sourceKey, p.enabled, p.recordingId),
    { initialProps }
  );
};

const deferred = () => {
  let resolve!: (v?: unknown) => void;
  let reject!: (e?: unknown) => void;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

beforeEach(() => {
  ch = `ch-${++seq}`;
  mockGet.mockResolvedValue(serverStats());
  mockAjax.mockResolvedValue(undefined);
});

describe('useRecordingSocial loadStats', () => {
  it('loadStats_withBoardId_requestsPostStatsWithAllParamsAndMapsMeta', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith({
      url: `${BASE}channels/${ch}/postStats?boardId=7&postId=p1&sourceKey=sk1`,
    });
    expect(result.current.stats).toEqual({
      likeCount: 4,
      viewCount: 9,
      isLiked: false,
      postId: 'srv-1',
    });
  });

  it('loadStats_emptyPostIdAndSourceKey_omitsThoseParams', async () => {
    setup({ postId: '', sourceKey: '' });
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    expect(mockGet).toHaveBeenCalledWith({ url: `${BASE}channels/${ch}/postStats?boardId=7` });
  });

  it('loadStats_onlyPostId_omitsSourceKeyParam', async () => {
    setup({ sourceKey: '' });
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    expect(mockGet).toHaveBeenCalledWith({
      url: `${BASE}channels/${ch}/postStats?boardId=7&postId=p1`,
    });
  });

  it('loadStats_onlySourceKey_omitsPostIdParam', async () => {
    setup({ postId: '' });
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    expect(mockGet).toHaveBeenCalledWith({
      url: `${BASE}channels/${ch}/postStats?boardId=7&sourceKey=sk1`,
    });
  });

  it('loadStats_stringResponse_parsesJson', async () => {
    mockGet.mockResolvedValue(JSON.stringify(serverStats({ likeCount: 11 })));
    const { result } = setup();
    await waitFor(() => expect(result.current.stats?.likeCount).toBe(11));
  });

  it('loadStats_metaMissing_usesZeroFalseNullDefaults', async () => {
    mockGet.mockResolvedValue({});
    const { result } = setup();
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    expect(result.current.stats).toEqual({
      likeCount: 0,
      viewCount: 0,
      isLiked: false,
      postId: null,
    });
  });

  it('loadStats_serverIsLikedTrue_isLikedTrue', async () => {
    mockGet.mockResolvedValue(serverStats({ isLiked: true }));
    const { result } = setup();
    await waitFor(() => expect(result.current.stats?.isLiked).toBe(true));
  });

  it.each([
    ['disabled', { enabled: false }],
    ['no channelId', { channelId: '' }],
    ['no boardId', { boardId: null }],
  ])('loadStats_%s_doesNotFetch', async (_n, over) => {
    const { result } = setup(over as Partial<Props>);
    await act(async () => {});
    expect(mockGet).not.toHaveBeenCalled();
    expect(result.current.stats).toBeNull();
  });

  it('loadStats_enabledFlips_fetchesOnceEnabled', async () => {
    const { result, rerender } = setup({ enabled: false });
    await act(async () => {});
    expect(mockGet).not.toHaveBeenCalled();
    rerender({ channelId: ch, boardId: 7, postId: 'p1', sourceKey: 'sk1', enabled: true });
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    expect(mockGet).toHaveBeenCalledTimes(1);
  });

  it('loadStats_requestFails_statsStayNull', async () => {
    mockGet.mockRejectedValue(new Error('boom'));
    const { result } = setup();
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(result.current.stats).toBeNull();
  });

  it('loadStats_requestFailsAfterCached_keepsCachedStats', async () => {
    const first = setup();
    await waitFor(() => expect(first.result.current.stats?.likeCount).toBe(4));
    first.unmount();
    mockGet.mockRejectedValue(new Error('boom'));
    const second = setup();
    expect(second.result.current.stats?.likeCount).toBe(4);
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(2));
    await act(async () => {});
    expect(second.result.current.stats?.likeCount).toBe(4);
  });
});

describe('useRecordingSocial cache', () => {
  it('remount_sameRecording_showsCachedStatsImmediatelyBeforeFetchResolves', async () => {
    const first = setup();
    await waitFor(() => expect(first.result.current.stats).not.toBeNull());
    first.unmount();
    mockGet.mockReturnValue(new Promise(() => {}));
    const second = setup();
    expect(second.result.current.stats).toEqual({
      likeCount: 4,
      viewCount: 9,
      isLiked: false,
      postId: 'srv-1',
    });
  });

  it('reload_afterOptimisticLike_keepsLocalIsLikedButTakesServerCounts', async () => {
    const first = setup();
    await waitFor(() => expect(first.result.current.stats).not.toBeNull());
    await act(async () => {
      await first.result.current.toggleLike();
    });
    expect(first.result.current.stats?.isLiked).toBe(true);
    first.unmount();
    // Server has not yet recorded the like (isLiked false) but counts moved on.
    mockGet.mockResolvedValue(serverStats({ likeCount: 10, viewCount: 20, isLiked: false }));
    const second = setup();
    await waitFor(() => expect(second.result.current.stats?.likeCount).toBe(10));
    expect(second.result.current.stats).toEqual({
      likeCount: 10,
      viewCount: 20,
      isLiked: true,
      postId: 'srv-1',
    });
  });

  it('firstRender_withCachedStats_returnsThemWithoutWaitingForEffects', async () => {
    const first = setup();
    await waitFor(() => expect(first.result.current.stats).not.toBeNull());
    first.unmount();
    mockGet.mockReturnValue(new Promise(() => {}));
    const renders: Array<ReturnType<typeof useRecordingSocial>['stats']> = [];
    renderHook(
      (p: Props) => {
        const value = useRecordingSocial(p.channelId, p.boardId, p.postId, p.sourceKey);
        renders.push(value.stats);
        return value;
      },
      { initialProps: { channelId: ch, boardId: 7, postId: 'p1', sourceKey: 'sk1', enabled: true } }
    );
    expect(renders[0]?.likeCount).toBe(4);
  });

  it('cacheKey_recordingIdsDiffer_doNotShareCachedStats', async () => {
    mockGet.mockResolvedValue(serverStats({ likeCount: 1 }));
    const a = setup({ postId: '', sourceKey: '', recordingId: 'recA' });
    await waitFor(() => expect(a.result.current.stats?.likeCount).toBe(1));
    mockGet.mockReturnValue(new Promise(() => {}));
    const b = setup({ postId: '', sourceKey: '', recordingId: 'recB' });
    expect(b.result.current.stats).toBeNull();
    const sameAgain = setup({ postId: '', sourceKey: '', recordingId: 'recA' });
    expect(sameAgain.result.current.stats?.likeCount).toBe(1);
  });

  it('cacheKey_noRecordingId_distinctPostIdsDoNotShareCachedStats', async () => {
    const a = setup({ postId: 'pA', sourceKey: '' });
    await waitFor(() => expect(a.result.current.stats).not.toBeNull());
    mockGet.mockReturnValue(new Promise(() => {}));
    const b = setup({ postId: 'pB', sourceKey: '' });
    expect(b.result.current.stats).toBeNull();
    const sameAgain = setup({ postId: 'pA', sourceKey: '' });
    expect(sameAgain.result.current.stats).not.toBeNull();
  });

  it('cacheKey_noRecordingId_sourceKeyTakesPrecedenceOverPostId', async () => {
    const a = setup({ postId: 'pA', sourceKey: 'skX' });
    await waitFor(() => expect(a.result.current.stats).not.toBeNull());
    mockGet.mockReturnValue(new Promise(() => {}));
    // Same sourceKey, different postId -> same cache entry.
    const sameSource = setup({ postId: 'pOther', sourceKey: 'skX' });
    expect(sameSource.result.current.stats).not.toBeNull();
    // Same postId, different sourceKey -> different entry.
    const otherSource = setup({ postId: 'pA', sourceKey: 'skY' });
    expect(otherSource.result.current.stats).toBeNull();
  });

  it('cacheKeyRotation_toRecordingWithoutCache_clearsStatsThenRestoresPrevious', async () => {
    const { result, rerender } = setup({ recordingId: 'recA' });
    await waitFor(() => expect(result.current.stats?.likeCount).toBe(4));
    mockGet.mockReturnValue(new Promise(() => {}));
    rerender({ channelId: ch, boardId: 7, postId: 'p1', sourceKey: 'sk1', enabled: true, recordingId: 'recB' });
    await waitFor(() => expect(result.current.stats).toBeNull());
    rerender({ channelId: ch, boardId: 7, postId: 'p1', sourceKey: 'sk1', enabled: true, recordingId: 'recA' });
    await waitFor(() => expect(result.current.stats?.likeCount).toBe(4));
  });
});

describe('useRecordingSocial toggleLike', () => {
  const loaded = async (over: Partial<Props> = {}, meta: Record<string, unknown> = {}) => {
    mockGet.mockResolvedValue(serverStats(meta));
    const hook = setup(over);
    await waitFor(() => expect(hook.result.current.stats).not.toBeNull());
    return hook;
  };

  it('toggleLike_notLiked_optimisticallyLikesAndPostsUpvote', async () => {
    const { result } = await loaded();
    const gate = deferred();
    mockAjax.mockReturnValue(gate.promise);
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.toggleLike();
    });
    expect(result.current.stats).toEqual({
      likeCount: 5,
      viewCount: 9,
      isLiked: true,
      postId: 'srv-1',
    });
    expect(result.current.isLiking).toBe(true);
    expect(mockAjax).toHaveBeenCalledTimes(1);
    expect(mockAjax).toHaveBeenCalledWith({
      url: `${BASE}channels/${ch}/upvote?boardId=7&postId=srv-1`,
      method: 'POST',
    });
    await act(async () => {
      gate.resolve();
      await pending;
    });
    expect(result.current.isLiking).toBe(false);
    expect(result.current.stats?.likeCount).toBe(5);
    expect(result.current.stats?.isLiked).toBe(true);
  });

  it('toggleLike_alreadyLiked_optimisticallyUnlikesAndSendsDelete', async () => {
    const { result } = await loaded({}, { isLiked: true, likeCount: 4 });
    await act(async () => {
      await result.current.toggleLike();
    });
    expect(mockAjax).toHaveBeenCalledWith({
      url: `${BASE}channels/${ch}/upvote?boardId=7&postId=srv-1`,
      method: 'DELETE',
    });
    expect(result.current.stats?.isLiked).toBe(false);
    expect(result.current.stats?.likeCount).toBe(3);
  });

  it('toggleLike_unlikeAtZeroCount_neverGoesNegative', async () => {
    const { result } = await loaded({}, { isLiked: true, likeCount: 0 });
    await act(async () => {
      await result.current.toggleLike();
    });
    expect(result.current.stats?.likeCount).toBe(0);
    expect(result.current.stats?.isLiked).toBe(false);
  });

  it('toggleLike_likeThenUnlike_returnsToOriginalCount', async () => {
    const { result } = await loaded();
    await act(async () => {
      await result.current.toggleLike();
    });
    await act(async () => {
      await result.current.toggleLike();
    });
    expect(mockAjax.mock.calls.map(c => c[0].method)).toEqual(['POST', 'DELETE']);
    expect(result.current.stats?.likeCount).toBe(4);
    expect(result.current.stats?.isLiked).toBe(false);
  });

  it('toggleLike_postFails_rollsBackLikeCountAndIsLiked', async () => {
    const { result } = await loaded();
    mockAjax.mockRejectedValue(new Error('500'));
    await act(async () => {
      await result.current.toggleLike();
    });
    expect(result.current.stats).toEqual({
      likeCount: 4,
      viewCount: 9,
      isLiked: false,
      postId: 'srv-1',
    });
    expect(result.current.isLiking).toBe(false);
  });

  it('toggleLike_deleteFails_rollsBackToLiked', async () => {
    const { result } = await loaded({}, { isLiked: true, likeCount: 4 });
    mockAjax.mockRejectedValue(new Error('500'));
    await act(async () => {
      await result.current.toggleLike();
    });
    expect(result.current.stats?.isLiked).toBe(true);
    expect(result.current.stats?.likeCount).toBe(4);
  });

  it('toggleLike_failureThenRemount_cacheHoldsRolledBackState', async () => {
    const first = await loaded();
    mockAjax.mockRejectedValue(new Error('500'));
    await act(async () => {
      await first.result.current.toggleLike();
    });
    first.unmount();
    mockGet.mockReturnValue(new Promise(() => {}));
    const second = setup();
    expect(second.result.current.stats?.isLiked).toBe(false);
    expect(second.result.current.stats?.likeCount).toBe(4);
  });

  it('toggleLike_successThenRemount_cacheHoldsOptimisticState', async () => {
    const first = await loaded();
    await act(async () => {
      await first.result.current.toggleLike();
    });
    first.unmount();
    mockGet.mockReturnValue(new Promise(() => {}));
    const second = setup();
    expect(second.result.current.stats?.isLiked).toBe(true);
    expect(second.result.current.stats?.likeCount).toBe(5);
  });

  it('toggleLike_whileInFlight_secondClickIsIgnored', async () => {
    const { result } = await loaded();
    const gate = deferred();
    mockAjax.mockReturnValue(gate.promise);
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.toggleLike();
    });
    await act(async () => {
      await result.current.toggleLike();
    });
    expect(mockAjax).toHaveBeenCalledTimes(1);
    expect(result.current.stats?.likeCount).toBe(5);
    await act(async () => {
      gate.resolve();
      await pending;
    });
  });

  it('toggleLike_noStatsYet_doesNothing', async () => {
    mockGet.mockReturnValue(new Promise(() => {}));
    const { result } = setup();
    await act(async () => {
      await result.current.toggleLike();
    });
    expect(mockAjax).not.toHaveBeenCalled();
    expect(result.current.stats).toBeNull();
  });

  it('toggleLike_boardIdBecomesNull_doesNothing', async () => {
    const { result, rerender } = await loaded();
    rerender({ channelId: ch, boardId: null, postId: 'p1', sourceKey: 'sk1', enabled: true });
    await act(async () => {
      await result.current.toggleLike();
    });
    expect(mockAjax).not.toHaveBeenCalled();
    expect(result.current.stats?.likeCount).toBe(4);
    expect(result.current.stats?.isLiked).toBe(false);
  });

  it('toggleLike_statsPostIdNullFallsBackToPostIdProp', async () => {
    const { result } = await loaded({}, { postId: null });
    await act(async () => {
      await result.current.toggleLike();
    });
    expect(mockAjax).toHaveBeenCalledWith({
      url: `${BASE}channels/${ch}/upvote?boardId=7&postId=p1`,
      method: 'POST',
    });
  });

  it('toggleLike_noPostIdAnywhere_doesNothing', async () => {
    const { result } = await loaded({ postId: '' }, { postId: null });
    await act(async () => {
      await result.current.toggleLike();
    });
    expect(mockAjax).not.toHaveBeenCalled();
    expect(result.current.stats?.likeCount).toBe(4);
  });
});

describe('useRecordingSocial canLike', () => {
  it('canLike_statsAndBoardIdAndPostId_true', async () => {
    const { result } = setup();
    expect(result.current.canLike).toBe(false);
    await waitFor(() => expect(result.current.canLike).toBe(true));
  });

  it('canLike_statsPostIdResolvesWhenPropEmpty_true', async () => {
    const { result } = setup({ postId: '' });
    await waitFor(() => expect(result.current.canLike).toBe(true));
  });

  it('canLike_statsPostIdNullButPostIdPropPresent_true', async () => {
    mockGet.mockResolvedValue(serverStats({ postId: null }));
    const { result } = setup({ postId: 'p1' });
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    expect(result.current.canLike).toBe(true);
  });

  it('canLike_noPostIdFromStatsOrProp_false', async () => {
    mockGet.mockResolvedValue(serverStats({ postId: null }));
    const { result } = setup({ postId: '' });
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    expect(result.current.canLike).toBe(false);
  });

  it('canLike_boardIdNull_falseEvenWithCachedStats', async () => {
    const first = setup();
    await waitFor(() => expect(first.result.current.stats).not.toBeNull());
    first.unmount();
    const second = setup({ boardId: null });
    expect(second.result.current.stats).not.toBeNull();
    expect(second.result.current.canLike).toBe(false);
  });
});

describe('useRecordingSocial refetchStats', () => {
  it('refetchStats_afterLoad_updatesViewCountFromServer', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.stats?.viewCount).toBe(9));
    mockGet.mockResolvedValue(serverStats({ viewCount: 10 }));
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(mockGet).toHaveBeenCalledTimes(2);
    expect(mockGet).toHaveBeenLastCalledWith({
      url: `${BASE}channels/${ch}/postStats?boardId=7&postId=p1&sourceKey=sk1`,
    });
    expect(result.current.stats?.viewCount).toBe(10);
  });

  it('refetchStats_emptyPostIdAndSourceKey_omitsParams', async () => {
    const { result } = setup({ postId: '', sourceKey: '' });
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(mockGet).toHaveBeenLastCalledWith({ url: `${BASE}channels/${ch}/postStats?boardId=7` });
  });

  it('refetchStats_onlyPostId_omitsSourceKey', async () => {
    const { result } = setup({ sourceKey: '' });
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(mockGet).toHaveBeenLastCalledWith({
      url: `${BASE}channels/${ch}/postStats?boardId=7&postId=p1`,
    });
  });

  it('refetchStats_onlySourceKey_omitsPostId', async () => {
    const { result } = setup({ postId: '' });
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(mockGet).toHaveBeenLastCalledWith({
      url: `${BASE}channels/${ch}/postStats?boardId=7&sourceKey=sk1`,
    });
  });

  it('refetchStats_stringResponse_parsesJson', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    mockGet.mockResolvedValue(JSON.stringify(serverStats({ viewCount: 33 })));
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(result.current.stats?.viewCount).toBe(33);
  });

  it('refetchStats_metaMissing_usesDefaults', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    mockGet.mockResolvedValue({});
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(result.current.stats).toEqual({
      likeCount: 0,
      viewCount: 0,
      isLiked: false,
      postId: null,
    });
  });

  it('refetchStats_afterOptimisticLike_preservesLocalIsLiked', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    await act(async () => {
      await result.current.toggleLike();
    });
    mockGet.mockResolvedValue(serverStats({ likeCount: 5, isLiked: false }));
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(result.current.stats?.isLiked).toBe(true);
    expect(result.current.stats?.likeCount).toBe(5);
  });

  it('refetchStats_noPriorLoad_usesServerIsLiked', async () => {
    const { result } = setup({ enabled: false });
    mockGet.mockResolvedValue(serverStats({ isLiked: true }));
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(result.current.stats?.isLiked).toBe(true);
    mockGet.mockResolvedValue({});
    const other = setup({ enabled: false, channelId: `${ch}-b` });
    await act(async () => {
      await other.result.current.refetchStats();
    });
    expect(other.result.current.stats?.isLiked).toBe(false);
  });

  it.each([
    ['no channelId', { channelId: '' }],
    ['no boardId', { boardId: null }],
  ])('refetchStats_%s_doesNotFetch', async (_n, over) => {
    const { result } = setup(over as Partial<Props>);
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('refetchStats_whileInFlight_secondCallIsIgnoredThenAllowedAgain', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    const gate = deferred();
    mockGet.mockReturnValue(gate.promise);
    let first!: Promise<void>;
    act(() => {
      first = result.current.refetchStats();
    });
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(mockGet).toHaveBeenCalledTimes(2); // initial load + one refetch
    await act(async () => {
      gate.resolve(serverStats({ viewCount: 50 }));
      await first;
    });
    expect(result.current.stats?.viewCount).toBe(50);
    mockGet.mockResolvedValue(serverStats({ viewCount: 51 }));
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(mockGet).toHaveBeenCalledTimes(3);
    expect(result.current.stats?.viewCount).toBe(51);
  });

  it('refetchStats_requestFails_keepsStatsAndAllowsRetry', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.stats).not.toBeNull());
    mockGet.mockRejectedValue(new Error('boom'));
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(result.current.stats?.viewCount).toBe(9);
    mockGet.mockResolvedValue(serverStats({ viewCount: 12 }));
    await act(async () => {
      await result.current.refetchStats();
    });
    expect(result.current.stats?.viewCount).toBe(12);
  });
});
