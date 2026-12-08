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
import styles from './ALMWidgetEmptyState.module.css';

interface ALMWidgetEmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

const ALMWidgetEmptyState: React.FC<ALMWidgetEmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className={styles.emptyState}>
    <div className={styles.content}>
      <div className={styles.iconWrapper}>{icon}</div>
      <span className={styles.title}>{title}</span>
      {description && <span className={styles.description}>{description}</span>}
      {actionLabel && onAction && (
        <button className={styles.actionButton} onClick={onAction}>
          {actionLabel} &rsaquo;
        </button>
      )}
    </div>
  </div>
);

export default ALMWidgetEmptyState;
