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
import { act, fireEvent, render, screen } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import ALMLeaderboard from '@components/Widgets/ALMLeaderboard/ALMLeaderboard';

jest.mock('@hooks/widgets/leaderboard/useLeaderboard', () => ({ useLeaderboard: jest.fn() }));
jest.mock('@contextProviders/userContextProvider', () => ({ useUserContext: jest.fn() }));
jest.mock('@hooks/widgets/useWidgetLayout', () => ({ useWidgetLayout: jest.fn() }));
jest.mock('@hooks/customPages/useALMInspectMode', () => ({ useWidgetInspectMode: jest.fn() }));
jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn(),
  GetTranslationReplaced: jest.fn(),
  GetTranslationsReplaced: jest.fn(),
}));
jest.mock('@utils/global', () => ({
  getALMAccount: jest.fn(),
  getALMConfig: jest.fn(),
  getALMObject: jest.fn(),
  getWidgetConfig: jest.fn(),
}));
jest.mock('@utils/widgets/utils', () => ({ getIsCustomPage: jest.fn() }));
jest.mock('@utils/icons/BronzeLevelSvg', () => ({
  BRONZE_LEVEL_SVG: () => <svg data-testid="bronze-level" />,
}));
jest.mock('@utils/icons/SilverLevelSvg', () => ({
  SILVER_LEVEL_SVG: () => <svg data-testid="silver-level" />,
}));
jest.mock('@utils/icons/GoldLevelSvg', () => ({
  GOLD_LEVEL_SVG: () => <svg data-testid="gold-level" />,
}));
jest.mock('@utils/icons/PlatinumLevelSvg', () => ({
  PLATINUM_LEVEL_SVG: () => <svg data-testid="platinum-level" />,
}));
jest.mock('@utils/icons/EmptyStateCard', () => ({
  EMPTY_STATE_CARD: () => <svg data-testid="empty-state-card" />,
}));
jest.mock('@components/CustomPages/ALMStripWidgetHeader/ALMStripWidgetHeader', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@components/CustomPages/ALMNoAccessContainer', () => ({
  ALMNoAccessContainer: () => <div />,
}));
jest.mock('@components/CustomPages/ALMWidgetLoader/ALMWidgetLoader', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@components/CustomPages/ALMWidgetInspectMode/ALMWidgetInspectMode', () => ({
  __esModule: true,
  default: () => <div />,
}));

const mockUseUserContext = jest.requireMock('@contextProviders/userContextProvider').useUserContext;
const mockUseLeaderboard = jest.requireMock('@hooks/widgets/leaderboard/useLeaderboard')
  .useLeaderboard;
const mockUseWidgetLayout = jest.requireMock('@hooks/widgets/useWidgetLayout').useWidgetLayout;
const mockUseInspect = jest.requireMock('@hooks/customPages/useALMInspectMode')
  .useWidgetInspectMode;
const mockTranslation = jest.requireMock('@utils/translationService');
const mockGlobal = jest.requireMock('@utils/global');
const mockIsCustomPage = jest.requireMock('@utils/widgets/utils').getIsCustomPage;

const LEVELS = [
  { name: 'Bronze', points: 100 },
  { name: 'Silver', points: 300 },
  { name: 'Gold', points: 600 },
  { name: 'Platinum', points: 1000 },
];

const ME = { id: 'me', name: 'Me', pointsEarned: 150, gamificationEnabled: true };
const rival = (n: number, points = 10 * n) => ({ id: `r${n}`, name: `Rival${n}`, pointsEarned: points });

let mockChangeHoverState: jest.Mock;
let mockNavigate: jest.Mock;

const setup = (opts: { user?: any; competitors?: any[]; widgetConfig?: any } = {}) => {
  mockUseUserContext.mockReturnValue({ user: opts.user ?? ME });
  mockUseLeaderboard.mockReturnValue({
    getCompetitors: jest.fn().mockResolvedValue({ userList: opts.competitors ?? [rival(1)] }),
    fetchingData: false,
  });
  if ('widgetConfig' in opts) mockGlobal.getWidgetConfig.mockReturnValue(opts.widgetConfig);
};

const renderBoard = async (props: any = {}) => {
  const widget = props.widget ?? { id: 'w1', attributes: {} };
  await act(async () => {
    render(<ALMLeaderboard widget={widget} {...props} />);
  });
  await waitFor(() =>
    expect(document.querySelector('[data-automationid="ALMLeaderboardLevelContainer"]')).not.toBeNull()
  );
  return widget;
};

const rowNames = () =>
  Array.from(document.querySelectorAll('[data-automationid^="ALMUserName"]')).map(
    el => el.textContent
  );
const exploreButton = () => document.querySelector('[data-automationid="social-explore-button"]');

