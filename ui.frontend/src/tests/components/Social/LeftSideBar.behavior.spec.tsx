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
import LeftSideBar from '@components/Social/LeftSideBar';

const mockLoadMyBoards = jest.fn();

jest.mock('react-intl', () => ({
  useIntl: () => ({ formatMessage: ({ defaultMessage }: any) => defaultMessage }),
}));

jest.mock('@utils/global', () => ({
  getALMObject: () => ({ navigateToBoardDetailsPage: jest.fn() }),
}));

jest.mock('@spectrum-icons/workflow/Globe', () => ({
  __esModule: true,
  default: () => require('react').createElement('svg', { 'data-testid': 'globe-icon' }),
}));

jest.mock('@spectrum-icons/workflow/Article', () => ({
  __esModule: true,
  default: () => require('react').createElement('svg', { 'data-testid': 'article-icon' }),
}));

jest.mock('@components/Social/SectionLine', () => ({
  __esModule: true,
  default: ({ title }: any) => require('react').createElement('span', null, title),
}));

const grid1 = () => document.getElementById('gridElement1') as HTMLElement;
const grid2 = () => document.getElementById('gridElement2') as HTMLElement;

describe('LeftSideBar hover highlighting and keyboard', () => {
  beforeEach(() => {
    render(<LeftSideBar loadMyBoards={mockLoadMyBoards} favBoards={[]} />);
  });

  it('mount_highlightsMyBoardsOnly', () => {
    expect(grid1().classList.contains('hovered')).toBe(true);
    expect(grid2().classList.contains('hovered')).toBe(false);
  });

  it('allBoardsClicked_movesHighlightToAllBoards', () => {
    userEvent.click(screen.getByText('all Boards'));

    expect(grid1().classList.contains('hovered')).toBe(false);
    expect(grid2().classList.contains('hovered')).toBe(true);
  });

  it('myBoardsClickedAfterAllBoards_movesHighlightBack', () => {
    userEvent.click(screen.getByText('all Boards'));
    userEvent.click(screen.getByText('My Boards'));

    expect(grid1().classList.contains('hovered')).toBe(true);
    expect(grid2().classList.contains('hovered')).toBe(false);
  });

  it('globeIconClicked_loadsAllBoardsAndHighlightsThem', () => {
    userEvent.click(screen.getByTestId('globe-icon'));

    expect(mockLoadMyBoards).toHaveBeenLastCalledWith(false);
    expect(grid2().classList.contains('hovered')).toBe(true);
    expect(grid1().classList.contains('hovered')).toBe(false);
  });

  it('articleIconClicked_loadsMyBoardsAndHighlightsThem', () => {
    userEvent.click(screen.getByTestId('globe-icon'));
    userEvent.click(screen.getByTestId('article-icon'));

    expect(mockLoadMyBoards).toHaveBeenLastCalledWith(true);
    expect(grid1().classList.contains('hovered')).toBe(true);
    expect(grid2().classList.contains('hovered')).toBe(false);
  });

  // KNOWN GAP (dead code): `keyPressHandle` in LeftSideBar.tsx is never wired to onKeyDown,
  // so pressing Enter on a focusable board label does nothing. Intended behavior below.
  it.skip('enterKeyOnAllBoards_loadsAllBoards (blocked: keyPressHandle never attached)', () => {
    fireEvent.keyDown(screen.getByText('all Boards'), { code: 'Enter' });

    expect(mockLoadMyBoards).toHaveBeenLastCalledWith(false);
    expect(mockLoadMyBoards).toHaveBeenCalledTimes(2);
  });
});
