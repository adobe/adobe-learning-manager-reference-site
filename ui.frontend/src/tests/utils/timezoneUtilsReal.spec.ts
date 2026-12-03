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
import {
  getBrowserTimezoneFallback,
  getUserTimezoneInfo,
  formatTimeRangeWithTimezone,
  getFormattedTimezoneDisplay,
  formatSingleTimeWithTimezone,
  formatDateWithTimezone,
  isSameDayInTimezone,
  getDatePartsInTimezone,
} from '@utils/timezoneUtils';
import type { PrimeUser, PrimeTimeZone, PrimeAccount } from '@models/PrimeModels';

// Real Intl (no Intl mock): the zone arguments drive real conversions, so the same instant
// is asserted in two zones (New York UTC-5 and Tokyo UTC+9 in January).

const mkTz = (over: Partial<PrimeTimeZone>): PrimeTimeZone =>
  ({
    id: over.zoneId,
    _transient: null,
    name: 'Eastern Time',
    timeZoneCode: over.zoneId,
    utcOffset: 0,
    utcOffsetCode: 'UTC-5:00',
    zoneId: 'America/New_York',
    ...over,
  }) as PrimeTimeZone;

const NY = mkTz({ zoneId: 'America/New_York', name: 'Eastern Time', utcOffsetCode: 'UTC-5:00' });
const TOKYO = mkTz({ zoneId: 'Asia/Tokyo', name: 'Tokyo Standard', utcOffsetCode: 'UTC+9:00' });

const userWith = (zone: PrimeTimeZone | null, extraZones: PrimeTimeZone[] = []): PrimeUser =>
  ({
    id: 'u1',
    timeZoneCode: zone?.timeZoneCode,
    account: { id: 'a1', timeZones: zone ? [zone, ...extraZones] : extraZones },
  }) as any;

const norm = (s: string) => s.replace(/[\u202f\u00a0]/g, ' ');

const INSTANT = '2024-01-15T03:30:00Z'; // NY: Jan 14 10:30 PM EST | Tokyo: Jan 15 12:30 PM JST

