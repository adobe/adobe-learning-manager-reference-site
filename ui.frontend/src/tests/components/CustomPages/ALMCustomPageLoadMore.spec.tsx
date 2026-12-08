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
const mockGetALMObject = jest.fn();
const mockSendCustomPageSkipLinks = jest.fn();

jest.mock('@utils/global', () => ({
  getALMConfig: () => ({}),
  getALMObject: (...args: any[]) => mockGetALMObject(...args),
  GetPrimeEmitEventLinks: () => [],
  getAuthKey: () => 'Bearer test',
}));

jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  SendMessageToParent: jest.fn(),
}));

jest.mock('@hooks');
jest.mock('@contextProviders/userContextProvider');
jest.mock('@utils/translationService');
jest.mock('@utils/widgets/utils', () => ({
  setIsCustomPage: jest.fn(),
  setupALMConfigEventListener: jest.fn(() => jest.fn()),
  setupHTMLWidgetNavigationListener: jest.fn(() => jest.fn()),
}));

jest.mock('@components/CustomPages/ALMLayout/ALMLayout', () => ({
  __esModule: true,
  default: ({ layout }: any) => (
    <div data-testid="alm-layout" data-row-ids={layout.map((r: any) => r.id).join(',')} />
  ),
}));

jest.mock('@components/CustomPages/ALMCustomWidgetRenderer/ALMCustomWidgetRenderer', () => ({
  __esModule: true,
  default: () => <div />,
}));

jest.mock('@components/CustomPages/ALMWidgetLoader', () => ({
  ALMWidgetLoader: () => <div data-testid="widget-loader" />,
}));

jest.mock('@react-spectrum/theme-light', () => ({ theme: {} }));
jest.mock('@react-spectrum/provider', () => ({
  Provider: ({ children }: any) => <>{children}</>,
}));
jest.mock('@react-spectrum/switch', () => ({ Switch: () => <div /> }));
jest.mock('@contextProviders/ALMCustomPageProvider', () => ({
  CustomPageProvider: ({ children }: any) => <>{children}</>,
}));

import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import ALMCustomPage from '@components/CustomPages/ALMCustomPage/ALMCustomPage';
import { useLoadMore } from '@hooks';
import { useUserContext } from '@contextProviders/userContextProvider';
import { getPreferredLocalizedMetadata } from '@utils/translationService';

const mockUseLoadMore = useLoadMore as jest.Mock;
const mockUseUserContext = useUserContext as jest.Mock;
const mockGetPreferredLocalizedMetadata = getPreferredLocalizedMetadata as jest.Mock;

