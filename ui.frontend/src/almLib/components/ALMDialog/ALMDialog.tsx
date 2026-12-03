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
import React, { useEffect } from 'react';
import {
  useOptionalDialog,
  DialogContextType,
} from '../../contextProviders/ALMDialogContextProvider';
import { Content, View } from '@react-spectrum/view';
import { Flex } from '@react-spectrum/layout';
import styles from './ALMDialog.module.css';
import { useDeviceTypeContext } from '../../contextProviders/DeviceContextProvider';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { getBorderRadiusClass, getDirectionClass, getAnimationClass } from './ALMDialogHelper';

/** The legacy context-registry mode (open/closeDialog(id) via useDialog()) and the
 *  prop-controlled mode (isOpen/onClose passed directly) are mutually exclusive — a
 *  discriminated union makes the invalid in-between states (neither id nor isOpen;
 *  isOpen without onClose; both id and isOpen at once) impossible to write instead of
 *  silently doing the wrong thing at runtime. */
type ALMDialogModeProps =
  | {
      /** Legacy context-registry mode: open/closeDialog(id) from useDialog(). Requires
       *  a `DialogProvider` ancestor. */
      id: string;
      isOpen?: never;
      onClose?: never;
    }
  | {
      id?: never;
      /** Prop-controlled mode: pass isOpen/onClose directly instead of going through
       *  the id-based DialogContext registry — no `DialogProvider` ancestor required.
       *  Must be conditionally rendered by the caller (mounted only while open), not
       *  kept mounted with `isOpen` toggling true/false — see the `isOpen` prop's own
       *  note above `ALMDialogProps` for why. */
      isOpen: boolean;
      onClose: () => void;
    };

interface ALMDialogCommonProps {
  direction?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  height?: number;
  stickyPosition?: boolean;
  overlayClose?: boolean;
  borderRadius?: 'top' | 'bottom' | 'left' | 'right' | 'all';
  /** Accessible name for the dialog — always rendered (along with role="dialog" and
   *  aria-modal="true"), regardless of trapFocus, since those are correct for every
   *  modal overlay. */
  ariaLabel?: string;
  ariaLabelledBy?: string;
  /** Enables focus-trap + Tab cycling + Escape-to-close (via the shared useFocusTrap
   *  hook). Independent of accessibility labeling (role/aria-modal/aria-label are
   *  always rendered — see above) and independent of which state mode is used.
   *  Defaults to true when prop-controlled (isOpen supplied), since that's always a
   *  new consumer; defaults to false for the legacy id/context mode so existing
   *  usages are unaffected unless explicitly opted in. */
  trapFocus?: boolean;
  /** Skip ALMDialog's own overlay/box CSS classes and inline sizing entirely — the caller
   *  supplies its own via overlayClassName/className while still getting the shared
   *  behavior (overlay click-to-close, focus trap, Escape-to-close, aria wiring, scroll
   *  lock). Lets callers with their own pixel-matched dialog CSS reuse this component
   *  without fighting ALMDialog's default sizing/animation rules. Note: direction,
   *  height, stickyPosition, borderRadius and the slide/fade animation are no-ops in
   *  this mode (they only apply to ALMDialog's own default box styling). */
  unstyled?: boolean;
  overlayClassName?: string;
  className?: string;
  /** data-automationid applied to the overlay/backdrop div — matches the convention the
   *  migrated team-submission dialogs already use (data-automationid="x-dialog" on the
   *  overlay, with inner elements carrying their own more specific automation ids). */
  automationId?: string;
  children: React.ReactNode;
}

type ALMDialogProps = ALMDialogModeProps & ALMDialogCommonProps;

interface ALMDialogFooterProps {
  align?: 'left' | 'center' | 'right';
}

