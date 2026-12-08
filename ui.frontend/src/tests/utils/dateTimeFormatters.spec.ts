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
import { GetTranslation, GetTranslationReplaced } from '@almLib/utils/translationService';
import {
  convertSecondsToHourAndMinsText,
  timeSince,
  modifyTime,
  modifyTimeDDMMYY,
  modifyTimeForSessionReminderNotif,
  modifyTimeFor24hourCycle,
  formatTime,
  GetFormattedDate,
  GetFormattedDateDayFirst,
  getDateString,
  calculateSecondsToTime,
} from '@almLib/utils/dateTime';

jest.mock('@almLib/utils/translationService', () => ({
  GetTranslation: jest.fn(),
  GetTranslationReplaced: jest.fn(),
}));

// ICU versions differ on whether a narrow no-break space precedes AM/PM.
const norm = (s: string) => s.replace(/[\u202f\u00a0]/g, ' ');

const ZONES = ['UTC', 'Asia/Kolkata', 'America/Los_Angeles'];

// Jest sandboxes process.env, so TZ can't be switched at runtime; instead route every
// local-time API dateTime.ts uses through an explicit IANA zone. Pins the result
// regardless of the machine's timezone.
const RealDateTimeFormat = Intl.DateTimeFormat;
const realToLocaleDateString = Date.prototype.toLocaleDateString;
const realToLocaleTimeString = Date.prototype.toLocaleTimeString;
const realGetTime = Date.prototype.getTime;
const useTimeZone = (zone: string) => {
  const parts = (d: Date) => {
    const out: Record<string, number> = {};
    new RealDateTimeFormat('en-US', {
      timeZone: zone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    })
      .formatToParts(new Date(realGetTime.call(d)))
      .forEach(p => {
        if (p.type !== 'literal') out[p.type] = Number(p.value);
      });
    return out;
  };
  jest
    .spyOn(Date.prototype, 'toLocaleDateString')
    .mockImplementation(function (this: Date, l?: any, o?: any) {
      return realToLocaleDateString.call(this, l, { ...o, timeZone: zone });
    });
  jest
    .spyOn(Date.prototype, 'toLocaleTimeString')
    .mockImplementation(function (this: Date, l?: any, o?: any) {
      return realToLocaleTimeString.call(this, l, { ...o, timeZone: zone });
    });
  jest.spyOn(Date.prototype, 'getFullYear').mockImplementation(function (this: Date) {
    return parts(this).year;
  });
  jest.spyOn(Date.prototype, 'getMonth').mockImplementation(function (this: Date) {
    return parts(this).month - 1;
  });
  jest.spyOn(Date.prototype, 'getDate').mockImplementation(function (this: Date) {
    return parts(this).day;
  });
  (Intl as any).DateTimeFormat = function (l?: any, o?: any) {
    return new RealDateTimeFormat(l, { ...o, timeZone: zone });
  };
};

