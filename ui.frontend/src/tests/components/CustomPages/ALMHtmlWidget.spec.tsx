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
const mockUseStyleInjection = jest.fn();
const mockUseScriptExecution = jest.fn();

jest.mock('@hooks/widgets/useStyleInjection', () => ({
  useStyleInjection: (...args: any[]) => mockUseStyleInjection(...args),
}));
jest.mock('@hooks/widgets/useScriptExecution', () => ({
  useScriptExecution: (...args: any[]) => mockUseScriptExecution(...args),
}));
jest.mock('@components/CustomPages/ALMWidgetInspectMode/ALMWidgetInspectMode', () => ({
  __esModule: true,
  default: ({ widget, widgetWidth, widgetHeight }: any) => (
    <div
      data-testid="inspect-overlay"
      data-widget-id={widget.id}
      data-width={String(widgetWidth)}
      data-height={String(widgetHeight)}
    />
  ),
}));

import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
// @ts-ignore
import DOMPurify from 'dompurify';
import ALMHtmlWidget from '@components/CustomPages/ALMHtmlWidget/ALMHtmlWidget';

const makeWidget = (attributes: Record<string, unknown> | undefined, id = 'w-html'): any => ({
  id,
  attributes,
});

describe('ALMHtmlWidget', () => {
  beforeEach(() => {
    mockUseStyleInjection.mockReset();
    mockUseScriptExecution.mockReset();
  });

  describe('sanitization (real DOMPurify)', () => {
    it('render_scriptTag_isStrippedFromDom', () => {
      const { container } = render(
        <ALMHtmlWidget widget={makeWidget({ html: '<p>safe</p><script>window.__pwned = 1</script>' })} />
      );

      expect(container.querySelector('script')).toBeNull();
      expect(container.querySelector('#w-html')?.innerHTML).toBe('<p>safe</p>');
    });

    it('render_eventHandlerAttributes_areStripped', () => {
      const { container } = render(
        <ALMHtmlWidget
          widget={makeWidget({
            html: '<img src="x.png" onerror="alert(1)"><div onclick="alert(2)">hi</div>',
          })}
        />
      );

      const img = container.querySelector('img') as HTMLImageElement;
      expect(img.getAttribute('src')).toBe('x.png');
      expect(img.hasAttribute('onerror')).toBe(false);
      const div = container.querySelector('#w-html > div') as HTMLElement;
      expect(div.hasAttribute('onclick')).toBe(false);
      expect(div.textContent).toBe('hi');
    });

    it('render_javascriptUrl_hrefIsRemovedButLinkTextKept', () => {
      const { container } = render(
        <ALMHtmlWidget widget={makeWidget({ html: '<a href="javascript:alert(1)">click</a>' })} />
      );

      const anchor = container.querySelector('a') as HTMLAnchorElement;
      expect(anchor.hasAttribute('href')).toBe(false);
      expect(anchor.textContent).toBe('click');
    });

    it('render_iframeAndSvgOnload_areStripped', () => {
      const { container } = render(
        <ALMHtmlWidget
          widget={makeWidget({
            html: '<iframe src="https://evil.example"></iframe><svg onload="alert(1)"><circle r="1"></circle></svg>',
          })}
        />
      );

      expect(container.querySelector('iframe')).toBeNull();
      expect(container.querySelector('svg')?.hasAttribute('onload')).toBe(false);
    });

    it('render_safeMarkup_isPreserved', () => {
      const { container } = render(
        <ALMHtmlWidget
          widget={makeWidget({
            html: '<h2 class="title">Hello</h2><p><strong>bold</strong> <a href="https://example.com/x">link</a></p>',
          })}
        />
      );

      expect(container.querySelector('#w-html')?.innerHTML).toBe(
        '<h2 class="title">Hello</h2><p><strong>bold</strong> <a href="https://example.com/x">link</a></p>'
      );
    });

    it('render_noHtmlAttribute_rendersEmptyHost', () => {
      const { container } = render(<ALMHtmlWidget widget={makeWidget({ css: 'a{}' })} />);

      expect((container.querySelector('#w-html') as HTMLElement).innerHTML).toBe('');
    });

    it('render_widgetWithoutAttributes_rendersEmptyHostAndEmptyDefaults', () => {
      const { container } = render(<ALMHtmlWidget widget={makeWidget(undefined)} />);

      expect((container.querySelector('#w-html') as HTMLElement).innerHTML).toBe('');
      expect(mockUseStyleInjection).toHaveBeenCalledWith('', 'w-html');
      expect(mockUseScriptExecution).toHaveBeenCalledWith('', 'w-html');
    });
  });

  describe('sanitize call contract', () => {
    let sanitizeSpy: jest.SpyInstance;

    beforeEach(() => {
      sanitizeSpy = jest.spyOn(DOMPurify, 'sanitize');
    });

    afterEach(() => {
      sanitizeSpy.mockRestore();
    });

    it('render_html_sanitizesExactHtmlStringWithNoExtraConfig', () => {
      const html = '<p>x</p><script>1</script>';
      render(<ALMHtmlWidget widget={makeWidget({ html })} />);

      expect(sanitizeSpy).toHaveBeenCalledTimes(1);
      expect(sanitizeSpy.mock.calls[0]).toEqual([html]);
    });

    it('render_sameHtmlRerender_doesNotSanitizeAgain', () => {
      const html = '<p>x</p>';
      const { rerender } = render(<ALMHtmlWidget widget={makeWidget({ html })} />);
      rerender(<ALMHtmlWidget widget={makeWidget({ html })} isInspectMode />);

      expect(sanitizeSpy).toHaveBeenCalledTimes(1);
    });

    it('render_htmlChanges_resanitizesAndRendersNewMarkup', () => {
      const { container, rerender } = render(<ALMHtmlWidget widget={makeWidget({ html: '<p>one</p>' })} />);
      rerender(<ALMHtmlWidget widget={makeWidget({ html: '<p>two</p><script>1</script>' })} />);

      expect(sanitizeSpy).toHaveBeenCalledTimes(2);
      expect(sanitizeSpy.mock.calls[1]).toEqual(['<p>two</p><script>1</script>']);
      expect(container.querySelector('#w-html')?.innerHTML).toBe('<p>two</p>');
    });
  });

  describe('css/js injection hooks', () => {
    it('render_cssAndJavascript_passedToHooksWithWidgetId', () => {
      render(
        <ALMHtmlWidget
          widget={makeWidget({ html: '<p/>', css: '.a{color:red}', javascript: 'run()' }, 'wid-7')}
        />
      );

      expect(mockUseStyleInjection).toHaveBeenCalledWith('.a{color:red}', 'wid-7');
      expect(mockUseScriptExecution).toHaveBeenCalledWith('run()', 'wid-7');
    });
  });

  describe('inspect mode overlay', () => {
    const hover = (container: HTMLElement) => fireEvent.mouseEnter(container.querySelector('section') as Element);

    it('render_inspectOnAndHovered_showsOverlayForWidgetWithMeasuredSize', () => {
      const widthSpy = jest
        .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
        .mockReturnValue(320);
      const heightSpy = jest
        .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
        .mockReturnValue(180);
      const { container } = render(
        <ALMHtmlWidget widget={makeWidget({ html: '' }, 'wid-3')} isInspectMode />
      );
      hover(container);

      const overlay = screen.getByTestId('inspect-overlay');
      expect(overlay).toHaveAttribute('data-widget-id', 'wid-3');
      expect(overlay).toHaveAttribute('data-width', '320');
      expect(overlay).toHaveAttribute('data-height', '180');
      widthSpy.mockRestore();
      heightSpy.mockRestore();
    });

    it('render_inspectOnNotHovered_hidesOverlay', () => {
      render(<ALMHtmlWidget widget={makeWidget({ html: '' })} isInspectMode />);

      expect(screen.queryByTestId('inspect-overlay')).toBeNull();
    });

    it('render_inspectOffHovered_hidesOverlay', () => {
      const { container } = render(<ALMHtmlWidget widget={makeWidget({ html: '' })} />);
      hover(container);

      expect(screen.queryByTestId('inspect-overlay')).toBeNull();
    });

    it('render_mouseLeaveAfterEnter_hidesOverlay', () => {
      const { container } = render(<ALMHtmlWidget widget={makeWidget({ html: '' })} isInspectMode />);
      const section = container.querySelector('section') as Element;
      fireEvent.mouseEnter(section);
      expect(screen.getByTestId('inspect-overlay')).toHaveAttribute('data-widget-id', 'w-html');
      fireEvent.mouseLeave(section);

      expect(screen.queryByTestId('inspect-overlay')).toBeNull();
    });
  });
});
