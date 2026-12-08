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

// `getDefaultFiltersState` mutates the module-level `filtersDefaultState` singleton, so every
// test loads a FRESH copy of utils/filters inside jest.isolateModules (bypassing the global
// proxy mock from setupTests via jest.requireActual) to make the specs order-independent.
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  isUserLoggedIn: jest.fn(),
  getQueryParamsFromUrl: jest.fn(),
  isAccAltCompletionEnabled: jest.fn(),
  updateURLParams: jest.fn(),
}));
jest.mock('@utils/restAdapter', () => ({ RestAdapter: { get: jest.fn(), post: jest.fn() } }));
jest.mock('@utils/jsonAPIAdapter', () => ({ JsonApiParse: jest.fn() }));
jest.mock('@utils/translationService', () => ({ GetTranslation: jest.fn() }));

type Loaded = {
  filters: typeof import('@utils/filters');
  global: any;
  rest: any;
};

const loadFresh = (): Loaded => {
  let loaded: any;
  jest.isolateModules(() => {
    loaded = {
      filters: jest.requireActual('@utils/filters'),
      global: require('@utils/global'),
      rest: require('@utils/restAdapter'),
    };
  });
  return loaded;
};

let m: Loaded;

beforeEach(() => {
  m = loadFresh();
  m.global.getQueryParamsFromUrl.mockReturnValue({});
  m.global.getALMConfig.mockReturnValue({ guest: false, esBaseUrl: 'https://es.test' });
  m.global.isUserLoggedIn.mockReturnValue(true);
  m.global.isAccAltCompletionEnabled.mockReturnValue(false);
});

const item = (value: any, label: string, checked = false) => ({ value, label, checked });

describe('updateFilterList — match terms', () => {
  it('updateFilterList_reactFormatValues_checksOnlyMatchingItems', () => {
    const list = [item('a', 'A'), item('b', 'B'), item('c', 'C')];

    const result = m.filters.updateFilterList(list, { catalogs: 'a,c' }, 'catalogs');

    expect(result.map((i: any) => i.checked)).toEqual([true, false, true]);
    expect(result).toBe(list);
  });

  it('updateFilterList_numericItemValue_matchesItsStringForm', () => {
    const list = [item(5, 'Five'), item(10, 'Ten')];

    m.filters.updateFilterList(list, { duration: '5' }, 'duration');

    expect(list.map(i => i.checked)).toEqual([true, false]);
  });

  it('updateFilterList_urlValueEqualsItemLabel_checksTheItem', () => {
    const list = [item('course', 'alm.catalog.card.course.plural'), item('jobAid', 'jobs')];

    m.filters.updateFilterList(list, { loTypes: 'alm.catalog.card.course.plural' }, 'loTypes');

    expect(list.map(i => i.checked)).toEqual([true, false]);
  });

  it('updateFilterList_urlValueMatchesNeitherValueNorLabel_leavesAllUnchecked', () => {
    const list = [item('a', 'A'), item('b', 'B')];

    m.filters.updateFilterList(list, { loTypes: 'zzz' }, 'loTypes');

    expect(list.map(i => i.checked)).toEqual([false, false]);
  });

  it('updateFilterList_alreadyCheckedItemNotInUrl_isUnchecked', () => {
    const list = [item('a', 'A', true), item('b', 'B')];

    m.filters.updateFilterList(list, { loTypes: 'b' }, 'loTypes');

    expect(list.map(i => i.checked)).toEqual([false, true]);
  });

  it('updateFilterList_undefinedList_returnsEmptyArray', () => {
    expect(m.filters.updateFilterList(undefined, { loTypes: 'a' }, 'loTypes')).toEqual([]);
  });
});

