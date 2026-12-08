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
import { useCallback, useEffect, useRef, useState } from 'react';
import { render, unmountComponentAtNode } from 'react-dom';
import { PrimeAlertDialog } from '../../components/Community/PrimeAlertDialog';

export enum VariantType {
  CONFIRMATION = 'confirmation',
  INFORMATION = 'information',
  DESTRUCTIVE = 'destructive',
  ERROR = 'error',
  WARNING = 'warning',
}

interface Confirmation {
  title: String;
  body: any;
  primaryActionLabel: String;
  secondaryActionLabel?: String;
  onPrimaryAction?: Function;
  onSecondaryAction?: Function;
  variant: string;
}

// Confirmations share one DOM container; replacing one must cancel its pending action.
let dismissActiveConfirmation: (() => void) | undefined;

const useConfirmationAlert = (): [
  (
    title: String,
    body: any,
    primaryActionLabel: String,
    secondaryActionLabel?: String,
    onPrimaryAction?: Function,
    onSecondaryAction?: Function,
    variantType?: string
  ) => void,
] => {
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const pendingConfirmation = useRef<Confirmation | null>(null);

  const onPrimaryActionHandler = useCallback(() => {
    const pending = pendingConfirmation.current;
    if (!pending) return;
    pendingConfirmation.current = null;
    setConfirmation(null);
    document.dispatchEvent(new Event('almEnableBackground'));
    pending.onPrimaryAction?.();
  }, []);

  const onSecondaryActionHandler = useCallback(() => {
    const pending = pendingConfirmation.current;
    if (!pending) return;
    pendingConfirmation.current = null;
    setConfirmation(null);
    document.dispatchEvent(new Event('almEnableBackground'));
    pending.onSecondaryAction?.();
  }, []);

  const almConfirmationAlert = useCallback(
    (
      title: String,
      body: any,
      primaryActionLabel: String,
      secondaryActionLabel?: String,
      onPrimaryAction?: Function,
      onSecondaryAction?: Function,
      variantType?: string
    ) => {
      dismissActiveConfirmation?.();
      dismissActiveConfirmation = onSecondaryActionHandler;
      const nextConfirmation = {
        title,
        body,
        primaryActionLabel,
        secondaryActionLabel: secondaryActionLabel || '',
        onPrimaryAction,
        onSecondaryAction,
        variant: variantType || VariantType.CONFIRMATION,
      };
      pendingConfirmation.current = nextConfirmation;
      setConfirmation(nextConfirmation);
      document.dispatchEvent(new Event('almDisableBackground'));
    },
    [onSecondaryActionHandler]
  );

  useEffect(() => {
    if (dismissActiveConfirmation !== onSecondaryActionHandler) return;
    const alertDialogContainer = document.getElementById('alertDialog');
    if (!alertDialogContainer) return;

    if (confirmation || alertDialogContainer.hasChildNodes()) {
      render(
        <PrimeAlertDialog
          variant={confirmation?.variant}
          title={confirmation?.title}
          body={confirmation?.body}
          primaryActionLabel={confirmation?.primaryActionLabel}
          secondaryActionLabel={confirmation?.secondaryActionLabel}
          onPrimaryAction={onPrimaryActionHandler}
          onSecondaryAction={onSecondaryActionHandler}
          show={Boolean(confirmation)}
          classes="confirmationAlert"
        />,
        alertDialogContainer
      );
    }
  }, [confirmation, onPrimaryActionHandler, onSecondaryActionHandler]);

  useEffect(
    () => () => {
      if (dismissActiveConfirmation !== onSecondaryActionHandler) return;
      dismissActiveConfirmation = undefined;
      const pending = pendingConfirmation.current;
      pendingConfirmation.current = null;
      const container = document.getElementById('alertDialog');
      if (container) unmountComponentAtNode(container);
      if (pending) {
        document.dispatchEvent(new Event('almEnableBackground'));
        pending.onSecondaryAction?.();
      }
    },
    [onSecondaryActionHandler]
  );

  return [almConfirmationAlert];
};

export { useConfirmationAlert };
