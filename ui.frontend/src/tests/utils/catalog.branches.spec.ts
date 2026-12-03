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

// Branch-level specs for utils/catalog.ts. Only the window/storage/REST boundary is mocked;
// the parameter / ES-request builders run for real.
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getALMObject: jest.fn(),
  getALMAttribute: jest.fn(),
  getQueryParamsFromUrl: jest.fn(),
  getItemFromStorage: jest.fn(),
  setItemToStorage: jest.fn(),
  isBookmarksEnabled: jest.fn(),
  isAccAltCompletionEnabled: jest.fn(),
  isStructuredLocationEnabled: jest.fn(),
}));
jest.mock('@utils/instance', () => ({ checkIfCompletionDeadlineNotPassed: jest.fn() }));
jest.mock('@utils/jsonAPIAdapter', () => ({ JsonApiParse: jest.fn() }));
jest.mock('@utils/restAdapter', () => ({ RestAdapter: { get: jest.fn() } }));
jest.mock('@utils/translationService', () => ({
  getBrowserLocale: jest.fn(),
  getPreferredLocalizedMetadata: jest.fn(),
}));

import {
  getAlternateCompletionLOParams,
  getFiltersObjectForESApi,
  getParamsForCatalogApi,
  getRequestObjectForESApi,
  getStructuredLocationList,
} from '@utils/catalog';
import {
  getALMAttribute,
  getALMConfig,
  getALMObject,
  getQueryParamsFromUrl,
  isAccAltCompletionEnabled,
  isBookmarksEnabled,
  isStructuredLocationEnabled,
} from '@utils/global';

const filterState = (over: any = {}): any => ({
  loTypes: 'course',
  skillName: {},
  tagName: {},
  catalogs: '',
  duration: '',
  learnerState: '',
  loFormat: '',
  price: '',
  skillLevel: '',
  cities: '',
  priceRange: '',
  products: '',
  roles: '',
  levels: '',
  announcedGroups: '',
  ...over,
});

const prl = (over: any = {}): any => ({
  enabled: true,
  products: { enabled: true, levelsEnabled: true },
  roles: { enabled: true, levelsEnabled: true },
  ...over,
});