describe('updateFilterList — Learner Desktop URL format fallback', () => {
  it.each([
    ['catalogs', 'selectedListableCatalogIds'],
    ['products', 'selectedRecommendationProducts'],
    ['roles', 'selectedRecommendationRoles'],
    ['levels', 'selectedPrlLevels'],
  ])('updateFilterList_%s_readsDesktopParam_%s', (type, desktopParam) => {
    const list = [item('x', 'X'), item('y', 'Y'), item('z', 'Z')];

    m.filters.updateFilterList(list, { [desktopParam]: '["x","z"]' }, type);

    expect(list.map(i => i.checked)).toEqual([true, false, true]);
  });

  it('updateFilterList_reactFormatPresent_ignoresDesktopParam', () => {
    const list = [item('x', 'X'), item('y', 'Y')];

    m.filters.updateFilterList(
      list,
      { catalogs: 'y', selectedListableCatalogIds: '["x"]' },
      'catalogs'
    );

    expect(list.map(i => i.checked)).toEqual([false, true]);
  });

  it('updateFilterList_typeWithoutDesktopMapping_ignoresDesktopParams', () => {
    const list = [item('x', 'X')];

    m.filters.updateFilterList(list, { selectedListableCatalogIds: '["x"]' }, 'loTypes');

    expect(list[0].checked).toBe(false);
  });

  it('updateFilterList_desktopParamOfAnotherType_isNotUsed', () => {
    const list = [item('x', 'X')];

    m.filters.updateFilterList(list, { selectedRecommendationRoles: '["x"]' }, 'products');

    expect(list[0].checked).toBe(false);
  });

  it('updateFilterList_desktopParamWithSpacesAfterCommas_trimsEachValue', () => {
    const list = [item('x', 'X'), item('y', 'Y')];

    m.filters.updateFilterList(list, { catalogs: '', selectedListableCatalogIds: '["x", "y"]' }, 'catalogs');

    expect(list.map(i => i.checked)).toEqual([true, true]);
  });

  it('updateFilterList_desktopParamWithoutBrackets_stillStripsQuotes', () => {
    const list = [item('x', 'X'), item('y', 'Y')];

    m.filters.updateFilterList(list, { selectedPrlLevels: '"y"' }, 'levels');

    expect(list.map(i => i.checked)).toEqual([false, true]);
  });

  it('updateFilterList_emptyDesktopArray_checksNothing', () => {
    const list = [item('x', 'X'), item('', 'Empty')];

    m.filters.updateFilterList(list, { selectedListableCatalogIds: '[]' }, 'catalogs');

    expect(list.map(i => i.checked)).toEqual([false, false]);
  });

  it('updateFilterList_desktopBracketsOnlyAtEdges_innerBracketsKept', () => {
    const list = [item('[x]', 'X')];

    m.filters.updateFilterList(list, { selectedListableCatalogIds: '["[x]"]' }, 'catalogs');

    expect(list[0].checked).toBe(true);
  });
});

