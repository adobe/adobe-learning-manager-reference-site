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
import { render, screen, fireEvent, act } from '@testing-library/react';
import {
  ALMDialog,
  ALMDialogHeader,
  ALMDialogContent,
  ALMDialogFooter,
} from '@components/ALMDialog/ALMDialog';

const mockIsOpen = jest.fn();
const mockCloseDialog = jest.fn();

jest.mock('@contextProviders/ALMDialogContextProvider', () => ({
  useOptionalDialog: () => ({ isOpen: mockIsOpen, closeDialog: mockCloseDialog }),
}));

jest.mock('@contextProviders/DeviceContextProvider', () => ({
  useDeviceTypeContext: () => ({ isDesktop: true, isMobile: false, isTablet: false }),
  DeviceTypeProvider: ({ children }: any) => <>{children}</>,
}));

jest.mock('@react-spectrum/view', () => ({
  View: ({ children }: any) => <div>{children}</div>,
  Content: ({ children }: any) => <div>{children}</div>,
}));

jest.mock('@react-spectrum/layout', () => ({
  Flex: ({ children, justifyContent }: any) => <div data-justify={justifyContent}>{children}</div>,
}));

Object.defineProperty(window, 'scrollY', { writable: true, value: 0 });
window.scrollTo = jest.fn();

const renderDialog = (props: Partial<React.ComponentProps<typeof ALMDialog>> = {}) =>
  render(
    // The discriminated id/isOpen union is deliberately strict for real callers (see
    // ALMDialog.tsx) — this test helper spreads a loosely-typed partial props object
    // over a literal `id`, which no single union member can express, so it's cast here
    // rather than loosened for production code.
    <ALMDialog id="test-dialog" {...(props as any)}>
      <div>Dialog Content</div>
    </ALMDialog>
  );