describe('ALMLeaderboard — residual gaps', () => {
  beforeEach(() => {
    mockChangeHoverState = jest.fn();
    mockNavigate = jest.fn();
    mockTranslation.GetTranslation.mockImplementation((key: string) => key);
    mockTranslation.GetTranslationReplaced.mockImplementation(
      (key: string, val: string) => `${key}:${val}`
    );
    mockTranslation.GetTranslationsReplaced.mockImplementation(
      (key: string, params: unknown) => `${key}:${JSON.stringify(params)}`
    );
    mockGlobal.getALMAccount.mockResolvedValue({ gamificationLevels: LEVELS });
    mockGlobal.getALMConfig.mockReturnValue({ learnerMobileApp: false });
    mockGlobal.getALMObject.mockReturnValue({ navigateToLeaderboardPage: mockNavigate });
    mockGlobal.getWidgetConfig.mockReturnValue({});
    mockIsCustomPage.mockReturnValue(false);
    mockUseWidgetLayout.mockReturnValue({
      containerWidth: 400,
      widgetId: 'widget-123',
      sectionRef: { current: null },
    });
    mockUseInspect.mockReturnValue({
      isHovered: false,
      widgetContainerWidth: 400,
      widgetContainerHeight: 300,
      changeHoverState: mockChangeHoverState,
    });
    setup();
  });

  describe('competitor list trimming', () => {
    it('competitors_fiveWithoutCurrentUser_dropsLastAndAppendsCurrentUser', async () => {
      setup({ competitors: [rival(1), rival(2), rival(3), rival(4), rival(5)] });

      await renderBoard();

      expect(rowNames()).toEqual(['Rival1', 'Rival2', 'Rival3', 'Rival4', 'Me (lb.you)']);
    });

    it('competitors_fourWithoutCurrentUser_keepsAllAndAppendsCurrentUser', async () => {
      setup({ competitors: [rival(1), rival(2), rival(3), rival(4)] });

      await renderBoard();

      expect(rowNames()).toEqual(['Rival1', 'Rival2', 'Rival3', 'Rival4', 'Me (lb.you)']);
    });

    it('competitors_fiveIncludingCurrentUser_keepsListUntouched', async () => {
      setup({
        competitors: [rival(1), rival(2), { ...ME }, rival(4), rival(5)],
      });

      await renderBoard();

      expect(rowNames()).toEqual(['Rival1', 'Rival2', 'Me (lb.you)', 'Rival4', 'Rival5']);
    });
  });

  describe('current user row', () => {
    it('currentUserRow_hasYouSuffixAndBoldClass_otherRowsDoNot', async () => {
      setup({ competitors: [rival(1), { ...ME }] });

      await renderBoard();

      const meRow = document.querySelector('[data-automationid="ALMUserNameMe"]')!.parentElement!;
      const rivalRow = document.querySelector('[data-automationid="ALMUserNameRival1"]')!
        .parentElement!;
      expect(meRow.textContent).toContain('Me (lb.you)');
      expect(meRow.className).toContain('boldText');
      expect(rivalRow.textContent).not.toContain('lb.you');
      expect(rivalRow.className).not.toContain('boldText');
    });

    it('competitorRow_pointsCellShowsPointsAndAriaLabel', async () => {
      setup({ competitors: [rival(1, 77)] });

      await renderBoard();

      const points = document.querySelector('[data-automationid="ALMUserPointsRival1"]')!;
      expect(points.textContent).toBe('77');
      expect(points.getAttribute('aria-label')).toBe('lb.points:{"x":77},');
    });
  });

  describe('progress math', () => {
    it('firstTimeView_75pointsOf100_showsPercentWidthAndPointsAway', async () => {
      setup({ user: { ...ME, pointsEarned: 75 } });

      await renderBoard();

      const bar = document.querySelector('[data-automationid="alm_leaderboard_progressBar"]')!;
      expect(bar.getAttribute('aria-label')).toBe('progessPercent:75');
      expect((bar.firstElementChild as HTMLElement).style.width).toBe('75%');
      expect(
        screen.getByText('lb.noLevel.pointsAway:{"x":25,"level":"lb.bronze"}')
      ).toBeTruthy();
    });

    it('firstTimeView_zeroPoints_showsGetStartedNotKeepGoing', async () => {
      setup({ user: { ...ME, pointsEarned: 0 } });

      await renderBoard();

      expect(screen.getByText('lb.getStarted')).toBeTruthy();
      expect(screen.queryByText('lb.keepGoing')).toBeNull();
    });

    it('firstTimeView_somePoints_showsKeepGoingNotGetStarted', async () => {
      setup({ user: { ...ME, pointsEarned: 75 } });

      await renderBoard();

      expect(screen.getByText('lb.keepGoing')).toBeTruthy();
      expect(screen.queryByText('lb.getStarted')).toBeNull();
    });

    it.each([
      [150, 'lb.bronze', 'lb.silver', 50, 150, 'bronze-level'],
      [450, 'lb.silver', 'lb.gold', 75, 150, 'silver-level'],
      [700, 'lb.gold', 'lb.platinum', 70, 300, 'gold-level'],
    ])(
      'currentLevel_%ipoints_showsLevelNamesPercentAndPointsAway',
      async (points, prevStr, nextStr, percent, away, badge) => {
        setup({ user: { ...ME, pointsEarned: points } });

        await renderBoard();

        expect(document.querySelector('[data-automationid="ALMLevelText"]')!.textContent).toBe(
          prevStr
        );
        expect(screen.getByTestId(badge)).toBeTruthy();
        const bar = document.querySelector('[data-automationid="alm_leaderboard_progressBar"]')!;
        expect(bar.getAttribute('aria-label')).toBe(`progessPercent:${percent}`);
        expect((bar.firstElementChild as HTMLElement).style.width).toBe(
          `${(points / (points + away)) * 100}%`
        );
        expect(
          document
            .querySelector('[data-automationid="ALMPointsToNextLevelText"]')!
            .getAttribute('aria-label')
        ).toBe(`lb.points:{"x":${away}}lb.pointsAway${nextStr}`);
      }
    );

    it('currentLevel_exactlyAtBronzeThreshold_isBronzeNotFirstTime', async () => {
      setup({ user: { ...ME, pointsEarned: 100 } });

      await renderBoard();

      expect(screen.getByTestId('bronze-level')).toBeTruthy();
      expect(screen.queryByText('lb.keepGoing')).toBeNull();
      expect(screen.queryByText('lb.getStarted')).toBeNull();
    });

    it('currentLevel_justBelowPlatinum_stillShowsGoldLevelNotAllAchieved', async () => {
      setup({ user: { ...ME, pointsEarned: 999 } });

      await renderBoard();

      expect(document.querySelector('[data-automationid="ALMLevelText"]')!.textContent).toBe(
        'lb.gold'
      );
      expect(document.querySelector('[data-automationid="ALMAllLevelsAchievedText"]')).toBeNull();
    });

    it('allLevelsAchieved_exactlyAtPlatinumThreshold_showsAllAchievedWithPoints', async () => {
      setup({ user: { ...ME, pointsEarned: 1000 } });

      await renderBoard();

      expect(
        document.querySelector('[data-automationid="ALMAllLevelsAchievedText"]')!.textContent
      ).toBe('lb.allLevelsAchieved');
      expect(document.querySelector('[data-automationid="ALMAllLevelsAchievedTextBox"]')!.textContent)
        .toContain('1000');
      expect(document.querySelector('[aria-label="lb.yourPoints 1000"]')).not.toBeNull();
    });
  });

  describe('explore link disabling', () => {
    it('exploreButton_widgetAttributeDisableLinks_buttonHidden', async () => {
      await renderBoard({ widget: { id: 'w1', attributes: { disableLinks: true } } });

      expect(exploreButton()).toBeNull();
    });

    it('exploreButton_configDisableLeaderBoardWidgetLink_buttonHidden', async () => {
      setup({ widgetConfig: { disableLinks: false, disableLeaderBoardWidgetLink: true } });

      await renderBoard();

      expect(exploreButton()).toBeNull();
    });

    it('exploreButton_configDisableLinks_buttonHidden', async () => {
      setup({ widgetConfig: { disableLinks: true, disableLeaderBoardWidgetLink: false } });

      await renderBoard();

      expect(exploreButton()).toBeNull();
    });

    it('exploreButton_noLinkDisabledAnywhere_shownAndNavigatesOnClick', async () => {
      setup({ widgetConfig: { disableLinks: false, disableLeaderBoardWidgetLink: false } });

      await renderBoard();
      fireEvent.click(exploreButton()!);

      expect(mockNavigate).toHaveBeenCalledTimes(1);
    });

    it('exploreButton_widgetConfigMissing_buttonShown', async () => {
      setup({ widgetConfig: undefined });

      await renderBoard();

      expect(exploreButton()).not.toBeNull();
    });

    it('exploreButton_allCompetitorsZeroPoints_headerAndEmptyStateButtonsHidden', async () => {
      setup({ user: { ...ME, pointsEarned: 0 }, competitors: [rival(1, 0), { ...ME, pointsEarned: 0 }] });

      await renderBoard();

      expect(exploreButton()).toBeNull();
      expect(document.querySelector('[data-automationid="ALMExploreLeaderboardButton"]')).toBeNull();
    });
  });

  describe('widget wiring', () => {
    it('mount_setsSkipLinkHeadingOnWidgetAttributes', async () => {
      const widget = await renderBoard();

      expect(widget.attributes.heading).toBe('text.skipToLeaderboard');
    });

    it('hover_mouseEnterAndLeaveOnSection_callsChangeHoverStateEachTime', async () => {
      await renderBoard();
      const section = document.getElementById('widget-123')!;

      fireEvent.mouseEnter(section);
      expect(mockChangeHoverState).toHaveBeenCalledTimes(1);
      fireEvent.mouseLeave(section);
      expect(mockChangeHoverState).toHaveBeenCalledTimes(2);
    });
  });
});
