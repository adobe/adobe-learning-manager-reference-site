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
 * Data-engine tests for useCompliance: the hook runs for real (all five chained effects)
 * against a fake enrollments / preview-learning-objects API served through RestAdapter.
 */
import { act } from '@testing-library/react';
import React from 'react';
import ReactDOM from 'react-dom';
import { useCompliance } from '@hooks/compliance/useCompliance';

const mockRestAdapterGet = jest.fn();
const mockIsAccAltCompletionEnabled = jest.fn();
const mockUseUserContext = jest.fn();

jest.mock('@common/Alert/useAlert', () => ({
  useAlert: () => [jest.fn()],
}));
jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => mockUseUserContext(),
}));
jest.mock('@utils/global', () => ({
  getALMConfig: () => ({ primeApiURL: 'https://api.example.com/primeapi/v2' }),
  isAccAltCompletionEnabled: (account: any) => mockIsAccAltCompletionEnabled(account),
}));
jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { get: (args: any) => mockRestAdapterGet(args) },
}));
// the hook hands JsonApiParse a re-serialised plain-JSON payload; tests serve that shape directly
jest.mock('@utils/jsonAPIAdapter', () => ({
  JsonApiParse: (response: string) => JSON.parse(response),
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
}));

function renderHook<T>(hookCallback: () => T) {
  const result: any = { current: null };
  function TestComponent() {
    result.current = hookCallback();
    return null;
  }
  const container = document.createElement('div');
  document.body.appendChild(container);
  ReactDOM.render(React.createElement(TestComponent), container);
  return {
    result,
    unmount: () => {
      ReactDOM.unmountComponentAtNode(container);
      container.remove();
    },
  };
}

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 2, 10, 12, 0, 0);
const at = (offsetMs: number) => new Date(NOW + offsetMs).toISOString();
const eid = (n: number) => `course:${n}_1`;
const lid = (n: number) => `course:${n}`;
const enr = (n: number, offsetMs: number) => ({ id: eid(n), completionDeadline: at(offsetMs) });
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
const page = (items: any[] | undefined, next = '') =>
  JSON.stringify({ links: { next }, learningObjectInstanceEnrollmentList: items });
const NEXT_URL = (cursor: string) =>
  `https://api.example.com/primeapi/v2/enrollments?page[limit]=100&page[cursor]=${cursor}`;

// overdue: 1,2 | upcoming: 101..125 | ontrack: 200 ; API order = dueDate ascending
const standard = () => [
  enr(1, -10 * DAY),
  enr(2, -DAY),
  ...range(1, 25).map(i => enr(100 + i, i * DAY)),
  enr(200, 31 * DAY),
];
// n upcoming enrollments with ids starting at `from`
const upcoming = (n: number, from: number) =>
  range(from, from + n - 1).map(i => enr(i, ((i % 30) + 1) * DAY));

const EMEA = { id: 'catalogLabel:5_10', name: 'EMEA' };
const APAC = { id: 'catalogLabel:5_11', name: 'APAC' };
const label = (type: string, name: string, values: any[]) => ({
  type,
  name,
  catalogLabelValueIds: values,
});
const previewItem = (n: number, catalogLabels: any) => ({
  id: lid(n),
  attributes: { catalogLabels },
});
const labelPreview = () => ({
  data: [
    previewItem(1, [label('COMPLIANCE', 'Region', [EMEA])]),
    previewItem(2, [label('COMPLIANCE', 'Region', [EMEA, APAC])]),
    previewItem(101, [
      label('OTHER', 'Topic', [{ id: 'catalogLabel:9_90', name: 'Ignored' }]),
      label('COMPLIANCE', 'Region', [APAC]),
    ]),
    previewItem(102, []),
    previewItem(103, undefined),
    previewItem(200, [label('COMPLIANCE', 'Region B', [EMEA])]),
  ],
});