const makeRows = (n: number, prefix = 'row') =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}-${i}`, columns: [] }));

const pageData: any = { id: 'page-1', localizedMetadata: [{ locale: 'en-US', name: 'P' }] };

const renderedRowIds = () =>
  (screen.getByTestId('alm-layout').getAttribute('data-row-ids') as string).split(',');

const triggerLoadMore = () => {
  const { callback } = mockUseLoadMore.mock.calls[mockUseLoadMore.mock.calls.length - 1][0];
  act(() => {
    callback();
  });
};

describe('ALMCustomPage pagination and skip links', () => {
  beforeEach(() => {
    mockSendCustomPageSkipLinks.mockReset();
    mockGetALMObject.mockReset();
    mockGetALMObject.mockReturnValue({ sendCustomPageSkipLinks: mockSendCustomPageSkipLinks });
    mockUseLoadMore.mockReset();
    mockUseLoadMore.mockReturnValue([{ current: null }]);
    mockUseUserContext.mockReset();
    mockUseUserContext.mockReturnValue({ user: { id: 'u1', uiLocale: 'en-US' } });
    mockGetPreferredLocalizedMetadata.mockReset();
    mockGetPreferredLocalizedMetadata.mockReturnValue({ name: 'P' });
  });

  describe('loadMore callback', () => {
    it('loadMore_calledRepeatedly_appendsFourRowsAtATimeInOrderUntilExhausted', () => {
      const pageConfig: any = { pageId: 'p', desktop: makeRows(10), widgets: {} };
      render(<ALMCustomPage pageConfig={pageConfig} pageData={pageData} />);
      expect(renderedRowIds()).toEqual(['row-0', 'row-1', 'row-2', 'row-3']);

      triggerLoadMore();
      expect(renderedRowIds()).toEqual(makeRows(8).map(r => r.id));
      expect(screen.getByTestId('widget-loader')).toBeInTheDocument();

      triggerLoadMore();
      expect(renderedRowIds()).toEqual(makeRows(10).map(r => r.id));
      expect(screen.queryByTestId('widget-loader')).toBeNull();

      triggerLoadMore();
      expect(renderedRowIds()).toEqual(makeRows(10).map(r => r.id));
    });

    it('useLoadMore_called_receivesFullLayoutAsItemsAndThresholdOption', () => {
      const pageConfig: any = { pageId: 'p', desktop: makeRows(6), widgets: {} };
      render(<ALMCustomPage pageConfig={pageConfig} pageData={pageData} />);

      const args = mockUseLoadMore.mock.calls[mockUseLoadMore.mock.calls.length - 1][0];
      expect(args.items.map((r: any) => r.id)).toEqual(makeRows(6).map(r => r.id));
      expect(args.options).toEqual({ threshold: 0.1 });
      expect(typeof args.callback).toBe('function');
      expect(args.elementRef.current).toBe(screen.getByTestId('widget-loader').parentElement);
    });

    it('rerender_newPageConfig_resetsVisibleRowsToFirstBatchOfNewLayout', () => {
      const first: any = { pageId: 'p', desktop: makeRows(10), widgets: {} };
      const second: any = { pageId: 'p2', desktop: makeRows(9, 'new'), widgets: {} };
      const { rerender } = render(<ALMCustomPage pageConfig={first} pageData={pageData} />);
      triggerLoadMore();
      expect(renderedRowIds()).toHaveLength(8);

      rerender(<ALMCustomPage pageConfig={second} pageData={pageData} />);

      expect(renderedRowIds()).toEqual(['new-0', 'new-1', 'new-2', 'new-3']);
    });

    it('render_pageConfigWithoutDesktop_rendersNothingWithoutThrowing', () => {
      const { container } = render(
        <ALMCustomPage pageConfig={{ pageId: 'p', widgets: {} } as any} pageData={pageData} />
      );

      expect(container.innerHTML).toBe('');
    });
  });

  describe('sendCustomPageSkipLinks', () => {
    it('mount_visibleRows_sendsFirstBatchAndPageConfigToAlmObject', () => {
      const pageConfig: any = { pageId: 'p', desktop: makeRows(6), widgets: {} };
      render(<ALMCustomPage pageConfig={pageConfig} pageData={pageData} />);

      const last = mockSendCustomPageSkipLinks.mock.calls[mockSendCustomPageSkipLinks.mock.calls.length - 1];
      expect(last[0].map((r: any) => r.id)).toEqual(['row-0', 'row-1', 'row-2', 'row-3']);
      expect(last[1]).toBe(pageConfig);
    });

    it('loadMore_appendsRows_resendsSkipLinksForAllVisibleRows', () => {
      const pageConfig: any = { pageId: 'p', desktop: makeRows(10), widgets: {} };
      render(<ALMCustomPage pageConfig={pageConfig} pageData={pageData} />);
      const callsBefore = mockSendCustomPageSkipLinks.mock.calls.length;
      triggerLoadMore();

      expect(mockSendCustomPageSkipLinks.mock.calls.length).toBeGreaterThan(callsBefore);
      const last = mockSendCustomPageSkipLinks.mock.calls[mockSendCustomPageSkipLinks.mock.calls.length - 1];
      expect(last[0].map((r: any) => r.id)).toEqual(makeRows(8).map(r => r.id));
    });

    it('mount_almObjectMissing_doesNotThrowAndRendersLayout', () => {
      mockGetALMObject.mockReturnValue(undefined);
      const pageConfig: any = { pageId: 'p', desktop: makeRows(2), widgets: {} };
      render(<ALMCustomPage pageConfig={pageConfig} pageData={pageData} />);

      expect(renderedRowIds()).toEqual(['row-0', 'row-1']);
      expect(mockSendCustomPageSkipLinks).not.toHaveBeenCalled();
    });

    it('mount_almObjectWithoutSkipLinksMethod_doesNotThrowAndRendersLayout', () => {
      mockGetALMObject.mockReturnValue({});
      const pageConfig: any = { pageId: 'p', desktop: makeRows(2), widgets: {} };
      render(<ALMCustomPage pageConfig={pageConfig} pageData={pageData} />);

      expect(renderedRowIds()).toEqual(['row-0', 'row-1']);
    });
  });
});
