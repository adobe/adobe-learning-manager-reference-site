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
import { act, render, screen } from '@testing-library/react';
import { useEffect as mockUseEffect } from 'react';
import ALMSimpleRowLayoutEngine from '@components/Widgets/ALMSimpleRowLayoutEngine/ALMSimpleRowLayoutEngine';
import { PrimeEvent, WidgetTypeNew } from '@utils/widgets/common';

const mockSendSkipLinksEvent = jest.fn();
const mockStripMounted = jest.fn();

// Same trailing-edge semantics as the real debounce; the real module pulls in global config at import time.
jest.mock('@utils/catalog', () => ({
  debounce: (fn: any, time: number) => {
    let timeoutId: ReturnType<typeof setTimeout>;
    return (...args: any[]) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn(...args), time);
    };
  },
}));

jest.mock('@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper', () => ({
  sendSkipLinksEvent: (...args: any[]) => mockSendSkipLinksEvent(...args),
}));

jest.mock('@components/Widgets/ALMPrimeStrip', () => ({
  ALMPrimeStrip: (props: any) => {
    mockUseEffect(() => {
      mockStripMounted(props.widget.id);
    }, []);
    return (
      <div
        data-testid={`prime-strip-${props.widget.id}`}
        data-do-refresh={String(props.doRefresh)}
        data-aoi={JSON.stringify(props.aoiStripCount)}
        data-account={props.account.id}
        data-user={props.user.id}
      />
    );
  },
}));
jest.mock('@components/Widgets/ALMPrimeRecommendations', () => ({
  ALMPrimeRecommendations: () => <div />,
}));
jest.mock('@components/CalendarWidget', () => ({ CalendarWidget: () => <div /> }));
jest.mock('@components/Widgets/ALMSocialLearningWidget', () => ({
  ALMSocialLearning: () => <div />,
}));
jest.mock('@components/Widgets/ALMLeaderboard', () => ({
  ALMLeaderboard: (props: any) => (
    <div
      data-testid="leaderboard"
      data-do-refresh={String(props.doRefresh)}
      data-user={props.user.id}
    />
  ),
}));
jest.mock('@components/Widgets/ALMComplianceWidget', () => ({
  ALMCompliance: (props: any) => (
    <div
      data-testid="compliance"
      data-do-refresh={String(props.doRefresh)}
      data-label-enabled={String(props.isComplianceLabelEnabled)}
      data-label-default={props.complianceLabelDefaultValueId}
    />
  ),
}));
jest.mock('@components/Masthead', () => ({ ALMMasthead: () => <div /> }));

const account = {
  id: 'acc-1',
  showComplianceLabel: true,
  complianceLabelDefaultValueId: 'label-9',
  catalogsVisible: true,
} as any;
const user = { id: 'user-1' } as any;

const makeWidget = (type: WidgetTypeNew, id = 'w1') => ({
  id,
  type,
  widgetRef: `ref-${type}`,
  layoutAttributes: { id: `layout-${id}`, width: '400px' },
});
const makeConfig = (widgets: any[]) => ({
  widgets: [{ id: 'row-1', parentContainerWidth: '100%', widgets }],
});

const ui = (config: any, extra: any = {}) => (
  <ALMSimpleRowLayoutEngine
    config={config}
    doRefresh={false}
    aoiStripCount={{ a: 1 }}
    account={account}
    user={user}
    {...extra}
  />
);

