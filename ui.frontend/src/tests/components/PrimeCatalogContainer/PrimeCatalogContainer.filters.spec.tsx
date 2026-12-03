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
jest.mock('@contextProviders/userContextProvider', () => ({
  UserContextProvider: ({ children }: any) => children,
  useUserContext: jest.fn(),
}));

jest.mock('../../../index', () => ({
  reducer: jest.fn((state = {}) => state),
}));

jest.mock('@hooks/catalog/useCatalog', () => ({
  useCatalog: jest.fn(),
}));

jest.mock('@hooks/useJobAids', () => ({
  useJobAids: jest.fn(),
}));

jest.mock('@components/Catalog/PrimeCatalogFilters', () => ({
  PrimeCatalogFilters: () => <div data-testid="catalog-filters" />,
}));

jest.mock('@components/Catalog/PrimeCatalogSearch/PrimeCatalogSearch', () => ({
  __esModule: true,
  default: () => <div data-testid="catalog-search" />,
}));

jest.mock('@components/Catalog/PrimeTrainingsContainer', () => ({
  PrimeTrainingsContainer: () => <div data-testid="trainings-container" />,
}));

jest.mock('@components/Catalog/PrimeCatalogFilters/PrimeSelectedFiltersList', () => ({
  __esModule: true,
  default: (p: any) => <div data-testid="selected-filters-list">{JSON.stringify(p.selectedFilters)}</div>,
}));

jest.mock('@components/Common/ALMLoader', () => ({
  ALMLoader: () => <div data-testid="alm-loader" />,
}));

jest.mock('@components/ALMGoToTop', () => ({
  ALMGoToTop: () => null,
}));

jest.mock('@components/Common/ALMErrorBoundary', () => ({
  ALMErrorBoundary: ({ children }: any) => <>{children}</>,
}));

jest.mock('@components/Common/ALMCustomPicker', () => ({
  ALMCustomPicker: (p: any) => (
    <button data-testid="custom-picker" onClick={() => p.onOptionSelected('date')}>
      pick
    </button>
  ),
}));

jest.mock('@components/ALMDialog', () => ({
  ALMDialog: ({ children }: any) => <div data-testid="alm-dialog">{children}</div>,
  ALMDialogHeader: ({ children }: any) => <div>{children}</div>,
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn(),
  GetTranslationReplaced: jest.fn(),
  GetTranslationsReplaced: jest.fn(),
  isTranslated: jest.fn(),
}));

jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getALMObject: jest.fn(),
  getALMUser: jest.fn(),
  getQueryParamsFromUrl: jest.fn(),
  getSelectedOptionsForMobile: jest.fn(),
  setTrainingsLayout: jest.fn(),
  updateURLParams: jest.fn(),
  GetPrimeEmitEventLinks: jest.fn(() => []),
  getWindowObject: () => globalThis,
  canShowExternalLearning: jest.fn(() => false),
}));

jest.mock('../../../almLib/utils/icons/CloseSvg', () => ({ CLOSE_SVG: () => <svg data-testid="close-icon" /> }));
jest.mock('../../../almLib/utils/icons/ExternalLearningIcon', () => ({
  EXTERNAL_LEARNING_ICON: () => <svg data-testid="external-learning-icon" />,
}));

jest.mock('@utils/catalog', () => ({
  getInitialView: jest.fn(),
  splitStringIntoArray: jest.fn(),
  debounce: (fn: Function) => fn,
  isMyLearningPage: jest.fn(() => false),
}));

jest.mock('@utils/filters', () => ({
  getFilterLabel: jest.fn(),
}));

jest.mock('@utils/sort', () => ({
  getAvailableSortOptions: jest.fn(),
}));

jest.mock('../../../almLib/store', () => ({
  updateSortOrder: jest.fn((s: string) => ({ type: 'UPDATE_SORT_ORDER', payload: s })),
}));

jest.mock('@almStore/actions/search/actions', () => ({
  closeSuggestionsList: jest.fn(() => ({ type: 'CLOSE_SUGGESTIONS_LIST' })),
}));

