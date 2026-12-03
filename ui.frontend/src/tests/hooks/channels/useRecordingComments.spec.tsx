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
import { RestAdapter } from '@utils/restAdapter';
import { useRecordingComments } from '@hooks/channels/useRecordingComments';
import { renderHook } from './renderHookHelper';

jest.mock('@utils/global', () => ({
  getALMConfig: () => ({ primeApiURL: 'https://test.example.com/primeapi/v2/' }),
}));

jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { get: jest.fn(), ajax: jest.fn() },
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => `T:${key}`,
  GetTranslationsReplaced: (key: string) => key,
}));

const mockGet = RestAdapter.get as jest.Mock;
const mockAjax = RestAdapter.ajax as jest.Mock;

const BASE = 'https://test.example.com/primeapi/v2/';
const COMMENTS_URL = `${BASE}channels/ch-1/comments?boardId=7&postId=p1`;

interface Props {
  channelId: string;
  boardId: number | null;
  postId: string | null;
}

const setup = (over: Partial<Props> = {}) =>
  renderHook((p: Props) => useRecordingComments(p.channelId, p.boardId, p.postId), {
    initialProps: { channelId: 'ch-1', boardId: 7, postId: 'p1', ...over },
  });

const apiComments = (...items: any[]) => ({ data: items });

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
  mockGet.mockResolvedValue(apiComments());
  mockAjax.mockResolvedValue(undefined);
});

describe('useRecordingComments fetch', () => {
  it('fetch_boardIdAndPostIdPresent_requestsCommentsAndMapsAttributes', async () => {
    mockGet.mockResolvedValue(
      apiComments({
        id: 'c1',
        attributes: {
          text: 'Nice',
          userId: 'u1',
          userName: 'Ann Lee',
          initials: 'AL',
          dateCreated: '2026-01-02',
        },
      })
    );
    const { result } = setup();
    await waitFor(() => expect(result.current.comments).toHaveLength(1));
    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith({ url: COMMENTS_URL });
    expect(result.current.comments).toEqual([
      {
        id: 'c1',
        text: 'Nice',
        userId: 'u1',
        userName: 'Ann Lee',
        initials: 'AL',
        dateCreated: '2026-01-02',
      },
    ]);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.commentError).toBeNull();
  });

  it('fetch_itemWithoutAttributesOrId_mapsEmptyStrings', async () => {
    mockGet.mockResolvedValue(apiComments({}));
    const { result } = setup();
    await waitFor(() => expect(result.current.comments).toHaveLength(1));
    expect(result.current.comments[0]).toEqual({
      id: '',
      text: '',
      userId: '',
      userName: '',
      initials: '',
      dateCreated: '',
    });
  });

  it('fetch_bodyWithoutData_yieldsEmptyList', async () => {
    mockGet.mockResolvedValue({});
    const { result } = setup();
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(result.current.comments).toEqual([]);
    expect(result.current.commentError).toBeNull();
  });

  it('fetch_stringResponse_parsesJson', async () => {
    mockGet.mockResolvedValue(JSON.stringify(apiComments({ id: 'c9', attributes: { text: 'hi' } })));
    const { result } = setup();
    await waitFor(() => expect(result.current.comments[0]?.id).toBe('c9'));
    expect(result.current.comments[0].text).toBe('hi');
  });

  it('fetch_inFlight_isLoadingTrueThenFalse', async () => {
    const gate = deferred();
    mockGet.mockReturnValue(gate.promise);
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(true));
    await act(async () => {
      gate.resolve(apiComments());
      await gate.promise;
    });
    expect(result.current.isLoading).toBe(false);
  });

  it('fetch_requestFails_setsLoadErrorAndStopsLoading', async () => {
    mockGet.mockRejectedValue(new Error('boom'));
    const { result } = setup();
    await waitFor(() =>
      expect(result.current.commentError).toBe('T:evc.learner.comments.error.load')
    );
    expect(result.current.isLoading).toBe(false);
    expect(result.current.comments).toEqual([]);
  });

  it('fetch_errorThenSuccessfulRefetchViaPostChange_clearsError', async () => {
    mockGet.mockRejectedValueOnce(new Error('boom'));
    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.commentError).not.toBeNull());
    mockGet.mockResolvedValue(apiComments({ id: 'c2', attributes: {} }));
    rerender({ channelId: 'ch-1', boardId: 7, postId: 'p2' });
    await waitFor(() => expect(result.current.comments).toHaveLength(1));
    expect(result.current.commentError).toBeNull();
  });

  it.each([
    ['no boardId', { boardId: null }],
    ['no postId', { postId: null }],
    ['no channelId', { channelId: '' }],
  ])('fetch_%s_doesNotFetch', async (_n, over) => {
    setup(over as Partial<Props>);
    await act(async () => {});
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('fetch_postIdChanges_refetchesForNewPost', async () => {
    const { rerender } = setup();
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    rerender({ channelId: 'ch-1', boardId: 7, postId: 'p2' });
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(2));
    expect(mockGet).toHaveBeenLastCalledWith({
      url: `${BASE}channels/ch-1/comments?boardId=7&postId=p2`,
    });
  });

  it('fetch_staleResponseAfterPostChange_isDiscarded', async () => {
    const stale = deferred();
    mockGet.mockReturnValueOnce(stale.promise);
    const { result, rerender } = setup();
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    mockGet.mockResolvedValue(apiComments({ id: 'fresh', attributes: {} }));
    rerender({ channelId: 'ch-1', boardId: 7, postId: 'p2' });
    await waitFor(() => expect(result.current.comments[0]?.id).toBe('fresh'));
    await act(async () => {
      stale.resolve(apiComments({ id: 'stale', attributes: {} }));
      await stale.promise;
    });
    expect(result.current.comments.map(c => c.id)).toEqual(['fresh']);
  });

  it('fetch_staleResponseSettlesWhileNewFetchPending_keepsLoadingIndicator', async () => {
    const stale = deferred();
    const fresh = deferred();
    mockGet.mockReturnValueOnce(stale.promise).mockReturnValueOnce(fresh.promise);
    const { result, rerender } = setup();
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    rerender({ channelId: 'ch-1', boardId: 7, postId: 'p2' });
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(2));
    await act(async () => {
      stale.resolve(apiComments());
      await stale.promise;
    });
    expect(result.current.isLoading).toBe(true);
    await act(async () => {
      fresh.resolve(apiComments());
      await fresh.promise;
    });
    expect(result.current.isLoading).toBe(false);
  });

  it('fetch_staleFailureAfterPostChange_doesNotSetError', async () => {
    const stale = deferred();
    mockGet.mockReturnValueOnce(stale.promise);
    const { result, rerender } = setup();
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    rerender({ channelId: 'ch-1', boardId: 7, postId: 'p2' });
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(2));
    await act(async () => {
      stale.reject(new Error('late'));
      await stale.promise.catch(() => {});
    });
    expect(result.current.commentError).toBeNull();
  });
});

