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
import { IntlProvider } from 'react-intl';
import '@testing-library/jest-dom';
import ALMViewAnalysisPopup from '../../../almLib/components/Common/ALMViewAnalysisPopup/ALMViewAnalysisPopup';
import { getGoUrl } from '../../../almLib/utils/goUrls';
import { getAnalysisIframeUrl } from '../../../almLib/utils/lo-utils';
import { ToastQueue } from '@react-spectrum/toast';

const GEN_AI_USER_GUIDELINES_URL = 'https://www.adobe.com/go/adobe_gen_ai_guidelines_en';

jest.mock('@react-spectrum/toast', () => ({ ToastQueue: { negative: jest.fn() } }));

// ─── Mocks ───────────────────────────────────────────────────────────────────

jest.mock('../../../almLib/utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationReplaced: (key: string, repVal: string) =>
    key === 'alm.overview.sessionAnalysis.heading' ? `${repVal} - Analysis` : key,
}));

jest.mock('../../../almLib/utils/global', () => ({
  getALMConfig: () => ({ themeData: { name: 'default' } }),
  getModalTheme: jest.fn(() => ({})),
  getModalColorScheme: jest.fn(() => 'light'),
}));

jest.mock('../../../almLib/utils/lo-utils', () => ({
  getAnalysisIframeUrl: jest.fn((url: string) => url),
}));

jest.mock('../../../almLib/utils/goUrls', () => ({
  getGoUrl: jest.fn(() => 'https://www.adobe.com/go/adobe_gen_ai_guidelines_en'),
}));

jest.mock('../../../almLib/utils/icons/GenAiDisclaimerIcon', () => ({
  GEN_AI_DISCLAIMER_ICON: () => <svg data-testid="gen-ai-disclaimer-icon" />,
}));

jest.mock('@react-spectrum/provider', () => ({
  Provider: ({ children }: any) => <div>{children}</div>,
}));

jest.mock('@react-spectrum/text', () => ({
  Heading: ({ children }: any) => <h1>{children}</h1>,
  Text: ({ children }: any) => <span>{children}</span>,
}));

jest.mock('@react-spectrum/icon', () => ({
  Icon: ({ children }: any) => <span>{children}</span>,
}));

jest.mock('@react-spectrum/view', () => ({
  Content: ({ children }: any) => <div>{children}</div>,
}));

jest.mock('@react-spectrum/buttongroup', () => ({
  ButtonGroup: ({ children }: any) => <div>{children}</div>,
}));

// Mirrors the DialogTrigger mock already established for this exact
// "hidden trigger + render-prop dialog" pattern in
// PrimeCommunityAddPostDialogTrigger.spec.tsx — close() simulates the real
// DialogTrigger calling onOpenChange(false) when the dialog is dismissed.
jest.mock('@react-spectrum/dialog', () => ({
  DialogTrigger: ({ children, isOpen, onOpenChange }: any) => {
    const childArray = Array.isArray(children) ? children : [children];
    const trigger = childArray[0];
    const dialogFn = childArray[1];
    const close = () => onOpenChange?.(false);
    return (
      <div data-testid="dialog-trigger" data-is-open={String(isOpen)}>
        {trigger}
        {/* Exposes the real onOpenChange prop so tests can exercise the open (true) path too —
            the real Spectrum DialogTrigger would call this itself; our mock never does on its own. */}
        <button
          type="button"
          data-testid="mock-dialog-trigger-open-change-true"
          onClick={() => onOpenChange?.(true)}
        />
        <div>{typeof dialogFn === 'function' ? dialogFn(close) : null}</div>
      </div>
    );
  },
  Dialog: ({ children }: any) => <div data-testid="dialog">{children}</div>,
}));

jest.mock('@react-spectrum/button', () => ({
  ActionButton: ({ UNSAFE_className, excludeFromTabOrder, ...rest }: any) => (
    <button
      className={UNSAFE_className}
      data-exclude-from-tab-order={String(!!excludeFromTabOrder)}
      {...rest}
    />
  ),
  Button: ({ children, onPress, autoFocus, variant, isDisabled, ...rest }: any) => (
    <button
      onClick={onPress}
      autoFocus={autoFocus}
      data-variant={variant}
      disabled={isDisabled}
      {...rest}
    >
      {children}
    </button>
  ),
}));

// ─── Fixtures ────────────────────────────────────────────────────────────────

const defaultProps = {
  isOpen: true,
  onClose: jest.fn(),
  url: 'https://example.com/analysis/abc',
  analysisDownloadUrl:
    'https://s3.us-east-1.amazonaws.com/bucket/analysis.pdf?response-content-disposition=attachment%3B%20filename%3D%22analysis.pdf%22&X-Amz-Signature=abc',
  heading: 'Test Job Aid',
};

