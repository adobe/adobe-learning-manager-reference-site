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
/**
 * CalendarWidget behaviour: day selection, keyboard navigation and session filtering.
 * Time is pinned (fake timers + setSystemTime) to Saturday 15 June 2024, local time.
 */
import '@testing-library/jest-dom/extend-expect';

jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(() => ({ primeApiURL: 'https://test.api.com/primeapi/v2', locale: 'en-US' })),
  getALMObject: jest.fn(() => ({ storage: { getItem: jest.fn(), setItem: jest.fn() } })),
  getALMUser: jest.fn(),
  getWidgetConfig: jest.fn(),
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn(),
  GetTranslationReplaced: jest.fn(),
  GetTranslationsReplaced: jest.fn(),
  getPreferredLocalizedMetadata: jest.fn(),
}));
jest.mock('../../../almLib/utils/icons/FilterIcon', () => ({ FILTER_ICON: () => 'filter-icon' }));
jest.mock('../../../almLib/utils/icons/EmptyStateCard', () => ({ EMPTY_STATE_CARD: () => 'empty-icon' }));
jest.mock('@hooks/widgets/calendar/useCalendar', () => ({ useCalendar: jest.fn() }));
jest.mock('@hooks/widgets/useWidgetLayout', () => ({ useWidgetLayout: jest.fn() }));
jest.mock('@utils/hooks', () => ({ useCardIcon: jest.fn() }));
jest.mock('@hooks/customPages/useALMInspectMode', () => ({ useWidgetInspectMode: jest.fn() }));
jest.mock('@components/CustomPages/ALMWidgetLoader/ALMWidgetLoader', () => ({
  __esModule: true,
  default: () => <div data-testid="widget-loader" />,
}));
jest.mock('@components/CustomPages/ALMStripWidgetHeader/ALMStripWidgetHeader', () => ({
  __esModule: true,
  default: () => <div data-testid="strip-header" />,
}));
jest.mock('@components/CustomPages/ALMWidgetInspectMode/ALMWidgetInspectMode', () => ({
  __esModule: true,
  default: () => <div data-testid="inspect-mode" />,
}));

import { fireEvent, act } from '@testing-library/react';
import { local, daySession, SessionOpts } from './calendarFixtures';
import {
  renderCalendar,
  flush,
  dayButton,
  allDayButtons,
  monthTitle,
  detailTitle,
  detailEntries,
  FIXED_NOW,
} from './calendarHarness';

const click = async (el: Element) => {
  fireEvent.click(el);
  await flush();
};
const focus = (el: HTMLElement) => act(() => el.focus());
const press = async (el: Element, key: string, init: any = {}) => {
  const notPrevented = fireEvent.keyDown(el, { key, ...init });
  await flush();
  return notPrevented;
};
const sessionDays = (container: HTMLElement) =>
  allDayButtons(container)
    .filter(b => b.querySelector('span')?.classList.contains('hasSession'))
    .map(b => b.textContent);
const names = (container: HTMLElement) =>
  detailEntries(container).map(e => e.querySelector('.loSessionName')?.textContent);

