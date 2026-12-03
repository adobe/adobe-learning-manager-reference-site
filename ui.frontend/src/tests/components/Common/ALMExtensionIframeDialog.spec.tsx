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
import { render, screen, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import { sendEvent } from '@utils/global';
import ALMExtensionIframeDialog from '@components/Common/ALMExtensionIframeDialog/ALMExtensionIframeDialog';

const mockShowAlertClick = jest.fn();

jest.mock('@utils/global', () => ({
  ...jest.requireActual('@utils/global'),
  sendEvent: jest.fn(),
  getALMConfig: () => (globalThis as any).__testALMConfig || {},
}));

jest.mock('@react-spectrum/provider', () => ({
  Provider: ({ children }: any) => <div data-testid="provider">{children}</div>,
}));
jest.mock('@react-spectrum/button', () => ({
  ActionButton: ({ id }: any) => <button id={id} onClick={() => mockShowAlertClick()} />,
}));
jest.mock('@react-spectrum/dialog', () => ({
  DialogContainer: ({ children, onDismiss }: any) => (
    <div data-testid="dialog-container">
      <button data-testid="dismiss" onClick={() => onDismiss()} />
      {children}
    </div>
  ),
  Dialog: ({ children, UNSAFE_className }: any) => (
    <div className={UNSAFE_className}>{children}</div>
  ),
}));
jest.mock('@react-spectrum/text', () => ({
  Heading: ({ children }: any) => <h2>{children}</h2>,
}));
jest.mock('@react-spectrum/divider', () => ({ Divider: () => <hr /> }));
jest.mock('@react-spectrum/view', () => ({
  Content: ({ children }: any) => <div>{children}</div>,
}));

const mockSendEvent = sendEvent as jest.Mock;
const mockGetALMConfig = { mockReturnValue: (v: any) => ((globalThis as any).__testALMConfig = v) };

const makeToken = (payload: any) => `h.${btoa(JSON.stringify(payload))}.s`;

const extension: any = {
  localizedMetadata: [
    { locale: 'en_US', label: 'English label' },
    { locale: 'fr_FR', label: 'Etiquette' },
  ],
};

const postFromIframe = (data: any) => {
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data }));
  });
};

