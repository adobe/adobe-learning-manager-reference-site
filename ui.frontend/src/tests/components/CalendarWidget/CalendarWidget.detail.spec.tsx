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
 * CalendarWidget behaviour: per-session detail fields, course links (incl. links disabled),
 * multi-day session splitting and user-timezone day placement.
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
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  GetCertPageLink: () => 'CERT_PAGE',
  GetCourseInstancePreviewPageLink: () => 'INSTANCE_PREVIEW',
  GetCoursePageLink: () => 'COURSE_PAGE',
  GetLPPageLink: () => 'LP_PAGE',
  GetShowCourseInstancePreviewPageLink: () => 'INSTANCE_SHOW',
  SendLinkEvent: jest.fn(),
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

import { fireEvent } from '@testing-library/react';
import { SendLinkEvent } from '@utils/widgets/base/EventHandlingBase';
import * as useCardIconHook from '@utils/hooks';
import { local, daySession, SessionOpts } from './calendarFixtures';
import {
  renderCalendar,
  flush,
  dayButton,
  allDayButtons,
  FIXED_NOW,
  detailEntries,
} from './calendarHarness';

const mockSendLinkEvent = SendLinkEvent as jest.Mock;

const click = async (el: Element) => {
  fireEvent.click(el);
  await flush();
};
const sessionDays = (container: HTMLElement) =>
  allDayButtons(container)
    .filter(b => b.querySelector('span')?.classList.contains('hasSession'))
    .map(b => b.textContent);
const fmt = (d: Date) =>
  d.toLocaleTimeString('en', { hour: 'numeric', minute: 'numeric', hour12: true });
const timeTexts = (container: HTMLElement) =>
  detailEntries(container).map(e => e.querySelector('.textOverflow')?.textContent);
const entry0 = (container: HTMLElement) => detailEntries(container)[0];
const nextMonth = (container: HTMLElement) =>
  click(container.querySelector('[data-automationid="nextMonth"]')!);