describe('useRecordingComments submitComment', () => {
  const loaded = async (over: Partial<Props> = {}) => {
    const hook = setup(over);
    await waitFor(() => expect(mockGet).toHaveBeenCalledTimes(1));
    await act(async () => {});
    return hook;
  };

  it('submitComment_validText_postsTrimmedJsonClearsTextAndRefetches', async () => {
    const { result } = await loaded();
    act(() => result.current.setCommentText('  hello world  '));
    expect(result.current.commentText).toBe('  hello world  ');
    mockGet.mockResolvedValue(apiComments({ id: 'new', attributes: { text: 'hello world' } }));
    await act(async () => {
      await result.current.submitComment();
    });
    expect(mockAjax).toHaveBeenCalledTimes(1);
    expect(mockAjax).toHaveBeenCalledWith({
      url: COMMENTS_URL,
      method: 'POST',
      body: JSON.stringify({ text: 'hello world' }),
      headers: { 'Content-Type': 'application/json' },
    });
    expect(result.current.commentText).toBe('');
    expect(mockGet).toHaveBeenCalledTimes(2);
    expect(result.current.comments.map(c => c.id)).toEqual(['new']);
    expect(result.current.isPosting).toBe(false);
    expect(result.current.commentError).toBeNull();
  });

  it('submitComment_inFlight_isPostingTrueAndSecondSubmitIgnored', async () => {
    const { result } = await loaded();
    act(() => result.current.setCommentText('hi'));
    const gate = deferred();
    mockAjax.mockReturnValue(gate.promise);
    let first!: Promise<void>;
    act(() => {
      first = result.current.submitComment();
    });
    expect(result.current.isPosting).toBe(true);
    await act(async () => {
      await result.current.submitComment();
    });
    expect(mockAjax).toHaveBeenCalledTimes(1);
    await act(async () => {
      gate.resolve();
      await first;
    });
    expect(result.current.isPosting).toBe(false);
  });

  it.each([
    ['empty', ''],
    ['whitespace only', '   \n '],
  ])('submitComment_%s_doesNotPost', async (_n, text) => {
    const { result } = await loaded();
    act(() => result.current.setCommentText(text));
    await act(async () => {
      await result.current.submitComment();
    });
    expect(mockAjax).not.toHaveBeenCalled();
    expect(result.current.commentText).toBe(text);
  });

  it.each([
    ['no boardId', { boardId: null }],
    ['no postId', { postId: null }],
    ['no channelId', { channelId: '' }],
  ])('submitComment_%s_doesNotPost', async (_n, over) => {
    const { result } = setup(over as Partial<Props>);
    act(() => result.current.setCommentText('hi'));
    await act(async () => {
      await result.current.submitComment();
    });
    expect(mockAjax).not.toHaveBeenCalled();
    expect(result.current.commentText).toBe('hi');
  });

  it('submitComment_postFails_setsPostErrorKeepsTextAndSkipsRefetch', async () => {
    const { result } = await loaded();
    act(() => result.current.setCommentText('keep me'));
    mockAjax.mockRejectedValue(new Error('500'));
    await act(async () => {
      await result.current.submitComment();
    });
    expect(result.current.commentError).toBe('T:evc.learner.comments.error.post');
    expect(result.current.commentText).toBe('keep me');
    expect(result.current.isPosting).toBe(false);
    expect(mockGet).toHaveBeenCalledTimes(1);
  });

  it('submitComment_afterPreviousError_clearsErrorOnRetry', async () => {
    const { result } = await loaded();
    act(() => result.current.setCommentText('x'));
    mockAjax.mockRejectedValueOnce(new Error('500'));
    await act(async () => {
      await result.current.submitComment();
    });
    expect(result.current.commentError).not.toBeNull();
    await act(async () => {
      await result.current.submitComment();
    });
    expect(result.current.commentError).toBeNull();
    expect(result.current.commentText).toBe('');
  });

  it('submitComment_whileInFlight_clearsPreviousErrorImmediately', async () => {
    const { result } = await loaded();
    act(() => result.current.setCommentText('x'));
    mockAjax.mockRejectedValueOnce(new Error('500'));
    await act(async () => {
      await result.current.submitComment();
    });
    expect(result.current.commentError).toBe('T:evc.learner.comments.error.post');
    const gate = deferred();
    mockAjax.mockReturnValue(gate.promise);
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.submitComment();
    });
    expect(result.current.commentError).toBeNull();
    await act(async () => {
      gate.resolve();
      await pending;
    });
  });
});
