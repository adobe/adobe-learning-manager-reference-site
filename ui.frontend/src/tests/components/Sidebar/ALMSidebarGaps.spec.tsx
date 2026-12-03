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
import ALMSidebar, { ALMSidebarMenuItem } from '@components/Sidebar/ALMSidebar';

let mockPathname = '/';
const mockIconCalls: any[][] = [];
let mockSvg: string | null = '<svg data-testid="icon-svg"></svg>';

jest.mock('react-router-dom', () => ({
  useLocation: () => ({ pathname: mockPathname }),
}));

jest.mock('@utils/global', () => ({
  getALMObject: () => ({ navigateToCustomPage: () => {}, navigateToCatalogPage: () => {} }),
}));

jest.mock('@utils/template_icons_svg', () => ({
  getIconByName: (...args: any[]) => {
    mockIconCalls.push(args);
    return mockSvg;
  },
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
}));

jest.mock('@utils/icons/ChevronRightIcon', () => ({
  CHEVRON_RIGHT_ICON: () => <svg data-testid="chevron-right" />,
}));

const items: ALMSidebarMenuItem[] = [
  { id: 'home', label: 'Home', route: '/home', iconName: 'home-icon' },
  {
    id: 'learning',
    label: 'Learning',
    isSubmenu: true,
    iconName: 'learning-icon',
    subItems: [
      { id: 'courses', label: 'Courses', route: '/courses', iconName: 'courses-icon' },
      { id: 'paths', label: 'Paths', route: '/paths' },
    ],
  },
];

const menuItem = (label: string) => screen.getByRole('menuitem', { name: new RegExp(label) });

describe('ALMSidebar gaps', () => {
  beforeEach(() => {
    mockPathname = '/';
    mockIconCalls.length = 0;
    mockSvg = '<svg data-testid="icon-svg"></svg>';
  });

  describe('parent highlighting', () => {
    it('childRouteMatches_parentButtonGetsSelectedClass', () => {
      mockPathname = '/courses';
      render(<ALMSidebar menuItems={items} />);

      expect(menuItem('Learning').className.split(/\s+/)).toContain('menuLinkSelected');
    });

    it('noChildOrOwnRouteMatches_parentButtonNotSelected', () => {
      mockPathname = '/elsewhere';
      render(<ALMSidebar menuItems={items} />);

      expect(menuItem('Learning').className.split(/\s+/)).not.toContain('menuLinkSelected');
      expect(menuItem('Home').className.split(/\s+/)).not.toContain('menuLinkSelected');
    });

    it('ownRouteMatches_onlyThatItemSelected', () => {
      mockPathname = '/home';
      render(<ALMSidebar menuItems={items} />);

      expect(menuItem('Home').className.split(/\s+/)).toContain('menuLinkSelected');
      expect(menuItem('Learning').className.split(/\s+/)).not.toContain('menuLinkSelected');
    });

    it('childRouteMatches_parentIsSelectedButChildOfOtherRouteIsNot', () => {
      mockPathname = '/courses';
      render(<ALMSidebar menuItems={items} />);

      expect(menuItem('Courses').className.split(/\s+/)).toContain('submenuLinkSelected');
      expect(menuItem('Paths').className.split(/\s+/)).not.toContain('submenuLinkSelected');
    });
  });

  describe('submenu flyout positioning', () => {
    let rectSpy: jest.SpyInstance;

    beforeEach(() => {
      rectSpy = jest
        .spyOn(Element.prototype, 'getBoundingClientRect')
        .mockReturnValue({ top: 90, height: 30, bottom: 120, left: 0, right: 0, width: 0 } as DOMRect);
    });

    afterEach(() => {
      rectSpy.mockRestore();
    });

    it('beforeHover_submenuTopIsZero', () => {
      render(<ALMSidebar menuItems={items} />);

      const submenu = document.getElementById('submenu-learning') as HTMLElement;
      expect(submenu.style.top).toBe('0px');
    });

    it('hoverParent_positionsSubmenuAtOneThirdOfItemHeightBelowItsTop', () => {
      const { container } = render(<ALMSidebar menuItems={items} />);

      fireEvent.mouseEnter(menuItem('Learning').closest('li') as HTMLElement);

      const submenu = container.querySelector('#submenu-learning') as HTMLElement;
      expect(submenu.style.top).toBe('100px');
      expect(submenu.style.maxHeight).toBe('calc(100vh - 116px)');
    });

    it('hoverParent_resetsSubmenuScrollTopToZero', () => {
      render(<ALMSidebar menuItems={items} />);
      const submenu = document.getElementById('submenu-learning') as HTMLElement;
      const writes: number[] = [];
      Object.defineProperty(submenu, 'scrollTop', {
        configurable: true,
        get: () => 40,
        set: (v: number) => writes.push(v),
      });

      fireEvent.mouseEnter(menuItem('Learning').closest('li') as HTMLElement);

      expect(writes).toEqual([0]);
    });

    it('hoverNonSubmenuItem_doesNotMoveOrOpenAnySubmenu', () => {
      render(<ALMSidebar menuItems={items} />);

      fireEvent.mouseEnter(menuItem('Home').closest('li') as HTMLElement);

      const submenu = document.getElementById('submenu-learning') as HTMLElement;
      expect(submenu.style.top).toBe('0px');
      expect(submenu.className.split(/\s+/)).not.toContain('submenuVisible');
    });
  });

  describe('showIcons', () => {
    it('showIconsFalse_rendersNoIconsAndNeverLooksThemUp', () => {
      const { container } = render(<ALMSidebar menuItems={items} showIcons={false} />);

      expect(container.querySelector('[data-testid="icon-svg"]')).toBeNull();
      expect(container.querySelector('.menuIcon')).toBeNull();
      expect(container.querySelector('.submenuIcon')).toBeNull();
      expect(mockIconCalls).toEqual([]);
      expect(screen.getByText('Home')).not.toBeNull();
    });

    it('showIconsDefault_rendersIconPerItemWithIconName', () => {
      const { container } = render(<ALMSidebar menuItems={items} />);

      expect(container.querySelectorAll('.menuIcon [data-testid="icon-svg"]')).toHaveLength(2);
      expect(container.querySelectorAll('.submenuIcon [data-testid="icon-svg"]')).toHaveLength(1);
    });

    it('itemWithoutIconName_rendersNoIconSlot', () => {
      const { container } = render(
        <ALMSidebar menuItems={[{ id: 'x', label: 'Plain', route: '/x' }]} />
      );

      expect(container.querySelector('.menuIcon')).toBeNull();
      expect(mockIconCalls).toEqual([]);
    });

    it('iconLookupReturnsEmpty_iconSlotIsEmpty', () => {
      mockSvg = '';

      const { container } = render(<ALMSidebar menuItems={items} />);

      expect(container.querySelector('[data-testid="icon-svg"]')).toBeNull();
      const slot = container.querySelector('.menuIcon') as HTMLElement;
      expect(slot.innerHTML).toBe('');
    });

    it('activeItem_iconLookedUpWithSelectedFlagTrue', () => {
      mockPathname = '/home';

      render(<ALMSidebar menuItems={[items[0]]} />);

      expect(mockIconCalls).toContainEqual(['home-icon', true]);
      expect(mockIconCalls).not.toContainEqual(['home-icon', false]);
    });

    it('inactiveItem_iconLookedUpWithSelectedFlagFalse', () => {
      render(<ALMSidebar menuItems={[items[0]]} />);

      expect(mockIconCalls).toContainEqual(['home-icon', false]);
      expect(mockIconCalls).not.toContainEqual(['home-icon', true]);
    });
  });
});