describe('getDefaultFiltersState — completedViaAlternate URL cleanup', () => {
  const altValues = (state: any) => state.learnerState.list.map((i: any) => i.value);

  it('getDefaultFiltersState_noAccountAndAlternateInLearnerStateUrl_stripsItViaUpdateUrlParams', () => {
    m.global.getQueryParamsFromUrl.mockReturnValue({ learnerState: 'enrolled,completedViaAlternate,started' });

    m.filters.getDefaultFiltersState(undefined);

    expect(m.global.updateURLParams).toHaveBeenCalledTimes(1);
    expect(m.global.updateURLParams).toHaveBeenCalledWith({ learnerState: 'enrolled,started' });
  });

  it('getDefaultFiltersState_onlyAlternateInLearnerStateUrl_blanksLearnerState', () => {
    m.global.getQueryParamsFromUrl.mockReturnValue({ learnerState: 'completedViaAlternate' });

    m.filters.getDefaultFiltersState({} as any);

    expect(m.global.updateURLParams).toHaveBeenCalledWith({ learnerState: '' });
  });

  it('getDefaultFiltersState_completedViaAlternateSelectedParam_isBlanked', () => {
    m.global.getQueryParamsFromUrl.mockReturnValue({ completedViaAlternateSelected: 'true' });

    m.filters.getDefaultFiltersState({} as any);

    expect(m.global.updateURLParams).toHaveBeenCalledTimes(1);
    expect(m.global.updateURLParams).toHaveBeenCalledWith({ completedViaAlternateSelected: '' });
  });

  it('getDefaultFiltersState_bothAlternateUrlParams_clearsBothInOneCall', () => {
    m.global.getQueryParamsFromUrl.mockReturnValue({
      completedViaAlternateSelected: 'true',
      learnerState: 'completed,completedViaAlternate',
    });

    m.filters.getDefaultFiltersState({} as any);

    expect(m.global.updateURLParams).toHaveBeenCalledTimes(1);
    expect(m.global.updateURLParams).toHaveBeenCalledWith({
      completedViaAlternateSelected: '',
      learnerState: 'completed',
    });
  });

  it('getDefaultFiltersState_learnerStateWithoutAlternate_doesNotTouchUrl', () => {
    m.global.getQueryParamsFromUrl.mockReturnValue({ learnerState: 'enrolled,started' });

    m.filters.getDefaultFiltersState({} as any);

    expect(m.global.updateURLParams).not.toHaveBeenCalled();
  });

  it('getDefaultFiltersState_noAlternateParamsAtAll_doesNotTouchUrl', () => {
    m.filters.getDefaultFiltersState(undefined);

    expect(m.global.updateURLParams).not.toHaveBeenCalled();
  });

  it('getDefaultFiltersState_accountWithAlternateCompletion_keepsUrlAndOption', () => {
    m.global.isAccAltCompletionEnabled.mockReturnValue(true);
    m.global.getQueryParamsFromUrl.mockReturnValue({
      completedViaAlternateSelected: 'true',
      learnerState: 'completedViaAlternate',
    });

    const state = m.filters.getDefaultFiltersState({ alternateCompletionEnabled: true } as any);

    expect(m.global.updateURLParams).not.toHaveBeenCalled();
    expect(altValues(state)).toContain('completedViaAlternate');
  });

  it('getDefaultFiltersState_accountWithoutAlternateCompletion_removesTheOption', () => {
    const state = m.filters.getDefaultFiltersState({} as any);

    expect(altValues(state)).toEqual(['enrolled', 'started', 'completed', 'notenrolled']);
  });

  it('getDefaultFiltersState_alternateUrlValueWithFeatureOn_marksOptionChecked', () => {
    m.global.isAccAltCompletionEnabled.mockReturnValue(true);
    m.global.getQueryParamsFromUrl.mockReturnValue({ learnerState: 'completedViaAlternate,started' });

    const state = m.filters.getDefaultFiltersState({} as any);

    const checked = state.learnerState.list.filter((i: any) => i.checked).map((i: any) => i.value);
    expect(checked).toEqual(['started', 'completedViaAlternate']);
  });
});

describe('getDefaultFiltersState — singleton isolation (virtualCoach)', () => {
  const coachValues = (state: any) =>
    state.loTypes.list.filter((i: any) => i.value === 'virtualCoach');

  it('getDefaultFiltersState_aiCoachAccount_appendsVirtualCoachOptionLast', () => {
    const state = m.filters.getDefaultFiltersState({ enableAiCoach: true } as any);

    expect(state.loTypes.list[state.loTypes.list.length - 1]).toEqual({
      value: 'virtualCoach',
      label: 'alm.training.virtualCoachJobAids',
      checked: false,
    });
  });

  it('getDefaultFiltersState_secondCall_doesNotDuplicateVirtualCoach', () => {
    m.filters.getDefaultFiltersState({ enableAiCoach: true } as any);
    const state = m.filters.getDefaultFiltersState({ enableAiCoach: true } as any);

    expect(coachValues(state)).toHaveLength(1);
  });

  it('getDefaultFiltersState_freshModuleAfterAiCoachTest_hasNoVirtualCoachOption', () => {
    const state = m.filters.getDefaultFiltersState({ enableAiCoach: false } as any);

    expect(coachValues(state)).toHaveLength(0);
    expect(state.loTypes.list.map((i: any) => i.value)).toEqual([
      'course',
      'learningProgram',
      'jobAid',
      'certification',
    ]);
  });

  it('getDefaultFiltersState_guestWithAiCoachAccount_doesNotAddVirtualCoach', () => {
    m.global.getALMConfig.mockReturnValue({ guest: true });
    m.global.isUserLoggedIn.mockReturnValue(false);

    const state = m.filters.getDefaultFiltersState({ enableAiCoach: true } as any);

    expect(coachValues(state)).toHaveLength(0);
  });

  it('getDefaultFiltersState_noAccount_doesNotAddVirtualCoach', () => {
    expect(coachValues(m.filters.getDefaultFiltersState(undefined))).toHaveLength(0);
  });

  it('getDefaultFiltersState_virtualCoachInUrl_isCheckedAfterBeingAdded', () => {
    m.global.getQueryParamsFromUrl.mockReturnValue({ loTypes: 'virtualCoach,course' });

    const state = m.filters.getDefaultFiltersState({ enableAiCoach: true } as any);

    const checked = state.loTypes.list.filter((i: any) => i.checked).map((i: any) => i.value);
    expect(checked).toEqual(['course', 'virtualCoach']);
  });
});

