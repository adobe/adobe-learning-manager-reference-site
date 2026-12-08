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

import { useState } from 'react';
import { ALM_TOOLTIP } from '../../../utils/icons/AlmTooltip';
import { Tooltip } from '@react-spectrum/tooltip';
import { GetTranslation } from '../../../utils/translationService';

import styles from './ALMTooltip.module.css';

let tooltipIdCounter = 0;

const ALMTooltip: React.FC<{
  message: string;
}> = ({ message }) => {
  const [tooltipId] = useState(() => `alm-tooltip-${++tooltipIdCounter}`);

  return (
    <span
      className={styles.showOnHover}
      role="img"
      tabIndex={0}
      aria-label={GetTranslation('text.moreInformation')}
      aria-describedby={tooltipId}
      // A focusable info affordance (not a <button>, since it has no click
      // action). It can render inside a clickable ancestor (e.g. a module header
      // with role="button"); stop the click so revealing the tooltip never
      // bubbles up and triggers the ancestor's action (e.g. launching the player).
      onClick={e => e.stopPropagation()}
    >
      {<ALM_TOOLTIP />}
      <span className={styles.tooltip}>
        <Tooltip
          id={tooltipId}
          showIcon={true}
          placement={'bottom'}
          UNSAFE_className={styles.almTooltip}
          isOpen={true}
        >
          {message}
        </Tooltip>
      </span>
    </span>
  );
};

export default ALMTooltip;
