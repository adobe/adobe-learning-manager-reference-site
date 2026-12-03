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
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(() => ({})),
  isUserLoggedIn: jest.fn(),
  redirectToLoginAndAbort: jest.fn(),
  getItemFromStorage: jest.fn(),
  setItemToStorage: jest.fn(),
  getQueryParamsFromUrl: jest.fn(),
}));

jest.mock('@almLib/contextProviders', () => ({
  apolloClient: { query: jest.fn(), mutate: jest.fn() },
}));

jest.mock('@common/ALMCustomHooks', () => ({
  __esModule: true,
  default: { getTrainings: jest.fn(), loadMoreTrainings: jest.fn() },
  DEFAULT_PAGE_LIMIT: 9,
}));

jest.mock('@common/AkamaiCustomHooks', () => ({
  __esModule: true,
  default: { getTraining: jest.fn() },
}));

jest.mock('@common/APIService', () => ({
  __esModule: true,
  default: { registerServiceInstance: jest.fn() },
}));

jest.mock('@utils/lo-utils', () => ({
  defaultCartValues: { redirectionUrl: '', error: [''] },
}));

jest.mock('@utils/jsonAPIAdapter', () => ({
  parseCommerceResponse: jest.fn(),
}));

import CommerceCustomHooksInstance from '@common/CommerceCustomHooks';
import { GET_COMMERCE_TRAININGS } from '@almLib/commerce';

const mockGlobal = jest.requireMock('@utils/global');
const mockIsUserLoggedIn: jest.Mock = mockGlobal.isUserLoggedIn;
const mockGetItemFromStorage: jest.Mock = mockGlobal.getItemFromStorage;
const mockApollo = jest.requireMock('@almLib/contextProviders').apolloClient;
const mockParse: jest.Mock = jest.requireMock('@utils/jsonAPIAdapter').parseCommerceResponse;

const CACHED_FILTERS = [
  {
    attribute_code: 'almcatalog',
    attribute_options: [
      { label: 'Cat A', value: 'c1' },
      { label: 'Cat B', value: 'c2' },
    ],
  },
  {
    attribute_code: 'almlotype',
    attribute_options: [
      { label: 'Course', value: 'lo1' },
      { label: 'Job aid', value: 'lo2' },
    ],
  },
  { attribute_code: 'almdeliverytype', attribute_options: [{ label: 'Self Paced', value: 'd1' }] },
  { attribute_code: 'almduration', attribute_options: [{ label: '0-1 hr', value: 'du1' }] },
  { attribute_code: 'almskilllevel', attribute_options: [{ label: 'Beginner', value: 's1' }] },
  {
    attribute_code: 'almskill',
    attribute_options: [
      { label: 'React', value: 'sk1' },
      { label: 'Java', value: 'sk2' },
    ],
  },
  { attribute_code: 'almtags', attribute_options: [{ label: 'tagX', value: 't1' }] },
];

const apolloResponse = (page_info: any, items: any[] = [{ sku: 'a' }]) => ({
  data: { products: { items, page_info } },
});

const guestTrainings = (filterState: any, search = '') =>
  CommerceCustomHooksInstance.getTrainings(filterState, 'name', search, false);

const queryVariables = () => mockApollo.query.mock.calls[0][0].variables;

