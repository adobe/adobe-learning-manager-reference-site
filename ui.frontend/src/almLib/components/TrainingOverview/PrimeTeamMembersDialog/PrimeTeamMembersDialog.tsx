/*
Copyright 2025 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import React, { useRef } from 'react';
import { GetTranslation } from '../../../utils/translationService';
import { CROSS_ICON } from '../../../utils/icons/CrossIcon';
import { ALMDialog } from '../../ALMDialog';
import styles from './PrimeTeamMembersDialog.module.css';

// Module-level counter so multiple simultaneously-mounted instances (course-page
// "Your team" card + an LP's inline team banner) never share the same title id.
let dialogInstanceCount = 0;

// Shared "View team members" dialog used by the course-page "Your team" card
// (PrimeTeamPanel) and the LP inline team banner (PrimeCourseItemContainer).
// Renders through the shared ALMDialog (unstyled — keeps this dialog's own pixel-matched
// CSS) so overlay click-to-close, focus trap, Escape-to-close, and role="dialog"/
// aria-modal wiring aren't duplicated here.
const PrimeTeamMembersDialog: React.FC<{
  teamName: string;
  teamMembers: string[];
  onClose: () => void;
}> = ({ teamName, teamMembers, onClose }) => {
  const titleId = useRef(`team-members-dialog-title-${++dialogInstanceCount}`).current;

  return (
    <ALMDialog
      isOpen
      onClose={onClose}
      unstyled
      overlayClassName={styles.membersDialogOverlay}
      className={styles.membersDialog}
      ariaLabelledBy={titleId}
      automationId="team-members-dialog"
    >
      {/* Bottom-sheet drag handle — mobile only (hidden on desktop/tablet via CSS). */}
      <div className={styles.membersDialogHandle} aria-hidden="true" />
      <button
        className={styles.membersDialogClose}
        aria-label={GetTranslation('alm.overview.cancel', true)}
        data-automationid="team-members-dialog-close"
        onClick={onClose}
      >
        <CROSS_ICON />
      </button>
      <div className={styles.membersDialogTitle} id={titleId}>
        <span className={styles.membersDialogTitleName} title={teamName}>
          {teamName}
        </span>
        <span className={styles.membersDialogTitleSuffix}>
          ({GetTranslation('alm.overview.yourTeam', true)})
        </span>
      </div>
      <div className={styles.membersDialogBody}>
        <div className={styles.membersDialogText}>
          {GetTranslation('alm.overview.team.assigned.intro', true)}
        </div>
        <div className={styles.membersDialogText}>
          {GetTranslation('alm.overview.team.assigned.submitInfo', true)}
        </div>
        <div className={styles.membersGroup}>
          <div className={styles.membersHeading}>
            {GetTranslation('alm.overview.team.teamMembers', true)} ({teamMembers.length})
          </div>
          <ol className={styles.membersList}>
            {teamMembers.map((member, index) => (
              <li key={index}>
                <span className={styles.memberName} title={member}>
                  {member}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </ALMDialog>
  );
};

export default PrimeTeamMembersDialog;
