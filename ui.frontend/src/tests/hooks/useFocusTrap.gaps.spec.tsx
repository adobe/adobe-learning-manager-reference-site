/*
Copyright 2026 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import React from 'react';
import { render, act } from '@testing-library/react';
import { useFocusTrap, UseFocusTrapOptions } from '@hooks/useFocusTrap';

type Props = Partial<UseFocusTrapOptions> & { children?: React.ReactNode };

function Trap({ isOpen = true, children, ...rest }: Props) {
  const ref = useFocusTrap<HTMLDivElement>({ isOpen, ...rest });
  return (
    <div ref={ref} data-testid="trap">
      {children}
    </div>
  );
}

function press(el: HTMLElement, key: string, extras: Partial<KeyboardEventInit> = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extras });
  el.dispatchEvent(event);
  return event;
}

const activeId = () => document.activeElement?.getAttribute('data-testid');

// Hidden/disabled buttons surround the three genuinely focusable ones, in every position, so that
// dropping any single filter term changes which element is first (initial focus / Shift+Tab) or
// last (Tab) in the focusable list.
const FilteredButtons = () => (
  <>
    <button data-testid="lead-disabled" disabled>
      d
    </button>
    <button data-testid="lead-display" style={{ display: 'none' }}>
      d
    </button>
    <button data-testid="lead-visibility" style={{ visibility: 'hidden' }}>
      v
    </button>
    <button data-testid="lead-opacity" style={{ opacity: 0 }}>
      o
    </button>
    <button data-testid="a" style={{ opacity: 0.5 }}>
      A
    </button>
    <button data-testid="b">B</button>
    <button data-testid="c">C</button>
    <button data-testid="trail-disabled" disabled>
      d
    </button>
    <button data-testid="trail-display" style={{ display: 'none' }}>
      d
    </button>
    <button data-testid="trail-visibility" style={{ visibility: 'hidden' }}>
      v
    </button>
    <button data-testid="trail-opacity" style={{ opacity: 0 }}>
      o
    </button>
  </>
);

const ThreeButtons = () => (
  <>
    <button data-testid="b1">1</button>
    <button data-testid="b2">2</button>
    <button data-testid="b3">3</button>
  </>
);

describe('useFocusTrap gaps', () => {
  beforeEach(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });

  describe('getFocusableElements visibility/disabled filtering', () => {
    it('open_withHiddenAndDisabledLeadingButtons_focusesFirstVisibleEnabledButton', () => {
      render(
        <Trap>
          <FilteredButtons />
        </Trap>
      );

      expect(activeId()).toBe('a');
    });

    it('tab_onLastVisibleButtonWithHiddenTrailingButtons_wrapsToFirstVisibleButton', () => {
      const { getByTestId } = render(
        <Trap>
          <FilteredButtons />
        </Trap>
      );
      getByTestId('c').focus();

      const event = press(getByTestId('trap'), 'Tab');

      expect(event.defaultPrevented).toBe(true);
      expect(activeId()).toBe('a');
    });

    it('shiftTab_onFirstVisibleButtonWithHiddenTrailingButtons_wrapsToLastVisibleButton', () => {
      const { getByTestId } = render(
        <Trap>
          <FilteredButtons />
        </Trap>
      );
      getByTestId('a').focus();

      const event = press(getByTestId('trap'), 'Tab', { shiftKey: true });

      expect(event.defaultPrevented).toBe(true);
      expect(activeId()).toBe('c');
    });
  });

  describe('focusableSelectors', () => {
    it('defaultSelector_skipsNegativeTabindexElements', () => {
      render(
        <Trap>
          <div tabIndex={-1} data-testid="neg">
            n
          </div>
          <div tabIndex={0} data-testid="zero">
            z
          </div>
        </Trap>
      );

      expect(activeId()).toBe('zero');
    });

    it('customSelector_restrictsFocusableElementsToMatches', () => {
      render(
        <Trap focusableSelectors="a[href]">
          <button data-testid="btn">b</button>
          <a href="#x" data-testid="link">
            l
          </a>
        </Trap>
      );

      expect(activeId()).toBe('link');
    });
  });

  describe('initial focus on open', () => {
    it('open_defaultIndex_focusesFirstFocusable', () => {
      render(
        <Trap>
          <ThreeButtons />
        </Trap>
      );

      expect(activeId()).toBe('b1');
    });

    it('open_initialFocusIndexWithinRange_focusesThatElement', () => {
      render(
        <Trap initialFocusIndex={1}>
          <ThreeButtons />
        </Trap>
      );

      expect(activeId()).toBe('b2');
    });

    it('open_initialFocusIndexBeyondLength_clampsToLastElement', () => {
      render(
        <Trap initialFocusIndex={99}>
          <ThreeButtons />
        </Trap>
      );

      expect(activeId()).toBe('b3');
    });

    it('closed_doesNotMoveFocusIntoContainer', () => {
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      outside.focus();

      render(
        <Trap isOpen={false}>
          <ThreeButtons />
        </Trap>
      );

      expect(document.activeElement).toBe(outside);
      document.body.removeChild(outside);
    });

    it('open_noFocusableElements_doesNotThrowAndTabIsNotPrevented', () => {
      const { getByTestId } = render(
        <Trap>
          <span>nothing focusable</span>
        </Trap>
      );

      const event = press(getByTestId('trap'), 'Tab');

      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('restoreFocus', () => {
    let trigger: HTMLButtonElement;
    beforeEach(() => {
      trigger = document.createElement('button');
      document.body.appendChild(trigger);
      trigger.focus();
    });
    afterEach(() => {
      document.body.removeChild(trigger);
    });

    it('restoreFocusFalse_closeDoesNotReturnFocusToTrigger', () => {
      const { rerender } = render(
        <Trap restoreFocus={false}>
          <ThreeButtons />
        </Trap>
      );
      expect(document.activeElement).not.toBe(trigger);

      act(() => {
        rerender(
          <Trap isOpen={false} restoreFocus={false}>
            <ThreeButtons />
          </Trap>
        );
      });

      expect(document.activeElement).not.toBe(trigger);
    });

    it('restoreFocusFalse_unmountDoesNotReturnFocusToTrigger', () => {
      const { unmount } = render(
        <Trap restoreFocus={false}>
          <ThreeButtons />
        </Trap>
      );

      act(() => {
        unmount();
      });

      expect(document.activeElement).not.toBe(trigger);
    });

    it('closeThenUnmount_restoresFocusOnlyOnce', () => {
      const focusSpy = jest.spyOn(trigger, 'focus');
      const { rerender, unmount } = render(
        <Trap>
          <ThreeButtons />
        </Trap>
      );

      act(() => {
        rerender(
          <Trap isOpen={false}>
            <ThreeButtons />
          </Trap>
        );
      });
      act(() => {
        unmount();
      });

      expect(focusSpy).toHaveBeenCalledTimes(1);
      expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    });

    it('reopenThenCloseAgain_restoresFocusAgain', () => {
      const focusSpy = jest.spyOn(trigger, 'focus');
      const { rerender } = render(
        <Trap isOpen={true}>
          <ThreeButtons />
        </Trap>
      );
      const toggle = (isOpen: boolean) =>
        act(() => {
          rerender(
            <Trap isOpen={isOpen}>
              <ThreeButtons />
            </Trap>
          );
        });

      toggle(false);
      toggle(true);
      toggle(false);

      expect(focusSpy).toHaveBeenCalledTimes(2);
      expect(document.activeElement).toBe(trigger);
    });

    it('rerenderingWithRestoreFocusFalseBeforeClose_usesLatestRestoreFocusValue', () => {
      const { rerender } = render(
        <Trap restoreFocus={true}>
          <ThreeButtons />
        </Trap>
      );

      act(() => {
        rerender(
          <Trap isOpen={false} restoreFocus={false}>
            <ThreeButtons />
          </Trap>
        );
      });

      expect(document.activeElement).not.toBe(trigger);
    });
  });

  describe('key handling details', () => {
    it('tab_onMiddleElement_isNotPrevented', () => {
      const { getByTestId } = render(
        <Trap>
          <ThreeButtons />
        </Trap>
      );
      getByTestId('b2').focus();

      const event = press(getByTestId('trap'), 'Tab');

      expect(event.defaultPrevented).toBe(false);
      expect(activeId()).toBe('b2');
    });

    it('tab_withoutShiftOnFirstElement_isNotPrevented', () => {
      const { getByTestId } = render(
        <Trap>
          <ThreeButtons />
        </Trap>
      );

      const event = press(getByTestId('trap'), 'Tab');

      expect(event.defaultPrevented).toBe(false);
      expect(activeId()).toBe('b1');
    });

    it('shiftTab_onLastElement_isNotPrevented', () => {
      const { getByTestId } = render(
        <Trap>
          <ThreeButtons />
        </Trap>
      );
      getByTestId('b3').focus();

      const event = press(getByTestId('trap'), 'Tab', { shiftKey: true });

      expect(event.defaultPrevented).toBe(false);
      expect(activeId()).toBe('b3');
    });

    it('escape_withOnClose_preventsDefault', () => {
      const onClose = jest.fn();
      const { getByTestId } = render(
        <Trap onClose={onClose}>
          <ThreeButtons />
        </Trap>
      );

      const event = press(getByTestId('trap'), 'Escape');

      expect(event.defaultPrevented).toBe(true);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('escape_withoutOnClose_doesNotPreventDefault', () => {
      const { getByTestId } = render(
        <Trap>
          <ThreeButtons />
        </Trap>
      );

      const event = press(getByTestId('trap'), 'Escape');

      expect(event.defaultPrevented).toBe(false);
    });

    it('otherKey_doesNotCallOnClose', () => {
      const onClose = jest.fn();
      const { getByTestId } = render(
        <Trap onClose={onClose}>
          <ThreeButtons />
        </Trap>
      );

      press(getByTestId('trap'), 'a');

      expect(onClose).not.toHaveBeenCalled();
    });

    it('onKeyDownAndArrowNavigation_receiveEventAndContainer', () => {
      const onKeyDown = jest.fn();
      const onArrowNavigation = jest.fn();
      const { getByTestId } = render(
        <Trap onKeyDown={onKeyDown} onArrowNavigation={onArrowNavigation}>
          <ThreeButtons />
        </Trap>
      );
      const container = getByTestId('trap');

      const event = press(container, 'ArrowDown');

      expect(onKeyDown).toHaveBeenCalledWith(event, container);
      expect(onArrowNavigation).toHaveBeenCalledWith(event, container);
    });

    it('arrowKey_withoutArrowNavigation_doesNotThrowOrPreventDefault', () => {
      const { getByTestId } = render(
        <Trap>
          <ThreeButtons />
        </Trap>
      );

      const event = press(getByTestId('trap'), 'ArrowDown');

      expect(event.defaultPrevented).toBe(false);
    });

    it('nonArrowKey_doesNotCallOnArrowNavigation', () => {
      const onArrowNavigation = jest.fn();
      const { getByTestId } = render(
        <Trap onArrowNavigation={onArrowNavigation}>
          <ThreeButtons />
        </Trap>
      );

      press(getByTestId('trap'), 'Enter');

      expect(onArrowNavigation).not.toHaveBeenCalled();
    });

    it('onKeyDownPreventsDefaultOnTab_skipsWrapAround', () => {
      const onKeyDown = (e: KeyboardEvent) => e.preventDefault();
      const { getByTestId } = render(
        <Trap onKeyDown={onKeyDown}>
          <ThreeButtons />
        </Trap>
      );
      getByTestId('b3').focus();

      press(getByTestId('trap'), 'Tab');

      expect(activeId()).toBe('b3');
    });

    it('isOpenFalse_keyPressesAreNotHandled', () => {
      const onKeyDown = jest.fn();
      const { getByTestId } = render(
        <Trap isOpen={false} onKeyDown={onKeyDown}>
          <ThreeButtons />
        </Trap>
      );

      press(getByTestId('trap'), 'Tab');

      expect(onKeyDown).not.toHaveBeenCalled();
    });
  });
});
