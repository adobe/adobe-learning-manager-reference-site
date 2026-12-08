/**
Copyright 2021 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/

// ALMCustomHooks is mocked at the module boundary so these specs are independent of its internals.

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
  default: {
    getTrainingsForAuthor: jest.fn(),
    loadMore: jest.fn(),
    getTrainingInstanceSummary: jest.fn(),
    enrollToTraining: jest.fn(),
    unenrollFromTraining: jest.fn(),
    enrollToPersonalizedPath: jest.fn(),
    deletePersonalizedPath: jest.fn(),
    getFilters: jest.fn(),
    getUsersBadges: jest.fn(),
    loadMoreBadges: jest.fn(),
    getAllDiscussions: jest.fn(),
    loadMoreDiscussion: jest.fn(),
    postDiscussion: jest.fn(),
    deleteDiscussion: jest.fn(),
    getCatalogsByIds: jest.fn(),
    fetchCourseInstanceMapping: jest.fn(),
    getCoursePathWidgetRecommendations: jest.fn(),
    getSearchFilterList: jest.fn(),
    getExternalLearningSettings: jest.fn(),
    getExternalLearnings: jest.fn(),
    getExternalLearningsByUrl: jest.fn(),
    getExternalLearningById: jest.fn(),
    submitExternalLearning: jest.fn(),
    updateExternalLearning: jest.fn(),
    getUserById: jest.fn(),
  },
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

jest.mock('@utils/filters', () => ({
  getDefaultFiltersState: jest.fn(),
  updateFilterList: (...args: unknown[]) =>
    (jest.requireActual('@utils/filters').updateFilterList as (...a: unknown[]) => unknown)(
      ...args
    ),
}));

jest.mock('@utils/catalog', () => ({
  getIndividualFiltersForCommerce: jest.fn(() => []),
  sortList: (...args: unknown[]) =>
    (jest.requireActual('@utils/catalog').sortList as (...a: unknown[]) => unknown)(...args),
}));

jest.mock('@utils/lo-utils', () => ({
  defaultCartValues: { redirectionUrl: '', error: [''] },
}));

jest.mock('@utils/jsonAPIAdapter', () => ({
  parseCommerceResponse: jest.fn(),
}));

import CommerceCustomHooksInstance from '@common/CommerceCustomHooks';
import { GET_COMMERCE_FILTERS } from '@almLib/commerce';
import { GET_MAX_PRICE } from '@almLib/commerce/commerce.gql';

const mockGlobal = jest.requireMock('@utils/global');
const mockGetALMConfig: jest.Mock = mockGlobal.getALMConfig;
const mockIsUserLoggedIn: jest.Mock = mockGlobal.isUserLoggedIn;
const mockRedirectToLoginAndAbort: jest.Mock = mockGlobal.redirectToLoginAndAbort;
const mockGetItemFromStorage: jest.Mock = mockGlobal.getItemFromStorage;
const mockSetItemToStorage: jest.Mock = mockGlobal.setItemToStorage;
const mockGetQueryParamsFromUrl: jest.Mock = mockGlobal.getQueryParamsFromUrl;
const mockApollo = jest.requireMock('@almLib/contextProviders').apolloClient;
const mockALM = jest.requireMock('@common/ALMCustomHooks').default;
const mockFilters = jest.requireMock('@utils/filters');

type AnyFn = (...args: any[]) => Promise<any>;
const hooks = CommerceCustomHooksInstance as unknown as Record<string, AnyFn>;

const option = (label: string, value = `id-${label}`) => ({ label, value });
const checkable = (labels: string[], checked: string[] = []) =>
  labels.map(label => ({ value: label, label, checked: checked.includes(label) }));

const freshDefaults = () => ({
  loTypes: {
    list: [
      { value: 'course', label: 'Course', checked: false },
      { value: 'jobAid', label: 'Job aid', checked: false },
    ],
  },
  loFormat: { list: [] },
  duration: { list: [] },
  skillLevel: { list: [] },
  skillName: { list: [] },
  tagName: { list: [] },
  catalogs: { list: [] },
  price: { list: [{ value: '0' }, { value: '0' }], maxPrice: 0 },
});

describe('CommerceCustomHooks — extended coverage', () => {
  beforeEach(() => {
    mockGetALMConfig.mockReturnValue({
      primeCdnTrainingBaseEndpoint: 'https://cdn.example.com/training',
      esBaseUrl: 'https://es.example.com',
      almCdnBaseUrl: 'https://cdn.alm.example.com',
    });
    mockIsUserLoggedIn.mockReturnValue(false);
    mockRedirectToLoginAndAbort.mockReturnValue(false);
    mockGetItemFromStorage.mockReturnValue(null);
    mockGetQueryParamsFromUrl.mockReturnValue({});
    mockFilters.getDefaultFiltersState.mockImplementation(freshDefaults);
    mockApollo.query.mockImplementation(async ({ query }: any) => {
      if (query === GET_MAX_PRICE) {
        return { data: { products: { items: [] } } };
      }
      throw new Error(`unexpected query`);
    });
  });

  describe('getFilters (guest)', () => {
    const cachedItems = () => [
      { attribute_code: 'almlotype', attribute_options: [option('course')] },
      { attribute_code: 'almdeliverytype', attribute_options: [option('Self paced')] },
      { attribute_code: 'almduration', attribute_options: [option('1h')] },
      { attribute_code: 'almskilllevel', attribute_options: [option('Beginner')] },
      { attribute_code: 'almskill', attribute_options: [option('js'), option('css')] },
      { attribute_code: 'almtags', attribute_options: [option('t1'), option('t2')] },
      { attribute_code: 'almcatalog', attribute_options: [option('catA'), option('catB')] },
      { attribute_code: 'unknowncode', attribute_options: [option('zzz')] },
    ];

    it('getFilters_guestWithCachedFilters_buildsSkillTagCatalogListsFromLabelsAndMarksUrlSelections', async () => {
      mockGetItemFromStorage.mockReturnValue(cachedItems());
      mockGetQueryParamsFromUrl.mockReturnValue({
        skillName: 'css',
        tagName: 't1',
        catalogs: 'catB',
      });

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(mockGetItemFromStorage).toHaveBeenCalledWith('COMMERCE_FILTERS');
      expect(result.skillName.list).toEqual(checkable(['js', 'css'], ['css']));
      expect(result.tagName.list).toEqual(checkable(['t1', 't2'], ['t1']));
      expect(result.catalogs.list).toEqual(checkable(['catA', 'catB'], ['catB']));
    });

    it('getFilters_guestWithLoTypeAttribute_removesJobAidAndKeepsOtherLoTypes', async () => {
      mockGetItemFromStorage.mockReturnValue(cachedItems());

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(result.loTypes.list).toEqual([{ value: 'course', label: 'Course', checked: false }]);
    });

    it('getFilters_guestWithoutLoTypeAttribute_keepsJobAid', async () => {
      mockGetItemFromStorage.mockReturnValue([
        { attribute_code: 'almskill', attribute_options: [option('js')] },
      ]);

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(result.loTypes.list.map((i: any) => i.value)).toEqual(['course', 'jobAid']);
      expect(result.skillName.list).toEqual(checkable(['js']));
      expect(result.tagName.list).toEqual([]);
      expect(result.catalogs.list).toEqual([]);
    });

    it('getFilters_guest_leavesFormatDurationAndSkillLevelListsAsDefaults', async () => {
      mockGetItemFromStorage.mockReturnValue(cachedItems());

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(result.loFormat.list).toEqual([]);
      expect(result.duration.list).toEqual([]);
      expect(result.skillLevel.list).toEqual([]);
    });

    it('getFilters_guestMaxPrice_isRoundedUpFromRegularPrice', async () => {
      mockGetItemFromStorage.mockReturnValue(cachedItems());
      mockApollo.query.mockResolvedValue({
        data: {
          products: { items: [{ price_range: { maximum_price: { regular_price: { value: 12.3 } } } }] },
        },
      });

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(mockApollo.query).toHaveBeenCalledWith({ query: GET_MAX_PRICE });
      expect(result.price.maxPrice).toBe(13);
    });

    it('getFilters_guestNoProducts_maxPriceIsZero', async () => {
      mockGetItemFromStorage.mockReturnValue(cachedItems());
      mockFilters.getDefaultFiltersState.mockImplementation(() => ({
        ...freshDefaults(),
        price: { list: [{ value: '0' }], maxPrice: 99 },
      }));

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(result.price.maxPrice).toBe(0);
    });

    it('getFilters_guestPriceFilterHasNoList_leavesMaxPriceUntouched', async () => {
      mockGetItemFromStorage.mockReturnValue(cachedItems());
      mockFilters.getDefaultFiltersState.mockImplementation(() => ({
        ...freshDefaults(),
        price: { list: undefined, maxPrice: 7 },
      }));
      mockApollo.query.mockResolvedValue({
        data: {
          products: { items: [{ price_range: { maximum_price: { regular_price: { value: 50 } } } }] },
        },
      });

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(result.price.maxPrice).toBe(7);
    });

    it('getFilters_guestMaxPriceQueryFails_returnsEmptyObject', async () => {
      mockGetItemFromStorage.mockReturnValue(cachedItems());
      mockApollo.query.mockRejectedValue(new Error('boom'));

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(result).toEqual({});
    });

    it('getFilters_guestFiltersUnavailable_returnsUndefinedWithoutQueryingMaxPrice', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
      mockApollo.query.mockRejectedValue(new Error('no filters'));

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(result).toBeUndefined();
      expect(mockApollo.query).toHaveBeenCalledTimes(1);
      expect(mockApollo.query).toHaveBeenCalledWith({ query: GET_COMMERCE_FILTERS });
      consoleError.mockRestore();
    });

    it('getFilters_guestCacheMiss_fetchesSortsSkillsAndTagsByLabelAndCaches', async () => {
      const fetched = [
        { attribute_code: 'almskill', attribute_options: [option('zeta', 'a'), option('alpha', 'z')] },
        { attribute_code: 'almtags', attribute_options: [option('b-tag', '1'), option('a-tag', '2')] },
        { attribute_code: 'almcatalog', attribute_options: [option('y-cat'), option('x-cat')] },
      ];
      mockApollo.query.mockImplementation(async ({ query }: any) =>
        query === GET_COMMERCE_FILTERS
          ? { data: { customAttributeMetadata: { items: fetched } } }
          : { data: { products: { items: [] } } }
      );

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(mockApollo.query).toHaveBeenCalledWith({ query: GET_COMMERCE_FILTERS });
      const cached = mockSetItemToStorage.mock.calls[0];
      expect(cached[0]).toBe('COMMERCE_FILTERS');
      expect(cached[1].find((i: any) => i.attribute_code === 'almskill').attribute_options).toEqual([
        option('alpha', 'z'),
        option('zeta', 'a'),
      ]);
      expect(cached[1].find((i: any) => i.attribute_code === 'almtags').attribute_options).toEqual([
        option('a-tag', '2'),
        option('b-tag', '1'),
      ]);
      expect(cached[1].find((i: any) => i.attribute_code === 'almcatalog').attribute_options).toEqual([
        option('y-cat'),
        option('x-cat'),
      ]);
      expect(mockSetItemToStorage).toHaveBeenCalledTimes(1);
      expect(result.skillName.list).toEqual(checkable(['alpha', 'zeta']));
      expect(result.tagName.list).toEqual(checkable(['a-tag', 'b-tag']));
      expect(result.catalogs.list).toEqual(checkable(['y-cat', 'x-cat']));
    });

    it('getFilters_guestCacheHit_doesNotFetchFiltersAgain', async () => {
      mockGetItemFromStorage.mockReturnValue(cachedItems());

      await CommerceCustomHooksInstance.getFilters();

      expect(mockApollo.query).not.toHaveBeenCalledWith({ query: GET_COMMERCE_FILTERS });
      expect(mockSetItemToStorage).not.toHaveBeenCalled();
    });

    it('getFilters_loggedIn_doesNotTouchCommerceFilters', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const sentinel = { from: 'alm' };
      mockALM.getFilters.mockResolvedValue(sentinel);

      const result = await CommerceCustomHooksInstance.getFilters();

      expect(result).toBe(sentinel);
      expect(mockApollo.query).not.toHaveBeenCalled();
    });
  });

  describe('logged-in delegation with passthrough of args and result', () => {
    it.each([
      ['getTrainingsForAuthor', ['author:1', 'user', 'name', 'http://next']],
      ['getTrainingInstanceSummary', ['course:1', 'instance:1']],
      ['getUsersBadges', ['user:1', { 'page[limit]': '5' }]],
      ['getCatalogsByIds', [['cat1', 'cat2']]],
      ['fetchCourseInstanceMapping', [{ id: 'course:1' }, 'instance:1']],
      ['getCoursePathWidgetRecommendations', [{ source: 'product' }, { page: 1, pageLimit: 3 }]],
      ['getSearchFilterList', ['q', 'skillName', { a: true }]],
    ])('%s_loggedIn_delegatesToALMWithSameArgsAndReturnsItsResult', async (method, args) => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const sentinel = { from: `alm-${method}` };
      mockALM[method].mockResolvedValue(sentinel);

      const result = await hooks[method](...(args as any[]));

      expect(mockALM[method]).toHaveBeenCalledTimes(1);
      expect(mockALM[method]).toHaveBeenCalledWith(...(args as any[]));
      expect(result).toBe(sentinel);
    });

    it.each([
      ['getTrainingInstanceSummary', ['c', 'i'], null],
      ['getUsersBadges', ['u', {}], undefined],
      ['getCatalogsByIds', [['c']], null],
      ['fetchCourseInstanceMapping', [{ id: 'c' }, 'i'], undefined],
      ['getCoursePathWidgetRecommendations', [{}, { page: 0, pageLimit: 1 }], null],
      ['getSearchFilterList', ['q', 'skillName', {}], []],
    ])('%s_notLoggedIn_returnsGuestValueWithoutCallingALM', async (method, args, expected) => {
      mockALM[method].mockResolvedValue({ from: 'alm' });

      const result = await hooks[method](...(args as any[]));

      expect(result).toStrictEqual(expected);
      expect(mockALM[method]).not.toHaveBeenCalled();
    });
  });

  describe('redirect-gated methods', () => {
    const cases: Array<[string, any[]]> = [
      ['loadMore', ['http://next']],
      ['enrollToTraining', [{ loId: 'course:1' }, { 'x-h': '1' }]],
      ['unenrollFromTraining', ['enrollment:1']],
      ['enrollToPersonalizedPath', ['path:1']],
      ['deletePersonalizedPath', ['path:1']],
      ['getAllDiscussions', [{ 'page[limit]': '3' }, 'course:1']],
      ['loadMoreBadges', ['http://badges/next']],
      ['loadMoreDiscussion', ['http://discussions/next']],
      ['postDiscussion', ['course:1', { text: 'hi' }]],
      ['deleteDiscussion', ['course:1', 'post:1']],
    ];

    it.each(cases)('%s_loggedIn_delegatesToALMWithSameArgsAndReturnsItsResult', async (method, args) => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const sentinel = { from: `alm-${method}` };
      mockALM[method].mockResolvedValue(sentinel);

      const result = await hooks[method](...args);

      expect(mockALM[method]).toHaveBeenCalledTimes(1);
      expect(mockALM[method]).toHaveBeenCalledWith(...args);
      expect(result).toBe(sentinel);
    });

    it.each(cases)('%s_redirectToLogin_returnsUndefinedAndDoesNotDelegate', async (method, args) => {
      mockRedirectToLoginAndAbort.mockReturnValue(true);
      mockIsUserLoggedIn.mockReturnValue(true);
      mockALM[method].mockResolvedValue({ from: 'alm' });

      const result = await hooks[method](...args);

      expect(result).toBeUndefined();
      expect(mockALM[method]).not.toHaveBeenCalled();
    });

    it.each(cases)('%s_notLoggedInAndNoRedirect_silentlyReturnsUndefined', async (method, args) => {
      mockALM[method].mockResolvedValue({ from: 'alm' });

      const result = await hooks[method](...args);

      expect(result).toBeUndefined();
      expect(mockALM[method]).not.toHaveBeenCalled();
    });
  });

  describe('external learning delegates', () => {
    it.each([
      ['getExternalLearningSettings', []],
      ['getExternalLearnings', [{ 'page[limit]': '2' }]],
      ['getExternalLearningsByUrl', ['http://ext/next']],
      ['getExternalLearningById', ['ext:1']],
      ['submitExternalLearning', [{ title: 'T' }]],
      ['updateExternalLearning', ['ext:1', { title: 'T2' }]],
      ['getUserById', ['user:9']],
    ])('%s_delegatesToSameALMMethodWithSameArgsRegardlessOfLogin', async (method, args) => {
      const sentinel = { from: `alm-${method}` };
      Object.keys(mockALM)
        .filter(k => typeof mockALM[k]?.mockResolvedValue === 'function')
        .forEach(k => mockALM[k].mockResolvedValue({ from: `wrong-${k}` }));
      mockALM[method].mockResolvedValue(sentinel);

      const result = await hooks[method](...(args as any[]));

      expect(result).toBe(sentinel);
      expect(mockALM[method]).toHaveBeenCalledTimes(1);
      expect(mockALM[method]).toHaveBeenCalledWith(...(args as any[]));
    });
  });
});
