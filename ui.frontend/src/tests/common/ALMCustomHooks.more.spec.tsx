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

// Complements ALMCustomHooks.spec.tsx: getFilters, getTrainings family, widget endpoints,
// personalized-path success/delete, external-learning cluster and the swallow/falsy branches.
import ALMCustomHooksInstance from '@common/ALMCustomHooks';
import {
  ALM_LEARNER_ADD_TO_SEARCH,
  COMPLETED_VIA_ALTERNATE,
  ENGLISH_LOCALE,
  FILTER,
  LEVEL,
  PERSONALIZED_PATH_INCLUDE,
  PRODUCT,
  ROLE,
} from '@utils/constants';

const mockGetALMConfig = jest.fn();
const mockGetALMUser = jest.fn();
const mockGetALMAttribute = jest.fn();
const mockSetALMAttribute = jest.fn();
const mockGetALMObject = jest.fn();
const mockGetQueryParamsFromUrl = jest.fn();
const mockSendEvent = jest.fn();
const mockJsonApiParse = jest.fn();
const mockRestAdapterGet = jest.fn();
const mockRestAdapterPost = jest.fn();
const mockRestAdapterDelete = jest.fn();
const mockRestAdapterAjax = jest.fn();
const mockStoreGetState = jest.fn();
const mockFetchRecommendationData = jest.fn();
const mockGetOrUpdateCatalogFilters = jest.fn();
const mockGetParamsForCatalogApi = jest.fn();
const mockGetSnippetTypes = jest.fn();
const mockGetLocalesForSearch = jest.fn();
const mockGetDefaultFiltersState = jest.fn();
const mockGetSearchFilterList = jest.fn();

jest.mock('../../store/APIStore', () => ({
  __esModule: true,
  default: { getState: () => mockStoreGetState() },
}));

jest.mock('@utils/global', () => ({
  ...jest.requireActual('@utils/global'),
  getALMConfig: () => mockGetALMConfig(),
  getALMUser: () => mockGetALMUser(),
  getALMAttribute: (key: string) => mockGetALMAttribute(key),
  setALMAttribute: (key: string, value: unknown) => mockSetALMAttribute(key, value),
  getALMObject: () => mockGetALMObject(),
  getQueryParamsFromUrl: () => mockGetQueryParamsFromUrl(),
  sendEvent: (...args: unknown[]) => mockSendEvent(...args),
}));

jest.mock('@utils/jsonAPIAdapter', () => ({
  JsonApiParse: (response: unknown) => mockJsonApiParse(response),
}));

jest.mock('@utils/restAdapter', () => ({
  RestAdapter: {
    get: (params: unknown) => mockRestAdapterGet(params),
    post: (params: unknown) => mockRestAdapterPost(params),
    delete: (params: unknown) => mockRestAdapterDelete(params),
    ajax: (params: unknown) => mockRestAdapterAjax(params),
  },
}));

jest.mock('@utils/catalog', () => ({
  ...jest.requireActual('@utils/catalog'),
  fetchRecommendationData: (...args: unknown[]) => mockFetchRecommendationData(...args),
  getOrUpdateCatalogFilters: () => mockGetOrUpdateCatalogFilters(),
  getParamsForCatalogApi: (...args: unknown[]) => mockGetParamsForCatalogApi(...args),
  getSnippetTypes: (...args: unknown[]) => mockGetSnippetTypes(...args),
  getLocalesForSearch: (...args: unknown[]) => mockGetLocalesForSearch(...args),
}));

jest.mock('@utils/filters', () => ({
  ...jest.requireActual('@utils/filters'),
  getDefaultFiltersState: (...args: unknown[]) => mockGetDefaultFiltersState(...args),
  getSearchFilterList: (...args: unknown[]) => mockGetSearchFilterList(...args),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
}));

jest.mock('@common/APIService', () => ({
  __esModule: true,
  default: { registerServiceInstance: jest.fn() },
}));

const PRIME = 'https://api.example.com/';
const JSON_API_HEADERS = { 'Content-Type': 'application/vnd.api+json;charset=UTF-8' };
const LO_INCLUDE = 'instances,enrollment.loResourceGrades,skills.skillLevel.skill';
const LO_ENFORCED = 'products,roles,extensionOverrides,effectivenessData';
const SEARCH_INCLUDE =
  'model.instances.loResources.resources,model.instances.badge,model.supplementaryResources,model.enrollment.loResourceGrades,model.skills.skillLevel.skill';

