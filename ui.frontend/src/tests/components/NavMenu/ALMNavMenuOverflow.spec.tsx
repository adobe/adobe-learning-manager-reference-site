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
const mockNavigateToCatalogPage = jest.fn();
const mockNavigateToCustomPage = jest.fn();
const mockGetALMObject = jest.fn();
const mockGetIconByName = jest.fn();
const mockObserve = jest.fn();
const mockDisconnect = jest.fn();
const mockResizeCallbacks: Array<() => void> = [];

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useLocation: jest.fn(),
}));

jest.mock('@utils/global', () => ({
  getALMObject: () => mockGetALMObject(),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
}));

jest.mock('@utils/template_icons_svg', () => ({
  getIconByName: (name: string, isSelected: boolean) => mockGetIconByName(name, isSelected),
}));

jest.mock('../../../almLib/utils/icons/MoreIcon', () => ({
  MORE_ICON: () => <svg data-testid="more-icon" />,
}));
jest.mock('../../../almLib/utils/icons/ChevronDownIcon', () => ({
  CHEVRON_DOWN_ICON: () => <svg data-testid="chevron-down" />,
}));

(global as any).ResizeObserver = class ResizeObserver {
  constructor(cb: () => void) {
    mockResizeCallbacks.push(cb);
  }
  observe = mockObserve;
  unobserve = jest.fn();
  disconnect = mockDisconnect;
};

import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter, useLocation } from 'react-router-dom';
import '@testing-library/jest-dom';
import ALMNavMenu, { ALMNavMenuItem } from '@components/NavMenu/ALMNavMenu';

const mockUseLocation = useLocation as jest.MockedFunction<typeof useLocation>;
const baseLocation = { pathname: '/home', search: '', hash: '', state: null };

// Estimated widths (showIcons=true): Alpha 94, Bravo 94, Gamma 126, Delta 146 => total with gaps 520.
const items: ALMNavMenuItem[] = [
  { id: 'alpha', label: 'Alpha Item', route: '/home' },
  { id: 'bravo', label: 'Bravo Item', route: '/catalog' },
  { id: 'gamma', label: 'Gamma Item', pageId: 'page789', iconName: 'gamma' },
  {
    id: 'delta',
    label: 'Delta Menu',
    isSubmenu: true,
    iconName: 'delta',
    subItems: [
      { id: 'delta-one', label: 'Delta One', route: '/catalog', iconName: 'd1' },
      { id: 'delta-two', label: 'Delta Two', pageId: 'page:42' },
    ],
  },
];

const sixItems: ALMNavMenuItem[] = Array.from({ length: 6 }, (_, i) => ({
  id: `s${i}`,
  label: `Sixth Item${i}`,
  route: `/r${i}`,
}));

let navWidth = 400;
let parentWidth = 400;
let wrapperRect = { top: 100, left: 300, right: 500, bottom: 130 };
const originalInnerWidth = window.innerWidth;

const setInnerWidth = (value: number) =>
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value });

const renderNav = (
  props: Partial<React.ComponentProps<typeof ALMNavMenu>> = {},
  menuItems: ALMNavMenuItem[] = items
) =>
  render(
    <BrowserRouter>
      <ALMNavMenu menuItems={menuItems} layout="belowHeader" {...props} />
    </BrowserRouter>
  );

const settle = () => act(() => void jest.advanceTimersByTime(300));

const visibleLabels = () =>
  Array.from(document.querySelectorAll('nav > ul > li > button:not([aria-label])')).map(
    b => b.textContent
  );

const moreLi = () => screen.getByLabelText('alm.menu.items.more').closest('li')!;
const openMore = () => fireEvent.mouseEnter(moreLi());
const overflowMenu = () => document.querySelector('div[role="menu"]') as HTMLElement | null;

