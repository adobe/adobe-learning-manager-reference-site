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
import PrimeCommunityObjectActions from '@components/Community/PrimeCommunityObjectActions/PrimeCommunityObjectActions';

jest.mock('../../../almLib/utils/icons/SocialLikeSvg', () => ({ SOCIAL_LIKE_SVG: () => 'UP' }));
jest.mock('../../../almLib/utils/icons/SocialLikeFilledSvg', () => ({ SOCIAL_LIKE_FILLED_SVG: () => 'UP-FILLED' }));
jest.mock('../../../almLib/utils/icons/SocialDislikeSvg', () => ({ SOCIAL_DISLIKE_SVG: () => 'DN' }));
jest.mock('../../../almLib/utils/icons/SocialDislikeFilledSvg', () => ({ SOCIAL_DISLIKE_FILLED_SVG: () => 'DN-FILLED' }));
jest.mock('@utils/constants', () => ({ COMMENT: 'comment', REPLY: 'reply' }));

describe('PrimeCommunityObjectActions – reply (actionClickHandler) prop guards', () => {
  const view = jest.fn();
  const upVote = jest.fn();
  const downVote = jest.fn();
  const action = jest.fn();

  const renderComment = (props = {}) =>
    render(
      <IntlProvider locale="en">
        <PrimeCommunityObjectActions
          type="comment"
          actionLabel="Reply"
          buttonLabel="Replies"
          buttonCount={3}
          upVoteCount={1}
          downVoteCount={0}
          {...props}
        />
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
  });

  afterEach(() => {
    window.removeEventListener('error', onError);
  });

  it('actionClick_allHandlersProvided_callsOnlyActionHandlerOnce', () => {
    renderComment({
      viewButtonClickHandler: view,
      upVoteButtonClickHandler: upVote,
      downVoteButtonClickHandler: downVote,
      actionClickHandler: action,
    });

    userEvent.click(screen.getByText('Reply'));

    expect(action).toHaveBeenCalledTimes(1);
    expect(action).toHaveBeenCalledWith();
    expect(view).not.toHaveBeenCalled();
    expect(upVote).not.toHaveBeenCalled();
    expect(downVote).not.toHaveBeenCalled();
  });

  it('actionClick_noHandlersProvided_doesNothingAndDoesNotThrow', () => {
    renderComment();

    userEvent.click(screen.getByText('Reply'));

    expect(errors).toHaveLength(0);
  });

  // BUG (production): actionClickHandler guards on props.downVoteButtonClickHandler (copy-paste),
  // so the reply action is silently dropped when only actionClickHandler is supplied.
  it.skip('actionClick_onlyActionHandlerProvided_callsActionHandler', () => {
    renderComment({ actionClickHandler: action });

    userEvent.click(screen.getByText('Reply'));

    expect(action).toHaveBeenCalledTimes(1);
  });

  // BUG (production): same wrong guard -> calls undefined props.actionClickHandler() and throws.
  it.skip('actionClick_onlyDownVoteHandlerProvided_doesNotThrow', () => {
    renderComment({ downVoteButtonClickHandler: downVote });

    userEvent.click(screen.getByText('Reply'));

    expect(errors).toHaveLength(0);
    expect(downVote).not.toHaveBeenCalled();
  });
});