describe('ALMExtensionIframeDialog', () => {
  const onClose = jest.fn();
  const onProceed = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    mockGetALMConfig.mockReturnValue({});
    window.innerWidth = 1280;
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const renderDialog = (props: any = {}, locale = 'en-US') =>
    render(
      <IntlProvider locale={locale}>
        <ALMExtensionIframeDialog
          href="https://ext.example.com/app"
          classes="extensionDialog"
          onClose={onClose}
          onProceed={onProceed}
          extension={extension}
          action="enroll"
          {...props}
        />
      </IntlProvider>
    );

  const flush = () => act(() => void jest.advanceTimersByTime(0));

  describe('mount behaviour', () => {
    it('mount_always_disablesNavControlsOnce', () => {
      renderDialog();
      expect(mockSendEvent.mock.calls.filter(c => c[0] === 'ALM_DISABLE_NAV_CONTROLS')).toHaveLength(1);
      expect(mockSendEvent.mock.calls.filter(c => c[0] === 'ALM_ENABLE_NAV_CONTROLS')).toHaveLength(0);
    });

    it('mount_withExtension_autoClicksShowAlertButtonOnce', () => {
      const { rerender } = renderDialog();
      expect(mockShowAlertClick).toHaveBeenCalledTimes(1);
      rerender(
        <IntlProvider locale="en-US">
          <ALMExtensionIframeDialog
            href="https://ext.example.com/other"
            classes="extensionDialog"
            onClose={onClose}
            onProceed={onProceed}
            extension={extension}
            action="enroll"
          />
        </IntlProvider>
      );
      expect(mockShowAlertClick).toHaveBeenCalledTimes(1);
    });

    it('render_withHref_setsIframeSrc', () => {
      const { container } = renderDialog();
      expect(container.querySelector('iframe')).toHaveAttribute('src', 'https://ext.example.com/app');
    });

    it('render_withClasses_appliesClassesToDialog', () => {
      const { container } = renderDialog({ classes: 'extensionDialog custom-x' });
      expect(container.querySelector('.extensionDialog')).toHaveClass('custom-x');
    });

    it('render_localeFrench_showsFrenchLabel', () => {
      renderDialog({}, 'fr-FR');
      expect(screen.getByRole('heading')).toHaveTextContent('Etiquette');
    });

    it('render_localeWithoutMatch_fallsBackToEnglishLabel', () => {
      renderDialog({}, 'de-DE');
      expect(screen.getByRole('heading')).toHaveTextContent('English label');
    });

    it('render_dismissFromContainer_closesWithEmptyMessageAfterTimeout', () => {
      renderDialog();
      mockSendEvent.mockClear();
      act(() => screen.getByTestId('dismiss').click());
      expect(mockSendEvent).toHaveBeenCalledWith('ALM_ENABLE_NAV_CONTROLS');
      expect(onClose).not.toHaveBeenCalled();
      flush();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith('');
    });

    // Production gap: with no `extension` the #showAlert button is never rendered, so
    // `launchDialog.click()` throws a TypeError on null. Intended: render nothing safely.
    it.skip('render_noExtension_doesNotThrow', () => {
      expect(() => renderDialog({ extension: undefined })).not.toThrow();
    });
  });

  describe('sizing', () => {
    it('sizing_desktopWithWidthAndHeight_usesGivenPercentages', () => {
      window.innerWidth = 1280;
      renderDialog({ width: '70', height: '60' });
      const wrapper = screen.getByTestId('dialog-container');
      expect(wrapper.style.width).toBe('70%');
      expect(wrapper.style.maxWidth).toBe('70%');
      expect(wrapper.style.height).toBe('60%');
      expect(wrapper.style.maxHeight).toBe('60%');
    });

    it('sizing_belowDesktop_forcesNinetyPercent', () => {
      window.innerWidth = 500;
      renderDialog({ width: '70', height: '60' });
      const wrapper = screen.getByTestId('dialog-container');
      expect(wrapper.style.width).toBe('90%');
      expect(wrapper.style.maxWidth).toBe('90%');
      expect(wrapper.style.height).toBe('90%');
      expect(wrapper.style.maxHeight).toBe('90%');
    });

    it.each([
      ['width', { height: '60' }],
      ['height', { width: '70' }],
    ])('sizing_missing%s_leavesSizeUntouched', (_n, props) => {
      renderDialog(props);
      const wrapper = screen.getByTestId('dialog-container');
      expect(wrapper.style.width).toBe('');
      expect(wrapper.style.height).toBe('');
    });

    it.each([
      ['Vivid', 'rgb(35, 35, 35)'],
      ['Carnival', 'rgb(245, 245, 245)'],
      ['Winter Sky', 'rgb(245, 245, 245)'],
      ['Midnight', 'rgb(41, 41, 41)'],
    ])('theme_%s_setsBackground', (name, expected) => {
      mockGetALMConfig.mockReturnValue({ themeData: { name } });
      renderDialog();
      expect(screen.getByTestId('dialog-container').style.backgroundColor).toBe(expected);
    });

    it('theme_noThemeData_doesNotSetBackground', () => {
      renderDialog();
      expect(screen.getByTestId('dialog-container').style.backgroundColor).toBe('');
    });
  });

  describe('postMessage handling', () => {
    it('message_enrollSuccess_proceedsWithTokenAndEnablesNav', () => {
      renderDialog();
      mockSendEvent.mockClear();
      const extToken = makeToken({ invokePoint: 'LEARNER_ENROLL', extResult: 1 });
      postFromIframe({ type: 'ALM_EXTENSION_APP', extToken });
      expect(onProceed).toHaveBeenCalledTimes(1);
      expect(onProceed).toHaveBeenCalledWith(extToken);
      expect(mockSendEvent).toHaveBeenCalledWith('ALM_ENABLE_NAV_CONTROLS');
      flush();
      expect(onClose).not.toHaveBeenCalled();
    });

    it('message_enrollSuccess_reallowsAutoLaunchOnNextPropsChange', () => {
      const { rerender } = renderDialog();
      postFromIframe({
        type: 'ALM_EXTENSION_APP',
        extToken: makeToken({ invokePoint: 'LEARNER_ENROLL', extResult: 1 }),
      });
      rerender(
        <IntlProvider locale="en-US">
          <ALMExtensionIframeDialog
            href="https://ext.example.com/next"
            classes="extensionDialog"
            onClose={onClose}
            onProceed={onProceed}
            extension={extension}
            action="enroll"
          />
        </IntlProvider>
      );
      expect(mockShowAlertClick).toHaveBeenCalledTimes(2);
    });

    it('message_enrollSuccessWithoutOnProceedFunction_doesNotThrow', () => {
      renderDialog({ onProceed: undefined });
      expect(() =>
        postFromIframe({
          type: 'ALM_EXTENSION_APP',
          extToken: makeToken({ invokePoint: 'LEARNER_ENROLL', extResult: 1 }),
        })
      ).not.toThrow();
    });

    it('message_enrollFailure_closesWithExtErrorAndDoesNotProceed', () => {
      renderDialog();
      mockSendEvent.mockClear();
      postFromIframe({
        type: 'ALM_EXTENSION_APP',
        extToken: makeToken({ invokePoint: 'LEARNER_ENROLL', extResult: 0, extError: 'quota exceeded' }),
      });
      expect(onProceed).not.toHaveBeenCalled();
      expect(mockSendEvent).toHaveBeenCalledWith('ALM_ENABLE_NAV_CONTROLS');
      flush();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith('quota exceeded');
    });

    it('message_enrollFailure_closesExactlyOnce', () => {
      renderDialog();
      postFromIframe({
        type: 'ALM_EXTENSION_APP',
        extToken: makeToken({ invokePoint: 'LEARNER_ENROLL', extResult: 2, extError: 'e' }),
      });
      flush();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(mockSendEvent.mock.calls.filter(c => c[0] === 'ALM_ENABLE_NAV_CONTROLS')).toHaveLength(1);
    });

    it('message_otherInvokePoint_closesWithNullAndDoesNotProceed', () => {
      renderDialog();
      postFromIframe({
        type: 'ALM_EXTENSION_APP',
        extToken: makeToken({ invokePoint: 'LEARNER_LAUNCH', extResult: 1 }),
      });
      expect(onProceed).not.toHaveBeenCalled();
      flush();
      expect(onClose).toHaveBeenCalledWith(null);
    });

    it('message_unparseableToken_closesWithNull', () => {
      renderDialog();
      postFromIframe({ type: 'ALM_EXTENSION_APP', extToken: 'not-a-jwt' });
      expect(onProceed).not.toHaveBeenCalled();
      flush();
      expect(onClose).toHaveBeenCalledWith(null);
    });

    it('message_noToken_closesWithNull', () => {
      renderDialog();
      postFromIframe({ type: 'ALM_EXTENSION_APP' });
      flush();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledWith(null);
    });

    it('message_closeWithoutOnCloseFunction_doesNotThrow', () => {
      renderDialog({ onClose: undefined });
      postFromIframe({ type: 'ALM_EXTENSION_APP' });
      expect(() => flush()).not.toThrow();
    });

    it('message_enableNavSentOnNonEnrollClose', () => {
      renderDialog();
      mockSendEvent.mockClear();
      postFromIframe({ type: 'ALM_EXTENSION_APP' });
      expect(mockSendEvent).toHaveBeenCalledWith('ALM_ENABLE_NAV_CONTROLS');
    });

    it.each([
      ['wrong type', { type: 'SOMETHING_ELSE', extToken: makeToken({ invokePoint: 'LEARNER_ENROLL', extResult: 1 }) }],
      ['missing type', { extToken: makeToken({ invokePoint: 'LEARNER_ENROLL', extResult: 1 }) }],
      ['null data', null],
      ['string data', 'ALM_EXTENSION_APP'],
    ])('message_%s_isIgnored', (_n, data) => {
      renderDialog();
      mockSendEvent.mockClear();
      postFromIframe(data);
      flush();
      expect(onProceed).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
      expect(mockSendEvent).not.toHaveBeenCalled();
    });

    // Production gap (security): handler never checks event.origin, so any window can
    // post a forged token. Intended: messages from a foreign origin must be ignored.
    it.skip('message_foreignOrigin_isIgnored', () => {
      renderDialog();
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', {
            origin: 'https://evil.example.com',
            data: {
              type: 'ALM_EXTENSION_APP',
              extToken: makeToken({ invokePoint: 'LEARNER_ENROLL', extResult: 1 }),
            },
          })
        );
      });
      expect(onProceed).not.toHaveBeenCalled();
    });

    it('unmount_removesMessageListener', () => {
      const { unmount } = renderDialog();
      act(() => unmount());
      mockSendEvent.mockClear();
      postFromIframe({
        type: 'ALM_EXTENSION_APP',
        extToken: makeToken({ invokePoint: 'LEARNER_ENROLL', extResult: 1 }),
      });
      flush();
      expect(onProceed).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
      expect(mockSendEvent).not.toHaveBeenCalled();
    });

    it('rerender_doesNotRegisterDuplicateListeners', () => {
      const { rerender } = renderDialog();
      rerender(
        <IntlProvider locale="en-US">
          <ALMExtensionIframeDialog
            href="x"
            classes="extensionDialog"
            onClose={onClose}
            onProceed={onProceed}
            extension={extension}
            action="enroll"
          />
        </IntlProvider>
      );
      postFromIframe({ type: 'ALM_EXTENSION_APP' });
      flush();
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
