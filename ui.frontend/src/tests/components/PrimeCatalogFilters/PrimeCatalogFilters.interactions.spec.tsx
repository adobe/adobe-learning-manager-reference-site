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
import userEvent from '@testing-library/user-event';
import PrimeCatalogFilters from '@components/Catalog/PrimeCatalogFilters/PrimeCatalogFilters';
import { FILTER, LEVELS } from '@utils/constants';
import * as globalUtils from '@utils/global';
import * as filterUtils from '@utils/filters';
import * as priceUtils from '@utils/price';
import * as catalogUtils from '@utils/catalog';
import * as translationService from '@utils/translationService';
import { DeviceTypeProvider } from '@contextProviders/DeviceContextProvider';
import { useDialog } from '@contextProviders/ALMDialogContextProvider';
import { withProviders } from '../../common/hoc';
import '@testing-library/jest-dom/extend-expect';

// Must mock the root reducer before importing the store to avoid initialization errors
jest.mock('../../../index', () => ({
  reducer: jest.fn((state = {}) => state),
}));

import store from '../../../store/APIStore';
import * as storeModule from '../../../almLib/store';

jest.mock('@components/Common/ALMLoader', () => {
  const React = require('react');
  return {
    ALMLoader: () => React.createElement('div', { 'data-testid': 'alm-loader' }, 'Loading...'),
  };
});

jest.mock('@components/Catalog/PrimeCatalogFilters/PrimeCatalogFilterListItem', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: (props: any) =>
      React.createElement(
        'div',
        { 'data-testid': `filter-list-item-${props.filter.type}` },
        `FilterListItem-${props.filter.type}`
      ),
  };
});

jest.mock('@components/Catalog/PrimeCatalogFilters/PrimeCatalogFiltersMobile', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: (props: any) =>
      React.createElement('div', { 'data-testid': 'mobile-filters' }, JSON.stringify(props.filterOrder)),
  };
});

jest.mock('@react-spectrum/slider', () => ({
  RangeSlider: (props: any) => {
    const React = require('react');
    return React.createElement(
      'div',
      { 'data-testid': 'range-slider', 'data-max': props.maxValue },
      React.createElement('span', { 'data-testid': 'range-value' }, JSON.stringify(props.value)),
      React.createElement('button', { 'data-testid': 'range-end', onClick: () => props.onChangeEnd({ start: 5, end: 6 }) }, 'end')
    );
  },
}));

jest.mock('@react-spectrum/numberfield', () => ({
  NumberField: (props: any) => {
    const React = require('react');
    const which = String(props['data-automationid']).includes('startprice') ? 'start' : 'end';
    return React.createElement('input', {
      'data-testid': `nf-${which}`,
      onChange: (e: any) => props.onChange(Number(e.target.value)),
      onKeyUp: props.onKeyUp,
    });
  },
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn((key: string) => key),
}));

jest.mock('@utils/global', () => ({
  getALMObject: jest.fn(),
  getQueryParamsFromUrl: jest.fn(),
  isBookmarksEnabled: jest.fn(),
  updateURLParams: jest.fn(),
  getALMConfig: jest.fn(() => ({
    primeApiURL: 'https://test.api.com',
    graphqlProxyPath: 'https://test.graphql.com',
    commerceURL: 'https://test.commerce.com',
  })),
}));

jest.mock('@utils/filters', () => ({
  canShowLevelsForProducts: jest.fn(),
  canShowLevelsForRoles: jest.fn(),
  canResetLevelsFilter: jest.fn(),
}));

jest.mock('@utils/price', () => ({
  canShowPriceFilter: jest.fn(),
}));

jest.mock('@utils/catalog', () => ({
  isAttributeEnabled: jest.fn(),
  debounce: jest.fn(fn => fn),
}));

jest.mock('../../../almLib/utils/icons/CatalogFiltersLoader', () => ({ CATALOG_FILTERS_LOADER: () =>
      require('react').createElement('div', { 'data-testid': 'catalog-filters-loader' }, 'Filter Loader') }));

jest.mock('../../../almLib/store', () => ({
  clearAllFilters: jest.fn(() => ({ type: 'CLEAR_ALL_FILTERS' })),
  clearLevelsFilter: jest.fn(() => ({ type: 'CLEAR_LEVELS_FILTER' })),
  updateShowFilterLists: jest.fn(() => ({ type: 'UPDATE_SHOW_FILTER_LISTS' })),
}));