describe('ALMNavMenu — responsive overflow', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockResizeCallbacks.length = 0;
    navWidth = 400;
    parentWidth = 400;
    wrapperRect = { top: 100, left: 300, right: 500, bottom: 130 };
    setInnerWidth(1024);
    mockUseLocation.mockReturnValue(baseLocation as any);
    mockGetIconByName.mockReturnValue('<svg></svg>');
    mockGetALMObject.mockReturnValue({
      navigateToCatalogPage: mockNavigateToCatalogPage,
      navigateToCustomPage: mockNavigateToCustomPage,
    });
    jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement
    ) {
      return this.tagName === 'NAV' ? navWidth : parentWidth;
    });
    jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement
    ) {
      const cls = String(this.className);
      if (cls.includes('moreButton')) {
        return { top: 20, left: 300, right: 380, bottom: 60, width: 80, height: 40 } as DOMRect;
      }
      return { ...wrapperRect, width: 200, height: 30 } as DOMRect;
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    setInnerWidth(originalInnerWidth);
  });

  describe('visible-count calculation', () => {
    it('shows every item and no More button before the deferred calculation runs', () => {
      renderNav();
      expect(visibleLabels()).toEqual(['Alpha Item', 'Bravo Item', 'Gamma Item', 'Delta Menu']);
      expect(screen.queryByLabelText('alm.menu.items.more')).toBeNull();
    });

    it('does not calculate before the 100ms delay has elapsed', () => {
      renderNav();
      act(() => void jest.advanceTimersByTime(99));
      expect(screen.queryByLabelText('alm.menu.items.more')).toBeNull();
    });

    it('moves the items that do not fit into the More button (width 400 fits two)', () => {
      renderNav();
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item', 'Bravo Item']);
      expect(screen.getByLabelText('alm.menu.items.more')).toHaveTextContent('alm.menu.items.more');
    });

    it('shows all items and no More button when the total exactly fits (width - 20 == total)', () => {
      navWidth = 540;
      renderNav();
      settle();
      expect(screen.queryByLabelText('alm.menu.items.more')).toBeNull();
      expect(visibleLabels()).toHaveLength(4);
    });

    it('overflows one pixel below the exact-fit width, keeping three items visible', () => {
      navWidth = 539;
      renderNav();
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item', 'Bravo Item', 'Gamma Item']);
    });

    it('stops at the first item that does not fit even if a later, narrower item would fit', () => {
      const mixed: ALMNavMenuItem[] = [
        { id: 'a', label: 'Alpha Item', route: '/a' },
        { id: 'b', label: 'B'.repeat(20), route: '/b' },
        { id: 'c', label: 'Cc', route: '/c' },
      ];
      navWidth = 300;
      renderNav({}, mixed);
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item']);
    });

    it('applies the calculation on the animation frame after the delay, not synchronously in the timer', () => {
      renderNav();
      act(() => void jest.advanceTimersByTime(100));
      expect(screen.queryByLabelText('alm.menu.items.more')).toBeNull();
      act(() => void jest.advanceTimersByTime(16));
      expect(screen.getByLabelText('alm.menu.items.more')).toBeTruthy();
    });

    it('keeps an item whose cumulative width exactly equals the available width', () => {
      navWidth = 308;
      renderNav();
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item', 'Bravo Item']);
    });

    it('drops an item whose cumulative width exceeds the available width by one', () => {
      navWidth = 307;
      renderNav();
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item']);
    });

    it('always keeps at least one visible item even when nothing fits', () => {
      navWidth = 60;
      renderNav();
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item']);
    });

    it('falls back to at most four visible items when the container is narrower than 50px', () => {
      navWidth = 49;
      renderNav({}, sixItems);
      settle();
      expect(visibleLabels()).toHaveLength(4);
    });

    it('runs the real fit calculation at exactly 50px', () => {
      navWidth = 50;
      renderNav({}, sixItems);
      settle();
      expect(visibleLabels()).toHaveLength(1);
    });

    it('accounts for icon width and chevron width in item estimates (showIcons toggle recalculates)', () => {
      navWidth = 480;
      const { rerender } = renderNav({ showIcons: true });
      settle();
      expect(visibleLabels()).toHaveLength(3);
      rerender(
        <BrowserRouter>
          <ALMNavMenu menuItems={items} layout="belowHeader" showIcons={false} />
        </BrowserRouter>
      );
      settle();
      expect(visibleLabels()).toHaveLength(4);
      expect(screen.queryByLabelText('alm.menu.items.more')).toBeNull();
    });

    it('caps the estimated label width at 118px for very long labels', () => {
      const longItems: ALMNavMenuItem[] = [
        { id: 'a', label: 'A'.repeat(40), route: '/a' },
        { id: 'b', label: 'B'.repeat(40), route: '/b' },
      ];
      // each estimates 24 + 118 = 142; total 142 + 20 + 142 = 304 -> fits at 324
      navWidth = 324;
      renderNav({}, longItems);
      settle();
      expect(screen.queryByLabelText('alm.menu.items.more')).toBeNull();
    });

    it('belowHeader layout uses only the nav width and ignores the parent width', () => {
      navWidth = 400;
      parentWidth = 2000;
      renderNav();
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item', 'Bravo Item']);
    });

    it('insideHeader layout uses the larger of nav and parent width', () => {
      navWidth = 0;
      parentWidth = 400;
      renderNav({ layout: 'insideHeader' });
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item', 'Bravo Item']);
    });

    it('insideHeader falls back to window width minus 800 when the container is under 100px', () => {
      navWidth = 0;
      parentWidth = 0;
      setInnerWidth(1200);
      renderNav({ layout: 'insideHeader' });
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item', 'Bravo Item']);
    });

    it('insideHeader does not use the window fallback when the window-based width is not above 200', () => {
      navWidth = 0;
      parentWidth = 0;
      setInnerWidth(1000);
      renderNav({ layout: 'insideHeader' });
      settle();
      // container stays 0 (<50) => four-item fallback, so all four items stay visible
      expect(visibleLabels()).toHaveLength(4);
      expect(screen.queryByLabelText('alm.menu.items.more')).toBeNull();
    });

    it('insideHeader keeps a container of 100px or more instead of using the window fallback', () => {
      navWidth = 100;
      parentWidth = 100;
      setInnerWidth(1200);
      renderNav({ layout: 'insideHeader' });
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item']);
    });

    it('insideHeader uses the window fallback for a container of 99px', () => {
      navWidth = 99;
      parentWidth = 99;
      setInnerWidth(1200);
      renderNav({ layout: 'insideHeader' });
      settle();
      expect(visibleLabels()).toEqual(['Alpha Item', 'Bravo Item']);
    });

    it('observes the nav element and recalculates when the ResizeObserver fires', () => {
      navWidth = 540;
      renderNav();
      settle();
      expect(mockObserve).toHaveBeenCalledWith(screen.getByRole('navigation'));
      expect(screen.queryByLabelText('alm.menu.items.more')).toBeNull();

      navWidth = 400;
      act(() => {
        mockResizeCallbacks[0]();
        jest.advanceTimersByTime(100);
      });
      expect(visibleLabels()).toEqual(['Alpha Item', 'Bravo Item']);
    });

    it('does not apply a pending calculation after unmount', () => {
      const { unmount } = renderNav();
      unmount();
      expect(() => act(() => void jest.advanceTimersByTime(300))).not.toThrow();
      expect(mockDisconnect).toHaveBeenCalled();
    });
  });

  describe('More dropdown', () => {
    const renderOverflowed = () => {
      renderNav();
      settle();
    };

    it('renders the More button collapsed with menu semantics', () => {
      renderOverflowed();
      const button = screen.getByLabelText('alm.menu.items.more');
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.getAttribute('aria-haspopup')).toBe('menu');
      expect(button.className).not.toContain('moreButtonOpen');
      expect(overflowMenu()).toBeNull();
    });

    it('opens the dropdown on hover, listing only the overflow items positioned under the button', () => {
      renderOverflowed();
      openMore();
      const menu = overflowMenu()!;
      const button = screen.getByLabelText('alm.menu.items.more');
      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect(button.className).toContain('moreButtonOpen');
      expect(menu.style.top).toBe('60px');
      expect(menu.style.left).toBe('300px');
      expect(
        Array.from(menu.querySelectorAll('button[role="menuitem"]')).map(b => b.getAttribute('title'))
      ).toEqual(['Gamma Item', 'Delta Menu']);
    });

    it('closes the dropdown when the pointer leaves the More item', () => {
      renderOverflowed();
      openMore();
      fireEvent.mouseLeave(moreLi(), { relatedTarget: document.body });
      expect(overflowMenu()).toBeNull();
      expect(screen.getByLabelText('alm.menu.items.more').getAttribute('aria-expanded')).toBe('false');
    });

    it('closes the open nested submenu when the pointer leaves the More item', () => {
      renderOverflowed();
      openMore();
      fireEvent.mouseEnter(screen.getByTitle('Delta Menu').closest('div')!);
      expect(screen.getByText('Delta One')).toBeTruthy();
      fireEvent.mouseLeave(moreLi(), { relatedTarget: document.body });
      openMore();
      expect(screen.queryByText('Delta One')).toBeNull();
    });

    it('keeps the dropdown open when the pointer moves from the dropdown back to the More button', () => {
      renderOverflowed();
      openMore();
      fireEvent.mouseLeave(overflowMenu()!, {
        relatedTarget: screen.getByLabelText('alm.menu.items.more'),
      });
      expect(overflowMenu()).not.toBeNull();
    });

    it('closes the dropdown when the pointer leaves it for an unrelated element', () => {
      renderOverflowed();
      openMore();
      fireEvent.mouseLeave(overflowMenu()!, { relatedTarget: document.body });
      expect(overflowMenu()).toBeNull();
    });

    it('closes the dropdown (and nested submenu) when mousedown happens outside it', () => {
      renderOverflowed();
      openMore();
      fireEvent.mouseEnter(screen.getByTitle('Delta Menu').closest('div')!);
      expect(screen.getByText('Delta One')).toBeTruthy();
      fireEvent.mouseDown(document.body);
      expect(overflowMenu()).toBeNull();
      openMore();
      expect(overflowMenu()).not.toBeNull();
      expect(screen.queryByText('Delta One')).toBeNull();
    });

    it('keeps the dropdown open when mousedown happens inside it', () => {
      renderOverflowed();
      openMore();
      fireEvent.mouseDown(screen.getByTitle('Gamma Item'));
      expect(overflowMenu()).not.toBeNull();
    });

    it('keeps the dropdown open when mousedown happens on the More button', () => {
      renderOverflowed();
      openMore();
      fireEvent.mouseDown(screen.getByLabelText('alm.menu.items.more'));
      expect(overflowMenu()).not.toBeNull();
    });

    it('ignores mousedown when the dropdown is closed', () => {
      renderOverflowed();
      expect(() => fireEvent.mouseDown(document.body)).not.toThrow();
      expect(overflowMenu()).toBeNull();
    });

    it('navigates to the custom page and closes the dropdown when a pageId overflow item is clicked', () => {
      renderOverflowed();
      openMore();
      userEvent.click(screen.getByTitle('Gamma Item'));
      expect(mockNavigateToCustomPage).toHaveBeenCalledWith('page789');
      expect(mockNavigateToCustomPage).toHaveBeenCalledTimes(1);
      expect(overflowMenu()).toBeNull();
    });

    it('does not navigate or close when the submenu parent in the dropdown is clicked', () => {
      renderOverflowed();
      openMore();
      userEvent.click(screen.getByTitle('Delta Menu'));
      expect(mockNavigateToCustomPage).not.toHaveBeenCalled();
      expect(mockNavigateToCatalogPage).not.toHaveBeenCalled();
      expect(overflowMenu()).not.toBeNull();
    });

    it('marks an active overflow item with dropdownItemSelected, aria-current and a selected icon', () => {
      mockUseLocation.mockReturnValue({ ...baseLocation, pathname: '/page/789' } as any);
      renderOverflowed();
      mockGetIconByName.mockClear();
      openMore();
      const gamma = screen.getByTitle('Gamma Item');
      expect(gamma.className).toContain('dropdownItemSelected');
      expect(gamma.getAttribute('aria-current')).toBe('page');
      expect(mockGetIconByName).toHaveBeenCalledWith('gamma', true);
      const delta = screen.getByTitle('Delta Menu');
      expect(delta.className).not.toContain('dropdownItemSelected');
      expect(delta.getAttribute('aria-current')).toBeNull();
    });

    it('renders an unselected icon for an inactive overflow item', () => {
      renderOverflowed();
      mockGetIconByName.mockClear();
      openMore();
      expect(mockGetIconByName).toHaveBeenCalledWith('gamma', false);
      expect(mockGetIconByName).not.toHaveBeenCalledWith('gamma', true);
    });

    it('renders no icons in the dropdown when showIcons is false', () => {
      navWidth = 400;
      renderNav({ showIcons: false });
      settle();
      openMore();
      expect(mockGetIconByName).not.toHaveBeenCalled();
    });

    it('shows a chevron and menu semantics on an overflow submenu parent only', () => {
      renderOverflowed();
      openMore();
      const delta = screen.getByTitle('Delta Menu');
      const gamma = screen.getByTitle('Gamma Item');
      expect(delta.getAttribute('aria-haspopup')).toBe('menu');
      expect(delta.getAttribute('aria-expanded')).toBe('false');
      expect(delta.querySelector('[data-testid="chevron-down"]')).not.toBeNull();
      expect(gamma.getAttribute('aria-haspopup')).toBeNull();
      expect(gamma.getAttribute('aria-expanded')).toBeNull();
      expect(gamma.querySelector('[data-testid="chevron-down"]')).toBeNull();
    });

    it('marks the overflow submenu parent active when one of its sub items matches the route', () => {
      mockUseLocation.mockReturnValue({ ...baseLocation, pathname: '/catalog' } as any);
      renderOverflowed();
      openMore();
      expect(screen.getByTitle('Delta Menu').className).toContain('dropdownItemSelected');
    });
  });

  describe('nested submenu inside the More dropdown', () => {
    const openNested = () => {
      renderNav();
      settle();
      openMore();
      fireEvent.mouseEnter(screen.getByTitle('Delta Menu').closest('div')!);
    };

    it('opens to the right of the hovered item when there is room', () => {
      openNested();
      const nested = screen.getByText('Delta One').closest('div')!;
      expect(nested.style.position).toBe('fixed');
      expect(nested.style.top).toBe('100px');
      expect(nested.style.left).toBe('498px');
      expect(nested.style.zIndex).toBe('10001');
      expect(screen.getByTitle('Delta Menu').getAttribute('aria-expanded')).toBe('true');
    });

    it('opens to the left when it would overflow the right edge of the viewport', () => {
      wrapperRect = { top: 100, left: 700, right: 900, bottom: 130 };
      openNested();
      expect(screen.getByText('Delta One').closest('div')!.style.left).toBe('500px');
    });

    it('opens to the right when the item ends exactly where the submenu just fits', () => {
      wrapperRect = { top: 100, left: 600, right: 824, bottom: 130 };
      openNested();
      expect(screen.getByText('Delta One').closest('div')!.style.left).toBe('822px');
    });

    it('opens to the left when the submenu overflows the viewport by one pixel', () => {
      wrapperRect = { top: 100, left: 600, right: 825, bottom: 130 };
      openNested();
      expect(screen.getByText('Delta One').closest('div')!.style.left).toBe('400px');
    });

    it('lists the sub items as menu items', () => {
      openNested();
      const nested = screen.getByText('Delta One').closest('div')!;
      expect(
        Array.from(nested.querySelectorAll('button')).map(b => [b.getAttribute('title'), b.getAttribute('role')])
      ).toEqual([
        ['Delta One', 'menuitem'],
        ['Delta Two', 'menuitem'],
      ]);
    });

    it('keeps the nested submenu open when the already-hovered parent item is clicked', () => {
      openNested();
      userEvent.click(screen.getByTitle('Delta Menu'));
      expect(screen.getByText('Delta One')).toBeTruthy();
      expect(mockNavigateToCatalogPage).not.toHaveBeenCalled();
    });

    it('closes the nested submenu when hovering an overflow item without sub items', () => {
      openNested();
      fireEvent.mouseEnter(screen.getByTitle('Gamma Item').closest('div')!);
      expect(screen.queryByText('Delta One')).toBeNull();
      expect(screen.getByTitle('Delta Menu').getAttribute('aria-expanded')).toBe('false');
    });

    it('navigates to the catalog and closes both menus when a catalog sub item is clicked', () => {
      openNested();
      userEvent.click(screen.getByText('Delta One'));
      expect(mockNavigateToCatalogPage).toHaveBeenCalledTimes(1);
      expect(overflowMenu()).toBeNull();
    });

    it('navigates to the custom page with the sub item pageId when clicked', () => {
      openNested();
      userEvent.click(screen.getByText('Delta Two'));
      expect(mockNavigateToCustomPage).toHaveBeenCalledWith('page:42');
      expect(overflowMenu()).toBeNull();
    });

    it('highlights the sub item whose route matches and renders its selected icon', () => {
      mockUseLocation.mockReturnValue({ ...baseLocation, pathname: '/catalog' } as any);
      openNested();
      expect(screen.getByTitle('Delta One').className).toContain('dropdownItemSelected');
      expect(screen.getByTitle('Delta Two').className).not.toContain('dropdownItemSelected');
      expect(mockGetIconByName).toHaveBeenCalledWith('d1', true);
    });

    it('renders an unselected icon for a non-matching sub item', () => {
      openNested();
      expect(mockGetIconByName).toHaveBeenCalledWith('d1', false);
      expect(mockGetIconByName).not.toHaveBeenCalledWith('d1', true);
    });

    it('does not render sub item icons when showIcons is false', () => {
      renderNav({ showIcons: false });
      settle();
      openMore();
      fireEvent.mouseEnter(screen.getByTitle('Delta Menu').closest('div')!);
      expect(screen.getByText('Delta One')).toBeTruthy();
      expect(mockGetIconByName).not.toHaveBeenCalled();
    });

    // KNOWN PRODUCTION BUG: isItemActive(subItem) strips 'page' (not 'page:') from 'page:42',
    // yielding ':42', so a pageId sub item can never get its own selected highlight.
    it.skip('highlights a pageId sub item (and its selected icon) when the path is /page/<id> [intended behavior]', () => {
      mockUseLocation.mockReturnValue({ ...baseLocation, pathname: '/page/42' } as any);
      openNested();
      expect(screen.getByTitle('Delta Two').className).toContain('dropdownItemSelected');
    });
  });

  describe('top-level submenu', () => {
    // KNOWN PRODUCTION BUG (same root cause): the visible-nav submenu cannot highlight a pageId sub item.
    it.skip('highlights a pageId sub item in the visible submenu when the path is /page/<id> [intended behavior]', () => {
      mockUseLocation.mockReturnValue({ ...baseLocation, pathname: '/page/42' } as any);
      navWidth = 2000;
      renderNav();
      settle();
      fireEvent.mouseEnter(screen.getByText('Delta Menu').closest('li')!);
      expect(screen.getByTitle('Delta Two').className).toContain('dropdownItemSelected');
    });

    it('currently does NOT highlight a pageId sub item while the parent is active (documents the bug)', () => {
      mockUseLocation.mockReturnValue({ ...baseLocation, pathname: '/page/42' } as any);
      navWidth = 2000;
      renderNav();
      settle();
      expect(screen.getByText('Delta Menu').closest('button')!.className).toContain('navItemSelected');
      fireEvent.mouseEnter(screen.getByText('Delta Menu').closest('li')!);
      expect(screen.getByTitle('Delta Two').className).not.toContain('dropdownItemSelected');
    });
  });

  describe('top-level submenu hover', () => {
    const deltaLi = () => screen.getByText('Delta Menu').closest('li')!;
    const submenu = () => document.querySelector('[class*="submenuDropdown"]') as HTMLElement | null;
    const renderWide = () => {
      navWidth = 2000;
      renderNav();
      settle();
    };

    it('hovering opens the submenu listing its sub items, leaving closes it', () => {
      renderWide();
      expect(submenu()).toBeNull();

      fireEvent.mouseEnter(deltaLi());
      expect(screen.getByTitle('Delta One')).toBeInTheDocument();
      expect(screen.getByTitle('Delta Two')).toBeInTheDocument();
      expect(screen.getByText('Delta Menu').closest('button')).toHaveAttribute('aria-expanded', 'true');

      fireEvent.mouseLeave(deltaLi());
      expect(submenu()).toBeNull();
      expect(screen.getByText('Delta Menu').closest('button')).toHaveAttribute('aria-expanded', 'false');
    });

    it('opens to the right when the 200px submenu ends exactly at the viewport edge', () => {
      renderWide();
      wrapperRect = { top: 0, left: 1024 - 200, right: 1024, bottom: 30 };

      fireEvent.mouseEnter(deltaLi());

      expect(submenu()!.className).not.toContain('submenuDropdownLeft');
    });

    it('opens to the left when the submenu would overflow the viewport by one pixel', () => {
      renderWide();
      wrapperRect = { top: 0, left: 1024 - 200 + 1, right: 1024, bottom: 30 };

      fireEvent.mouseEnter(deltaLi());

      expect(submenu()!.className).toContain('submenuDropdownLeft');
    });

    it('opens to the right when there is plenty of room', () => {
      renderWide();
      wrapperRect = { top: 0, left: 100, right: 300, bottom: 30 };

      fireEvent.mouseEnter(deltaLi());

      expect(submenu()!.className).not.toContain('submenuDropdownLeft');
    });

    it('clicking a catalog sub item navigates to the catalog and closes the submenu', () => {
      renderWide();
      fireEvent.mouseEnter(deltaLi());

      fireEvent.click(screen.getByTitle('Delta One'));

      expect(mockNavigateToCatalogPage).toHaveBeenCalledTimes(1);
      expect(submenu()).toBeNull();
    });

    it('clicking the submenu parent itself does not navigate', () => {
      renderWide();
      fireEvent.mouseEnter(deltaLi());

      fireEvent.click(screen.getByText('Delta Menu').closest('button')!);

      expect(mockNavigateToCatalogPage).not.toHaveBeenCalled();
      expect(mockNavigateToCustomPage).not.toHaveBeenCalled();
    });
  });

  describe('cleanup', () => {
    it('unmounting before the 100ms delay never schedules the animation frame', () => {
      const raf = jest.spyOn(window, 'requestAnimationFrame');
      const { unmount } = renderNav();

      act(() => unmount());
      act(() => void jest.advanceTimersByTime(300));

      expect(raf).not.toHaveBeenCalled();
    });

    it('a second resize notification cancels the previous pending animation frame', () => {
      renderNav();
      settle();
      const cancel = jest.spyOn(window, 'cancelAnimationFrame');
      const raf = jest.spyOn(window, 'requestAnimationFrame');

      act(() => {
        mockResizeCallbacks[0]();
      });

      expect(cancel).toHaveBeenCalledTimes(1);
      expect(raf).toHaveBeenCalledTimes(1);
    });

    it('unmounting removes the same mousedown listener that was added to the document', () => {
      const add = jest.spyOn(document, 'addEventListener');
      const remove = jest.spyOn(document, 'removeEventListener');
      const { unmount } = renderNav();
      const added = add.mock.calls.filter(c => c[0] === 'mousedown').pop()![1];

      act(() => unmount());

      expect(remove).toHaveBeenCalledWith('mousedown', added);
    });
  });
});
