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
import { render, screen, fireEvent } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { BrowserRouter } from 'react-router-dom';
import ALMCategoryBrowser from '@components/CategoryBrowser/ALMCategoryBrowser';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => jest.fn(),
}));

jest.mock('@utils/translationService', () => ({
  getPreferredLocalizedMetadata: (data: any) => data[0] || data,
}));

jest.mock('@spectrum-icons/workflow/ChevronLeft', () => () => null);
jest.mock('@spectrum-icons/workflow/ChevronRight', () => () => null);

const makeCategories = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    localizedMetadata: [{ title: `Cat ${i + 1}`, description: `Desc ${i + 1}` }],
    contentUrl: `https://example.com/${i + 1}.jpg`,
    catalogFilters: [],
    skillFilters: [],
    tagFilters: [],
  }));

const setMeasurements = (carouselWidth: number, liWidth = 200) => {
  jest
    .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
    .mockImplementation(function (this: HTMLElement) {
      if (this.id === 'carousel') return carouselWidth;
      if (this.tagName === 'LI') return liWidth;
      return 0;
    });
};

const renderBrowser = (count: number) => {
  const utils = render(
    <BrowserRouter>
      <IntlProvider locale="en" messages={{ 'alm.text.explore': 'Explore' }}>
        <ALMCategoryBrowser
          categoryBrowsers={{
            heading: [{ title: 'Browse Categories', description: 'Explore our learning categories' }],
            categories: makeCategories(count),
          }}
          catalogRoute="/catalog"
        />
      </IntlProvider>
    </BrowserRouter>
  );
  const list = utils.container.querySelector('#category-id') as HTMLElement;
  let scrollLeft = 0;
  Object.defineProperty(list, 'scrollLeft', {
    configurable: true,
    get: () => scrollLeft,
    set: (v: number) => {
      scrollLeft = v;
    },
  });
  const left = utils.container.querySelector('.categoriesLeft button') as HTMLElement;
  const right = utils.container.querySelector('.categoriesRight button') as HTMLElement;
  return {
    ...utils,
    list,
    left,
    right,
    scrollLeft: () => scrollLeft,
    leftDisabled: () => left.className === 'disabledButton',
    rightDisabled: () => right.className === 'disabledButton',
  };
};

