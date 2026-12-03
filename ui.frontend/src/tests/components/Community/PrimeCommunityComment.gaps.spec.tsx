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
import PrimeCommunityComment from '../../../almLib/components/Community/PrimeCommunityComment/PrimeCommunityComment';

const mockVoteComment = jest.fn();
const mockDeleteCommentVote = jest.fn();
const mockUpdateComment = jest.fn();

jest.mock('../../../almLib/hooks/community', () => ({
  useComment: () => ({ voteComment: mockVoteComment, deleteCommentVote: mockDeleteCommentVote }),
  useReplies: () => ({ addReply: jest.fn(), fetchReplies: jest.fn() }),
}));
jest.mock('../../../almLib/common/Alert/useConfirmationAlert', () => ({
  useConfirmationAlert: () => [jest.fn()],
}));
jest.mock('../../../almLib/components/Community/PrimeCommunityObjectHeader', () => ({
  PrimeCommunityObjectHeader: ({ updateObjectHandler, deleteObjectHandler, updateRightAnswerHandler }: any) => (
    <div>
      <button onClick={updateObjectHandler}>Edit</button>
      <button onClick={deleteObjectHandler}>Delete</button>
      <button onClick={() => updateRightAnswerHandler(true)}>Mark Answer</button>
    </div>
  ),
}));
jest.mock('../../../almLib/components/Community/PrimeCommunityObjectBody', () => ({
  PrimeCommunityObjectBody: ({ text }: any) => <div data-testid="comment-body">{text}</div>,
}));
jest.mock('../../../almLib/components/Community/PrimeCommunityObjectActions', () => ({
  PrimeCommunityObjectActions: ({
    upVoteButtonClickHandler,
    downVoteButtonClickHandler,
    myUpVoteStatus,
    myDownVoteStatus,
    upVoteCount,
    downVoteCount,
  }: any) => (
    <div>
      <button onClick={upVoteButtonClickHandler} data-testid="upvote-button">
        {`up:${myUpVoteStatus ? 'on' : 'off'}:${upVoteCount}`}
      </button>
      <button onClick={downVoteButtonClickHandler} data-testid="downvote-button">
        {`down:${myDownVoteStatus ? 'on' : 'off'}:${downVoteCount}`}
      </button>
    </div>
  ),
}));
jest.mock('../../../almLib/components/Community/PrimeCommunityObjectInput', () => ({
  PrimeCommunityObjectInput: ({ primaryActionHandler }: any) => (
    <div data-testid="comment-input">
      <button onClick={() => primaryActionHandler('Edited text')}>Save</button>
    </div>
  ),
}));
jest.mock('../../../almLib/components/Community/PrimeCommunityReplies', () => ({
  PrimeCommunityReplies: () => <div />,
}));

