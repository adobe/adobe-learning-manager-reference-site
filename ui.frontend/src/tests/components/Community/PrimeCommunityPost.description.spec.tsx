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
import { act } from 'react-dom/test-utils';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';

const mockPatchPost = jest.fn();
const mockAlmConfirmationAlert = jest.fn();

jest.mock('@hooks/community', () => ({
  usePost: () => ({
    votePost: jest.fn(),
    deletePostVote: jest.fn(),
    addComment: jest.fn(),
    patchPost: (...args: any[]) => mockPatchPost(...args),
    submitPollVote: jest.fn(),
  }),
  useComments: () => ({ fetchComments: jest.fn() }),
}));
jest.mock('@common/Alert/useConfirmationAlert', () => ({
  useConfirmationAlert: () => [(...args: any[]) => mockAlmConfirmationAlert(...args)],
}));
jest.mock('@components/Community/PrimeCommunityObjectHeader', () => ({
  PrimeCommunityObjectHeader: ({ description, updateObjectHandler }: any) => (
    <div>
      <span data-testid="header-description">{description}</span>
      <button onClick={() => updateObjectHandler('Edited text', 'DISCUSSION', null, false, null)}>Save edit</button>
    </div>
  ),
}));
jest.mock('@components/Community/PrimeCommunityObjectBody', () => ({
  PrimeCommunityObjectBody: ({ description }: any) => <div data-testid="body-description">{description}</div>,
}));
jest.mock('@components/Community/PrimeCommunityObjectActions', () => ({
  PrimeCommunityObjectActions: () => <div />,
}));
jest.mock('@components/Community/PrimeCommunityObjectInput', () => {
  const React = jest.requireActual('react');
  return { PrimeCommunityObjectInput: React.forwardRef(() => <div />) };
});
jest.mock('@components/Community/PrimeCommunityComments', () => ({
  PrimeCommunityComments: () => <div />,
}));

import PrimeCommunityPost from '@components/Community/PrimeCommunityPost/PrimeCommunityPost';

describe('PrimeCommunityPost – description update after edit confirmation', () => {
  const post = { id: 'post-1', richText: 'Original text', myVoteStatus: '', upVote: 1, downVote: 0, commentCount: 0 };

  const renderPost = () =>
    render(
      <IntlProvider locale="en">
        <PrimeCommunityPost post={post} />
      </IntlProvider>
    );

  const saveEdit = async () => {
    await act(async () => {
      userEvent.click(screen.getByText('Save edit'));
    });
  };

  beforeEach(() => {
    mockPatchPost.mockResolvedValue(undefined);
    mockAlmConfirmationAlert.mockImplementation(() => undefined);
  });

  it('description_initially_showsPostRichTextInHeaderAndBody', () => {
    renderPost();

    expect(screen.getByTestId('header-description').textContent).toBe('Original text');
    expect(screen.getByTestId('body-description').textContent).toBe('Original text');
  });

  it('description_afterEditSavedButBeforeConfirmationAcknowledged_stillShowsOriginal', async () => {
    renderPost();

    await saveEdit();

    expect(mockPatchPost).toHaveBeenCalledWith('post-1', 'Edited text', 'DISCUSSION', null, false, null);
    expect(mockAlmConfirmationAlert).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('body-description').textContent).toBe('Original text');
  });

  it('description_afterConfirmationCallbackRuns_showsEditedTextInHeaderAndBody', async () => {
    renderPost();
    await saveEdit();
    const onConfirm = mockAlmConfirmationAlert.mock.calls[0][4];

    act(() => onConfirm());

    expect(screen.getByTestId('header-description').textContent).toBe('Edited text');
    expect(screen.getByTestId('body-description').textContent).toBe('Edited text');
  });

  it('confirmationAlert_afterEdit_receivesPublishedMessagesAndEmptyCancelLabel', async () => {
    renderPost();

    await saveEdit();

    const [title, message, okLabel, cancelLabel, callback] = mockAlmConfirmationAlert.mock.calls[0];
    expect(title).toBe('Post Published');
    expect(message).toBe('Your post has been published. It may take some time to appear on the board.');
    expect(okLabel).toBe('Ok');
    expect(cancelLabel).toBe('');
    expect(typeof callback).toBe('function');
  });

  it('confirmationAlert_patchPostStillPending_isShownOnlyAfterItResolves', async () => {
    let resolvePatch: () => void = () => undefined;
    mockPatchPost.mockReturnValue(new Promise<void>(resolve => (resolvePatch = resolve)));
    renderPost();

    await saveEdit();
    expect(mockAlmConfirmationAlert).not.toHaveBeenCalled();

    await act(async () => resolvePatch());

    expect(mockAlmConfirmationAlert).toHaveBeenCalledTimes(1);
  });
});