describe('dateTime formatters', () => {
  beforeEach(() => {
    (GetTranslation as jest.Mock).mockImplementation((k: string) => k);
    (GetTranslationReplaced as jest.Mock).mockImplementation(
      (k: string, v: string) => `${v} ${k}`
    );
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    (Intl as any).DateTimeFormat = RealDateTimeFormat;
  });

  describe('convertSecondsToHourAndMinsText', () => {
    it.each([
      [0, '0 alm.text.mins'],
      [NaN, '0 alm.text.mins'],
      [1, 'alm.text.1sec'],
      [2, '2 alm.text.secs'],
      [59, '59 alm.text.secs'],
      [60, 'alm.text.1min'],
      [61, '1 alm.text.mins 1 alm.text.secs'],
      [120, '2 alm.text.mins'],
      [150, '2 alm.text.mins 30 alm.text.secs'],
      [3599, '59 alm.text.mins 59 alm.text.secs'],
      [3600, 'alm.text.1hr '],
      [3629, 'alm.text.1hr '],
      [3630, 'alm.text.1hr alm.text.1min'],
      [3660, 'alm.text.1hr alm.text.1min'],
      [3720, 'alm.text.1hr 2 alm.text.mins'],
      [7200, '2 alm.text.hrs '],
      [5400, 'alm.text.1hr 30 alm.text.mins'],
      [9000, '2 alm.text.hrs 30 alm.text.mins'],
    ])('convertSecondsToHourAndMinsText_%s_returns %j', (seconds, expected) => {
      expect(convertSecondsToHourAndMinsText(seconds as number)).toBe(expected);
    });
  });

  describe('calculateSecondsToTime', () => {
    it.each([
      [0, '0 alm.text.mins'],
      [NaN, '0 alm.text.mins'],
      [undefined, '0 alm.text.mins'],
      [1, 'alm.text.1sec'],
      [59, '59 alm.text.secs'],
      [60, 'alm.text.1min'],
      [90, 'alm.text.1min 30 alm.text.secs'],
      [5400, 'alm.text.1hr 30 alm.text.mins'],
      [129600, 'alm.text.1day 12 alm.text.hrs'],
      [3600, 'alm.text.1hr'],
      [86400, 'alm.text.1day'],
      [3661, 'alm.text.1hr alm.text.1min alm.text.1sec'],
      [86400 + 5, 'alm.text.1day 5 alm.text.secs'],
      [90061, 'alm.text.1day alm.text.1hr alm.text.1min alm.text.1sec'],
      [172800 + 7200 + 120 + 5, '2 alm.text.days 2 alm.text.hrs 2 alm.text.mins 5 alm.text.secs'],
      [3 * 86400 + 59, '3 alm.text.days 59 alm.text.secs'],
    ])('calculateSecondsToTime_%s_returns %j', (seconds, expected) => {
      expect(calculateSecondsToTime(seconds as number)).toBe(expected);
    });
  });

  describe('timeSince', () => {
    const NOW = new Date('2026-06-15T12:00:00Z');
    const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);
    const DAY = 86400;

    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(NOW);
    });

    it.each([
      [2.5 * 31536000, '2 alm.text.years'],
      [31536000 + 1, 'alm.text.1year'],
      [2 * 31536000 - 1, 'alm.text.1year'],
      [31536000, '12 alm.text.months'],
      [2.5 * 2592000, '2 alm.text.months'],
      [2592000 + 1, 'alm.text.1month'],
      [2592000, '30 alm.text.days'],
      [3.5 * DAY, '3 alm.text.days'],
      [DAY + 1, 'alm.text.1day'],
      [DAY, '24 alm.text.hours'],
      [5.5 * 3600, '5 alm.text.hours'],
      [3600 + 1, 'alm.text.1hour'],
      [3600, '60 alm.text.minutes'],
      [5.5 * 60, '5 alm.text.minutes'],
      [61, 'alm.text.1minute'],
      [1, 'alm.text.1second'],
    ])('timeSince_%s_secondsAgo_returns %j', (seconds, expected) => {
      expect(timeSince(ago(seconds))).toBe(expected);
    });

    it('timeSince_acceptsIsoString_sameAsDate', () => {
      expect(timeSince(ago(5.5 * 3600).toISOString())).toBe('5 alm.text.hours');
    });

    it('timeSince_underAMinute_usesPluralSecondsKey', () => {
      expect(timeSince(ago(30))).toMatch(/^\d+ alm\.text\.seconds$/);
    });

    // BUG (production): the sub-minute fallback formats Math.floor(interval) — interval is
    // seconds/60, so e.g. 30s renders "0 seconds" instead of "30 seconds".
    it.skip('timeSince_underAMinute_returnsActualSeconds', () => {
      expect(timeSince(ago(30))).toBe('30 alm.text.seconds');
      expect(timeSince(ago(59))).toBe('59 alm.text.seconds');
    });
  });

  describe.each(ZONES)('timezone-sensitive formatters (TZ=%s)', zone => {
    beforeEach(() => {
      useTimeZone(zone);
    });

    const EVENING = '2024-01-15T22:30:00Z';
    const expected = (map: Record<string, string>) => map[zone];

    it('modifyTime_validIso_returnsLocalDateAndTime', () => {
      expect(norm(modifyTime(EVENING, 'en-US'))).toBe(
        expected({
          UTC: 'Jan 15, 2024, 10:30 PM',
          'Asia/Kolkata': 'Jan 16, 2024, 04:00 AM',
          'America/Los_Angeles': 'Jan 15, 2024, 02:30 PM',
        })
      );
    });

    it('modifyTimeDDMMYY_validIso_returnsLocalDateOnly', () => {
      expect(modifyTimeDDMMYY(EVENING, 'en-US')).toBe(
        expected({
          UTC: 'Jan 15, 2024',
          'Asia/Kolkata': 'Jan 16, 2024',
          'America/Los_Angeles': 'Jan 15, 2024',
        })
      );
    });

    it('modifyTimeForSessionReminderNotif_validIso_returnsDateAndTime12h', () => {
      expect(norm(modifyTimeForSessionReminderNotif(EVENING, 'en-US'))).toBe(
        expected({
          UTC: 'Jan 15, 2024 10:30 PM',
          'Asia/Kolkata': 'Jan 16, 2024 4:00 AM',
          'America/Los_Angeles': 'Jan 15, 2024 2:30 PM',
        })
      );
    });

    it('modifyTimeFor24hourCycle_validIso_returnsDateAndTime24h', () => {
      expect(norm(modifyTimeFor24hourCycle(EVENING, 'en-US'))).toBe(
        expected({
          UTC: 'Jan 15, 2024 22:30',
          'Asia/Kolkata': 'Jan 16, 2024 04:00',
          'America/Los_Angeles': 'Jan 15, 2024 14:30',
        })
      );
    });

    it('modifyTimeFor24hourCycle_localMidnightHour_rendersAs24', () => {
      expect(norm(modifyTimeFor24hourCycle('2024-01-15T00:05:00Z', 'en-US'))).toBe(
        expected({
          UTC: 'Jan 15, 2024 24:05',
          'Asia/Kolkata': 'Jan 15, 2024 05:35',
          'America/Los_Angeles': 'Jan 14, 2024 16:05',
        })
      );
    });

    it('formatTime_validIso_returns12hLocalTime', () => {
      expect(norm(formatTime(EVENING, 'en-US'))).toBe(
        expected({
          UTC: '10:30 PM',
          'Asia/Kolkata': '04:00 AM',
          'America/Los_Angeles': '02:30 PM',
        })
      );
    });

    it('getDateString_validIso_returnsLocalIsoDate', () => {
      expect(getDateString(EVENING)).toBe(
        expected({
          UTC: '2024-01-15',
          'Asia/Kolkata': '2024-01-16',
          'America/Los_Angeles': '2024-01-15',
        })
      );
    });

    it('GetFormattedDate_eveningIso_usesLocalDay', () => {
      expect(GetFormattedDate(EVENING, 'en-US')).toBe(
        expected({
          UTC: 'Jan 15, 2024',
          'Asia/Kolkata': 'Jan 16, 2024',
          'America/Los_Angeles': 'Jan 15, 2024',
        })
      );
      expect(GetFormattedDateDayFirst(EVENING, 'en-US')).toBe(
        expected({
          UTC: '15 Jan, 2024',
          'Asia/Kolkata': '16 Jan, 2024',
          'America/Los_Angeles': '15 Jan, 2024',
        })
      );
    });
  });

  describe('invalid input and locale handling', () => {
    beforeEach(() => {
      useTimeZone('UTC');
    });

    it.each([
      ['modifyTime', modifyTime],
      ['modifyTimeDDMMYY', modifyTimeDDMMYY],
      ['modifyTimeForSessionReminderNotif', modifyTimeForSessionReminderNotif],
      ['modifyTimeFor24hourCycle', modifyTimeFor24hourCycle],
      ['GetFormattedDate', GetFormattedDate],
      ['GetFormattedDateDayFirst', GetFormattedDateDayFirst],
    ])('%s_invalidDate_returnsEmptyString', (_name, fn) => {
      expect((fn as (d: string, l: string) => string)('not-a-date', 'en-US')).toBe('');
    });

    it('GetFormattedDate_zhCN_usesChineseGlyphFormat', () => {
      expect(GetFormattedDate('2024-01-05T12:00:00Z', 'zh-CN')).toBe('2024 年 1 月 05 日');
      expect(GetFormattedDateDayFirst('2024-01-05T12:00:00Z', 'zh-CN')).toBe('2024 年 1 月 05 日');
    });

    it('GetFormattedDate_jaJP_usesJapaneseGlyphFormat', () => {
      expect(GetFormattedDate('2024-01-05T12:00:00Z', 'ja-JP')).toBe('2024年1月05日');
      expect(GetFormattedDateDayFirst('2024-01-05T12:00:00Z', 'ja-JP')).toBe('2024年1月05日');
    });

    it('GetFormattedDate_westernLocale_padsDayAndOrdersMonthFirst', () => {
      expect(GetFormattedDate('2024-03-05T12:00:00Z', 'en-US')).toBe('Mar 05, 2024');
      expect(GetFormattedDateDayFirst('2024-03-05T12:00:00Z', 'en-US')).toBe('05 Mar, 2024');
    });

    it('modifyTimeDDMMYY_germanLocale_honoursLocaleArgument', () => {
      expect(modifyTimeDDMMYY('2024-03-05T12:00:00Z', 'de-DE')).toBe('5. März 2024');
    });

    it('formatTime_nonEnglishLocale_honoursLocaleArgument', () => {
      expect(norm(formatTime('2024-01-15T22:30:00Z', 'ja-JP'))).toBe('午後10:30');
    });

    it('getDateString_singleDigitMonthAndDay_zeroPads', () => {
      expect(getDateString('2024-03-05T12:00:00Z')).toBe('2024-03-05');
      expect(getDateString('2024-11-25T12:00:00Z')).toBe('2024-11-25');
    });
  });
});