beforeEach(() => {
  mockGetALMConfig.mockReturnValue({ primeApiURL: PRIME });
  mockGetALMUser.mockResolvedValue({
    user: { id: 'user123', account: { id: 'acc123', searchEnrolledChildLo: false } },
  });
  mockGetALMAttribute.mockReturnValue(undefined);
  mockGetALMObject.mockReturnValue({});
  mockGetQueryParamsFromUrl.mockReturnValue({});
  mockStoreGetState.mockReturnValue({ catalog: { selectedCatalogs: [] } });
  mockJsonApiParse.mockImplementation((r: unknown) => (typeof r === 'string' ? JSON.parse(r) : r));
  mockRestAdapterGet.mockResolvedValue('{}');
  mockRestAdapterPost.mockResolvedValue('{}');
  mockRestAdapterDelete.mockResolvedValue('{}');
  mockRestAdapterAjax.mockResolvedValue('{}');
  mockGetParamsForCatalogApi.mockResolvedValue({ reqKey: 1 });
  mockGetSnippetTypes.mockReturnValue('course,badge');
  mockGetLocalesForSearch.mockReturnValue(['en', 'fr']);
  mockGetOrUpdateCatalogFilters.mockResolvedValue([]);
  mockFetchRecommendationData.mockResolvedValue(undefined);
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('ALMCustomHooks (more)', () => {
  describe('getFilters', () => {
    const D = `${PRIME}data`;
    const URLS = {
      skills: `${D}?filter.skillName=true`,
      tags: `${D}?filter.tagName=true&page[limit]=100`,
      cities: `${D}?filter.cityName=true`,
      groups: `${PRIME}users/user123/userGroups?filter.announcedGroupsOnly=true`,
      price: `${PRIME}ecommerce/maxPrice?filter.loTypes=course%2ClearningProgram%2Ccertification`,
      enrolledSkills: `${D}?filter.enrolled.skillName=true`,
      structured: (lang: string) => `${D}/filters?type=structuredLocations&language=${lang}`,
    };
    const ALL_ON = {
      skillName: 'true',
      tagName: 'true',
      catalogs: 'true',
      cities: 'true',
      products: 'true',
      roles: 'true',
      levels: 'true',
      announcedGroups: 'true',
    };
    const ACCOUNT_FULL = {
      id: 'acc123',
      enableECommerce: true,
      prlCriteria: {
        products: { enabled: true, levelsEnabled: false },
        roles: { enabled: true, levelsEnabled: true },
      },
    };
    const MARK = [{ value: 'default', label: 'default', checked: false }];
    const names = (...n: string[]) => JSON.stringify({ data: { names: n } });
    const RESPONSES: Record<string, any> = {
      [URLS.skills]: names('Java', 'Go'),
      [URLS.tags]: names('t1'),
      [URLS.cities]: names('Paris'),
      [URLS.groups]: JSON.stringify({ userGroupList: [{ id: 'g1', name: 'G1' }] }),
      [URLS.price]: JSON.stringify({ a: 10.2, b: 99.1 }),
      [URLS.enrolledSkills]: names('Rust', 'Rust', 'Zig'),
    };
    const REC_RESPONSES: Record<string, string> = {
      [PRODUCT]: names('P1'),
      [ROLE]: names('R1'),
      [LEVEL]: names('L1'),
    };

    let learnerStateList: any[] = [];
    const setup = (
      opts: {
        attrs?: Record<string, string> | null;
        myLearning?: boolean;
        account?: any;
        responses?: Record<string, any>;
        query?: Record<string, string>;
        config?: Record<string, unknown>;
        catalogs?: any[];
      } = {}
    ) => {
      const responses = { ...RESPONSES, ...(opts.responses || {}) };
      mockGetALMConfig.mockReturnValue({ primeApiURL: PRIME, ...(opts.config || {}) });
      mockGetALMAttribute.mockImplementation((key: string) =>
        key === 'catalogAttributes' ? (opts.attrs === null ? undefined : opts.attrs ?? ALL_ON) : undefined
      );
      mockGetQueryParamsFromUrl.mockReturnValue({
        ...(opts.myLearning ? { myLearning: 'true' } : {}),
        ...(opts.query || {}),
      });
      mockGetALMUser.mockResolvedValue({
        user: { id: 'user123', account: opts.account ?? ACCOUNT_FULL },
      });
      mockRestAdapterGet.mockImplementation(({ url }: { url: string }) => {
        const value = responses[url];
        return value instanceof Error ? Promise.reject(value) : Promise.resolve(value);
      });
      mockFetchRecommendationData.mockImplementation((type: string) =>
        Promise.resolve(REC_RESPONSES[type])
      );
      mockGetOrUpdateCatalogFilters.mockResolvedValue(
        opts.catalogs ?? [{ id: 'c1', name: 'Cat1' }]
      );
    };
    const requestedUrls = () => mockRestAdapterGet.mock.calls.map(c => c[0].url);

    beforeEach(() => {
      learnerStateList = [{ value: 'enrolled', label: 'Enrolled', checked: false }];
      mockGetDefaultFiltersState.mockImplementation(() => ({
        loTypes: { list: [], tag: 'lo' },
        learnerState: { list: learnerStateList },
        skillName: { list: [], tag: 'skill' },
        tagName: { list: [] },
        catalogs: { list: [] },
        priceRange: { maxPrice: -1, list: [] },
        cities: { list: [] },
        products: { list: MARK },
        roles: { list: MARK },
        levels: { list: MARK },
        announcedGroups: { list: [] },
      }));
    });

    it('getFilters_allAttributesEnabled_returnsEveryFilterListAndMaxPrice', async () => {
      setup();

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result).toEqual({
        loTypes: { list: [], tag: 'lo' },
        learnerState: {
          list: [
            { value: 'enrolled', label: 'Enrolled', checked: false },
            { value: 'notenrolled', label: 'alm.catalog.filter.notenrolled', checked: false },
          ],
        },
        skillName: {
          list: [
            { value: '', label: 'alm.text.mySkills', checked: false },
            { value: 'Java', label: 'Java', checked: false },
            { value: 'Go', label: 'Go', checked: false },
          ],
          tag: 'skill',
          canSearch: true,
        },
        tagName: { list: [{ value: 't1', label: 't1', checked: false }] },
        catalogs: { list: [{ value: 'c1', label: 'Cat1', checked: false }] },
        priceRange: { maxPrice: 100, list: [] },
        cities: { list: [{ value: 'Paris', label: 'Paris', checked: false }] },
        products: { list: [{ value: 'P1', label: 'P1', checked: false }] },
        roles: { list: [{ value: 'R1', label: 'R1', checked: false }] },
        levels: { list: [{ value: 'L1', label: 'L1', checked: false }] },
        announcedGroups: { list: [{ value: 'g1', label: 'G1', checked: false }] },
      });
    });

    it('getFilters_allAttributesEnabled_requestsExactlyTheExpectedEndpoints', async () => {
      setup();

      await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls().sort()).toEqual(
        [URLS.skills, URLS.tags, URLS.cities, URLS.groups, URLS.price].sort()
      );
      expect(mockFetchRecommendationData.mock.calls).toEqual([
        [PRODUCT, D],
        [ROLE, D],
        [LEVEL, D],
      ]);
      expect(mockGetOrUpdateCatalogFilters).toHaveBeenCalledTimes(1);
    });

    it('getFilters_buildsDefaultStateFromAccount', async () => {
      setup();

      await ALMCustomHooksInstance.getFilters();

      expect(mockGetDefaultFiltersState).toHaveBeenCalledWith(ACCOUNT_FULL);
    });

    it('getFilters_storesSkillAndTagNamesInAlmAttributes', async () => {
      setup();

      await ALMCustomHooksInstance.getFilters();

      expect(mockSetALMAttribute.mock.calls).toEqual([
        [FILTER.SKILL_NAME, ['Java', 'Go']],
        [FILTER.TAG_NAME, ['t1']],
      ]);
    });

    it.each([
      ['skillName', URLS.skills],
      ['tagName', URLS.tags],
      ['cities', URLS.cities],
      ['announcedGroups', URLS.groups],
    ])('getFilters_%sAttributeDisabled_doesNotRequestEndpoint', async (attr, url) => {
      setup({ attrs: { ...ALL_ON, [attr]: 'false' } });

      await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls()).not.toContain(url);
      expect(requestedUrls()).toHaveLength(4);
    });

    it('getFilters_catalogsAttributeDisabled_doesNotFetchCatalogsAndReturnsEmptyList', async () => {
      setup({ attrs: { ...ALL_ON, catalogs: 'false' } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(mockGetOrUpdateCatalogFilters).not.toHaveBeenCalled();
      expect(result.catalogs.list).toEqual([]);
    });

    it('getFilters_productsRolesLevelsAttributesDisabled_skipsRecommendationFetchAndKeepsDefaults', async () => {
      setup({ attrs: { ...ALL_ON, products: 'false', roles: 'false', levels: 'false' } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(mockFetchRecommendationData).not.toHaveBeenCalled();
      expect(result.products.list).toEqual(MARK);
      expect(result.roles.list).toEqual(MARK);
      expect(result.levels.list).toEqual(MARK);
    });

    it('getFilters_prlCriteriaProductsDisabled_doesNotFetchProducts', async () => {
      setup({
        account: {
          ...ACCOUNT_FULL,
          prlCriteria: { ...ACCOUNT_FULL.prlCriteria, products: { enabled: false } },
        },
      });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(mockFetchRecommendationData.mock.calls.map(c => c[0])).toEqual([ROLE, LEVEL]);
      expect(result.products.list).toEqual(MARK);
    });

    it('getFilters_prlCriteriaRolesDisabled_doesNotFetchRoles', async () => {
      setup({
        account: {
          ...ACCOUNT_FULL,
          prlCriteria: { ...ACCOUNT_FULL.prlCriteria, roles: { enabled: false, levelsEnabled: true } },
        },
      });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(mockFetchRecommendationData.mock.calls.map(c => c[0])).toEqual([PRODUCT, LEVEL]);
      expect(result.roles.list).toEqual(MARK);
    });

    it('getFilters_noLevelsEnabledOnRolesOrProducts_doesNotFetchLevels', async () => {
      setup({
        account: {
          ...ACCOUNT_FULL,
          prlCriteria: {
            products: { enabled: true, levelsEnabled: false },
            roles: { enabled: true, levelsEnabled: false },
          },
        },
      });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(mockFetchRecommendationData.mock.calls.map(c => c[0])).toEqual([PRODUCT, ROLE]);
      expect(result.levels.list).toEqual(MARK);
    });

    it('getFilters_onlyProductsLevelsEnabled_fetchesLevels', async () => {
      setup({
        account: {
          ...ACCOUNT_FULL,
          prlCriteria: {
            products: { enabled: true, levelsEnabled: true },
            roles: { enabled: true, levelsEnabled: false },
          },
        },
      });

      await ALMCustomHooksInstance.getFilters();

      expect(mockFetchRecommendationData.mock.calls.map(c => c[0])).toContain(LEVEL);
    });

    it('getFilters_noCatalogAttributesConfigured_requestsOnlyUnconditionalEndpoints', async () => {
      setup({ attrs: null, account: { ...ACCOUNT_FULL, enableECommerce: false } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls()).toEqual([]);
      expect(mockGetOrUpdateCatalogFilters).not.toHaveBeenCalled();
      expect(mockFetchRecommendationData).not.toHaveBeenCalled();
      expect(result.tagName.list).toEqual([]);
    });

    it('getFilters_prlCriteriaMissingProducts_stillFetchesRolesOnly', async () => {
      setup({
        account: { ...ACCOUNT_FULL, prlCriteria: { roles: { enabled: true, levelsEnabled: false } } },
      });

      await ALMCustomHooksInstance.getFilters();

      expect(mockFetchRecommendationData.mock.calls.map(c => c[0])).toEqual([ROLE]);
    });

    it('getFilters_prlCriteriaMissingRoles_stillFetchesProductsOnly', async () => {
      setup({
        account: {
          ...ACCOUNT_FULL,
          prlCriteria: { products: { enabled: true, levelsEnabled: false } },
        },
      });

      await ALMCustomHooksInstance.getFilters();

      expect(mockFetchRecommendationData.mock.calls.map(c => c[0])).toEqual([PRODUCT]);
    });

    it('getFilters_accountWithoutPrlCriteria_doesNotFetchRecommendations', async () => {
      setup({ account: { id: 'acc123', enableECommerce: false } });

      await ALMCustomHooksInstance.getFilters();

      expect(mockFetchRecommendationData).not.toHaveBeenCalled();
    });

    it('getFilters_ecommerceDisabled_skipsPriceEndpointAndMaxPriceIsZero', async () => {
      setup({ account: { ...ACCOUNT_FULL, enableECommerce: false } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls()).not.toContain(URLS.price);
      expect(result.priceRange).toEqual({ maxPrice: 0, list: [] });
    });

    it('getFilters_commerceUsageType_requestsPriceEvenWithoutEcommerceFlag', async () => {
      setup({
        account: { ...ACCOUNT_FULL, enableECommerce: false },
        config: { usageType: 'aem-commerce' },
      });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls()).toContain(URLS.price);
      expect(result.priceRange.maxPrice).toBe(100);
    });

    it('getFilters_priceEndpointReturnsNothing_maxPriceStaysZero', async () => {
      setup({ responses: { [URLS.price]: undefined } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.priceRange.maxPrice).toBe(0);
    });

    it('getFilters_maxPrice_isCeilingOfLargestValue', async () => {
      setup({ responses: { [URLS.price]: JSON.stringify({ a: 5, b: 42.01, c: 7 }) } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.priceRange.maxPrice).toBe(43);
    });

    it('getFilters_myLearning_usesEnrolledSkillsDedupedAndNoMySkillsEntry', async () => {
      setup({ myLearning: true });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls()).toContain(URLS.enrolledSkills);
      expect(requestedUrls()).not.toContain(URLS.skills);
      expect(result.skillName).toEqual({
        list: [
          { value: 'Rust', label: 'Rust', checked: false },
          { value: 'Zig', label: 'Zig', checked: false },
        ],
        tag: 'skill',
        canSearch: false,
      });
    });

    it('getFilters_notMyLearning_doesNotRequestEnrolledSkills', async () => {
      setup();

      await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls()).not.toContain(URLS.enrolledSkills);
    });

    it('getFilters_myLearningWithSkillAttributeDisabled_doesNotRequestEnrolledSkills', async () => {
      setup({ myLearning: true, attrs: { ...ALL_ON, skillName: 'false' } });

      await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls()).not.toContain(URLS.enrolledSkills);
    });

    it('getFilters_myLearning_removesNotEnrolledAndCompletedViaAlternateFromLearnerState', async () => {
      learnerStateList = [
        { value: 'enrolled', label: 'Enrolled', checked: false },
        { value: 'notenrolled', label: 'Not enrolled', checked: false },
        { value: COMPLETED_VIA_ALTERNATE, label: 'Alt', checked: false },
        { value: 'completed', label: 'Completed', checked: false },
      ];
      setup({ myLearning: true });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.learnerState.list).toEqual([
        { value: 'enrolled', label: 'Enrolled', checked: false },
        { value: 'completed', label: 'Completed', checked: false },
      ]);
    });

    it('getFilters_notMyLearning_keepsExistingLearnerStatesWithoutDuplicatingNotEnrolled', async () => {
      learnerStateList = [
        { value: 'enrolled', label: 'Enrolled', checked: false },
        { value: 'notenrolled', label: 'Not enrolled', checked: true },
      ];
      setup();

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.learnerState.list).toEqual([
        { value: 'enrolled', label: 'Enrolled', checked: false },
        { value: 'notenrolled', label: 'Not enrolled', checked: true },
      ]);
    });

    it('getFilters_alternateCompletionEnabled_appendsCompletedViaAlternateBeforeNotEnrolled', async () => {
      setup({ account: { ...ACCOUNT_FULL, alternateCompletionEnabled: true } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.learnerState.list).toEqual([
        { value: 'enrolled', label: 'Enrolled', checked: false },
        {
          value: COMPLETED_VIA_ALTERNATE,
          label: 'alm.catalog.filter.completedViaAlternate',
          checked: false,
        },
        { value: 'notenrolled', label: 'alm.catalog.filter.notenrolled', checked: false },
      ]);
    });

    it('getFilters_alternateCompletionEnabledAndAlreadyListed_doesNotDuplicate', async () => {
      learnerStateList = [{ value: COMPLETED_VIA_ALTERNATE, label: 'Alt', checked: true }];
      setup({ account: { ...ACCOUNT_FULL, alternateCompletionEnabled: true } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.learnerState.list).toEqual([
        { value: COMPLETED_VIA_ALTERNATE, label: 'Alt', checked: true },
        { value: 'notenrolled', label: 'alm.catalog.filter.notenrolled', checked: false },
      ]);
    });

    it('getFilters_alternateCompletionDisabled_doesNotAppendCompletedViaAlternate', async () => {
      setup({ account: { ...ACCOUNT_FULL, alternateCompletionEnabled: false } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.learnerState.list.map((i: any) => i.value)).toEqual([
        'enrolled',
        'notenrolled',
      ]);
    });

    it('getFilters_structuredLocationEnabled_usesStructuredEndpointInsteadOfCities', async () => {
      setup({
        account: { ...ACCOUNT_FULL, structuredLocationEnabled: true },
        config: { locale: 'pt BR' },
        responses: {
          [URLS.structured('pt%20BR')]: JSON.stringify({
            data: { attributes: { filters: [{ id: 'locationId', value: [{ id: 'LOC1' }] }] } },
          }),
        },
      });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls()).toContain(URLS.structured('pt%20BR'));
      expect(requestedUrls()).not.toContain(URLS.cities);
      expect(result.cities.list).toHaveLength(1);
      expect(result.cities.list[0].value).toBe('LOC1');
    });

    it('getFilters_structuredLocationEnabledWithoutLocale_fallsBackToEnglishLocale', async () => {
      setup({ account: { ...ACCOUNT_FULL, structuredLocationEnabled: true } });

      await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls()).toContain(URLS.structured(ENGLISH_LOCALE));
    });

    it('getFilters_structuredLocationEnabledButCitiesAttributeOff_doesNotRequestStructured', async () => {
      setup({
        account: { ...ACCOUNT_FULL, structuredLocationEnabled: true },
        attrs: { ...ALL_ON, cities: 'false' },
      });

      await ALMCustomHooksInstance.getFilters();

      expect(requestedUrls()).not.toContain(URLS.structured(ENGLISH_LOCALE));
    });

    it('getFilters_structuredLocationEnabledWithNoUsableRow_fallsBackToCityNames', async () => {
      setup({
        account: { ...ACCOUNT_FULL, structuredLocationEnabled: true },
        responses: { [URLS.structured(ENGLISH_LOCALE)]: JSON.stringify({ data: {} }) },
      });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.cities.list).toEqual([]);
    });

    it('getFilters_urlSelections_markMatchingOptionsChecked', async () => {
      setup({ query: { roles: 'R1', tagName: 't1', announcedGroups: 'g1' } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.roles.list).toEqual([{ value: 'R1', label: 'R1', checked: true }]);
      expect(result.tagName.list).toEqual([{ value: 't1', label: 't1', checked: true }]);
      expect(result.announcedGroups.list).toEqual([{ value: 'g1', label: 'G1', checked: true }]);
      expect(result.levels.list).toEqual([{ value: 'L1', label: 'L1', checked: false }]);
      expect(result.products.list).toEqual([{ value: 'P1', label: 'P1', checked: false }]);
      expect(result.catalogs.list).toEqual([{ value: 'c1', label: 'Cat1', checked: false }]);
    });

    it('getFilters_urlSelections_markSkillsLevelsProductsCitiesAndCatalogs', async () => {
      setup({
        query: {
          skillName: 'Go',
          levels: 'L1',
          products: 'P1',
          cities: 'Paris',
          catalogs: 'c1',
        },
      });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.skillName.list.map((i: any) => i.checked)).toEqual([false, false, true]);
      expect(result.levels.list[0].checked).toBe(true);
      expect(result.products.list[0].checked).toBe(true);
      expect(result.cities.list[0].checked).toBe(true);
      expect(result.catalogs.list[0].checked).toBe(true);
      expect(result.roles.list[0].checked).toBe(false);
      expect(result.tagName.list[0].checked).toBe(false);
    });

    it('getFilters_oneEndpointRejects_otherFiltersStillReturned', async () => {
      setup({ responses: { [URLS.skills]: new Error('boom') } });

      const result = await ALMCustomHooksInstance.getFilters();

      expect(result.skillName.list).toEqual([{ value: '', label: 'alm.text.mySkills', checked: false }]);
      expect(result.tagName.list).toEqual([{ value: 't1', label: 't1', checked: false }]);
      expect(mockSetALMAttribute).toHaveBeenCalledWith(FILTER.SKILL_NAME, null);
    });
  });

  describe('getTrainings', () => {
    const filterState = { id: 'filterState' } as any;
    const listResponse = (list: unknown[]) => ({
      learningObjectList: list,
      links: { next: 'https://next' },
      meta: { count: 3 },
    });

    beforeEach(() => {
      mockGetALMUser.mockResolvedValue({
        user: { id: 'u1', account: { id: 'a1', searchEnrolledChildLo: true } },
      });
      mockGetALMAttribute.mockImplementation((key: string) =>
        key === 'catalogAttributes' ? { showSearch: 'true' } : undefined
      );
    });

    it('getTrainings_noSearchText_postsToLearningObjectsQueryAndReturnsParsedList', async () => {
      mockRestAdapterPost.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue(listResponse([{ id: 'course:1' }]));

      const result = await ALMCustomHooksInstance.getTrainings(filterState, '-date', '', true);

      expect(mockGetParamsForCatalogApi).toHaveBeenCalledWith(
        filterState,
        { id: 'u1', account: { id: 'a1', searchEnrolledChildLo: true } },
        '-date'
      );
      expect(mockRestAdapterPost).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterPost).toHaveBeenCalledWith({
        url: `${PRIME}learningObjects/query`,
        params: {
          'page[limit]': 9,
          sort: '-date',
          'enforcedFields[learningObject]': LO_ENFORCED,
          include: LO_INCLUDE,
        },
        body: JSON.stringify({ reqKey: 1 }),
        method: 'POST',
        headers: JSON_API_HEADERS,
        cancelToken: 'GET_TRAININGS',
      });
      expect(mockJsonApiParse).toHaveBeenCalledWith('RAW');
      expect(result).toEqual({
        trainings: [{ id: 'course:1' }],
        next: 'https://next',
        meta: { count: 3 },
      });
      expect(mockSendEvent).not.toHaveBeenCalled();
    });

    it('getTrainings_emptyResponse_defaultsToEmptyTrainingsAndNext', async () => {
      mockJsonApiParse.mockReturnValue({});

      const result = await ALMCustomHooksInstance.getTrainings(filterState, '-date', '', true);

      expect(result).toEqual({ trainings: [], next: '', meta: undefined });
    });

    it('getTrainings_noUser_usesEmptyUserForCatalogParams', async () => {
      mockGetALMUser.mockResolvedValue(undefined);
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getTrainings(filterState, '-date', '', true);

      expect(mockGetParamsForCatalogApi).toHaveBeenCalledWith(filterState, {}, '-date');
    });

    it('getTrainings_searchText_postsToSearchQueryWithSearchBody', async () => {
      mockRestAdapterPost.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue({ ...listResponse([{ id: 'course:1' }]), meta: { count: 3 } });
      const catalogState = { selectedCatalogs: ['x'] };
      mockStoreGetState.mockReturnValue({ catalog: catalogState });

      const result = await ALMCustomHooksInstance.getTrainings(filterState, 'name', 'python', false);

      expect(mockGetSnippetTypes).toHaveBeenCalledWith(catalogState, { id: 'a1', searchEnrolledChildLo: true });
      expect(mockGetLocalesForSearch).toHaveBeenCalledWith({
        id: 'u1',
        account: { id: 'a1', searchEnrolledChildLo: true },
      });
      expect(mockJsonApiParse).toHaveBeenCalledWith('RAW');
      expect(mockRestAdapterPost).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterPost).toHaveBeenCalledWith({
        url: `${PRIME}search/query`,
        params: {
          'page[limit]': 9,
          sort: 'name',
          'enforcedFields[learningObject]': LO_ENFORCED,
          include: SEARCH_INCLUDE,
        },
        body: JSON.stringify({
          reqKey: 1,
          language: ['en', 'fr'],
          matchType: 'phrase_and_match',
          'filter.snippetTypes': ['course', 'badge'],
          query: 'python',
          stemmed: true,
          mode: 'advanceSearch',
          autoCorrectMode: false,
          'filter.ignoreHigherOrderLOEnrollment': true,
        }),
        cancelToken: 'GET_TRAININGS',
        method: 'POST',
        headers: JSON_API_HEADERS,
      });
      expect(result).toEqual({
        trainings: [{ id: 'course:1' }],
        next: 'https://next',
        meta: { formalCount: 0, informalCount: 0, count: 3 },
      });
    });

    it('getTrainings_searchText_metaDefaultsFormalAndInformalCountToZeroAndKeepsParsedMeta', async () => {
      mockJsonApiParse.mockReturnValue({ learningObjectList: [], meta: { formalCount: 7, other: 1 } });

      const result = await ALMCustomHooksInstance.getTrainings(filterState, 'name', 'python', true);

      expect(result.meta).toEqual({ formalCount: 7, informalCount: 0, other: 1 });
    });

    it('getTrainings_searchText_undefinedAutoCorrectModeDefaultsToTrue', async () => {
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getTrainings(
        filterState,
        'name',
        'python',
        undefined as unknown as boolean
      );

      expect(JSON.parse(mockRestAdapterPost.mock.calls[0][0].body).autoCorrectMode).toBe(true);
    });

    it('getTrainings_searchText_userMissingSearchEnrolledChildLo_sendsFalse', async () => {
      mockGetALMUser.mockResolvedValue({ user: { id: 'u1', account: { id: 'a1' } } });
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getTrainings(filterState, 'name', 'python', true);

      expect(
        JSON.parse(mockRestAdapterPost.mock.calls[0][0].body)['filter.ignoreHigherOrderLOEnrollment']
      ).toBe(false);
    });

    it('getTrainings_searchText_snippetTypesFromUrlTakePrecedence', async () => {
      mockGetQueryParamsFromUrl.mockReturnValue({ 'filter.snippetTypes': 'jobAid,certification' });
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getTrainings(filterState, 'name', 'python', true);

      expect(JSON.parse(mockRestAdapterPost.mock.calls[0][0].body)['filter.snippetTypes']).toEqual([
        'jobAid',
        'certification',
      ]);
    });

    it('getTrainings_searchTextButShowSearchNotTrue_usesNonSearchEndpoint', async () => {
      mockGetALMAttribute.mockImplementation((key: string) =>
        key === 'catalogAttributes' ? { showSearch: 'false' } : undefined
      );
      mockJsonApiParse.mockReturnValue(listResponse([{ id: 'course:1' }]));

      await ALMCustomHooksInstance.getTrainings(filterState, 'name', 'python', true);

      expect(mockRestAdapterPost.mock.calls[0][0].url).toBe(`${PRIME}learningObjects/query`);
      expect(JSON.parse(mockRestAdapterPost.mock.calls[0][0].body)).toEqual({ reqKey: 1 });
    });

    it('getTrainings_searchTextButNoCatalogAttributes_usesNonSearchEndpoint', async () => {
      mockGetALMAttribute.mockReturnValue(undefined);
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getTrainings(filterState, 'name', 'python', true);

      expect(mockRestAdapterPost.mock.calls[0][0].url).toBe(`${PRIME}learningObjects/query`);
    });

    it('getTrainings_searchTextWithResults_sendsAddToSearchEvent', async () => {
      mockJsonApiParse.mockReturnValue(listResponse([{ id: 'course:1' }]));

      await ALMCustomHooksInstance.getTrainings(filterState, 'name', 'python', true);

      expect(mockSendEvent).toHaveBeenCalledTimes(1);
      expect(mockSendEvent).toHaveBeenCalledWith(ALM_LEARNER_ADD_TO_SEARCH, 'python');
    });

    it('getTrainings_searchTextWithoutResults_doesNotSendEvent', async () => {
      mockJsonApiParse.mockReturnValue(listResponse([]));

      await ALMCustomHooksInstance.getTrainings(filterState, 'name', 'python', true);

      expect(mockSendEvent).not.toHaveBeenCalled();
    });

    it('getTrainings_searchTextWithoutLearningObjectList_doesNotSendEvent', async () => {
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getTrainings(filterState, 'name', 'python', true);

      expect(mockSendEvent).not.toHaveBeenCalled();
    });
  });

  describe('getTrainingsForAuthor', () => {
    it('getTrainingsForAuthor_withUrl_postsAuthorFilterToThatUrl', async () => {
      mockRestAdapterPost.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue({
        learningObjectList: [{ id: 'course:9' }],
        links: { next: 'nxt' },
        meta: { m: 1 },
      });

      const result = await ALMCustomHooksInstance.getTrainingsForAuthor(
        '42',
        'user',
        '-date',
        'https://page2'
      );

      expect(mockRestAdapterPost).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterPost).toHaveBeenCalledWith({
        url: 'https://page2',
        method: 'POST',
        body: JSON.stringify({
          'filter.authors': [{ authorId: 42, authorType: 'user' }],
          'filter.loTypes': ['course', 'learningProgram', 'certification'],
        }),
        headers: { 'Content-Type': 'application/vnd.api+json;charset=UTF-8' },
      });
      expect(result).toEqual({ trainings: [{ id: 'course:9' }], next: 'nxt', meta: { m: 1 } });
    });

    it('getTrainingsForAuthor_withoutUrl_postsToLearningObjectsQueryWithParams', async () => {
      mockJsonApiParse.mockReturnValue({});

      const result = await ALMCustomHooksInstance.getTrainingsForAuthor('42', 'user', '-date');

      expect(mockRestAdapterPost).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterPost).toHaveBeenCalledWith({
        url: `${PRIME}learningObjects/query`,
        params: { 'page[limit]': 9, sort: '-date', include: LO_INCLUDE },
        body: JSON.stringify({
          'filter.authors': [{ authorId: 42, authorType: 'user' }],
          'filter.loTypes': ['course', 'learningProgram', 'certification'],
        }),
        method: 'POST',
        headers: JSON_API_HEADERS,
        cancelToken: 'GET_TRAININGS',
      });
      expect(result).toEqual({ trainings: [], next: '', meta: undefined });
    });
  });

  describe('loadMoreTrainings', () => {
    const filterState = { id: 'fs' } as any;

    it('loadMoreTrainings_noSearchText_postsCatalogBodyToUrlAndReturnsParsedLists', async () => {
      mockRestAdapterPost.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue({
        learningObjectList: [{ id: 'course:2' }],
        links: { next: 'n2' },
      });

      const result = await ALMCustomHooksInstance.loadMoreTrainings(
        filterState,
        '-date',
        '',
        'https://more',
        true
      );

      expect(mockGetParamsForCatalogApi).toHaveBeenCalledWith(filterState, {
        id: 'user123',
        account: { id: 'acc123', searchEnrolledChildLo: false },
      }, '-date');
      expect(mockRestAdapterPost).toHaveBeenCalledWith({
        url: 'https://more',
        cancelToken: 'GET_TRAININGS',
        method: 'POST',
        body: JSON.stringify({ reqKey: 1 }),
        headers: JSON_API_HEADERS,
      });
      expect(mockJsonApiParse).toHaveBeenCalledWith('RAW');
      expect(result).toEqual({ learningObjectList: [{ id: 'course:2' }], links: { next: 'n2' } });
    });

    it('loadMoreTrainings_emptyResponse_defaultsToEmptyListAndNext', async () => {
      mockJsonApiParse.mockReturnValue({});

      const result = await ALMCustomHooksInstance.loadMoreTrainings(filterState, 's', '', 'u', true);

      expect(result).toEqual({ learningObjectList: [], links: { next: '' } });
    });

    it('loadMoreTrainings_noUser_usesEmptyUser', async () => {
      mockGetALMUser.mockResolvedValue(undefined);
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.loadMoreTrainings(filterState, 's', '', 'u', true);

      expect(mockGetParamsForCatalogApi).toHaveBeenCalledWith(filterState, {}, 's');
    });

    it('loadMoreTrainings_searchText_addsSearchFieldsToBody', async () => {
      mockJsonApiParse.mockReturnValue({});
      const catalogState = { selectedCatalogs: ['k'] };
      mockStoreGetState.mockReturnValue({ catalog: catalogState });

      await ALMCustomHooksInstance.loadMoreTrainings(filterState, 's', 'java', 'u', false);

      expect(mockGetSnippetTypes).toHaveBeenCalledWith(catalogState, {
        id: 'acc123',
        searchEnrolledChildLo: false,
      });
      expect(mockRestAdapterPost).toHaveBeenCalledWith({
        url: 'u',
        cancelToken: 'GET_TRAININGS',
        method: 'POST',
        body: JSON.stringify({
          reqKey: 1,
          language: ['en', 'fr'],
          matchType: 'phrase_and_match',
          'filter.snippetTypes': ['course', 'badge'],
          query: 'java',
          stemmed: true,
          autoCorrectMode: false,
          mode: 'advanceSearch',
        }),
        headers: JSON_API_HEADERS,
      });
    });

    it('loadMoreTrainings_searchText_undefinedAutoCorrectModeDefaultsToTrue', async () => {
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.loadMoreTrainings(
        filterState,
        's',
        'java',
        'u',
        undefined as unknown as boolean
      );

      expect(JSON.parse(mockRestAdapterPost.mock.calls[0][0].body).autoCorrectMode).toBe(true);
    });

    it('loadMoreTrainings_searchText_snippetTypesFromUrlTakePrecedence', async () => {
      mockGetQueryParamsFromUrl.mockReturnValue({ 'filter.snippetTypes': 'jobAid' });
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.loadMoreTrainings(filterState, 's', 'java', 'u', true);

      expect(JSON.parse(mockRestAdapterPost.mock.calls[0][0].body)['filter.snippetTypes']).toEqual([
        'jobAid',
      ]);
    });

    it('loadMoreTrainings_noSearchText_doesNotTouchSearchFields', async () => {
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.loadMoreTrainings(filterState, 's', '', 'u', true);

      expect(mockGetLocalesForSearch).not.toHaveBeenCalled();
      expect(mockGetSnippetTypes).not.toHaveBeenCalled();
    });
  });

  describe('getCoursePathWidgetTrainings (remaining filters)', () => {
    const pagination = { cursor: null, offset: null, pageLimit: 10 } as any;
    const postedCall = () => mockRestAdapterPost.mock.calls[0][0];
    const postedBody = () => JSON.parse(postedCall().body);

    it('getCoursePathWidgetTrainings_allOptionalFilters_buildBodyAndParamsExactly', async () => {
      mockRestAdapterPost.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue({
        learningObjectList: [{ id: 'course:5' }],
        links: { next: 'nx' },
        meta: { z: 1 },
      });

      const result = await ALMCustomHooksInstance.getCoursePathWidgetTrainings(
        {
          loIds: [],
          source: 'SKILLS',
          sourceDetails: 'Go',
          learnerState: ['enrolled'],
          bookmarks: true,
          sort: '-date',
          tagName: ['t'],
          subLOsLang: 'fr',
          externalCertifications: true,
          enrollmentType: 'self',
          excludeIgnoredRecommendations: true,
          enforcedFieldsLO: 'name',
          loTypes: ['course'],
          include: 'instances',
          recommendationConfig: { products: ['p'], roles: ['r'], skills: ['s'] },
        } as any,
        { cursor: 'cur', offset: 5, pageLimit: 7 } as any
      );

      expect(mockRestAdapterPost).toHaveBeenCalledTimes(1);
      expect(postedCall()).toEqual({
        url: `${PRIME}learningObjects/query`,
        params: {
          'enforcedFields[learningObject]': 'name',
          include: 'instances',
          sort: '-date',
          'page[limit]': 7,
          'page[cursor]': 'cur',
        },
        body: expect.any(String),
        method: 'POST',
        headers: JSON_API_HEADERS,
      });
      expect(postedBody()).toEqual({
        'filter.skillName': ['s'],
        'filter.loTypes': ['course'],
        'filter.ignoreEnhancedLP': false,
        'filter.learnerState': ['enrolled'],
        'filter.tagName': ['t'],
        'filter.bookmarks': true,
        'filter.lang.subLOs': 'fr',
        'filter.externalCertifications': true,
        'filter.enrollmentType': 'self',
        'filter.excludeIgnoredRecommendations': true,
        'filter.recommendationProducts': ['p'],
        'filter.recommendationRoles': ['r'],
      });
      expect(result).toEqual({ trainings: [{ id: 'course:5' }], next: 'nx', meta: { z: 1 } });
    });

    it('getCoursePathWidgetTrainings_falsyButDefinedFilters_areStillSent', async () => {
      await ALMCustomHooksInstance.getCoursePathWidgetTrainings(
        {
          loIds: ['a'],
          subLOsLang: '',
          externalCertifications: false,
          enrollmentType: '',
          excludeIgnoredRecommendations: false,
          sort: '-date',
        } as any,
        pagination
      );

      expect(postedBody()).toEqual({
        ids: ['a'],
        'filter.loTypes': ['course', 'learningProgram', 'certification', 'jobAid'],
        'filter.ignoreEnhancedLP': false,
        'filter.lang.subLOs': '',
        'filter.externalCertifications': false,
        'filter.enrollmentType': '',
        'filter.excludeIgnoredRecommendations': false,
      });
    });

    it('getCoursePathWidgetTrainings_emptyLearnerState_omitsFilter', async () => {
      await ALMCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['a'], learnerState: [], sort: '-date' } as any,
        pagination
      );

      expect(postedBody()['filter.learnerState']).toBeUndefined();
    });

    it('getCoursePathWidgetTrainings_offsetOnly_sendsPageOffset', async () => {
      await ALMCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['a'], sort: '-date' } as any,
        { cursor: null, offset: 20, pageLimit: 10 } as any
      );

      expect(postedCall().params).toEqual({
        'enforcedFields[learningObject]': LO_ENFORCED,
        include: LO_INCLUDE,
        sort: '-date',
        'page[limit]': 10,
        'page[offset]': 20,
      });
    });

    it('getCoursePathWidgetTrainings_cursorAndOffset_cursorWins', async () => {
      await ALMCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['a'], sort: '-date' } as any,
        { cursor: 'c', offset: 20, pageLimit: 10 } as any
      );

      expect(postedCall().params['page[cursor]']).toBe('c');
      expect(postedCall().params['page[offset]']).toBeUndefined();
    });

    it('getCoursePathWidgetTrainings_noPagination_omitsCursorAndOffset', async () => {
      await ALMCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['a'], sort: '-date' } as any,
        pagination
      );

      expect(Object.keys(postedCall().params).sort()).toEqual(
        ['enforcedFields[learningObject]', 'include', 'page[limit]', 'sort'].sort()
      );
    });

    it('getCoursePathWidgetTrainings_unrecognizedSource_addsNoSourceFilter', async () => {
      await ALMCustomHooksInstance.getCoursePathWidgetTrainings(
        { source: 'OTHER', sourceDetails: 'x', sort: '-date' } as any,
        pagination
      );

      expect(postedBody()).toEqual({
        'filter.loTypes': ['course', 'learningProgram', 'certification', 'jobAid'],
        'filter.ignoreEnhancedLP': false,
      });
    });

    it('getCoursePathWidgetTrainings_noMatchingResponse_returnsEmptyTrainings', async () => {
      mockJsonApiParse.mockReturnValue({});

      const result = await ALMCustomHooksInstance.getCoursePathWidgetTrainings(
        { loIds: ['a'], sort: '-date' } as any,
        pagination
      );

      expect(result).toEqual({ trainings: [], next: '', meta: undefined });
    });
  });

  describe('getCoursePathWidgetRecommendations', () => {
    it('getCoursePathWidgetRecommendations_allParams_buildsExactRequest', async () => {
      mockRestAdapterGet.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue({
        recommendationList: [{ id: 'r1' }],
        links: { next: 'nx' },
        meta: { k: 1 },
      });

      const result = await ALMCustomHooksInstance.getCoursePathWidgetRecommendations(
        { sort: '-score', recommendationType: 'skill_interest', strip: 3 } as any,
        { cursor: 'cur', offset: 4, pageLimit: 6 } as any
      );

      expect(mockRestAdapterGet).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterGet).toHaveBeenCalledWith({
        url: `${PRIME}recommendations`,
        params: {
          'filter.loTypes': ['course', 'learningProgram', 'certification', 'jobAid'],
          'filter.ignoreEnhancedLP': false,
          'filter.recType': 'skill_interest',
          strip: 3,
          'enforcedFields[learningObject]': LO_ENFORCED,
          include:
            'learningObject.instances.loResources.resources,learningObject.skills.skillLevel.skill',
          sort: '-score',
          'page[limit]': 6,
          'page[cursor]': 'cur',
        },
        headers: JSON_API_HEADERS,
      });
      expect(mockJsonApiParse).toHaveBeenCalledWith('RAW');
      expect(result).toEqual({ trainings: [{ id: 'r1' }], next: 'nx', meta: { k: 1 } });
    });

    it('getCoursePathWidgetRecommendations_noStripNoSortOffsetOnly_omitsThoseParams', async () => {
      mockJsonApiParse.mockReturnValue({});

      const result = await ALMCustomHooksInstance.getCoursePathWidgetRecommendations(
        { recommendationType: 'x' } as any,
        { cursor: null, offset: 8, pageLimit: 6 } as any
      );

      expect(mockRestAdapterGet.mock.calls[0][0].params).toEqual({
        'filter.loTypes': ['course', 'learningProgram', 'certification', 'jobAid'],
        'filter.ignoreEnhancedLP': false,
        'filter.recType': 'x',
        'enforcedFields[learningObject]': LO_ENFORCED,
        include:
          'learningObject.instances.loResources.resources,learningObject.skills.skillLevel.skill',
        'page[limit]': 6,
        'page[offset]': 8,
      });
      expect(result).toEqual({ trainings: [], next: '', meta: undefined });
      expect(Object.keys(mockRestAdapterGet.mock.calls[0][0].params)).not.toContain('sort');
      expect(Object.keys(mockRestAdapterGet.mock.calls[0][0].params)).not.toContain('strip');
    });

    it('getCoursePathWidgetRecommendations_noCursorOrOffset_omitsBoth', async () => {
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getCoursePathWidgetRecommendations(
        { recommendationType: 'x' } as any,
        { cursor: null, offset: null, pageLimit: 6 } as any
      );

      const params = mockRestAdapterGet.mock.calls[0][0].params;
      expect(params['page[cursor]']).toBeUndefined();
      expect(params['page[offset]']).toBeUndefined();
    });
  });

  describe('getCategoryWidgetData', () => {
    const noPaging = { cursor: null, offset: null, pageLimit: 12 } as any;
    const getCall = () => mockRestAdapterGet.mock.calls[0][0];

    it.each([
      ['CATALOGS', '/catalogs', { sort: '-dateCreated' }],
      ['PRODUCTS', '/recommendationProducts', { 'filter.showAllRecommendationCriteria': false }],
      ['ROLES', '/recommendationRoles', { 'filter.showAllRecommendationCriteria': false }],
      ['SKILLS', '/recommendations', {}],
    ])('getCategoryWidgetData_%sSource_usesEndpointAndSourceParams', async (source, endpoint, extra) => {
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getCategoryWidgetData({ source } as any, noPaging);

      expect(mockRestAdapterGet).toHaveBeenCalledWith({
        url: `${PRIME}${endpoint}`,
        params: { ...extra, 'page[limit]': 12 },
      });
    });

    it('getCategoryWidgetData_cursorAndOffset_cursorWins', async () => {
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getCategoryWidgetData(
        { source: 'CATALOGS' } as any,
        { cursor: 'c', offset: 3, pageLimit: 12 } as any
      );

      expect(getCall().params).toEqual({ sort: '-dateCreated', 'page[limit]': 12, 'page[cursor]': 'c' });
    });

    it('getCategoryWidgetData_offsetOnly_sendsPageOffset', async () => {
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getCategoryWidgetData(
        { source: 'CATALOGS' } as any,
        { cursor: null, offset: 3, pageLimit: 12 } as any
      );

      expect(getCall().params).toEqual({ sort: '-dateCreated', 'page[limit]': 12, 'page[offset]': 3 });
    });

    it.each([
      ['PRODUCTS', ['recommendationProduct:1', 'recommendationProduct:2']],
      ['ROLES', ['recommendationRole:1', 'recommendationRole:2']],
      ['CATALOGS', ['1', '2']],
    ])('getCategoryWidgetData_%sSourceIds_prefixIdsAndSortByRequestedOrder', async (source, ids) => {
      const [first, second] = ids;
      const listKey = {
        PRODUCTS: 'recommendationProductList',
        ROLES: 'recommendationRoleList',
        CATALOGS: 'catalogList',
      }[source as 'PRODUCTS' | 'ROLES' | 'CATALOGS'];
      mockJsonApiParse.mockReturnValue({
        [listKey]: [{ id: second }, { id: 'unrequested' }, { id: first }],
        links: { next: 'nx' },
        meta: { m: 1 },
      });

      const result = await ALMCustomHooksInstance.getCategoryWidgetData(
        { source, sourceIds: ['1', '2'] } as any,
        noPaging
      );

      expect(getCall().params.ids).toBe(`${first},${second}`);
      expect(result).toEqual({
        categories: [{ id: first }, { id: second }],
        next: 'nx',
        meta: { m: 1 },
      });
    });

    it('getCategoryWidgetData_otherSourceWithSourceIds_keepsIdsUnprefixed', async () => {
      mockJsonApiParse.mockReturnValue({ recommendationList: [{ id: 'b' }, { id: 'a' }] });

      const result = await ALMCustomHooksInstance.getCategoryWidgetData(
        { source: 'SKILLS', sourceIds: ['a', 'b'] } as any,
        noPaging
      );

      expect(getCall().params.ids).toBe('a,b');
      expect(result.categories).toEqual([{ id: 'a' }, { id: 'b' }]);
    });

    it('getCategoryWidgetData_sourceIdsWithNoMatches_returnsEmptyCategories', async () => {
      mockJsonApiParse.mockReturnValue({ catalogList: [{ id: 'zzz' }] });

      const result = await ALMCustomHooksInstance.getCategoryWidgetData(
        { source: 'CATALOGS', sourceIds: ['1'] } as any,
        noPaging
      );

      expect(result.categories).toStrictEqual([]);
    });

    it('getCategoryWidgetData_emptySourceIds_sendsNoIdsAndKeepsResponseOrder', async () => {
      mockJsonApiParse.mockReturnValue({ catalogList: [{ id: 'b' }, { id: 'a' }] });

      const result = await ALMCustomHooksInstance.getCategoryWidgetData(
        { source: 'CATALOGS', sourceIds: [] } as any,
        noPaging
      );

      expect(getCall().params.ids).toBeUndefined();
      expect(result.categories).toEqual([{ id: 'b' }, { id: 'a' }]);
    });

    it.each([
      ['recommendationList', 'recommendationRoleList'],
      ['recommendationRoleList', 'recommendationProductList'],
      ['recommendationProductList', 'catalogList'],
    ])('getCategoryWidgetData_%sPreferredOver_%s', async (preferred, other) => {
      mockJsonApiParse.mockReturnValue({
        [preferred]: [{ id: 'win' }],
        [other]: [{ id: 'lose' }],
      });

      const result = await ALMCustomHooksInstance.getCategoryWidgetData({ source: 'X' } as any, noPaging);

      expect(result.categories).toEqual([{ id: 'win' }]);
    });

    it('getCategoryWidgetData_catalogListOnly_returnsCatalogs', async () => {
      mockJsonApiParse.mockReturnValue({ catalogList: [{ id: 'c' }] });

      const result = await ALMCustomHooksInstance.getCategoryWidgetData({ source: 'X' } as any, noPaging);

      expect(result.categories).toEqual([{ id: 'c' }]);
    });

    it('getCategoryWidgetData_noLists_returnsEmptyCategoriesAndDefaultNext', async () => {
      mockJsonApiParse.mockReturnValue({});

      const result = await ALMCustomHooksInstance.getCategoryWidgetData({ source: 'X' } as any, noPaging);

      expect(result).toEqual({ categories: [], next: '', meta: undefined });
    });

    it('getCategoryWidgetData_stringResponse_isJsonParsedBeforeJsonApiParse', async () => {
      mockRestAdapterGet.mockResolvedValue('{"data":[]}');
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getCategoryWidgetData({ source: 'X' } as any, noPaging);

      expect(mockJsonApiParse).toHaveBeenCalledWith({ data: [] });
    });

    it('getCategoryWidgetData_objectResponse_isPassedThroughWithoutParsing', async () => {
      const raw = { data: [] };
      mockRestAdapterGet.mockResolvedValue(raw);
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getCategoryWidgetData({ source: 'X' } as any, noPaging);

      expect(mockJsonApiParse.mock.calls[0][0]).toBe(raw);
    });

    it('getCategoryWidgetData_itemsWithPagesRelationship_copyFirstPageIdIntoAttributes', async () => {
      const withPage = {
        attributes: { name: 'a' },
        relationships: { pages: { data: [{ id: 'page1' }, { id: 'page2' }] } },
      };
      const noPage = { attributes: { name: 'b' }, relationships: { pages: { data: [] } } };
      const noAttributes = { relationships: { pages: { data: [{ id: 'page3' }] } } };
      mockRestAdapterGet.mockResolvedValue({ data: [withPage, noPage, noAttributes] });
      mockJsonApiParse.mockReturnValue({});

      await ALMCustomHooksInstance.getCategoryWidgetData({ source: 'X' } as any, noPaging);

      expect(withPage.attributes).toEqual({ name: 'a', pageId: 'page1' });
      expect(Object.keys(noPage.attributes)).toEqual(['name']);
      expect(noAttributes).toEqual({ relationships: { pages: { data: [{ id: 'page3' }] } } });
    });
  });

  describe('getTraining personalized path success', () => {
    const PP_ID = 'personalizedPath:7';

    it('getTraining_personalizedPath_requestsPathEndpointWithInclude', async () => {
      mockRestAdapterGet.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue({ personalizedPath: { id: PP_ID } });

      await ALMCustomHooksInstance.getTraining(PP_ID, { ignored: true } as any);

      expect(mockRestAdapterGet).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterGet).toHaveBeenCalledWith({
        url: `${PRIME}personalizedPaths/${PP_ID}`,
        params: { include: PERSONALIZED_PATH_INCLUDE },
      });
      expect(mockJsonApiParse).toHaveBeenCalledWith('RAW');
    });

    it('getTraining_personalizedPath_buildsLearningObjectWithProgress', async () => {
      const enrollment = { id: 'enr1' };
      mockJsonApiParse.mockReturnValue({
        personalizedPath: {
          id: PP_ID,
          localizedMetadata: [{ name: 'My PP', overview: 'About' }, { name: 'second' }],
          sections: [{ id: 's' }],
          subLOs: [
            { id: 'a', enrollment: { state: 'COMPLETED' } },
            { id: 'b', enrollment: { state: 'COMPLETED' } },
            { id: 'c', enrollment: { state: 'STARTED' } },
            { id: 'd' },
          ],
          enrollment,
          skills: [{ id: 'sk' }],
          isExternal: true,
          state: 'Retired',
          dateCreated: '2024-01-01',
          createdByUserId: 'u9',
          enrollmentType: 'selfEnrollment',
          unenrollmentAllowed: true,
          isSubLoOrderEnforced: true,
        },
      });

      const result = await ALMCustomHooksInstance.getTraining(PP_ID, {});

      expect(result).toEqual({
        id: PP_ID,
        loType: 'personalizedPath',
        name: 'My PP',
        description: 'About',
        localizedMetadata: [{ name: 'My PP', overview: 'About' }, { name: 'second' }],
        sections: [{ id: 's' }],
        subLOs: [
          { id: 'a', enrollment: { state: 'COMPLETED' } },
          { id: 'b', enrollment: { state: 'COMPLETED' } },
          { id: 'c', enrollment: { state: 'STARTED' } },
          { id: 'd' },
        ],
        instances: [],
        enrollment: { id: 'enr1', progressPercent: 50 },
        skills: [{ id: 'sk' }],
        tags: [],
        rating: undefined,
        imageUrl: '',
        isExternal: true,
        state: 'Retired',
        loFormat: 'Self Paced',
        dateCreated: '2024-01-01',
        createdByUserId: 'u9',
        enrollmentType: 'selfEnrollment',
        unenrollmentAllowed: true,
        isSubLoOrderEnforced: true,
      });
    });

    it('getTraining_personalizedPath_progressIsRoundedToNearestPercent', async () => {
      mockJsonApiParse.mockReturnValue({
        personalizedPath: {
          id: PP_ID,
          subLOs: [
            { enrollment: { state: 'COMPLETED' } },
            { enrollment: { state: 'COMPLETED' } },
            { enrollment: { state: 'STARTED' } },
          ],
          enrollment: {},
        },
      });

      const result = await ALMCustomHooksInstance.getTraining(PP_ID, {});

      expect(result.enrollment).toEqual({ progressPercent: 67 });
    });

    it('getTraining_personalizedPath_withoutSubLOsAndMetadata_usesDefaults', async () => {
      mockJsonApiParse.mockReturnValue({ personalizedPath: { id: PP_ID, enrollment: {} } });

      const result = await ALMCustomHooksInstance.getTraining(PP_ID, {});

      expect(result).toEqual({
        id: PP_ID,
        loType: 'personalizedPath',
        name: '',
        description: '',
        localizedMetadata: [],
        sections: [],
        subLOs: [],
        instances: [],
        enrollment: { progressPercent: 0 },
        skills: [],
        tags: [],
        rating: undefined,
        imageUrl: '',
        isExternal: false,
        state: 'Active',
        loFormat: 'Self Paced',
        dateCreated: undefined,
        createdByUserId: undefined,
        enrollmentType: undefined,
        unenrollmentAllowed: undefined,
        isSubLoOrderEnforced: undefined,
      });
    });

    it('getTraining_personalizedPathWithoutEnrollment_leavesEnrollmentUndefined', async () => {
      mockJsonApiParse.mockReturnValue({ personalizedPath: { id: PP_ID, subLOs: [] } });

      const result = await ALMCustomHooksInstance.getTraining(PP_ID, {});

      expect(result.enrollment).toBeUndefined();
    });

    it('getTraining_personalizedPathMissingInResponse_returnsUndefined', async () => {
      mockJsonApiParse.mockReturnValue({});

      const result = await ALMCustomHooksInstance.getTraining(PP_ID, {});

      expect(result).toBeUndefined();
    });

    it('getTraining_personalizedPathFailsWithNon400_doesNotSendNotFoundEvent', async () => {
      mockRestAdapterGet.mockRejectedValue({ status: 500 });
      window.postMessage = jest.fn();

      await expect(ALMCustomHooksInstance.getTraining(PP_ID, {})).rejects.toEqual({ status: 500 });

      expect(window.postMessage).not.toHaveBeenCalled();
    });
  });

  describe('deletePersonalizedPath', () => {
    it('deletePersonalizedPath_callsAjaxDeleteAndReturnsResponse', async () => {
      mockRestAdapterAjax.mockResolvedValue('deleted');

      const result = await ALMCustomHooksInstance.deletePersonalizedPath('personalizedPath:7');

      expect(mockRestAdapterAjax).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterAjax).toHaveBeenCalledWith({
        url: `${PRIME}personalizedPaths/personalizedPath:7`,
        method: 'DELETE',
      });
      expect(result).toBe('deleted');
    });
  });

  describe('getSearchFilterList', () => {
    it('getSearchFilterList_delegatesArgsToFilterUtilAndReturnsItsResult', async () => {
      const list = [{ value: 'a', label: 'A', checked: false }];
      mockGetSearchFilterList.mockResolvedValue(list);
      const selected = { a: true };

      const result = await ALMCustomHooksInstance.getSearchFilterList('q', 'skillName', selected);

      expect(mockGetSearchFilterList).toHaveBeenCalledTimes(1);
      expect(mockGetSearchFilterList).toHaveBeenCalledWith('q', 'skillName', selected);
      expect(result).toBe(list);
    });
  });

  describe('external learning cluster', () => {
    it('getExternalLearningSettings_getsSettingsUrl_returnsJsonParsedBody', async () => {
      mockRestAdapterGet.mockResolvedValue('{"enabled":true}');

      const result = await ALMCustomHooksInstance.getExternalLearningSettings();

      expect(mockRestAdapterGet).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterGet).toHaveBeenCalledWith({
        url: `${PRIME}externalLearningSettings`,
      });
      expect(result).toEqual({ enabled: true });
    });

    it('getExternalLearnings_getsListUrlWithParams_returnsJsonApiParseResult', async () => {
      const parsed = { externalLearningList: [] };
      mockRestAdapterGet.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue(parsed);

      const result = await ALMCustomHooksInstance.getExternalLearnings({ 'page[limit]': '5' });

      expect(mockRestAdapterGet).toHaveBeenCalledWith({
        url: `${PRIME}externalLearnings`,
        params: { 'page[limit]': '5' },
      });
      expect(mockJsonApiParse).toHaveBeenCalledWith('RAW');
      expect(result).toBe(parsed);
    });

    it('getExternalLearningsByUrl_getsGivenUrl_returnsJsonApiParseResult', async () => {
      const parsed = { externalLearningList: [{ id: 'x' }] };
      mockRestAdapterGet.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue(parsed);

      const result = await ALMCustomHooksInstance.getExternalLearningsByUrl('https://next-page');

      expect(mockRestAdapterGet).toHaveBeenCalledWith({ url: 'https://next-page' });
      expect(mockJsonApiParse).toHaveBeenCalledWith('RAW');
      expect(result).toBe(parsed);
    });

    it('getExternalLearningById_getsUrlWithId_returnsJsonApiParseResult', async () => {
      const parsed = { externalLearning: { id: 'e1' } };
      mockRestAdapterGet.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue(parsed);

      const result = await ALMCustomHooksInstance.getExternalLearningById('e1');

      expect(mockRestAdapterGet).toHaveBeenCalledWith({ url: `${PRIME}externalLearnings/e1` });
      expect(mockJsonApiParse).toHaveBeenCalledWith('RAW');
      expect(result).toBe(parsed);
    });

    it('submitExternalLearning_postsJsonPayloadViaAjaxAndResolvesUndefined', async () => {
      mockRestAdapterAjax.mockResolvedValue('ignored');

      const result = await ALMCustomHooksInstance.submitExternalLearning({ title: 'T' });

      expect(mockRestAdapterAjax).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterAjax).toHaveBeenCalledWith({
        url: `${PRIME}externalLearnings`,
        method: 'POST',
        body: JSON.stringify({ title: 'T' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(result).toBeUndefined();
    });

    it('updateExternalLearning_putsJsonPayloadToIdUrlAndResolvesUndefined', async () => {
      mockRestAdapterAjax.mockResolvedValue('ignored');

      const result = await ALMCustomHooksInstance.updateExternalLearning('e1', { title: 'U' });

      expect(mockRestAdapterAjax).toHaveBeenCalledTimes(1);
      expect(mockRestAdapterAjax).toHaveBeenCalledWith({
        url: `${PRIME}externalLearnings/e1`,
        method: 'PUT',
        body: JSON.stringify({ title: 'U' }),
        headers: { 'Content-Type': 'application/json' },
      });
      expect(result).toBeUndefined();
    });

    it('submitExternalLearning_ajaxRejects_propagatesError', async () => {
      mockRestAdapterAjax.mockRejectedValue(new Error('fail'));

      await expect(ALMCustomHooksInstance.submitExternalLearning({})).rejects.toThrow('fail');
    });

    it('getUserById_getsUserUrl_returnsJsonApiParseResult', async () => {
      const parsed = { user: { id: 'u5' } };
      mockRestAdapterGet.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue(parsed);

      const result = await ALMCustomHooksInstance.getUserById('u5');

      expect(mockRestAdapterGet).toHaveBeenCalledWith({ url: `${PRIME}users/u5` });
      expect(mockJsonApiParse).toHaveBeenCalledWith('RAW');
      expect(result).toBe(parsed);
    });
  });

  describe('swallowed errors and falsy responses', () => {
    it('postDiscussion_restRejects_resolvesUndefinedWithoutThrowing', async () => {
      mockRestAdapterPost.mockRejectedValue(new Error('x'));

      await expect(ALMCustomHooksInstance.postDiscussion('course:1', { a: 1 })).resolves.toBeUndefined();
    });

    it('deleteDiscussion_restRejects_resolvesUndefinedWithoutThrowing', async () => {
      mockRestAdapterDelete.mockRejectedValue(new Error('x'));

      await expect(ALMCustomHooksInstance.deleteDiscussion('course:1', 'p1')).resolves.toBeUndefined();
    });

    it('getCatalogsByIds_mixedRejectedEmptyAndSuccessfulChunks_aggregatesOnlyRealResults', async () => {
      const ids = Array.from({ length: 25 }, (_, i) => `cat${i}`);
      mockRestAdapterGet
        .mockRejectedValueOnce(new Error('chunk 1 failed'))
        .mockResolvedValueOnce('')
        .mockResolvedValueOnce('GOOD');
      mockJsonApiParse.mockReturnValue({ catalogList: [{ id: 'cat20' }, { id: 'cat21' }] });

      const result = await ALMCustomHooksInstance.getCatalogsByIds(ids);

      expect(result).toEqual([{ id: 'cat20' }, { id: 'cat21' }]);
      expect(mockJsonApiParse).toHaveBeenCalledTimes(1);
      expect(mockJsonApiParse).toHaveBeenCalledWith('GOOD');
    });

    it('getCatalogsByIds_oneChunkParsesWithoutCatalogList_stillReturnsOtherChunkCatalogs', async () => {
      const ids = Array.from({ length: 12 }, (_, i) => `cat${i}`);
      mockRestAdapterGet.mockResolvedValueOnce('EMPTYCHUNK').mockResolvedValueOnce('GOODCHUNK');
      mockJsonApiParse.mockImplementation((r: unknown) =>
        r === 'GOODCHUNK' ? { catalogList: [{ id: 'cat10' }] } : {}
      );

      const result = await ALMCustomHooksInstance.getCatalogsByIds(ids);

      expect(result).toEqual([{ id: 'cat10' }]);
    });

    it('getCatalogsByIds_parsedResponseWithoutCatalogList_returnsNull', async () => {
      mockRestAdapterGet.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue({});

      const result = await ALMCustomHooksInstance.getCatalogsByIds(['a']);

      expect(result).toBeNull();
    });

    it('fetchCourseInstanceMapping_resolvedFalsyResponse_returnsUndefinedWithoutParsing', async () => {
      mockRestAdapterAjax.mockResolvedValue('');
      mockJsonApiParse.mockReturnValue({ shouldNot: 'be returned' });

      const result = await ALMCustomHooksInstance.fetchCourseInstanceMapping(
        { id: 'course:1' } as any,
        'inst1'
      );

      expect(result).toBeUndefined();
      expect(mockJsonApiParse).not.toHaveBeenCalled();
    });

    it('fetchCourseInstanceMapping_truthyResponse_requestsSubLoInstancesAndReturnsParsed', async () => {
      const parsed = { learningObjectInstance: { id: 'i' } };
      mockRestAdapterAjax.mockResolvedValue('RAW');
      mockJsonApiParse.mockReturnValue(parsed);

      const result = await ALMCustomHooksInstance.fetchCourseInstanceMapping(
        { id: 'course:1' } as any,
        'inst1'
      );

      expect(mockRestAdapterAjax).toHaveBeenCalledWith({
        url: `${PRIME}learningObjects/course:1/instances/inst1`,
        method: 'GET',
        headers: { 'content-type': 'application/json' },
        params: { include: 'subLoInstances.subLoInstances' },
      });
      expect(result).toBe(parsed);
    });
  });
});
