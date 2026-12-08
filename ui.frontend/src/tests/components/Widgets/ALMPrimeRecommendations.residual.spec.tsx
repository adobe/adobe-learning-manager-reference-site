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
import { act, fireEvent, render, screen } from '@testing-library/react';
import ALMPrimeRecommendations from '@components/Widgets/ALMPrimeRecommendations/ALMPrimeRecommendations';
import { PrimeEvent } from '@utils/widgets/common';

// NOTE: ALMPrimeRecommendations keeps MAX_STRIPS_TO_SHOW / STRIPS_TO_LOAD_COUNT in module-level `let`s that the
// CPENEW branch lowers to 5 / 2 and never restores. Tests that rely on the initial 12 / 4 must therefore run before
// any CPENEW test in this file (each spec file gets a fresh module registry).

jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getALMObject: jest.fn(),
  getALMUser: jest.fn(),
  getWidgetConfig: jest.fn(),
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn(),
  getPreferredLocalizedMetadata: jest.fn(),
}));
jest.mock('@utils/restAdapter', () => ({ RestAdapter: { ajax: jest.fn() } }));
jest.mock('@utils/jsonAPIAdapter', () => ({ JsonApiParse: jest.fn() }));
jest.mock('@utils/icons/DownArrowFilled', () => ({ DOWN_ARROW_FILLED: () => null }));
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  GetSkillsPageLink: jest.fn(),
  PrimeDispatchEvent: jest.fn(),
}));
jest.mock('@components/Widgets/ALMPrimeRecommendations/recommendations.helper', () => ({
  makeStripsConfig: jest.fn(),
}));
jest.mock('@components/Widgets/ALMPrimeStrip/ALMPrimeStrip', () => ({
  __esModule: true,
  default: ({ widget, doRefresh }: any) => (
    <div
      data-testid={`strip-${widget.layoutAttributes?.id}`}
      data-cards={String(widget.layoutAttributes?.cardsToShow)}
      data-do-refresh={String(doRefresh)}
    />
  ),
}));

const mockGlobal = jest.requireMock('@utils/global');
const mockRestAdapter = jest.requireMock('@utils/restAdapter').RestAdapter;
const mockJsonApiParse = jest.requireMock('@utils/jsonAPIAdapter').JsonApiParse;
const mockMakeStripsConfig = jest.requireMock(
  '@components/Widgets/ALMPrimeRecommendations/recommendations.helper'
).makeStripsConfig;
const mockDispatch = jest.requireMock('@utils/widgets/base/EventHandlingBase').PrimeDispatchEvent;

const widgetOf = (view = 'individual') =>
  ({
    widgetRef: 'com.adobe.captivateprime.recommendations',
    type: 'recommendations',
    attributes: { view },
    layoutAttributes: { id: 'main-widget', cardsToShow: 5 },
  }) as any;

const makeUser = (account: any) => ({ id: 'user-1', account });
const cpeNew = { recommendationAccountType: 'CPENEW', prlCriteria: { enabled: false } };
const nonCpeNew = { recommendationAccountType: 'CPE', prlCriteria: { enabled: false } };

const strips = (n: number, stripType = 'TRENDING_STRIP') =>
  Array.from({ length: n }, (_, i) => ({ id: `s${i}`, stripType: `${stripType}` }));

const setup = (account: any, list: any[]) => {
  mockGlobal.getALMUser.mockResolvedValue({ user: makeUser(account) });
  mockRestAdapter.ajax.mockResolvedValue({ recommendationCriteriaStripList: list });
};

const ui = (widget: any, doRefresh = false) => (
  <ALMPrimeRecommendations widget={widget} doRefresh={doRefresh} />
);

const mountAndWait = async (widget: any = widgetOf()) => {
  let result: any;
  await act(async () => {
    result = render(ui(widget));
  });
  return result;
};

const stripIds = () =>
  Array.from(document.querySelectorAll('[data-testid^="strip-"]')).map(el =>
    el.getAttribute('data-testid')!.replace('strip-', '')
  );

const clickLoadMore = () => fireEvent.click(screen.getByText('viewMore'));
const loadMoreButton = () => screen.queryByText('viewMore');