describe('CommerceCustomHooks — guest trainings residuals', () => {
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    mockGlobal.getALMConfig.mockReturnValue({});
    mockIsUserLoggedIn.mockReturnValue(false);
    mockGetItemFromStorage.mockReturnValue(CACHED_FILTERS);
    mockApollo.query.mockResolvedValue(apolloResponse({ current_page: 1, total_pages: 1 }));
    mockParse.mockReturnValue([{ id: 'parsed' }]);
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  describe('getTrainings filter transform', () => {
    it.each([
      ['catalogs', { catalogs: 'Cat A,Cat B' }, { almcatalog: { in: ['c1', 'c2'] } }],
      ['loTypes', { loTypes: 'Job aid' }, { almlotype: { in: ['lo2'] } }],
      ['loFormat', { loFormat: 'Self Paced' }, { almdeliverytype: { in: ['d1'] } }],
      ['duration', { duration: '0-1 hr' }, { almduration: { in: ['du1'] } }],
      ['skillLevel', { skillLevel: 'Beginner' }, { almskilllevel: { in: ['s1'] } }],
      ['tagName', { tagName: { tagX: true } }, { almtags: { in: ['t1'] } }],
    ])(
      'getTrainings_%sSelected_sendsOnlyThatFilterWithMappedIds',
      async (_name, filterState, expectedFilter) => {
        await guestTrainings(filterState);

        expect(queryVariables().filter).toEqual(expectedFilter);
      }
    );

    it('getTrainings_allFiltersSelected_buildsEachFilterUnderItsOwnKey', async () => {
      await guestTrainings({
        catalogs: 'Cat B',
        loTypes: 'Course',
        loFormat: 'Self Paced',
        duration: '0-1 hr',
        skillName: { Java: true },
        skillLevel: 'Beginner',
        tagName: { tagX: true },
        price: '10-50',
      });

      expect(queryVariables().filter).toEqual({
        almcatalog: { in: ['c2'] },
        almlotype: { in: ['lo1'] },
        almdeliverytype: { in: ['d1'] },
        almduration: { in: ['du1'] },
        almskill: { in: ['sk2'] },
        almskilllevel: { in: ['s1'] },
        almtags: { in: ['t1'] },
        price: { from: '10', to: '50' },
      });
    });

    it('getTrainings_priceUpperBoundZero_sendsTinyPositiveUpperBound', async () => {
      await guestTrainings({ price: '0-0' });

      expect(queryVariables().filter).toEqual({ price: { from: '0', to: '0.0000000001' } });
    });

    it('getTrainings_tagNameSelectionMatchesNoOption_omitsTagFilter', async () => {
      await guestTrainings({ tagName: { unknownTag: true } });

      expect(queryVariables().filter).toEqual({});
    });

    it('getTrainings_skillNameSelectionMatchesNoOption_omitsSkillFilter', async () => {
      await guestTrainings({ skillName: { unknownSkill: true } });

      expect(queryVariables().filter).toEqual({});
    });

    it('getTrainings_noFilterOptionsInCache_sendsEmptyIdListsForSelectedTypes', async () => {
      mockGetItemFromStorage.mockReturnValue([]);

      await guestTrainings({ loTypes: 'Course', loFormat: 'Self Paced' });

      expect(queryVariables().filter).toEqual({
        almlotype: { in: [] },
        almdeliverytype: { in: [] },
      });
    });

    it('getTrainings_duplicateAttributeCodesInCache_usesFirstOccurrence', async () => {
      mockGetItemFromStorage.mockReturnValue([
        { attribute_code: 'almlotype', attribute_options: [{ label: 'Course', value: 'first' }] },
        { attribute_code: 'almlotype', attribute_options: [{ label: 'Course', value: 'second' }] },
      ]);

      await guestTrainings({ loTypes: 'Course' });

      expect(queryVariables().filter).toEqual({ almlotype: { in: ['first'] } });
    });
  });

  describe('getTrainings request and result', () => {
    it('getTrainings_guest_queriesCommerceWithPageSizeSearchAndPublishDateSort', async () => {
      await guestTrainings({}, 'react');

      expect(mockApollo.query).toHaveBeenCalledTimes(1);
      expect(mockApollo.query).toHaveBeenCalledWith({
        query: GET_COMMERCE_TRAININGS,
        variables: {
          pageSize: 9,
          filter: {},
          search: 'react',
          sort: { almpublishdate: 'DESC' },
        },
      });
    });

    it('getTrainings_morePagesRemain_returnsCurrentPageAsNext', async () => {
      mockApollo.query.mockResolvedValue(apolloResponse({ current_page: 2, total_pages: 5 }));

      const result = await guestTrainings({});

      expect(result).toEqual({ trainings: [{ id: 'parsed' }], next: 2 });
    });

    it('getTrainings_onLastPage_returnsEmptyNext', async () => {
      mockApollo.query.mockResolvedValue(apolloResponse({ current_page: 5, total_pages: 5 }));

      const result = await guestTrainings({});

      expect(result).toEqual({ trainings: [{ id: 'parsed' }], next: '' });
    });

    it('getTrainings_parsesProductItemsWithCachedFilters', async () => {
      const items = [{ sku: 'x' }, { sku: 'y' }];
      mockApollo.query.mockResolvedValue(apolloResponse({ current_page: 1, total_pages: 1 }, items));

      await guestTrainings({});

      expect(mockParse).toHaveBeenCalledWith(items, CACHED_FILTERS);
    });

    it('getTrainings_parserReturnsNothing_returnsEmptyTrainings', async () => {
      mockParse.mockReturnValue(undefined);

      const result = await guestTrainings({});

      expect(result).toEqual({ trainings: [], next: '' });
    });

    it('getTrainings_apolloRejects_resolvesUndefinedAndLogsError', async () => {
      const error = new Error('network down');
      mockApollo.query.mockRejectedValue(error);

      const result = await guestTrainings({});

      expect(result).toBeUndefined();
      expect(logSpy).toHaveBeenCalledWith(error);
    });
  });

  describe('loadMoreTrainings (guest)', () => {
    const loadMore = (filterState: any = {}, search = '', currentPage = '2') =>
      CommerceCustomHooksInstance.loadMoreTrainings(filterState, 'name', search, currentPage, false);

    it('loadMoreTrainings_guest_requestsNextPageWithFilterSearchAndSort', async () => {
      await loadMore({ loTypes: 'Course' }, 'java', '2');

      expect(mockApollo.query).toHaveBeenCalledTimes(1);
      expect(mockApollo.query).toHaveBeenCalledWith({
        query: GET_COMMERCE_TRAININGS,
        variables: {
          pageSize: 9,
          filter: { almlotype: { in: ['lo1'] } },
          currentPage: 3,
          search: 'java',
          sort: { almpublishdate: 'DESC' },
        },
      });
    });

    it('loadMoreTrainings_guest_doesNotDelegateToAlmHooks', async () => {
      const alm = jest.requireMock('@common/ALMCustomHooks').default;

      await loadMore();

      expect(alm.loadMoreTrainings).not.toHaveBeenCalled();
    });

    it('loadMoreTrainings_morePagesRemain_returnsListAndCurrentPageAsNext', async () => {
      mockApollo.query.mockResolvedValue(apolloResponse({ current_page: 3, total_pages: 6 }));

      const result = await loadMore();

      expect(result).toEqual({ learningObjectList: [{ id: 'parsed' }], links: { next: 3 } });
    });

    it('loadMoreTrainings_onLastPage_returnsEmptyNext', async () => {
      mockApollo.query.mockResolvedValue(apolloResponse({ current_page: 6, total_pages: 6 }));

      const result = await loadMore();

      expect(result).toEqual({ learningObjectList: [{ id: 'parsed' }], links: { next: '' } });
    });

    it('loadMoreTrainings_parsesProductItemsWithCachedFilters', async () => {
      const items = [{ sku: 'p' }];
      mockApollo.query.mockResolvedValue(apolloResponse({ current_page: 1, total_pages: 1 }, items));

      await loadMore();

      expect(mockParse).toHaveBeenCalledWith(items, CACHED_FILTERS);
    });

    it('loadMoreTrainings_parserReturnsNothing_returnsEmptyList', async () => {
      mockParse.mockReturnValue(undefined);

      const result = await loadMore();

      expect(result).toEqual({ learningObjectList: [], links: { next: '' } });
    });

    it('loadMoreTrainings_apolloRejects_resolvesUndefinedAndLogsError', async () => {
      const error = new Error('boom');
      mockApollo.query.mockRejectedValue(error);

      const result = await loadMore();

      expect(result).toBeUndefined();
      expect(logSpy).toHaveBeenCalledWith(error);
    });
  });
});
