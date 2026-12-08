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
 * CalendarWidget behaviour: month-grid generation, today highlighting, month navigation,
 * loading/error/empty states and the header (standard vs custom page).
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
  default: () => <div data-testid="widget-loader">Loading...</div>,
}));
jest.mock('@components/CustomPages/ALMStripWidgetHeader/ALMStripWidgetHeader', () => ({
  __esModule: true,
  default: (p: any) => (
    <div
      data-testid="strip-header"
      data-heading={p.heading}
      data-widget-id={p.widgetId}
      data-description={p.widgetDescription}
      data-nav={String(p.showNavIcons)}
    />
  ),
}));
jest.mock('@components/CustomPages/ALMWidgetInspectMode/ALMWidgetInspectMode', () => ({
  __esModule: true,
  default: (p: any) => (
    <div data-testid="inspect-mode" data-w={p.widgetWidth} data-h={p.widgetHeight} />
  ),
}));

import { fireEvent } from '@testing-library/react';
import * as useWidgetLayoutHook from '@hooks/widgets/useWidgetLayout';
import * as inspectHook from '@hooks/customPages/useALMInspectMode';
import { CARD_HEIGHT } from '@utils/widgets/common';
import { setIsCustomPage } from '@utils/widgets/utils';
import { local, daySession, buildPayload } from './calendarFixtures';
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

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map(d => `cw.weeks.${d}`);

const clickNext = async (container: HTMLElement) => {
  fireEvent.click(container.querySelector('[data-automationid="nextMonth"]') as Element);
  await flush();
};
const clickPrev = async (container: HTMLElement) => {
  fireEvent.click(container.querySelector('[data-automationid="calendar-previous-month"]') as Element);
  await flush();
};

