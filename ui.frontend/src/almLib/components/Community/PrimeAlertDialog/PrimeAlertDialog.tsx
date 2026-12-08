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
import { ActionButton } from '@react-spectrum/button';
import { AlertDialog, DialogTrigger } from '@react-spectrum/dialog';
import { Provider } from '@react-spectrum/provider';
import { useEffect, useRef } from 'react';
import styles from './PrimeAlertDialog.module.css';
import { getALMConfig, getModalColorScheme, getModalTheme, sendEvent } from '../../../utils/global';
import { PrimeEvent } from '../../../utils/widgets/common';

const PrimeAlertDialog = (props: any) => {
  const showDialog = useRef(false);
  const dialogGeneration = useRef(0);
  const themeName = getALMConfig().themeData?.name;
  let classes = '';
  if (props.classes) {
    classes = `${props.classes} ${styles.dialogButton} `;
  }

  useEffect(() => {
    if (!showDialog.current && props.show) {
      const launchDialog = document.getElementById('showAlert') as HTMLElement;
      launchDialog.click();
      showDialog.current = true;
      dialogGeneration.current += 1;
      sendEvent(PrimeEvent.ALM_DISABLE_NAV_CONTROLS);
    }
  }, [showDialog, props]);

  useEffect(
    () => () => {
      if (showDialog.current) sendEvent(PrimeEvent.ALM_ENABLE_NAV_CONTROLS);
      showDialog.current = false;
    },
    []
  );

  const hideDialog = () => {
    sendEvent(PrimeEvent.ALM_ENABLE_NAV_CONTROLS);
    showDialog.current = false;
  };
  const onPrimaryActionHandler = () => {
    if (!showDialog.current) return;
    hideDialog();
    if (typeof props.onPrimaryAction === 'function') {
      props.onPrimaryAction();
    }
  };

  const onSecondaryActionHandler = () => {
    if (!showDialog.current) return;
    hideDialog();
    if (typeof props.onSecondaryAction === 'function') {
      props.onSecondaryAction();
    }
  };

  return (
    props.show && (
      <Provider theme={getModalTheme(themeName)} colorScheme={getModalColorScheme(themeName)}>
        <DialogTrigger
          onOpenChange={isOpen => {
            // Spectrum closes before invoking a button action; let that action run first.
            if (!isOpen) {
              const generation = dialogGeneration.current;
              Promise.resolve().then(() => {
                if (generation === dialogGeneration.current) onSecondaryActionHandler();
              });
            }
          }}
        >
          <ActionButton
            id="showAlert"
            UNSAFE_className={styles.primeAlertDialogButton}
          ></ActionButton>
          <AlertDialog
            variant={props.variant}
            title={props.title}
            primaryActionLabel={props.primaryActionLabel}
            onPrimaryAction={onPrimaryActionHandler}
            secondaryActionLabel={props.secondaryActionLabel}
            onSecondaryAction={onSecondaryActionHandler}
            onCancel={onSecondaryActionHandler}
            autoFocusButton="primary"
            UNSAFE_className={classes}
          >
            {props.body}
          </AlertDialog>
        </DialogTrigger>
      </Provider>
    )
  );
};

export default PrimeAlertDialog;
