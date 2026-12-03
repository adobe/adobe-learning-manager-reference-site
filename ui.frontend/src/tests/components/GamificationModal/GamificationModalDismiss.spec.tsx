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
const mockNavigateToLeaderboardPage = jest.fn();
const mockModalThemeArgs: any[] = [];
let mockConfig: any;

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationReplaced: (_key: string, value: string) => `earned ${value}`,
}));

jest.mock('@utils/global', () => {
  const { lightTheme } = jest.requireActual('@adobe/react-spectrum');
  return {
    getALMObject: () => ({ navigateToLeaderboardPage: mockNavigateToLeaderboardPage }),
    getALMConfig: () => mockConfig,
    getModalTheme: (name: any) => {
      mockModalThemeArgs.push(name);
      return lightTheme;
    },
  };
});

import { render, screen, fireEvent } from '@testing-library/react';
import GamificationModal from '@components/GamificationModal/GamificationModal';

const mockClose = jest.fn();

const renderModal = () =>
  render(<GamificationModal awardedPoints={10} closeGamificationModal={mockClose} />);

describe('GamificationModal dismissal and config fallbacks', () => {
  beforeEach(() => {
    mockModalThemeArgs.length = 0;
    mockConfig = {
      themeData: { name: 'dark' },
      widgetConfig: { disableLeaderBoardWidgetLink: false },
    };
  });

  it('escapeKey_dialogOpen_callsCloseGamificationModalOnce', () => {
    renderModal();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  it('backdropClick_dialogDismissable_callsCloseGamificationModalOnce', () => {
    renderModal();

    const underlay = screen.getByTestId('underlay');
    fireEvent.mouseDown(underlay);
    fireEvent.mouseUp(underlay);
    fireEvent.click(underlay);

    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  it('render_themeDataPresent_passesThemeNameToGetModalTheme', () => {
    renderModal();

    expect(mockModalThemeArgs).toContain('dark');
  });

  it('render_noThemeData_rendersWithUndefinedThemeName', () => {
    mockConfig = { widgetConfig: { disableLeaderBoardWidgetLink: false } };

    renderModal();

    expect(screen.getByText('10')).not.toBeNull();
    expect(mockModalThemeArgs.length).toBeGreaterThan(0);
    expect(mockModalThemeArgs.every(arg => arg === undefined)).toBe(true);
  });

  it('render_noWidgetConfig_showsLeaderboardLinkByDefault', () => {
    mockConfig = { themeData: { name: 'dark' } };

    renderModal();

    expect(screen.getByText('gamification.text.leaderboard').closest('a')).not.toBeNull();
    expect(screen.getByText('alm.instance.view')).not.toBeNull();
  });
});
