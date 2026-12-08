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

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/extend-expect';
import PrimeSelectedFiltersList from '@components/Catalog/PrimeCatalogFilters/PrimeSelectedFiltersList';
import { withProviders } from '../../common/hoc';
import * as translationService from '@utils/translationService';
import { FILTER } from '@utils/constants';

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn((key: string) => key),
}));

jest.mock('../../../almLib/utils/icons/CloseSvg', () => ({ CLOSE_SVG: () => null }));

const SHOW_MORE = 'alm.text.showMore';
const SHOW_LESS = 'alm.text.showLess';

function makeFilter(overrides: any = {}) {
  return { labelToShow: 'Course', filterType: 'loTypes', checked: true, ...overrides };
}

function makeProps(overrides: any = {}) {
  return {
    updateFilters: jest.fn(),
    updatePriceRangeFilter: jest.fn(),
    selectedFilters: [],
    ...overrides,
  };
}

function renderComponent(props: any) {
  return render(withProviders(PrimeSelectedFiltersList, props));
}

// Remove buttons have aria-label; show more/less button has text only.
// queryAllByRole (no name option) avoids window.getComputedStyle issues in jsdom.
function getRemoveButtons() {
  return screen.queryAllByRole('button').filter(b => b.getAttribute('aria-label') !== null);
}

describe('PrimeSelectedFiltersList show-more boundary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (translationService.GetTranslation as jest.Mock).mockImplementation((key: string) => key);
  });

  const filters = (n: number) =>
    Array.from({ length: n }, (_, i) => makeFilter({ labelToShow: `F${i}` }));

  it('exactlyFiveFilters_showsAllFiveAndNoToggle', () => {
    renderComponent(makeProps({ selectedFilters: filters(5) }));
    expect(getRemoveButtons()).toHaveLength(5);
    expect(screen.queryByText(SHOW_MORE)).toBeNull();
  });

  it('sixFilters_showsFiveAndTheShowMoreToggle', () => {
    renderComponent(makeProps({ selectedFilters: filters(6) }));
    expect(getRemoveButtons()).toHaveLength(5);
    expect(screen.queryByText('F5')).toBeNull();
    expect(screen.getByText(SHOW_MORE)).toBeInTheDocument();
  });

  it('exactlySixFilters_showMoreRevealsTheSixth', () => {
    renderComponent(makeProps({ selectedFilters: filters(6) }));
    userEvent.click(screen.getByText(SHOW_MORE));
    expect(getRemoveButtons()).toHaveLength(6);
    expect(screen.getByText('F5')).toBeInTheDocument();
  });
});