describe('CalendarWidget session detail, links and multi-day sessions', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(FIXED_NOW);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  describe('detail panel fields', () => {
    const today = (extra: Partial<SessionOpts> = {}) =>
      daySession('d1', 2024, 6, 15, {
        sessionName: 'Intro session',
        courseName: 'Intro course',
        ...extra,
      });

    it('lists the panel as an accessible list titled with the selected date', async () => {
      const { container } = await renderCalendar({ sessions: [today()] });
      const body = container.querySelector('.detailBody')!;
      expect(body.getAttribute('role')).toBe('list');
      expect(body.getAttribute('aria-label')).toBe('text.calendar.planned.sessions');
      const panel = container.querySelector('.calendarDetailContainer')!;
      expect(panel.id).toBe('cw.months.jun_15_2024');
      expect(panel.getAttribute('data-automationid')).toBe('cw.months.jun_15_2024');
      expect(container.querySelector('.calendarDetailContainer time')?.parentElement?.title).toBe(
        'cw.detail.view.date.title:cw.months.jun/15/2024'
      );
    });

    it('shows session name and course name with ids, titles and automation ids', async () => {
      const { container } = await renderCalendar({ sessions: [today()] });
      const name = entry0(container).querySelector('.loSessionName') as HTMLElement;
      expect(name.textContent).toBe('Intro session');
      expect(name.id).toBe('sessionname-Intro session');
      expect(name.title).toBe('sessionname-Intro session');
      expect(name.getAttribute('data-automationid')).toBe('sessionname-Intro session');
      const course = entry0(container).querySelector('.loCourseName') as HTMLElement;
      expect(course.textContent).toBe('Intro course');
      expect(course.id).toBe('coursename-Intro course');
      expect(course.title).toBe('coursename-Intro course');
      expect(course.getAttribute('data-automationid')).toBe('coursename-Intro course');
    });

    it('shows the time range followed by the timezone and the session location', async () => {
      const s = today({ location: 'Room A' });
      const { container } = await renderCalendar({ sessions: [s] });
      const text = entry0(container).querySelector('.textOverflow') as HTMLElement;
      expect(text.textContent!.startsWith(`${fmt(s.start)} - ${fmt(s.end)} `)).toBe(true);
      expect(text.textContent!.endsWith(' | Room A')).toBe(true);
      expect(text.title).toBe(text.textContent);
    });

    it('omits the location separator when the session has no location', async () => {
      const { container } = await renderCalendar({ sessions: [today()] });
      expect(entry0(container).querySelector('.textOverflow')!.textContent).not.toContain('|');
    });

    it.each([
      ['enrolled', { enrolled: true, enrolledToCourseInstance: true }, 'cw.session.enrolled', 'enrolled'],
      [
        'pending approval',
        { enrolled: true, enrolledToCourseInstance: true, enrollmentState: 'PENDING_APPROVAL' },
        'cw.session.pending',
        'pending',
      ],
      [
        'pending acceptance',
        { enrolled: true, enrolledToCourseInstance: true, enrollmentState: 'PENDING_ACCEPTANCE' },
        'cw.session.pending',
        'pending',
      ],
      [
        'waitlisted',
        { enrolled: true, enrolledToCourseInstance: true, enrollmentState: 'WAITING' },
        'cw.session.waitlisted',
        'pending',
      ],
    ])('shows the %s state badge', async (_label, extra, text, cls) => {
      const { container } = await renderCalendar({ sessions: [today(extra as any)] });
      const badge = entry0(container).querySelector('.loState') as HTMLElement;
      expect(badge.textContent).toBe(text);
      expect(badge.classList.contains(cls)).toBe(true);
      expect(badge.classList.contains(cls === 'enrolled' ? 'pending' : 'enrolled')).toBe(false);
      expect(badge.id).toBe('lo-state-Intro course');
      expect(badge.getAttribute('data-automationid')).toBe('lo-state-Intro course');
      expect(entry0(container).querySelector('.loSessionType')).toBeNull();
    });

    it.each([
      ['not enrolled', {}],
      ['enrolled in course but not this instance', { enrolled: true, enrolledToCourseInstance: false }],
      ['enrolled in instance but not course', { enrolled: false, enrolledToCourseInstance: true }],
    ])('shows the session type instead of a state badge when %s', async (_label, extra) => {
      const { container } = await renderCalendar({
        sessions: [today({ courseType: 'VC', ...(extra as any) })],
      });
      expect(entry0(container).querySelector('.loState')).toBeNull();
      expect(entry0(container).querySelector('.loSessionType')).not.toBeNull();
    });

    it('labels virtual classroom sessions as VC and everything else as classroom', async () => {
      const { container } = await renderCalendar({
        sessions: [today({ courseType: 'VC' }), daySession('d2', 2024, 6, 15, { courseType: 'CR' })],
      });
      const [vc, cr] = detailEntries(container).map(e => e.querySelector('.loSessionType')!);
      expect(vc.getAttribute('title')).toBe('cw.lo.session.type.vc');
      expect(vc.querySelector('label')?.textContent).toBe('CW.LO.SESSION.TYPE.VC');
      expect(cr.getAttribute('title')).toBe('cw.lo.session.type.cr');
      expect(cr.querySelector('label')?.textContent).toBe('CW.LO.SESSION.TYPE.CR');
    });

    it('renders the session image with a course alt text when the session has an image', async () => {
      const { container } = await renderCalendar({
        sessions: [today({ sessionImageUrl: 'https://img/x.png', courseImageUrl: 'https://img/c.png' })],
      });
      const img = entry0(container).querySelector('img') as HTMLImageElement;
      expect(img.getAttribute('src')).toBe('https://img/x.png');
      expect(img.getAttribute('alt')).toBe('cw.aria.label.image.of.course|Intro course');
      expect(img.classList.contains('loImage')).toBe(true);
      expect(entry0(container).querySelector('.loImageContainer')!.classList.contains('loDefaultImgContainer')).toBe(false);
    });

    it('falls back to the default image styling when the course has no image', async () => {
      const { container } = await renderCalendar({
        sessions: [today({ sessionImageUrl: 'https://img/x.png' })],
      });
      const img = entry0(container).querySelector('img') as HTMLImageElement;
      expect(img.classList.contains('loDefaultImg')).toBe(true);
      expect(img.classList.contains('loImage')).toBe(false);
      expect(
        entry0(container).querySelector('.loImageContainer')!.classList.contains('loDefaultImgContainer')
      ).toBe(true);
    });

    it('renders no img element when the session has no image', async () => {
      const { container } = await renderCalendar({ sessions: [today()] });
      expect(entry0(container).querySelector('img')).toBeNull();
    });

    it('applies the course card thumbnail style to the image container', async () => {
      const { container } = await renderCalendar({ sessions: [today({ courseId: 'course:thumb' })] });
      (useCardIconHook.useCardIcon as jest.Mock).mockReturnValue({
        listThumbnailBgStyle: { backgroundColor: 'rgb(255, 0, 0)' },
      });
      // re-render the detail panel by selecting today again
      await click(dayButton(container, 2024, 6, 15)!);
      expect(entry0(container).querySelector('.loImageContainer')).toHaveStyle(
        'background-color: rgb(255, 0, 0)'
      );
      const [course, bgSize] = (useCardIconHook.useCardIcon as jest.Mock).mock.calls.slice(-1)[0];
      expect(course.id).toBe('course:thumb');
      expect(bgSize).toBe('70%');
    });

    it('renders one entry per session of the day', async () => {
      const { container } = await renderCalendar({
        sessions: [
          today({ sessionName: 'One' }),
          daySession('d2', 2024, 6, 15, { sessionName: 'Two' }),
          daySession('d3', 2024, 6, 15, { sessionName: 'Three' }),
        ],
      });
      expect(detailEntries(container)).toHaveLength(3);
    });
  });

  describe('course links', () => {
    const course = (extra: Partial<SessionOpts> = {}) =>
      daySession('l1', 2024, 6, 15, { courseId: 'course:9', ...extra });
    const clickCourse = async (container: HTMLElement) => {
      await click(entry0(container).querySelector('.loCourseName')!);
    };

    it('opens the course page when the course has no instance for the session', async () => {
      const { container } = await renderCalendar({ sessions: [course()] });
      await clickCourse(container);
      expect(mockSendLinkEvent).toHaveBeenCalledTimes(1);
      expect(mockSendLinkEvent).toHaveBeenCalledWith('COURSE_PAGE?courseId=course:9');
    });

    it('opens the course page when no instance name matches the session instance', async () => {
      const { container } = await renderCalendar({
        sessions: [
          course({
            courseInstanceName: 'Other',
            instances: [{ id: 'course:9_55', name: 'Instance A' }],
          }),
        ],
      });
      await clickCourse(container);
      expect(mockSendLinkEvent).toHaveBeenCalledWith('COURSE_PAGE?courseId=course:9');
    });

    it('opens the instance preview for the instance matching the session instance name', async () => {
      const { container } = await renderCalendar({
        sessions: [
          course({
            courseInstanceName: 'Instance B',
            instances: [
              { id: 'course:9_55', name: 'Instance A' },
              { id: 'course:9_77', name: 'Instance B' },
            ],
          }),
        ],
      });
      await clickCourse(container);
      expect(mockSendLinkEvent).toHaveBeenCalledWith('INSTANCE_PREVIEW?courseId=course:9&instanceId=77');
    });

    it('opens the show-preview instance link when enrolled in the course but not in this instance', async () => {
      const { container } = await renderCalendar({
        sessions: [
          course({
            enrolled: true,
            enrolledToCourseInstance: false,
            courseInstanceName: 'Instance B',
            instances: [{ id: 'course:9_77', name: 'Instance B' }],
          }),
        ],
      });
      await clickCourse(container);
      expect(mockSendLinkEvent).toHaveBeenCalledWith('INSTANCE_SHOW?courseId=course:9&instanceId=77');
    });

    it('uses the plain instance preview when enrolled in this very instance', async () => {
      const { container } = await renderCalendar({
        sessions: [
          course({
            enrolled: true,
            enrolledToCourseInstance: true,
            courseInstanceName: 'Instance B',
            instances: [{ id: 'course:9_77', name: 'Instance B' }],
          }),
        ],
      });
      await clickCourse(container);
      expect(mockSendLinkEvent).toHaveBeenCalledWith('INSTANCE_PREVIEW?courseId=course:9&instanceId=77');
    });

    it.each([
      ['learningProgram', 'LP_PAGE?lpId=course:9'],
      ['certification', 'CERT_PAGE?certId=course:9'],
    ])('opens the %s page', async (loType, expected) => {
      const { container } = await renderCalendar({ sessions: [course({ loType })] });
      await clickCourse(container);
      expect(mockSendLinkEvent).toHaveBeenCalledWith(expected);
    });

    it.each(['jobAid', 'somethingElse'])('sends no target for %s learning objects', async loType => {
      const { container } = await renderCalendar({ sessions: [course({ loType })] });
      await clickCourse(container);
      expect(mockSendLinkEvent).toHaveBeenCalledTimes(1);
      expect(mockSendLinkEvent).toHaveBeenCalledWith(null);
    });

    it('does not send link events when the disableLinks prop is set', async () => {
      const { container } = await renderCalendar({
        sessions: [course()],
        props: { disableLinks: true },
      });
      await clickCourse(container);
      expect(mockSendLinkEvent).not.toHaveBeenCalled();
    });

    it('does not send link events when the widget config disables links', async () => {
      const { container } = await renderCalendar({
        sessions: [course()],
        widgetConfig: { disableLinks: true },
      });
      await clickCourse(container);
      expect(mockSendLinkEvent).not.toHaveBeenCalled();
    });

    it('sends the link when neither the prop nor the widget config disables links', async () => {
      const { container } = await renderCalendar({
        sessions: [course()],
        widgetConfig: { disableLinks: false },
        props: { disableLinks: false },
      });
      await clickCourse(container);
      expect(mockSendLinkEvent).toHaveBeenCalledTimes(1);
    });
  });

  describe('multi-day sessions', () => {
    const multi = (
      sd: [number, number, number, number],
      ed: [number, number, number, number],
      extra: Partial<SessionOpts> = {}
    ): SessionOpts => ({
      id: 'multi',
      sessionName: 'Multi',
      start: local(sd[0], sd[1], sd[2], sd[3]),
      end: local(ed[0], ed[1], ed[2], ed[3]),
      ...extra,
    });

    it('appears on every day it spans, including across week boundaries', async () => {
      const { container } = await renderCalendar({
        sessions: [multi([2024, 6, 6, 10], [2024, 6, 18, 12])],
      });
      expect(sessionDays(container)).toEqual(
        ['6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18']
      );
    });

    it('shows the daily slot (start time to end time) for each day', async () => {
      const s = multi([2024, 6, 10, 10], [2024, 6, 12, 12]);
      const { container } = await renderCalendar({ sessions: [s] });
      for (const day of [10, 11, 12]) {
        await click(dayButton(container, 2024, 6, day)!);
        expect(detailEntries(container)).toHaveLength(1);
        expect(timeTexts(container)[0]!.startsWith(`${fmt(local(2024, 6, 10, 10))} - ${fmt(local(2024, 6, 10, 12))} `)).toBe(true);
      }
      expect(sessionDays(container)).toEqual(['10', '11', '12']);
    });

    it('keeps the minutes of the end time in the daily slot', async () => {
      const { container } = await renderCalendar({
        sessions: [
          {
            id: 'mins',
            start: local(2024, 6, 10, 10, 15),
            end: local(2024, 6, 12, 12, 45),
          },
        ],
      });
      expect(sessionDays(container)).toEqual(['10', '11', '12']);
      await click(dayButton(container, 2024, 6, 11)!);
      expect(
        timeTexts(container)[0]!.startsWith(
          `${fmt(local(2024, 6, 10, 10, 15))} - ${fmt(local(2024, 6, 10, 12, 45))} `
        )
      ).toBe(true);
    });

    it('uses the clock time of the end date as the daily end time', async () => {
      const { container } = await renderCalendar({
        sessions: [multi([2024, 6, 10, 9], [2024, 6, 12, 17])],
      });
      await click(dayButton(container, 2024, 6, 11)!);
      expect(timeTexts(container)[0]!.startsWith(`${fmt(local(2024, 6, 10, 9))} - ${fmt(local(2024, 6, 10, 17))} `)).toBe(true);
    });

    it('handles sessions whose daily slot runs past midnight', async () => {
      const { container } = await renderCalendar({
        sessions: [multi([2024, 6, 10, 20], [2024, 6, 12, 6])],
      });
      expect(sessionDays(container)).toEqual(['10', '11']);
      await click(dayButton(container, 2024, 6, 11)!);
      expect(timeTexts(container)[0]!.startsWith(`${fmt(local(2024, 6, 10, 20))} - ${fmt(local(2024, 6, 10, 6))} `)).toBe(true);
    });

    it('treats identical start and end times of day as 24h slots and stops before overshooting the end', async () => {
      const { container } = await renderCalendar({
        sessions: [multi([2024, 6, 10, 10], [2024, 6, 12, 10])],
      });
      expect(sessionDays(container)).toEqual(['10', '11']);
      await click(dayButton(container, 2024, 6, 10)!);
      expect(timeTexts(container)[0]!.startsWith(`${fmt(local(2024, 6, 10, 10))} - ${fmt(local(2024, 6, 10, 10))} `)).toBe(true);
    });

    it('splits a session at the end of the month: only this month\'s days show in June', async () => {
      const { container } = await renderCalendar({
        sessions: [multi([2024, 6, 28, 10], [2024, 7, 2, 12])],
      });
      expect(sessionDays(container)).toEqual(['28', '29', '30']);
    });

    it('splits a session at the start of the month: only this month\'s days show in July', async () => {
      const { container } = await renderCalendar({
        sessions: [multi([2024, 6, 28, 10], [2024, 7, 2, 12])],
      });
      await nextMonth(container);
      expect(sessionDays(container)).toEqual(['1', '2']);
    });

    it('shows a session spanning the whole month on every day of the month', async () => {
      const { container } = await renderCalendar({
        sessions: [multi([2024, 5, 20, 10], [2024, 7, 10, 12])],
      });
      expect(sessionDays(container)).toHaveLength(30);
    });

    it('does not show sessions that end before the month starts or start after it ends', async () => {
      const { container } = await renderCalendar({
        sessions: [
          multi([2024, 4, 10, 10], [2024, 5, 20, 12], { id: 'before' }),
          multi([2024, 7, 1, 0], [2024, 7, 3, 12], { id: 'after' }),
        ],
      });
      expect(sessionDays(container)).toEqual([]);
    });

    it('includes single-day sessions starting exactly at the first and last instant of the month', async () => {
      const { container } = await renderCalendar({
        sessions: [
          {
            id: 'first',
            start: new Date(2024, 5, 1, 0, 0, 0, 0),
            end: new Date(2024, 5, 1, 1, 0, 0, 0),
          },
          {
            id: 'last',
            start: new Date(2024, 5, 30, 23, 59, 59, 999),
            end: new Date(2024, 6, 1, 0, 59, 59, 999),
          },
        ],
      });
      expect(sessionDays(container)).toEqual(['1', '30']);
    });

    it('excludes a single-day session that started just before the month', async () => {
      const { container } = await renderCalendar({
        sessions: [
          {
            id: 'prev',
            start: new Date(2024, 4, 31, 23, 0, 0, 0),
            end: new Date(2024, 5, 1, 0, 30, 0, 0),
          },
        ],
      });
      expect(sessionDays(container)).toEqual([]);
    });

    it('caps very long sessions at one year of daily slots', async () => {
      const long = multi([2024, 1, 1, 10], [2025, 12, 31, 12]);
      const dec = await renderCalendar({ sessions: [long], now: local(2024, 12, 15) });
      expect(sessionDays(dec.container).slice(-2)).toEqual(['30', '31']);
      dec.unmount();
      const jan = await renderCalendar({ sessions: [long], now: local(2025, 1, 15) });
      expect(sessionDays(jan.container)).toEqual([]);
    });
  });

  describe.each([
    ['Asia/Kolkata', 'India Time', '+05:30', 330, '11', /^1:30\sAM - 3:30\sAM India Time - Kolkata \(.+: \+05:30\)$/],
    ['America/Los_Angeles', 'Pacific Time', '-07:00', -420, '10', /^1:00\sPM - 3:00\sPM Pacific Time - Los_Angeles \(.+: -07:00\)$/],
  ])('user timezone %s', (zoneId, name, code, offset, expectedDay, expectedText) => {
    const account = {
      id: 'acc:1',
      timeZones: [
        { id: 'tz', _transient: null, name, timeZoneCode: 'TZ1', utcOffset: offset, utcOffsetCode: code, zoneId },
      ],
    };
    // 20:00-22:00 UTC on 10 June, shown in the user's zone whatever the machine timezone is
    const utcSession: SessionOpts = {
      id: 'utc',
      sessionName: 'Late UTC',
      start: new Date(Date.UTC(2024, 5, 10, 20, 0)),
      end: new Date(Date.UTC(2024, 5, 10, 22, 0)),
    };
    const day = Number(expectedDay);

    it('places sessions on the calendar day of the user\'s timezone', async () => {
      const user = { id: 'user:123', timeZoneCode: 'TZ1', account };
      const { container } = await renderCalendar({ user, sessions: [utcSession] });
      expect(sessionDays(container)).toEqual([expectedDay]);
    });

    it('shows session times and timezone label in the user\'s timezone', async () => {
      const user = { id: 'user:123', timeZoneCode: 'TZ1', account };
      const { container } = await renderCalendar({ user, sessions: [utcSession] });
      await click(dayButton(container, 2024, 6, day)!);
      expect(timeTexts(container)[0]).toMatch(expectedText);
    });

    it('falls back to the account timezone when the user has none', async () => {
      const user = { id: 'user:123', account: { ...account, timeZoneCode: 'TZ1' } };
      const { container } = await renderCalendar({ user, sessions: [utcSession] });
      expect(sessionDays(container)).toEqual([expectedDay]);
      await click(dayButton(container, 2024, 6, day)!);
      expect(timeTexts(container)[0]).toMatch(expectedText);
    });
  });
});
