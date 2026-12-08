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

import { FILTER, WIDGET_SOURCE } from '@utils/constants';

// jest.mock factories are hoisted before const declarations, so variables
// referenced inside factories must be defined inline. Use jest.requireMock()
// after the mock declarations to get references for use in tests.

jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn().mockReturnValue({
    primeCdnTrainingBaseEndpoint: 'https://cdn.example.com/training',
    esBaseUrl: 'https://es.example.com',
    almCdnBaseUrl: 'https://cdn.alm.example.com',
    locale: 'en-US',
  }),
  isUserLoggedIn: jest.fn(),
  redirectToLoginAndAbort: jest.fn(),
  getQueryParamsFromUrl: jest.fn(),
  setALMAttribute: jest.fn(),
  getALMUser: jest.fn(),
}));

jest.mock('@utils/restAdapter', () => ({
  RestAdapter: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockGlobal = jest.requireMock('@utils/global');
const mockGetALMConfig: jest.Mock = mockGlobal.getALMConfig;
const mockIsUserLoggedIn: jest.Mock = mockGlobal.isUserLoggedIn;
const mockRedirectToLoginAndAbort: jest.Mock = mockGlobal.redirectToLoginAndAbort;
const mockGetQueryParamsFromUrl: jest.Mock = mockGlobal.getQueryParamsFromUrl;
const mockSetALMAttribute: jest.Mock = mockGlobal.setALMAttribute;
const mockGetALMUser: jest.Mock = mockGlobal.getALMUser;

const mockRestAdapter = jest.requireMock('@utils/restAdapter').RestAdapter;
const mockRestAdapterGet: jest.Mock = mockRestAdapter.get;
const mockRestAdapterPost: jest.Mock = mockRestAdapter.post;

const mockParseESResponse = jest.fn((results: unknown) => results || []);

const mockAkamaiGetTraining = jest.fn();

jest.mock('@utils/catalog', () => ({
  getRequestObjectForESApi: jest.fn(() => ({ query: '', filters: {} })),
}));

jest.mock('@utils/filters', () => ({
  getDefaultFiltersState: jest.fn(),
  updateFilterList: (...args: unknown[]) =>
    (jest.requireActual('@utils/filters').updateFilterList as (...a: unknown[]) => unknown)(
      ...args
    ),
  getESSearchFilterList: jest.fn(),
}));

jest.mock('@utils/jsonAPIAdapter', () => ({
  parseESResponse: (results: unknown) => mockParseESResponse(results),
}));

jest.mock('@utils/lo-utils', () => ({
  defaultCartValues: { redirectionUrl: '', error: [''] },
}));

jest.mock('@common/ALMCustomHooks', () => ({
  __esModule: true,
  default: {
    getTraining: jest.fn(),
    getTrainings: jest.fn(),
    loadMoreTrainings: jest.fn(),
    getTrainingsForAuthor: jest.fn(),
    loadMore: jest.fn(),
    getTrainingInstanceSummary: jest.fn(),
    getRubricAssessment: jest.fn(),
    getEvaluationResult: jest.fn(),
    enrollToTraining: jest.fn(),
    unenrollFromTraining: jest.fn(),
    getFilters: jest.fn(),
    getUsersBadges: jest.fn(),
    loadMoreBadges: jest.fn(),
    getAllDiscussions: jest.fn(),
    loadMoreDiscussion: jest.fn(),
    postDiscussion: jest.fn(),
    deleteDiscussion: jest.fn(),
    getCatalogsByIds: jest.fn(),
    fetchCourseInstanceMapping: jest.fn(),
    getCoursePathWidgetTrainings: jest.fn(),
    getCategoryWidgetData: jest.fn(),
    getSearchFilterList: jest.fn(),
    enrollToPersonalizedPath: jest.fn(),
    deletePersonalizedPath: jest.fn(),
    getCoursePathWidgetRecommendations: jest.fn(),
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

const mockALM = jest.requireMock('@common/ALMCustomHooks').default;

jest.mock('@common/AkamaiCustomHooks', () => ({
  __esModule: true,
  default: { getTraining: (id: string, params: unknown) => mockAkamaiGetTraining(id, params) },
}));

jest.mock('@common/APIService', () => ({
  __esModule: true,
  default: { registerServiceInstance: jest.fn() },
}));

import ESCustomHooksInstance from '@common/ESCustomHooks';

const ES_BASE_URL = 'https://es.example.com';
const mockConfig = {
  primeCdnTrainingBaseEndpoint: 'https://cdn.example.com/training',
  esBaseUrl: ES_BASE_URL,
  almCdnBaseUrl: 'https://cdn.alm.example.com',
  locale: 'en-US',
};

const mockFilters = jest.requireMock('@utils/filters');

type AnyFn = (...args: any[]) => Promise<any>;
const hooks = ESCustomHooksInstance as unknown as Record<string, AnyFn>;

describe('ESCustomHooks — extended coverage', () => {
  beforeEach(() => {
    mockGetALMConfig.mockReturnValue(mockConfig);
    mockIsUserLoggedIn.mockReturnValue(false);
    mockRedirectToLoginAndAbort.mockReturnValue(false);
    mockGetQueryParamsFromUrl.mockReturnValue({});
    mockGetALMUser.mockResolvedValue({ user: {} });
    mockRestAdapterGet.mockResolvedValue(JSON.stringify({ terms: {} }));
    mockRestAdapterPost.mockResolvedValue(JSON.stringify({ results: [], next: '' }));
    mockParseESResponse.mockImplementation((results: unknown) => results || []);
    mockFilters.getDefaultFiltersState.mockReturnValue({
      marker: 'kept',
      skillName: { type: 'skillName', list: [] },
      tagName: { type: 'tagName', list: [] },
      catalogs: { type: 'catalogs', list: [] },
      cities: { type: 'cities', list: [] },
      products: { type: 'products', list: [] },
      roles: { type: 'roles', list: [] },
      levels: { type: 'levels', list: [] },
    });
    mockFilters.getESSearchFilterList.mockResolvedValue([]);
    ESCustomHooksInstance.setConfigUrls();
  });

  describe('getFilters (guest)', () => {
    const fullTerms = {
      loSkillNames: ['js', 'css'],
      tags: ['t1', 't2'],
      cities: ['paris', 'rome'],
      catalogNames: ['catA', 'catB'],
      recommendationProductNames: ['prodA', 'prodB'],
      recommendationRoleNames: ['roleA', 'roleB'],
      recommendationRoleLevels: ['l1', 'l2'],
      recommendationLevels: ['lvlX'],
    };
    const items = (values: string[], checked: string[] = []) =>
      values.map(value => ({ value, label: value, checked: checked.includes(value) }));

    it('getFilters_guest_buildsEachFilterListAndKeepsDefaultsAndMarksUrlSelections', async () => {
      mockGetQueryParamsFromUrl.mockReturnValue({
        skillName: 'css',
        tagName: 't1',
        cities: 'rome',
        catalogs: '2',
        products: 'prodA',
        roles: 'roleB',
        levels: 'l2',
      });
      mockRestAdapterGet.mockResolvedValue(JSON.stringify({ terms: fullTerms }));
      mockRestAdapterPost.mockResolvedValue(JSON.stringify({
        catalogInfo: [{ id: '1', name: 'catA' }, { id: '2', name: 'catB' }],
      }));

      const result = await ESCustomHooksInstance.getFilters();

      expect(result).toEqual({
        marker: 'kept',
        skillName: { type: 'skillName', list: items(['js', 'css'], ['css']) },
        tagName: { type: 'tagName', list: items(['t1', 't2'], ['t1']) },
        catalogs: {
          type: 'catalogs',
          list: [
            { value: 'catA', label: 'catA', id: '1', name: 'catA', checked: false },
            { value: 'catB', label: 'catB', id: '2', name: 'catB', checked: true },
          ],
        },
        cities: { type: 'cities', list: items(['paris', 'rome'], ['rome']) },
        products: { type: 'products', list: items(['prodA', 'prodB'], ['prodA']) },
        roles: { type: 'roles', list: items(['roleA', 'roleB'], ['roleB']) },
        levels: { type: 'levels', list: items(['l1', 'l2'], ['l2']) },
      });
    });

    it('getFilters_guest_storesFilterDataOnAlmObjectForClientSideSearch', async () => {
      mockRestAdapterGet.mockResolvedValue(JSON.stringify({ terms: fullTerms }));
      mockRestAdapterPost.mockResolvedValue(JSON.stringify({
        catalogInfo: [{ id: '1', name: 'catA' }, { id: '2', name: 'catB' }],
      }));

      await ESCustomHooksInstance.getFilters();

      expect(mockSetALMAttribute.mock.calls).toEqual([
        [FILTER.SKILL_NAME, ['js', 'css']],
        [FILTER.TAG_NAME, ['t1', 't2']],
        [
          FILTER.CATALOGS,
          [
            { value: 'catA', label: 'catA', id: '1', name: 'catA', checked: false },
            { value: 'catB', label: 'catB', id: '2', name: 'catB', checked: false },
          ],
        ],
        [FILTER.CITIES, ['paris', 'rome']],
        [FILTER.PRODUCTS, ['prodA', 'prodB']],
        [FILTER.ROLES, ['roleA', 'roleB']],
        [FILTER.LEVELS, ['lvlX']],
      ]);
    });

    it('getFilters_guestWithoutOptionalTerms_storesEmptyArraysAndSkipsOptionalAttributes', async () => {
      mockRestAdapterGet.mockResolvedValue(JSON.stringify({ terms: {} }));

      const result = await ESCustomHooksInstance.getFilters();

      expect(mockSetALMAttribute.mock.calls).toEqual([
        [FILTER.SKILL_NAME, []],
        [FILTER.TAG_NAME, []],
        [FILTER.CATALOGS, []],
        [FILTER.CITIES, []],
      ]);
      expect(result.skillName).toEqual({ type: 'skillName', list: [] });
      expect(result.catalogs).toEqual({ type: 'catalogs', list: [] });
    });

    it('getFilters_guestOnlyProductAndRoleNames_storesOnlyThoseOptionalAttributes', async () => {
      mockRestAdapterGet.mockResolvedValue(
        JSON.stringify({
          terms: { recommendationProductNames: ['p'], recommendationRoleNames: ['r'] },
        })
      );

      await ESCustomHooksInstance.getFilters();

      const keys = mockSetALMAttribute.mock.calls.map(c => c[0]);
      expect(keys).toEqual([
        FILTER.SKILL_NAME,
        FILTER.TAG_NAME,
        FILTER.CATALOGS,
        FILTER.CITIES,
        FILTER.PRODUCTS,
        FILTER.ROLES,
      ]);
    });

    it('getFilters_guestOnlyRecommendationLevels_storesOnlyLevelsAttribute', async () => {
      mockRestAdapterGet.mockResolvedValue(
        JSON.stringify({ terms: { recommendationLevels: ['lvl'] } })
      );

      await ESCustomHooksInstance.getFilters();

      expect(mockSetALMAttribute.mock.calls.map(c => c[0])).toEqual([
        FILTER.SKILL_NAME,
        FILTER.TAG_NAME,
        FILTER.CATALOGS,
        FILTER.CITIES,
        FILTER.LEVELS,
      ]);
      expect(mockSetALMAttribute).toHaveBeenLastCalledWith(FILTER.LEVELS, ['lvl']);
    });

    it('getFilters_guestRoleLevelsPresent_usesRoleLevelsOverProductLevels', async () => {
      mockRestAdapterGet.mockResolvedValue(
        JSON.stringify({
          terms: { recommendationRoleLevels: ['r1'], recommendationProductLevels: ['p1'] },
        })
      );

      const result = await ESCustomHooksInstance.getFilters();

      expect(result.levels.list).toEqual(items(['r1']));
    });

    it('getFilters_guestOnlyProductLevels_fallsBackToProductLevels', async () => {
      mockRestAdapterGet.mockResolvedValue(
        JSON.stringify({ terms: { recommendationProductLevels: ['p1', 'p2'] } })
      );

      const result = await ESCustomHooksInstance.getFilters();

      expect(result.levels.list).toEqual(items(['p1', 'p2']));
    });

    it('getFilters_guestNullPayload_returnsUndefinedWithoutStoringAttributes', async () => {
      mockRestAdapterGet.mockResolvedValue('null');

      const result = await ESCustomHooksInstance.getFilters();

      expect(result).toBeUndefined();
      expect(mockSetALMAttribute).not.toHaveBeenCalled();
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
  });

  describe('redirect-gated methods', () => {
    const cases: Array<[string, any[]]> = [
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
      expect(mockRedirectToLoginAndAbort).toHaveBeenCalledTimes(1);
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

  describe('logged-in-only methods without a logged-in user', () => {
    it.each([
      ['getTrainingsForAuthor', ['a', 'user', 'name']],
      ['getTrainingInstanceSummary', ['c', 'i']],
      ['getUsersBadges', ['u', {}]],
      ['getCatalogsByIds', [['c']]],
      ['fetchCourseInstanceMapping', [{ id: 'c' }, 'i']],
    ])('%s_notLoggedIn_doesNotCallALM', async (method, args) => {
      mockALM[method].mockResolvedValue({ from: 'alm' });

      await hooks[method](...(args as any[]));

      expect(mockALM[method]).not.toHaveBeenCalled();
    });

    it('getCoursePathWidgetRecommendations_notLoggedIn_returnsNullWithoutCallingALM', async () => {
      const result = await ESCustomHooksInstance.getCoursePathWidgetRecommendations(
        {} as any,
        { page: 0, pageLimit: 1 } as any
      );

      expect(result).toBeNull();
      expect(mockALM.getCoursePathWidgetRecommendations).not.toHaveBeenCalled();
    });
  });

  describe('getSearchFilterList (guest)', () => {
    it('getSearchFilterList_notLoggedIn_returnsEsSearchResultWithSameArgs', async () => {
      const list = [{ value: 'js', label: 'js', checked: false }];
      mockFilters.getESSearchFilterList.mockResolvedValue(list);
      const selected = { js: true };

      const result = await ESCustomHooksInstance.getSearchFilterList('j', 'skillName', selected);

      expect(mockFilters.getESSearchFilterList).toHaveBeenCalledWith('j', 'skillName', selected);
      expect(result).toBe(list);
      expect(mockALM.getSearchFilterList).not.toHaveBeenCalled();
    });

    it('getSearchFilterList_loggedIn_doesNotCallEsSearch', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);

      await ESCustomHooksInstance.getSearchFilterList('j', 'skillName', {});

      expect(mockFilters.getESSearchFilterList).not.toHaveBeenCalled();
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

  describe('getCoursePathWidgetTrainings (guest) source fallthrough', () => {
    const bodyOf = () => JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);

    it('noLoIdsAndNoSourceDetails_rejectsProductRoleAndCatalogSourcesWithoutSearching', async () => {
      for (const source of [
        WIDGET_SOURCE.PRODUCT_SOURCE,
        WIDGET_SOURCE.ROLE_SOURCE,
        WIDGET_SOURCE.CATALOG_SOURCE,
      ]) {
        mockRestAdapterPost.mockClear();
        await expect(ESCustomHooksInstance.getCoursePathWidgetTrainings(
          { source } as any,
          { page: 0, pageLimit: 5 }
        )).rejects.toThrow();
        expect(mockRestAdapterPost).not.toHaveBeenCalled();
      }
    });

    it('unmatchedSourceWithSourceDetails_sendsEmptyTerms', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source: 'somethingElse', sourceDetails: { id: '1', name: 'X' } } as any,
        { page: 0, pageLimit: 5 }
      );

      expect(bodyOf().filters).toEqual({ terms: {}, range: {} });
    });

    it('emptyLoIdsArray_fallsBackToSourceFilter', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        {
          loIds: [],
          source: WIDGET_SOURCE.PRODUCT_SOURCE,
          sourceDetails: { id: '1', name: 'ProdA' },
        } as any,
        { page: 0, pageLimit: 5 }
      );

      expect(bodyOf().filters.terms).toEqual({ recommendationProductNames: ['ProdA'] });
    });

    it('nullSourceDetails_rejectsWithoutSearching', async () => {
      await expect(ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source: WIDGET_SOURCE.PRODUCT_SOURCE, sourceDetails: null } as any,
        { page: 0, pageLimit: 5 }
      )).rejects.toThrow();

      expect(mockRestAdapterPost).not.toHaveBeenCalled();
    });

    it('stringSourceDetails_appliesTheSelectedRoleFilter', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source: WIDGET_SOURCE.ROLE_SOURCE, sourceDetails: 'RoleA' } as any,
        { page: 0, pageLimit: 5 }
      );

      expect(bodyOf().filters.terms).toEqual({ recommendationRoleNames: ['RoleA'] });
    });
  });

  describe('getCategoryWidgetData (guest) imageUrl remap', () => {
    it('itemWithContentImageUrl_addsImageUrlAndKeepsOriginalFields_otherItemsUntouched', async () => {
      mockRestAdapterPost.mockResolvedValue(
        JSON.stringify({
          catalogInfo: [
            { id: 'catalog:1', name: 'A', contentImageUrl: 'http://img/a.png' },
            { id: 'catalog:2', name: 'B' },
          ],
        })
      );

      const result: any = await ESCustomHooksInstance.getCategoryWidgetData(
        { source: WIDGET_SOURCE.CATALOG_SOURCE } as any,
        { page: 0, pageLimit: 10 }
      );

      expect(result.categories).toStrictEqual([
        {
          id: 'catalog:1',
          name: 'A',
          contentImageUrl: 'http://img/a.png',
          imageUrl: 'http://img/a.png',
        },
        { id: 'catalog:2', name: 'B' },
      ]);
    });
  });
});