import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import PrimeCatalogContainer from '@components/Catalog/PrimeCatalogContainer/PrimeCatalogContainer';
import { useUserContext } from '@contextProviders/userContextProvider';
import { useCatalog } from '@hooks/catalog/useCatalog';
import { useJobAids } from '@hooks/useJobAids';
import { GetTranslation, GetTranslationReplaced, isTranslated } from '@utils/translationService';
import {
  getALMConfig,
  getALMObject,
  getQueryParamsFromUrl,
  getSelectedOptionsForMobile,
  updateURLParams,
} from '@utils/global';
import { getInitialView, splitStringIntoArray } from '@utils/catalog';
import { getAvailableSortOptions } from '@utils/sort';
import { updateSortOrder } from '../../../almLib/store';
import { getFilterLabel } from '@utils/filters';
import { DeviceTypeProvider } from '@contextProviders/DeviceContextProvider';
import { DialogProvider } from '@contextProviders/ALMDialogContextProvider';
import { withProviders } from '../../common/hoc';
import store from '../../../store/APIStore';

const mockUseUserContext = useUserContext as jest.MockedFunction<typeof useUserContext>;
const mockUseCatalog = useCatalog as jest.MockedFunction<typeof useCatalog>;
const mockUseJobAids = useJobAids as jest.MockedFunction<typeof useJobAids>;
const mockGetALMConfig = getALMConfig as jest.MockedFunction<typeof getALMConfig>;
const mockGetALMObject = getALMObject as jest.MockedFunction<typeof getALMObject>;
const mockGetQueryParamsFromUrl = getQueryParamsFromUrl as jest.MockedFunction<typeof getQueryParamsFromUrl>;
const mockGetSelectedOptionsForMobile = getSelectedOptionsForMobile as jest.Mock;
const mockGetFilterLabel = getFilterLabel as jest.Mock;

const mockUser = { id: 'user123', account: { id: 'account123', viewType: 'LIST_VIEW' } } as any;

const baseCatalogReturn = {
  hydrateSelectedCatalogs: () => undefined,
  trainings: [],
  query: '',
  filterState: {},
  catalogAttributes: { showFilters: 'true', showSearch: 'true' },
  isLoading: false,
  hasMoreItems: false,
  metaData: {},
};

const renderCatalog = (device: 'desktop' | 'mobile' = 'desktop') => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: device === 'desktop' ? 1200 : 400,
  });
  const Comp = () => (
    <DeviceTypeProvider>
      <DialogProvider>
        <PrimeCatalogContainer heading="H" description="D" guest={false} signUpURL="" almDomain="x" />
      </DialogProvider>
    </DeviceTypeProvider>
  );
  return render(withProviders(Comp, {}));
};

const setParams = (params: any) => mockGetQueryParamsFromUrl.mockImplementation(() => ({ ...params }) as any);

const setCatalog = (filterState: any) =>
  mockUseCatalog.mockReturnValue({ ...baseCatalogReturn, filterState } as any);

const setStore = (catalog: any) =>
  jest.spyOn(store, 'getState').mockReturnValue({
    catalog: { sort: 'name', filterState: {}, selectedCatalogs: {}, ...catalog },
  } as any);

let mockDispatch: jest.Mock;

const sortDispatches = () => (mockDispatch.mock.calls as any[]).map(c => c[0]).filter(a => a?.type === 'UPDATE_SORT_ORDER').map(a => a.payload);

const chips = () => JSON.parse(screen.getByTestId('selected-filters-list').textContent || '[]');

beforeAll(() => {
  if (!(global as any).CSS?.escape) {
    (global as any).CSS = { ...(global as any).CSS, escape: (v: string) => v };
  }
});