describe('ALMDialog', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsOpen.mockReturnValue(true);
    window.scrollY = 100;
    document.body.classList.remove('noScroll');
    document.body.style.top = '';
  });

  it('render_dialogOpen_showsContent', () => {
    renderDialog();

    expect(screen.getByText('Dialog Content')).not.toBeNull();
  });

  it('render_dialogClosed_returnsNullImmediately', () => {
    // No more isClosing/animation timer — ALMDialog must be conditionally rendered by
    // its caller (mounted only while open), so closing means the caller stops
    // rendering it; there's nothing left here to animate or delay.
    mockIsOpen.mockReturnValue(true);
    const { rerender } = renderDialog();

    mockIsOpen.mockReturnValue(false);
    rerender(
      <ALMDialog id="test-dialog">
        <div>Dialog Content</div>
      </ALMDialog>
    );

    expect(screen.queryByText('Dialog Content')).toBeNull();
  });

  it('overlayClick_overlayCloseTrue_callsCloseDialog', () => {
    const { container } = renderDialog({ overlayClose: true });

    fireEvent.click(container.querySelector('.almDialogOverlay') as HTMLElement);

    expect(mockCloseDialog).toHaveBeenCalledWith('test-dialog');
  });

  it('overlayClick_overlayCloseFalse_noCloseDialog', () => {
    const { container } = renderDialog({ overlayClose: false });

    fireEvent.click(container.querySelector('.almDialogOverlay') as HTMLElement);

    expect(mockCloseDialog).not.toHaveBeenCalled();
  });

  it('overlayClick_nestedInsideClickableAncestor_doesNotBubbleToAncestorOnClick', () => {
    // ALMDialog can be rendered inside another clickable ancestor (e.g. a module row
    // with its own onClick) — clicking the overlay backdrop to dismiss the dialog must
    // never also trigger that ancestor's handler.
    const ancestorClickHandler = jest.fn();
    const { container } = render(
      <div onClick={ancestorClickHandler}>
        <ALMDialog id="test-dialog">
          <div>Dialog Content</div>
        </ALMDialog>
      </div>
    );

    fireEvent.click(container.querySelector('.almDialogOverlay') as HTMLElement);

    expect(ancestorClickHandler).not.toHaveBeenCalled();
  });

  it('isOpenPropControlled_overlayClick_callsOnCloseInsteadOfCloseDialog', () => {
    const onClose = jest.fn();
    const { container } = render(
      <ALMDialog isOpen onClose={onClose}>
        <div>Dialog Content</div>
      </ALMDialog>
    );

    fireEvent.click(container.querySelector('.almDialogOverlay') as HTMLElement);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockCloseDialog).not.toHaveBeenCalled();
  });

  it('isOpenPropFalse_rendersNothingImmediately', () => {
    // No more isClosing/animation timer — see the render_dialogClosed test above.
    const { rerender, container } = render(
      <ALMDialog isOpen onClose={jest.fn()}>
        <div>Dialog Content</div>
      </ALMDialog>
    );
    expect(screen.getByText('Dialog Content')).not.toBeNull();

    rerender(
      <ALMDialog isOpen={false} onClose={jest.fn()}>
        <div>Dialog Content</div>
      </ALMDialog>
    );

    expect(container.querySelector('.almDialogOverlay')).toBeNull();
  });

  it('isOpenPropMountedFalse_rendersNothingOnFirstMount', () => {
    // Mounting directly with isOpen={false} (rather than the caller conditionally
    // rendering it) must show nothing at all — no overlay flash, no scroll lock.
    const { container } = render(
      <ALMDialog isOpen={false} onClose={jest.fn()}>
        <div>Dialog Content</div>
      </ALMDialog>
    );

    expect(container.querySelector('.almDialogOverlay')).toBeNull();
    expect(document.body.classList.contains('noScroll')).toBe(false);
  });

  it('isOpenPropTrueToFalse_unstyledMode_overlayNotClickableOrMarkedAsDialog', () => {
    // Same "gone immediately" guarantee in unstyled mode too — no full-strength scrim
    // left behind blocking clicks after close.
    const onClose = jest.fn();
    const { rerender, container } = render(
      <ALMDialog isOpen onClose={onClose} unstyled overlayClassName="myOverlay">
        <div>Dialog Content</div>
      </ALMDialog>
    );
    expect(container.querySelector('.myOverlay')).not.toBeNull();

    rerender(
      <ALMDialog isOpen={false} onClose={onClose} unstyled overlayClassName="myOverlay">
        <div>Dialog Content</div>
      </ALMDialog>
    );

    expect(container.querySelector('.myOverlay')).toBeNull();
    expect(container.querySelector('[role="dialog"]')).toBeNull();
  });

  it('escapeKeyPressed_isOpenPropControlled_callsOnClose', () => {
    const onClose = jest.fn();
    render(
      <ALMDialog isOpen onClose={onClose}>
        <div>Dialog Content</div>
      </ALMDialog>
    );

    fireEvent.keyDown(document.querySelector('[role="dialog"]') as HTMLElement, {
      key: 'Escape',
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('idContextControlled_noTrapFocusOptIn_stillHasRoleAndAriaModal', () => {
    // role="dialog"/aria-modal are correct for every modal overlay, so they're always
    // rendered regardless of trapFocus — only the focus-trap/Escape/Tab-cycling
    // behavior itself (via useFocusTrap) is gated behind the trapFocus opt-in for
    // legacy id/context-controlled usage.
    const { container } = renderDialog();

    expect(container.querySelector('[role="dialog"]')).not.toBeNull();
    expect(container.querySelector('[aria-modal="true"]')).not.toBeNull();
  });

  it('idContextControlled_trapFocusOptIn_addsRoleAndAriaModal', () => {
    const { container } = renderDialog({ trapFocus: true, ariaLabel: 'Test dialog' });

    const dialog = container.querySelector('.almDialog') as HTMLElement;
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-label')).toBe('Test dialog');
  });

  it('unstyled_usesOnlyCallerSuppliedClassNames', () => {
    const { container } = render(
      <ALMDialog isOpen onClose={jest.fn()} unstyled overlayClassName="myOverlay" className="myBox">
        <div>Dialog Content</div>
      </ALMDialog>
    );

    expect(container.querySelector('.myOverlay')).not.toBeNull();
    expect(container.querySelector('.myBox')).not.toBeNull();
    expect(container.querySelector('.almDialogOverlay')).toBeNull();
    expect(container.querySelector('.almDialog')).toBeNull();
  });

  it('automationId_appliedToOverlay', () => {
    const { container } = render(
      <ALMDialog isOpen onClose={jest.fn()} automationId="my-test-dialog">
        <div>Dialog Content</div>
      </ALMDialog>
    );

    expect(container.querySelector('[data-automationid="my-test-dialog"]')).not.toBeNull();
  });

  it('dialogClick_propagationStopped_noCloseDialog', () => {
    const { container } = renderDialog({ overlayClose: true });

    fireEvent.click(container.querySelector('.almDialog') as HTMLElement);

    expect(mockCloseDialog).not.toHaveBeenCalled();
  });

  it('height_provided_setsMinAndMaxHeight', () => {
    const { container } = renderDialog({ height: 80 });

    const dialog = container.querySelector('.almDialog') as HTMLElement;
    expect(dialog.style.minHeight).toBe('80vh');
    expect(dialog.style.maxHeight).toBe('80vh');
  });

  it('height_notProvided_defaultsToFiftyVh', () => {
    const { container } = renderDialog();

    const dialog = container.querySelector('.almDialog') as HTMLElement;
    expect(dialog.style.maxHeight).toBe('50vh');
  });

  it('height_zero_defaultsToFiftyVh', () => {
    const { container } = renderDialog({ height: 0 });

    const dialog = container.querySelector('.almDialog') as HTMLElement;
    expect(dialog.style.maxHeight).toBe('50vh');
  });

  it('stickyPosition_true_appliesStickyStyle', () => {
    const { container } = renderDialog({ stickyPosition: true });

    expect((container.querySelector('.almDialog') as HTMLElement).style.position).toBe('sticky');
  });

  it('stickyPosition_false_appliesRelativeStyle', () => {
    const { container } = renderDialog({ stickyPosition: false });

    expect((container.querySelector('.almDialog') as HTMLElement).style.position).toBe('relative');
  });

  it('direction_top_appliesTopClass', () => {
    const { container } = renderDialog({ direction: 'top' });

    expect(container.querySelector('.almDialogTop')).not.toBeNull();
  });

  it('direction_bottom_appliesBottomClass', () => {
    const { container } = renderDialog({ direction: 'bottom' });

    expect(container.querySelector('.almDialogBottom')).not.toBeNull();
  });

  it('borderRadius_default_appliesAllClass', () => {
    const { container } = renderDialog();

    expect(container.querySelector('.almDialogBorderRadiusAll')).not.toBeNull();
  });

  it('borderRadius_top_appliesTopClass', () => {
    const { container } = renderDialog({ borderRadius: 'top' });

    expect(container.querySelector('.almDialogBorderRadiusTop')).not.toBeNull();
  });

  it('scroll_onOpen_savesPositionAndAddsNoScrollClass', () => {
    window.scrollY = 250;

    renderDialog();

    expect(document.body.style.top).toBe('-250px');
    expect(document.body.classList.contains('noScroll')).toBe(true);
  });

  it('scroll_onUnmount_restoresPositionAndRemovesNoScrollClass', () => {
    const { unmount } = renderDialog();

    act(() => { unmount(); });

    expect(window.scrollTo).toHaveBeenCalledWith(0, 100);
    expect(document.body.classList.contains('noScroll')).toBe(false);
  });

  it('scrollY500_neverCallsScrollToZero_andRestores500OnClose', () => {
    // Regression guard for the "page jumps to top on open" bug: a stale ref could
    // previously cause a spurious window.scrollTo(0, 0) around open. Using a local,
    // per-effect-run scroll position instead of a ref rules this out structurally.
    window.scrollY = 500;
    const { unmount } = renderDialog();

    expect(window.scrollTo).not.toHaveBeenCalledWith(0, 0);

    act(() => { unmount(); });

    expect(window.scrollTo).toHaveBeenCalledWith(0, 500);
    expect(window.scrollTo).not.toHaveBeenCalledWith(0, 0);
  });

  it('idDialogOutsideDialogProvider_stillThrows', () => {
    // Prop-controlled (isOpen) mode doesn't need a DialogProvider ancestor, but the
    // legacy `id` mode genuinely does — a missing provider must fail loudly rather
    // than silently rendering nothing (which useOptionalDialog's non-throwing return
    // would otherwise allow).
    const contextProviderModule = require('@contextProviders/ALMDialogContextProvider');
    const useOptionalDialogSpy = jest
      .spyOn(contextProviderModule, 'useOptionalDialog')
      .mockReturnValue(undefined);
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() =>
      render(
        <ALMDialog id="test-dialog">
          <div>Dialog Content</div>
        </ALMDialog>
      )
    ).toThrow('ALMDialog with `id` must be used within a DialogProvider');

    useOptionalDialogSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });
});

describe('ALMDialogHeader', () => {
  it('render_showsChildren', () => {
    render(<ALMDialogHeader><h1>Title</h1></ALMDialogHeader>);

    expect(screen.getByText('Title')).not.toBeNull();
  });
});

describe('ALMDialogContent', () => {
  it('render_showsChildren', () => {
    render(<ALMDialogContent><p>Body</p></ALMDialogContent>);

    expect(screen.getByText('Body')).not.toBeNull();
  });
});

describe('ALMDialogFooter', () => {
  it('render_withAlign_passesJustifyContentToFlex', () => {
    const { container } = render(
      <ALMDialogFooter align="left"><button>OK</button></ALMDialogFooter>
    );

    expect(container.querySelector('[data-justify="left"]')).not.toBeNull();
  });

  it('render_noAlign_desktop_usesRightJustify', () => {
    const { container } = render(
      <ALMDialogFooter><button>OK</button></ALMDialogFooter>
    );

    expect(container.querySelector('[data-justify="right"]')).not.toBeNull();
  });
});