describe('getFiltersObjectForESApi — PRL (recommendation) filters', () => {
  const state = filterState({ products: 'P1,P2', roles: 'R1', levels: 'L1,L2' });

  it('getFiltersObjectForESApi_noPrlCriteria_hasNoRecommendationTerms', () => {
    const terms = getFiltersObjectForESApi(state).terms;

    expect(Object.keys(terms)).toEqual([
      'loSkillLevels',
      'loType',
      'deliveryType',
      'loSkillNames',
      'tags',
      'catalogNames',
      'cities',
    ]);
  });

  it('getFiltersObjectForESApi_prlEnabledWithProductsRolesAndLevels_addsAllRecommendationTerms', () => {
    const terms = getFiltersObjectForESApi(state, prl()).terms;

    expect(terms.recommendationProductNames).toEqual(['P1', 'P2']);
    expect(terms.recommendationProductLevels).toEqual(['L1', 'L2']);
    expect(terms.recommendationRoleNames).toEqual(['R1']);
    expect(terms.recommendationRoleLevels).toEqual(['L1', 'L2']);
  });

  it('getFiltersObjectForESApi_prlDisabledGlobally_addsNoRecommendationTerms', () => {
    const terms = getFiltersObjectForESApi(state, prl({ enabled: false })).terms;

    expect(terms).not.toHaveProperty('recommendationProductNames');
    expect(terms).not.toHaveProperty('recommendationRoleNames');
  });

  it('getFiltersObjectForESApi_productsDisabled_onlyRolesAdded', () => {
    const terms = getFiltersObjectForESApi(
      state,
      prl({ products: { enabled: false, levelsEnabled: true } })
    ).terms;

    expect(terms).not.toHaveProperty('recommendationProductNames');
    expect(terms).not.toHaveProperty('recommendationProductLevels');
    expect(terms.recommendationRoleNames).toEqual(['R1']);
  });

  it('getFiltersObjectForESApi_rolesDisabled_onlyProductsAdded', () => {
    const terms = getFiltersObjectForESApi(
      state,
      prl({ roles: { enabled: false, levelsEnabled: true } })
    ).terms;

    expect(terms).not.toHaveProperty('recommendationRoleNames');
    expect(terms).not.toHaveProperty('recommendationRoleLevels');
    expect(terms.recommendationProductNames).toEqual(['P1', 'P2']);
  });

  it('getFiltersObjectForESApi_noProductsSelected_skipsProductTermsButKeepsRoles', () => {
    const terms = getFiltersObjectForESApi(filterState({ roles: 'R1', levels: 'L1' }), prl()).terms;

    expect(terms).not.toHaveProperty('recommendationProductNames');
    expect(terms).not.toHaveProperty('recommendationProductLevels');
    expect(terms.recommendationRoleNames).toEqual(['R1']);
  });

  it('getFiltersObjectForESApi_noRolesSelected_skipsRoleTermsButKeepsProducts', () => {
    const terms = getFiltersObjectForESApi(filterState({ products: 'P1', levels: 'L1' }), prl()).terms;

    expect(terms).not.toHaveProperty('recommendationRoleNames');
    expect(terms).not.toHaveProperty('recommendationRoleLevels');
    expect(terms.recommendationProductNames).toEqual(['P1']);
  });

  it('getFiltersObjectForESApi_productLevelsDisabled_omitsProductLevelsButKeepsRoleLevels', () => {
    const terms = getFiltersObjectForESApi(
      state,
      prl({ products: { enabled: true, levelsEnabled: false } })
    ).terms;

    expect(terms.recommendationProductNames).toEqual(['P1', 'P2']);
    expect(terms).not.toHaveProperty('recommendationProductLevels');
    expect(terms.recommendationRoleLevels).toEqual(['L1', 'L2']);
  });

  it('getFiltersObjectForESApi_roleLevelsDisabled_omitsRoleLevelsButKeepsProductLevels', () => {
    const terms = getFiltersObjectForESApi(
      state,
      prl({ roles: { enabled: true, levelsEnabled: false } })
    ).terms;

    expect(terms.recommendationRoleNames).toEqual(['R1']);
    expect(terms).not.toHaveProperty('recommendationRoleLevels');
    expect(terms.recommendationProductLevels).toEqual(['L1', 'L2']);
  });

  it('getFiltersObjectForESApi_levelsEnabledButNoLevelsSelected_levelTermsAreNull', () => {
    const terms = getFiltersObjectForESApi(filterState({ products: 'P1', roles: 'R1' }), prl()).terms;

    expect(terms.recommendationProductLevels).toBeNull();
    expect(terms.recommendationRoleLevels).toBeNull();
  });

  it('getFiltersObjectForESApi_onlyBlankEntries_becomeNullTerm', () => {
    const terms = getFiltersObjectForESApi(filterState({ skillLevel: ' , ' })).terms;

    expect(terms.loSkillLevels).toBeNull();
  });

  it('getFiltersObjectForESApi_blankEntriesInProducts_areDropped', () => {
    const terms = getFiltersObjectForESApi(filterState({ products: 'P1, ,P2', levels: '' }), prl()).terms;

    expect(terms.recommendationProductNames).toEqual(['P1', 'P2']);
  });
});