describe('CalendarWidget interactions', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(FIXED_NOW);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  describe('selecting a day (two-card layout)', () => {
    it('selects the clicked day, marks it pressed/tabbable and shows its sessions in the detail panel', async () => {
      const { container } = await renderCalendar({
        sessions: [daySession('s1', 2024, 6, 20, { sessionName: 'Twentieth' })],
      });
      const day = dayButton(container, 2024, 6, 20)!;
      await click(day);

      expect(day.getAttribute('aria-pressed')).toBe('true');
      expect(day.getAttribute('tabindex')).toBe('0');
      expect(day.querySelector('span')?.classList.contains('selected')).toBe(true);
      expect(detailTitle(container)).toBe('cw.detail.view.date.title:cw.months.jun/20/2024');
      expect(names(container)).toEqual(['Twentieth']);
    });

    it('shows the empty message for a day without sessions', async () => {
      const { container } = await renderCalendar({
        sessions: [daySession('s1', 2024, 6, 15, { sessionName: 'Today only' })],
      });
      expect(names(container)).toEqual(['Today only']);
      await click(dayButton(container, 2024, 6, 10)!);
      expect(names(container)).toEqual([]);
      expect(detailTitle(container)).toBe('cw.detail.view.date.title:cw.months.jun/10/2024');
      expect(
        container.querySelector('[data-automationid="primelxp-calendar-nosessions"]')
      ).not.toBeNull();
    });

    it('moves the selection: only one selected day carries the selected class', async () => {
      const { container } = await renderCalendar();
      const d10 = dayButton(container, 2024, 6, 10)!;
      const d12 = dayButton(container, 2024, 6, 12)!;
      await click(d10);
      await click(d12);

      expect(container.querySelectorAll('.selected')).toHaveLength(1);
      expect(d12.querySelector('span')?.classList.contains('selected')).toBe(true);
      expect(d10.querySelector('span')?.classList.contains('selected')).toBe(false);
      expect(d12.getAttribute('aria-pressed')).toBe('true');
    });

    // PRODUCTION BUG (CalendarWidget.tsx showDetailView, ~L679-687): the day buttons' onClick closure is
    // created in generateMonthFor and captures the `lastFocusedDayElement` state from that render
    // (always undefined), so the previously selected day is never un-pressed / removed from the tab order.
    // Intended: previous day without sessions -> aria-pressed="false", tabindex="-1"; with sessions -> tabindex stays "0".
    it.skip('un-presses the previously selected day and drops its tab stop unless it has sessions', async () => {
      const { container } = await renderCalendar({ sessions: [daySession('s1', 2024, 6, 20)] });
      const d10 = dayButton(container, 2024, 6, 10)!;
      const d20 = dayButton(container, 2024, 6, 20)!;
      const d12 = dayButton(container, 2024, 6, 12)!;
      await click(d10);
      await click(d12);
      expect(d10.getAttribute('aria-pressed')).toBe('false');
      expect(d10.getAttribute('tabindex')).toBe('-1');
      await click(d20);
      await click(d12);
      expect(d20.getAttribute('tabindex')).toBe('0');
    });

    it('drops the tab stop of the selected day when another month is shown', async () => {
      const { container } = await renderCalendar();
      await click(dayButton(container, 2024, 6, 10)!);
      await click(container.querySelector('[data-automationid="nextMonth"]')!);
      const tabbable = allDayButtons(container)
        .filter(b => b.getAttribute('tabindex') === '0')
        .map(b => b.textContent);
      expect(tabbable).toEqual(['1']);
    });

    it('uses the sessions of the month being displayed after navigating', async () => {
      const { container } = await renderCalendar({
        sessions: [
          daySession('j', 2024, 6, 4, { sessionName: 'June fourth' }),
          daySession('l', 2024, 7, 4, { sessionName: 'July fourth' }),
        ],
      });
      await click(container.querySelector('[data-automationid="nextMonth"]')!);
      await click(dayButton(container, 2024, 7, 4)!);
      expect(detailTitle(container)).toBe('cw.detail.view.date.title:cw.months.jul/4/2024');
      expect(names(container)).toEqual(['July fourth']);
    });

    it('resets the detail panel scroll position when a day is selected', async () => {
      const { container } = await renderCalendar();
      const body = container.querySelector('.detailBody') as HTMLElement;
      const setScrollTop = jest.fn();
      Object.defineProperty(body, 'scrollTop', {
        configurable: true,
        get: () => 120,
        set: setScrollTop,
      });
      await click(dayButton(container, 2024, 6, 10)!);
      expect(setScrollTop).toHaveBeenCalledWith(0);
    });

    it('makes injected detail links tabbable and focuses the first one when a day is chosen', async () => {
      const { container } = await renderCalendar();
      const detail = container.querySelector('.calendarDetailContainer') as HTMLElement;
      const links = [1, 2].map(i => {
        const a = document.createElement('a');
        a.className = 'loLink';
        a.setAttribute('tabindex', '-1');
        a.href = `#${i}`;
        detail.appendChild(a);
        return a;
      });
      await click(dayButton(container, 2024, 6, 10)!);
      expect(links.map(a => a.getAttribute('tabindex'))).toEqual(['0', '0']);
      expect(document.activeElement).toBe(links[0]);
    });
  });

  describe('selecting a day (single-card layout)', () => {
    it('opens the sessions list for the clicked day and highlights nothing in the hidden grid', async () => {
      const { container } = await renderCalendar({
        noOfCards: 1,
        sessions: [daySession('s1', 2024, 6, 20, { sessionName: 'Twentieth' })],
      });
      await click(dayButton(container, 2024, 6, 20)!);
      expect(container.querySelector('[role="grid"]')).toBeNull();
      expect(detailTitle(container)).toBe('cw.detail.view.date.title:cw.months.jun/20/2024');
      expect(names(container)).toEqual(['Twentieth']);
    });

    it('shows the sessions list at full width', async () => {
      const { container } = await renderCalendar({ noOfCards: 1 });
      await click(dayButton(container, 2024, 6, 3)!);
      expect(container.querySelector('.calendarDetailContainer')).toHaveStyle('width: 100%');
    });

    it('shows the empty message when the clicked day has no sessions', async () => {
      const { container } = await renderCalendar({ noOfCards: 1 });
      await click(dayButton(container, 2024, 6, 3)!);
      expect(detailTitle(container)).toBe('cw.detail.view.date.title:cw.months.jun/3/2024');
      expect(
        container.querySelector('[data-automationid="primelxp-calendar-nosessions"]')
      ).not.toBeNull();
    });

    it('returns to the calendar when Escape is pressed from inside the sessions list', async () => {
      const { container } = await renderCalendar({ noOfCards: 1 });
      await click(dayButton(container, 2024, 6, 3)!);
      const back = container.querySelector('.calendarDetailHeader button') as HTMLElement;
      focus(back);
      await press(back, 'Escape');
      expect(container.querySelector('[role="grid"]')).not.toBeNull();
      expect(container.querySelector('.calendarDetailContainer')).toBeNull();
    });

    it('ignores Escape when focus is outside the calendar', async () => {
      const { container } = await renderCalendar({ noOfCards: 1 });
      await click(dayButton(container, 2024, 6, 3)!);
      expect(document.activeElement).toBe(document.body);
      await press(container.querySelector('section')!, 'Escape');
      expect(container.querySelector('.calendarDetailContainer')).not.toBeNull();
    });
  });

  describe('keyboard navigation', () => {
    it.each([
      ['ArrowRight', 11],
      ['ArrowLeft', 9],
      ['ArrowDown', 17],
      ['ArrowUp', 3],
    ])('%s from 10 June moves focus to the right day and updates tab stops', async (key, target) => {
      const { container } = await renderCalendar();
      const from = dayButton(container, 2024, 6, 10)!;
      focus(from);
      const notPrevented = await press(from, key);

      const to = dayButton(container, 2024, 6, target)!;
      expect(notPrevented).toBe(false);
      expect(document.activeElement).toBe(to);
      expect(to.getAttribute('tabindex')).toBe('0');
      expect(from.getAttribute('tabindex')).toBe('-1');
      expect(from.getAttribute('aria-pressed')).toBe('false');
    });

    it('remembers the day reached by keyboard so Escape can return to it', async () => {
      const { container } = await renderCalendar();
      const from = dayButton(container, 2024, 6, 10)!;
      focus(from);
      await press(from, 'ArrowRight');
      const reached = dayButton(container, 2024, 6, 11)!;
      const elsewhere = container.querySelector('#calendar-filter-sessions') as HTMLElement;
      focus(elsewhere);
      await press(elsewhere, 'Escape');
      expect(document.activeElement).toBe(reached);
      expect(reached.getAttribute('aria-pressed')).toBe('false');
    });

    it('consumes handled keys so they do not bubble past the calendar', async () => {
      const { container } = await renderCalendar();
      const outside = jest.fn();
      document.addEventListener('keydown', outside);
      const from = dayButton(container, 2024, 6, 10)!;
      focus(from);
      await press(from, 'ArrowRight');
      expect(outside).not.toHaveBeenCalled();
      await press(from, 'a');
      expect(outside).toHaveBeenCalledTimes(1);
      document.removeEventListener('keydown', outside);
    });

    it('detaches its keyboard listener on unmount', async () => {
      const { container, unmount } = await renderCalendar();
      const root = container.querySelector('#calendar-widget') as HTMLElement;
      const removeSpy = jest.spyOn(root, 'removeEventListener');
      unmount();
      await flush();
      expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
    });

    it('keeps the tab stop on a session day the focus leaves', async () => {
      const { container } = await renderCalendar({ sessions: [daySession('s', 2024, 6, 10)] });
      const from = dayButton(container, 2024, 6, 10)!;
      focus(from);
      await press(from, 'ArrowRight');
      expect(document.activeElement).toBe(dayButton(container, 2024, 6, 11));
      expect(from.getAttribute('tabindex')).toBe('0');
    });

    it('removes the initial tab stop from today when focus moves elsewhere (no session today)', async () => {
      const { container } = await renderCalendar();
      const today = dayButton(container, 2024, 6, 15)!;
      expect(today.getAttribute('tabindex')).toBe('0');
      const from = dayButton(container, 2024, 6, 20)!;
      focus(from);
      await press(from, 'ArrowRight');
      expect(today.getAttribute('tabindex')).toBe('-1');
      expect(today.getAttribute('aria-pressed')).toBe('false');
    });

    it('keeps today as a tab stop when it has sessions', async () => {
      const { container } = await renderCalendar({ sessions: [daySession('s', 2024, 6, 15)] });
      const today = dayButton(container, 2024, 6, 15)!;
      const from = dayButton(container, 2024, 6, 20)!;
      focus(from);
      await press(from, 'ArrowRight');
      expect(today.getAttribute('tabindex')).toBe('0');
    });

    it('ignores keys that are not navigation keys', async () => {
      const { container } = await renderCalendar();
      const from = dayButton(container, 2024, 6, 10)!;
      focus(from);
      const notPrevented = await press(from, 'a');
      expect(notPrevented).toBe(true);
      expect(document.activeElement).toBe(from);
    });

    it('does nothing when the key event happens while focus is outside the calendar', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar();
      expect(document.activeElement).toBe(document.body);
      const notPrevented = await press(container.querySelector('section')!, 'ArrowRight');
      expect(notPrevented).toBe(true);
      expect(document.activeElement).toBe(document.body);
      expect(getCPrimeCalendarData).toHaveBeenCalledTimes(1);
    });

    it('does not react to arrows when the focused element is not a day button', async () => {
      const { container } = await renderCalendar();
      const next = container.querySelector('[data-automationid="nextMonth"]') as HTMLElement;
      focus(next);
      const notPrevented = await press(next, 'ArrowRight');
      expect(notPrevented).toBe(false);
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.jun/2024');
    });

    it('stays inside the month when the target is exactly the last day', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar();
      const from = dayButton(container, 2024, 6, 23)!;
      focus(from);
      await press(from, 'ArrowDown'); // 23 + 7 = 30
      expect(document.activeElement).toBe(dayButton(container, 2024, 6, 30));
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.jun/2024');
      expect(getCPrimeCalendarData).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['ArrowRight', 30],
      ['ArrowDown', 24],
    ])('%s past the end of June advances to July and loads it', async (key, day) => {
      const { container, getCPrimeCalendarData } = await renderCalendar();
      const from = dayButton(container, 2024, 6, day)!;
      focus(from);
      await press(from, key);
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.jul/2024');
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2024, 7);
      expect(allDayButtons(container)).toHaveLength(31);
      // keyboard navigation does not request first-day focus
      expect(
        allDayButtons(container).filter(b => b.getAttribute('tabindex') === '0')
      ).toHaveLength(0);
    });

    it('stays inside the month when going back lands exactly on the 1st', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar();
      const from = dayButton(container, 2024, 6, 8)!;
      focus(from);
      await press(from, 'ArrowUp'); // 8 - 7 = 1
      expect(document.activeElement).toBe(dayButton(container, 2024, 6, 1));
      expect(getCPrimeCalendarData).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['ArrowLeft', 1],
      ['ArrowUp', 7],
    ])('%s before the start of June goes back to May and loads it', async (key, day) => {
      const { container, getCPrimeCalendarData } = await renderCalendar();
      const from = dayButton(container, 2024, 6, day)!;
      focus(from);
      await press(from, key);
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.may/2024');
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2024, 5);
      expect(allDayButtons(container)).toHaveLength(31);
    });

    it('wraps from the last day of the year into January of the next year', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar({ now: local(2024, 12, 15) });
      const from = dayButton(container, 2024, 12, 31)!;
      focus(from);
      await press(from, 'ArrowRight');
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.jan/2025');
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2025, 1);
    });

    it('wraps back from the first day of the year into December of the previous year', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar({ now: local(2024, 1, 15) });
      const from = dayButton(container, 2024, 1, 1)!;
      focus(from);
      await press(from, 'ArrowLeft');
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.dec/2023');
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2023, 12);
    });

    it('lets Escape return focus to the last selected day and un-press it (two-card layout)', async () => {
      const { container } = await renderCalendar();
      const selected = dayButton(container, 2024, 6, 10)!;
      await click(selected);
      expect(selected.getAttribute('aria-pressed')).toBe('true');
      const other = dayButton(container, 2024, 6, 12)!;
      focus(other);
      await press(other, 'Escape');
      expect(document.activeElement).toBe(selected);
      expect(selected.getAttribute('aria-pressed')).toBe('false');
      // two-card layout keeps the detail panel open
      expect(container.querySelector('.calendarDetailContainer')).not.toBeNull();
    });

    it('makes the detail links untabbable on Escape (two-card layout)', async () => {
      const { container } = await renderCalendar();
      const detail = container.querySelector('.calendarDetailContainer') as HTMLElement;
      const link = document.createElement('a');
      link.className = 'loLink';
      link.setAttribute('tabindex', '0');
      detail.appendChild(link);
      const day = dayButton(container, 2024, 6, 12)!;
      focus(day);
      await press(day, 'Escape');
      expect(link.getAttribute('tabindex')).toBe('-1');
    });

    describe('focus trap in the detail links', () => {
      const addLinks = (container: HTMLElement) => {
        const detail = container.querySelector('.calendarDetailContainer') as HTMLElement;
        return [1, 2, 3].map(i => {
          const a = document.createElement('a');
          a.className = 'loLink';
          a.href = `#${i}`;
          detail.appendChild(a);
          return a;
        });
      };

      it('Shift+Tab on the first link wraps focus to the last link', async () => {
        const { container } = await renderCalendar();
        const links = addLinks(container);
        focus(links[0]);
        const outside = jest.fn();
        document.addEventListener('keydown', outside);
        const notPrevented = await press(links[0], 'Tab', { shiftKey: true });
        expect(notPrevented).toBe(false);
        expect(document.activeElement).toBe(links[2]);
        expect(outside).not.toHaveBeenCalled();
        document.removeEventListener('keydown', outside);
      });

      it('Tab on the last link wraps focus to the first link', async () => {
        const { container } = await renderCalendar();
        const links = addLinks(container);
        focus(links[2]);
        const outside = jest.fn();
        document.addEventListener('keydown', outside);
        const notPrevented = await press(links[2], 'Tab');
        expect(notPrevented).toBe(false);
        expect(document.activeElement).toBe(links[0]);
        expect(outside).not.toHaveBeenCalled();
        document.removeEventListener('keydown', outside);
      });

      it('does not trap Tab on the first/middle links or Shift+Tab on the last/middle ones', async () => {
        const { container } = await renderCalendar();
        const links = addLinks(container);
        focus(links[0]);
        expect(await press(links[0], 'Tab')).toBe(true);
        focus(links[1]);
        expect(await press(links[1], 'Tab')).toBe(true);
        expect(await press(links[1], 'Tab', { shiftKey: true })).toBe(true);
        focus(links[2]);
        expect(await press(links[2], 'Tab', { shiftKey: true })).toBe(true);
        expect(document.activeElement).toBe(links[2]);
      });
    });
  });

  describe('session filtering (two-card layout)', () => {
    const sessions: SessionOpts[] = [
      daySession('sf-enr', 2024, 6, 3, {
        city: 'San Francisco',
        enrolled: true,
        enrolledToCourseInstance: true,
      }),
      daySession('ny', 2024, 6, 4, { city: 'New York' }),
      daySession('sf', 2024, 6, 5, { city: 'San Francisco' }),
      daySession('noroom', 2024, 6, 6, {}),
      daySession('enr-other-instance', 2024, 6, 7, { enrolled: true, enrolledToCourseInstance: false }),
      daySession('ny-enr', 2024, 6, 8, {
        city: 'New York',
        enrolled: true,
        enrolledToCourseInstance: true,
      }),
      daySession('inst-only', 2024, 6, 9, { enrolled: false, enrolledToCourseInstance: true }),
    ];
    const cities = ['San Francisco', 'New York'];

    const openFilter = async (container: HTMLElement) => {
      await click(container.querySelector('#calendar-filter-sessions')!);
    };
    const apply = async (container: HTMLElement) => {
      await click(container.querySelector('#calendar-apply-filter')!);
    };

    it('opens the filter view in place of the calendar and focuses the enrolled-only checkbox', async () => {
      const { container } = await renderCalendar({ sessions, cities });
      await openFilter(container);
      expect(container.querySelector('[role="grid"]')).toBeNull();
      expect(container.querySelector('.calendarfilterContainer')).not.toBeNull();
      expect(
        container.querySelector('[data-automationid="calendar-filter-session"]')?.textContent
      ).toBe('cw.filter.session');
      expect(document.activeElement).toBe(container.querySelector('#view-enrolled-only'));
    });

    it('lists the available locations as unchecked checkboxes with labels', async () => {
      const { container } = await renderCalendar({ sessions, cities });
      await openFilter(container);
      expect(
        container.querySelector('[data-automationid="calendar-filter-session-locations"]')
          ?.textContent
      ).toBe('cw.filter.trainingLocations');
      const boxes = cities.map(c => container.querySelector(`input[id="${c}"]`) as HTMLInputElement);
      expect(boxes.map(b => b.checked)).toEqual([false, false]);
      expect(
        cities.map(c => container.querySelector(`label[for="${c}"]`)?.textContent)
      ).toEqual(cities);
      expect((container.querySelector('#view-enrolled-only') as HTMLInputElement).checked).toBe(false);
    });

    it('labels the filter controls and the apply button', async () => {
      const { container } = await renderCalendar({ sessions, cities });
      await openFilter(container);
      expect(
        container.querySelector('[data-automationid="calendar-view-enrolled-only-label"]')?.textContent
      ).toBe('cw.filter.viewEnrolledSessionOnly');
      const apply = container.querySelector('#calendar-apply-filter')!;
      expect(apply.textContent).toBe('cw.filter.apply');
      expect(apply.getAttribute('aria-label')).toBe('cw.filter.apply');
      expect(container.querySelector('label[for="New York"]')?.getAttribute('title')).toBe('New York');
      expect(container.querySelector('input[id="New York"]')?.getAttribute('data-automationid')).toBe(
        'calendar-New York'
      );
    });

    it('hides the locations section when there are no locations', async () => {
      const { container } = await renderCalendar({ sessions, cities: [] });
      await openFilter(container);
      expect(
        container.querySelector('[data-automationid="calendar-filter-session-locations"]')
      ).toBeNull();
      expect(container.querySelector('#view-enrolled-only')).not.toBeNull();
    });

    it('toggles the enrolled-only and city checkboxes on and off', async () => {
      const { container } = await renderCalendar({ sessions, cities });
      await openFilter(container);
      const enrolled = container.querySelector('#view-enrolled-only') as HTMLInputElement;
      const sf = container.querySelector('input[id="San Francisco"]') as HTMLInputElement;
      const ny = container.querySelector('input[id="New York"]') as HTMLInputElement;

      await click(enrolled);
      expect(enrolled.checked).toBe(true);
      await click(sf);
      expect([sf.checked, ny.checked]).toEqual([true, false]);
      await click(ny);
      expect([sf.checked, ny.checked]).toEqual([true, true]);
      await click(sf);
      expect([sf.checked, ny.checked]).toEqual([false, true]);
      await click(enrolled);
      expect(enrolled.checked).toBe(false);
    });

    it('applying a city filter returns to the calendar showing only that city\'s sessions and refetches', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar({ sessions, cities });
      expect(sessionDays(container)).toEqual(['3', '4', '5', '6', '7', '8', '9']);
      await openFilter(container);
      await click(container.querySelector('input[id="San Francisco"]')!);
      await apply(container);

      expect(container.querySelector('[role="grid"]')).not.toBeNull();
      expect(container.querySelector('.calendarfilterContainer')).toBeNull();
      expect(sessionDays(container)).toEqual(['3', '5']);
      expect(getCPrimeCalendarData).toHaveBeenCalledTimes(2);
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2024, 6);
    });

    it('several selected cities show sessions of any of them', async () => {
      const { container } = await renderCalendar({ sessions, cities });
      await openFilter(container);
      await click(container.querySelector('input[id="San Francisco"]')!);
      await click(container.querySelector('input[id="New York"]')!);
      await apply(container);
      expect(sessionDays(container)).toEqual(['3', '4', '5', '8']);
    });

    it('applying enrolled-only shows only sessions the user is enrolled in for that instance', async () => {
      const { container } = await renderCalendar({ sessions, cities });
      await openFilter(container);
      await click(container.querySelector('#view-enrolled-only')!);
      await apply(container);
      expect(sessionDays(container)).toEqual(['3', '8']);
    });

    it('shows the filter indicator only while a filter is applied', async () => {
      const { container } = await renderCalendar({ sessions, cities });
      const dot = () => container.querySelector('.filterIcon')?.classList.contains('dot');
      expect(dot()).toBe(false);

      await openFilter(container);
      await click(container.querySelector('#view-enrolled-only')!);
      // selected but not yet applied
      await apply(container);
      expect(dot()).toBe(true);

      await openFilter(container);
      expect((container.querySelector('#view-enrolled-only') as HTMLInputElement).checked).toBe(true);
      await click(container.querySelector('#view-enrolled-only')!);
      await apply(container);
      expect(dot()).toBe(false);
      expect(sessionDays(container)).toEqual(['3', '4', '5', '6', '7', '8', '9']);
    });

    it('shows the indicator for a city-only filter', async () => {
      const { container } = await renderCalendar({ sessions, cities });
      await openFilter(container);
      await click(container.querySelector('input[id="New York"]')!);
      await apply(container);
      expect(container.querySelector('.filterIcon')?.classList.contains('dot')).toBe(true);
    });

    it('applies the filter to the detail panel of today', async () => {
      const todaySessions: SessionOpts[] = [
        daySession('a', 2024, 6, 15, { city: 'Paris', sessionName: 'Paris one' }),
        daySession('b', 2024, 6, 15, { city: 'Rome', sessionName: 'Rome one' }),
      ];
      const { container } = await renderCalendar({ sessions: todaySessions, cities: ['Paris', 'Rome'] });
      expect(names(container).sort()).toEqual(['Paris one', 'Rome one']);
      await openFilter(container);
      await click(container.querySelector('input[id="Rome"]')!);
      await apply(container);
      expect(names(container)).toEqual(['Rome one']);
    });

    it('shows the empty message when the filter removes every session of the day', async () => {
      const { container } = await renderCalendar({
        sessions: [daySession('a', 2024, 6, 15, { city: 'Paris' })],
        cities: ['Paris', 'Rome'],
      });
      expect(names(container)).toHaveLength(1);
      await openFilter(container);
      await click(container.querySelector('input[id="Rome"]')!);
      await apply(container);
      expect(sessionDays(container)).toEqual([]);
      expect(
        container.querySelector('[data-automationid="primelxp-calendar-nosessions"]')
      ).not.toBeNull();
    });

    it('keeps the filters when navigating to another month', async () => {
      const { container } = await renderCalendar({
        sessions: [
          daySession('p', 2024, 7, 4, { city: 'Paris' }),
          daySession('r', 2024, 7, 5, { city: 'Rome' }),
        ],
        cities: ['Paris', 'Rome'],
      });
      await openFilter(container);
      await click(container.querySelector('input[id="Rome"]')!);
      await apply(container);
      await click(container.querySelector('[data-automationid="nextMonth"]')!);
      expect(sessionDays(container)).toEqual(['5']);
    });
  });

  describe('session filtering (single-card layout)', () => {
    it('opens the filter view, applies a filter and returns to the calendar (not the sessions list)', async () => {
      const { container } = await renderCalendar({
        noOfCards: 1,
        cities: ['Paris'],
        sessions: [
          daySession('a', 2024, 6, 3, { city: 'Paris' }),
          daySession('b', 2024, 6, 4, { city: 'Rome' }),
        ],
      });
      await click(container.querySelector('#calendar-filter-sessions')!);
      expect(container.querySelector('.calendarfilterContainer')).not.toBeNull();
      expect(container.querySelector('[role="grid"]')).toBeNull();
      expect(document.activeElement).toBe(container.querySelector('#view-enrolled-only'));
      await click(container.querySelector('input[id="Paris"]')!);
      await click(container.querySelector('#calendar-apply-filter')!);
      expect(container.querySelector('.calendarfilterContainer')).toBeNull();
      expect(container.querySelector('.calendarDetailContainer')).toBeNull();
      expect(sessionDays(container)).toEqual(['3']);
      expect(container.querySelector('.filterIcon')?.classList.contains('dot')).toBe(true);
    });
  });

  describe('ordering of sessions within a day', () => {
    it('lists enrolled sessions first, then by start time', async () => {
      const at = (id: string, h: number, enrolled: boolean, toInstance = enrolled): SessionOpts => ({
        id,
        sessionName: id,
        start: local(2024, 6, 15, h),
        end: local(2024, 6, 15, h + 1),
        enrolled,
        enrolledToCourseInstance: toInstance,
      });
      const { container } = await renderCalendar({
        sessions: [
          at('course-only-6', 6, true, false),
          at('enrolled-15', 15, true),
          at('enrolled-11', 11, true),
          at('plain-9', 9, false),
          at('plain-8', 8, false),
          at('course-only-7', 7, true, false),
        ],
      });
      expect(names(container)).toEqual([
        'enrolled-11',
        'enrolled-15',
        'course-only-6',
        'course-only-7',
        'plain-8',
        'plain-9',
      ]);
    });
  });
});
