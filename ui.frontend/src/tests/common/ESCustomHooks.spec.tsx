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

import { WIDGET_SOURCE } from '@utils/constants';
import type { PRLCriteria } from '@models/PrimeModels';
import type { CatalogFilterState } from '@almStore/reducers/catalog';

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
  getALMAccount: jest.fn(),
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
const mockGetALMAccount: jest.Mock = mockGlobal.getALMAccount;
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
  getDefaultFiltersState: jest.fn(() => ({
    skillName: { list: [] },
    tagName: { list: [] },
    catalogs: { list: [] },
    cities: { list: [] },
    products: { list: [] },
    roles: { list: [] },
    levels: { list: [] },
  })),
  updateFilterList: jest.fn((list: unknown) => list),
  getESSearchFilterList: jest.fn(() => Promise.resolve([])),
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
  useSyncedAccountData: true,
};

describe('ESCustomHooks', () => {
  describe.each(['initial', 'load-more'])('anonymous PRL request body: %s', mode => {
    const enabledCriteria: PRLCriteria = {
      enabled: true,
      products: { enabled: true, levelsEnabled: false },
      roles: { enabled: true, levelsEnabled: true },
    };

    it.each([
      { name: 'enabled NL criteria', criteria: enabledCriteria, products: true, roles: true },
      {
        name: 'disabled NL PRL',
        criteria: { ...enabledCriteria, enabled: false },
        products: false,
        roles: false,
      },
      {
        name: 'disabled NL products',
        criteria: { ...enabledCriteria, products: { enabled: false, levelsEnabled: false } },
        products: false,
        roles: true,
      },
      {
        name: 'disabled NL roles',
        criteria: { ...enabledCriteria, roles: { enabled: false, levelsEnabled: false } },
        products: true,
        roles: false,
      },
      { name: 'legacy host without criteria', criteria: undefined, products: false, roles: false },
    ])('preserves feature gates for $name', async ({ criteria, products, roles }) => {
      mockGetALMConfig.mockReturnValue({
        ...mockConfig,
        useSyncedAccountData: undefined,
      });
      mockGetALMUser.mockResolvedValue({ user: { account: { prlCriteria: criteria } } });

      const body = await getSearchBody('getAbstract');

      expect(mockGetALMAccount).not.toHaveBeenCalled();
      expect(mockGetALMUser).toHaveBeenCalledTimes(1);
      expect(body.filters.terms.catalogNames).toEqual(['getAbstract']);
      expect(body.filters.terms.recommendationProductNames).toEqual(
        products ? ['Creative Cloud'] : undefined
      );
      expect(body.filters.terms.recommendationRoleNames).toEqual(roles ? ['QE 1'] : undefined);
      expect(body.filters.terms.recommendationRoleLevels).toEqual(
        roles ? ['Beginner'] : undefined
      );
    });

    it.each([enabledCriteria, { ...enabledCriteria, enabled: false }, undefined])(
      'keeps the synced AEM snapshot authoritative: %j',
      async criteria => {
        mockGetALMConfig.mockReturnValue({ ...mockConfig, useSyncedAccountData: true });
        mockGetALMUser.mockResolvedValue({ user: { account: { prlCriteria: enabledCriteria } } });
        mockGetALMAccount.mockResolvedValue({ prlCriteria: criteria });

        const body = await getSearchBody();

        expect(mockGetALMAccount).toHaveBeenCalledTimes(1);
        expect(mockGetALMUser).not.toHaveBeenCalled();
        expect(body.filters.terms.recommendationProductNames).toEqual(
          criteria?.enabled ? ['Creative Cloud'] : undefined
        );
        expect(body.filters.terms.recommendationRoleNames).toEqual(
          criteria?.enabled ? ['QE 1'] : undefined
        );
      }
    );

    it.each([null, { user: {} }])('handles missing guest account data: %j', async guest => {
      mockGetALMConfig.mockReturnValue({ ...mockConfig, useSyncedAccountData: undefined });
      mockGetALMUser.mockResolvedValue(guest);

      const body = await getSearchBody();

      expect(body.filters.terms.recommendationProductNames).toBeUndefined();
      expect(body.filters.terms.recommendationRoleNames).toBeUndefined();
      expect(mockGetALMAccount).not.toHaveBeenCalled();
    });

    it.each([false, true])(
      'propagates account lookup failures without dropping filters (synced: %s)',
      async useSyncedAccountData => {
        const error = new Error('Account lookup failed');
        mockGetALMConfig.mockReturnValue({ ...mockConfig, useSyncedAccountData });
        const lookup = useSyncedAccountData ? mockGetALMAccount : mockGetALMUser;
        const otherLookup = useSyncedAccountData ? mockGetALMUser : mockGetALMAccount;
        lookup.mockRejectedValueOnce(error);

        await expect(getSearchBody()).rejects.toBe(error);

        expect(lookup).toHaveBeenCalledTimes(1);
        expect(otherLookup).not.toHaveBeenCalled();
        expect(mockRestAdapterPost).not.toHaveBeenCalled();
        expect(
          jest.requireMock('@utils/catalog').getRequestObjectForESApi
        ).not.toHaveBeenCalled();
      }
    );

    async function getSearchBody(catalogName = '') {
      const catalog = jest.requireActual<typeof import('@utils/catalog')>('@utils/catalog');
      jest
        .requireMock('@utils/catalog')
        .getRequestObjectForESApi.mockImplementation(catalog.getRequestObjectForESApi);
      const filters: CatalogFilterState = {
        products: 'Creative Cloud',
        roles: 'QE 1',
        levels: 'Beginner',
        catalogs: catalogName,
        loTypes: 'course',
        skillName: {},
        tagName: {},
        learnerState: '',
        loFormat: '',
        duration: '',
        skillLevel: '',
        price: '',
        priceRange: '',
        cities: '',
        announcedGroups: '',
        showFilterLists: '',
      };
      if (catalogName) {
        mockRestAdapterPost.mockResolvedValueOnce(
          JSON.stringify({ catalogInfo: [{ id: '1', name: catalogName }] })
        );
      }
      if (mode === 'initial') {
        await ESCustomHooksInstance.getTrainings(filters, 'name', '', false);
      } else {
        await ESCustomHooksInstance.loadMoreTrainings(
          filters, 'name', '', `${ES_BASE_URL}/search?page=1`, false
        );
      }
      const searchCall = mockRestAdapterPost.mock.calls.find(([call]) =>
        call.url.includes('/search?')
      );
      expect(searchCall).toBeDefined();
      return JSON.parse(searchCall![0].body);
    }
  });

  it.each([
    ['initial', true], ['load-more', true],
    ['initial', false], ['load-more', false],
    ['initial', undefined], ['load-more', undefined],
  ])(
    'uses synced account PRL when opted in and guest account PRL otherwise: %s, %s',
    async (mode, useSyncedAccountData) => {
      const prlCriteria = { enabled: true, roles: { enabled: true } };
      const guestCriteria = { enabled: true, products: { enabled: true } };
      mockGetALMConfig.mockReturnValue({ ...mockConfig, useSyncedAccountData });
      mockGetALMAccount.mockResolvedValue({ prlCriteria });
      mockGetALMUser.mockResolvedValue({ user: { account: { prlCriteria: guestCriteria } } });
      const filters = { roles: 'qe' } as any;

      if (mode === 'initial') {
        await ESCustomHooksInstance.getTrainings(filters, 'name', '', false);
      } else {
        await ESCustomHooksInstance.loadMoreTrainings(
          filters, 'name', '', `${ES_BASE_URL}/search?page=1`, false
        );
      }

      expect(mockGetALMAccount).toHaveBeenCalledTimes(useSyncedAccountData ? 1 : 0);
      expect(mockGetALMUser).toHaveBeenCalledTimes(useSyncedAccountData ? 0 : 1);
      expect(jest.requireMock('@utils/catalog').getRequestObjectForESApi).toHaveBeenCalledWith(
        filters, 'name', '', useSyncedAccountData ? prlCriteria : guestCriteria
      );
    }
  );

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetALMConfig.mockReturnValue(mockConfig);
    mockIsUserLoggedIn.mockReturnValue(false);
    mockRedirectToLoginAndAbort.mockReturnValue(false);
    mockGetQueryParamsFromUrl.mockReturnValue({});
    mockGetALMAccount.mockResolvedValue({});
    mockGetALMUser.mockResolvedValue(null);
    mockRestAdapterGet.mockResolvedValue(JSON.stringify({ terms: {} }));
    mockRestAdapterPost.mockResolvedValue(JSON.stringify({ results: [], next: '' }));
    mockParseESResponse.mockImplementation((results: unknown) => results || []);
    const mockFilters = jest.requireMock('@utils/filters');
    mockFilters.getDefaultFiltersState.mockReturnValue({
      skillName: { list: [] },
      tagName: { list: [] },
      catalogs: { list: [] },
      cities: { list: [] },
      products: { list: [] },
      roles: { list: [] },
      levels: { list: [] },
    });
    mockFilters.updateFilterList.mockImplementation((list: unknown) => list);
    mockFilters.getESSearchFilterList.mockResolvedValue([]);
    jest.requireMock('@utils/catalog').getRequestObjectForESApi.mockReturnValue({ query: '', filters: {} });
    ESCustomHooksInstance.setConfigUrls();
  });

  describe('setConfigUrls', () => {
    it('setConfigUrls_updatesEsBaseUrlFromNewConfig', () => {
      mockGetALMConfig.mockReturnValue({ ...mockConfig, esBaseUrl: 'https://new-es.example.com' });

      ESCustomHooksInstance.setConfigUrls();

      expect(ESCustomHooksInstance.esBaseUrl).toBe('https://new-es.example.com');
    });
  });

  describe('getTraining', () => {
    it('getTraining_alwaysDelegatesToAkamai_withCorrectArgs', async () => {
      const mockLO = { id: 'course:123' };
      mockAkamaiGetTraining.mockResolvedValue(mockLO);

      const result = await ESCustomHooksInstance.getTraining('course:123', { include: 'instances' });

      expect(mockAkamaiGetTraining).toHaveBeenCalledWith('course:123', { include: 'instances' });
      expect(result).toEqual(mockLO);
    });

    it('getTraining_loggedIn_stillDelegatesToAkamai', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);

      await ESCustomHooksInstance.getTraining('course:123', {});

      expect(mockAkamaiGetTraining).toHaveBeenCalledWith('course:123', {});
      expect(mockALM.getTraining).not.toHaveBeenCalled();
    });
  });

  describe('getTrainings', () => {
    it('getTrainings_loggedIn_delegatesToALMWithCorrectArgs', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const mockResult = { trainings: [], next: '', meta: {} };
      mockALM.getTrainings.mockResolvedValue(mockResult);
      const filterState = {} as any;

      const result = await ESCustomHooksInstance.getTrainings(filterState, 'date', 'test', true);

      expect(mockALM.getTrainings).toHaveBeenCalledWith(filterState, 'date', 'test', true);
      expect(mockGetALMUser).not.toHaveBeenCalled();
      expect(mockGetALMAccount).not.toHaveBeenCalled();
      expect(result).toEqual(mockResult);
      expect(mockRestAdapterPost).not.toHaveBeenCalled();
    });

    it('getTrainings_notLoggedIn_postsToEsSearchEndpoint', async () => {
      mockRestAdapterPost.mockResolvedValue(JSON.stringify({ results: [{ id: 'course:1' }], next: 'next-cursor', count: 42 }));

      const result = await ESCustomHooksInstance.getTrainings({} as any, 'date', '', false);

      expect(mockRestAdapterPost).toHaveBeenCalledWith(
        expect.objectContaining({ url: `${ES_BASE_URL}/search?size=9` })
      );
      expect(result.trainings).toEqual([{ id: 'course:1' }]);
      expect(result.next).toBe('next-cursor');
      expect(result.meta).toEqual({ formalCount: 42 });
    });

    it('getTrainings_nullEsBaseUrl_refreshesConfigBeforePost', async () => {
      (ESCustomHooksInstance as any).esBaseUrl = null;

      await ESCustomHooksInstance.getTrainings({} as any, 'date', '', false);

      expect(mockRestAdapterPost).toHaveBeenCalledWith(
        expect.objectContaining({ url: expect.stringContaining(ES_BASE_URL) })
      );
    });
  });

  describe('loadMoreTrainings', () => {
    it('loadMoreTrainings_loggedIn_delegatesToALM', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);

      await ESCustomHooksInstance.loadMoreTrainings({} as any, 'date', '', 'https://next', false);

      expect(mockALM.loadMoreTrainings).toHaveBeenCalledWith({}, 'date', '', 'https://next', false);
      expect(mockGetALMUser).not.toHaveBeenCalled();
      expect(mockGetALMAccount).not.toHaveBeenCalled();
      expect(mockRestAdapterPost).not.toHaveBeenCalled();
    });

    it('loadMoreTrainings_notLoggedIn_postsToProvidedUrl_returnsLearningObjectListAndNext', async () => {
      const url = 'https://es.example.com/search?page=1';
      mockRestAdapterPost.mockResolvedValue(JSON.stringify({ results: [{ id: 'course:1' }], next: 'page-2' }));

      const result = await ESCustomHooksInstance.loadMoreTrainings({} as any, 'date', '', url, false);

      expect(mockRestAdapterPost).toHaveBeenCalledWith(expect.objectContaining({ url }));
      expect(result!.learningObjectList).toEqual([{ id: 'course:1' }]);
      expect(result!.links.next).toBe('page-2');
    });
  });

  describe('loadMore', () => {
    it('loadMore_redirectTrue_returnsUndefined', async () => {
      mockRedirectToLoginAndAbort.mockReturnValue(true);

      const result = await ESCustomHooksInstance.loadMore('https://next');

      expect(result).toBeUndefined();
      expect(mockALM.loadMore).not.toHaveBeenCalled();
    });

    it('loadMore_loggedIn_delegatesToALM', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const mockData = { learningObjectList: [] };
      mockALM.loadMore.mockResolvedValue(mockData);

      const result = await ESCustomHooksInstance.loadMore('https://next');

      expect(mockALM.loadMore).toHaveBeenCalledWith('https://next');
      expect(result).toEqual(mockData);
    });

    it('loadMore_notLoggedIn_returnsUndefined', async () => {
      const result = await ESCustomHooksInstance.loadMore('https://next');

      expect(result).toBeUndefined();
    });
  });

  describe('auth-gated methods — redirectToLoginAndAbort returns true', () => {
    beforeEach(() => {
      mockRedirectToLoginAndAbort.mockReturnValue(true);
    });

    it('enrollToTraining_redirectTrue_returnsUndefined', async () => {
      const result = await ESCustomHooksInstance.enrollToTraining({});
      expect(result).toBeUndefined();
      expect(mockALM.enrollToTraining).not.toHaveBeenCalled();
    });

    it('unenrollFromTraining_redirectTrue_returnsUndefined', async () => {
      const result = await ESCustomHooksInstance.unenrollFromTraining('enroll123');
      expect(result).toBeUndefined();
      expect(mockALM.unenrollFromTraining).not.toHaveBeenCalled();
    });

    it('getAllDiscussions_redirectTrue_returnsUndefined', async () => {
      const result = await ESCustomHooksInstance.getAllDiscussions({}, 'course:123');
      expect(result).toBeUndefined();
      expect(mockALM.getAllDiscussions).not.toHaveBeenCalled();
    });
  });

  describe('not-logged-in guard', () => {
    it('getTrainingsForAuthor_notLoggedIn_returnsUndefined', async () => {
      const result = await ESCustomHooksInstance.getTrainingsForAuthor('author1', 'internal', 'date');
      expect(result).toBeUndefined();
      expect(mockALM.getTrainingsForAuthor).not.toHaveBeenCalled();
    });

    it('getTrainingInstanceSummary_notLoggedIn_returnsNull', async () => {
      const result = await ESCustomHooksInstance.getTrainingInstanceSummary('course:123', 'inst456');
      expect(result).toBeNull();
    });

    it('getRubricAssessment_notLoggedIn_returnsNull', async () => {
      const result = await ESCustomHooksInstance.getRubricAssessment('course:123', 'resource:456');
      expect(result).toBeNull();
      expect(mockALM.getRubricAssessment).not.toHaveBeenCalled();
    });

    it('getEvaluationResult_notLoggedIn_returnsNull', async () => {
      const result = await ESCustomHooksInstance.getEvaluationResult('resource-1_grade');
      expect(result).toBeNull();
      expect(mockALM.getEvaluationResult).not.toHaveBeenCalled();
    });

    it('getUsersBadges_notLoggedIn_returnsUndefined', async () => {
      const result = await ESCustomHooksInstance.getUsersBadges('user123', {});
      expect(result).toBeUndefined();
    });

    it('getCatalogsByIds_notLoggedIn_resolvesPublicCatalogs', async () => {
      mockRestAdapterPost.mockResolvedValueOnce(JSON.stringify({
        catalogInfo: [{ id: 'cat1', name: 'Catalog' }],
      }));
      const result = await ESCustomHooksInstance.getCatalogsByIds(['cat1']);
      expect(result).toEqual([{ id: 'cat1', name: 'Catalog' }]);
    });

    it('fetchCourseInstanceMapping_notLoggedIn_returnsUndefined', async () => {
      const result = await ESCustomHooksInstance.fetchCourseInstanceMapping({} as any, 'inst456');
      expect(result).toBeUndefined();
    });
  });

  describe('getRubricAssessment', () => {
    it('getRubricAssessment_loggedIn_delegatesToALM', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const mockRubricAssessment = { rubricAssessmentId: 1 };
      mockALM.getRubricAssessment.mockResolvedValue(mockRubricAssessment);

      const result = await ESCustomHooksInstance.getRubricAssessment(
        'course:123',
        'resource:456',
        'en_US'
      );

      expect(mockALM.getRubricAssessment).toHaveBeenCalledWith('course:123', 'resource:456', 'en_US');
      expect(result).toEqual(mockRubricAssessment);
    });
  });

  describe('getEvaluationResult', () => {
    it('getEvaluationResult_loggedIn_delegatesToALM', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const mockEvaluationResult = { submittedBy: 'Jane Doe' };
      mockALM.getEvaluationResult.mockResolvedValue(mockEvaluationResult);

      const result = await ESCustomHooksInstance.getEvaluationResult('resource-1_grade', 'en_US');

      expect(mockALM.getEvaluationResult).toHaveBeenCalledWith('resource-1_grade', 'en_US');
      expect(result).toEqual(mockEvaluationResult);
    });
  });

  describe('getFilters', () => {
    it('getFilters_loggedIn_delegatesToALM', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const mockFilters = { skillName: { list: [] } };
      mockALM.getFilters.mockResolvedValue(mockFilters);

      const result = await ESCustomHooksInstance.getFilters();

      expect(mockALM.getFilters).toHaveBeenCalled();
      expect(result).toEqual(mockFilters);
      expect(mockRestAdapterGet).not.toHaveBeenCalled();
    });

    it('getFilters_notLoggedIn_getsFilterableDataFromEsEndpoint', async () => {
      mockRestAdapterGet.mockResolvedValue(
        JSON.stringify({ terms: { loSkillNames: ['JavaScript'], tags: ['web'] } })
      );

      await ESCustomHooksInstance.getFilters();

      expect(mockRestAdapterGet).toHaveBeenCalledWith({
        url: `${ES_BASE_URL}/filterableData`,
      });
    });
  });

  describe('getCoursePathWidgetTrainings', () => {
    it.each([
      [WIDGET_SOURCE.PRODUCT_SOURCE, 'recommendationProductNames'],
      [WIDGET_SOURCE.ROLE_SOURCE, 'recommendationRoleNames'],
      [WIDGET_SOURCE.SKILL_SOURCE, 'loSkillNames'],
    ])('filters every anonymous %s selection without splitting names', async (source, key) => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source, sourceDetails: ['Sales, EMEA', { name: 'Ops' }], sort: '-name' },
        { page: 0, pageLimit: 9 }
      );
      const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
      expect(body.filters.terms[key]).toEqual(['Sales, EMEA', 'Ops']);
    });

    it('resolves mixed catalog multi-select values and keeps public siblings on load more', async () => {
      mockRestAdapterPost.mockResolvedValueOnce(JSON.stringify({
        catalogInfo: [{ id: '53227', name: 'Sales, EMEA' }],
      })).mockResolvedValue(JSON.stringify({ results: [], next: '' }));
      const filters = {
        source: WIDGET_SOURCE.CATALOG_SOURCE,
        sourceDetails: ['catalog:53227', { id: ['53228'] }, { name: 'Engineering' }],
        sort: '-name',
      };
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(filters, { page: 0, pageLimit: 9 });
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(filters, { page: 1, pageLimit: 9 });
      const categoryCalls = mockRestAdapterPost.mock.calls.filter(([call]) => call.url.endsWith('/categories'));
      expect(categoryCalls).toHaveLength(1);
      expect(JSON.parse(categoryCalls[0][0].body).catalogIds).toEqual(['catalog:53227', 'catalog:53228']);
      for (const [call] of mockRestAdapterPost.mock.calls.filter(([call]) => call.url.includes('/search?'))) {
        expect(JSON.parse(call.body).filters.terms.catalogNames).toEqual(['Engineering', 'Sales, EMEA']);
      }
    });

    it('does not search when no catalog from a multi-select list is public', async () => {
      mockRestAdapterPost.mockResolvedValue(JSON.stringify({ catalogInfo: [] }));
      const result = await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source: WIDGET_SOURCE.CATALOG_SOURCE, sourceDetails: ['53228', { id: '53229' }], sort: '-name' },
        { page: 0, pageLimit: 9 }
      );
      expect(result.trainings).toEqual([]);
      expect(mockRestAdapterPost).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterPost.mock.calls[0][0].url).toBe(`${ES_BASE_URL}/categories`);
    });

    it('keeps public catalogs from a mixed public/private multi-selection and caches the lookup', async () => {
      mockRestAdapterPost
        .mockResolvedValueOnce(JSON.stringify({
          catalogInfo: [
            { id: '53227', name: 'Sales, EMEA' },
            { id: '53229', name: 'Engineering' },
          ],
        }))
        .mockResolvedValue(JSON.stringify({ results: [], next: '' }));
      const filters = {
        source: WIDGET_SOURCE.CATALOG_SOURCE,
        sourceDetails: { id: ['53227', '53228', '53229'] },
        sort: '-name',
      };
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(filters, { page: 0, pageLimit: 9 });
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(filters, { page: 1, pageLimit: 9 });
      expect(mockRestAdapterPost.mock.calls.filter(([c]) => c.url.endsWith('/categories'))).toHaveLength(1);
      for (const [call] of mockRestAdapterPost.mock.calls.filter(([c]) => c.url.includes('/search?'))) {
        expect(JSON.parse(call.body).filters.terms.catalogNames).toEqual(['Sales, EMEA', 'Engineering']);
      }
    });

    it('resolves current catalog names by ID rather than stale authored names', async () => {
      mockRestAdapterPost
        .mockResolvedValueOnce(JSON.stringify({
          catalogInfo: [
            { id: '53229', name: 'Localized Engineering' },
            { id: '53227', name: 'Renamed Sales' },
          ],
        }))
        .mockResolvedValueOnce(JSON.stringify({ results: [], next: '' }));

      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        {
          source: WIDGET_SOURCE.CATALOG_SOURCE,
          sourceDetails: [
            { id: ['53227', '53229'], name: 'Old name' },
            { name: 'Name-only catalog' },
          ],
          sort: '-name',
        },
        { page: 0, pageLimit: 9 }
      );

      expect(JSON.parse(mockRestAdapterPost.mock.calls[0][0].body).catalogIds).toEqual([
        'catalog:53227', 'catalog:53229',
      ]);
      expect(JSON.parse(mockRestAdapterPost.mock.calls[1][0].body).filters.terms.catalogNames).toEqual([
        'Name-only catalog', 'Localized Engineering', 'Renamed Sales',
      ]);
    });

    it('evicts a rejected catalog lookup so it can be retried', async () => {
      const filters = {
        source: WIDGET_SOURCE.CATALOG_SOURCE,
        sourceDetails: { id: ['53227', '53228'] },
        sort: '-name',
      };
      mockRestAdapterPost.mockRejectedValueOnce(new Error('Network failed'));
      await expect(ESCustomHooksInstance.getCoursePathWidgetTrainings(filters, { page: 0, pageLimit: 9 }))
        .rejects.toThrow('Network failed');
      mockRestAdapterPost.mockResolvedValueOnce(JSON.stringify({
        catalogInfo: [{ id: '53227', name: 'Public' }],
      })).mockResolvedValueOnce(JSON.stringify({ results: [], next: '' }));
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(filters, { page: 0, pageLimit: 9 });
      expect(mockRestAdapterPost.mock.calls.filter(([c]) => c.url.endsWith('/categories'))).toHaveLength(2);
    });

    it.each([
      [WIDGET_SOURCE.CATALOG_SOURCE, { id: ['catalog:', ' '] }],
      [WIDGET_SOURCE.CATALOG_SOURCE, undefined],
      [WIDGET_SOURCE.PRODUCT_SOURCE, { name: ' ' }],
      [WIDGET_SOURCE.ROLE_SOURCE, undefined],
      [WIDGET_SOURCE.SKILL_SOURCE, { name: ' ' }],
      [WIDGET_SOURCE.CATALOG_SOURCE, []],
      [WIDGET_SOURCE.PRODUCT_SOURCE, []],
      [WIDGET_SOURCE.ROLE_SOURCE, []],
      [WIDGET_SOURCE.SKILL_SOURCE, []],
      [WIDGET_SOURCE.PRODUCT_SOURCE, ['Sales', { id: 'missing-name' }]],
      [WIDGET_SOURCE.CATALOG_SOURCE, ['53227', {}]],
    ])('rejects incomplete %s configuration without searching', async (source, sourceDetails) => {
      await expect(ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source, sourceDetails, sort: '-name' },
        { page: 0, pageLimit: 9 }
      )).rejects.toThrow();
      expect(mockRestAdapterPost).not.toHaveBeenCalled();
    });

    beforeEach(() => {
      mockRestAdapterPost.mockResolvedValue(
        JSON.stringify({ results: [{ id: 'course:1' }], next: 'next-cursor' })
      );
    });

    it.each(['initial', 'load-more'])('resolves catalog IDs for anonymous %s search without splitting names', async mode => {
      const request = { filters: { terms: {} } };
      jest.requireMock('@utils/catalog').getRequestObjectForESApi.mockReturnValue(request);
      mockRestAdapterPost.mockResolvedValueOnce(JSON.stringify({
        catalogInfo: [{ id: '53227', name: 'Sales, EMEA' }],
      })).mockResolvedValueOnce(JSON.stringify({ results: [], next: '' }));
      const filters = { catalogs: '53227,53228' } as any;
      if (mode === 'initial') {
        await ESCustomHooksInstance.getTrainings(filters, 'name', '', false);
      } else {
        await ESCustomHooksInstance.loadMoreTrainings(filters, 'name', '', `${ES_BASE_URL}/search?page=1`, false);
      }
      expect(filters.catalogs).toBe('53227,53228');
      expect(JSON.parse(mockRestAdapterPost.mock.calls[1][0].body).filters.terms.catalogNames).toEqual(['Sales, EMEA']);
    });

    it('never sends an unfiltered catalog search when no selected public IDs resolve', async () => {
      jest.requireMock('@utils/catalog').getRequestObjectForESApi.mockReturnValue({ filters: { terms: {} } });
      mockRestAdapterPost.mockResolvedValueOnce(JSON.stringify({ catalogInfo: [] }));
      const result = await ESCustomHooksInstance.getTrainings({ catalogs: '53228' } as any, 'name', '', false);
      expect(result.trainings).toEqual([]);
      expect(mockRestAdapterPost).toHaveBeenCalledTimes(1);
    });

    it('does not fetch public catalogs when there are no selected catalogs to hydrate', async () => {
      await expect(ESCustomHooksInstance.getCatalogsByIds([])).resolves.toEqual([]);
      expect(mockRestAdapterPost).not.toHaveBeenCalled();
    });

    it.each(['initial', 'load-more', 'hydrate'])(
      'resolves AEM catalog IDs beyond the full-list lookup limit for %s',
      async mode => {
        jest.requireMock('@utils/catalog').getRequestObjectForESApi.mockReturnValue({
          filters: { terms: {} },
        });
        const catalog = { id: '999999', name: 'Later public catalog' };
        mockRestAdapterPost.mockImplementation(async ({ url, body }) => {
          if (url.endsWith('/categories')) {
            return JSON.stringify({
              catalogInfo: JSON.parse(body).catalogIds?.includes('catalog:999999')
                ? [catalog]
                : Array.from({ length: 100 }, (_, id) => ({ id: String(id), name: `Catalog ${id}` })),
            });
          }
          return JSON.stringify({ results: [{ id: 'course:1' }], next: '' });
        });
        const filters = { catalogs: 'catalog:999999' } as any;

        if (mode === 'initial') {
          expect((await ESCustomHooksInstance.getTrainings(filters, 'name', '', false)).trainings)
            .toEqual([{ id: 'course:1' }]);
        } else if (mode === 'load-more') {
          expect((await ESCustomHooksInstance.loadMoreTrainings(
            filters, 'name', '', `${ES_BASE_URL}/search?page=1`, false
          )).learningObjectList).toEqual([{ id: 'course:1' }]);
        } else {
          expect(await ESCustomHooksInstance.getCatalogsByIds(['catalog:999999']))
            .toEqual([{ ...catalog, id: 'catalog:999999' }]);
        }
        const categoryCalls = mockRestAdapterPost.mock.calls.filter(([call]) => call.url.endsWith('/categories'));
        expect(categoryCalls).toHaveLength(1);
        expect(JSON.parse(categoryCalls[0][0].body).catalogIds).toEqual(['catalog:999999']);
      }
    );

    it.each(['initial', 'load-more'])(
      'accepts legacy catalog names together with IDs for %s search',
      async mode => {
        mockGetALMConfig.mockReturnValue({ ...mockConfig, useSyncedAccountData: undefined });
        jest.requireMock('@utils/catalog').getRequestObjectForESApi.mockReturnValue({
          filters: { terms: {} },
        });
        mockRestAdapterPost.mockResolvedValueOnce(JSON.stringify({
          catalogInfo: [
            { id: '53227', name: 'Sales' },
            { id: '53229', name: 'Engineering' },
            { id: '53230', name: 'Unselected' },
          ],
        })).mockResolvedValueOnce(JSON.stringify({ results: [], next: '' }));
        const filters = { catalogs: ' Sales, catalog:53229, private ' } as any;

        if (mode === 'initial') {
          await ESCustomHooksInstance.getTrainings(filters, 'name', '', false);
        } else {
          await ESCustomHooksInstance.loadMoreTrainings(
            filters, 'name', '', `${ES_BASE_URL}/search?page=1`, false
          );
        }

        expect(JSON.parse(mockRestAdapterPost.mock.calls[1][0].body).filters.terms.catalogNames)
          .toEqual(['Sales', 'Engineering']);
        expect(filters.catalogs).toBe(' Sales, catalog:53229, private ');
      }
    );

    it('preserves a legacy catalog name containing a comma', async () => {
      jest.requireMock('@utils/catalog').getRequestObjectForESApi.mockReturnValue({
        filters: { terms: {} },
      });
      mockRestAdapterPost.mockResolvedValueOnce(JSON.stringify({
        catalogInfo: [
          { id: '53227', name: 'Sales, EMEA' },
          { id: '53228', name: 'Sales' },
        ],
      })).mockResolvedValueOnce(JSON.stringify({ results: [], next: '' }));

      await ESCustomHooksInstance.getTrainings(
        { catalogs: ' Sales, EMEA ' } as any, 'name', '', false
      );

      expect(JSON.parse(mockRestAdapterPost.mock.calls[1][0].body).filters.terms.catalogNames)
        .toEqual(['Sales, EMEA']);
    });

    it.each([true, false])(
      'hydrates anonymous catalog selections and keeps host-compatible facet values: %s',
      async useSyncedAccountData => {
        mockGetALMConfig.mockReturnValue({ ...mockConfig, useSyncedAccountData });
        mockGetQueryParamsFromUrl.mockReturnValue({ catalogs: ' Sales ' });
        mockRestAdapterGet.mockResolvedValue(JSON.stringify({ terms: { catalogNames: ['Sales'] } }));
        mockRestAdapterPost.mockResolvedValue(JSON.stringify({
          catalogInfo: [
            { id: '53227', name: 'Sales' },
            { id: '53228', name: 'No content' },
          ],
        }));

        const filters = await ESCustomHooksInstance.getFilters();
        expect(filters!.catalogs.list).toEqual([
          expect.objectContaining({
            value: useSyncedAccountData ? '53227' : 'Sales', label: 'Sales', checked: true,
          }),
        ]);
        expect(await ESCustomHooksInstance.getSearchFilterList('sales', 'catalogs', { Sales: true }))
          .toEqual([{ value: useSyncedAccountData ? '53227' : 'Sales', label: 'Sales', checked: true }]);
        expect(await ESCustomHooksInstance.getCatalogsByIds([' Sales ', ' catalog:53227 ']))
          .toEqual([
            { id: ' Sales ', name: 'Sales' },
            { id: ' catalog:53227 ', name: 'Sales' },
          ]);
      }
    );

    it('keeps other filters available and retries after a public catalog lookup fails', async () => {
      mockRestAdapterGet.mockResolvedValue(JSON.stringify({
        terms: {
          catalogNames: ['Sales'], loSkillNames: ['JavaScript'], tags: ['Web'],
          cities: ['Paris'], recommendationProductNames: ['Product'],
          recommendationRoleNames: ['Role'], recommendationRoleLevels: ['BEGINNER'],
        },
      }));
      mockRestAdapterPost.mockRejectedValueOnce(new Error('Categories unavailable'));

      const filters = await ESCustomHooksInstance.getFilters();

      expect(filters!.catalogs.list).toEqual([]);
      for (const [key, label] of [
        ['skillName', 'JavaScript'], ['tagName', 'Web'], ['cities', 'Paris'],
        ['products', 'Product'], ['roles', 'Role'], ['levels', 'BEGINNER'],
      ]) {
        expect((filters as any)[key].list).toEqual([
          expect.objectContaining({ label }),
        ]);
      }
      mockRestAdapterPost.mockResolvedValueOnce(JSON.stringify({
        catalogInfo: [{ id: '53227', name: 'Sales' }],
      }));
      expect((await ESCustomHooksInstance.getFilters())!.catalogs.list).toHaveLength(1);
    });

    it('returns an empty catalog search result on lookup failure and allows a retry', async () => {
      mockRestAdapterPost.mockRejectedValueOnce(new Error('Categories unavailable'));
      await expect(ESCustomHooksInstance.getSearchFilterList('sales', 'catalogs', {}))
        .resolves.toEqual([]);

      mockRestAdapterPost.mockResolvedValueOnce(JSON.stringify({
        catalogInfo: [{ id: '53227', name: 'Sales' }],
      }));
      await expect(ESCustomHooksInstance.getSearchFilterList('sales', 'catalogs', {}))
        .resolves.toEqual([{ value: '53227', label: 'Sales', checked: false }]);
    });

    it('bounds public catalog pagination when the backend keeps returning full pages', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      mockRestAdapterPost.mockResolvedValue(JSON.stringify({
        catalogInfo: Array.from({ length: 100 }, (_, id) => ({ id: String(id), name: `Catalog ${id}` })),
      }));
      try {
        await ESCustomHooksInstance.getSearchFilterList('missing', 'catalogs', {});
        expect(mockRestAdapterPost).toHaveBeenCalledTimes(50);
        expect(JSON.parse(mockRestAdapterPost.mock.calls[49][0].body).page).toBe(49);
        expect(warn).toHaveBeenCalledWith('Public catalog lookup truncated at', 5000);
      } finally {
        warn.mockRestore();
      }
    });

    it('uses catalog IDs for anonymous facet options and selected search results', async () => {
      mockRestAdapterGet.mockResolvedValue(JSON.stringify({ terms: { catalogNames: ['Sales, EMEA'] } }));
      mockRestAdapterPost.mockResolvedValue(JSON.stringify({
        catalogInfo: [{ id: '53227', name: 'Sales, EMEA' }],
      }));
      const filters = await ESCustomHooksInstance.getFilters();
      expect(filters!.catalogs.list).toEqual([
        expect.objectContaining({ value: '53227', label: 'Sales, EMEA' }),
      ]);
      const options = await ESCustomHooksInstance.getSearchFilterList('sales', 'catalogs', { '53227': true });
      expect(options).toEqual([{ value: '53227', label: 'Sales, EMEA', checked: true }]);
    });

    it('getCoursePathWidgetTrainings_loggedIn_delegatesToALM', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const mockResult = { trainings: [], next: '', meta: {} };
      mockALM.getCoursePathWidgetTrainings.mockResolvedValue(mockResult);
      const filters = { loIds: ['course:1'] } as any;
      const pagination = { page: 0, pageLimit: 10 };

      const result = await ESCustomHooksInstance.getCoursePathWidgetTrainings(filters, pagination);

      expect(mockALM.getCoursePathWidgetTrainings).toHaveBeenCalledWith(filters, pagination);
      expect(result).toEqual(mockResult);
      expect(mockRestAdapterPost).not.toHaveBeenCalled();
    });

    it('delegates an authenticated multi-select list unchanged', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const filters = {
        source: WIDGET_SOURCE.ROLE_SOURCE,
        sourceDetails: ['Sales', { name: 'Ops' }],
        sort: '-name',
      };
      const pagination = { page: 0, pageLimit: 9 };
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(filters, pagination);
      expect(mockALM.getCoursePathWidgetTrainings).toHaveBeenCalledWith(filters, pagination);
      expect(mockRestAdapterPost).not.toHaveBeenCalled();
    });

    it('getCoursePathWidgetTrainings_withLoIds_includesLoIdsInRequestBody', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['course:1', 'course:2'] } as any,
        { page: 0, pageLimit: 10 }
      );

      const call = mockRestAdapterPost.mock.calls[0][0];
      const body = JSON.parse(call.body);
      expect(body.filters.terms.loId).toEqual(['course:1', 'course:2']);
    });

    it('getCoursePathWidgetTrainings_productSource_setsRecommendationProductNamesFilter', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source: WIDGET_SOURCE.PRODUCT_SOURCE, sourceDetails: { name: 'TestProduct' } } as any,
        { page: 0, pageLimit: 10 }
      );

      const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
      expect(body.filters.terms.recommendationProductNames).toEqual(['TestProduct']);
    });

    it('getCoursePathWidgetTrainings_roleSource_setsRecommendationRoleNamesFilter', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source: WIDGET_SOURCE.ROLE_SOURCE, sourceDetails: { name: 'TestRole' } } as any,
        { page: 0, pageLimit: 10 }
      );

      const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
      expect(body.filters.terms.recommendationRoleNames).toEqual(['TestRole']);
    });

    it('getCoursePathWidgetTrainings_catalogSource_setsCatalogNamesFilter', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source: WIDGET_SOURCE.CATALOG_SOURCE, sourceDetails: { name: 'TestCatalog' } } as any,
        { page: 0, pageLimit: 10 }
      );

      const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
      expect(body.filters.terms.catalogNames).toEqual(['TestCatalog']);
    });

    it.each([
      [WIDGET_SOURCE.PRODUCT_SOURCE, 'Photoshop', 'recommendationProductNames'],
      [WIDGET_SOURCE.ROLE_SOURCE, 'Designer', 'recommendationRoleNames'],
      [WIDGET_SOURCE.SKILL_SOURCE, 'Sales', 'loSkillNames'],
    ])('normalizes an anonymous %s source string inside ES', async (source, name, key) => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source, sourceDetails: name, sort: '-name' },
        { page: 0, pageLimit: 9 }
      );

      const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
      expect(body.filters.terms[key]).toEqual([name]);
    });

    it('resolves an anonymous authored catalog string inside ES', async () => {
      mockRestAdapterPost
        .mockResolvedValueOnce(
          JSON.stringify({ catalogInfo: [{ id: '53227', name: 'Public Catalog' }] })
        )
        .mockResolvedValueOnce(JSON.stringify({ results: [], next: '' }));

      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { source: WIDGET_SOURCE.CATALOG_SOURCE, sourceDetails: '53227', sort: '-name' },
        { page: 0, pageLimit: 9 }
      );

      expect(JSON.parse(mockRestAdapterPost.mock.calls[0][0].body).catalogIds).toEqual([
        'catalog:53227',
      ]);
      expect(
        JSON.parse(mockRestAdapterPost.mock.calls[1][0].body).filters.terms.catalogNames
      ).toEqual(['Public Catalog']);
    });

    it.each([
      [WIDGET_SOURCE.CATALOG_SOURCE, '53227'],
      [WIDGET_SOURCE.CATALOG_SOURCE, ''],
      [WIDGET_SOURCE.PRODUCT_SOURCE, 'Photoshop'],
      [WIDGET_SOURCE.ROLE_SOURCE, 'Designer'],
      [WIDGET_SOURCE.SKILL_SOURCE, 'Sales'],
    ])('delegates logged-in %s source strings without normalization', async (source, value) => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const filters = { source, sourceDetails: value, sort: '-name' };
      const pagination = { page: 0, pageLimit: 9 };

      await ESCustomHooksInstance.getCoursePathWidgetTrainings(filters, pagination);

      expect(mockALM.getCoursePathWidgetTrainings.mock.calls[0][0]).toBe(filters);
      expect(filters.sourceDetails).toBe(value);
      expect(mockRestAdapterPost).not.toHaveBeenCalled();
    });

    it.each(['53227', 'catalog:53227'])(
      'resolves authored catalog ID %s before searching by name',
      async id => {
        mockRestAdapterPost
          .mockResolvedValueOnce(
            JSON.stringify({ catalogInfo: [{ id: 'catalog:53227', name: 'Public Catalog' }] })
          )
          .mockResolvedValueOnce(JSON.stringify({ results: [], next: '' }));

        await ESCustomHooksInstance.getCoursePathWidgetTrainings(
          { source: WIDGET_SOURCE.CATALOG_SOURCE, sourceDetails: { id }, sort: '-name' },
          { page: 2, pageLimit: 9 }
        );

        const calls = mockRestAdapterPost.mock.calls;
        expect(calls[0][0].url).toBe(`${ES_BASE_URL}/categories`);
        expect(JSON.parse(calls[0][0].body)).toMatchObject({
          includeCatalogInfo: true,
          catalogIds: ['catalog:53227'],
          page: 0,
        });
        expect(calls[1][0].url).toBe(`${ES_BASE_URL}/search?page=2&size=9`);
        expect(JSON.parse(calls[1][0].body).filters.terms.catalogNames).toEqual([
          'Public Catalog',
        ]);
      }
    );

    it('does not search without a catalog filter when the selected catalog is unavailable', async () => {
      mockRestAdapterPost.mockResolvedValueOnce(JSON.stringify({ catalogInfo: [] }));

      const result = await ESCustomHooksInstance.getCoursePathWidgetTrainings(
          {
            source: WIDGET_SOURCE.CATALOG_SOURCE,
            sourceDetails: { id: '53227' },
            sort: '-name',
          },
          { page: 0, pageLimit: 9 }
        );
      expect(result).toEqual({ trainings: [], next: '', meta: {} });
      expect(mockRestAdapterPost).toHaveBeenCalledTimes(1);
    });

    it('does not search when catalog name resolution fails', async () => {
      mockGetALMConfig.mockReturnValue({ ...mockConfig, usageType: 'aem-es' });
      ESCustomHooksInstance.setConfigUrls();
      mockRestAdapterPost.mockRejectedValueOnce(new Error('Catalog lookup failed'));

      await expect(
        ESCustomHooksInstance.getCoursePathWidgetTrainings(
          {
            source: WIDGET_SOURCE.CATALOG_SOURCE,
            sourceDetails: { id: '53227' },
            sort: '-name',
          },
          { page: 0, pageLimit: 9 }
        )
      ).rejects.toThrow('Catalog lookup failed');
      expect(mockRestAdapterPost).toHaveBeenCalledTimes(1);
    });

    it('includes the selected skill name in the anonymous search filter', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        {
          source: WIDGET_SOURCE.SKILL_SOURCE,
          sourceDetails: { name: 'Sales' },
          sort: '-name',
        },
        { page: 0, pageLimit: 9 }
      );

      const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
      expect(body.filters.terms.loSkillNames).toEqual(['Sales']);
      expect(body.filters.terms.catalogNames).toBeUndefined();
    });

    it('retains manually selected training precedence over source filters', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        {
          loIds: ['course:1'],
          source: WIDGET_SOURCE.CATALOG_SOURCE,
          sourceDetails: { id: '53227' },
          sort: '-name',
        },
        { page: 0, pageLimit: 9 }
      );

      expect(mockRestAdapterPost).toHaveBeenCalledTimes(1);
      expect(JSON.parse(mockRestAdapterPost.mock.calls[0][0].body).filters.terms).toEqual({
        loId: ['course:1'],
      });
    });

    it('delegates catalog IDs unchanged for logged-in learners', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const filters = {
        source: WIDGET_SOURCE.CATALOG_SOURCE,
        sourceDetails: { id: '53227' },
        sort: '-name',
      };
      const pagination = { page: 0, pageLimit: 9 };

      await ESCustomHooksInstance.getCoursePathWidgetTrainings(filters, pagination);

      expect(mockALM.getCoursePathWidgetTrainings).toHaveBeenCalledWith(filters, pagination);
      expect(mockRestAdapterPost).not.toHaveBeenCalled();
    });

    it('getCoursePathWidgetTrainings_slicedLoIds_doNotApplyASecondPageOffset', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['course:1'] } as any,
        { page: 2, pageLimit: 15 }
      );

      expect(mockRestAdapterPost).toHaveBeenCalledWith(
        expect.objectContaining({ url: `${ES_BASE_URL}/search?page=0&size=15` })
      );
    });

    it('getCoursePathWidgetTrainings_returnsTrainingsNextAndEmptyMeta', async () => {
      const result = await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['course:1'] } as any,
        { page: 0, pageLimit: 10 }
      );

      expect(Array.isArray(result!.trainings)).toBe(true);
      expect(result!.next).toBe('next-cursor');
      expect(result!.meta).toEqual({});
    });

    it('getCoursePathWidgetTrainings_nullEsBaseUrl_refreshesConfigBeforePost', async () => {
      (ESCustomHooksInstance as any).esBaseUrl = null;

      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['course:1'] } as any,
        { page: 0, pageLimit: 10 }
      );

      expect(mockRestAdapterPost).toHaveBeenCalledWith(
        expect.objectContaining({ url: expect.stringContaining(ES_BASE_URL) })
      );
    });

    it('getCoursePathWidgetTrainings_withLoTypes_includesLoTypeInRequestBody', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['course:1'], loTypes: ['course', 'learningPath'] } as any,
        { page: 0, pageLimit: 10 }
      );

      const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
      expect(body.filters.terms.loType).toEqual(['course', 'learningPath']);
    });

    it('getCoursePathWidgetTrainings_withEmptyLoTypes_omitsLoTypeFromRequestBody', async () => {
      await ESCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['course:1'], loTypes: [] } as any,
        { page: 0, pageLimit: 10 }
      );

      const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
      expect(body.filters.terms.loType).toBeUndefined();
    });
  });

  describe('getCategoryWidgetData', () => {
    describe('anonymous public catalog requests', () => {
      beforeEach(() => {
        mockGetALMConfig.mockReturnValue({ ...mockConfig, usageType: 'aem-es' });
        ESCustomHooksInstance.setConfigUrls();
        mockRestAdapterPost.mockResolvedValue(JSON.stringify({ catalogInfo: [] }));
      });

      it('requests all catalogs with normal server pagination and backend visibility filtering', async () => {
        await ESCustomHooksInstance.getCategoryWidgetData(
          { source: WIDGET_SOURCE.CATALOG_SOURCE },
          { page: 2, pageLimit: 10 }
        );
        const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
        expect(body).toEqual({
          lang: mockConfig.locale || 'en-US',
          includeCatalogInfo: true,
          page: 2,
          size: 10,
        });
        expect(body.catalogIds).toBeUndefined();
      });

      it('requests page zero for an already sliced selection', async () => {
        await ESCustomHooksInstance.getCategoryWidgetData(
          { source: WIDGET_SOURCE.CATALOG_SOURCE, sourceIds: ['11', '12'] },
          { page: 1, pageLimit: 10 }
        );
        expect(JSON.parse(mockRestAdapterPost.mock.calls[0][0].body)).toEqual({
          lang: mockConfig.locale || 'en-US',
          includeCatalogInfo: true,
          catalogIds: ['catalog:11', 'catalog:12'],
          page: 0,
          size: 10,
        });
      });

      it('propagates public catalog errors instead of returning empty success', async () => {
        const error = new Error('Public catalog request failed');
        mockRestAdapterPost.mockRejectedValue(error);
        await expect(
          ESCustomHooksInstance.getCategoryWidgetData(
            { source: WIDGET_SOURCE.CATALOG_SOURCE },
            { pageLimit: 10 }
          )
        ).rejects.toBe(error);
      });

      it.each([WIDGET_SOURCE.PRODUCT_SOURCE, WIDGET_SOURCE.ROLE_SOURCE])(
        'requests page zero for sliced %s selections',
        async source => {
          await ESCustomHooksInstance.getCategoryWidgetData(
            { source, sourceIds: ['11'] },
            { page: 1, pageLimit: 10 }
          );
          const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
          expect(body.page).toBe(0);
        }
      );

      it('does not send an ES request for logged-in visitors', async () => {
        mockIsUserLoggedIn.mockReturnValue(true);
        mockALM.getCategoryWidgetData.mockResolvedValue({ categories: [], next: '', meta: {} });
        await ESCustomHooksInstance.getCategoryWidgetData(
          { source: WIDGET_SOURCE.CATALOG_SOURCE },
          { pageLimit: 10 }
        );
        expect(mockRestAdapterPost).not.toHaveBeenCalled();
        expect(mockALM.getCategoryWidgetData).toHaveBeenCalled();
      });
    });

    it('getCategoryWidgetData_loggedIn_delegatesToALM', async () => {
      mockIsUserLoggedIn.mockReturnValue(true);
      const mockResult = { categories: [], next: '', meta: {} };
      mockALM.getCategoryWidgetData.mockResolvedValue(mockResult);
      const filters = { source: WIDGET_SOURCE.CATALOG_SOURCE } as any;
      const pagination = { pageLimit: 10 };

      const result = await ESCustomHooksInstance.getCategoryWidgetData(filters, pagination);

      expect(mockALM.getCategoryWidgetData).toHaveBeenCalledWith(filters, pagination);
      expect(result).toEqual(mockResult);
    });

    it('getCategoryWidgetData_catalogSource_preservesPrefixedIds_usesCatalogInfo', async () => {
      mockRestAdapterPost.mockResolvedValue(
        JSON.stringify({ catalogInfo: [{ id: 'catalog:cat1', name: 'Cat 1' }] })
      );

      const result = await ESCustomHooksInstance.getCategoryWidgetData(
        { source: WIDGET_SOURCE.CATALOG_SOURCE, sourceIds: ['53227', 'catalog:53228'] },
        { pageLimit: 10 }
      );

      const call = mockRestAdapterPost.mock.calls[0][0];
      const body = JSON.parse(call.body);
      expect(body.includeCatalogInfo).toBe(true);
      expect(body.catalogIds).toEqual(['catalog:53227', 'catalog:53228']);
      expect(result!.categories).toEqual([{ id: 'catalog:cat1', name: 'Cat 1' }]);
    });

    it('getCategoryWidgetData_productSource_setsFlagAndPrefixesIds_usesRecommendationProducts', async () => {
      mockRestAdapterPost.mockResolvedValue(
        JSON.stringify({ recommendationProducts: [{ id: 'recommendationProduct:1', name: 'Prod 1' }] })
      );

      const result = await ESCustomHooksInstance.getCategoryWidgetData(
        { source: WIDGET_SOURCE.PRODUCT_SOURCE, sourceIds: ['1'] } as any,
        { pageLimit: 10 }
      );

      const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
      expect(body.includeRecommendationProducts).toBe(true);
      expect(body.productIds).toEqual(['recommendationProduct:1']);
      expect(result!.categories).toEqual([{ id: 'recommendationProduct:1', name: 'Prod 1' }]);
    });

    it('getCategoryWidgetData_roleSource_setsFlagAndPrefixesIds_usesRecommendationRoles', async () => {
      mockRestAdapterPost.mockResolvedValue(
        JSON.stringify({ recommendationRoles: [{ id: 'recommendationRole:1', name: 'Role 1' }] })
      );

      const result = await ESCustomHooksInstance.getCategoryWidgetData(
        { source: WIDGET_SOURCE.ROLE_SOURCE, sourceIds: ['1'] } as any,
        { pageLimit: 10 }
      );

      const body = JSON.parse(mockRestAdapterPost.mock.calls[0][0].body);
      expect(body.includeRecommendationRoles).toBe(true);
      expect(body.roleIds).toEqual(['recommendationRole:1']);
      expect(result!.categories).toEqual([{ id: 'recommendationRole:1', name: 'Role 1' }]);
    });

    it('getCategoryWidgetData_categoriesAtPageLimit_setsNextToHasMore', async () => {
      const items = Array.from({ length: 5 }, (_, i) => ({ id: `cat${i}` }));
      mockRestAdapterPost.mockResolvedValue(JSON.stringify({ catalogInfo: items }));

      const result = await ESCustomHooksInstance.getCategoryWidgetData(
        { source: WIDGET_SOURCE.CATALOG_SOURCE } as any,
        { pageLimit: 5 }
      );

      expect(result!.next).toBe('has_more');
    });

    it('getCategoryWidgetData_onError_propagatesFailure', async () => {
      mockRestAdapterPost.mockRejectedValue(new Error('ES error'));

      await expect(ESCustomHooksInstance.getCategoryWidgetData(
        { source: WIDGET_SOURCE.CATALOG_SOURCE } as any,
        { pageLimit: 10 }
      )).rejects.toThrow('ES error');
    });

    it('getCategoryWidgetData_nullEsBaseUrl_refreshesConfigBeforePost', async () => {
      (ESCustomHooksInstance as any).esBaseUrl = null;
      mockRestAdapterPost.mockResolvedValue(JSON.stringify({ catalogInfo: [] }));

      await ESCustomHooksInstance.getCategoryWidgetData(
        { source: WIDGET_SOURCE.CATALOG_SOURCE } as any,
        { pageLimit: 10 }
      );

      expect(mockRestAdapterPost).toHaveBeenCalledWith(
        expect.objectContaining({ url: expect.stringContaining(ES_BASE_URL) })
      );
    });
  });

  describe('stub cart methods', () => {
    it('addProductToCart_alwaysReturnsErrorTrue', async () => {
      const result = await ESCustomHooksInstance.addProductToCart('sku123');
      expect(result.error).toBe(true);
    });

    it('addProductToCartNative_returnsDefaultCartValues', async () => {
      const result = await ESCustomHooksInstance.addProductToCartNative('course:123');
      expect(result.redirectionUrl).toBe('');
      expect(result.error).toEqual(['']);
    });

    it('buyNowNative_returnsDefaultCartValues', async () => {
      const result = await ESCustomHooksInstance.buyNowNative('course:123');
      expect(result.redirectionUrl).toBe('');
      expect(result.error).toEqual(['']);
    });
  });
});
