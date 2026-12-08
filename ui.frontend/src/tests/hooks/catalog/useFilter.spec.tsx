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
// Mock all external dependencies before imports
jest.mock('@common/APIService', () => ({
  __esModule: true,
  default: {
    getFilters: jest.fn(),
    getSearchFilterList: jest.fn(),
  },
}));

jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(() => ({ primeApiURL: 'https://api.example.com/', learnerDesktopApp: false })),
  getALMObject: jest.fn(() => ({ isPrimeUserLoggedIn: jest.fn(() => true) })),
  getQueryParamsFromUrl: jest.fn(() => ({})),
  isBookmarksEnabled: jest.fn(() => false),
  needsLearnerDesktopUrlChange: jest.fn(() => false),
  updateURLParams: jest.fn(),
  getALMAttribute: jest.fn(),
  getDefaultFilterValues: jest.fn(() => ({})),
  getSelectedOptionsForMobile: jest.fn(() => ({})),
}));

jest.mock('@utils/catalog', () => ({
  convertStringToObject: jest.fn((s: string) => ({ [s]: true })),
  debounce: jest.fn((fn: Function) => fn),
  getFilterNames: jest.fn(),
  filterObjectByTruthyValues: jest.fn((obj: any) => obj),
  getTruePropertiesAsString: jest.fn((obj: any) => Object.keys(obj).filter(k => obj[k]).join(',')),
  hasKeys: jest.fn(() => false),
  isMyLearningPage: jest.fn(() => false),
}));

jest.mock('@utils/filters', () => ({
  ACTION_MAP: {} as any,
  filtersDefaultState: {} as any,
  FilterType: {} as any,
  userSkillsList: jest.fn(() => Promise.resolve([])),
  buildListItem: jest.fn((filterType: string, item: any, selected: any) => ({
    value: item.id || item,
    label: item.name || item,
    checked: !!selected[item.id || item],
  })),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn((key: string) => key),
}));

jest.mock('@utils/restAdapter', () => ({
  RestAdapter: {
    get: jest.fn(),
  },
}));

jest.mock('@utils/jsonAPIAdapter', () => ({
  JsonApiParse: jest.fn((data: any) => data),
}));

jest.mock('@utils/urlConv', () => ({
  convertToReactParams: jest.fn((p: any) => p),
}));

jest.mock('@utils/constants', () => ({
  FILTER: { CATALOGS: 'catalogs', SKILL_NAME: 'skillName', TAG_NAME: 'tagName' },
}));

jest.mock('@contextProviders/DeviceContextProvider', () => ({
  useDeviceTypeContext: jest.fn(() => ({ isDesktop: true })),
}));

// Mock APIStore
jest.mock('../../../store/APIStore', () => ({
  __esModule: true,
  default: {
    getState: jest.fn(() => ({
      catalog: {
        filterState: {
          catalogs: '',
          skillName: {},
          tagName: {},
        },
        userSkills: {},
      },
    })),
    dispatch: jest.fn(),
  },
}));

jest.mock('@almStore/actions/catalog/action', () => ({
  clearAllFilters: jest.fn(() => ({ type: 'CLEAR_ALL_FILTERS' })),
  loadUserSkills: jest.fn((p: any) => ({ type: 'LOAD_USER_SKILLS', payload: p })),
  updateAllFilters: jest.fn((p: any) => ({ type: 'UPDATE_ALL_FILTERS', payload: p })),
  updateFiltersOnLoad: jest.fn((p: any) => ({ type: 'UPDATE_FILTERS_ON_LOAD', payload: p })),
}));

jest.mock('@almStore/reducers/catalog', () => ({}));