// Mock DialogProvider as a passthrough; control useDialog per test. useOptionalDialog
// shares the same mock fn as useDialog so a test's mockReturnValue(...) on useDialog
// also covers the real (unmocked-here) ALMDialog's internal useOptionalDialog() call
// when PrimeCatalogFiltersMobile renders it.
jest.mock('@contextProviders/ALMDialogContextProvider', () => {
  const mockDialogHook = jest.fn();
  return {
    DialogProvider: ({ children }: any) => <>{children}</>,
    useDialog: mockDialogHook,
    useOptionalDialog: mockDialogHook,
  };
});

// --- Fixtures ---

const mockAccount = {
  prlCriteria: {
    enabled: true,
    products: { levelsEnabled: true },
    roles: { levelsEnabled: true },
  },
};

const mockFilterState = {
  loTypes: {
    type: FILTER.LO_TYPES,
    label: 'alm.catalog.filter.loType.label',
    list: [
      { value: 'course', label: 'Course', checked: false },
      { value: 'learningProgram', label: 'Learning Program', checked: false },
    ],
  },
  products: {
    type: FILTER.PRODUCTS,
    label: 'alm.catalog.filter.products.label',
    list: [{ value: 'product1', label: 'Product 1', checked: false }],
  },
  roles: {
    type: FILTER.ROLES,
    label: 'alm.catalog.filter.roles.label',
    list: [{ value: 'role1', label: 'Role 1', checked: false }],
  },
  levels: {
    type: FILTER.LEVELS,
    label: 'alm.catalog.filter.levels.label',
    list: [{ value: 'beginner', label: 'Beginner', checked: false }],
  },
  skillName: {
    type: FILTER.SKILL_NAME,
    label: 'alm.catalog.filter.skills.label',
    list: [{ value: 'skill1', label: 'Skill 1', checked: false }],
    canSearch: true,
  },
  tagName: {
    type: FILTER.TAG_NAME,
    label: 'alm.catalog.filter.tags.label',
    list: [{ value: 'tag1', label: 'Tag 1', checked: false }],
    canSearch: true,
  },
  catalogs: {
    type: FILTER.CATALOGS,
    label: 'alm.catalog.card.catalogs.label.plural',
    list: [{ value: 'catalog1', label: 'Catalog 1', checked: false }],
    canSearch: true,
  },
  learnerState: {
    type: FILTER.LEARNER_STATE,
    label: 'alm.catalog.filter.status.label',
    list: [{ value: 'enrolled', label: 'Enrolled', checked: false }],
  },
  duration: {
    type: FILTER.DURATION,
    label: 'alm.catalog.filter.duration.label',
    list: [{ value: '0-1800', label: 'Less than 30 min', checked: false }],
  },
  loFormat: {
    type: FILTER.LO_FORMAT,
    label: 'alm.catalog.filter.format.label',
    list: [{ value: 'Classroom', label: 'Classroom', checked: false }],
  },
  skillLevel: {
    type: FILTER.SKILL_LEVEL,
    label: 'alm.catalog.filter.skills.level.label',
    list: [{ value: '1', label: 'Beginner', checked: false }],
  },
  price: {
    type: FILTER.PRICE,
    label: 'alm.catalog.filter.price.label',
    list: [{ value: 'free', label: 'Free', checked: false }],
  },
  priceRange: {
    type: FILTER.PRICE_RANGE,
    label: 'alm.catalog.filter.priceRange.label',
    list: [
      { value: 0, label: '', checked: false },
      { value: 100, label: '', checked: false },
    ],
    maxPrice: 1000,
  },
  cities: {
    type: FILTER.CITIES,
    label: 'alm.catalog.filter.cities.label',
    list: [{ value: 'city1', label: 'City 1', checked: false }],
  },
  announcedGroups: {
    type: FILTER.ANNOUNCED_GROUPS,
    label: 'alm.catalog.filter.announcedGroups.label',
    list: [{ value: 'group1', label: 'Group 1', checked: false }],
  },
};

const mockCatalogAttributes = {
  [FILTER.LO_TYPES]: 'true',
  [FILTER.PRODUCTS]: 'true',
  [FILTER.ROLES]: 'true',
  [FILTER.LEVELS]: 'true',
  [FILTER.SKILL_NAME]: 'true',
  [FILTER.TAG_NAME]: 'true',
  [FILTER.CATALOGS]: 'true',
  [FILTER.LEARNER_STATE]: 'true',
  [FILTER.DURATION]: 'true',
  [FILTER.LO_FORMAT]: 'true',
  [FILTER.SKILL_LEVEL]: 'true',
  [FILTER.PRICE]: 'true',
  [FILTER.PRICE_RANGE]: 'true',
  [FILTER.CITIES]: 'true',
  [FILTER.ANNOUNCED_GROUPS]: 'true',
};

