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
/***
 *
 * Please Do not use this Component.
 */

import { useState } from 'react';
import styles from './Badgr.module.css';
import { ActionButton, Button } from '@react-spectrum/button';
import { Content } from '@react-spectrum/view';
import { Dialog, DialogTrigger } from '@react-spectrum/dialog';
import { Heading } from '@react-spectrum/text';
import { Provider } from '@react-spectrum/provider';
import { Picker } from '@react-spectrum/picker';
import { Item } from '@react-stately/collections';
import { theme as lightTheme } from '@react-spectrum/theme-light';
import { useIntl } from 'react-intl';
import icon from '../../../assets/images/badgr.svg';
import { GetTranslation } from '../../../utils/translationService';

const Badgr = (props: any) => {
  const [instance, setInstance] = useState('');
  const { formatMessage } = useIntl();

  return (
    <Provider theme={lightTheme} colorScheme={'light'}>
      <DialogTrigger isDismissable>
        <ActionButton UNSAFE_className={styles.badgr}>
          <img className={styles.badgrIcon} src={icon} alt="" />
          {formatMessage({ id: 'alm.badgr.configureBadgr' })}
        </ActionButton>
        {(close: any) => (
          <div className={styles.dialog}>
            <Dialog
              UNSAFE_className={styles.dialogBox}
              onDismiss={() => {
                close();
                setInstance('');
              }}
            >
              <Heading>
                <h3 className={styles.heading}>
                  {formatMessage({ id: 'alm.badgr.configureBadgr' })}
                </h3>
              </Heading>
              <Content>
                <div className={styles.badgrBody}>
                  <div className={styles.row}>
                    <div className={styles.left}>{formatMessage({ id: 'alm.badgr.status' })}</div>
                    <div className={styles.statusText}>
                      {formatMessage({ id: 'alm.badgr.notConnected' })}
                    </div>
                  </div>
                  <div className={styles.rowSelect}>
                    <div className={styles.left}>
                      {GetTranslation('alm.badgr.selectInstance', true)}
                    </div>
                    <Picker
                      UNSAFE_className={styles.picker}
                      placeholder={GetTranslation('alm.badgr.selectInstance', true)}
                      onSelectionChange={key => {
                        setInstance(JSON.stringify(key));
                      }}
                    >
                      <Item key="US">{formatMessage({ id: 'alm.badgr.region.us' })}</Item>
                      <Item key="EU">{formatMessage({ id: 'alm.badgr.region.eu' })}</Item>
                      <Item key="CA">{formatMessage({ id: 'alm.badgr.region.ca' })}</Item>
                      <Item key="AU">{formatMessage({ id: 'alm.badgr.region.au' })}</Item>
                    </Picker>
                    <Button variant="primary" UNSAFE_className={styles.btn} isDisabled={!instance}>
                      {formatMessage({ id: 'alm.badgr.connect' })}
                    </Button>
                  </div>
                  <div className={styles.row}>
                    <div className={styles.note}>{formatMessage({ id: 'alm.badgr.note' })}</div>
                  </div>
                </div>
              </Content>
            </Dialog>
          </div>
        )}
      </DialogTrigger>
    </Provider>
  );
};

export default Badgr;
