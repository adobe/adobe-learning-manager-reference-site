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
import { ReactNode, RefObject } from 'react';
import { ActionButton, Item, Menu, MenuTrigger } from '@adobe/react-spectrum';
import More from '@spectrum-icons/workflow/More';
import { TRAINING_ACTIONS_MENU_ID } from '../../../utils/floatingControls';
import styles from './MobileTrainingActions.module.css';

interface MobileTrainingAction {
  id: string;
  label: string;
  visible: boolean;
  render: () => ReactNode;
  onAction: () => void;
  disabled?: boolean;
}

interface MobileTrainingActionsProps {
  children: ReactNode;
  actions: MobileTrainingAction[];
  menuLabel: string;
  overflowTriggerRef?: RefObject<HTMLDivElement>;
}

export default function MobileTrainingActions({
  children,
  actions,
  menuLabel,
  overflowTriggerRef,
}: MobileTrainingActionsProps) {
  const eligibleActions = actions.filter(action => action.visible);
  const visibleActions = eligibleActions.length > 3 ? eligibleActions.slice(0, 2) : eligibleActions;
  const overflowActions = eligibleActions.length > 3 ? eligibleActions.slice(2) : [];

  return (
    <div className={styles.mobileActionRow}>
      <div className={styles.mobilePrimaryAction}>{children}</div>
      {visibleActions.map(action => (
        <div key={action.id} className={styles.mobileSecondaryAction}>
          {action.render()}
        </div>
      ))}
      {overflowActions.length > 0 && (
        <div ref={overflowTriggerRef} className={styles.mobileSecondaryAction}>
          <MenuTrigger direction="top" align="end">
            <ActionButton aria-label={menuLabel} UNSAFE_className={styles.mobileMoreButton}>
              <More size="S" />
            </ActionButton>
            <Menu
              id={TRAINING_ACTIONS_MENU_ID}
              aria-label={menuLabel}
              items={overflowActions}
              disabledKeys={overflowActions
                .filter(action => action.disabled)
                .map(action => action.id)}
              onAction={key => overflowActions.find(action => action.id === key)?.onAction()}
            >
              {action => <Item key={action.id}>{action.label}</Item>}
            </Menu>
          </MenuTrigger>
        </div>
      )}
    </div>
  );
}