describe('getESSearchFilterList', () => {
  const respond = (body: unknown) => m.rest.RestAdapter.post.mockResolvedValue(JSON.stringify(body));

  it('getESSearchFilterList_skillName_postsSearchFilterRequestAndMapsSkills', async () => {
    respond({ skills: ['Java', 'Go'] });

    const list = await m.filters.getESSearchFilterList('ja', 'skillName', { Java: true });

    expect(m.rest.RestAdapter.post).toHaveBeenCalledTimes(1);
    expect(m.rest.RestAdapter.post).toHaveBeenCalledWith({
      url: 'https://es.test/searchfilters',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'ja', filterLoType: 'skill', size: 10 }),
    });
    expect(list).toEqual([
      { label: 'Java', value: 'Java', checked: true },
      { label: 'Go', value: 'Go', checked: false },
    ]);
  });

  it('getESSearchFilterList_tagName_usesTagTypeAndTagsKey', async () => {
    respond({ tags: ['t1'], skills: ['wrong'] });

    const list = await m.filters.getESSearchFilterList('t', 'tagName', {});

    expect(JSON.parse(m.rest.RestAdapter.post.mock.calls[0][0].body).filterLoType).toBe('tag');
    expect(list).toEqual([{ label: 't1', value: 't1', checked: false }]);
  });

  it('getESSearchFilterList_catalogs_usesCatalogTypeAndCatalogsKey', async () => {
    respond({ catalogs: ['c1', 'c2'], tags: ['wrong'] });

    const list = await m.filters.getESSearchFilterList('c', 'catalogs', { c2: true });

    expect(JSON.parse(m.rest.RestAdapter.post.mock.calls[0][0].body).filterLoType).toBe('catalog');
    expect(list).toEqual([
      { label: 'c1', value: 'c1', checked: false },
      { label: 'c2', value: 'c2', checked: true },
    ]);
  });

  it('getESSearchFilterList_selectedFalseInStore_isNotChecked', async () => {
    respond({ skills: ['Java'] });

    const list = await m.filters.getESSearchFilterList('j', 'skillName', { Java: false });

    expect(list[0].checked).toBe(false);
  });

  it('getESSearchFilterList_responseWithoutExpectedKey_returnsEmptyList', async () => {
    respond({ other: ['x'] });

    await expect(m.filters.getESSearchFilterList('q', 'skillName', {})).resolves.toEqual([]);
  });

  it('getESSearchFilterList_baseUrlComesFromConfig', async () => {
    m.global.getALMConfig.mockReturnValue({ esBaseUrl: 'https://other-es' });
    respond({ skills: [] });

    await m.filters.getESSearchFilterList('q', 'skillName', {});

    expect(m.rest.RestAdapter.post.mock.calls[0][0].url).toBe('https://other-es/searchfilters');
  });

  it('getESSearchFilterList_malformedJsonResponse_rejects', async () => {
    m.rest.RestAdapter.post.mockResolvedValue('{not json');

    await expect(m.filters.getESSearchFilterList('q', 'skillName', {})).rejects.toThrow(SyntaxError);
  });

  it('getESSearchFilterList_postFailure_propagates', async () => {
    m.rest.RestAdapter.post.mockRejectedValue(new Error('boom'));

    await expect(m.filters.getESSearchFilterList('q', 'skillName', {})).rejects.toThrow('boom');
  });
});