describe('CalendarWidget grid, navigation and states', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(FIXED_NOW);
  });
  afterEach(() => {
    setIsCustomPage(false);
    jest.useRealTimers();
  });

  describe('month grid generation', () => {
    it.each([
      // year, month, days, weekday of the 1st (0=Sun), body rows
      ['June 2024 (30 days, starts Saturday, 6 rows)', 2024, 6, 30, 6, 6],
      ['Feb 2024 (leap year, 29 days)', 2024, 2, 29, 4, 5],
      ['Feb 2023 (28 days, mid-week start)', 2023, 2, 28, 3, 5],
      ['Feb 2026 (28 days starting Sunday = exactly 4 rows)', 2026, 2, 28, 0, 4],
      ['Apr 2024 (30 days)', 2024, 4, 30, 1, 5],
      ['Jul 2024 (31 days)', 2024, 7, 31, 1, 5],
      ['Dec 2024 (31 days, starts Sunday)', 2024, 12, 31, 0, 5],
    ])(
      'renders the right number of days, leading blanks, rows and trailing padding: %s',
      async (_label, y, m, days, firstWeekday, rows) => {
        const { container } = await renderCalendar({ now: local(y as number, m as number, 15) });

        const buttons = allDayButtons(container);
        expect(buttons.map(b => b.textContent)).toEqual(
          Array.from({ length: days as number }, (_, i) => String(i + 1))
        );
        const bodyRows = Array.from(container.querySelectorAll('tbody tr'));
        expect(bodyRows).toHaveLength(rows as number);
        bodyRows.forEach(r => expect(r.querySelectorAll('td[role="gridcell"]')).toHaveLength(7));
        const firstRowCells = Array.from(bodyRows[0].querySelectorAll('td'));
        const firstDayIdx = firstRowCells.findIndex(td => td.querySelector('button'));
        expect(firstDayIdx).toBe(firstWeekday);
        firstRowCells
          .slice(0, firstWeekday as number)
          .forEach(td => expect(td.querySelector('button')).toBeNull());
        const lastRowCells = Array.from(bodyRows[bodyRows.length - 1].querySelectorAll('td'));
        const lastDayIdx = lastRowCells.map(td => !!td.querySelector('button')).lastIndexOf(true);
        expect(lastRowCells[lastDayIdx].textContent).toBe(String(days));
        lastRowCells
          .slice(lastDayIdx + 1)
          .forEach(td => expect(td.querySelector('button')).toBeNull());
      }
    );

    it('places each day button on the right weekday column with its ISO id', async () => {
      const { container } = await renderCalendar();
      const rows = Array.from(container.querySelectorAll('tbody tr'));
      // 15 June 2024 is a Saturday: third row (index 2), last column
      const cells = Array.from(rows[2].querySelectorAll('td'));
      expect(cells[6].querySelector('button')?.textContent).toBe('15');
      expect(cells[0].querySelector('button')?.textContent).toBe('9');
      expect(dayButton(container, 2024, 6, 15)?.id).toBe(
        `primelxp-calendar-date-${local(2024, 6, 15, 0).toISOString()}`
      );
      expect(dayButton(container, 2024, 6, 5)?.getAttribute('data-automationid')).toBe(
        'primelxp-calendar-date-Jun 05, 2024'
      );
    });

    it('renders the seven weekday column headers in Sunday-first order', async () => {
      const { container } = await renderCalendar();
      const headers = Array.from(container.querySelectorAll('th[role="columnheader"]'));
      expect(headers.map(h => h.textContent)).toEqual(WEEKDAYS);
    });

    it('labels each day with weekday, month, day, year and marks session days as planned', async () => {
      const { container } = await renderCalendar({ sessions: [daySession('s1', 2024, 6, 20)] });
      expect(dayButton(container, 2024, 6, 15)?.getAttribute('aria-label')).toBe(
        'cw.weeks.saturday, cw.months.jun 15 2024'
      );
      expect(dayButton(container, 2024, 6, 20)?.getAttribute('aria-label')).toBe(
        'text.calendar.session.planned|cw.weeks.thursday, cw.months.jun 20 2024'
      );
    });

    it.each([1, 2] as const)(
      'applies the hasSession class only to session days (noOfCards=%i)',
      async noOfCards => {
        const { container } = await renderCalendar({
          noOfCards,
          sessions: [daySession('s1', 2024, 6, 20), daySession('s2', 2024, 6, 3)],
        });
        const withSession = allDayButtons(container)
          .filter(b => b.querySelector('span')?.classList.contains('hasSession'))
          .map(b => b.textContent);
        expect(withSession).toEqual(['3', '20']);
      }
    );

    it('uses the double-layout cell markup when two cards fit and single-layout markup otherwise', async () => {
      const double = await renderCalendar({ noOfCards: 2 });
      const dSpan = dayButton(double.container, 2024, 6, 10)!.querySelector('span')!;
      expect(dSpan.classList.contains('calendarDayDouble')).toBe(true);
      expect(dayButton(double.container, 2024, 6, 10)!.hasAttribute('aria-describedby')).toBe(false);
      double.unmount();

      const single = await renderCalendar({ noOfCards: 1 });
      const sSpan = dayButton(single.container, 2024, 6, 10)!.querySelector('span')!;
      expect(sSpan.classList.contains('calendarDayDouble')).toBe(false);
      expect(dayButton(single.container, 2024, 6, 10)!.getAttribute('aria-describedby')).toBe(
        'id-calendar-detail-tooltip'
      );
    });

    it.each([1, 2] as const)('starts every day un-pressed (noOfCards=%i)', async noOfCards => {
      const { container } = await renderCalendar({ noOfCards });
      allDayButtons(container).forEach(b => expect(b.getAttribute('aria-pressed')).toBe('false'));
    });

    it('labels the calendar region and heading for assistive technology', async () => {
      const { container } = await renderCalendar();
      expect(
        container.querySelector('#id-calendar-header-title')?.getAttribute('aria-label')
      ).toBe('cw.aria.label.calendar.body');
      expect(
        container.querySelector('[data-automationid="calendar-header"]')?.getAttribute('aria-labelledby')
      ).toBe('calendar');
    });

    it('gives the navigation and filter buttons their accessible names', async () => {
      const { container } = await renderCalendar();
      expect(
        container.querySelector('[data-automationid="calendar-previous-month"]')?.getAttribute('aria-label')
      ).toBe('cw.aria.label.pre.month');
      expect(
        container.querySelector('[data-automationid="nextMonth"]')?.getAttribute('aria-label')
      ).toBe('cw.aria.label.next.month');
      const filter = container.querySelector('#calendar-filter-sessions')!;
      expect(filter.getAttribute('aria-label')).toBe('cw.filter.session');
      expect(filter.textContent).toContain('cw.filter.session');
    });

    it('sizes the layout: single card is calendar-only at 100%; double shows calendar and detail at 50% each', async () => {
      const single = await renderCalendar({ noOfCards: 1 });
      expect(single.container.querySelector('section[role="complementary"]')).toHaveStyle(
        'width: 400px'
      );
      expect(single.container.querySelector('.calendarContainer')).toHaveStyle('width: 100%');
      expect(single.container.querySelector('.calendarDetailContainer')).toBeNull();
      single.unmount();

      const double = await renderCalendar({ noOfCards: 2 });
      expect(double.container.querySelector('section[role="complementary"]')).toHaveStyle(
        'width: 800px'
      );
      expect(double.container.querySelector('.calendarContainer')).toHaveStyle('width: 50%');
      expect(double.container.querySelector('.calendarDetailContainer')).toHaveStyle('width: 50%');
      expect(double.container.querySelector('[role="separator"]')).not.toBeNull();
      // the back button only exists in the single-card sessions view
      expect(
        double.container.querySelector('.calendarDetailHeader [data-automationid="calendar-previous-month"]')
      ).toBeNull();
    });

    it.each([1, 2] as const)('gives the widget the fixed card height (noOfCards=%i)', async noOfCards => {
      const { container } = await renderCalendar({ noOfCards });
      expect(container.querySelector('section[role="complementary"]')).toHaveStyle(
        `height: ${CARD_HEIGHT}px`
      );
      expect(container.querySelector('.contentContainer')).toHaveStyle(`height: ${CARD_HEIGHT}px`);
    });

    it('asks the layout hook for a multi-card layout defaulting to one card', async () => {
      const { widget } = await renderCalendar();
      expect(useWidgetLayoutHook.useWidgetLayout).toHaveBeenCalledWith({
        widget,
        doRefresh: false,
        defaultCardsToShow: 1,
        isMultiCard: true,
      });
    });

    it('scopes inspect-mode hover tracking to the widget root', async () => {
      const { container } = await renderCalendar();
      const arg = (inspectHook.useWidgetInspectMode as jest.Mock).mock.calls[0][0];
      expect(arg.sectionRef.current).toBe(container.querySelector('#calendar-widget'));
    });
  });

  describe('today highlighting and tab stops', () => {
    it.each([1, 2] as const)(
      'marks only today as the current date with the today class (noOfCards=%i)',
      async noOfCards => {
        const { container } = await renderCalendar({ noOfCards });
        const today = dayButton(container, 2024, 6, 15)!;
        expect(today.getAttribute('aria-current')).toBe('date');
        expect(today.querySelector('span')?.classList.contains('today')).toBe(true);
        const others = allDayButtons(container).filter(b => b !== today);
        expect(others).toHaveLength(29);
        others.forEach(b => {
          expect(b.getAttribute('aria-current')).toBe('false');
          expect(b.querySelector('span')?.classList.contains('today')).toBe(false);
        });
      }
    );

    it('does not mark the same day number as today in a different month', async () => {
      const { container } = await renderCalendar();
      await clickNext(container);
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.jul/2024');
      expect(dayButton(container, 2024, 7, 15)?.getAttribute('aria-current')).toBe('false');
      expect(container.querySelectorAll('.today')).toHaveLength(0);
      await clickPrev(container);
      expect(dayButton(container, 2024, 6, 15)?.getAttribute('aria-current')).toBe('date');
    });

    it('does not mark the same month/day in a different year as today', async () => {
      const { container } = await renderCalendar();
      for (let i = 0; i < 12; i++) {
        await clickNext(container);
      }
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.jun/2025');
      expect(container.querySelectorAll('.today')).toHaveLength(0);
      expect(dayButton(container, 2025, 6, 15)?.getAttribute('aria-current')).toBe('false');
    });

    it.each([1, 2] as const)(
      'makes today the only tab stop in the current month unless other days have sessions (noOfCards=%i)',
      async noOfCards => {
        const { container } = await renderCalendar({
          noOfCards,
          sessions: [daySession('s1', 2024, 6, 20)],
        });
        const tabbable = allDayButtons(container)
          .filter(b => b.getAttribute('tabindex') === '0')
          .map(b => b.textContent);
        expect(tabbable).toEqual(['15', '20']);
        expect(dayButton(container, 2024, 6, 16)?.getAttribute('tabindex')).toBe('-1');
      }
    );

    it.each([1, 2] as const)(
      'after navigating the first of the month and session days are the tab stops (noOfCards=%i)',
      async noOfCards => {
        const { container } = await renderCalendar({
          noOfCards,
          sessions: [daySession('s1', 2024, 7, 10)],
        });
        await clickNext(container);
        const tabbable = allDayButtons(container)
          .filter(b => b.getAttribute('tabindex') === '0')
          .map(b => b.textContent);
        expect(tabbable).toEqual(['1', '10']);
      }
    );
  });

  describe('month navigation', () => {
    it('next moves the title and grid forward and fetches that month for the user', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar();
      expect(getCPrimeCalendarData).toHaveBeenCalledTimes(1);
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2024, 6);

      await clickNext(container);

      expect(getCPrimeCalendarData).toHaveBeenCalledTimes(2);
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2024, 7);
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.jul/2024');
      expect(container.querySelector('.calendarHeaderTitle')?.getAttribute('title')).toBe(
        'cw.calendar.view.title:cw.months.jul/2024'
      );
      expect(allDayButtons(container)).toHaveLength(31);
    });

    it.each([1, 2] as const)('previous makes the first day of the shown month a tab stop (noOfCards=%i)', async noOfCards => {
      const { container } = await renderCalendar({ noOfCards });
      await clickPrev(container);
      const tabbable = allDayButtons(container)
        .filter(b => b.getAttribute('tabindex') === '0')
        .map(b => b.textContent);
      expect(tabbable).toEqual(['1']);
    });

    it('previous moves the title and grid back and fetches that month', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar();
      await clickPrev(container);
      expect(getCPrimeCalendarData).toHaveBeenCalledTimes(2);
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2024, 5);
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.may/2024');
      expect(allDayButtons(container)).toHaveLength(31);
    });

    it('rolls over to January of the next year from December', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar({ now: local(2024, 12, 10) });
      await clickNext(container);
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2025, 1);
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.jan/2025');
      await clickNext(container);
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2025, 2);
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.feb/2025');
    });

    it('rolls back to December of the previous year from January', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar({ now: local(2024, 1, 10) });
      await clickPrev(container);
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2023, 12);
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.dec/2023');
      await clickPrev(container);
      expect(getCPrimeCalendarData).toHaveBeenLastCalledWith('user:123', 2023, 11);
    });

    it('only shows sessions that belong to the displayed month', async () => {
      const { container } = await renderCalendar({
        sessions: [daySession('june', 2024, 6, 20), daySession('july', 2024, 7, 4)],
      });
      const sessionDays = () =>
        allDayButtons(container)
          .filter(b => b.querySelector('span')?.classList.contains('hasSession'))
          .map(b => b.textContent);
      expect(sessionDays()).toEqual(['20']);
      await clickNext(container);
      expect(sessionDays()).toEqual(['4']);
      await clickPrev(container);
      expect(sessionDays()).toEqual(['20']);
    });

    it('resets the detail panel to the same day number of the newly shown month', async () => {
      const { container } = await renderCalendar({
        sessions: [daySession('jul15', 2024, 7, 15, { sessionName: 'July session' })],
      });
      expect(detailTitle(container)).toBe('cw.detail.view.date.title:cw.months.jun/15/2024');
      expect(detailEntries(container)).toHaveLength(0);
      await clickNext(container);
      expect(detailTitle(container)).toBe('cw.detail.view.date.title:cw.months.jul/15/2024');
      expect(detailEntries(container)).toHaveLength(1);
      expect(detailEntries(container)[0].textContent).toContain('July session');
    });

    it('the single-card detail view has a back button that returns to the calendar', async () => {
      const { container } = await renderCalendar({ noOfCards: 1 });
      fireEvent.click(dayButton(container, 2024, 6, 10)!);
      await flush();
      expect(container.querySelector('[role="grid"]')).toBeNull();
      expect(container.querySelector('.calendarDetailContainer')).not.toBeNull();
      fireEvent.click(
        container.querySelector('.calendarDetailHeader [data-automationid="calendar-previous-month"]')!
      );
      await flush();
      expect(container.querySelector('[role="grid"]')).not.toBeNull();
      expect(container.querySelector('.calendarDetailContainer')).toBeNull();
    });
  });

  describe('loading, error and empty states', () => {
    it('shows today in the detail title before the first month has loaded', async () => {
      const { container } = await renderCalendar({ fetchImpl: () => new Promise(() => {}) });
      expect(detailTitle(container)).toBe('cw.detail.view.date.title:cw.months.jun/15/2024');
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.jun/2024');
      expect(allDayButtons(container)).toHaveLength(0);
    });

    it('shows only the loader while the widget data is loading', async () => {
      const { container } = await renderCalendar({ fetchingData: true });
      expect(container.querySelector('[data-testid="widget-loader"]')).not.toBeNull();
      expect(container.querySelector('[role="grid"]')).toBeNull();
    });

    it('shows the grid and no loader when loaded', async () => {
      const { container } = await renderCalendar();
      expect(container.querySelector('[data-testid="widget-loader"]')).toBeNull();
      expect(container.querySelector('[role="grid"]')).not.toBeNull();
    });

    it('dims and blocks the content while a month is being fetched, then restores it', async () => {
      let resolveFetch: (v: any) => void = () => {};
      const pending = new Promise(res => {
        resolveFetch = res;
      });
      const { container, getCPrimeCalendarData } = await renderCalendar({
        sessions: [daySession('jul', 2024, 7, 4)],
      });
      expect(container.querySelector('.contentContainer')).toHaveStyle(
        'opacity: 1; pointer-events: auto'
      );
      getCPrimeCalendarData.mockReturnValueOnce(pending);
      fireEvent.click(container.querySelector('[data-automationid="nextMonth"]')!);
      await flush();
      expect(container.querySelector('.contentContainer')).toHaveStyle(
        'opacity: 0.5; pointer-events: none'
      );
      resolveFetch(buildPayload([daySession('jul', 2024, 7, 4)]));
      await flush();
      expect(container.querySelector('.contentContainer')).toHaveStyle(
        'opacity: 1; pointer-events: auto'
      );
    });

    it('still renders an empty grid and re-enables the content when the fetch fails', async () => {
      const { container, getCPrimeCalendarData } = await renderCalendar({
        sessions: [daySession('s1', 2024, 6, 20)],
      });
      getCPrimeCalendarData.mockRejectedValueOnce(new Error('network'));
      await clickNext(container);
      expect(monthTitle(container)).toBe('cw.calendar.view.title:cw.months.jul/2024');
      expect(allDayButtons(container)).toHaveLength(31);
      expect(container.querySelectorAll('.hasSession')).toHaveLength(0);
      expect(container.querySelector('.contentContainer')).toHaveStyle(
        'opacity: 1; pointer-events: auto'
      );
      expect(
        container.querySelector('[data-automationid="primelxp-calendar-nosessions"]')
      ).not.toBeNull();
    });

    it('logs and renders an empty grid when the response cannot be processed', async () => {
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
      const { container } = await renderCalendar({ payload: { included: [] } });
      expect(logSpy).toHaveBeenCalledWith('processCalendarData: error', expect.any(Error));
      expect(allDayButtons(container)).toHaveLength(30);
      expect(container.querySelectorAll('.hasSession')).toHaveLength(0);
      logSpy.mockRestore();
    });

    it('shows the empty message in the detail panel when the day has no sessions', async () => {
      const { container } = await renderCalendar();
      const empty = container.querySelector('[data-automationid="primelxp-calendar-nosessions"]');
      expect(empty?.textContent).toBe('cw.empty.detail.message');
      expect(detailEntries(container)).toHaveLength(0);
    });

    it('lists sessions instead of the empty message when today has sessions', async () => {
      const { container } = await renderCalendar({
        sessions: [daySession('today', 2024, 6, 15, { sessionName: 'Today session' })],
      });
      expect(container.querySelector('[data-automationid="primelxp-calendar-nosessions"]')).toBeNull();
      expect(detailEntries(container)).toHaveLength(1);
    });

    it('fetches the available locations once on mount', async () => {
      const { getCities } = await renderCalendar({ cities: ['Paris'] });
      expect(getCities).toHaveBeenCalledTimes(1);
    });
  });

  describe('header and custom page mode', () => {
    it('renders the standard focusable calendar heading outside custom pages', async () => {
      const { container } = await renderCalendar();
      const h = container.querySelector('[data-automationid="calendar-header"]') as HTMLElement;
      expect(h.textContent).toBe('calendar');
      expect(h.getAttribute('tabindex')).toBe('0');
      expect(h.getAttribute('data-skip-link-target')).toBe('calendar-widget');
      expect(container.querySelector('[data-testid="strip-header"]')).toBeNull();
    });

    it('renders the strip widget header with translated title/description in custom page mode', async () => {
      setIsCustomPage(true);
      const { container, layout } = await renderCalendar();
      const strip = container.querySelector('[data-testid="strip-header"]') as HTMLElement;
      expect(strip.getAttribute('data-heading')).toBe('calendar-widget.title');
      expect(strip.getAttribute('data-description')).toBe('calendar-widget.description');
      expect(strip.getAttribute('data-widget-id')).toBe('calendar-widget');
      expect(strip.getAttribute('data-nav')).toBe('false');
      expect(container.querySelector('[data-automationid="calendar-header"]')).toBeNull();
      expect(layout.sectionRef.current).toBe(container.querySelector('.contentContainer'));
    });

    it('falls back to the widget attributes when no translation exists for the title/description', async () => {
      setIsCustomPage(true);
      const { container } = await renderCalendar({
        translationOverrides: { 'calendar-widget.title': '', 'calendar-widget.description': '' },
      });
      const strip = container.querySelector('[data-testid="strip-header"]') as HTMLElement;
      expect(strip.getAttribute('data-heading')).toBe('Attr title');
      expect(strip.getAttribute('data-description')).toBe('Attr description');
    });

    it('does not attach the layout section ref outside custom pages', async () => {
      const { layout } = await renderCalendar();
      expect(layout.sectionRef.current).toBeNull();
    });

    it.each([
      ['inspect mode + hovered', true, true, true],
      ['inspect mode, not hovered', true, false, false],
      ['hovered, not inspect mode', false, true, false],
    ])('inspect overlay in custom page: %s', async (_l, isInspectMode, hover, shown) => {
      setIsCustomPage(true);
      const { container } = await renderCalendar({ hover, props: { isInspectMode } });
      const overlay = container.querySelector('[data-testid="inspect-mode"]') as HTMLElement | null;
      expect(!!overlay).toBe(shown);
      if (shown) {
        expect(overlay!.getAttribute('data-w')).toBe('111');
        expect(overlay!.getAttribute('data-h')).toBe('222');
      }
    });

    it('never shows the inspect overlay outside custom pages', async () => {
      const { container } = await renderCalendar({ hover: true, props: { isInspectMode: true } });
      expect(container.querySelector('[data-testid="inspect-mode"]')).toBeNull();
    });

    it('forwards mouse enter/leave on the widget to the hover handler', async () => {
      const { container, changeHoverState } = await renderCalendar();
      const root = container.querySelector('#calendar-widget') as HTMLElement;
      fireEvent.mouseEnter(root);
      fireEvent.mouseLeave(root);
      expect(changeHoverState).toHaveBeenCalledTimes(2);
    });

    it('sets the skip-link heading on the widget and refreshes it when doRefresh changes', async () => {
      const { widget, rerender, ui } = await renderCalendar();
      expect(widget.attributes.heading).toBe('text.skipToCalendar');
      widget.attributes.heading = 'stale';
      rerender(ui({ doRefresh: true }));
      await flush();
      expect(widget.attributes.heading).toBe('text.skipToCalendar');
    });
  });
});
