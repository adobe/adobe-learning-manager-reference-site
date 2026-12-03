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
import React, { useState } from 'react';
import ChevronDown from '@spectrum-icons/workflow/ChevronDown';
import ChevronUp from '@spectrum-icons/workflow/ChevronUp';
import { PrimeTeam } from '../../../models';
import { GetTranslation } from '../../../utils/translationService';
import { PrimeTeamMembersDialog } from '../PrimeTeamMembersDialog';
import styles from './PrimeTeamPanel.module.css';

const PrimeTeamPanel: React.FC<{
  team?: PrimeTeam | null;
}> = props => {
  const { team } = props;
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showMembers, setShowMembers] = useState(false);

  const toggle = () => {
    setIsCollapsed(prevState => !prevState);
  };

  const getCollapseOrExpandImage = () => {
    return isCollapsed ? <ChevronDown size="S" /> : <ChevronUp size="S" />;
  };

  // Absent `team` (unassigned) => empty name/members and the not-started body below.
  const teamName = team?.name ?? '';
  const teamMembers = team?.memberNames ?? [];
  const isAssignedToTeam = Boolean(team);

  const handleViewTeamMembers = () => setShowMembers(true);
  const closeMembersDialog = () => setShowMembers(false);

  const getTeamPanelBody = () => {
    if (isAssignedToTeam) {
      return (
        <div data-automationid="team-panel-assigned">
          <div
            className={styles.teamName}
            data-automationid="team-panel-team-name"
            title={teamName}
          >
            {teamName}
          </div>
          <div className={styles.message}>
            {GetTranslation('alm.overview.team.assigned.intro', true)}
          </div>
          <div className={styles.message}>
            {GetTranslation('alm.overview.team.assigned.submitInfo', true)}
          </div>
          <div className={styles.membersDivider} data-automationid="team-panel-members-divider" />
          <button
            className={styles.viewMembersLink}
            data-automationid="team-panel-view-members"
            onClick={handleViewTeamMembers}
          >
            {GetTranslation('alm.overview.team.viewMembers', true)}
          </button>
        </div>
      );
    }
    return (
      <div className={styles.message} data-automationid="team-panel-message">
        {GetTranslation('alm.overview.team.notStarted', true)}
      </div>
    );
  };

  return (
    <>
      <div
        className={`${styles.borderContainer} ${styles.paddingSeperatorForBorderContainer}`}
        data-automationid="team-panel-container"
      >
        <div
          className={
            isCollapsed
              ? styles.teamTextContainer
              : `${styles.teamTextContainer} ${styles.teamTextContainerExpanded}`
          }
          data-automationid="team-panel-header-row"
        >
          <div className={styles.teamText} data-automationid="team-panel-header">
            {GetTranslation('alm.overview.yourTeam', true)}
          </div>
          <button
            className={styles.chevron}
            data-automationid="toggleShowHide"
            onClick={toggle}
            aria-label={GetTranslation(
              isCollapsed ? 'alm.overview.team.expandAria' : 'alm.overview.team.collapseAria',
              true
            )}
            aria-expanded={!isCollapsed}
          >
            {getCollapseOrExpandImage()}
          </button>
        </div>
        {!isCollapsed && getTeamPanelBody()}
      </div>
      {showMembers && (
        <PrimeTeamMembersDialog
          teamName={teamName}
          teamMembers={teamMembers}
          onClose={closeMembersDialog}
        />
      )}
    </>
  );
};

export default PrimeTeamPanel;
