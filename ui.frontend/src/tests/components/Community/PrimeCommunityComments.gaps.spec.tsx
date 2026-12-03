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
import PrimeCommunityComments from '@components/Community/PrimeCommunityComments/PrimeCommunityComments';

const mockUseComments = jest.fn();

jest.mock('@hooks/community', () => ({
  useComments: () => mockUseComments(),
}));
jest.mock('@common/Alert/useConfirmationAlert', () => ({
  useConfirmationAlert: () => [jest.fn()],
}));
jest.mock('@utils/social-utils', () => ({
  getAlmConfirmationBadwordParams: jest.fn(),
}));
jest.mock('@components/Community/PrimeCommunityComment', () => ({
  PrimeCommunityComment: ({ comment, deleteCommentHandler }: any) => (
    <div data-testid={`comment-${comment.id}`}>
      <button onClick={() => deleteCommentHandler(comment.id)}>{`Delete ${comment.id}`}</button>
    </div>
  ),
}));

describe('PrimeCommunityComments – deleteCommentHandler wrapper', () => {
  const items = [{ id: 'c1', parent: { id: 'post-1' }, isCorrectAnswer: false }];

  const renderComments = (props: any = {}) =>
    render(
      <IntlProvider locale="en">
        <PrimeCommunityComments object={{ id: 'post-1' }} {...props} />
      </IntlProvider>
    );

  let errors: ErrorEvent[] = [];
  const onError = (e: ErrorEvent) => {
    errors.push(e);
    e.preventDefault();
  };

  beforeEach(() => {
    errors = [];
    window.addEventListener('error', onError);
    mockUseComments.mockReturnValue({
      items,
      loadMoreComments: jest.fn(),
      hasMoreItems: false,
      patchComment: jest.fn(),
      markCommentAsRightAnswer: jest.fn(),
    });
  });

  afterEach(() => {
    window.removeEventListener('error', onError);
  });

  it('deleteComment_propProvided_forwardsToPropExactlyOnceWithoutArguments', () => {
    const deleteHandler = jest.fn();
    renderComments({ deleteCommentHandler: deleteHandler });

    userEvent.click(screen.getByText('Delete c1'));

    expect(deleteHandler).toHaveBeenCalledTimes(1);
    expect(deleteHandler).toHaveBeenCalledWith();
  });

  it('deleteComment_propAbsent_doesNothingAndDoesNotThrow', () => {
    renderComments();

    userEvent.click(screen.getByText('Delete c1'));

    expect(errors).toHaveLength(0);
    expect(screen.getByTestId('comment-c1')).not.toBeNull();
  });
});