describe('getRequestObjectForESApi', () => {
  beforeEach(() => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'en-US' });
  });

  it('getRequestObjectForESApi_prlCriteriaGiven_forwardsItToFilters', () => {
    const request = getRequestObjectForESApi(
      filterState({ products: 'P1', levels: 'L1' }),
      'date',
      'q',
      prl()
    );

    expect(request.filters.terms.recommendationProductNames).toEqual(['P1']);
    expect(request.filters.terms.recommendationProductLevels).toEqual(['L1']);
  });

  it('getRequestObjectForESApi_noPrlCriteria_filtersHaveNoRecommendationTerms', () => {
    const request = getRequestObjectForESApi(filterState({ products: 'P1' }), 'date');

    expect(request.filters.terms).not.toHaveProperty('recommendationProductNames');
  });

  it('getRequestObjectForESApi_searchTextAndLocale_arePassedThrough', () => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'fr-CA' });

    const request = getRequestObjectForESApi(filterState(), 'date', 'my query');

    expect(request.query).toBe('my query');
    expect(request.lang).toEqual(['fr-CA']);
  });

  it('getRequestObjectForESApi_noSearchTextAndNoConfigLocale_defaultsToEmptyQueryAndEnglish', () => {
    (getALMConfig as jest.Mock).mockReturnValue({});

    const request = getRequestObjectForESApi(filterState(), 'date');

    expect(request.query).toBe('');
    expect(request.lang).toEqual(['en-US']);
  });

  it.each([
    ['relevance', '_score', 'desc'],
    ['-relevance', '_score', 'desc'],
    ['date', 'publishDate', 'asc'],
    ['-date', 'publishDate', 'desc'],
    ['name', 'name_en', 'asc'],
    ['-name', 'name_en', 'desc'],
    ['dueDate', 'dueDate', 'asc'],
    ['-dueDate', 'dueDate', 'desc'],
  ])('getRequestObjectForESApi_sort_%s_mapsTo_%s_%s', (sort, name, order) => {
    expect(getRequestObjectForESApi(filterState(), sort).sort).toEqual({ name, order });
  });

  it('getRequestObjectForESApi_nameSortWithRegionalLocale_usesLanguagePrefixOnly', () => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'fr-CA' });

    expect(getRequestObjectForESApi(filterState(), 'name').sort).toEqual({
      name: 'name_fr',
      order: 'asc',
    });
  });

  it('getRequestObjectForESApi_nameSortWithoutConfigLocale_fallsBackToEnglishPrefix', () => {
    (getALMConfig as jest.Mock).mockReturnValue({});

    expect(getRequestObjectForESApi(filterState(), '-name').sort).toEqual({
      name: 'name_en',
      order: 'desc',
    });
  });
});