const renderComponent = (props: any = {}) =>
  render(
    <IntlProvider locale="en" messages={{}}>
      <ALMViewAnalysisPopup {...defaultProps} {...props} />
    </IntlProvider>
  );

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('ALMViewAnalysisPopup', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getAnalysisIframeUrl as jest.Mock).mockImplementation((url: string) => url);
    (getGoUrl as jest.Mock).mockReturnValue(GEN_AI_USER_GUIDELINES_URL);
  });

  describe('isOpen gate', () => {
    it('isOpenFalse_rendersNothing', () => {
      const { container } = renderComponent({ isOpen: false });
      expect(container.firstChild).toBeNull();
    });

    it('isOpenTrue_rendersDialogContent', () => {
      renderComponent();
      expect(screen.getByTestId('dialog')).toBeInTheDocument();
    });

    it('isOpenTrue_passesIsOpenDirectlyToDialogTrigger', () => {
      // DialogTrigger is driven by this prop directly (controlled), rather than via a
      // simulated click on a hidden trigger element.
      renderComponent();
      expect(screen.getByTestId('dialog-trigger').getAttribute('data-is-open')).toBe('true');
    });
  });

  describe('Content', () => {
    it('rendersHeadingWithHeadingPropAndAnalysisSuffix', () => {
      renderComponent({ heading: 'My Job Aid' });
      expect(screen.getByText('My Job Aid - Analysis')).toBeInTheDocument();
    });

    it('rendersIframeWithUrlAsSrcAndHeadingAsTitle', () => {
      renderComponent({ url: 'https://example.com/analysis/xyz', heading: 'My Job Aid' });
      const iframe = document.querySelector('iframe') as HTMLIFrameElement;
      expect(getAnalysisIframeUrl).toHaveBeenCalledWith('https://example.com/analysis/xyz');
      expect(iframe.getAttribute('src')).toBe('https://example.com/analysis/xyz');
      expect(iframe.getAttribute('title')).toBe('My Job Aid');
    });

    it('rendersAiDisclaimerTextAndIcon', () => {
      renderComponent();
      expect(getGoUrl).toHaveBeenCalledWith('adobe_gen_ai_guidelines');
      expect(screen.getByTestId('gen-ai-disclaimer-icon')).toBeInTheDocument();
      expect(
        screen.getByText(/This analysis is generated by AI and may occasionally be inaccurate\./)
      ).toBeInTheDocument();
    });

    it('rendersGuidelinesLinkPointingAtRealGenAiGuidelinesUrl', () => {
      renderComponent();
      const link = screen.getByText('Generative AI User Guidelines');
      expect(link.tagName).toBe('A');
      expect(link.getAttribute('href')).toBe(GEN_AI_USER_GUIDELINES_URL);
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    });

    it('rendersCloseButtonWithTranslatedLabel', () => {
      renderComponent();
      expect(screen.getByText('text.close')).toBeInTheDocument();
    });
  });

  describe('Closing', () => {
    it('clickingCloseButton_callsOnClose', () => {
      const onClose = jest.fn();
      renderComponent({ onClose });

      fireEvent.click(screen.getByText('text.close'));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    describe('Downloading analysis', () => {
      let clickSpy: jest.SpyInstance;
      let fetchSpy: jest.SpyInstance;

      beforeEach(() => {
        clickSpy = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
        fetchSpy = jest.spyOn(global, 'fetch');
      });

      afterEach(() => {
        jest.restoreAllMocks();
      });

      it('rendersAccentDownloadBeforeSecondaryClose', () => {
        renderComponent();
        const download = screen.getByRole('button', {
          name: 'alm.overview.sessionAnalysis.download',
        });
        const close = screen.getByText('text.close');
        expect(download.getAttribute('data-variant')).toBe('accent');
        expect(close.getAttribute('data-variant')).toBe('secondary');
        expect(download.nextElementSibling).toBe(close);
      });

      it('rendersWhiteDownloadIconBeforeTheDownloadLabel', () => {
        renderComponent();
        const button = screen.getByRole('button', {
          name: 'alm.overview.sessionAnalysis.download',
        });
        const svg = button.querySelector('svg');
        expect(svg).toHaveAttribute('viewBox', '0 0 28 28');
        expect(svg).toHaveAttribute('aria-hidden', 'true');
        expect(svg).toHaveAttribute('focusable', 'false');
        expect(svg?.querySelector('path')).toHaveAttribute('fill', 'white');
        expect(svg?.parentElement?.nextElementSibling).toBe(
          screen.getByText('alm.overview.sessionAnalysis.download')
        );
      });

      it('downloadAnalysis_signedUrl_startsNativeDownloadWithoutFetchOrBubbling', () => {
        let clickedLink: HTMLAnchorElement | undefined;
        clickSpy.mockImplementation(function (this: HTMLAnchorElement) {
          clickedLink = this;
          expect(this.getAttribute('href')).toBe(defaultProps.analysisDownloadUrl);
          expect(this.getAttribute('download')).toBe('');
          expect(this.target).toBe('_blank');
          expect(this.rel).toBe('noopener noreferrer');
          expect(this.parentElement).toBe(document.body);
        });
        const onClose = jest.fn();
        const ancestorClick = jest.fn();
        render(
          <IntlProvider locale="en" messages={{}}>
            <div onClick={ancestorClick}>
              <ALMViewAnalysisPopup {...defaultProps} onClose={onClose} />
            </div>
          </IntlProvider>
        );
        userEvent.click(
          screen.getByRole('button', { name: 'alm.overview.sessionAnalysis.download' })
        );
        expect(clickSpy).toHaveBeenCalledTimes(1);
        expect(clickedLink?.isConnected).toBe(false);
        expect(fetchSpy).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
        expect(ancestorClick).not.toHaveBeenCalled();
        expect(ToastQueue.negative).not.toHaveBeenCalled();
      });

      it.each([undefined, ''])('hidesDownloadWhenUrlIsMissing (%s)', analysisDownloadUrl => {
        renderComponent({ analysisDownloadUrl });
        expect(screen.queryByText('alm.overview.sessionAnalysis.download')).not.toBeInTheDocument();
        expect(screen.getByText('text.close')).toBeInTheDocument();
        expect(clickSpy).not.toHaveBeenCalled();
        expect(fetchSpy).not.toHaveBeenCalled();
      });

      it.each(['http://example.com/analysis.pdf', 's3://bucket/analysis.pdf', 'not-a-url'])(
        'downloadAnalysis_invalidUrl_showsErrorWithoutNavigation (%s)',
        analysisDownloadUrl => {
          renderComponent({ analysisDownloadUrl });
          userEvent.click(
            screen.getByRole('button', { name: 'alm.overview.sessionAnalysis.download' })
          );
          expect(clickSpy).not.toHaveBeenCalled();
          expect(fetchSpy).not.toHaveBeenCalled();
          expect(ToastQueue.negative).toHaveBeenCalledWith(
            'alm.overview.sessionAnalysis.downloadError',
            { timeout: 3000 }
          );
        }
      );

      it('downloadAnalysis_clickFailure_showsErrorAndRemovesTemporaryLink', () => {
        clickSpy.mockImplementationOnce(() => {
          throw new Error('Download initiation failed');
        });
        renderComponent();
        const button = screen.getByRole('button', {
          name: 'alm.overview.sessionAnalysis.download',
        });
        userEvent.click(button);
        expect(document.querySelector('a[download]')).toBeNull();
        expect(fetchSpy).not.toHaveBeenCalled();
        expect(ToastQueue.negative).toHaveBeenCalledWith(
          'alm.overview.sessionAnalysis.downloadError',
          { timeout: 3000 }
        );
        expect(button).not.toBeDisabled();
        expect(defaultProps.onClose).not.toHaveBeenCalled();
      });
    });

    it('dialogTriggerOnOpenChangeCalledWithTrue_doesNotCallOnClose', () => {
      const onClose = jest.fn();
      renderComponent({ onClose });

      fireEvent.click(screen.getByTestId('mock-dialog-trigger-open-change-true'));

      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('Event propagation (ancestor click handlers should not fire)', () => {
    it('clickingHeading_doesNotBubbleToAncestorOnClick', () => {
      const ancestorClickHandler = jest.fn();
      render(
        <IntlProvider locale="en" messages={{}}>
          <div onClick={ancestorClickHandler}>
            <ALMViewAnalysisPopup {...defaultProps} heading="My Job Aid" />
          </div>
        </IntlProvider>
      );

      fireEvent.click(screen.getByText('My Job Aid - Analysis'));

      expect(ancestorClickHandler).not.toHaveBeenCalled();
    });

    it('keyDownOnHeading_doesNotBubbleToAncestorOnKeyDown', () => {
      // Regression: without this, a keydown anywhere inside the open dialog (e.g. Enter
      // on the Close button) reached PrimeModuleItem's ancestor keydown handler and
      // launched the player instead of just interacting with the popup.
      const ancestorKeyDownHandler = jest.fn();
      render(
        <IntlProvider locale="en" messages={{}}>
          <div onKeyDown={ancestorKeyDownHandler}>
            <ALMViewAnalysisPopup {...defaultProps} heading="My Job Aid" />
          </div>
        </IntlProvider>
      );

      fireEvent.keyDown(screen.getByText('My Job Aid - Analysis'), { key: 'Enter' });

      expect(ancestorKeyDownHandler).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('hiddenTriggerButton_isExcludedFromTabOrderAndAriaHidden', () => {
      renderComponent();
      const hiddenTrigger = document.querySelector('button[aria-hidden="true"]');
      expect(hiddenTrigger?.getAttribute('data-exclude-from-tab-order')).toBe('true');
      expect(hiddenTrigger?.getAttribute('aria-hidden')).toBe('true');
    });

    it('disclaimerIcon_wrapperIsAriaHidden', () => {
      renderComponent();
      const icon = screen.getByTestId('gen-ai-disclaimer-icon');
      expect(icon.parentElement?.getAttribute('aria-hidden')).toBe('true');
    });

    it('separator_hasSeparatorRole', () => {
      const { container } = renderComponent();
      expect(container.querySelector('[role="separator"]')).not.toBeNull();
    });
  });
});