describe('ALMSimpleRowLayoutEngine — residual gaps', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  describe('widgets-to-render event', () => {
    const fire = (detail?: any) =>
      act(() => {
        document.dispatchEvent(new CustomEvent(PrimeEvent.WIDGETS_TO_RENDER, { detail }));
      });

    it('widgetsToRender_withRecommendationsStripList_forwardsListAfterFiveSecondDebounce', () => {
      const config = makeConfig([makeWidget(WidgetTypeNew.MASTHEAD)]);
      const list = [{ id: 'reco-1' }, { id: 'reco-2' }];
      render(ui(config));
      mockSendSkipLinksEvent.mockClear();

      fire({ recommendationsStripList: list });
      act(() => {
        jest.advanceTimersByTime(4999);
      });
      expect(mockSendSkipLinksEvent).not.toHaveBeenCalled();

      act(() => {
        jest.advanceTimersByTime(1);
      });
      expect(mockSendSkipLinksEvent).toHaveBeenCalledTimes(1);
      expect(mockSendSkipLinksEvent).toHaveBeenCalledWith(config.widgets, list);
    });

    it('widgetsToRender_withoutDetail_forwardsEmptyList', () => {
      const config = makeConfig([makeWidget(WidgetTypeNew.MASTHEAD)]);
      render(ui(config));
      mockSendSkipLinksEvent.mockClear();

      fire(undefined);
      act(() => {
        jest.advanceTimersByTime(5000);
      });

      expect(mockSendSkipLinksEvent).toHaveBeenCalledWith(config.widgets, []);
    });

    it('widgetsToRender_burstOfEvents_collapsesIntoLastDetailOnly', () => {
      const config = makeConfig([makeWidget(WidgetTypeNew.MASTHEAD)]);
      render(ui(config));
      mockSendSkipLinksEvent.mockClear();

      fire({ recommendationsStripList: [{ id: 'first' }] });
      act(() => {
        jest.advanceTimersByTime(3000);
      });
      fire({ recommendationsStripList: [{ id: 'second' }] });
      act(() => {
        jest.advanceTimersByTime(5000);
      });

      expect(mockSendSkipLinksEvent).toHaveBeenCalledTimes(1);
      expect(mockSendSkipLinksEvent).toHaveBeenCalledWith(config.widgets, [{ id: 'second' }]);
    });

    it('mount_sendsSkipLinksImmediatelyWithEmptyRecommendations', () => {
      const config = makeConfig([makeWidget(WidgetTypeNew.MASTHEAD)]);

      render(ui(config));

      expect(mockSendSkipLinksEvent).toHaveBeenCalledTimes(1);
      expect(mockSendSkipLinksEvent).toHaveBeenCalledWith(config.widgets, []);
    });

    it('unmount_removesListener_eventNoLongerSendsSkipLinks', () => {
      const config = makeConfig([makeWidget(WidgetTypeNew.MASTHEAD)]);
      const { unmount } = render(ui(config));
      act(() => {
        unmount();
      });
      mockSendSkipLinksEvent.mockClear();

      fire({ recommendationsStripList: [{ id: 'late' }] });
      act(() => {
        jest.advanceTimersByTime(6000);
      });

      expect(mockSendSkipLinksEvent).not.toHaveBeenCalled();
    });
  });

  describe('strip case labels', () => {
    it.each([
      ['MYLEARNING', WidgetTypeNew.MYLEARNING],
      ['RECOMMENDATIONS_STRIP', WidgetTypeNew.RECOMMENDATIONS_STRIP],
      ['ADMIN_RECO', WidgetTypeNew.ADMIN_RECO],
      ['BOOKMARKS', WidgetTypeNew.BOOKMARKS],
      ['VIRTUAL_COACH', WidgetTypeNew.VIRTUAL_COACH],
      ['TRENDING_RECO', WidgetTypeNew.TRENDING_RECO],
      ['AOI_RECO', WidgetTypeNew.AOI_RECO],
      ['DISCOVERY_RECO', WidgetTypeNew.DISCOVERY_RECO],
      ['CATALOG', WidgetTypeNew.CATALOG],
      ['PERSONALIZED_PATH_STRIP', WidgetTypeNew.PERSONALIZED_PATH_STRIP],
      ['CATALOG_BROWSER', WidgetTypeNew.CATALOG_BROWSER],
    ])('%s_widgetType_rendersPrimeStripWithEngineProps', (_name, type) => {
      render(ui(makeWidgetConfig(type), { doRefresh: true }));

      const strip = screen.getByTestId('prime-strip-w1');
      expect(strip.getAttribute('data-do-refresh')).toBe('true');
      expect(strip.getAttribute('data-aoi')).toBe('{"a":1}');
      expect(strip.getAttribute('data-account')).toBe('acc-1');
      expect(strip.getAttribute('data-user')).toBe('user-1');
    });

    it('unsupportedWidgetType_rendersNothingAndLogsWidgetRef', () => {
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);

      render(ui(makeWidgetConfig(WidgetTypeNew.HTML)));

      expect(screen.queryByTestId('prime-strip-w1')).toBeNull();
      expect(errorSpy).toHaveBeenCalledWith('Widget not supported', `ref-${WidgetTypeNew.HTML}`);
      errorSpy.mockRestore();
    });

    it('personalizedPathStrip_refreshKeyChange_remountsStrip', () => {
      const config = makeWidgetConfig(WidgetTypeNew.PERSONALIZED_PATH_STRIP);
      const { rerender } = render(ui(config, { personalizedPathRefreshKey: 0 }));
      expect(mockStripMounted).toHaveBeenCalledTimes(1);

      rerender(ui(config, { personalizedPathRefreshKey: 0 }));
      expect(mockStripMounted).toHaveBeenCalledTimes(1);

      rerender(ui(config, { personalizedPathRefreshKey: 1 }));
      expect(mockStripMounted).toHaveBeenCalledTimes(2);
    });

    it('myLearningStrip_refreshKeyChange_doesNotRemountStrip', () => {
      const config = makeWidgetConfig(WidgetTypeNew.MYLEARNING);
      const { rerender } = render(ui(config, { personalizedPathRefreshKey: 0 }));

      rerender(ui(config, { personalizedPathRefreshKey: 1 }));

      expect(mockStripMounted).toHaveBeenCalledTimes(1);
    });

    it('catalogBrowser_catalogsNotVisible_rendersNothing', () => {
      render(
        <ALMSimpleRowLayoutEngine
          config={makeWidgetConfig(WidgetTypeNew.CATALOG_BROWSER)}
          doRefresh={false}
          aoiStripCount={{}}
          account={{ ...account, catalogsVisible: false }}
          user={user}
        />
      );

      expect(screen.queryByTestId('prime-strip-w1')).toBeNull();
    });
  });

  describe('prop passthrough', () => {
    it('compliance_forwardsAccountLabelSettingsAndRefreshFlag', () => {
      render(ui(makeWidgetConfig(WidgetTypeNew.COMPLIANCE), { doRefresh: true }));

      const compliance = screen.getByTestId('compliance');
      expect(compliance.getAttribute('data-label-enabled')).toBe('true');
      expect(compliance.getAttribute('data-label-default')).toBe('label-9');
      expect(compliance.getAttribute('data-do-refresh')).toBe('true');
    });

    it('compliance_accountLabelDisabled_forwardsFalse', () => {
      render(
        <ALMSimpleRowLayoutEngine
          config={makeWidgetConfig(WidgetTypeNew.COMPLIANCE)}
          doRefresh={false}
          aoiStripCount={{}}
          account={{ ...account, showComplianceLabel: false, complianceLabelDefaultValueId: '' }}
          user={user}
        />
      );

      const compliance = screen.getByTestId('compliance');
      expect(compliance.getAttribute('data-label-enabled')).toBe('false');
      expect(compliance.getAttribute('data-label-default')).toBe('');
    });

    it('leaderboard_forwardsUserAndRefreshFlag', () => {
      render(ui(makeWidgetConfig(WidgetTypeNew.GAMIFICATION), { doRefresh: true }));

      const leaderboard = screen.getByTestId('leaderboard');
      expect(leaderboard.getAttribute('data-user')).toBe('user-1');
      expect(leaderboard.getAttribute('data-do-refresh')).toBe('true');
    });
  });
});

function makeWidgetConfig(type: WidgetTypeNew) {
  return makeConfig([makeWidget(type)]);
}
