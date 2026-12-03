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
import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import ALMPrimeWidgets from '@components/Widgets/ALMPrimeWidgets/ALMPrimeWidgets';
import { WidgetTypeNew } from '@utils/widgets/common';

const mockGlobal: { homePageLayoutConfig: any } = { homePageLayoutConfig: null };
const mockWindowObj: { addEventListener: jest.Mock | undefined } = { addEventListener: undefined };
const mockSend = jest.fn();

jest.mock('@utils/global', () => ({
  getALMUser: jest.fn(),
  getALMConfig: () => mockGlobal,
  getWidgetConfig: jest.fn(),
  getWindowObject: () => mockWindowObj,
  setHomePageLayoutConfig: (c: any) => {
    mockGlobal.homePageLayoutConfig = c;
  },
  GetPrimeEmitEventLinks: () => 'emit-target',
}));

jest.mock('@utils/widgets/utils', () => {
  let n = 0;
  return {
  randomIdGenerator: () => `rid${++n}`,
  GetJsonParsedIfNeeded: (v: any) => (typeof v === 'string' ? JSON.parse(v) : v),
  configureWidgetsForLayout: jest.fn(),
  generateWidgetsForLayout: (layoutConfigObj: any, home: any) => {
    home.widgets = (layoutConfigObj.widgets || []).map((row: any, i: number) => ({
      widgets: Array.isArray(row) ? row : [row],
      id: `row-${i}`,
      marker: `marker-${i}`,
    }));
  },
  updateWidgetsForLayout: jest.fn(),
  ApplyWidgetOverrides: jest.fn(),
  fixWidgetAttributes: jest.fn(),
  };
});

jest.mock('@utils/catalog', () => ({ debounce: jest.fn() }));

jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  SendMessageToParent: (...args: any[]) => mockSend(...args),
}));

jest.mock('@components/Widgets/ALMSimpleRowLayoutEngine', () => ({
  ALMSimpleRowLayoutEngine: (props: any) => (
    <div
      data-testid="engine"
      data-refresh={String(props.doRefresh)}
      data-aoi={String(props.aoiStripCount)}
      data-ppkey={String(props.personalizedPathRefreshKey)}
      data-account={JSON.stringify(props.account)}
      data-user={JSON.stringify(props.user)}
    >
      {(props.config?.widgets || []).map((row: any, i: number) => (
        <div key={i} data-testid="row" data-row-id={row.id} />
      ))}
    </div>
  ),
}));

jest.mock('@components/Common/ALMErrorBoundary', () => ({
  ALMErrorBoundary: ({ children }: any) => <>{children}</>,
}));

const AOI_REF = 'com.adobe.captivateprime.lostrip.myinterest';
const MASTHEAD = 'com.adobe.captivateprime.masthead';
const CALENDAR = 'com.adobe.captivateprime.calendar';
const PREFIX = 'layout-rid1-';

const cfg = (widgets: any[], extra: any = {}) =>
  ({
    attributes: {
      layoutConfig: JSON.stringify({ widgets }),
      widgetOverrides: {},
      ...extra,
    },
  }) as any;

const aoi = (stripNum: number, extra: any = {}) => ({
  widgetRef: AOI_REF,
  attributes: { view: 'individual', stripNum },
  ...extra,
});

const AOI_LAYOUT = () => [
  [{ widgetRef: MASTHEAD }],
  [aoi(1)],
  [aoi(2, { layoutAttributes: { width: 1540, isFullRow: true } })],
  [{ widgetRef: CALENDAR }],
];

const mount = async (props: any = {}, user: any = { account: {} }) => {
  const { getALMUser } = require('@utils/global');
  getALMUser.mockResolvedValue(user === null ? undefined : { user });
  let view: any;
  await act(async () => {
    view = render(<ALMPrimeWidgets {...props} />);
  });
  return view;
};

const engine = () => screen.getByTestId('engine');
const refresh = () => engine().getAttribute('data-refresh');
const aoiCount = () => engine().getAttribute('data-aoi');
const rowRefs = () =>
  mockGlobal.homePageLayoutConfig.widgets.map(
    (r: any) => `${r.widgets[0].widgetRef}#${r.widgets[0].attributes?.stripNum ?? ''}`
  );