describe('PrimeCommunityComment – downvote mirror switch and absent-handler guards', () => {
  const comment = { id: 'c1', richText: 'Original', upVote: 5, downVote: 2, myVoteStatus: '', replyCount: 0 };
  const renderComment = (props: any = {}) =>
    render(
      <IntlProvider locale="en">
        <PrimeCommunityComment comment={comment} parentPost={{ id: 'p1' }} answerCommentId="" {...props} />
      </IntlProvider>
    );

  let errors: ErrorEvent[] = [];
  const onError = (e: ErrorEvent) => {
    errors.push(e);
    e.preventDefault();
  };
  const unhandled: any[] = [];
  const onUnhandled = (reason: any) => unhandled.push(reason);

  beforeEach(() => {
    errors = [];
    unhandled.length = 0;
    window.addEventListener('error', onError);
    process.on('unhandledRejection', onUnhandled);
  });

  afterEach(() => {
    window.removeEventListener('error', onError);
    process.off('unhandledRejection', onUnhandled);
  });

  describe('vote switching', () => {
    it('downvote_whileUpvoted_clearsUpvoteAndCountsDownvote', () => {
      renderComment({ comment: { ...comment, myVoteStatus: 'UPVOTE' } });
      expect(screen.getByTestId('upvote-button').textContent).toBe('up:on:5');

      act(() => {
        userEvent.click(screen.getByTestId('downvote-button'));
      });

      expect(mockVoteComment).toHaveBeenCalledTimes(1);
      expect(mockVoteComment).toHaveBeenCalledWith('c1', 'DOWN');
      expect(mockDeleteCommentVote).not.toHaveBeenCalled();
      expect(screen.getByTestId('upvote-button').textContent).toBe('up:off:4');
      expect(screen.getByTestId('downvote-button').textContent).toBe('down:on:3');
    });

    it('downvote_whileNeitherVoted_leavesUpvoteUntouched', () => {
      renderComment();

      act(() => {
        userEvent.click(screen.getByTestId('downvote-button'));
      });

      expect(screen.getByTestId('upvote-button').textContent).toBe('up:off:5');
      expect(screen.getByTestId('downvote-button').textContent).toBe('down:on:3');
    });

    it('downvote_whileAlreadyDownvoted_removesDownvoteWithoutTouchingUpvote', () => {
      renderComment({ comment: { ...comment, myVoteStatus: 'DOWNVOTE' } });

      act(() => {
        userEvent.click(screen.getByTestId('downvote-button'));
      });

      expect(mockDeleteCommentVote).toHaveBeenCalledWith('c1', 'DOWN');
      expect(screen.getByTestId('upvote-button').textContent).toBe('up:off:5');
      expect(screen.getByTestId('downvote-button').textContent).toBe('down:off:1');
    });
  });

  describe('absent handler props', () => {
    it('delete_deleteCommentHandlerAbsent_doesNothingAndDoesNotThrow', () => {
      renderComment();

      userEvent.click(screen.getByText('Delete'));

      expect(errors).toHaveLength(0);
    });

    it('delete_deleteCommentHandlerProvided_callsItOnceWithNoArgs', () => {
      const deleteHandler = jest.fn();
      renderComment({ deleteCommentHandler: deleteHandler });

      userEvent.click(screen.getByText('Delete'));

      expect(deleteHandler).toHaveBeenCalledTimes(1);
      expect(deleteHandler).toHaveBeenCalledWith();
    });

    it('markRightAnswer_handlerAbsent_doesNothingAndDoesNotThrow', () => {
      renderComment();

      userEvent.click(screen.getByText('Mark Answer'));

      expect(errors).toHaveLength(0);
    });

    it('markRightAnswer_handlerProvided_callsItWithCommentIdAndValue', () => {
      const answerHandler = jest.fn();
      renderComment({ updateRightAnswerHandler: answerHandler });

      userEvent.click(screen.getByText('Mark Answer'));

      expect(answerHandler).toHaveBeenCalledTimes(1);
      expect(answerHandler).toHaveBeenCalledWith('c1', true);
    });

    it('editSave_updateCommentAbsent_staysInEditModeKeepingOriginalText', async () => {
      renderComment();
      userEvent.click(screen.getByText('Edit'));
      expect(screen.queryByTestId('comment-body')).toBeNull();

      await act(async () => {
        userEvent.click(screen.getByText('Save'));
      });
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(unhandled).toHaveLength(0);
      expect(screen.getByTestId('comment-input')).not.toBeNull();
      expect(screen.queryByTestId('comment-body')).toBeNull();
    });

    it('editSave_updateCommentProvided_showsNewTextAndLeavesEditMode', async () => {
      mockUpdateComment.mockResolvedValue(undefined);
      renderComment({ updateComment: mockUpdateComment });
      userEvent.click(screen.getByText('Edit'));

      await act(async () => {
        userEvent.click(screen.getByText('Save'));
      });

      expect(mockUpdateComment).toHaveBeenCalledWith('c1', 'Edited text');
      expect(screen.getByTestId('comment-body').textContent).toBe('Edited text');
      expect(screen.queryByTestId('comment-input')).toBeNull();
    });
  });
});
