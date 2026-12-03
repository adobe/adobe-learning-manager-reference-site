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
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import PrimeCommunityBoard from '../../../almLib/components/Community/PrimeCommunityBoard/PrimeCommunityBoard';

jest.mock('../../../almLib/hooks/community', () => ({
  useBoardOptions: () => ({ reportBoard: jest.fn() }),
}));
jest.mock('../../../almLib/common/Alert/useAlert', () => ({ useAlert: () => [jest.fn()] }));
jest.mock('../../../almLib/common/Alert/useConfirmationAlert', () => ({
  useConfirmationAlert: () => [jest.fn()],
}));
jest.mock('../../../almLib/utils/global', () => ({
  getALMObject: () => ({ navigateToBoardDetailsPage: jest.fn() }),
}));
jest.mock('../../../almLib/utils/dateTime', () => ({ GetFormattedDate: () => 'Jan 1, 2024' }));
jest.mock('../../../almLib/utils/translationService', () => ({ GetTranslation: () => 'Skills' }));
jest.mock('../../../almLib/utils/icons/SocialMoreOptionsSvg', () => ({ SOCIAL_MORE_OPTIONS_SVG: () => null }));
jest.mock('../../../almLib/utils/icons/SocialActivityIndexHighSvg', () => ({ SOCIAL_ACTIVITY_INDEX_HIGH_SVG: () => null }));
jest.mock('../../../almLib/utils/icons/SocialActivityIndexMediumSvg', () => ({ SOCIAL_ACTIVITY_INDEX_MEDIUM_SVG: () => null }));
jest.mock('../../../almLib/utils/icons/SocialActivityIndexLowSvg', () => ({ SOCIAL_ACTIVITY_INDEX_LOW_SVG: () => null }));
jest.mock('../../../almLib/components/Community/PrimeCommunityBoardOptions', () => ({
  PrimeCommunityBoardOptions: () => <div />,
}));
jest.mock('../../../almLib/components/Community/PrimeCommunityObjectBody', () => ({
  PrimeCommunityObjectBody: () => <div />,
}));
jest.mock('@spectrum-icons/workflow/Info', () => ({
  __esModule: true,
  default: () => <span data-testid="info-icon" />,
}));

describe('PrimeCommunityBoard – activity tooltip handlers', () => {
  const board = {
    id: 'board-9',
    name: 'Board',
    visibility: 'PUBLIC',
    activityLevel: 'HIGH',
    postCount: 1,
    viewsCount: 1,
    userCount: 1,
    dateCreated: '2024-01-01T00:00:00Z',
    createdBy: { name: 'Jane', id: 'u' },
    skills: [],
  };

  const renderBoard = () =>
    render(
      <IntlProvider locale="en">
        <PrimeCommunityBoard board={board} />
      </IntlProvider>
    );

  const tooltip = () => document.getElementById('board-9-tooltipText');
  const infoIcon = () => screen.getByTestId('info-icon').parentElement!;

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

  it('touchStart_tooltipPresent_displaysIt', () => {
    renderBoard();

    fireEvent.touchStart(infoIcon());

    expect(tooltip()!.getAttribute('style')).toBe('display:block;');
  });

  it('clickOutside_tooltipPresent_hidesIt', () => {
    renderBoard();
    fireEvent.touchStart(infoIcon());

    userEvent.click(document.body);

    expect(tooltip()!.getAttribute('style')).toBe('display:none;');
  });

  it('clickInsideInfoIcon_whileTooltipShown_keepsItVisible', () => {
    renderBoard();
    fireEvent.touchStart(infoIcon());

    userEvent.click(infoIcon());

    expect(tooltip()!.getAttribute('style')).toBe('display:block;');
  });

  it('touchStart_tooltipElementMissing_doesNotThrow', () => {
    renderBoard();
    tooltip()!.remove();

    fireEvent.touchStart(infoIcon());

    expect(errors).toHaveLength(0);
    expect(tooltip()).toBeNull();
  });

  it('clickOutside_tooltipElementMissing_doesNotThrow', () => {
    renderBoard();
    tooltip()!.remove();

    userEvent.click(document.body);

    expect(errors).toHaveLength(0);
  });
});