describe('ALMCategoryBrowser carousel behavior', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('heading_description_rendersDescriptionText', () => {
    setMeasurements(1000);
    renderBrowser(2);

    expect(screen.getByText('Explore our learning categories').className).toBe(
      'primeCategoriesDescription'
    );
    expect(screen.getByText('Browse Categories').className).toBe('primeCategoriesHeadline');
  });

  describe('initial arrow state', () => {
    it('init_moreCategoriesThanFit_rightEnabledLeftDisabled', () => {
      setMeasurements(1000);
      const view = renderBrowser(5);

      expect(view.leftDisabled()).toBe(true);
      expect(view.right.className).toBe('categoriesRightIcon');
    });

    it('init_categoriesEqualToElementsInView_bothDisabled', () => {
      setMeasurements(1000);
      const view = renderBrowser(3);

      expect(view.leftDisabled()).toBe(true);
      expect(view.rightDisabled()).toBe(true);
    });

    it('init_fewerCategoriesThanFit_rightDisabledAndClickDoesNothing', () => {
      setMeasurements(1000);
      const view = renderBrowser(2);

      fireEvent.click(view.right);

      expect(view.rightDisabled()).toBe(true);
      expect(view.leftDisabled()).toBe(true);
      expect(view.scrollLeft()).toBe(0);
    });
  });

  describe('ELEMENTS_IN_VIEW breakpoints', () => {
    it.each([
      [499, 2, false, 'width below 500 shows 1 element, so 2 categories overflow'],
      [500, 2, true, 'width 500 shows 2 elements, so 2 categories fit'],
      [899, 3, false, 'width 899 shows 2 elements, so 3 categories overflow'],
      [900, 3, true, 'width 900 shows 3 elements, so 3 categories fit'],
    ])('init_width%i_%icategories_rightDisabled=%s (%s)', (width, count, rightDisabled) => {
      setMeasurements(width);
      const view = renderBrowser(count);

      expect(view.rightDisabled()).toBe(rightDisabled);
    });

    it.each([
      [499, 3],
      [500, 2],
      [900, 1],
    ])('scrollRight_width%i_needs%iClicksToReachEnd', (width, clicksToEnd) => {
      setMeasurements(width);
      const view = renderBrowser(4);

      for (let i = 0; i < clicksToEnd - 1; i++) {
        fireEvent.click(view.right);
        expect(view.rightDisabled()).toBe(false);
      }
      fireEvent.click(view.right);

      expect(view.rightDisabled()).toBe(true);
      expect(view.scrollLeft()).toBe(215 * clicksToEnd);
    });
  });

  describe('scroll mechanics (5 categories, 3 in view)', () => {
    it('scrollRight_firstClick_advancesOneElementAndEnablesLeft', () => {
      setMeasurements(1000);
      const view = renderBrowser(5);

      fireEvent.click(view.right);

      expect(view.scrollLeft()).toBe(215);
      expect(view.left.className).toBe('categoriesLeftIcon');
      expect(view.right.className).toBe('categoriesRightIcon');
    });

    it('scrollRight_secondClick_reachesEndAndDisablesRight', () => {
      setMeasurements(1000);
      const view = renderBrowser(5);

      fireEvent.click(view.right);
      fireEvent.click(view.right);

      expect(view.scrollLeft()).toBe(430);
      expect(view.rightDisabled()).toBe(true);
      expect(view.left.className).toBe('categoriesLeftIcon');
    });

    it('scrollRight_pastEnd_isIgnored', () => {
      setMeasurements(1000);
      const view = renderBrowser(5);

      fireEvent.click(view.right);
      fireEvent.click(view.right);
      fireEvent.click(view.right);
      fireEvent.click(view.right);

      expect(view.scrollLeft()).toBe(430);
    });

    it('scrollLeft_atStart_isIgnored', () => {
      setMeasurements(1000);
      const view = renderBrowser(5);

      fireEvent.click(view.left);

      expect(view.scrollLeft()).toBe(0);
      expect(view.leftDisabled()).toBe(true);
      expect(view.rightDisabled()).toBe(false);
    });

    it('scrollLeft_fromEnd_stepsBackReenablesRightAndDisablesLeftAtStart', () => {
      setMeasurements(1000);
      const view = renderBrowser(5);
      fireEvent.click(view.right);
      fireEvent.click(view.right);
      expect(view.rightDisabled()).toBe(true);

      fireEvent.click(view.left);

      expect(view.scrollLeft()).toBe(215);
      expect(view.rightDisabled()).toBe(false);
      expect(view.leftDisabled()).toBe(false);

      fireEvent.click(view.left);

      expect(view.scrollLeft()).toBe(0);
      expect(view.leftDisabled()).toBe(true);
      expect(view.rightDisabled()).toBe(false);

      fireEvent.click(view.left);

      expect(view.scrollLeft()).toBe(0);
    });

    it('scrollRight_afterFullRoundTrip_reachesEndAgainAtSameOffset', () => {
      setMeasurements(1000);
      const view = renderBrowser(5);
      fireEvent.click(view.right);
      fireEvent.click(view.right);
      fireEvent.click(view.left);
      fireEvent.click(view.left);

      fireEvent.click(view.right);
      expect(view.rightDisabled()).toBe(false);
      fireEvent.click(view.right);

      expect(view.scrollLeft()).toBe(430);
      expect(view.rightDisabled()).toBe(true);
    });
  });

  describe('getScrollOffset', () => {
    it('scrollRight_usesFirstElementWidthPlusMargin', () => {
      setMeasurements(1000, 300);
      const view = renderBrowser(5);

      fireEvent.click(view.right);

      expect(view.scrollLeft()).toBe(315);
    });

    it('scrollLeft_subtractsSameOffset', () => {
      setMeasurements(1000, 300);
      const view = renderBrowser(5);
      fireEvent.click(view.right);

      fireEvent.click(view.left);

      expect(view.scrollLeft()).toBe(0);
    });
  });
});