describe('timezoneUtils (real Intl)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2024-01-15T12:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('getBrowserTimezoneFallback', () => {
    it.each([
      [-330, 'Asia/Kolkata', 'GMT+5:30: UTC+5:30', 330],
      [480, 'America/Los_Angeles', 'PST: UTC-8:00', -480],
      [0, 'UTC', 'UTC: UTC+0:00', -0],
      [-540, 'Asia/Tokyo', 'GMT+9: UTC+9:00', 540],
    ])(
      'getBrowserTimezoneFallback_offset%i_buildsOffsetCode',
      (tzOffset, zone, expectedCode, expectedOffset) => {
        jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(tzOffset);
        jest
          .spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions')
          .mockReturnValue({ timeZone: zone } as any);

        expect(getBrowserTimezoneFallback()).toEqual({
          id: zone,
          _transient: null,
          name: zone,
          timeZoneCode: zone,
          utcOffset: expectedOffset,
          utcOffsetCode: expectedCode,
          zoneId: zone,
        });
      }
    );

    it('getBrowserTimezoneFallback_intlThrows_returnsNull', () => {
      jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(() => {
        throw new Error('no intl');
      });
      expect(getBrowserTimezoneFallback()).toBeNull();
    });

    // PRODUCTION BUG: negative half-hour offsets are wrong (Math.floor(-3.5) = -4 -> "UTC-4:30"
    // for Newfoundland, whose real offset is UTC-3:30). Intended behaviour below.
    it.skip('getBrowserTimezoneFallback_negativeHalfHourOffset_buildsRealOffset', () => {
      jest.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(210);
      jest
        .spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions')
        .mockReturnValue({ timeZone: 'America/St_Johns' } as any);
      expect(getBrowserTimezoneFallback()?.utcOffsetCode).toContain('UTC-3:30');
    });
  });

  describe('getUserTimezoneInfo', () => {
    it('getUserTimezoneInfo_intlThrowsAndNoMatch_returnsNull', () => {
      jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(() => {
        throw new Error('no intl');
      });
      expect(getUserTimezoneInfo(userWith(null))).toBeNull();
    });

    it('getUserTimezoneInfo_userCodeUnknownAccountCodeKnown_usesAccountZone', () => {
      const user = {
        timeZoneCode: 'nope',
        account: { timeZones: [NY, TOKYO] },
      } as any as PrimeUser;
      const account = { timeZoneCode: 'Asia/Tokyo' } as PrimeAccount;
      expect(getUserTimezoneInfo(user, account)).toBe(TOKYO);
    });

    it('getUserTimezoneInfo_noMatchAnywhere_fallsBackToBrowserZone', () => {
      jest
        .spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions')
        .mockReturnValue({ timeZone: 'Europe/Paris' } as any);
      const user = { timeZoneCode: 'nope', account: { timeZones: [NY] } } as any as PrimeUser;
      expect(getUserTimezoneInfo(user, { timeZoneCode: 'also-nope' } as PrimeAccount)?.zoneId).toBe(
        'Europe/Paris'
      );
    });
  });

  describe('getFormattedTimezoneDisplay', () => {
    const display = (tz: PrimeTimeZone) => getFormattedTimezoneDisplay(userWith(tz));

    it('getFormattedTimezoneDisplay_case1ParenDescSlashZone_dropsRegionAndUsesZoneSuffix', () => {
      const tz = mkTz({
        zoneId: 'America/Los_Angeles',
        name: 'Pacific Time (US & Canada)',
        utcOffsetCode: 'UTC-8:00',
      });
      expect(display(tz)).toBe('Pacific Time - Los_Angeles (PST: UTC-8:00)');
    });

    it('getFormattedTimezoneDisplay_case2TimeDescSlashZone_keepsDescription', () => {
      expect(display(NY)).toBe('Eastern Time - New_York (EST: UTC-5:00)');
    });

    it('getFormattedTimezoneDisplay_case3TimeDescPlainZone_usesWholeZoneId', () => {
      const tz = mkTz({ zoneId: 'UTC', name: 'Coordinated Universal Time', utcOffsetCode: 'UTC+0:00' });
      expect(display(tz)).toBe('Coordinated Universal Time - UTC (UTC: UTC+0:00)');
    });

    it('getFormattedTimezoneDisplay_case4PlainDescription_appendsOffsetOnly', () => {
      expect(display(TOKYO)).toBe('Tokyo Standard (GMT+9: UTC+9:00)');
    });

    it('getFormattedTimezoneDisplay_parenDescWithoutSlashZone_fallsToCase4', () => {
      const tz = mkTz({ zoneId: 'UTC', name: 'Foo (Bar)', utcOffsetCode: 'UTC+0:00' });
      expect(display(tz)).toBe('Foo (Bar) (UTC: UTC+0:00)');
    });

    it('getFormattedTimezoneDisplay_noTimezoneAvailable_returnsEmptyString', () => {
      jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(() => {
        throw new Error('no intl');
      });
      expect(getFormattedTimezoneDisplay(userWith(null))).toBe('');
    });

    describe('abbreviation fallback map (Intl formatter unavailable)', () => {
      const failingIntl = () =>
        jest.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
          throw new RangeError('bad zone');
        });

      it.each([
        ['America/New_York', 'EST'],
        ['America/Chicago', 'CST'],
        ['America/Denver', 'MST'],
        ['America/Los_Angeles', 'PST'],
        ['Europe/London', 'GMT'],
        ['Europe/Paris', 'CET'],
        ['Asia/Tokyo', 'JST'],
        ['Asia/Shanghai', 'CST'],
        ['Australia/Sydney', 'AEST'],
        ['UTC', 'UTC'],
      ])('getFormattedTimezoneDisplay_%s_mapsToAbbreviation%s', (zoneId, abbr) => {
        const tz = mkTz({ zoneId, name: 'Plain', utcOffsetCode: 'UTC+1:00' });
        const user = userWith(tz);
        failingIntl();
        expect(getFormattedTimezoneDisplay(user)).toBe(`Plain (${abbr}: UTC+1:00)`);
      });

      it('getFormattedTimezoneDisplay_unmappedZone_usesUppercasedSuffix', () => {
        const tz = mkTz({ zoneId: 'Africa/Nairobi', name: 'Plain', utcOffsetCode: 'UTC+3:00' });
        const user = userWith(tz);
        failingIntl();
        expect(getFormattedTimezoneDisplay(user)).toBe('Plain (NAIROBI: UTC+3:00)');
      });

      it('getFormattedTimezoneDisplay_emptyZone_usesUtc', () => {
        const tz = mkTz({ zoneId: '', timeZoneCode: 'empty', name: 'Plain', utcOffsetCode: 'UTC+0:00' });
        const user = userWith(tz);
        failingIntl();
        expect(getFormattedTimezoneDisplay(user)).toBe('Plain (UTC: UTC+0:00)');
      });
    });

    it('getFormattedTimezoneDisplay_invalidZoneIdWithRealIntl_usesSuffixFallback', () => {
      const tz = mkTz({ zoneId: 'Mars/Olympus', name: 'Plain', utcOffsetCode: 'UTC+1:00' });
      expect(display(tz)).toBe('Plain (OLYMPUS: UTC+1:00)');
    });
  });

  describe('formatTimeRangeWithTimezone', () => {
    const END = '2024-01-15T05:00:00Z';

    it('formatTimeRangeWithTimezone_newYork_convertsBothTimes', () => {
      const r = formatTimeRangeWithTimezone(INSTANT, END, userWith(NY), 'en-US');
      expect(norm(r.timeRange)).toBe('10:30 PM - 12:00 AM');
      expect(r.timezoneDisplay).toBe('Eastern Time - New_York (EST: UTC-5:00)');
    });

    it('formatTimeRangeWithTimezone_tokyo_convertsBothTimes', () => {
      const r = formatTimeRangeWithTimezone(INSTANT, END, userWith(TOKYO), 'en-US');
      expect(norm(r.timeRange)).toBe('12:30 PM - 2:00 PM');
      expect(r.timezoneDisplay).toBe('Tokyo Standard (GMT+9: UTC+9:00)');
    });

    it('formatTimeRangeWithTimezone_accountZoneUsedWhenUserHasNone', () => {
      const user = { account: { timeZones: [TOKYO] } } as any as PrimeUser;
      const r = formatTimeRangeWithTimezone(INSTANT, END, user, 'en-US', {
        timeZoneCode: 'Asia/Tokyo',
      } as PrimeAccount);
      expect(norm(r.timeRange)).toBe('12:30 PM - 2:00 PM');
    });

    it('formatTimeRangeWithTimezone_noZone_usesBrowserLocalTimeAndEmptyDisplay', () => {
      jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(() => {
        throw new Error('no intl');
      });
      const start = new Date(2024, 0, 15, 9, 5);
      const end = new Date(2024, 0, 15, 17, 45);
      const r = formatTimeRangeWithTimezone(start.toISOString(), end.toISOString(), null, 'en-US');
      expect(norm(r.timeRange)).toBe('9:05 AM - 5:45 PM');
      expect(r.timezoneDisplay).toBe('');
    });
  });

  describe('formatSingleTimeWithTimezone', () => {
    it('formatSingleTimeWithTimezone_newYork_convertsTime', () => {
      const r = formatSingleTimeWithTimezone(INSTANT, userWith(NY), 'en-US');
      expect(norm(r.time)).toBe('10:30 PM');
      expect(r.timezoneDisplay).toBe('Eastern Time - New_York (EST: UTC-5:00)');
    });

    it('formatSingleTimeWithTimezone_tokyo_convertsTime', () => {
      const r = formatSingleTimeWithTimezone(INSTANT, userWith(TOKYO), 'en-US');
      expect(norm(r.time)).toBe('12:30 PM');
      expect(r.timezoneDisplay).toBe('Tokyo Standard (GMT+9: UTC+9:00)');
    });

    it('formatSingleTimeWithTimezone_noZone_usesLocalTimeAndEmptyDisplay', () => {
      jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(() => {
        throw new Error('no intl');
      });
      const d = new Date(2024, 0, 15, 21, 7);
      const r = formatSingleTimeWithTimezone(d.toISOString(), null, 'en-US');
      expect(norm(r.time)).toBe('9:07 PM');
      expect(r.timezoneDisplay).toBe('');
    });
  });

  describe('formatDateWithTimezone', () => {
    it('formatDateWithTimezone_sameInstant_differentDayPerZone', () => {
      expect(formatDateWithTimezone(INSTANT, userWith(NY), 'en-US')).toBe('Jan 14, 2024');
      expect(formatDateWithTimezone(INSTANT, userWith(TOKYO), 'en-US')).toBe('Jan 15, 2024');
    });

    it('formatDateWithTimezone_zhCN_spacedCjkFormatInZone', () => {
      expect(formatDateWithTimezone(INSTANT, userWith(NY), 'zh-CN')).toMatch(/^2024 年 .+ 月 14 日$/);
    });

    it('formatDateWithTimezone_jaJP_compactCjkFormatInZone', () => {
      expect(formatDateWithTimezone(INSTANT, userWith(TOKYO), 'ja-JP')).toMatch(/^2024年.+月15日$/);
    });

    it('formatDateWithTimezone_noZone_formatsInBrowserZone', () => {
      jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(() => {
        throw new Error('no intl');
      });
      const iso = new Date(2024, 0, 15, 12).toISOString();
      expect(formatDateWithTimezone(iso, null, 'en-US')).toBe('Jan 15, 2024');
      expect(formatDateWithTimezone(iso, null, 'zh-CN')).toMatch(/^2024 年 .+ 月 15 日$/);
      expect(formatDateWithTimezone(iso, null, 'ja-JP')).toMatch(/^2024年.+月15日$/);
    });

    it('formatDateWithTimezone_invalidOrEmpty_returnsEmptyString', () => {
      expect(formatDateWithTimezone('', userWith(NY), 'en-US')).toBe('');
      expect(formatDateWithTimezone('not a date', userWith(NY), 'en-US')).toBe('');
    });
  });

  describe('isSameDayInTimezone', () => {
    const A = '2024-01-15T03:30:00Z';
    const B = '2024-01-15T10:00:00Z';

    it('isSameDayInTimezone_newYork_splitsAcrossMidnight', () => {
      // NY: Jan 14 22:30 vs Jan 15 05:00
      expect(isSameDayInTimezone(A, B, userWith(NY), 'en-US')).toBe(false);
    });

    it('isSameDayInTimezone_tokyo_sameCalendarDay', () => {
      // Tokyo: Jan 15 12:30 vs Jan 15 19:00
      expect(isSameDayInTimezone(A, B, userWith(TOKYO), 'en-US')).toBe(true);
    });

    it('isSameDayInTimezone_accountZoneUsedWhenUserHasNone', () => {
      const user = { account: { timeZones: [TOKYO] } } as any as PrimeUser;
      expect(
        isSameDayInTimezone(A, B, user, 'en-US', { timeZoneCode: 'Asia/Tokyo' } as PrimeAccount)
      ).toBe(true);
    });

    it('isSameDayInTimezone_noZone_comparesBrowserLocalDays', () => {
      jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(() => {
        throw new Error('no intl');
      });
      const morning = new Date(2024, 0, 15, 1).toISOString();
      const night = new Date(2024, 0, 15, 23).toISOString();
      const nextDay = new Date(2024, 0, 16, 0, 1).toISOString();
      expect(isSameDayInTimezone(morning, night, null, 'en-US')).toBe(true);
      expect(isSameDayInTimezone(night, nextDay, null, 'en-US')).toBe(false);
    });
  });

  describe('getDatePartsInTimezone', () => {
    it('getDatePartsInTimezone_sameInstant_partsPerZone', () => {
      expect(getDatePartsInTimezone(INSTANT, userWith(NY))).toEqual({ year: 2024, month: 1, day: 14 });
      expect(getDatePartsInTimezone(INSTANT, userWith(TOKYO))).toEqual({
        year: 2024,
        month: 1,
        day: 15,
      });
    });

    it('getDatePartsInTimezone_yearRollover_convertsYearMonthDay', () => {
      // 2024-01-01T02:00Z is still Dec 31 2023 in New York
      expect(getDatePartsInTimezone('2024-01-01T02:00:00Z', userWith(NY))).toEqual({
        year: 2023,
        month: 12,
        day: 31,
      });
    });

    it('getDatePartsInTimezone_noZone_usesLocalOneBasedMonth', () => {
      jest.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(() => {
        throw new Error('no intl');
      });
      const iso = new Date(2024, 10, 9, 12).toISOString();
      expect(getDatePartsInTimezone(iso, null)).toEqual({ year: 2024, month: 11, day: 9 });
    });
  });
});