describe('getParamsForCatalogApi — Learner Desktop URL fallbacks, priceRange and alternate completion', () => {
  const user = (accountOver: any = {}): any => ({
    account: { prlCriteria: undefined, ...accountOver },
    contentLocale: 'en-US',
    uiLocale: 'en-US',
  });

  const run = async (
    state: any,
    options: { attrs?: any; query?: any; account?: any; accAlt?: boolean; structured?: boolean } = {}
  ) => {
    (getALMAttribute as jest.Mock).mockReturnValue({ showFilters: 'true', ...options.attrs });
    (getQueryParamsFromUrl as jest.Mock).mockReturnValue(options.query || {});
    (isAccAltCompletionEnabled as jest.Mock).mockReturnValue(!!options.accAlt);
    (isStructuredLocationEnabled as jest.Mock).mockReturnValue(!!options.structured);
    (isBookmarksEnabled as jest.Mock).mockReturnValue(false);
    (getALMObject as jest.Mock).mockReturnValue({});
    return getParamsForCatalogApi(filterState(state), user(options.account), 'date');
  };

  describe('catalogs from the Learner Desktop URL', () => {
    it('getParamsForCatalogApi_emptyStateCatalogsWithUrlParam_usesBracketStrippedUrlValue', async () => {
      const params = await run({}, { query: { selectedListableCatalogIds: '["c1","c2"]' } });

      expect(params['filter.catalogIds']).toEqual(['c1', 'c2']);
    });

    it('getParamsForCatalogApi_stateCatalogsAndUrlParam_stateWins', async () => {
      const params = await run(
        { catalogs: 'fromState' },
        { query: { selectedListableCatalogIds: '["fromUrl"]' } }
      );

      expect(params['filter.catalogIds']).toEqual(['fromState']);
    });

    it('getParamsForCatalogApi_noCatalogsAnywhere_omitsCatalogIds', async () => {
      const params = await run({});

      expect(Object.keys(params)).not.toContain('filter.catalogIds');
    });

    it('getParamsForCatalogApi_urlCatalogWithoutBrackets_stillStripsQuotes', async () => {
      const params = await run({}, { query: { selectedListableCatalogIds: '"c1","c2"' } });

      expect(params['filter.catalogIds']).toEqual(['c1', 'c2']);
    });
  });

  describe('recommendation products / roles / levels from the URL', () => {
    const account = { prlCriteria: prl() };

    it('getParamsForCatalogApi_productsFromDesktopUrlWithLevels_buildsProductFilterWithLevels', async () => {
      const params = await run(
        {},
        {
          account,
          query: {
            selectedRecommendationProducts: '["P1","P2"]',
            selectedPrlLevels: '["L1","L2"]',
          },
        }
      );

      expect(params['filter.recommendationProducts']).toEqual([
        { name: 'P1', levels: ['L1', 'L2'] },
        { name: 'P2', levels: ['L1', 'L2'] },
      ]);
    });

    it('getParamsForCatalogApi_rolesFromDesktopUrl_buildsRoleFilter', async () => {
      const params = await run(
        {},
        {
          account,
          query: { selectedRecommendationRoles: '["R1"]', selectedPrlLevels: '["L1"]' },
        }
      );

      expect(params['filter.recommendationRoles']).toEqual([{ name: 'R1', levels: ['L1'] }]);
      expect(Object.keys(params)).not.toContain('filter.recommendationProducts');
    });

    it('getParamsForCatalogApi_plainProductsRolesLevelsQueryParams_areUsedWhenDesktopParamsMissing', async () => {
      const params = await run(
        {},
        { account, query: { products: 'P1', roles: 'R1', levels: 'L9' } }
      );

      expect(params['filter.recommendationProducts']).toEqual([{ name: 'P1', levels: ['L9'] }]);
      expect(params['filter.recommendationRoles']).toEqual([{ name: 'R1', levels: ['L9'] }]);
    });

    it('getParamsForCatalogApi_desktopParamBeatsPlainQueryParam', async () => {
      const params = await run(
        {},
        {
          account,
          query: { selectedRecommendationProducts: '["D"]', products: 'plain', selectedPrlLevels: '["DL"]', levels: 'pl' },
        }
      );

      expect(params['filter.recommendationProducts']).toEqual([{ name: 'D', levels: ['DL'] }]);
    });

    it('getParamsForCatalogApi_stateProductsWithAttributeEnabled_beatUrlProducts', async () => {
      const params = await run(
        { products: 'S1', levels: 'SL' },
        {
          account,
          attrs: { products: 'true' },
          query: { selectedRecommendationProducts: '["U1"]', selectedPrlLevels: '["UL"]' },
        }
      );

      expect(params['filter.recommendationProducts']).toEqual([{ name: 'S1', levels: ['SL'] }]);
    });

    it('getParamsForCatalogApi_stateProductsButAttributeOffAndNoUrlProducts_omitsFilter', async () => {
      const params = await run({ products: 'S1' }, { account });

      expect(Object.keys(params)).not.toContain('filter.recommendationProducts');
    });

    it('getParamsForCatalogApi_stateRolesButAttributeOffAndNoUrlRoles_omitsFilter', async () => {
      const params = await run({ roles: 'S1' }, { account });

      expect(Object.keys(params)).not.toContain('filter.recommendationRoles');
    });

    it('getParamsForCatalogApi_prlEnabledButNoProductsOrRolesAnywhere_omitsBothFilters', async () => {
      const params = await run({}, { account, attrs: { products: 'true', roles: 'true' } });

      expect(Object.keys(params)).not.toContain('filter.recommendationProducts');
      expect(Object.keys(params)).not.toContain('filter.recommendationRoles');
    });

    it('getParamsForCatalogApi_stateProductsWithAttributeEnabledAndNoUrl_buildsProductFilter', async () => {
      const params = await run(
        { products: 'S1', levels: 'L1' },
        { account, attrs: { products: 'true' } }
      );

      expect(params['filter.recommendationProducts']).toEqual([{ name: 'S1', levels: ['L1'] }]);
    });

    it('getParamsForCatalogApi_roleLevelsDisabledButProductLevelsEnabled_onlyProductsGetLevels', async () => {
      const params = await run(
        { products: 'P1', roles: 'R1', levels: 'L1' },
        {
          account: { prlCriteria: prl({ roles: { enabled: true, levelsEnabled: false } }) },
          attrs: { products: 'true', roles: 'true' },
        }
      );

      expect(params['filter.recommendationProducts']).toEqual([{ name: 'P1', levels: ['L1'] }]);
      expect(params['filter.recommendationRoles']).toEqual([{ name: 'R1', levels: [] }]);
    });

    it('getParamsForCatalogApi_roleLevelsEnabledButProductLevelsDisabled_onlyRolesGetLevels', async () => {
      const params = await run(
        { products: 'P1', roles: 'R1', levels: 'L1' },
        {
          account: { prlCriteria: prl({ products: { enabled: true, levelsEnabled: false } }) },
          attrs: { products: 'true', roles: 'true' },
        }
      );

      expect(params['filter.recommendationProducts']).toEqual([{ name: 'P1', levels: [] }]);
      expect(params['filter.recommendationRoles']).toEqual([{ name: 'R1', levels: ['L1'] }]);
    });

    it('getParamsForCatalogApi_stateRolesWithAttributeEnabled_beatUrlRoles', async () => {
      const params = await run(
        { roles: 'S1', levels: 'SL' },
        {
          account,
          attrs: { roles: 'true' },
          query: { selectedRecommendationRoles: '["U1"]', selectedPrlLevels: '["UL"]' },
        }
      );

      expect(params['filter.recommendationRoles']).toEqual([{ name: 'S1', levels: ['SL'] }]);
    });

    it('getParamsForCatalogApi_stateRolesWithAttributeEnabled_buildsRoleFilter', async () => {
      const params = await run({ roles: 'R1', levels: 'L1' }, { account, attrs: { roles: 'true' } });

      expect(params['filter.recommendationRoles']).toEqual([{ name: 'R1', levels: ['L1'] }]);
    });

    it('getParamsForCatalogApi_levelsDisabledForProducts_productFilterHasEmptyLevels', async () => {
      const params = await run(
        {},
        {
          account: { prlCriteria: prl({ products: { enabled: true, levelsEnabled: false } }) },
          query: { selectedRecommendationProducts: '["P1"]', selectedPrlLevels: '["L1"]' },
        }
      );

      expect(params['filter.recommendationProducts']).toEqual([{ name: 'P1', levels: [] }]);
    });

    it('getParamsForCatalogApi_productsDisabledInPrl_omitsProductFilterButKeepsRoles', async () => {
      const params = await run(
        {},
        {
          account: { prlCriteria: prl({ products: { enabled: false, levelsEnabled: true } }) },
          query: { selectedRecommendationProducts: '["P1"]', selectedRecommendationRoles: '["R1"]' },
        }
      );

      expect(Object.keys(params)).not.toContain('filter.recommendationProducts');
      expect(params['filter.recommendationRoles']).toEqual([{ name: 'R1', levels: [] }]);
    });

    it('getParamsForCatalogApi_rolesDisabledInPrl_omitsRoleFilterButKeepsProducts', async () => {
      const params = await run(
        {},
        {
          account: { prlCriteria: prl({ roles: { enabled: false, levelsEnabled: true } }) },
          query: { selectedRecommendationProducts: '["P1"]', selectedRecommendationRoles: '["R1"]' },
        }
      );

      expect(Object.keys(params)).not.toContain('filter.recommendationRoles');
      expect(params['filter.recommendationProducts']).toEqual([{ name: 'P1', levels: [] }]);
    });

    it('getParamsForCatalogApi_prlDisabled_omitsBothRecommendationFilters', async () => {
      const params = await run(
        {},
        {
          account: { prlCriteria: prl({ enabled: false }) },
          query: { selectedRecommendationProducts: '["P1"]', selectedRecommendationRoles: '["R1"]' },
        }
      );

      expect(Object.keys(params)).not.toContain('filter.recommendationProducts');
      expect(Object.keys(params)).not.toContain('filter.recommendationRoles');
    });

    it('getParamsForCatalogApi_levelsFromDesktopUrlOnly_levelsEnabledIgnoredWhenNoLevels', async () => {
      const params = await run({}, { account, query: { selectedRecommendationProducts: '["P1"]' } });

      expect(params['filter.recommendationProducts']).toEqual([{ name: 'P1', levels: [] }]);
    });
  });

  describe('priceRange', () => {
    it('getParamsForCatalogApi_priceRangeWithAttributeEnabled_splitsIntoArray', async () => {
      const params = await run({ priceRange: '0-10,10-20' }, { attrs: { priceRange: 'true' } });

      expect(params['filter.priceRange']).toEqual(['0-10', '10-20']);
    });

    it('getParamsForCatalogApi_priceRangeWithAttributeDisabled_isOmitted', async () => {
      const params = await run({ priceRange: '0-10' }, { attrs: { priceRange: 'false' } });

      expect(Object.keys(params)).not.toContain('filter.priceRange');
    });

    it('getParamsForCatalogApi_emptyPriceRange_isOmitted', async () => {
      const params = await run({ priceRange: '' }, { attrs: { priceRange: 'true' } });

      expect(Object.keys(params)).not.toContain('filter.priceRange');
    });
  });

  describe('alternate completion gating', () => {
    const attrs = { learnerState: 'true' };

    it('getParamsForCatalogApi_alternateSelectedAndAccountFeatureOff_sendsOnlyOtherStates', async () => {
      const params = await run(
        { learnerState: 'completedViaAlternate,enrolled' },
        { attrs, accAlt: false }
      );

      expect(params['filter.learnerState']).toEqual(['enrolled']);
      expect(Object.keys(params)).not.toContain('filter.alternateCompleteLo.mode');
      expect(Object.keys(params)).not.toContain('filter.alternateCompleteLo.exclude');
    });

    it('getParamsForCatalogApi_alternateSelectedAndAccountFeatureOn_sendsUnionModeAndCompletedExclude', async () => {
      const params = await run(
        { learnerState: 'completedViaAlternate,enrolled' },
        { attrs, accAlt: true }
      );

      expect(params['filter.learnerState']).toEqual(['enrolled']);
      expect(params['filter.alternateCompleteLo.mode']).toBe('union');
      expect(params['filter.alternateCompleteLo.exclude']).toBe('completed');
    });

    it('getParamsForCatalogApi_onlyAlternateSelectedWithFeatureOn_sendsIntersectionAndNoLearnerState', async () => {
      const params = await run({ learnerState: 'completedViaAlternate' }, { attrs, accAlt: true });

      expect(Object.keys(params)).not.toContain('filter.learnerState');
      expect(params['filter.alternateCompleteLo.mode']).toBe('intersection');
      expect(params['filter.alternateCompleteLo.exclude']).toBe('completed');
    });

    it('getParamsForCatalogApi_completedPlusAlternateWithFeatureOn_sendsUnionWithoutExclude', async () => {
      const params = await run(
        { learnerState: 'completed,completedViaAlternate' },
        { attrs, accAlt: true }
      );

      expect(params['filter.learnerState']).toEqual(['completed']);
      expect(params['filter.alternateCompleteLo.mode']).toBe('union');
      expect(Object.keys(params)).not.toContain('filter.alternateCompleteLo.exclude');
    });

    it('getParamsForCatalogApi_noAlternateSelectedWithFeatureOn_sendsNoAlternateParams', async () => {
      const params = await run({ learnerState: 'enrolled,started' }, { attrs, accAlt: true });

      expect(params['filter.learnerState']).toEqual(['enrolled', 'started']);
      expect(Object.keys(params)).not.toContain('filter.alternateCompleteLo.mode');
      expect(Object.keys(params)).not.toContain('filter.alternateCompleteLo.exclude');
    });

    it('getParamsForCatalogApi_learnerStateAttributeDisabled_sendsNothingForLearnerState', async () => {
      const params = await run(
        { learnerState: 'enrolled' },
        { attrs: { learnerState: 'false' }, accAlt: true }
      );

      expect(Object.keys(params)).not.toContain('filter.learnerState');
    });
  });

  describe('getAlternateCompletionLOParams', () => {
    it('getAlternateCompletionLOParams_noAlternate_returnsStatesWithNullModeAndExclude', () => {
      expect(getAlternateCompletionLOParams('enrolled,completed')).toEqual({
        learnerStates: ['enrolled', 'completed'],
        alternateCompletionMode: null,
        alternateCompleteLoExclude: null,
      });
    });

    it('getAlternateCompletionLOParams_onlyAlternate_intersectionAndExcludeCompleted', () => {
      expect(getAlternateCompletionLOParams('completedViaAlternate')).toEqual({
        learnerStates: [],
        alternateCompletionMode: 'intersection',
        alternateCompleteLoExclude: 'completed',
      });
    });

    it('getAlternateCompletionLOParams_alternateWithOtherState_unionAndExcludeCompleted', () => {
      expect(getAlternateCompletionLOParams('enrolled,completedViaAlternate')).toEqual({
        learnerStates: ['enrolled'],
        alternateCompletionMode: 'union',
        alternateCompleteLoExclude: 'completed',
      });
    });

    it('getAlternateCompletionLOParams_alternateWithCompleted_unionAndNoExclude', () => {
      expect(getAlternateCompletionLOParams('completedViaAlternate,completed')).toEqual({
        learnerStates: ['completed'],
        alternateCompletionMode: 'union',
        alternateCompleteLoExclude: null,
      });
    });
  });
});

