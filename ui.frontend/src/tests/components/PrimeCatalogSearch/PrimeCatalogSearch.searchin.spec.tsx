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
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import PrimeCatalogSearch from '@components/Catalog/PrimeCatalogSearch/PrimeCatalogSearch';
import * as globalUtils from '@utils/global';
import * as searchActions from '@almStore/actions/search/actions';
import * as translationService from '@utils/translationService';
import { withProviders } from '../../common/hoc';
import '@testing-library/jest-dom/extend-expect';

jest.mock('../../../index', () => ({
  reducer: jest.fn((state = {}) => state),
}));

import store from '../../../store/APIStore';

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn((key: string) => key),
}));

jest.mock('@utils/global', () => ({
  getALMObject: jest.fn(),
  getALMConfig: jest.fn(() => ({
    primeApiURL: 'https://test.api.com',
    graphqlProxyPath: 'https://test.graphql.com',
  })),
}));

jest.mock('@utils/catalog', () => ({
  debounce: (fn: any) => fn,
}));

jest.mock('../../../almLib/utils/icons/SearchIconSvg', () => ({
  SEARCH_ICON_SVG: () => require('react').createElement('svg', { 'data-testid': 'search-icon' }),
}));

jest.mock('@utils/constants', () => ({
  POPULAR_SUGGESTIONS: 'POPULAR_SUGGESTIONS',
  USERS_SUGGESTIONS: 'USERS_SUGGESTIONS',
}));

jest.mock('@almStore/actions/search/actions', () => ({
  closeSuggestionsList: jest.fn(() => ({ type: 'CLOSE_SUGGESTIONS_LIST' })),
  searchInput: jest.fn(value => ({ type: 'SEARCH_INPUT', payload: value })),
  showSuggestionsList: jest.fn(suggestions => ({ type: 'SHOW_SUGGESTIONS_LIST', payload: suggestions })),
}));

jest.mock('@almStore/reducers/catalog', () => ({
  defaultSearchInDropdownList: [
    { label: 'alm.catalog.searchIn.title', value: 'title', checked: true },
    { label: 'alm.catalog.searchIn.description', value: 'description', checked: false },
  ],
}));

const INPUT_PLACEHOLDER = 'Enter text and press enter';

const defaultProps = {
  query: '',
  handleSearch: jest.fn(),
  getSearchSuggestions: jest.fn().mockResolvedValue({ userSearchHistory: [], popularSearches: [] }),
  updateSnippet: jest.fn(),
  autoCorrectMode: false,
};

describe('PrimeCatalogSearch', () => {
  let mockDispatch: jest.Mock;
  // Single spy instance per test — updated via mockReturnValue rather than re-spying
  let storeGetStateSpy: jest.SpyInstance;

  const setStoreState = (overrides: object = {}) => {
    storeGetStateSpy.mockReturnValue({
      search: {
        autocomplete: true,
        userSearchHistory: [],
        popularSearches: [],
        searchQuery: '',
        ...overrides,
      },
    } as any);
  };

  beforeEach(() => {
    mockDispatch = jest.fn();
    jest.spyOn(require('react-redux'), 'useDispatch').mockReturnValue(mockDispatch);

    // resetMocks:true clears jest.fn() implementations, so restore them here
    (translationService.GetTranslation as jest.Mock).mockImplementation((key: string) => key);
    (searchActions.closeSuggestionsList as jest.Mock).mockReturnValue({ type: 'CLOSE_SUGGESTIONS_LIST' });
    (searchActions.searchInput as jest.Mock).mockImplementation(v => ({ type: 'SEARCH_INPUT', payload: v }));
    (searchActions.showSuggestionsList as jest.Mock).mockImplementation(s => ({ type: 'SHOW_SUGGESTIONS_LIST', payload: s }));

    (globalUtils.getALMObject as jest.Mock).mockReturnValue({ isPrimeUserLoggedIn: () => true });

    // Create ONE spy per test; tests that need different state call setStoreState()
    storeGetStateSpy = jest.spyOn(store, 'getState').mockReturnValue({
      search: { autocomplete: true, userSearchHistory: [], popularSearches: [], searchQuery: '' },
    } as any);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const getInput = () => screen.getByPlaceholderText(INPUT_PLACEHOLDER) as HTMLInputElement;

  describe('Search In dropdown checkboxes', () => {
    const openDropdown = () => {
      setStoreState({ autocomplete: false });
      const utils = render(withProviders(PrimeCatalogSearch, defaultProps));
      fireEvent.click(utils.container.querySelector('button')!);
      return utils;
    };

    it('checkbox_uncheckedOptionToggled_callsUpdateSnippetWithTrueAndTheItem', () => {
      const updateSnippet = jest.fn();
      setStoreState({ autocomplete: false });
      const { container } = render(withProviders(PrimeCatalogSearch, { ...defaultProps, updateSnippet }));
      fireEvent.click(container.querySelector('button')!);

      userEvent.click(screen.getByRole('checkbox', { name: 'alm.catalog.searchIn.description' }));

      expect(updateSnippet).toHaveBeenCalledTimes(1);
      expect(updateSnippet).toHaveBeenCalledWith(true, {
        label: 'alm.catalog.searchIn.description',
        value: 'description',
        checked: false,
      });
    });

    it('checkbox_checkedOptionToggled_callsUpdateSnippetWithFalseAndTheItem', () => {
      const updateSnippet = jest.fn();
      setStoreState({ autocomplete: false });
      const { container } = render(withProviders(PrimeCatalogSearch, { ...defaultProps, updateSnippet }));
      fireEvent.click(container.querySelector('button')!);

      userEvent.click(screen.getByRole('checkbox', { name: 'alm.catalog.searchIn.title' }));

      expect(updateSnippet).toHaveBeenCalledTimes(1);
      expect(updateSnippet).toHaveBeenCalledWith(false, {
        label: 'alm.catalog.searchIn.title',
        value: 'title',
        checked: true,
      });
    });

    it('checkboxes_reflectEachItemsCheckedState', () => {
      openDropdown();
      expect(screen.getByRole('checkbox', { name: 'alm.catalog.searchIn.title' })).toBeChecked();
      expect(screen.getByRole('checkbox', { name: 'alm.catalog.searchIn.description' })).not.toBeChecked();
    });

    it('handleClickOutside_clickOutsideOpenFilterDropdown_closesIt', () => {
      openDropdown();
      expect(screen.getByText('alm.catalog.searchIn')).toBeInTheDocument();

      fireEvent.click(document.body);

      expect(screen.queryByText('alm.catalog.searchIn')).not.toBeInTheDocument();
    });

    it('handleClickOutside_clickInsideOpenFilterDropdown_keepsItOpen', () => {
      openDropdown();

      fireEvent.click(screen.getByText('alm.catalog.searchIn'));

      expect(screen.getByText('alm.catalog.searchIn')).toBeInTheDocument();
    });

    it('handleClickOutside_clickOutsideFilterDropdown_doesNotDispatchCloseSuggestions', () => {
      openDropdown();
      mockDispatch.mockClear();

      fireEvent.click(document.body);

      expect(mockDispatch).not.toHaveBeenCalledWith({ type: 'CLOSE_SUGGESTIONS_LIST' });
    });

    it('focusingTheSearchInput_closesTheFilterDropdown', () => {
      openDropdown();

      fireEvent.focusIn(getInput());

      expect(screen.queryByText('alm.catalog.searchIn')).not.toBeInTheDocument();
    });
  });
});
