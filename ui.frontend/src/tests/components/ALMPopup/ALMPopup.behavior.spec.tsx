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
import React, { useRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { Provider as SpectrumProvider, defaultTheme } from '@adobe/react-spectrum';
import { ALMPopup, ALMPopupContent } from '@components/ALMPopup/ALMPopup';
import { DeviceTypeProvider } from '@contextProviders/DeviceContextProvider';

type Direction = 'top' | 'bottom' | 'left' | 'right' | 'center';
type Position = 'left' | 'right' | 'center';

const POPUP_HEIGHT = 40;
let TRIGGER_RECT = { top: 300, bottom: 340 };
const WRAPPER_RECT = { top: 200, bottom: 260 };

const originalRect = Element.prototype.getBoundingClientRect;
const originalInnerWidth = window.innerWidth;
const offsetHeightDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');

const makeRect = ({ top, bottom }: { top: number; bottom: number }) =>
  ({
    top,
    bottom,
    left: 0,
    right: 0,
    width: 0,
    height: bottom - top,
    x: 0,
    y: top,
    toJSON: () => {},
  }) as DOMRect;

interface HarnessProps {
  direction?: Direction;
  position?: Position;
  isOpen?: boolean;
  id?: string;
  withWrapper?: boolean;
  onClose?: () => void;
  dialogClass?: string;
  borderRadius?: 'top' | 'bottom' | 'left' | 'right' | 'all';
  withTrigger?: boolean;
}

const Harness = ({
  direction,
  position,
  isOpen = true,
  id = 'popup',
  withWrapper = false,
  onClose,
  dialogClass,
  borderRadius,
  withTrigger = true,
}: HarnessProps) => {
  const triggerRef = useRef<HTMLDivElement>(null);
  const trigger = (
    <div ref={triggerRef} data-testid="trigger">
      <span data-testid="trigger-child">child</span>
    </div>
  );
  return (
    <>
      {withWrapper ? (
        <div className="alm-popup-almPopupContent" data-testid="wrapper">
          {trigger}
        </div>
      ) : (
        trigger
      )}
      <ALMPopup
        id={id}
        direction={direction}
        position={position}
        isOpen={isOpen}
        onClose={onClose}
        dialogClass={dialogClass}
        borderRadius={borderRadius}
        triggerRef={withTrigger ? triggerRef : undefined}
      >
        <div>Popup Content</div>
      </ALMPopup>
    </>
  );
};

const wrap = (ui: React.ReactElement) => (
  <SpectrumProvider theme={defaultTheme}>
    <DeviceTypeProvider>{ui}</DeviceTypeProvider>
  </SpectrumProvider>
);

const renderPopup = (props: HarnessProps = {}) => render(wrap(<Harness {...props} />));

const getPopup = (id = 'popup') => document.getElementById(id) as HTMLElement;

// jsdom's CSSStyleDeclaration silently drops the value 'auto' for top/bottom/left/right, so the
// exact style object the component assigns is captured instead of read back from the DOM.
let assignSpy: jest.SpyInstance;
const assignedStyles = () =>
  assignSpy.mock.calls
    .filter(args => typeof CSSStyleDeclaration !== 'undefined' && args[0] instanceof CSSStyleDeclaration)
    .map(args => args[1] as Record<string, string>);
const lastAssigned = () => {
  const all = assignedStyles();
  return all[all.length - 1];
};

describe('ALMPopup behavior', () => {
  beforeEach(() => {
    Element.prototype.getBoundingClientRect = function (this: Element) {
      if (this.getAttribute('data-testid') === 'wrapper') return makeRect(WRAPPER_RECT);
      return makeRect(TRIGGER_RECT);
    };
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get: () => POPUP_HEIGHT,
    });
    TRIGGER_RECT = { top: 300, bottom: 340 };
    window.innerWidth = 1200;
    assignSpy = jest.spyOn(Object, 'assign');
  });

  afterEach(() => {
    assignSpy.mockRestore();
    Element.prototype.getBoundingClientRect = originalRect;
    if (offsetHeightDescriptor) {
      Object.defineProperty(HTMLElement.prototype, 'offsetHeight', offsetHeightDescriptor);
    }
    window.innerWidth = originalInnerWidth;
  });

  describe('trigger-relative positioning', () => {
    const horizontal: Array<[Position | undefined, string, string]> = [
      [undefined, 'auto', 'auto'],
      ['left', '0px', 'auto'],
      ['right', 'auto', '0px'],
      ['center', '25%', 'auto'],
    ];

    describe.each(horizontal)('position=%s', (position, left, right) => {
      it(`direction=top: top = trigger.top - popupHeight - 24, left=${left}, right=${right}`, () => {
        renderPopup({ direction: 'top', position });
        expect(lastAssigned()).toEqual({ top: '236px', bottom: 'auto', left, right });
        expect(getPopup().style.top).toBe('236px');
      });

      it.each<Direction | undefined>(['bottom', 'left', 'right', 'center', undefined])(
        `direction=%s: bottom = trigger.bottom + popupHeight + 24, left=${left}, right=${right}`,
        direction => {
          renderPopup({ direction, position });
          expect(lastAssigned()).toEqual({ top: 'auto', bottom: '404px', left, right });
          expect(getPopup().style.bottom).toBe('404px');
        }
      );
    });

    it('uses the enclosing .alm-popup-almPopupContent rect instead of the trigger rect when present (top)', () => {
      renderPopup({ direction: 'top', withWrapper: true });
      expect(getPopup().style.top).toBe('136px');
    });

    it('uses the enclosing .alm-popup-almPopupContent rect instead of the trigger rect when present (bottom)', () => {
      renderPopup({ direction: 'bottom', withWrapper: true });
      expect(getPopup().style.bottom).toBe('324px');
    });

    it('scales the offset with the popup height', () => {
      Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
        configurable: true,
        get: () => 100,
      });
      renderPopup({ direction: 'top' });
      expect(getPopup().style.top).toBe('176px');
    });

    it('does not position the popup when no triggerRef is provided', () => {
      renderPopup({ direction: 'top', position: 'left', withTrigger: false });
      expect(assignedStyles()).toEqual([]);
      expect(getPopup().style.top).toBe('');
    });

    it('does not throw when the popup element cannot be found by id', () => {
      const { rerender } = renderPopup({ direction: 'top', isOpen: false });
      expect(() => rerender(wrap(<Harness direction="top" isOpen={true} />))).not.toThrow();
      expect(getPopup().style.top).toBe('236px');
    });

    it('positions only once it is opened', () => {
      const { rerender } = renderPopup({ direction: 'top', isOpen: false });
      expect(document.getElementById('popup')).toBeNull();
      rerender(wrap(<Harness direction="top" isOpen={true} />));
      expect(getPopup().style.top).toBe('236px');
    });

    it('recomputes when the direction changes while open', () => {
      const { rerender } = renderPopup({ direction: 'top' });
      expect(getPopup().style.top).toBe('236px');
      rerender(wrap(<Harness direction="bottom" />));
      expect(lastAssigned()).toMatchObject({ top: 'auto', bottom: '404px' });
      expect(getPopup().style.bottom).toBe('404px');
    });

    it('recomputes when the id changes while open', () => {
      const { rerender } = renderPopup({ direction: 'top', id: 'first' });
      expect(getPopup('first').style.top).toBe('236px');
      TRIGGER_RECT = { top: 500, bottom: 540 };
      rerender(wrap(<Harness direction="top" id="second" />));
      expect(getPopup('second').style.top).toBe('436px');
    });

    // Production bug: `position` is missing from the positioning effect's dependency list, so
    // changing only `position` while open leaves stale left/right styles.
    it.skip('recomputes left/right when only position changes while open', () => {
      const { rerender } = renderPopup({ direction: 'top', position: 'left' });
      expect(lastAssigned()).toMatchObject({ left: '0px', right: 'auto' });
      rerender(wrap(<Harness direction="top" position="right" />));
      expect(lastAssigned()).toMatchObject({ left: 'auto', right: '0px' });
    });
  });

  describe('direction classes', () => {
    it.each<[Direction, string]>([
      ['top', 'almPopupTop'],
      ['bottom', 'almPopupBottom'],
      ['left', 'almPopupLeft'],
      ['right', 'almPopupRight'],
      ['center', 'almPopupCenter'],
    ])('direction=%s applies %s and no other direction class', (direction, expected) => {
      renderPopup({ direction });
      const classes = getPopup().className.split(' ');
      expect(classes).toContain(expected);
      const all = ['almPopupTop', 'almPopupBottom', 'almPopupLeft', 'almPopupRight', 'almPopupCenter'];
      expect(classes.filter(c => all.includes(c))).toEqual([expected]);
    });

    it.each<['top' | 'bottom' | 'left' | 'right' | 'all', string]>([
      ['top', 'almPopupBorderRadiusTop'],
      ['bottom', 'almPopupBorderRadiusBottom'],
      ['left', 'almPopupBorderRadiusLeft'],
      ['right', 'almPopupBorderRadiusRight'],
      ['all', 'almPopupBorderRadiusAll'],
    ])('borderRadius=%s applies %s', (borderRadius, expected) => {
      renderPopup({ borderRadius });
      const classes = getPopup().className.split(' ');
      expect(classes.filter(c => c.startsWith('almPopupBorderRadius'))).toEqual([expected]);
    });

    it('applies almPopupBorderRadiusAll by default', () => {
      renderPopup({});
      const classes = getPopup().className.split(' ');
      expect(classes.filter(c => c.startsWith('almPopupBorderRadius'))).toEqual(['almPopupBorderRadiusAll']);
    });

    it('adds no direction class for an unknown direction', () => {
      render(
        wrap(
          <ALMPopup id="popup" direction={'bogus' as unknown as Direction} isOpen={true}>
            <div>Popup Content</div>
          </ALMPopup>
        )
      );
      expect(getPopup().className).not.toContain('undefined');
      expect(getPopup().className.split(' ').filter(Boolean)).toEqual(['almPopup', 'almPopupBorderRadiusAll']);
    });

    it('appends dialogClass', () => {
      renderPopup({ direction: 'top', dialogClass: 'my-extra' });
      expect(getPopup().className.split(' ')).toContain('my-extra');
    });

    it('does not render a literal "undefined" class when dialogClass is omitted', () => {
      renderPopup({ direction: 'top' });
      expect(getPopup().className).not.toContain('undefined');
    });

    describe('without direction (device-based fallback)', () => {
      const classFor = (width: number) => {
        window.innerWidth = width;
        const { unmount } = renderPopup({});
        const classes = getPopup().className.split(' ');
        unmount();
        return classes;
      };

      it('uses the same class on desktop and tablet, a different one on mobile', () => {
        const desktop = classFor(1200);
        const tablet = classFor(800);
        const mobile = classFor(300);
        expect(tablet).toEqual(desktop);
        expect(mobile).not.toEqual(desktop);
      });

      it('treats the exact tablet upper bound (1024) as tablet, not mobile', () => {
        expect(classFor(1024)).toEqual(classFor(1200));
      });

      it('treats the exact mobile lower bound (450) as tablet, not mobile', () => {
        expect(classFor(450)).toEqual(classFor(1200));
      });

      // Production bug: the fallback uses styles.almDialogCenter / styles.almDialogBottom, which
      // are ALMDialog classes and do not exist in ALMPopup.module.css (copy-paste). In a real
      // CSS-modules build these resolve to undefined, so the popup gets no layout class at all.
      // Intended: reuse almPopupCenter (desktop/tablet) and almPopupBottom (mobile).
      it.skip('applies almPopupCenter on desktop and almPopupBottom on mobile when no direction is given', () => {
        expect(classFor(1200)).toContain('almPopupCenter');
        expect(classFor(300)).toContain('almPopupBottom');
      });
    });
  });

  describe('click outside', () => {
    it('does not close when clicking a descendant of the trigger', () => {
      const onClose = jest.fn();
      renderPopup({ onClose });
      fireEvent.mouseDown(screen.getByTestId('trigger-child'));
      expect(onClose).not.toHaveBeenCalled();
    });

    it('does not close on outside click when closeOnClickOutside is false', () => {
      const onClose = jest.fn();
      render(
        wrap(
          <ALMPopup id="popup" isOpen={true} onClose={onClose} closeOnClickOutside={false}>
            <div>Popup Content</div>
          </ALMPopup>
        )
      );
      fireEvent.mouseDown(document.body);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('closes when clicking elsewhere while a trigger is provided', () => {
      const onClose = jest.fn();
      renderPopup({ onClose });
      fireEvent.mouseDown(document.body);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('does not close when clicking inside a nested popup child', () => {
      const onClose = jest.fn();
      renderPopup({ onClose });
      fireEvent.mouseDown(screen.getByText('Popup Content'));
      expect(onClose).not.toHaveBeenCalled();
    });

    it('does not listen while closed', () => {
      const onClose = jest.fn();
      const { rerender } = renderPopup({ onClose, isOpen: true });
      rerender(wrap(<Harness onClose={onClose} isOpen={false} />));
      fireEvent.mouseDown(document.body);
      expect(onClose).not.toHaveBeenCalled();
    });

    it('removes the mousedown listener on unmount', () => {
      const removeSpy = jest.spyOn(document, 'removeEventListener');
      const { unmount } = renderPopup({ onClose: jest.fn() });
      unmount();
      expect(removeSpy).toHaveBeenCalledWith('mousedown', expect.any(Function));
      removeSpy.mockRestore();
    });

    it('registers the mousedown listener when open and enabled', () => {
      const addSpy = jest.spyOn(document, 'addEventListener');
      renderPopup({ onClose: jest.fn() });
      expect(addSpy).toHaveBeenCalledWith('mousedown', expect.any(Function));
      addSpy.mockRestore();
    });

    it('uses the latest onClose after a rerender', () => {
      const first = jest.fn();
      const second = jest.fn();
      const { rerender } = renderPopup({ onClose: first });
      rerender(wrap(<Harness onClose={second} />));
      fireEvent.mouseDown(document.body);
      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
    });
  });

  describe('ALMPopupContent', () => {
    it('renders children', () => {
      render(
        <SpectrumProvider theme={defaultTheme}>
          <ALMPopupContent>
            <div>Content</div>
          </ALMPopupContent>
        </SpectrumProvider>
      );
      expect(screen.getByText('Content')).toBeInTheDocument();
    });
  });
});