describe('PrimeCatalogContainer filter chips, sort selection and job-aid param', () => {
  let launchJobAid: jest.Mock;

  beforeEach(() => {
    mockDispatch = jest.fn();
    launchJobAid = jest.fn();
    jest.spyOn(require('react-redux'), 'useDispatch').mockReturnValue(mockDispatch);
    (GetTranslation as jest.Mock).mockImplementation((key: string) => key);
    (GetTranslationReplaced as jest.Mock).mockImplementation((key: string, value: any) => `${key} ${value}`);
    (isTranslated as jest.Mock).mockReturnValue(true);
    mockGetALMConfig.mockReturnValue({ hideSearchInput: false, learnerMobileApp: false } as any);
    mockGetALMObject.mockReturnValue({ isPrimeUserLoggedIn: jest.fn(() => false) } as any);
    setParams({});
    mockGetSelectedOptionsForMobile.mockReturnValue({});
    (getInitialView as jest.Mock).mockReturnValue('LIST_VIEW');
    (splitStringIntoArray as jest.Mock).mockImplementation(jest.requireActual('@utils/catalog').splitStringIntoArray);
    mockGetFilterLabel.mockImplementation((value: string) =>
      value ? { label: `L:${value}`, labelToShow: `T:${value}` } : { label: '', labelToShow: '' }
    );
    (getAvailableSortOptions as jest.Mock).mockReturnValue({
      availableSortOptions: [
        { id: 'name', name: 'Name' },
        { id: 'date', name: 'Date' },
      ],
      defaultOption: 'name',
    });
    (updateSortOrder as jest.Mock).mockImplementation((s: string) => ({ type: 'UPDATE_SORT_ORDER', payload: s }));
    setStore({});
    mockUseCatalog.mockReturnValue(baseCatalogReturn as any);
    mockUseJobAids.mockReturnValue({ launchJobAid } as any);
    mockUseUserContext.mockReturnValue({ user: mockUser, setUser: jest.fn() } as any);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('getSelectedFilters: canSearch filters (skill / tag)', () => {
    const filterState = { skillName: { type: 'skillName', canSearch: true } };

    it('desktop builds one chip per truthy store entry and skips falsy values', () => {
      setParams({ skillName: 'React,Vue' });
      setCatalog(filterState);
      setStore({ filterState: { skillName: { React: true, Vue: false, Angular: true, '': true } } });
      renderCatalog('desktop');
      expect(chips()).toEqual([
        { labelToShow: 'React', label: 'React', filterType: 'skillName', checked: true },
        { labelToShow: 'Angular', label: 'Angular', filterType: 'skillName', checked: true },
      ]);
      expect(mockGetSelectedOptionsForMobile).not.toHaveBeenCalled();
    });

    it('mobile merges URL-selected options for skillName into the badge count', () => {
      setParams({ skillName: 'x' });
      setCatalog(filterState);
      setStore({ filterState: { skillName: { React: true } } });
      mockGetSelectedOptionsForMobile.mockReturnValue({ Vue: true, Svelte: true });
      renderCatalog('mobile');
      expect(mockGetSelectedOptionsForMobile).toHaveBeenCalledWith('skillName');
      expect(screen.getByText('3')).toHaveClass('filterCount');
    });

    it('mobile asks for tagName options for any non-skill canSearch filter', () => {
      setParams({ tagName: 'x' });
      setCatalog({ tagName: { type: 'tagName', canSearch: true } });
      setStore({ filterState: { tagName: {} } });
      mockGetSelectedOptionsForMobile.mockReturnValue({ a: true });
      renderCatalog('mobile');
      expect(mockGetSelectedOptionsForMobile).toHaveBeenCalledWith('tagName');
      expect(screen.getByText('1')).toHaveClass('filterCount');
    });

    it('does not show the badge when nothing is selected', () => {
      setParams({ skillName: 'x' });
      setCatalog(filterState);
      setStore({ filterState: { skillName: { React: false } } });
      const { container } = renderCatalog('mobile');
      expect(container.querySelector('.filterCount')).toBeNull();
    });
  });

  describe('getSelectedFilters: catalogs', () => {
    const filterState = { catalogs: { type: 'catalogs', canSearch: true } };
    const selectedCatalogs = { c1: { id: 'c1', name: 'Alpha' }, c2: { id: 'c2' } };

    it('desktop resolves persisted names from the store CSV, falls back to id, skips unknown ids', () => {
      setParams({ catalogs: 'c1,c2,c3' });
      setCatalog(filterState);
      setStore({ filterState: { catalogs: 'c1,c2,c3' }, selectedCatalogs });
      renderCatalog('desktop');
      expect(chips()).toEqual([
        { checked: true, filterType: 'catalogs', labelToShow: 'Alpha', label: 'Alpha', data: { id: 'c1' } },
        { checked: true, filterType: 'catalogs', labelToShow: 'c2', label: 'c2', data: { id: 'c2' } },
      ]);
      expect(mockGetSelectedOptionsForMobile).not.toHaveBeenCalled();
    });

    it('desktop with an empty catalogs CSV yields no chips even if a blank id is persisted', () => {
      setParams({ catalogs: 'c1' });
      setCatalog(filterState);
      setStore({ filterState: { catalogs: '' }, selectedCatalogs: { '': { id: '', name: 'Ghost' } } });
      renderCatalog('desktop');
      expect(chips()).toEqual([]);
    });

    it('desktop with no catalogs CSV yields no chips', () => {
      setParams({ catalogs: 'c1' });
      setCatalog(filterState);
      setStore({ filterState: { catalogs: '' }, selectedCatalogs });
      renderCatalog('desktop');
      expect(chips()).toEqual([]);
    });

    it('mobile derives ids from getSelectedOptionsForMobile(catalogs) instead of the store', () => {
      setParams({ catalogs: 'c1' });
      setCatalog(filterState);
      setStore({ filterState: { catalogs: 'c2' }, selectedCatalogs });
      mockGetSelectedOptionsForMobile.mockReturnValue({ c1: true });
      renderCatalog('mobile');
      expect(mockGetSelectedOptionsForMobile).toHaveBeenCalledWith('catalogs');
      expect(screen.getByText('1')).toHaveClass('filterCount');
    });
  });

  describe('getSelectedFilters: price range', () => {
    const filterState = { priceRange: { type: 'priceRange' } };

    it('builds a chip with start/end parsed from the "a-b" param', () => {
      setParams({ priceRange: '10-50' });
      mockGetFilterLabel.mockReturnValue({ label: '$10-$50', labelToShow: '10 to 50' });
      setCatalog(filterState);
      renderCatalog('desktop');
      expect(mockGetFilterLabel).toHaveBeenCalledWith('10-50', filterState.priceRange);
      expect(chips()).toEqual([
        {
          checked: true,
          filterType: 'priceRange',
          labelToShow: '10 to 50',
          label: '$10-$50',
          data: { start: '10', end: '50' },
        },
      ]);
    });

    it('skips the chip when the resolved label and labelToShow are both empty', () => {
      setParams({ priceRange: '10-50' });
      mockGetFilterLabel.mockReturnValue({ label: '', labelToShow: '' });
      setCatalog(filterState);
      renderCatalog('desktop');
      expect(chips()).toEqual([]);
    });

    it('keeps the chip when only labelToShow is present', () => {
      setParams({ priceRange: '1-2' });
      mockGetFilterLabel.mockReturnValue({ label: '', labelToShow: 'shown' });
      setCatalog(filterState);
      renderCatalog('desktop');
      expect(chips()).toHaveLength(1);
    });

    it('keeps the chip when only label is present', () => {
      setParams({ priceRange: '1-2' });
      mockGetFilterLabel.mockReturnValue({ label: 'only', labelToShow: '' });
      setCatalog(filterState);
      renderCatalog('desktop');
      expect(chips()).toHaveLength(1);
    });
  });

  describe('getSelectedFilters: generic filters', () => {
    it('builds one chip per CSV value using labelToShow for static filters', () => {
      setParams({ roles: 'a,b' });
      const roles = { type: 'roles' };
      setCatalog({ roles });
      renderCatalog('desktop');
      expect(mockGetFilterLabel).toHaveBeenCalledWith('a', roles);
      expect(mockGetFilterLabel).toHaveBeenCalledWith('b', roles);
      expect(chips()).toEqual([
        { checked: true, filterType: 'roles', labelToShow: 'T:a', label: 'L:a' },
        { checked: true, filterType: 'roles', labelToShow: 'T:b', label: 'L:b' },
      ]);
    });

    it('uses the raw label as labelToShow for dynamic-list filters', () => {
      setParams({ products: 'p' });
      setCatalog({ products: { type: 'products', isListDynamic: true } });
      renderCatalog('desktop');
      expect(chips()).toEqual([{ checked: true, filterType: 'products', labelToShow: 'L:p', label: 'L:p' }]);
    });

    it('skips values whose label and labelToShow are both empty', () => {
      setParams({ roles: 'a,b' });
      mockGetFilterLabel.mockImplementation((v: string) =>
        v === 'a' ? { label: '', labelToShow: '' } : { label: 'LB', labelToShow: 'TB' }
      );
      setCatalog({ roles: { type: 'roles' } });
      renderCatalog('desktop');
      expect(chips()).toEqual([{ checked: true, filterType: 'roles', labelToShow: 'TB', label: 'LB' }]);
    });

    it('keeps the chip when only labelToShow is present', () => {
      setParams({ roles: 'a' });
      mockGetFilterLabel.mockReturnValue({ label: '', labelToShow: 'shown' });
      setCatalog({ roles: { type: 'roles' } });
      renderCatalog('desktop');
      expect(chips()).toEqual([{ checked: true, filterType: 'roles', labelToShow: 'shown', label: '' }]);
    });

    it('keeps the chip when only label is present', () => {
      setParams({ roles: 'a' });
      mockGetFilterLabel.mockReturnValue({ label: 'only', labelToShow: '' });
      setCatalog({ roles: { type: 'roles' } });
      renderCatalog('desktop');
      expect(chips()).toEqual([{ checked: true, filterType: 'roles', labelToShow: '', label: 'only' }]);
    });

    it('ignores inherited Object.prototype names used as query params', () => {
      setParams({ constructor: 'a', toString: 'b', roles: 'r' });
      setCatalog({ roles: { type: 'roles' } });
      renderCatalog('desktop');
      expect(chips().map((c: any) => c.filterType)).toEqual(['roles']);
    });

    it('yields no chips for an empty param value', () => {
      setParams({ roles: '' });
      setCatalog({ roles: { type: 'roles' } });
      renderCatalog('desktop');
      expect(chips()).toEqual([]);
    });

    it('ignores query params that are not filter-state keys', () => {
      setParams({ q: 'x', roles: 'a' });
      setCatalog({ roles: { type: 'roles' } });
      renderCatalog('desktop');
      expect(chips().map((c: any) => c.filterType)).toEqual(['roles']);
    });

    it('ignores filter-state keys whose entry is falsy', () => {
      setParams({ roles: 'a', levels: 'l' });
      setCatalog({ roles: null, levels: { type: 'levels' } });
      renderCatalog('desktop');
      expect(chips().map((c: any) => c.filterType)).toEqual(['levels']);
    });
  });

  describe('job-aid query param', () => {
    const fire = () => document.dispatchEvent(new Event('ALM_TRAININGS_LOADED'));

    it('launches the job aid once when trainings load, then stops listening', () => {
      setParams({ jobAidId: '42' });
      mockGetALMObject.mockReturnValue({ isPrimeUserLoggedIn: jest.fn(() => true) } as any);
      renderCatalog();
      expect(launchJobAid).not.toHaveBeenCalled();
      fire();
      expect(launchJobAid).toHaveBeenCalledTimes(1);
      expect(launchJobAid).toHaveBeenCalledWith('jobAid:42');
      fire();
      expect(launchJobAid).toHaveBeenCalledTimes(1);
    });

    it('does not listen when the user is not logged in', () => {
      setParams({ jobAidId: '42' });
      renderCatalog();
      fire();
      expect(launchJobAid).not.toHaveBeenCalled();
    });

    it('does not listen when the jobAidId param is absent', () => {
      mockGetALMObject.mockReturnValue({ isPrimeUserLoggedIn: jest.fn(() => true) } as any);
      renderCatalog();
      fire();
      expect(launchJobAid).not.toHaveBeenCalled();
    });
  });

  describe('sort selection', () => {
    it('desktop picker selection dispatches the sort order and updates the URL', () => {
      renderCatalog('desktop');
      mockDispatch.mockClear();
      userEvent.click(screen.getByTestId('custom-picker'));
      expect(sortDispatches()).toEqual(['date']);
      expect(mockDispatch).toHaveBeenCalledWith({ type: 'UPDATE_SORT_ORDER', payload: 'date' });
      expect(updateURLParams).toHaveBeenCalledWith({ sort: 'date' });
    });

    const openSortDialog = () => {
      const ctx = { openDialog: jest.fn(), closeDialog: jest.fn(), isOpen: (id: string) => id === 'alm-sort-dialog' };
      jest.spyOn(require('@contextProviders/ALMDialogContextProvider'), 'useDialog').mockReturnValue(ctx);
      return ctx;
    };

    it('mobile ListBox selection dispatches, updates the URL and closes the dialog', () => {
      const ctx = openSortDialog();
      renderCatalog('mobile');
      mockDispatch.mockClear();
      userEvent.click(screen.getByRole('option', { name: 'Date' }));
      expect(mockDispatch).toHaveBeenCalledWith({ type: 'UPDATE_SORT_ORDER', payload: 'date' });
      expect(updateURLParams).toHaveBeenCalledWith({ sort: 'date' });
      expect(ctx.closeDialog).toHaveBeenCalledWith('alm-sort-dialog');
    });

    it('mobile ListBox deselection only closes the dialog (no dispatch, no URL update)', () => {
      const ctx = openSortDialog();
      renderCatalog('mobile');
      mockDispatch.mockClear();
      userEvent.click(screen.getByRole('option', { name: 'Name' }));
      expect(ctx.closeDialog).toHaveBeenCalledWith('alm-sort-dialog');
      expect(mockDispatch).not.toHaveBeenCalled();
      expect(updateURLParams).not.toHaveBeenCalled();
    });
  });
});