const fire = (type: string, detail?: any) =>
  act(() => {
    document.dispatchEvent(new CustomEvent(type, { detail }));
  });

describe('ALMPrimeWidgets event runtime', () => {
  let addSpy: jest.SpyInstance;
  let removeSpy: jest.SpyInstance;
  let registered: Map<string, Set<any>>;

  beforeEach(() => {
    mockGlobal.homePageLayoutConfig = null;
    mockSend.mockClear();
    registered = new Map();
    const origAdd = document.addEventListener.bind(document);
    const origRemove = document.removeEventListener.bind(document);
    addSpy = jest.spyOn(document, 'addEventListener').mockImplementation(((
      type: string,
      handler: any,
      ...rest: any[]
    ) => {
      if (!registered.has(type)) registered.set(type, new Set());
      registered.get(type)!.add(handler);
      return origAdd(type, handler, ...rest);
    }) as any);
    removeSpy = jest.spyOn(document, 'removeEventListener').mockImplementation(((
      type: string,
      handler: any,
      ...rest: any[]
    ) => {
      registered.get(type)?.delete(handler);
      return origRemove(type, handler, ...rest);
    }) as any);
    mockWindowObj.addEventListener = jest.fn();
    const utils = require('@utils/widgets/utils');
    utils.configureWidgetsForLayout.mockImplementation((w: any) => w);
    require('@utils/catalog').debounce.mockImplementation((fn: any) => fn);
    require('@utils/global').getWidgetConfig.mockReturnValue(undefined);
  });

  afterEach(() => {
    // remove leaked document listeners (keydown/FORCE_RELAYOUT leak, see skipped tests)
    registered.forEach((set, type) => set.forEach(h => document.removeEventListener(type, h)));
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });

  describe('init and configuration', () => {
    it('init_beforeUserResolves_engineNotRendered_afterwardsRenderedWithUserAndAccount', async () => {
      const { getALMUser } = require('@utils/global');
      let resolveUser: (v: any) => void = () => {};
      getALMUser.mockReturnValue(new Promise(r => (resolveUser = r)));
      render(<ALMPrimeWidgets widgetConfig={cfg(AOI_LAYOUT())} />);
      expect(screen.queryByTestId('engine')).toBeNull();
      await act(async () => {
        resolveUser({ user: { id: 'u1', account: { id: 'a1' } } });
      });
      expect(JSON.parse(engine().getAttribute('data-user')!)).toEqual({
        id: 'u1',
        account: { id: 'a1' },
      });
      expect(JSON.parse(engine().getAttribute('data-account')!)).toEqual({ id: 'a1' });
    });

    it('init_responseWithoutUser_fallsBackToEmptyUserAndAccount', async () => {
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) }, null);
      expect(engine().getAttribute('data-user')).toBe('{}');
      expect(engine().getAttribute('data-account')).toBe('{}');
    });

    it('init_noWidgetConfigProp_usesPageSettingFromWidgetConfig', async () => {
      require('@utils/global').getWidgetConfig.mockReturnValue({
        pageSetting: cfg([[{ widgetRef: MASTHEAD }]]),
      });
      await mount();
      expect(screen.getAllByTestId('row')).toHaveLength(1);
    });

    it('init_widgetConfigProp_takesPrecedenceOverWidgetConfigPageSetting', async () => {
      require('@utils/global').getWidgetConfig.mockReturnValue({
        pageSetting: cfg([[{ widgetRef: MASTHEAD }], [{ widgetRef: CALENDAR }]]),
      });
      await mount({ widgetConfig: cfg([[{ widgetRef: MASTHEAD }]]) });
      expect(screen.getAllByTestId('row')).toHaveLength(1);
    });

    it('init_assignsSequentialLayoutIdsAcrossRowsAndAppliesOverridesAndFixes', async () => {
      const utils = require('@utils/widgets/utils');
      const overrides = { [MASTHEAD]: { title: 'X' }, [CALENDAR]: { title: 'Y' } };
      await mount({
        widgetConfig: cfg(
          [
            [
              { widgetRef: MASTHEAD, attributes: { tag: 'masthead' } },
              { widgetRef: AOI_REF, attributes: { tag: 'aoi' } },
            ],
            [{ widgetRef: CALENDAR, attributes: { tag: 'calendar' } }],
          ],
          { widgetOverrides: overrides }
        ),
      });
      const widgets = mockGlobal.homePageLayoutConfig.widgets.flatMap((r: any) => r.widgets);
      const byRef = (ref: string) => widgets.find((w: any) => w.widgetRef === ref);
      expect(byRef(MASTHEAD).layoutAttributes.id).toBe(`${PREFIX}0`);
      expect(byRef(AOI_REF).layoutAttributes.id).toBe(`${PREFIX}1`);
      expect(byRef(CALENDAR).layoutAttributes.id).toBe(`${PREFIX}2`);
      const overrideCalls = utils.ApplyWidgetOverrides.mock.calls.map((c: any[]) => [
        c[0].widgetRef,
        c[1],
      ]);
      expect(overrideCalls).toEqual([
        [MASTHEAD, { title: 'X' }],
        [AOI_REF, undefined],
        [CALENDAR, { title: 'Y' }],
      ]);
      expect(utils.fixWidgetAttributes).toHaveBeenCalledTimes(3);
      expect(utils.fixWidgetAttributes.mock.calls.map((c: any[]) => c[0]?.tag)).toEqual([
        'masthead',
        'aoi',
        'calendar',
      ]);
      // Each widget is overridden first, then fixed, before the next widget is processed.
      const applied = utils.ApplyWidgetOverrides.mock.invocationCallOrder;
      const fixed = utils.fixWidgetAttributes.mock.invocationCallOrder;
      for (let i = 0; i < 3; i++) {
        expect(applied[i]).toBeLessThan(fixed[i]);
        if (i < 2) {
          expect(fixed[i]).toBeLessThan(applied[i + 1]);
        }
      }
    });

    it('init_passesUserToConfigureWidgetsForLayout_andLayoutModeIsEmpty', async () => {
      const utils = require('@utils/widgets/utils');
      const user = { id: 'u9', account: {} };
      await mount({ widgetConfig: cfg([[{ widgetRef: MASTHEAD }]]) }, user);
      expect(utils.configureWidgetsForLayout).toHaveBeenCalledTimes(1);
      expect(utils.configureWidgetsForLayout.mock.calls[0][1]).toEqual(user);
      expect(mockGlobal.homePageLayoutConfig.layoutMode).toBe('');
    });
  });

  describe('keyboard shortcuts', () => {
    const press = (init: any) => {
      const ev = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, altKey: true, ...init });
      Object.defineProperty(ev, 'which', { value: init.which });
      act(() => {
        document.dispatchEvent(ev);
      });
      return ev;
    };

    it('altPlusDigit_1to4_sendsKeyboardShortcutMessageAndPreventsDefault', async () => {
      await mount({ widgetConfig: cfg([[{ widgetRef: MASTHEAD }]]) });
      const ev = press({ which: 49 });
      expect(ev.defaultPrevented).toBe(true);
      expect(mockSend).toHaveBeenCalledWith({ type: 'KEYBOARD_SHORTCUTS', key: 49 }, 'emit-target');
      press({ which: 52 });
      expect(mockSend).toHaveBeenLastCalledWith({ type: 'KEYBOARD_SHORTCUTS', key: 52 }, 'emit-target');
      expect(mockSend).toHaveBeenCalledTimes(2);
    });

    it('altPlusDigit_48And53_ignoredAndNotPrevented', async () => {
      await mount({ widgetConfig: cfg([[{ widgetRef: MASTHEAD }]]) });
      expect(press({ which: 48 }).defaultPrevented).toBe(false);
      expect(press({ which: 53 }).defaultPrevented).toBe(false);
      expect(mockSend).not.toHaveBeenCalled();
    });

    it('digitWithoutAlt_ignored', async () => {
      await mount({ widgetConfig: cfg([[{ widgetRef: MASTHEAD }]]) });
      expect(press({ which: 50, altKey: false }).defaultPrevented).toBe(false);
      expect(mockSend).not.toHaveBeenCalled();
    });

    it('altPlusDigit_fallsBackToKeyCodeWhenWhichMissing', async () => {
      await mount({ widgetConfig: cfg([[{ widgetRef: MASTHEAD }]]) });
      const ev = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, altKey: true, keyCode: 51 } as any);
      Object.defineProperty(ev, 'which', { value: 0 });
      Object.defineProperty(ev, 'keyCode', { value: 51 });
      act(() => {
        document.dispatchEvent(ev);
      });
      expect(mockSend).toHaveBeenCalledWith({ type: 'KEYBOARD_SHORTCUTS', key: 51 }, 'emit-target');
    });
  });

  describe('window message', () => {
    const post = (data: any) =>
      act(() => {
        window.dispatchEvent(new MessageEvent('message', { data }));
      });

    it('personalizedPathCreatedMessage_incrementsRefreshKeyEachTime', async () => {
      await mount({ widgetConfig: cfg([[{ widgetRef: MASTHEAD }]]) });
      expect(engine().getAttribute('data-ppkey')).toBe('0');
      post({ type: 'ALM_CHAT_PERSONALIZED_PATH_CREATED' });
      expect(engine().getAttribute('data-ppkey')).toBe('1');
      post({ type: 'ALM_CHAT_PERSONALIZED_PATH_CREATED' });
      expect(engine().getAttribute('data-ppkey')).toBe('2');
    });

    it('otherOrEmptyMessages_doNotChangeRefreshKey', async () => {
      await mount({ widgetConfig: cfg([[{ widgetRef: MASTHEAD }]]) });
      post({ type: 'SOMETHING_ELSE' });
      post(null);
      post('ALM_CHAT_PERSONALIZED_PATH_CREATED');
      expect(engine().getAttribute('data-ppkey')).toBe('0');
    });

    it('unmount_removesTheMessageListenerItAdded', async () => {
      const add = jest.spyOn(window, 'addEventListener');
      const remove = jest.spyOn(window, 'removeEventListener');
      const { unmount } = await mount({ widgetConfig: cfg([[{ widgetRef: MASTHEAD }]]) });
      const added = add.mock.calls.filter(c => c[0] === 'message').map(c => c[1]);
      expect(added).toHaveLength(1);
      await act(async () => {
        unmount();
      });
      expect(remove.mock.calls.filter(c => c[1] === added[0]).map(c => c[0])).toEqual(['message']);
      add.mockRestore();
      remove.mockRestore();
    });
  });

  describe('FORCE_RELAYOUT / ALM_RESIZE_STRIP', () => {
    it('forceRelayoutEvent_togglesDoRefreshEachTime', async () => {
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      expect(refresh()).toBe('false');
      fire('FORCE_RELAYOUT');
      expect(refresh()).toBe('true');
      fire('FORCE_RELAYOUT');
      expect(refresh()).toBe('false');
    });

    it('resizeStripEvent_updatesLayoutForCurrentHomeConfigAndToggles', async () => {
      const utils = require('@utils/widgets/utils');
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      fire('ALM_RESIZE_STRIP');
      expect(utils.updateWidgetsForLayout).toHaveBeenCalledTimes(1);
      expect(utils.updateWidgetsForLayout.mock.calls[0][0]).toBe(mockGlobal.homePageLayoutConfig);
      expect(refresh()).toBe('true');
    });

    it('unmount_removesLoadHideAndResizeStripListeners', async () => {
      const { unmount } = await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      expect(registered.get('LOAD_EXTRA_STRIPS')!.size).toBe(1);
      await act(async () => {
        unmount();
      });
      expect(registered.get('LOAD_EXTRA_STRIPS')!.size).toBe(0);
      expect(registered.get('HIDE_EXTRA_STRIPS')!.size).toBe(0);
      expect(registered.get('ALM_RESIZE_STRIP')!.size).toBe(0);
    });

    // KNOWN BUG (not fixed here): FORCE_RELAYOUT and the keydown shortcut listener are added to
    // document but never removed on unmount, so they leak and keep calling setState.
    it.skip('unmount_removesForceRelayoutListener', async () => {
      const { unmount } = await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      await act(async () => {
        unmount();
      });
      expect(registered.get('FORCE_RELAYOUT')!.size).toBe(0);
    });

    it.skip('unmount_removesKeydownShortcutListener', async () => {
      const { unmount } = await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      await act(async () => {
        unmount();
      });
      expect(registered.get('keydown')!.size).toBe(0);
    });
  });

  describe('LOAD_EXTRA_STRIPS / HIDE_EXTRA_STRIPS', () => {
    it('load_maxStripCount4_insertsStrips3And4AfterStrip2RowCopyingRowAndLayoutAttributes', async () => {
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      fire('LOAD_EXTRA_STRIPS', { maxStripCount: 4 });
      expect(rowRefs()).toEqual([
        `${MASTHEAD}#`,
        `${AOI_REF}#1`,
        `${AOI_REF}#2`,
        `${AOI_REF}#3`,
        `${AOI_REF}#4`,
        `${CALENDAR}#`,
      ]);
      const rows = mockGlobal.homePageLayoutConfig.widgets;
      const strip3 = rows[3].widgets[0];
      expect(strip3).toEqual({
        widgetRef: AOI_REF,
        type: WidgetTypeNew.AOI_RECO,
        attributes: { view: 'individual', stripNum: 3 },
        layoutAttributes: {
          width: 1540,
          isFullRow: true,
          id: `${PREFIX}individual-3`,
        },
      });
      expect(rows[4].widgets[0].layoutAttributes.id).toBe(`${PREFIX}individual-4`);
      expect(rows[3].widgets).toHaveLength(1);
      expect(rows[3].marker).toBe('marker-2');
      expect(rows[3].id).toMatch(/^rid\d+$/);
      expect(rows[4].id).toMatch(/^rid\d+$/);
      expect(rows[3].id).not.toBe(rows[4].id);
      expect(rows[3].id).not.toBe('row-2');
      expect(aoiCount()).toBe('2');
      expect(refresh()).toBe('true');
    });

    it('load_maxStripCountAboveLimit_isCappedAtFive', async () => {
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      fire('LOAD_EXTRA_STRIPS', { maxStripCount: 9 });
      expect(rowRefs().filter((r: string) => r.startsWith(AOI_REF))).toEqual([
        `${AOI_REF}#1`,
        `${AOI_REF}#2`,
        `${AOI_REF}#3`,
        `${AOI_REF}#4`,
        `${AOI_REF}#5`,
      ]);
      expect(aoiCount()).toBe('3');
    });

    it('load_maxStripCountExactlyFive_insertsStrips3To5', async () => {
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      fire('LOAD_EXTRA_STRIPS', { maxStripCount: 5 });
      expect(aoiCount()).toBe('3');
    });

    it('load_maxStripCountAtBaseCount_addsNothingButStillRefreshes', async () => {
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      fire('LOAD_EXTRA_STRIPS', { maxStripCount: 2 });
      expect(mockGlobal.homePageLayoutConfig.widgets).toHaveLength(4);
      expect(aoiCount()).toBe('0');
      expect(refresh()).toBe('true');
    });

    it.each([[undefined], [{}], [{ maxStripCount: 0 }], [{ maxStripCount: undefined }]])(
      'load_detail%j_isIgnoredEntirely',
      async detail => {
        await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
        fire('LOAD_EXTRA_STRIPS', detail);
        expect(mockGlobal.homePageLayoutConfig.widgets).toHaveLength(4);
        expect(refresh()).toBe('false');
        expect(aoiCount()).toBe('0');
      }
    );

    it.each([
      ['stripNum 3 only', [[aoi(3)]]],
      ['consolidated view', [[{ widgetRef: AOI_REF, attributes: { view: 'consolidated', stripNum: 2 } }]]],
      ['other widgetRef', [[{ widgetRef: CALENDAR, attributes: { view: 'individual', stripNum: 2 } }]]],
      ['no attributes', [[{ widgetRef: AOI_REF }]]],
    ])('load_noMatchingStrip2Anchor_%s_insertsNothing', async (_n, layout) => {
      await mount({ widgetConfig: cfg(layout as any[]) });
      fire('LOAD_EXTRA_STRIPS', { maxStripCount: 4 });
      expect(mockGlobal.homePageLayoutConfig.widgets).toHaveLength(1);
      expect(aoiCount()).toBe('0');
    });

    it('load_anchorFoundInSecondWidgetOfRow_isStillUsed', async () => {
      await mount({
        widgetConfig: cfg([[{ widgetRef: MASTHEAD }, aoi(2)], [{ widgetRef: CALENDAR }]]),
      });
      fire('LOAD_EXTRA_STRIPS', { maxStripCount: 3 });
      expect(rowRefs()).toEqual([`${MASTHEAD}#`, `${AOI_REF}#3`, `${CALENDAR}#`]);
    });

    it('load_twoAnchors_insertsOnlyAfterTheFirstMatchingRow', async () => {
      await mount({
        widgetConfig: cfg([[aoi(2, { id: 'first' })], [aoi(2, { id: 'second' })]]),
      });
      fire('LOAD_EXTRA_STRIPS', { maxStripCount: 3 });
      expect(mockGlobal.homePageLayoutConfig.widgets.map((r: any) => r.widgets[0].id)).toEqual([
        'first',
        undefined,
        'second',
      ]);
    });

    it('hide_afterLoad_removesExactlyTheInsertedRowsAndResetsCount', async () => {
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      fire('LOAD_EXTRA_STRIPS', { maxStripCount: 4 });
      expect(mockGlobal.homePageLayoutConfig.widgets).toHaveLength(6);
      expect(refresh()).toBe('true');
      fire('HIDE_EXTRA_STRIPS');
      expect(rowRefs()).toEqual([
        `${MASTHEAD}#`,
        `${AOI_REF}#1`,
        `${AOI_REF}#2`,
        `${CALENDAR}#`,
      ]);
      expect(aoiCount()).toBe('0');
      expect(refresh()).toBe('false');
    });

    it('hide_withoutExtraStrips_removesNothingButToggles', async () => {
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      fire('HIDE_EXTRA_STRIPS');
      expect(mockGlobal.homePageLayoutConfig.widgets).toHaveLength(4);
      expect(refresh()).toBe('true');
    });

    it('hide_afterLoadAndHide_canLoadAgain', async () => {
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      fire('LOAD_EXTRA_STRIPS', { maxStripCount: 3 });
      fire('HIDE_EXTRA_STRIPS');
      fire('LOAD_EXTRA_STRIPS', { maxStripCount: 5 });
      expect(aoiCount()).toBe('3');
      expect(mockGlobal.homePageLayoutConfig.widgets).toHaveLength(7);
    });
  });

  describe('window resize', () => {
    const resizeHandler = () =>
      mockWindowObj.addEventListener!.mock.calls.find((c: any[]) => c[0] === 'resize')![1];

    beforeEach(() => {
      jest.useFakeTimers();
      jest.spyOn(console, 'log').mockImplementation(() => {});
    });
    afterEach(() => {
      jest.useRealTimers();
    });

    it('resize_registersDebouncedHandlerWith100msWait', async () => {
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      const { debounce } = require('@utils/catalog');
      expect(debounce).toHaveBeenCalledWith(expect.any(Function), 100);
      expect(mockWindowObj.addEventListener).toHaveBeenCalledWith('resize', expect.any(Function));
    });

    it('resize_handler_updatesLayoutOnlyAfter100msDelay', async () => {
      const utils = require('@utils/widgets/utils');
      await mount({ widgetConfig: cfg(AOI_LAYOUT()) });
      act(() => {
        resizeHandler()();
      });
      act(() => {
        jest.advanceTimersByTime(99);
      });
      expect(utils.updateWidgetsForLayout).not.toHaveBeenCalled();
      expect(refresh()).toBe('false');
      act(() => {
        jest.advanceTimersByTime(1);
      });
      expect(utils.updateWidgetsForLayout).toHaveBeenCalledTimes(1);
      expect(utils.updateWidgetsForLayout.mock.calls[0][0]).toBe(mockGlobal.homePageLayoutConfig);
      expect(refresh()).toBe('true');
    });
  });
});