describe('getStructuredLocationList — malformed input', () => {
  const payload = (value: unknown, id = 'locationId') => ({
    data: { attributes: { filters: [{ id, value }] } },
  });

  it.each([[undefined], [null], ['']])('getStructuredLocationList_%p_returnsNull', raw => {
    expect(getStructuredLocationList(raw as any)).toBeNull();
  });

  it('getStructuredLocationList_invalidJsonString_returnsNullInsteadOfThrowing', () => {
    expect(getStructuredLocationList('{not json')).toBeNull();
  });

  it('getStructuredLocationList_locationRowValueIsNotAnArray_returnsNull', () => {
    expect(getStructuredLocationList(payload({ id: 'x' }))).toBeNull();
    expect(getStructuredLocationList(payload('india'))).toBeNull();
  });

  it('getStructuredLocationList_locationRowWithoutValue_returnsNull', () => {
    expect(getStructuredLocationList(payload(undefined))).toBeNull();
  });

  it('getStructuredLocationList_payloadWithoutFilters_returnsNull', () => {
    expect(getStructuredLocationList({ data: { attributes: {} } })).toBeNull();
    expect(getStructuredLocationList({})).toBeNull();
  });

  it('getStructuredLocationList_stringPayloadWithValidRow_parsesAndMaps', () => {
    const raw = JSON.stringify(payload([{ id: 'in|mh|pune', city: 'Pune', country: 'IN' }]));

    expect(getStructuredLocationList(raw)).toEqual([{ id: 'in|mh|pune', name: 'Pune, IN' }]);
  });

  it('getStructuredLocationList_nonStringIdsAndNullItems_areDropped', () => {
    const list = payload([
      { id: '   ', city: 'Blank' },
      null,
      { id: 42, city: 'Numeric' },
      { id: 'ok', city: 'Delhi', country: 'IN' },
    ]);

    expect(getStructuredLocationList(list)).toEqual([{ id: 'ok', name: 'Delhi, IN' }]);
  });

  it('getStructuredLocationList_emptyLocationArray_returnsEmptyList', () => {
    expect(getStructuredLocationList(payload([]))).toEqual([]);
  });

  it('getStructuredLocationList_firstLocationIdRowWins_whenOtherRowsPrecede', () => {
    const raw = {
      data: {
        attributes: {
          filters: [
            { id: 'other', value: [{ id: 'bad', city: 'Bad' }] },
            { id: 'locationId', value: [{ id: 'good', city: 'Good' }] },
          ],
        },
      },
    };

    expect(getStructuredLocationList(raw)).toEqual([{ id: 'good', name: 'Good' }]);
  });
});