import React from 'react';
import ReactDOM from 'react-dom';
import { act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { useFilter } from '@hooks/catalog/useFilter';
import APIServiceInstance from '@common/APIService';
import * as globalUtils from '@utils/global';
import * as catalogUtils from '@utils/catalog';

const mockGetFilters = APIServiceInstance.getFilters as jest.MockedFunction<typeof APIServiceInstance.getFilters>;
const mockGetSearchFilterList = APIServiceInstance.getSearchFilterList as jest.MockedFunction<typeof APIServiceInstance.getSearchFilterList>;
const mockUpdateURLParams = globalUtils.updateURLParams as jest.MockedFunction<typeof globalUtils.updateURLParams>;
const mockIsBookmarksEnabled = globalUtils.isBookmarksEnabled as jest.MockedFunction<typeof globalUtils.isBookmarksEnabled>;

import { RestAdapter } from '@utils/restAdapter';
import * as filtersUtils from '@utils/filters';

const mockGetALMAttribute = globalUtils.getALMAttribute as jest.MockedFunction<typeof globalUtils.getALMAttribute>;
const mockGetQueryParamsFromUrl = globalUtils.getQueryParamsFromUrl as jest.MockedFunction<typeof globalUtils.getQueryParamsFromUrl>;
const mockGetSelectedOptionsForMobile = globalUtils.getSelectedOptionsForMobile as jest.MockedFunction<typeof globalUtils.getSelectedOptionsForMobile>;
const mockRestGet = RestAdapter.get as jest.MockedFunction<typeof RestAdapter.get>;
const mockApiStoreGetState = () => require('../../../store/APIStore').default.getState as jest.Mock;
const useDeviceTypeContextMock = () =>
  require('@contextProviders/DeviceContextProvider').useDeviceTypeContext as jest.Mock;
const GetTranslationMock = () => require('@utils/translationService').GetTranslation as jest.Mock;

const buildFilterState = (): any => ({
  loTypes: { list: [{ label: 'Course', value: 'course', checked: false }], canSearch: false },
  skillName: {
    list: [
      { value: '', label: 'My Skills', checked: false },
      { value: 'JavaScript', label: 'JavaScript', checked: false },
      { value: 'Go', label: 'Go', checked: false },
    ],
    canSearch: true,
  },
  catalogs: {
    list: [{ label: 'My Catalog', value: 'cat:1', checked: false }],
    canSearch: true,
  },
  tagName: { list: [], canSearch: true },
  price: {
    list: [{ value: 0, label: 'min' }, { value: 0, label: 'max' }],
    canSearch: false,
  },
});

function setApiStore(partial: { catalogs?: string; skillName?: any; tagName?: any; userSkills?: any } = {}) {
  mockApiStoreGetState().mockReturnValue({
    catalog: {
      filterState: {
        catalogs: partial.catalogs ?? '',
        skillName: partial.skillName ?? {},
        tagName: partial.tagName ?? {},
      },
      userSkills: partial.userSkills ?? {},
    },
  });
}

function setLoggedIn(loggedIn: boolean) {
  (globalUtils.getALMObject as jest.Mock).mockReturnValue({ isPrimeUserLoggedIn: jest.fn(() => loggedIn) });
}

function createMockStore(filterState: any = {}) {
  return createStore(() => ({
    catalog: {
      filterState: {
        loTypes: '',
        skillName: {},
        tagName: {},
        ...filterState,
      },
    },
  }));
}

function renderHook(props?: any, storeFilterState: any = {}) {
  const result: any = { current: null };
  const store = createMockStore(storeFilterState);
  const dispatchSpy = jest.spyOn(store, 'dispatch');
  const container = document.createElement('div');
  document.body.appendChild(container);

  const Wrapper = ({ children }: any) => <Provider store={store}>{children}</Provider>;

  act(() => {
    ReactDOM.render(
      React.createElement(Wrapper, null,
        React.createElement(() => {
          result.current = useFilter(props);
          return null;
        })
      ),
      container
    );
  });

  return {
    result,
    store,
    dispatchSpy,
    actions: () => dispatchSpy.mock.calls.map(c => c[0] as any),
    unmount: () => {
      act(() => { ReactDOM.unmountComponentAtNode(container); });
      container.parentNode?.removeChild(container);
    },
  };
}

async function flush() {
  for (let i = 0; i < 6; i++) {
    await act(async () => { await Promise.resolve(); });
  }
}

async function renderLoaded(props?: any, storeFilterState: any = {}) {
  const rendered = renderHook(props, storeFilterState);
  await flush();
  mockUpdateURLParams.mockClear();
  rendered.dispatchSpy.mockClear();
  return rendered;
}

describe('useFilter', () => {
  beforeEach(() => {
    // resetMocks:true clears jest.fn() factory implementations — restore them here
    (globalUtils.getALMConfig as jest.Mock).mockReturnValue({ primeApiURL: 'https://api.example.com/', learnerDesktopApp: false });
    (globalUtils.getALMObject as jest.Mock).mockReturnValue({ isPrimeUserLoggedIn: jest.fn(() => true) });
    (globalUtils.getQueryParamsFromUrl as jest.Mock).mockImplementation(() => ({}));
    (globalUtils.isBookmarksEnabled as jest.Mock).mockReturnValue(false);
    (globalUtils.needsLearnerDesktopUrlChange as jest.Mock).mockReturnValue(false);
    (globalUtils.getDefaultFilterValues as jest.Mock).mockReturnValue({});
    (globalUtils.getSelectedOptionsForMobile as jest.Mock).mockReturnValue({});
    // Pure derivations run for real
    const realCatalog = jest.requireActual('@utils/catalog');
    (require('@utils/catalog').debounce as jest.Mock).mockImplementation((fn: Function) => fn);
    (require('@utils/catalog').convertStringToObject as jest.Mock).mockImplementation(realCatalog.convertStringToObject);
    (require('@utils/catalog').filterObjectByTruthyValues as jest.Mock).mockImplementation(realCatalog.filterObjectByTruthyValues);
    (require('@utils/catalog').getTruePropertiesAsString as jest.Mock).mockImplementation(realCatalog.getTruePropertiesAsString);
    (require('@utils/catalog').hasKeys as jest.Mock).mockImplementation(realCatalog.hasKeys);
    (require('@utils/catalog').isMyLearningPage as jest.Mock).mockReturnValue(false);
    (require('@utils/catalog').getFilterNames as jest.Mock).mockReturnValue(null);
    useDeviceTypeContextMock().mockReturnValue({ isDesktop: true });
    (require('@utils/filters').userSkillsList as jest.Mock).mockResolvedValue([]);
    (require('@utils/filters').buildListItem as jest.Mock).mockImplementation(
      jest.requireActual('@utils/filters').buildListItem
    );
    GetTranslationMock().mockImplementation((key: string) => (key === 'alm.text.mySkills' ? 'My Skills' : key));
    (require('@utils/jsonAPIAdapter').JsonApiParse as jest.Mock).mockImplementation((d: any) => d);
    (require('@utils/urlConv').convertToReactParams as jest.Mock).mockImplementation((p: any) => p);
    setApiStore();
    // Real action routing for the filter types used below
    const actionMap = require('@utils/filters').ACTION_MAP;
    actionMap.loTypes = (p: any) => ({ type: 'SET_LO_TYPES', payload: p });
    actionMap.skillName = (p: any) => ({ type: 'SET_SKILL_NAME', payload: p });
    actionMap.catalogs = (p: any) => ({ type: 'SET_CATALOGS', payload: p });
    actionMap.price = (p: any) => ({ type: 'SET_PRICE', payload: p });
    const defaults = require('@utils/filters').filtersDefaultState;
    defaults.loTypes = { list: [{ label: 'Course', value: 'course', checked: false }], canSearch: false };
    // Restore action creator mocks (cleared by resetMocks:true)
    (require('@almStore/actions/catalog/action').clearAllFilters as jest.Mock).mockReturnValue({ type: 'CLEAR_ALL_FILTERS' });
    (require('@almStore/actions/catalog/action').loadUserSkills as jest.Mock).mockImplementation((p: any) => ({ type: 'LOAD_USER_SKILLS', payload: p }));
    (require('@almStore/actions/catalog/action').updateAllFilters as jest.Mock).mockImplementation((p: any) => ({ type: 'UPDATE_ALL_FILTERS', payload: p }));
    (require('@almStore/actions/catalog/action').updateFiltersOnLoad as jest.Mock).mockImplementation((p: any) => ({ type: 'UPDATE_FILTERS_ON_LOAD', payload: p }));
    mockGetFilters.mockImplementation(async () => buildFilterState());
    mockGetSearchFilterList.mockResolvedValue([]);
  });

  describe('Initialization', () => {
    it('areFiltersLoading_initially_returnsTrue', () => {
      const { result } = renderHook();
      expect(result.current.areFiltersLoading).toBe(true);
    });

    it('areFiltersLoading_afterFiltersFetch_returnsFalseAndStoresFetchedFilters', async () => {
      const { result } = renderHook();

      await flush();

      expect(mockGetFilters).toHaveBeenCalledTimes(1);
      expect(result.current.areFiltersLoading).toBe(false);
      expect(result.current.filterState).toEqual(buildFilterState());
    });

    it('settles filter loading and reports the error when the initial request fails', async () => {
      const error = new Error('Filters unavailable');
      const log = jest.spyOn(console, 'log').mockImplementation(() => {});
      mockGetFilters.mockRejectedValue(error);
      const { result, unmount } = renderHook();
      try {
        await act(async () => { await Promise.resolve(); });
        expect(result.current.areFiltersLoading).toBe(false);
        expect(log).toHaveBeenCalledWith(error);
      } finally {
        unmount();
        log.mockRestore();
      }
    });

    it('isResetFilters_true_skipsGetFiltersAndFiltersOnLoadDispatch', async () => {
      const { actions } = renderHook({ isResetFilters: true });

      await flush();

      expect(mockGetFilters).not.toHaveBeenCalled();
      expect(actions()).toEqual([]);
    });
  });

  describe('getFilters on mount', () => {
    it('mount_withQueryParams_dispatchesFiltersOnLoadMergingStoreAndConvertingSkillAndTag', async () => {
      mockGetQueryParamsFromUrl.mockImplementation(() => ({
        loTypes: 'url-lo',
        skillName: 'a,b',
        tagName: 't1',
        price: '1-2',
      }) as any);
      const { actions } = renderHook(undefined, { loTypes: 'store-lo', catalogs: 'cat:9' });

      await flush();

      const onLoad = actions().filter(a => a.type === 'UPDATE_FILTERS_ON_LOAD');
      expect(onLoad).toHaveLength(1);
      expect(onLoad[0].payload).toEqual({
        loTypes: 'url-lo',
        catalogs: 'cat:9',
        skillName: { a: true, b: true },
        tagName: { t1: true },
        price: '1-2',
      });
    });

    it('mount_withoutQueryParams_dispatchesFiltersOnLoadWithStoreStateOnly', async () => {
      const { actions } = renderHook(undefined, { loTypes: 'store-lo' });

      await flush();

      expect(actions().filter(a => a.type === 'UPDATE_FILTERS_ON_LOAD')).toEqual([
        { type: 'UPDATE_FILTERS_ON_LOAD', payload: { loTypes: 'store-lo', skillName: {}, tagName: {} } },
      ]);
    });

    it('mount_loggedInWithSkillAttribute_dispatchesLoadUserSkillsAsTrueMap', async () => {
      mockGetALMAttribute.mockImplementation(((key: string) => (key === 'catalogAttributes' ? { skillName: true } : undefined)) as any);
      (filtersUtils.userSkillsList as jest.Mock).mockResolvedValue(['Python', 'Go']);
      const { actions } = renderHook();

      await flush();

      expect(actions()).toContainEqual({ type: 'LOAD_USER_SKILLS', payload: { Python: true, Go: true } });
    });

    it.each([
      ['no skillName catalog attribute', { catalogAttrs: {}, loggedIn: true, myLearning: false }],
      ['guest user', { catalogAttrs: { skillName: true }, loggedIn: false, myLearning: false }],
      ['my-learning page', { catalogAttrs: { skillName: true }, loggedIn: true, myLearning: true }],
    ])('mount_%s_doesNotFetchUserSkills', async (_name, { catalogAttrs, loggedIn, myLearning }) => {
      mockGetALMAttribute.mockImplementation(((key: string) => (key === 'catalogAttributes' ? catalogAttrs : undefined)) as any);
      setLoggedIn(loggedIn);
      (catalogUtils.isMyLearningPage as jest.Mock).mockReturnValue(myLearning);
      (filtersUtils.userSkillsList as jest.Mock).mockResolvedValue(['Python']);
      renderHook();

      await flush();

      expect(filtersUtils.userSkillsList).not.toHaveBeenCalled();
    });

    it('mount_userSkillsListReturnsNull_doesNotDispatchLoadUserSkills', async () => {
      mockGetALMAttribute.mockImplementation(((key: string) => (key === 'catalogAttributes' ? { skillName: true } : undefined)) as any);
      (filtersUtils.userSkillsList as jest.Mock).mockResolvedValue(null);
      const { actions } = renderHook();

      await flush();

      expect(filtersUtils.userSkillsList).toHaveBeenCalledTimes(1);
      expect(actions().map(a => a.type)).not.toContain('LOAD_USER_SKILLS');
    });
  });

  describe('filters (computedFilters)', () => {
    it('filters_urlParamsOverrideStore_returnsMergedObject', async () => {
      mockGetQueryParamsFromUrl.mockImplementation(() => ({ loTypes: 'url-lo', price: '1-2' }) as any);
      const { result } = renderHook(undefined, { loTypes: 'store-lo', catalogs: 'cat:9' });
      await flush();

      expect(result.current.filters).toEqual({
        loTypes: 'url-lo',
        catalogs: 'cat:9',
        skillName: {},
        tagName: {},
        price: '1-2',
      });
    });

    it('filters_skillAndTagStringsInUrl_convertedToObjects', async () => {
      mockGetQueryParamsFromUrl.mockImplementation(() => ({ skillName: 'a,b', tagName: 't1,t2' }) as any);
      const { result } = renderHook();
      await flush();

      expect(result.current.filters.skillName).toEqual({ a: true, b: true });
      expect(result.current.filters.tagName).toEqual({ t1: true, t2: true });
    });

    it('filters_learnerDesktopApp_convertsParamsAndRewritesUrlWhenNeeded', async () => {
      (globalUtils.getALMConfig as jest.Mock).mockReturnValue({ primeApiURL: 'https://api.example.com/', learnerDesktopApp: true });
      (globalUtils.needsLearnerDesktopUrlChange as jest.Mock).mockReturnValue(true);
      // the URL is the source of truth: once rewritten, the re-render reads the converted params
      let url: any = { legacy: 'x' };
      mockGetQueryParamsFromUrl.mockImplementation(() => ({ ...url }) as any);
      mockUpdateURLParams.mockImplementation(((params: any) => { url = params; }) as any);
      (require('@utils/urlConv').convertToReactParams as jest.Mock).mockImplementation((p: any) => ({ modern: p.legacy }));
      const { result } = renderHook();
      await flush();

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ modern: 'x' });
      expect(result.current.filters).toEqual({ skillName: {}, tagName: {}, loTypes: '', modern: 'x' });
    });

    it('filters_learnerDesktopAppWithStaticRoute_convertsParamsWithoutRewritingUrl', async () => {
      (globalUtils.getALMConfig as jest.Mock).mockReturnValue({ primeApiURL: 'https://api.example.com/', learnerDesktopApp: true });
      (globalUtils.needsLearnerDesktopUrlChange as jest.Mock).mockReturnValue(false);
      mockGetQueryParamsFromUrl.mockImplementation(() => ({ legacy: 'x' }) as any);
      (require('@utils/urlConv').convertToReactParams as jest.Mock).mockImplementation((p: any) => ({ modern: p.legacy }));
      const { result } = renderHook();
      await flush();

      expect(mockUpdateURLParams).not.toHaveBeenCalled();
      expect(result.current.filters.modern).toBe('x');
    });

    it('filters_notLearnerDesktopApp_leavesUrlParamsUnconverted', async () => {
      mockGetQueryParamsFromUrl.mockImplementation(() => ({ legacy: 'x' }) as any);
      (require('@utils/urlConv').convertToReactParams as jest.Mock).mockImplementation((p: any) => ({ modern: p.legacy }));
      const { result } = renderHook();
      await flush();

      expect(result.current.filters.legacy).toBe('x');
      expect(result.current.filters.modern).toBeUndefined();
    });
  });

  describe('updateFilters', () => {
    it('updateFilters_uncheckedItemDesktop_checksItemAndUpdatesUrlAndDispatches', async () => {
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'Course', checked: true });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledTimes(1);
      expect(mockUpdateURLParams).toHaveBeenCalledWith({ loTypes: 'course' });
      expect(actions()).toEqual([{ type: 'SET_LO_TYPES', payload: 'course' }]);
      expect(result.current.filterState.loTypes.list[0].checked).toBe(true);
      expect(result.current.filterState.skillName).toEqual(buildFilterState().skillName);
    });

    it('updateFilters_checkedItem_togglesItOffAndClearsUrlParam', async () => {
      mockGetFilters.mockImplementation(async () => {
        const state = buildFilterState();
        state.loTypes.list[0].checked = true;
        return state;
      });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'Course', checked: false });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ loTypes: '' });
      expect(actions()).toEqual([{ type: 'SET_LO_TYPES', payload: '' }]);
      expect(result.current.filterState.loTypes.list[0].checked).toBe(false);
    });

    it('updateFilters_mobile_updatesUrlAndStateWithoutDispatching', async () => {
      useDeviceTypeContextMock().mockReturnValue({ isDesktop: false });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'Course', checked: true });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ loTypes: 'course' });
      expect(actions()).toEqual([]);
      expect(result.current.filterState.loTypes.list[0].checked).toBe(true);
    });

    it('updateFilters_setToFalse_usesDefaultListAndUncheckedPayload', async () => {
      mockGetFilters.mockImplementation(async () => {
        const state = buildFilterState();
        state.loTypes.list = [
          { label: 'Course', value: 'course', checked: true },
          { label: 'Path', value: 'path', checked: true },
        ];
        return state;
      });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'Course' }, true);
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ loTypes: '' });
      expect(actions()).toEqual([{ type: 'SET_LO_TYPES', payload: '' }]);
      expect(result.current.filterState.loTypes.list).toEqual([{ label: 'Course', value: 'course', checked: false }]);
    });

    it('updateFilters_isResetFilter_dispatchesButSkipsUrlUpdate', async () => {
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'Course' }, true, true);
      });

      expect(mockUpdateURLParams).not.toHaveBeenCalled();
      expect(actions()).toEqual([{ type: 'SET_LO_TYPES', payload: '' }]);
    });

    it('updateFilters_isResetFilterOnMobile_skipsUrlUpdateAndDispatch', async () => {
      useDeviceTypeContextMock().mockReturnValue({ isDesktop: false });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'Course' }, true, true);
      });

      expect(mockUpdateURLParams).not.toHaveBeenCalled();
      expect(actions()).toEqual([]);
    });

    it('updateFilters_bookmarksEnabled_clearsBookmarksBeforeFilterUrl', async () => {
      mockIsBookmarksEnabled.mockReturnValue(true);
      const { result } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'Course', checked: true });
      });

      expect(mockUpdateURLParams.mock.calls).toEqual([[{ bookmarks: '' }], [{ loTypes: 'course' }]]);
    });

    it('updateFilters_bookmarksEnabledWithSetToFalse_doesNotClearBookmarks', async () => {
      mockIsBookmarksEnabled.mockReturnValue(true);
      const { result } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'Course' }, true);
      });

      expect(mockUpdateURLParams.mock.calls).toEqual([[{ loTypes: '' }]]);
    });

    it('updateFilters_searchableFilterDesktop_mergesStoreSelectionsAndDispatchesBooleanMap', async () => {
      setApiStore({ skillName: { Python: true } });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'skillName', label: 'JavaScript', checked: true });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ skillName: 'Python,JavaScript' });
      expect(actions()).toEqual([{ type: 'SET_SKILL_NAME', payload: { Python: true, JavaScript: true } }]);
      expect(result.current.filterState.skillName.list[1].checked).toBe(true);
    });

    it('updateFilters_searchableFilterUncheckedItem_removesItFromMergedSelections', async () => {
      setApiStore({ skillName: { Python: true, JavaScript: true } });
      mockGetFilters.mockImplementation(async () => {
        const state = buildFilterState();
        state.skillName.list[1].checked = true;
        return state;
      });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'skillName', label: 'JavaScript', checked: false });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ skillName: 'Python' });
      expect(actions()).toEqual([{ type: 'SET_SKILL_NAME', payload: { Python: true } }]);
    });

    it('updateFilters_searchableFilterOtherUncheckedListItemSelectedInStore_keepsStoreSelection', async () => {
      setApiStore({ skillName: { Go: true } });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'skillName', label: 'JavaScript', checked: true });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ skillName: 'Go,JavaScript' });
      expect(actions()).toEqual([{ type: 'SET_SKILL_NAME', payload: { Go: true, JavaScript: true } }]);
    });

    it('updateFilters_searchableFilterLabelNotInCurrentList_removesItFromSelections', async () => {
      setApiStore({ skillName: { Rust: true, Python: true } });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'skillName', label: 'Rust', checked: false });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ skillName: 'Python' });
      expect(actions()).toEqual([{ type: 'SET_SKILL_NAME', payload: { Python: true } }]);
    });

    it('updateFilters_searchableFilterMobile_mergesMobileSelectionsNotStoreAndSkipsDispatch', async () => {
      useDeviceTypeContextMock().mockReturnValue({ isDesktop: false });
      setApiStore({ skillName: { FromStore: true } });
      mockGetSelectedOptionsForMobile.mockReturnValue({ Python: true });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'skillName', label: 'JavaScript', checked: true });
      });

      expect(mockGetSelectedOptionsForMobile).toHaveBeenCalledWith('skillName');
      expect(mockUpdateURLParams).toHaveBeenCalledWith({ skillName: 'Python,JavaScript' });
      expect(actions()).toEqual([]);
    });

    it('updateFilters_catalogCheckedByLabel_dispatchesSelectedCatalogAndCatalogCsv', async () => {
      setApiStore({ catalogs: 'cat:0' });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'catalogs', label: 'My Catalog', checked: true });
      });

      expect(actions()).toEqual([
        { type: 'UPDATE_SELECTED_CATALOGS', payload: { 'cat:1': { id: 'cat:1', name: 'My Catalog' } } },
        { type: 'SET_CATALOGS', payload: 'cat:0,cat:1' },
      ]);
      expect(mockUpdateURLParams).toHaveBeenCalledWith({ catalogs: 'cat:0,cat:1' });
      expect(result.current.filterState.catalogs.list[0].checked).toBe(true);
    });

    it('updateFilters_catalogToggledByValue_matchesItemByItsValue', async () => {
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'catalogs', label: 'cat:1', checked: true });
      });

      expect(result.current.filterState.catalogs.list[0].checked).toBe(true);
      expect(mockUpdateURLParams).toHaveBeenCalledWith({ catalogs: 'cat:1' });
      expect(actions()[0]).toEqual({
        type: 'UPDATE_SELECTED_CATALOGS',
        payload: { 'cat:1': { id: 'cat:1', name: 'My Catalog' } },
      });
    });

    it('updateFilters_nonCatalogLabelEqualToValue_doesNotToggleByValue', async () => {
      const { result } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'course', checked: true });
      });

      expect(result.current.filterState.loTypes.list[0].checked).toBe(false);
      expect(mockUpdateURLParams).toHaveBeenCalledWith({ loTypes: '' });
    });

    it('updateFilters_multipleCheckedItems_joinsValuesWithComma', async () => {
      mockGetFilters.mockImplementation(async () => {
        const state = buildFilterState();
        state.loTypes.list = [
          { label: 'Course', value: 'course', checked: true },
          { label: 'Path', value: 'path', checked: false },
        ];
        return state;
      });
      const { result } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'Path', checked: true });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ loTypes: 'course,path' });
    });

    it('updateFilters_catalogWithAnotherCheckedItem_dispatchesSelectedCatalogOnlyForToggledItem', async () => {
      setApiStore({ catalogs: 'cat:2' });
      mockGetFilters.mockImplementation(async () => {
        const state = buildFilterState();
        state.catalogs.list = [
          { label: 'My Catalog', value: 'cat:1', checked: false },
          { label: 'Other', value: 'cat:2', checked: true },
        ];
        return state;
      });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'catalogs', label: 'My Catalog', checked: true });
      });

      expect(actions()).toEqual([
        { type: 'UPDATE_SELECTED_CATALOGS', payload: { 'cat:1': { id: 'cat:1', name: 'My Catalog' } } },
        { type: 'SET_CATALOGS', payload: 'cat:2,cat:1' },
      ]);
    });

    it('updateFilters_catalogUncheckedItem_dispatchesCatalogRemovalAndDropsItFromCsv', async () => {
      setApiStore({ catalogs: 'cat:0,cat:1' });
      mockGetFilters.mockImplementation(async () => {
        const state = buildFilterState();
        state.catalogs.list[0].checked = true;
        return state;
      });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'catalogs', label: 'My Catalog', checked: false });
      });

      expect(actions()).toEqual([
        { type: 'UPDATE_SELECTED_CATALOGS', payload: { 'cat:1': { id: 'cat:1' } } },
        { type: 'SET_CATALOGS', payload: 'cat:0' },
      ]);
      expect(mockUpdateURLParams).toHaveBeenCalledWith({ catalogs: 'cat:0' });
    });

    it('updateFilters_nonSearchableFilterUncheckedItem_doesNotDispatchCatalogAction', async () => {
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ filterType: 'loTypes', label: 'Course', checked: true });
      });

      expect(actions().map(a => a.type)).not.toContain('UPDATE_SELECTED_CATALOGS');
    });
  });

  describe('selectUserSkills (mySkills label)', () => {
    const MY_SKILLS = { filterType: 'skillName', label: 'My Skills' };

    it('updateFilters_mySkillsCheckedDesktop_mergesUserSkillsWithSelectedAndChecksMatchingItems', async () => {
      setApiStore({ userSkills: { Python: true, Go: true } });
      const { result, actions } = await renderLoaded(undefined, { skillName: { Rust: true } });

      act(() => {
        result.current.updateFilters({ ...MY_SKILLS, checked: true });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ skillName: 'Python,Go,Rust' });
      expect(actions()).toEqual([{ type: 'SET_SKILL_NAME', payload: { Python: true, Go: true, Rust: true } }]);
      const list = result.current.filterState.skillName.list;
      expect(list.map((i: any) => [i.label, Boolean(i.checked)])).toEqual([
        ['My Skills', true],
        ['JavaScript', false],
        ['Go', true],
      ]);
    });

    it('updateFilters_mySkillsCheckedMobile_usesOnlyUserSkillsAndSkipsDispatch', async () => {
      useDeviceTypeContextMock().mockReturnValue({ isDesktop: false });
      setApiStore({ userSkills: { Python: true, Go: true } });
      const { result, actions } = await renderLoaded(undefined, { skillName: { Rust: true } });

      act(() => {
        result.current.updateFilters({ ...MY_SKILLS, checked: true });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ skillName: 'Python,Go' });
      expect(actions()).toEqual([]);
    });

    it('updateFilters_mySkillsUnchecked_removesUserSkillsFromSelectedSkills', async () => {
      setApiStore({ userSkills: { Python: true, Go: true } });
      mockGetFilters.mockImplementation(async () => {
        const state = buildFilterState();
        state.skillName.list[0].checked = true;
        state.skillName.list[2].checked = true;
        return state;
      });
      const { result, actions } = await renderLoaded(undefined, { skillName: { Rust: true, Python: true } });

      act(() => {
        result.current.updateFilters({ ...MY_SKILLS, checked: false });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ skillName: 'Rust' });
      expect(actions()).toEqual([{ type: 'SET_SKILL_NAME', payload: { Rust: true } }]);
      const list = result.current.filterState.skillName.list;
      expect(list.map((i: any) => [i.label, Boolean(i.checked)])).toEqual([
        ['My Skills', false],
        ['JavaScript', false],
        ['Go', false],
      ]);
    });

    it('updateFilters_mySkillsUncheckedMobile_updatesUrlWithoutDispatch', async () => {
      useDeviceTypeContextMock().mockReturnValue({ isDesktop: false });
      setApiStore({ userSkills: { Python: true } });
      const { result, actions } = await renderLoaded(undefined, { skillName: { Rust: true } });

      act(() => {
        result.current.updateFilters({ ...MY_SKILLS, checked: false });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ skillName: 'Rust' });
      expect(actions()).toEqual([]);
    });

    it('updateFilters_mySkillsCheckedWithBookmarksEnabled_clearsBookmarksOnce', async () => {
      mockIsBookmarksEnabled.mockReturnValue(true);
      const { result } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ ...MY_SKILLS, checked: true });
      });

      expect(mockUpdateURLParams.mock.calls.filter(c => 'bookmarks' in (c[0] as any))).toEqual([[{ bookmarks: '' }]]);
    });

    it('updateFilters_mySkillsUncheckedWithBookmarksEnabled_keepsBookmarks', async () => {
      mockIsBookmarksEnabled.mockReturnValue(true);
      const { result } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ ...MY_SKILLS, checked: false });
      });

      expect(mockUpdateURLParams.mock.calls.filter(c => 'bookmarks' in (c[0] as any))).toEqual([]);
    });

    it('updateFilters_mySkillsLabel_doesNotRunGenericToggleOrBookmarkClear', async () => {
      mockIsBookmarksEnabled.mockReturnValue(true);
      const { result } = await renderLoaded();

      act(() => {
        result.current.updateFilters({ ...MY_SKILLS, checked: false });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledTimes(1);
      expect(mockUpdateURLParams).toHaveBeenCalledWith({ skillName: '' });
    });
  });

  describe('updatePriceRangeFilter', () => {
    it('updatePriceRangeFilter_withNonZeroRange_setsRangePayloadAndListValues', async () => {
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updatePriceRangeFilter({
          filterType: 'price',
          label: 'price',
          data: { start: 10, end: 100 },
        });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ price: '10-100' });
      expect(actions()).toEqual([{ type: 'SET_PRICE', payload: '10-100' }]);
      expect(result.current.filterState.price.list.map((i: any) => i.value)).toEqual([10, 100]);
    });

    it('updatePriceRangeFilter_onlyStartZero_keepsRangePayload', async () => {
      const { result } = await renderLoaded();

      act(() => {
        result.current.updatePriceRangeFilter({ filterType: 'price', label: 'price', data: { start: 0, end: 100 } });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ price: '0-100' });
    });

    it('updatePriceRangeFilter_zeroBothEnds_setsEmptyPayload', async () => {
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.updatePriceRangeFilter({
          filterType: 'price',
          label: 'price',
          data: { start: 0, end: 0 },
        });
      });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ price: '' });
      expect(actions()).toEqual([{ type: 'SET_PRICE', payload: '' }]);
    });
  });

  describe('resetFilters', () => {
    it('resetFilters_called_dispatchesClearAllFiltersThenDefaultFilters', async () => {
      (globalUtils.getDefaultFilterValues as jest.Mock).mockReturnValue({ loTypes: 'default' });
      const { result, actions } = await renderLoaded();

      act(() => { result.current.resetFilters(); });

      expect(actions()).toEqual([
        { type: 'CLEAR_ALL_FILTERS' },
        { type: 'UPDATE_ALL_FILTERS', payload: { loTypes: 'default' } },
      ]);
      expect(mockUpdateURLParams.mock.calls).toEqual([
        [{ loTypes: '' }],
        [{ skillName: '' }],
        [{ catalogs: '' }],
        [{ tagName: '' }],
        [{ price: '' }],
      ]);
    });

    it('resetFilters_withBookmarksEnabled_clearsBookmarksUrl', async () => {
      mockIsBookmarksEnabled.mockReturnValue(true);
      const { result } = await renderLoaded();

      act(() => { result.current.resetFilters(); });

      expect(mockUpdateURLParams.mock.calls[0]).toEqual([{ bookmarks: '' }]);
    });

    it('resetFilters_withFiltersToExclude_reappliesExcludedFilterAfterClearing', async () => {
      mockGetFilters.mockImplementation(async () => {
        const state = buildFilterState();
        state.loTypes.list[0].checked = true;
        return state;
      });
      const { result, actions } = await renderLoaded();

      act(() => {
        result.current.resetFilters([{ filterType: 'loTypes', label: 'Course', checked: true }]);
      });

      expect(actions().map(a => a.type)).toEqual(['CLEAR_ALL_FILTERS', 'UPDATE_ALL_FILTERS', 'SET_LO_TYPES']);
      expect(actions()[2].payload).toBe('course');
      expect(mockUpdateURLParams).toHaveBeenLastCalledWith({ loTypes: 'course' });
    });

    it('resetFilters_withoutFiltersToExclude_doesNotReapplyAnyFilter', async () => {
      const { result, actions } = await renderLoaded();

      act(() => { result.current.resetFilters([]); });

      expect(actions().map(a => a.type)).toEqual(['CLEAR_ALL_FILTERS', 'UPDATE_ALL_FILTERS']);
    });
  });

  describe('resetFilterList', () => {
    it('resetFilterList_forFilterType_clearsUrlParamAndUnchecksItems', async () => {
      mockGetFilters.mockImplementation(async () => {
        const state = buildFilterState();
        state.loTypes.list[0].checked = true;
        return state;
      });
      const { result } = await renderLoaded();

      act(() => { result.current.resetFilterList('loTypes'); });

      expect(mockUpdateURLParams).toHaveBeenCalledWith({ loTypes: '' });
      expect(result.current.filterState.loTypes.list[0].checked).toBe(false);
    });
  });

  describe('searchFilters', () => {
    it('searchFilters_queryLessThan3Chars_doesNotCallApiOrChangeState', async () => {
      const { result } = await renderLoaded();
      const before = result.current.filterState;

      await act(async () => {
        result.current.searchFilters('ab', 'skillName');
      });

      expect(mockGetSearchFilterList).not.toHaveBeenCalled();
      expect(result.current.filterState).toBe(before);
    });

    it('searchFilters_validQueryDesktop_passesStoreSelectionsAndStoresResultList', async () => {
      setApiStore({ skillName: { Python: true } });
      const found = [{ value: 'JavaScript', label: 'JavaScript', checked: false }];
      mockGetSearchFilterList.mockResolvedValue(found as any);
      const { result } = await renderLoaded();

      await act(async () => {
        await result.current.searchFilters('Jav', 'skillName');
      });

      expect(mockGetSearchFilterList).toHaveBeenCalledWith('Jav', 'skillName', { Python: true });
      expect(result.current.filterState.skillName.isLoading).toBe(false);
      expect(result.current.filterState.skillName.list).toEqual(found);
    });

    it('searchFilters_validQueryMobile_passesMobileSelections', async () => {
      useDeviceTypeContextMock().mockReturnValue({ isDesktop: false });
      setApiStore({ skillName: { FromStore: true } });
      mockGetSelectedOptionsForMobile.mockReturnValue({ Mobile: true });
      const { result } = await renderLoaded();

      await act(async () => {
        await result.current.searchFilters('Jav', 'skillName');
      });

      expect(mockGetSearchFilterList).toHaveBeenCalledWith('Jav', 'skillName', { Mobile: true });
    });

    it('searchFilters_emptyQuery_rebuildsListFromAllOptionsWithoutSearchApi', async () => {
      mockGetALMAttribute.mockImplementation(((key: string) => (key === 'skillName' ? ['A', 'B'] : undefined)) as any);
      setApiStore({ skillName: { B: true } });
      const { result } = await renderLoaded();

      await act(async () => {
        await result.current.searchFilters('', 'skillName');
      });

      expect(mockGetSearchFilterList).not.toHaveBeenCalled();
      expect(result.current.filterState.skillName.list).toEqual([
        { value: '', label: 'My Skills', checked: false },
        { value: 'A', label: 'A', checked: false },
        { value: 'B', label: 'B', checked: true },
      ]);
    });
  });

  describe('clearFilterSearch', () => {
    const run = async (result: any, type: string) => {
      await act(async () => {
        await result.current.clearFilterSearch(type);
      });
    };

    it('clearFilterSearch_apiInFlight_marksFilterLoadingWithItsType', async () => {
      mockRestGet.mockReturnValue(new Promise(() => {}) as any);
      const { result } = await renderLoaded();

      act(() => { result.current.clearFilterSearch('tagName'); });

      expect(result.current.filterState.tagName).toEqual(
        expect.objectContaining({ isLoading: true, filterType: 'tagName' })
      );
    });

    it('clearFilterSearch_guestWithWindowOptions_buildsListFromWindowWithoutMySkillsOrApi', async () => {
      setLoggedIn(false);
      mockGetALMAttribute.mockImplementation(((key: string) => (key === 'skillName' ? ['A', 'B'] : undefined)) as any);
      setApiStore({ skillName: { A: true } });
      const { result } = await renderLoaded();

      await run(result, 'skillName');

      expect(mockRestGet).not.toHaveBeenCalled();
      expect(result.current.filterState.skillName.isLoading).toBe(false);
      expect(result.current.filterState.skillName.list).toEqual([
        { value: 'A', label: 'A', checked: true },
        { value: 'B', label: 'B', checked: false },
      ]);
    });

    it('clearFilterSearch_guestWithoutWindowOptions_returnsEmptyListWithoutApi', async () => {
      setLoggedIn(false);
      const { result } = await renderLoaded();

      await run(result, 'tagName');

      expect(mockRestGet).not.toHaveBeenCalled();
      expect(result.current.filterState.tagName.list).toEqual([]);
    });

    it('clearFilterSearch_loggedInWithWindowOptions_prependsMySkillsAndSkipsApi', async () => {
      mockGetALMAttribute.mockImplementation(((key: string) => (key === 'skillName' ? ['A'] : undefined)) as any);
      const { result } = await renderLoaded();

      await run(result, 'skillName');

      expect(mockRestGet).not.toHaveBeenCalled();
      expect(result.current.filterState.skillName.list).toEqual([
        { value: '', label: 'My Skills', checked: false },
        { value: 'A', label: 'A', checked: false },
      ]);
    });

    it('clearFilterSearch_windowOptionsOnMobile_checksItemsFromMobileSelections', async () => {
      useDeviceTypeContextMock().mockReturnValue({ isDesktop: false });
      setApiStore({ tagName: { A: true } });
      mockGetSelectedOptionsForMobile.mockReturnValue({ B: true });
      mockGetALMAttribute.mockImplementation(((key: string) => (key === 'tagName' ? ['A', 'B'] : undefined)) as any);
      const { result } = await renderLoaded();

      await run(result, 'tagName');

      expect(mockGetSelectedOptionsForMobile).toHaveBeenCalledWith('tagName');
      expect(result.current.filterState.tagName.list).toEqual([
        { value: 'A', label: 'A', checked: false },
        { value: 'B', label: 'B', checked: true },
      ]);
    });

    it('clearFilterSearch_catalogsFromApi_fetchesCatalogsEndpointAndBuildsIdNameList', async () => {
      mockRestGet.mockResolvedValue({ catalogList: [{ id: 'c1', name: 'Cat One', extra: 1 }, { id: 'c2', name: 'Cat Two' }] } as any);
      setApiStore({ catalogs: 'c1' });
      const { result } = await renderLoaded();

      await run(result, 'catalogs');

      expect(mockRestGet).toHaveBeenCalledTimes(1);
      expect(mockRestGet).toHaveBeenCalledWith({ url: 'https://api.example.com/catalogs?page[limit]=100' });
      expect(result.current.filterState.catalogs.list).toEqual([
        { value: 'c1', label: 'Cat One', checked: true },
        { value: 'c2', label: 'Cat Two', checked: false },
      ]);
    });

    it('clearFilterSearch_catalogsResponseWithoutCatalogList_returnsEmptyList', async () => {
      mockRestGet.mockResolvedValue({} as any);
      const { result } = await renderLoaded();

      await run(result, 'catalogs');

      expect(result.current.filterState.catalogs.list).toEqual([]);
    });

    it('clearFilterSearch_nonCatalogFromApi_fetchesDataEndpointAndBuildsNameList', async () => {
      const response = { data: 'raw' };
      mockRestGet.mockResolvedValue(response as any);
      (catalogUtils.getFilterNames as jest.Mock).mockReturnValue(['t1', 't2']);
      setApiStore({ tagName: { t1: true } });
      const { result } = await renderLoaded();

      await run(result, 'tagName');

      expect(mockRestGet).toHaveBeenCalledWith({ url: 'https://api.example.com/data?filter.tagName=true&page[limit]=100' });
      expect(catalogUtils.getFilterNames).toHaveBeenCalledWith(response);
      expect(result.current.filterState.tagName.list).toEqual([
        { value: 't1', label: 't1', checked: true },
        { value: 't2', label: 't2', checked: false },
      ]);
    });

    it('clearFilterSearch_nonCatalogApiReturnsNoNames_returnsEmptyList', async () => {
      mockRestGet.mockResolvedValue({} as any);
      (catalogUtils.getFilterNames as jest.Mock).mockReturnValue(null);
      const { result } = await renderLoaded();

      await run(result, 'tagName');

      expect(result.current.filterState.tagName.list).toEqual([]);
    });

    it('clearFilterSearch_skillNameFromApiLoggedIn_prependsMySkillsEntry', async () => {
      mockRestGet.mockResolvedValue({} as any);
      (catalogUtils.getFilterNames as jest.Mock).mockReturnValue(['A']);
      const { result } = await renderLoaded();

      await run(result, 'skillName');

      expect(mockRestGet).toHaveBeenCalledWith({ url: 'https://api.example.com/data?filter.skillName=true&page[limit]=100' });
      expect(result.current.filterState.skillName.list).toEqual([
        { value: '', label: 'My Skills', checked: false },
        { value: 'A', label: 'A', checked: false },
      ]);
    });
  });
});
