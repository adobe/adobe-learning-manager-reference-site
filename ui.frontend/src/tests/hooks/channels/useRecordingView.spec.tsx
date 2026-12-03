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
import { RestAdapter } from '@utils/restAdapter';
import { useRecordingView } from '@hooks/channels/useRecordingView';
import { renderHook } from './renderHookHelper';

jest.mock('@utils/global', () => ({
  getALMConfig: () => ({ primeApiURL: 'https://test.example.com/primeapi/v2/' }),
}));

jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { get: jest.fn(), ajax: jest.fn() },
}));

const mockAjax = RestAdapter.ajax as jest.Mock;

interface Props {
  channelId: string;
  boardId: number | null;
  postId: string | null;
  onViewTracked?: () => void;
  refetchStats: () => void;
}

let refetchStats: jest.Mock;
let onViewTracked: jest.Mock;

const setup = (over: Partial<Props> = {}) =>
  renderHook(
    (p: Props) =>
      useRecordingView(p.channelId, p.boardId, p.postId, p.onViewTracked, p.refetchStats),
    {
      initialProps: {
        channelId: 'ch-1',
        boardId: 7,
        postId: 'p1',
        onViewTracked,
        refetchStats,
        ...over,
      },
    }
  );

beforeEach(() => {
  refetchStats = jest.fn();
  onViewTracked = jest.fn();
  mockAjax.mockResolvedValue(undefined);
});

describe('useRecordingView trackView', () => {
  it('trackView_resolvedPostAndBoard_postsViewThenRefetchesStatsAndNotifies', async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.trackView();
    });
    expect(mockAjax).toHaveBeenCalledTimes(1);
    expect(mockAjax).toHaveBeenCalledWith({
      url: 'https://test.example.com/primeapi/v2/channels/ch-1/view?boardId=7&postId=p1',
      method: 'POST',
    });
    expect(refetchStats).toHaveBeenCalledTimes(1);
    expect(onViewTracked).toHaveBeenCalledTimes(1);
  });

  it('trackView_noOnViewTrackedCallback_stillRefetchesStats', async () => {
    const { result } = setup({ onViewTracked: undefined });
    await act(async () => {
      await result.current.trackView();
    });
    expect(refetchStats).toHaveBeenCalledTimes(1);
  });

  it('trackView_calledTwiceAfterSuccess_postsOnlyOnce', async () => {
    const { result } = setup();
    await act(async () => {
      await result.current.trackView();
      await result.current.trackView();
    });
    expect(mockAjax).toHaveBeenCalledTimes(1);
    expect(refetchStats).toHaveBeenCalledTimes(1);
    expect(onViewTracked).toHaveBeenCalledTimes(1);
  });

  it('trackView_calledConcurrently_postsOnlyOnce', async () => {
    const { result } = setup();
    await act(async () => {
      await Promise.all([result.current.trackView(), result.current.trackView()]);
    });
    expect(mockAjax).toHaveBeenCalledTimes(1);
  });

  it('trackView_postFails_doesNotRefetchOrNotifyAndAllowsRetry', async () => {
    mockAjax.mockRejectedValueOnce(new Error('500'));
    const { result } = setup();
    await act(async () => {
      await result.current.trackView();
    });
    expect(refetchStats).not.toHaveBeenCalled();
    expect(onViewTracked).not.toHaveBeenCalled();
    await act(async () => {
      await result.current.trackView();
    });
    expect(mockAjax).toHaveBeenCalledTimes(2);
    expect(refetchStats).toHaveBeenCalledTimes(1);
    expect(onViewTracked).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['no resolvedPostId', { postId: null }],
    ['no boardId', { boardId: null }],
  ])('trackView_%s_doesNothing', async (_n, over) => {
    const { result } = setup(over as Partial<Props>);
    await act(async () => {
      await result.current.trackView();
    });
    expect(mockAjax).not.toHaveBeenCalled();
    expect(refetchStats).not.toHaveBeenCalled();
    expect(onViewTracked).not.toHaveBeenCalled();
  });

  it('trackView_guardedCallDoesNotConsumeTheOneShotFlag', async () => {
    const { result, rerender } = setup({ postId: null });
    await act(async () => {
      await result.current.trackView();
    });
    expect(mockAjax).not.toHaveBeenCalled();
    rerender({ channelId: 'ch-1', boardId: 7, postId: 'p9', onViewTracked, refetchStats });
    await act(async () => {
      await result.current.trackView();
    });
    expect(mockAjax).toHaveBeenCalledTimes(1);
    expect(mockAjax).toHaveBeenCalledWith({
      url: 'https://test.example.com/primeapi/v2/channels/ch-1/view?boardId=7&postId=p9',
      method: 'POST',
    });
  });
});