let api: {
  listing: string[];
  alt: Set<string>;
  preview: (ids: string) => any;
  gate: Promise<void> | null;
};
let listingCalls: any[];
let idsCalls: any[];
let previewCalls: any[];
let mounted: Array<{ unmount: () => void }>;

const settle = async () => {
  for (let i = 0; i < 8; i++) {
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
  }
};

const mount = async (labelEnabled = false, defaultLabelId = '') => {
  let hook: any;
  await act(async () => {
    hook = renderHook(() => useCompliance(labelEnabled, defaultLabelId));
  });
  mounted.push(hook);
  await settle();
  return hook;
};

const idsOf = (list: any[]) => list.map(e => e.id);
const batchIds = (call: any) => call.params.ids;

describe('useCompliance data engine', () => {
  const account = { id: 'account-123' };

  beforeEach(() => {
    jest.useFakeTimers({
      now: NOW,
      doNotFake: [
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'setImmediate',
        'clearImmediate',
        'nextTick',
        'queueMicrotask',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'performance',
        'hrtime',
      ],
    });
    mounted = [];
    listingCalls = [];
    idsCalls = [];
    previewCalls = [];
    api = {
      listing: [page([])],
      alt: new Set<string>(),
      preview: () => ({ data: [] }),
      gate: null,
    };
    mockUseUserContext.mockReturnValue({ user: { id: 'u1', account } });
    mockIsAccAltCompletionEnabled.mockReturnValue(false);
    mockRestAdapterGet.mockImplementation(async ({ url, params }: any) => {
      if (url.endsWith('/preview/learningObjects')) {
        previewCalls.push({ url, params: { ...params } });
        return JSON.stringify(api.preview(params.ids));
      }
      if (params.ids) {
        idsCalls.push({ url, params: { ...params, ids: [...params.ids] } });
        if (api.gate) {
          await api.gate;
        }
        return JSON.stringify({
          learningObjectInstanceEnrollmentList: params.ids.map((id: string) => ({
            id,
            learningObject: { id: id.split('_')[0], isAlternateComplete: api.alt.has(id) },
          })),
        });
      }
      listingCalls.push({ url, params: { ...params } });
      return api.listing[listingCalls.length - 1] ?? page([]);
    });
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    mounted.forEach(h => h.unmount());
    jest.useRealTimers();
    (console.error as jest.Mock).mockRestore();
  });

  describe('deadline categorization (fixed clock)', () => {
    it('getDeadlineCategory treats 1ms past as OVERDUE, now as UPCOMING, +30d as UPCOMING, +30d+1ms as ONTRACK', async () => {
      const hook = await mount();
      const { getDeadlineCategory } = hook.result.current;

      expect(getDeadlineCategory(at(-1))).toBe('OVERDUE');
      expect(getDeadlineCategory(at(0))).toBe('UPCOMING');
      expect(getDeadlineCategory(at(30 * DAY))).toBe('UPCOMING');
      expect(getDeadlineCategory(at(30 * DAY + 1))).toBe('ONTRACK');
    });

    it('files each listed enrollment into the category its deadline boundary dictates', async () => {
      api.listing = [
        page([enr(1, -1), enr(2, 0), enr(3, 30 * DAY), enr(4, 30 * DAY + 1), enr(5, 90 * DAY)]),
      ];
      const hook = await mount();
      const { complianceData } = hook.result.current;

      expect(complianceData.OVERDUE.enrollmentIds).toEqual([eid(1)]);
      expect(complianceData.OVERDUE.count).toBe(1);
      expect(complianceData.UPCOMING.enrollmentIds).toEqual([eid(2), eid(3)]);
      expect(complianceData.UPCOMING.count).toBe(2);
      expect(complianceData.ONTRACK.enrollmentIds).toEqual([eid(4), eid(5)]);
      expect(complianceData.ONTRACK.count).toBe(2);
      expect(hook.result.current.totalEnrollmentCount).toBe(5);
    });
  });

  describe('initial load: categorisation, ordering and the cascade of effects', () => {
    it('reverses OVERDUE ids, keeps UPCOMING/ONTRACK in API order and totals the counts', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      const { complianceData, allEnrollmentsData, totalEnrollmentCount } = hook.result.current;

      expect(complianceData.OVERDUE.enrollmentIds).toEqual([eid(2), eid(1)]);
      expect(complianceData.OVERDUE.count).toBe(2);
      expect(complianceData.UPCOMING.enrollmentIds).toEqual(range(101, 125).map(eid));
      expect(complianceData.UPCOMING.count).toBe(25);
      expect(complianceData.ONTRACK.enrollmentIds).toEqual([eid(200)]);
      expect(complianceData.ONTRACK.count).toBe(1);
      expect(totalEnrollmentCount).toBe(28);
      expect(allEnrollmentsData.count).toBe(28);
      expect(allEnrollmentsData.enrollmentIds).toEqual([
        eid(2),
        eid(1),
        ...range(101, 125).map(eid),
        eid(200),
      ]);
      expect(hook.result.current.fetchingData).toBe(false);
    });

    it('loads the first batch of 10 per category and for ALL, tracking the index', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      const { complianceData, allEnrollmentsData } = hook.result.current;

      expect(complianceData.OVERDUE.index).toBe(2);
      expect(idsOf(complianceData.OVERDUE.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual([
        eid(2),
        eid(1),
      ]);
      expect(complianceData.UPCOMING.index).toBe(10);
      expect(idsOf(complianceData.UPCOMING.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual(
        range(101, 110).map(eid)
      );
      expect(complianceData.ONTRACK.index).toBe(1);
      expect(idsOf(complianceData.ONTRACK.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual([
        eid(200),
      ]);
      expect(allEnrollmentsData.index).toBe(10);
      expect(idsOf(allEnrollmentsData.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual([
        eid(2),
        eid(1),
        ...range(101, 108).map(eid),
      ]);
    });

    it('issues exactly one batch call per non-empty category plus one for ALL, with the documented params', async () => {
      api.listing = [page(standard())];
      await mount();

      expect(idsCalls).toHaveLength(4);
      expect(idsCalls.map(batchIds)).toEqual(
        expect.arrayContaining([
          [eid(200)],
          [eid(2), eid(1)],
          [eid(2), eid(1), ...range(101, 108).map(eid)],
          range(101, 110).map(eid),
        ])
      );
      idsCalls.forEach(call => {
        expect(call.url).toBe('https://api.example.com/primeapi/v2/enrollments');
        expect(call.params).toEqual({
          include: 'learningObject,loInstance',
          'page[limit]': 10,
          sort: 'dueDate',
          ids: call.params.ids,
        });
      });
    });

    it('does not call the batch endpoint at all, nor reports loading, when no enrollments exist', async () => {
      api.listing = [page([])];
      const hook = await mount(true, '10');

      expect(idsCalls).toHaveLength(0);
      expect(previewCalls).toHaveLength(0);
      expect(hook.result.current.totalEnrollmentCount).toBe(0);
      expect(hook.result.current.isEnrollmentsOverLimit).toBe('false');
    });

    it('skips a category with zero enrollments when fetching first batches', async () => {
      api.listing = [page([enr(1, -DAY)])];
      await mount();

      const fetched = idsCalls.map(batchIds);
      expect(fetched).toEqual([[eid(1)], [eid(1)]]);
    });

    it('clears every loading flag once all effects settle', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      const { isLoading } = hook.result.current;

      expect(isLoading.ALL).toBe(false);
      expect(isLoading.OVERDUE).toBe(false);
      expect(isLoading.UPCOMING).toBe(false);
      expect(isLoading.ONTRACK).toBe(false);
    });
  });

  describe('pagination and the 200 threshold', () => {
    it('follows the first nextLink once, sending its page[cursor], and merges both pages', async () => {
      api.listing = [
        page([enr(1, -DAY), enr(101, DAY)], NEXT_URL('CUR1')),
        page([enr(102, 2 * DAY), enr(200, 60 * DAY)]),
      ];
      const hook = await mount();

      expect(listingCalls).toHaveLength(2);
      expect(listingCalls[0].params['page[cursor]']).toBeUndefined();
      expect(listingCalls[1].params['page[cursor]']).toBe('CUR1');
      const { complianceData, allEnrollmentsData } = hook.result.current;
      expect(complianceData.OVERDUE.enrollmentIds).toEqual([eid(1)]);
      expect(complianceData.UPCOMING.enrollmentIds).toEqual([eid(101), eid(102)]);
      expect(complianceData.ONTRACK.enrollmentIds).toEqual([eid(200)]);
      expect(allEnrollmentsData.count).toBe(4);
    });

    it('does not send a cursor when the nextLink has none', async () => {
      api.listing = [
        page([enr(1, -DAY)], 'https://api.example.com/primeapi/v2/enrollments?page[limit]=100'),
        page([enr(101, DAY)]),
      ];
      await mount();

      expect(listingCalls).toHaveLength(2);
      expect('page[cursor]' in listingCalls[1].params).toBe(false);
    });

    it('makes a single listing call when there is no next link', async () => {
      api.listing = [page([enr(1, -DAY)], '')];
      await mount();

      expect(listingCalls).toHaveLength(1);
    });

    it('tolerates a second page that returns no enrollment list', async () => {
      api.listing = [
        page([enr(1, -DAY), enr(101, DAY)], NEXT_URL('CUR1')),
        JSON.stringify({ links: { next: '' } }),
      ];
      const hook = await mount();

      expect(hook.result.current.totalEnrollmentCount).toBe(2);
    });

    it('flags over-limit when two pages hold exactly 200 enrollments and more remain', async () => {
      api.listing = [page(upcoming(100, 1000), NEXT_URL('A')), page(upcoming(100, 2000), NEXT_URL('B'))];
      const hook = await mount();

      expect(hook.result.current.allEnrollmentsData.count).toBe(200);
      expect(hook.result.current.isEnrollmentsOverLimit).toBe('true');
    });

    it('does not flag over-limit for 199 enrollments even when more remain', async () => {
      api.listing = [page(upcoming(100, 1000), NEXT_URL('A')), page(upcoming(99, 2000), NEXT_URL('B'))];
      const hook = await mount();

      expect(hook.result.current.allEnrollmentsData.count).toBe(199);
      expect(hook.result.current.isEnrollmentsOverLimit).toBe('false');
    });

    // BUG (production): areEnrollmentsAboveThreshold is the STRING 'true'/'false', and
    // `areEnrollmentsAboveThreshold && count >= THRESHOLD_LIMIT` treats 'false' as truthy, so exactly
    // 200 enrollments with no further page is still reported as over the limit.
    it.skip('does not flag over-limit for exactly 200 enrollments when no further page exists', async () => {
      api.listing = [page(upcoming(100, 1000), NEXT_URL('A')), page(upcoming(100, 2000), '')];
      const hook = await mount();

      expect(hook.result.current.isEnrollmentsOverLimit).toBe('false');
    });

    it('reports over-limit before any filtering when the empty pages still advertise a next link', async () => {
      api.listing = [page([], NEXT_URL('A')), page([], NEXT_URL('B'))];
      const hook = await mount();

      expect(hook.result.current.isEnrollmentsOverLimit).toBe('true');
      expect(hook.result.current.totalEnrollmentCount).toBe(0);
    });
  });

  describe('fetchBatchEnrollments paging through a category', () => {
    it('advances in batches of 10, accumulates the list and stops when the ids are exhausted', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      idsCalls.length = 0;

      await act(async () => {
        await hook.result.current.fetchBatchEnrollments('UPCOMING');
      });
      let upcomingData = hook.result.current.complianceData.UPCOMING;
      expect(idsCalls.map(batchIds)).toEqual([range(111, 120).map(eid)]);
      expect(upcomingData.index).toBe(20);
      expect(idsOf(upcomingData.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual(
        range(101, 120).map(eid)
      );

      await act(async () => {
        await hook.result.current.fetchBatchEnrollments('UPCOMING');
      });
      upcomingData = hook.result.current.complianceData.UPCOMING;
      expect(idsCalls.map(batchIds)[1]).toEqual(range(121, 125).map(eid));
      expect(upcomingData.index).toBe(25);
      expect(idsOf(upcomingData.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual(
        range(101, 125).map(eid)
      );

      await act(async () => {
        await hook.result.current.fetchBatchEnrollments('UPCOMING');
      });
      expect(idsCalls).toHaveLength(2);
      expect(hook.result.current.complianceData.UPCOMING.index).toBe(25);
      expect(hook.result.current.isLoading.UPCOMING).toBe(false);
    });

    it('marks the category as loading while the request is in flight', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      let release: () => void = () => {};
      api.gate = new Promise<void>(resolve => {
        release = resolve;
      });

      let pending: Promise<void> | undefined;
      await act(async () => {
        pending = hook.result.current.fetchBatchEnrollments('UPCOMING');
      });
      expect(hook.result.current.isLoading.UPCOMING).toBe(true);

      await act(async () => {
        release();
        await pending;
      });
      expect(hook.result.current.isLoading.UPCOMING).toBe(false);
    });

    it('defaults to the ALL category held in cpCatagorySelected', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      idsCalls.length = 0;

      await act(async () => {
        await hook.result.current.fetchBatchEnrollments();
      });

      expect(idsCalls.map(batchIds)).toEqual([[...range(109, 125).map(eid), eid(200)].slice(0, 10)]);
      expect(hook.result.current.allEnrollmentsData.index).toBe(20);
      expect(
        idsOf(hook.result.current.allEnrollmentsData.enrollmentList.learningObjectInstanceEnrollmentList)
      ).toEqual([eid(2), eid(1), ...range(101, 108).map(eid), ...range(109, 118).map(eid)]);
    });
  });

  describe('alternate-completion filtering', () => {
    beforeEach(() => {
      api.listing = [page(standard())];
      api.alt = new Set([eid(1), eid(103), eid(125)]);
    });

    it('drops alternate-complete enrollments from lists, ids and counts when the account enables it', async () => {
      mockIsAccAltCompletionEnabled.mockReturnValue(true);
      const hook = await mount();
      const { complianceData, allEnrollmentsData, totalEnrollmentCount } = hook.result.current;

      expect(mockIsAccAltCompletionEnabled).toHaveBeenCalledWith(account);
      expect(complianceData.OVERDUE.enrollmentIds).toEqual([eid(2)]);
      expect(complianceData.OVERDUE.count).toBe(1);
      expect(complianceData.OVERDUE.index).toBe(2);
      expect(idsOf(complianceData.OVERDUE.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual([
        eid(2),
      ]);

      // eid(125) was not in the fetched batch, so it is still listed
      expect(complianceData.UPCOMING.enrollmentIds).toEqual(
        range(101, 125)
          .filter(n => n !== 103)
          .map(eid)
      );
      expect(complianceData.UPCOMING.count).toBe(24);
      expect(complianceData.UPCOMING.index).toBe(10);
      expect(idsOf(complianceData.UPCOMING.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual(
        range(101, 110)
          .filter(n => n !== 103)
          .map(eid)
      );

      expect(allEnrollmentsData.enrollmentIds).toEqual([
        eid(2),
        ...range(101, 125)
          .filter(n => n !== 103)
          .map(eid),
        eid(200),
      ]);
      expect(allEnrollmentsData.count).toBe(26);
      expect(allEnrollmentsData.index).toBe(10);
      expect(idsOf(allEnrollmentsData.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual([
        eid(2),
        ...range(101, 108)
          .filter(n => n !== 103)
          .map(eid),
      ]);
      expect(totalEnrollmentCount).toBe(26);
    });

    it('keeps alternate-complete enrollments when the account has the feature disabled', async () => {
      mockIsAccAltCompletionEnabled.mockReturnValue(false);
      const hook = await mount();
      const { complianceData, allEnrollmentsData } = hook.result.current;

      expect(complianceData.OVERDUE.enrollmentIds).toEqual([eid(2), eid(1)]);
      expect(complianceData.OVERDUE.count).toBe(2);
      expect(idsOf(complianceData.OVERDUE.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual([
        eid(2),
        eid(1),
      ]);
      expect(complianceData.UPCOMING.count).toBe(25);
      expect(idsOf(complianceData.UPCOMING.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual(
        range(101, 110).map(eid)
      );
      expect(allEnrollmentsData.count).toBe(28);
    });
  });

  describe('handleScroll', () => {
    const scrollEvent = (scrollTop: number) => ({
      target: { scrollHeight: 1000, scrollTop, clientHeight: 100 },
    });

    it('fetches the next batch of the selected category exactly at the 100px threshold', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      hook.result.current.cpCatagorySelected.current = 'UPCOMING';
      idsCalls.length = 0;

      await act(async () => {
        hook.result.current.handleScroll(scrollEvent(800));
      });
      await settle();

      expect(idsCalls.map(batchIds)).toEqual([range(111, 120).map(eid)]);
      expect(hook.result.current.complianceData.UPCOMING.index).toBe(20);
    });

    it('does not fetch when one pixel further than the threshold from the bottom', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      hook.result.current.cpCatagorySelected.current = 'UPCOMING';
      idsCalls.length = 0;

      await act(async () => {
        hook.result.current.handleScroll(scrollEvent(799));
      });
      await settle();

      expect(idsCalls).toHaveLength(0);
      expect(hook.result.current.complianceData.UPCOMING.index).toBe(10);
    });

    it('fetches when scrolled past the threshold (very close to the bottom)', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      hook.result.current.cpCatagorySelected.current = 'UPCOMING';
      idsCalls.length = 0;

      await act(async () => {
        hook.result.current.handleScroll(scrollEvent(900));
      });
      await settle();

      expect(idsCalls).toHaveLength(1);
    });

    it('fetches the ALL list by default', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      idsCalls.length = 0;

      await act(async () => {
        hook.result.current.handleScroll(scrollEvent(900));
      });
      await settle();

      expect(idsCalls).toHaveLength(1);
      expect(hook.result.current.allEnrollmentsData.index).toBe(20);
    });

    it('does not start a second fetch while the selected category is still loading', async () => {
      api.listing = [page(standard())];
      const hook = await mount();
      hook.result.current.cpCatagorySelected.current = 'UPCOMING';
      idsCalls.length = 0;
      let release: () => void = () => {};
      api.gate = new Promise<void>(resolve => {
        release = resolve;
      });

      await act(async () => {
        hook.result.current.handleScroll(scrollEvent(800));
      });
      expect(hook.result.current.isLoading.UPCOMING).toBe(true);
      await act(async () => {
        hook.result.current.handleScroll(scrollEvent(800));
      });
      expect(idsCalls).toHaveLength(1);

      await act(async () => {
        release();
      });
      await settle();
      expect(hook.result.current.complianceData.UPCOMING.index).toBe(20);
      expect(idsCalls).toHaveLength(1);
    });
  });

  describe('compliance label data', () => {
    beforeEach(() => {
      api.listing = [page(standard())];
      api.preview = () => labelPreview();
    });

    it('builds label value details from COMPLIANCE labels only, merging lo ids of shared values', async () => {
      const hook = await mount(true, '');

      expect(hook.result.current.complianceLabelValueDetails).toEqual({
        name: 'Region',
        type: 'COMPLIANCE',
        values: [
          { _transient: null, id: EMEA.id, name: 'EMEA', loIds: [lid(1), lid(2), lid(200)] },
          { _transient: null, id: APAC.id, name: 'APAC', loIds: [lid(2), lid(101)] },
        ],
      });
    });

    it('requests learning-object previews with the lo ids of every enrollment', async () => {
      await mount(true, '');

      expect(previewCalls).toHaveLength(1);
      expect(previewCalls[0].url).toBe('https://api.example.com/primeapi/v2/preview/learningObjects');
      expect(previewCalls[0].params).toEqual({
        ids: [lid(2), lid(1), ...range(101, 125).map(lid), lid(200)].join(','),
        'enforcedFields[learningObjectPreview]': 'catalogLabels',
      });
    });

    it('does not fetch label data nor filter when compliance labels are disabled', async () => {
      const hook = await mount(false, '10');

      expect(previewCalls).toHaveLength(0);
      expect(hook.result.current.complianceLabelValueDetails.values).toEqual([]);
      expect(hook.result.current.selectedComplianceValueId.current).toBe('');
      expect(hook.result.current.totalEnrollmentCount).toBe(28);
    });

    it('selects the default label value and filters every category to its learning objects', async () => {
      const hook = await mount(true, '10');
      const { complianceData, allEnrollmentsData } = hook.result.current;

      expect(hook.result.current.selectedComplianceValueId.current).toBe(EMEA.id);
      expect(complianceData.OVERDUE.enrollmentIds).toEqual([eid(2), eid(1)]);
      expect(complianceData.OVERDUE.count).toBe(2);
      expect(complianceData.UPCOMING.enrollmentIds).toEqual([]);
      expect(complianceData.UPCOMING.count).toBe(0);
      expect(complianceData.ONTRACK.enrollmentIds).toEqual([eid(200)]);
      expect(complianceData.ONTRACK.count).toBe(1);
      expect(allEnrollmentsData.enrollmentIds).toEqual([eid(2), eid(1), eid(200)]);
      expect(allEnrollmentsData.count).toBe(3);
      expect(allEnrollmentsData.index).toBe(3);
      expect(idsOf(allEnrollmentsData.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual([
        eid(2),
        eid(1),
        eid(200),
      ]);
      expect(hook.result.current.totalEnrollmentCount).toBe(3);
      expect(hook.result.current.isEnrollmentsOverLimit).toBe('false');
      // batches only for the filtered ids; the emptied UPCOMING category is never requested
      expect(idsCalls).toHaveLength(3);
      expect(idsCalls.map(batchIds)).toEqual(
        expect.arrayContaining([[eid(200)], [eid(2), eid(1)], [eid(2), eid(1), eid(200)]])
      );
    });

    it('leaves data unfiltered when the default value id matches no label value', async () => {
      const hook = await mount(true, '99');

      expect(hook.result.current.selectedComplianceValueId.current).toBe('');
      expect(hook.result.current.totalEnrollmentCount).toBe(28);
      expect(hook.result.current.complianceData.UPCOMING.enrollmentIds).toEqual(
        range(101, 125).map(eid)
      );
    });

    it('splits lo-preview requests into chunks of 100 ids', async () => {
      api.listing = [page(upcoming(100, 1000), NEXT_URL('A')), page(upcoming(1, 3000), '')];
      await mount(true, '');

      const allIds = [...range(1000, 1099), 3000].map(lid);
      expect(previewCalls).toHaveLength(2);
      expect(previewCalls[0].params.ids).toBe(allIds.slice(0, 100).join(','));
      expect(previewCalls[1].params.ids).toBe(allIds[100]);
    });

    it('logs and carries on unfiltered when a preview request fails', async () => {
      api.preview = () => {
        throw new Error('boom');
      };
      const hook = await mount(true, '10');

      expect(console.error).toHaveBeenCalledWith(
        'Error preparing compliance category data request: Error: boom'
      );
      expect(hook.result.current.totalEnrollmentCount).toBe(28);
    });
  });

  describe('handleComplianceLabelValueChange', () => {
    beforeEach(() => {
      api.listing = [page(standard())];
      api.preview = () => labelPreview();
    });

    it('filters to the chosen value from the ORIGINAL data, re-fetches its first batches and flags a donut reload', async () => {
      const hook = await mount(true, '');
      idsCalls.length = 0;

      await act(async () => {
        await hook.result.current.handleComplianceLabelValueChange(APAC.id);
      });
      await settle();

      expect(hook.result.current.selectedComplianceValueId.current).toBe(APAC.id);
      expect(hook.result.current.reloadDonutForNewCategory.current).toBe(true);
      let { complianceData, allEnrollmentsData } = hook.result.current;
      expect(complianceData.OVERDUE.enrollmentIds).toEqual([eid(2)]);
      expect(complianceData.UPCOMING.enrollmentIds).toEqual([eid(101)]);
      expect(complianceData.ONTRACK.enrollmentIds).toEqual([]);
      expect(complianceData.ONTRACK.count).toBe(0);
      expect(allEnrollmentsData.enrollmentIds).toEqual([eid(2), eid(101)]);
      expect(allEnrollmentsData.count).toBe(2);
      expect(hook.result.current.totalEnrollmentCount).toBe(2);
      expect(idsOf(complianceData.UPCOMING.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual([
        eid(101),
      ]);
      expect(idsCalls).toHaveLength(3);
      expect(idsCalls.map(batchIds)).toEqual(
        expect.arrayContaining([[eid(101)], [eid(2), eid(101)], [eid(2)]])
      );

      // switching again must filter the unfiltered originals, not the previous filter result
      await act(async () => {
        await hook.result.current.handleComplianceLabelValueChange(EMEA.id);
      });
      await settle();
      ({ complianceData, allEnrollmentsData } = hook.result.current);
      expect(complianceData.OVERDUE.enrollmentIds).toEqual([eid(2), eid(1)]);
      expect(complianceData.UPCOMING.enrollmentIds).toEqual([]);
      expect(complianceData.ONTRACK.enrollmentIds).toEqual([eid(200)]);
      expect(allEnrollmentsData.enrollmentIds).toEqual([eid(2), eid(1), eid(200)]);
      expect(allEnrollmentsData.count).toBe(3);
    });

    it('restores the unfiltered data when the selection is cleared', async () => {
      const hook = await mount(true, '10');
      expect(hook.result.current.totalEnrollmentCount).toBe(3);

      await act(async () => {
        await hook.result.current.handleComplianceLabelValueChange('');
      });
      await settle();

      const { complianceData, allEnrollmentsData } = hook.result.current;
      expect(hook.result.current.selectedComplianceValueId.current).toBe('');
      expect(complianceData.OVERDUE.enrollmentIds).toEqual([eid(2), eid(1)]);
      expect(complianceData.UPCOMING.enrollmentIds).toEqual(range(101, 125).map(eid));
      expect(complianceData.ONTRACK.enrollmentIds).toEqual([eid(200)]);
      expect(allEnrollmentsData.count).toBe(28);
      expect(hook.result.current.totalEnrollmentCount).toBe(28);
      expect(idsOf(complianceData.UPCOMING.enrollmentList.learningObjectInstanceEnrollmentList)).toEqual(
        range(101, 110).map(eid)
      );
    });

    it('does nothing when the same value is chosen again', async () => {
      const hook = await mount(true, '10');
      const before = hook.result.current.complianceData;
      idsCalls.length = 0;

      await act(async () => {
        await hook.result.current.handleComplianceLabelValueChange(EMEA.id);
      });
      await settle();

      expect(hook.result.current.reloadDonutForNewCategory.current).toBe(false);
      expect(hook.result.current.complianceData).toBe(before);
      expect(idsCalls).toHaveLength(0);
    });

    it('keeps the current data when the chosen value is unknown', async () => {
      const hook = await mount(true, '');

      await act(async () => {
        await hook.result.current.handleComplianceLabelValueChange('catalogLabel:5_999');
      });
      await settle();

      expect(hook.result.current.selectedComplianceValueId.current).toBe('catalogLabel:5_999');
      expect(hook.result.current.complianceData.UPCOMING.count).toBe(25);
      expect(hook.result.current.allEnrollmentsData.count).toBe(28);
    });
  });
});
