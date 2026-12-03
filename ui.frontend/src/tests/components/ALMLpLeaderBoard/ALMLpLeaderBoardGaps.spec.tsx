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
import { render, screen, fireEvent, act } from '@testing-library/react';
import PrimeLoLeaderBoard from '@components/ALMLpLeaderBoard/ALMLpLeaderBoard';

let mockLeaderBoard: any;
let mockWidgetConfig: any;
let mockAlmObject: any;

jest.mock('@hooks/lpLeaderBoard', () => ({
  useLeaderBoard: () => mockLeaderBoard,
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationsReplaced: (key: string, replacements: any) =>
    `${key}-${JSON.stringify(replacements)}`,
}));

jest.mock('@utils/global', () => ({
  getALMObject: () => mockAlmObject,
  getWidgetConfig: () => mockWidgetConfig,
}));

jest.mock('@spectrum-icons/workflow/ChevronDown', () => () => <span data-testid="chevron-down" />);
jest.mock('@spectrum-icons/workflow/ChevronUp', () => () => <span data-testid="chevron-up" />);

jest.mock('@components/ALMLpLeaderBoard/ALMLpLeaderBoardItem', () => {
  return function MockItem(props: any) {
    return (
      <div
        data-testid={`item-${props.learnerName}`}
        data-prev-rank={String(props.previousLearnerRank)}
      >
        {props.learnerName}
      </div>
    );
  };
});

jest.mock('@components/Common/AlmModalDialog', () => ({
  AlmModalDialog: ({ body }: any) => <div data-testid="modal">{body}</div>,
}));

jest.mock('../../../almLib/assets/images/lo_leaderboard_dots.svg', () => 'dots.svg');

const user = (id: string, name: string, rank: number, points = 100) => ({
  id,
  name,
  rank,
  points,
  avatarUrl: '',
});

const renderBoard = () =>
  render(<PrimeLoLeaderBoard training={{ id: 't1' } as any} trainingInstanceId={{ id: 'i1' } as any} />);

describe('ALMLpLeaderBoard gaps', () => {
  beforeEach(() => {
    mockWidgetConfig = { disableLeaderBoardWidgetLink: false };
    mockAlmObject = { handleLpLeaderBoardSeeAllModal: jest.fn() };
    mockLeaderBoard = {
      leaderBoardList: [user('a', 'Ann', 1, 300), user('b', 'Bob', 1, 300), user('c', 'Cy', 2, 200)],
      currentUser: user('c', 'Cy', 2, 200),
      gamificationRules: [],
      isGamificationEnabled: true,
    };
  });

  describe('separator between rows', () => {
    it('adjacentRowsSameRank_usesSmallSeparator_distinctRanksUseFullSeparator_lastRowHasNone', () => {
      renderBoard();

      const ann = screen.getByTestId('item-Ann');
      const bob = screen.getByTestId('item-Bob');
      const you = screen.getByTestId('item-alm.leaderboard.text.you');

      expect(ann.nextElementSibling?.className).toBe('smallSeparator');
      expect(bob.nextElementSibling?.className).toBe('seperator');
      expect(you.nextElementSibling).toBeNull();
    });

    it('rows_passPreviousRankOfRowAbove_firstRowGetsNull', () => {
      renderBoard();

      expect(screen.getByTestId('item-Ann').getAttribute('data-prev-rank')).toBe('null');
      expect(screen.getByTestId('item-Bob').getAttribute('data-prev-rank')).toBe('1');
      expect(screen.getByTestId('item-alm.leaderboard.text.you').getAttribute('data-prev-rank')).toBe('1');
    });
  });

  describe('chevron', () => {
    it('toggle_showsChevronUpWhenExpandedAndChevronDownWhenCollapsed', () => {
      const { container } = renderBoard();
      const toggle = container.querySelector('[data-automationid="toggleShowHide"]') as HTMLElement;

      expect(screen.getByTestId('chevron-up')).not.toBeNull();
      expect(screen.queryByTestId('chevron-down')).toBeNull();

      fireEvent.click(toggle);

      expect(screen.getByTestId('chevron-down')).not.toBeNull();
      expect(screen.queryByTestId('chevron-up')).toBeNull();
    });
  });

  describe('rules modal', () => {
    const openRules = () => fireEvent.click(screen.getByText('alm.leaderboard.rules'));

    it('emptyGamificationRules_modalShowsNoRuleItems', () => {
      renderBoard();

      openRules();

      expect(screen.getByTestId('modal').textContent).toBe('');
    });

    it('rulesPresentButNoneMatching_modalShowsNoRuleItems', () => {
      mockLeaderBoard.gamificationRules = [{ name: 'Something Else', enabled: true, count: 1, points: 1 }];
      renderBoard();

      openRules();

      expect(screen.getByTestId('modal').textContent).toBe('');
    });

    it('enabledRuleWithoutCountOrPoints_detailsFallBackToZero', () => {
      mockLeaderBoard.gamificationRules = [{ name: 'Early Completion', enabled: true }];
      renderBoard();

      openRules();

      expect(screen.getByText('lpi.earlyCompletion.text-{"count":0,"points":0}')).not.toBeNull();
    });

    it('enabledRule_detailsReceiveItsCountAndPoints', () => {
      mockLeaderBoard.gamificationRules = [
        { name: 'Better Assessment', enabled: true, count: 4, points: 25 },
      ];
      renderBoard();

      openRules();

      expect(screen.getByText('lpi.betterResults.text-{"count":4,"points":25}')).not.toBeNull();
      expect(screen.queryByText('lpi.earlyCompletion.title')).toBeNull();
    });
  });

  describe('view all', () => {
    it('widgetConfigUndefined_viewAllShownByDefault', () => {
      mockWidgetConfig = undefined;
      renderBoard();

      expect(screen.getByText('text.viewAll')).not.toBeNull();
    });

    it('widgetLinkDisabled_viewAllHidden', () => {
      mockWidgetConfig = { disableLeaderBoardWidgetLink: true };
      renderBoard();

      expect(screen.queryByText('text.viewAll')).toBeNull();
    });

    it('widgetLinkDefaultEnabled_viewAllShown', () => {
      renderBoard();

      expect(screen.getByText('text.viewAll')).not.toBeNull();
    });

    it('viewAllClick_handlerMissing_doesNotRaiseUnhandledRejection', async () => {
      mockAlmObject = {};
      const rejections: any[] = [];
      const onRejection = (e: any) => rejections.push(e);
      process.on('unhandledRejection', onRejection);
      renderBoard();

      await act(async () => {
        fireEvent.click(screen.getByText('text.viewAll'));
        await new Promise(resolve => setTimeout(resolve, 0));
      });
      process.off('unhandledRejection', onRejection);

      expect(rejections).toEqual([]);
    });
  });
});