describe('ALMPrimeRecommendations — residual gaps', () => {
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    mockGlobal.getALMConfig.mockReturnValue({ primeApiURL: 'https://api.example.com' });
    mockGlobal.getALMObject.mockReturnValue({ navigateToSkillsPage: jest.fn() });
    mockGlobal.getWidgetConfig.mockReturnValue({ isMobile: false });
    jest.requireMock('@utils/translationService').GetTranslation.mockImplementation((k: string) => k);
    mockJsonApiParse.mockImplementation((data: any) => data);
    mockMakeStripsConfig.mockImplementation((set: any[]) =>
      set.map((strip, index) => ({
        ...strip,
        layoutAttributes: { id: `${strip.id}` },
        attributes: {},
        index,
      }))
    );
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  // Non-CPENEW tests first: they depend on the untouched module-level 12 / 4 defaults.
  describe('non-CPENEW accounts (default page sizes)', () => {
    it('nonCpeNew_fifteenStrips_showsFirstFourAndLoadsFourMorePerClick', async () => {
      setup(nonCpeNew, strips(15));

      await mountAndWait();
      expect(stripIds()).toEqual(['s0', 's1', 's2', 's3']);

      clickLoadMore();
      expect(stripIds()).toEqual(['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7']);
      expect(loadMoreButton()).not.toBeNull();
    });

    it('nonCpeNew_fifteenStrips_capsAtTwelveAfterLoadingEverything', async () => {
      setup(nonCpeNew, strips(15));

      await mountAndWait();
      clickLoadMore();
      clickLoadMore();

      expect(stripIds()).toHaveLength(12);
      expect(stripIds()[11]).toBe('s11');
      expect(loadMoreButton()).toBeNull();
    });

    it('cpeNewWithPrlCriteriaEnabled_treatedAsNonCpeNew_loadsFourPerClick', async () => {
      setup({ ...cpeNew, prlCriteria: { enabled: true } }, strips(10));

      await mountAndWait();
      expect(stripIds()).toHaveLength(4);

      clickLoadMore();
      expect(stripIds()).toHaveLength(8);
    });

    it('nonCpeNew_initialConfig_buildsFirstFourStripsWithWidgetAttributesAndLayout', async () => {
      const widget = widgetOf();
      setup(nonCpeNew, strips(6));

      await mountAndWait(widget);

      expect(mockMakeStripsConfig).toHaveBeenCalledTimes(1);
      expect(mockMakeStripsConfig.mock.calls[0][0].map((s: any) => s.id)).toEqual([
        's0',
        's1',
        's2',
        's3',
      ]);
      expect(mockMakeStripsConfig.mock.calls[0][1]).toBe(widget.attributes);
      expect(mockMakeStripsConfig.mock.calls[0][2]).toBe(widget.layoutAttributes);
    });
  });

  describe('skip-link announcements', () => {
    it('initialRender_dispatchesWidgetsToRenderWithConfiguredStrips', async () => {
      setup(nonCpeNew, strips(2));

      await mountAndWait();

      const calls = mockDispatch.mock.calls.filter(c => c[1] === PrimeEvent.WIDGETS_TO_RENDER);
      expect(calls).toHaveLength(1);
      expect(calls[0][0]).toBe(document);
      expect(calls[0][2]).toBe(false);
      expect(calls[0][3].recommendationsStripList.map((s: any) => s.id)).toEqual(['s0', 's1']);
    });

    it('loadMore_dispatchesWidgetsToRenderWithOnlyTheNewStrips', async () => {
      setup(nonCpeNew, strips(6));
      await mountAndWait();
      mockDispatch.mockClear();

      clickLoadMore();

      const calls = mockDispatch.mock.calls.filter(c => c[1] === PrimeEvent.WIDGETS_TO_RENDER);
      expect(calls).toHaveLength(1);
      expect(calls[0][3].recommendationsStripList.map((s: any) => s.id)).toEqual(['s4', 's5']);
    });
  });

  describe('doRefresh', () => {
    it('mount_marksStripsRefreshedAndKeepsStripIds', async () => {
      setup(nonCpeNew, strips(2));

      await mountAndWait();

      expect(screen.getByTestId('strip-s0').getAttribute('data-do-refresh')).toBe('true');
    });

    it('doRefreshChange_copiesWidgetLayoutIntoEachStripKeepingItsOwnIdAndTogglesRefreshFlag', async () => {
      setup(nonCpeNew, strips(2));
      const widget = widgetOf();
      const { rerender } = await mountAndWait(widget);
      expect(screen.getByTestId('strip-s0').getAttribute('data-cards')).toBe('undefined');
      expect(screen.getByTestId('strip-s0').getAttribute('data-do-refresh')).toBe('true');

      await act(async () => {
        rerender(ui(widget, true));
      });

      expect(screen.getByTestId('strip-s0').getAttribute('data-cards')).toBe('5');
      expect(screen.getByTestId('strip-s1').getAttribute('data-cards')).toBe('5');
      expect(screen.getByTestId('strip-s0').getAttribute('data-do-refresh')).toBe('false');
      expect(stripIds()).toEqual(['s0', 's1']);
    });
  });

  describe('CPENEW accounts (reduced page sizes)', () => {
    it('cpeNew_fiveStrips_showsTwoThenLoadsAllThreeRemainingOnClick', async () => {
      setup(cpeNew, strips(5));

      await mountAndWait();
      expect(stripIds()).toEqual(['s0', 's1']);

      clickLoadMore();

      expect(stripIds()).toEqual(['s0', 's1', 's2', 's3', 's4']);
      expect(loadMoreButton()).toBeNull();
    });

    it('cpeNew_nineStrips_capsAtFiveTotal', async () => {
      setup(cpeNew, strips(9));

      await mountAndWait();
      clickLoadMore();

      expect(stripIds()).toEqual(['s0', 's1', 's2', 's3', 's4']);
      expect(loadMoreButton()).toBeNull();
    });
  });
});