const defaultProps = {
  filterState: mockFilterState,
  updateFilters: jest.fn(),
  catalogAttributes: mockCatalogAttributes,
  updatePriceRangeFilter: jest.fn(),
  account: mockAccount,
  resetFilterList: jest.fn(),
  resetFilters: jest.fn(),
  areFiltersLoading: false,
  searchFilters: jest.fn(),
  clearFilterSearch: jest.fn(),
  updateFilterList: jest.fn(),
  getSelectedFilters: jest.fn(),
};

function renderWithDevice(props: any, windowWidth = 1200) {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: windowWidth,
  });
  const Wrapper: React.FC<any> = () => (
    <DeviceTypeProvider>
      <PrimeCatalogFilters {...props} />
    </DeviceTypeProvider>
  );
  return render(withProviders(Wrapper, {}));
}

// --- Tests ---

const priceState = (list: number[], maxPrice = 1000) => ({
  ...mockFilterState,
  priceRange: {
    ...mockFilterState.priceRange,
    list: list.map(value => ({ value, label: '', checked: false })),
    maxPrice,
  },
});

describe('PrimeCatalogFilters price range and mobile filter order', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (translationService.GetTranslation as jest.Mock).mockImplementation((key: string) => key);
    (globalUtils.getALMObject as jest.Mock).mockReturnValue({ isPrimeUserLoggedIn: () => true });
    (globalUtils.getQueryParamsFromUrl as jest.Mock).mockReturnValue({});
    (filterUtils.canShowLevelsForProducts as jest.Mock).mockReturnValue(false);
    (filterUtils.canShowLevelsForRoles as jest.Mock).mockReturnValue(false);
    (filterUtils.canResetLevelsFilter as jest.Mock).mockReturnValue(false);
    (priceUtils.canShowPriceFilter as jest.Mock).mockReturnValue(true);
    (catalogUtils.isAttributeEnabled as unknown as jest.Mock).mockReturnValue(true);
    (useDialog as jest.Mock).mockReturnValue({ isOpen: () => false });
    jest.spyOn(store, 'getState').mockReturnValue({ catalog: { filterState: { showFilterLists: '' } } } as any);
  });

  const lastUpdate = (props: any) => {
    const calls = props.updatePriceRangeFilter.mock.calls;
    return calls[calls.length - 1][0];
  };

  describe('trainingPrice sync from priceRange', () => {
    it('uses list[0] as start and list[1] as end', () => {
      renderWithDevice({ ...defaultProps, filterState: priceState([40, 700]) });
      expect(JSON.parse(screen.getByTestId('range-value').textContent!)).toEqual({ start: 40, end: 700 });
    });

    it('falls back to maxPrice for the end when list[1].value is 0', () => {
      renderWithDevice({ ...defaultProps, filterState: priceState([10, 0], 900) });
      expect(JSON.parse(screen.getByTestId('range-value').textContent!)).toEqual({ start: 10, end: 900 });
    });

    it('passes maxPrice to the slider', () => {
      renderWithDevice({ ...defaultProps, filterState: priceState([10, 20], 900) });
      expect(screen.getByTestId('range-slider')).toHaveAttribute('data-max', '900');
    });

    it('slider onChangeEnd forwards the range as a PRICE_RANGE filter update', () => {
      const props = { ...defaultProps, filterState: priceState([10, 20]), updatePriceRangeFilter: jest.fn() };
      renderWithDevice(props);
      userEvent.click(screen.getByTestId('range-end'));
      expect(props.updatePriceRangeFilter).toHaveBeenCalledTimes(1);
      expect(props.updatePriceRangeFilter).toHaveBeenCalledWith({
        filterType: FILTER.PRICE_RANGE,
        data: { start: 5, end: 6 },
      });
    });
  });

  describe('changeTrainingPriceHandle clamping (NumberField onChange)', () => {
    const setup = (list = [40, 100], maxPrice = 1000) => {
      const props = { ...defaultProps, filterState: priceState(list, maxPrice), updatePriceRangeFilter: jest.fn() };
      renderWithDevice(props);
      return props;
    };
    const change = (which: 'start' | 'end', value: string) =>
      fireEvent.change(screen.getByTestId(`nf-${which}`), { target: { value } });

    it('start within range is applied unchanged', () => {
      const props = setup();
      change('start', '60');
      expect(lastUpdate(props)).toEqual({ filterType: FILTER.PRICE_RANGE, data: { start: 60, end: 100 } });
    });

    it('start above the current end is clamped down to end', () => {
      const props = setup();
      change('start', '500');
      expect(lastUpdate(props).data).toEqual({ start: 100, end: 100 });
    });

    it('start below zero is clamped up to 0', () => {
      const props = setup();
      change('start', '-5');
      expect(lastUpdate(props).data).toEqual({ start: 0, end: 100 });
    });

    it('end within range is applied unchanged', () => {
      const props = setup();
      change('end', '300');
      expect(lastUpdate(props).data).toEqual({ start: 40, end: 300 });
    });

    it('end above maxPrice is clamped down to maxPrice', () => {
      const props = setup();
      change('end', '5000');
      expect(lastUpdate(props).data).toEqual({ start: 40, end: 1000 });
    });

    it('end below the current start is clamped up to start', () => {
      const props = setup();
      change('end', '10');
      expect(lastUpdate(props).data).toEqual({ start: 40, end: 40 });
    });

    it('the slider shows the clamped value after a change', () => {
      setup();
      change('end', '5000');
      expect(JSON.parse(screen.getByTestId('range-value').textContent!)).toEqual({ start: 40, end: 1000 });
    });
  });

  describe('inputEnterKeyHandler (NumberField onKeyUp)', () => {
    const setup = () => {
      const props = { ...defaultProps, filterState: priceState([40, 100], 5000), updatePriceRangeFilter: jest.fn() };
      renderWithDevice(props);
      return props;
    };
    const typeAndKey = (which: 'start' | 'end', value: string, key: string) => {
      const input = screen.getByTestId(`nf-${which}`) as HTMLInputElement;
      input.value = value;
      fireEvent.keyUp(input, { key });
    };

    it('Enter strips thousands separators before parsing (end)', () => {
      const props = setup();
      typeAndKey('end', '1,234', 'Enter');
      expect(lastUpdate(props).data).toEqual({ start: 40, end: 1234 });
    });

    it('Enter routes the start field to the start clamp', () => {
      const props = setup();
      typeAndKey('start', '2,000', 'Enter');
      expect(lastUpdate(props).data).toEqual({ start: 100, end: 100 });
    });

    it('Enter with an empty value is treated as 0', () => {
      const props = setup();
      typeAndKey('start', '', 'Enter');
      expect(lastUpdate(props).data).toEqual({ start: 0, end: 100 });
    });

    it('other keys do not update the price range', () => {
      const props = setup();
      typeAndKey('end', '1,234', 'a');
      expect(props.updatePriceRangeFilter).not.toHaveBeenCalled();
    });
  });

  describe('mobile filterOrder prop', () => {
    const renderMobile = (overrides: any = {}) => {
      (useDialog as jest.Mock).mockReturnValue({ isOpen: (id: string) => id === 'alm-filters-dialog' });
      renderWithDevice({ ...defaultProps, ...overrides }, 375);
      return JSON.parse(screen.getByTestId('mobile-filters').textContent!);
    };

    const fullOrder = [
      'announcedGroups',
      'catalogs',
      'products',
      'roles',
      'loTypes',
      'loFormat',
      'duration',
      'skillName',
      'skillLevel',
      'tagName',
      'learnerState',
      'cities',
      'price',
      'priceRange',
    ];

    it('lists enabled filters in the canonical order (levels hidden, no nulls)', () => {
      expect(renderMobile()).toEqual(fullOrder);
    });

    it('includes priceRange as its type string when enabled and maxPrice is set', () => {
      expect(renderMobile()).toContain('priceRange');
    });

    it('omits priceRange when the priceRange attribute is not "true"', () => {
      const order = renderMobile({ catalogAttributes: { ...mockCatalogAttributes, [FILTER.PRICE_RANGE]: 'false' } });
      expect(order).toEqual(fullOrder.filter(t => t !== 'priceRange'));
    });

    it('omits priceRange when maxPrice is 0', () => {
      const order = renderMobile({ filterState: priceState([0, 0], 0) });
      expect(order).toEqual(fullOrder.filter(t => t !== 'priceRange'));
    });

    it('omits price and priceRange when prices cannot be shown', () => {
      (priceUtils.canShowPriceFilter as jest.Mock).mockReturnValue(false);
      const order = renderMobile();
      expect(order).toEqual(fullOrder.filter(t => t !== 'price' && t !== 'priceRange'));
    });

    it('includes levels (after roles) when levels can be shown for products', () => {
      (filterUtils.canShowLevelsForProducts as jest.Mock).mockReturnValue(true);
      const order = renderMobile();
      expect(order).toEqual([...fullOrder.slice(0, 4), 'levels', ...fullOrder.slice(4)]);
    });
  });
});