export const ALMDialog: React.FC<ALMDialogProps> = ({
  id,
  isOpen: isOpenProp,
  onClose,
  direction,
  height,
  stickyPosition = false,
  overlayClose = true,
  borderRadius = 'all',
  ariaLabel,
  ariaLabelledBy,
  trapFocus,
  unstyled = false,
  overlayClassName = '',
  className = '',
  automationId,
  children,
}) => {
  const deviceContext = useDeviceTypeContext();
  const isControlled = isOpenProp !== undefined;
  // The id/context registry (useDialog()) requires a DialogProvider ancestor — genuinely
  // required for legacy `id` mode, but prop-controlled callers shouldn't be forced to
  // mount one just to use this component in isolation/tests. useOptionalDialog() never
  // throws (undefined outside a provider); only re-throw here for the mode that
  // actually needs the provider, so a missing provider still fails loudly instead of
  // silently rendering nothing.
  const dialogContext: DialogContextType | undefined = useOptionalDialog();
  if (!isControlled && !dialogContext) {
    throw new Error('ALMDialog with `id` must be used within a DialogProvider');
  }
  const isDialogOpen = isControlled ? !!isOpenProp : !!(id && dialogContext?.isOpen(id));
  // See the trapFocus prop doc above: opt-in for legacy id/context mode, on by default
  // for prop-controlled (new) usage.
  const shouldTrapFocus = trapFocus ?? isControlled;

  const handleClose = () => {
    if (isControlled) {
      onClose?.();
    } else if (id) {
      dialogContext?.closeDialog(id);
    }
  };

  // Only ever runs the "open" branch — ALMDialog must be conditionally rendered by its
  // caller (mounted only while isDialogOpen is true; see the isOpen prop doc above),
  // never kept mounted with isOpen toggling false. Registering the scroll-lock cleanup
  // only when the effect actually locked (inside this branch, not unconditionally)
  // means there's no stale-ref restore-to-0 possible on a hypothetical false->true
  // transition, and a local scrollPosition avoids the ref entirely.
  useEffect(() => {
    if (!isDialogOpen) {
      return;
    }
    const scrollPosition = window.scrollY;
    document.body.style.top = `-${scrollPosition}px`;
    document.body.classList.add(styles.noScroll);

    return () => {
      document.body.classList.remove(styles.noScroll);
      document.body.style.top = '';
      window.scrollTo(0, scrollPosition);
    };
  }, [isDialogOpen]);

  // Scroll locking is already handled above, so disable useFocusTrap's own (would
  // otherwise conflict/double-lock).
  const dialogRef = useFocusTrap<HTMLDivElement>({
    isOpen: shouldTrapFocus && isDialogOpen,
    onClose: handleClose,
    preventScroll: false,
  });

  if (!isDialogOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    // The overlay can be nested inside another clickable ancestor (e.g. a module row
    // with its own onClick) — always stop the click here so dismissing the dialog can
    // never also trigger whatever's behind/around it.
    e.stopPropagation();
    if (overlayClose) {
      handleClose();
    }
  };

  const borderRadiusClass = getBorderRadiusClass(borderRadius);
  const directionClass = getDirectionClass(direction, deviceContext);
  // No exit/closing animation — ALMDialog is only ever mounted while open (see the
  // isOpen prop doc above), so there's no "closing" state to animate; this always
  // resolves to the entrance (slide-in/fade-in) class.
  const animationClass = getAnimationClass(direction, deviceContext);

  const overlayClasses = unstyled
    ? overlayClassName
    : `${styles.almDialogOverlay} ${overlayClassName}`.trim();
  const dialogClasses = unstyled
    ? className
    : `${styles.almDialog} ${directionClass} ${borderRadiusClass} ${animationClass} ${className}`.trim();

  return (
    <div className={overlayClasses} onClick={handleOverlayClick} data-automationid={automationId}>
      <div
        className={dialogClasses}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        style={
          unstyled
            ? undefined
            : {
                minHeight: `${height ? height : ''}vh`,
                maxHeight: `${height ? height : 50}vh`,
                position: stickyPosition ? 'sticky' : 'relative',
              }
        }
        onClick={e => e.stopPropagation()}
        ref={dialogRef}
      >
        {children}
      </div>
    </div>
  );
};

export const ALMDialogHeader: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <View UNSAFE_className={styles.almDialogHeader}>
      <div className={styles.almDialogNotch}></div>
      {children}
    </View>
  );
};

export const ALMDialogContent: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Content UNSAFE_className={styles.almDialogContent}>{children}</Content>
);

export const ALMDialogFooter: React.FC<ALMDialogFooterProps> = ({ children, align }) => {
  const deviceContext = useDeviceTypeContext();
  return (
    <Flex
      direction="row"
      justifyContent={align || (deviceContext.isMobile ? 'space-around' : 'right')}
      UNSAFE_className={styles.almDialogFooter}
    >
      {children}
    </Flex>
  );
};
