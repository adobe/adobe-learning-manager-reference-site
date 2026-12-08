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
import { useCallback, useEffect, useRef } from 'react';

interface FocusableElement extends HTMLElement {
  disabled?: boolean;
}

export interface UseFocusTrapOptions {
  isOpen: boolean;
  onClose?: () => void;
  focusableSelectors?: string;
  onKeyDown?: (e: KeyboardEvent, container: HTMLElement) => void;
  onArrowNavigation?: (e: KeyboardEvent, container: HTMLElement) => void;
  preventScroll?: boolean;
  initialFocusIndex?: number;
  restoreFocus?: boolean;
}

export const useFocusTrap = <T extends HTMLElement>({
  isOpen,
  onClose,
  focusableSelectors = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
  onKeyDown,
  onArrowNavigation,
  preventScroll = true,
  initialFocusIndex = 0,
  restoreFocus = true,
}: UseFocusTrapOptions) => {
  const containerRef = useRef<T | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const hasRestoredFocusRef = useRef(false);

  // Keep the latest callbacks (and restoreFocus) in refs, updated every render without
  // being effect dependencies. Callers routinely pass new inline arrow functions on
  // every render — depending on them directly would re-run the keydown-listener effect
  // below (and its initial-focus side effect) on every unrelated parent re-render, not
  // just on real open/close transitions, yanking focus back to the first focusable
  // element each time.
  const onCloseRef = useRef(onClose);
  const onKeyDownRef = useRef(onKeyDown);
  const onArrowNavigationRef = useRef(onArrowNavigation);
  const restoreFocusRef = useRef(restoreFocus);
  useEffect(() => {
    onCloseRef.current = onClose;
    onKeyDownRef.current = onKeyDown;
    onArrowNavigationRef.current = onArrowNavigation;
    restoreFocusRef.current = restoreFocus;
  });

  // Reads everything through refs, so this callback's own identity never changes across
  // renders (empty deps) — that lets both effects below list it as a real dependency
  // instead of suppressing react-hooks/exhaustive-deps, without changing when either
  // effect actually re-runs (a stable-identity dependency never triggers a re-run on its
  // own). preventScroll: true on the restore-focus call so tearing a dialog down
  // alongside its page (route change, parent list re-render) can't also scroll the page
  // back to the old trigger's position.
  const restoreFocusIfNeeded = useCallback(() => {
    if (restoreFocusRef.current && previousFocusRef.current && !hasRestoredFocusRef.current) {
      hasRestoredFocusRef.current = true;
      previousFocusRef.current.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement;
      hasRestoredFocusRef.current = false;
      if (preventScroll) {
        document.body.style.overflow = 'hidden';
      }
    } else {
      restoreFocusIfNeeded();
      if (preventScroll) {
        document.body.style.overflow = '';
      }
    }

    return () => {
      if (preventScroll) {
        document.body.style.overflow = '';
      }
    };
  }, [isOpen, preventScroll, restoreFocusIfNeeded]);

  // Restore focus to the pre-open trigger when this component unmounts entirely —
  // covers callers that always pass isOpen: true and close by removing this component
  // from the tree, rather than toggling isOpen to false while staying mounted (the
  // effect above only restores on that latter transition). restoreFocusIfNeeded's
  // identity never changes (see above), so this dependency array never actually
  // triggers a re-run — the cleanup below still only ever fires on true unmount
  // (restoreFocusIfNeeded is itself a one-shot guarded by hasRestoredFocusRef either
  // way, so it also can't double-fire alongside the effect above).
  useEffect(() => {
    return () => {
      restoreFocusIfNeeded();
    };
  }, [restoreFocusIfNeeded]);

  useEffect(() => {
    if (!isOpen || !containerRef.current) return;

    const container = containerRef.current;

    const getFocusableElements = () => {
      const elements = container.querySelectorAll<FocusableElement>(focusableSelectors);
      return Array.from(elements).filter(el => {
        const style = window.getComputedStyle(el);
        return (
          !el.disabled &&
          style.display !== 'none' &&
          style.visibility !== 'hidden' &&
          style.opacity !== '0'
        );
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (onKeyDownRef.current) {
        onKeyDownRef.current(e, container);
        if (e.defaultPrevented) return;
      }

      // Handle arrow navigation if provided
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && onArrowNavigationRef.current) {
        onArrowNavigationRef.current(e, container);
        if (e.defaultPrevented) return;
      }

      switch (e.key) {
        case 'Tab': {
          const focusableElements = getFocusableElements();
          const firstFocusable = focusableElements[0];
          const lastFocusable = focusableElements[focusableElements.length - 1];
          const activeElement = document.activeElement;

          if (!e.shiftKey && activeElement === lastFocusable) {
            e.preventDefault();
            firstFocusable?.focus();
          } else if (e.shiftKey && activeElement === firstFocusable) {
            e.preventDefault();
            lastFocusable?.focus();
          }
          break;
        }

        case 'Escape':
          if (onCloseRef.current) {
            e.preventDefault();
            onCloseRef.current();
          }
          break;
      }
    };

    container.addEventListener('keydown', handleKeyDown);

    // Set initial focus
    const focusableElements = getFocusableElements();
    if (focusableElements.length > 0) {
      const initialFocusElement =
        focusableElements[Math.min(initialFocusIndex, focusableElements.length - 1)];
      initialFocusElement?.focus();
    }

    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, focusableSelectors, initialFocusIndex]);

  return containerRef;
};
