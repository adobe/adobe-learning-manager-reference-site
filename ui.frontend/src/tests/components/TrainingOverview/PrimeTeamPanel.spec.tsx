/**
Copyright 2025 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import PrimeTeamPanel from '@components/TrainingOverview/PrimeTeamPanel/PrimeTeamPanel';

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
}));

jest.mock('@spectrum-icons/workflow/ChevronDown', () => ({
  __esModule: true,
  default: () => <span data-testid="chevron-down" />,
}));

jest.mock('@spectrum-icons/workflow/ChevronUp', () => ({
  __esModule: true,
  default: () => <span data-testid="chevron-up" />,
}));

// PrimeTeamPanel had zero test coverage before this file.
describe('PrimeTeamPanel', () => {
  const assignedTeam = { id: 'team:1', name: 'Team Falcons', memberNames: ['Clark Kent', 'Jane Doe'] };

  it('teamAbsent_showsNotStartedMessage_hidesAssignedContent', () => {
    render(<PrimeTeamPanel team={null} />);

    expect(
      document.querySelector('[data-automationid="team-panel-message"]')?.textContent
    ).toBe('alm.overview.team.notStarted');
    expect(
      document.querySelector('[data-automationid="team-panel-assigned"]')
    ).not.toBeInTheDocument();
  });

  it('teamPresent_showsTeamNameAndViewMembersLink_hidesNotStartedMessage', () => {
    render(<PrimeTeamPanel team={assignedTeam} />);

    expect(
      document.querySelector('[data-automationid="team-panel-team-name"]')?.textContent
    ).toBe('Team Falcons');
    expect(
      document.querySelector('[data-automationid="team-panel-message"]')
    ).not.toBeInTheDocument();
  });

  it('longTeamName_setsTitleAttributeForHoverTooltip', () => {
    const longName = 'A'.repeat(255);
    render(<PrimeTeamPanel team={{ ...assignedTeam, name: longName }} />);

    expect(document.querySelector('[data-automationid="team-panel-team-name"]')).toHaveAttribute(
      'title',
      longName
    );
  });

  it('toggleButton_clicked_collapsesBodyAndSwapsChevronDirection', () => {
    render(<PrimeTeamPanel team={assignedTeam} />);

    // Expanded by default — chevron-up shown, body visible.
    expect(screen.getByTestId('chevron-up')).toBeInTheDocument();
    expect(document.querySelector('[data-automationid="team-panel-assigned"]')).toBeInTheDocument();

    userEvent.click(document.querySelector('[data-automationid="toggleShowHide"]') as HTMLElement);

    expect(screen.getByTestId('chevron-down')).toBeInTheDocument();
    expect(
      document.querySelector('[data-automationid="team-panel-assigned"]')
    ).not.toBeInTheDocument();
  });

  it('toggleButton_hasAccessibleNameAndExpandedState_flipsOnClick', () => {
    render(<PrimeTeamPanel team={assignedTeam} />);

    const toggleButton = document.querySelector(
      '[data-automationid="toggleShowHide"]'
    ) as HTMLElement;

    // Expanded by default.
    expect(toggleButton.getAttribute('aria-label')).toBe('alm.overview.team.collapseAria');
    expect(toggleButton.getAttribute('aria-expanded')).toBe('true');

    userEvent.click(toggleButton);

    expect(toggleButton.getAttribute('aria-label')).toBe('alm.overview.team.expandAria');
    expect(toggleButton.getAttribute('aria-expanded')).toBe('false');
  });

  it('viewMembersLink_clicked_opensTeamMembersDialogWithNameAndMembers', () => {
    render(<PrimeTeamPanel team={assignedTeam} />);

    userEvent.click(
      document.querySelector('[data-automationid="team-panel-view-members"]') as HTMLElement
    );

    const dialog = document.querySelector(
      '[data-automationid="team-members-dialog"]'
    ) as HTMLElement;
    expect(dialog).toBeInTheDocument();
    expect(dialog.textContent).toContain('Team Falcons');
    expect(dialog.textContent).toContain('Clark Kent');
    expect(dialog.textContent).toContain('Jane Doe');
  });

  it('viewMembersLink_clicked_dialogRootIsLabelledByItsVisibleTitle', () => {
    render(<PrimeTeamPanel team={assignedTeam} />);

    userEvent.click(
      document.querySelector('[data-automationid="team-panel-view-members"]') as HTMLElement
    );

    const dialogRoot = document.querySelector('[role="dialog"]') as HTMLElement;
    const labelledById = dialogRoot.getAttribute('aria-labelledby');
    expect(labelledById).toBeTruthy();
    expect(document.getElementById(labelledById as string)?.textContent).toContain('Team Falcons');
  });

  it('teamMembersDialog_closeInvoked_removesDialog', () => {
    render(<PrimeTeamPanel team={assignedTeam} />);

    userEvent.click(
      document.querySelector('[data-automationid="team-panel-view-members"]') as HTMLElement
    );
    expect(document.querySelector('[data-automationid="team-members-dialog"]')).toBeInTheDocument();

    // Clicking the dialog's overlay invokes onClose, exercising closeMembersDialog.
    userEvent.click(document.querySelector('[data-automationid="team-members-dialog"]')!);

    expect(
      document.querySelector('[data-automationid="team-members-dialog"]')
    ).not.toBeInTheDocument();
  });

  it('expanded_headerRowHasDividerClass_collapsedHasNone', () => {
    render(<PrimeTeamPanel team={assignedTeam} />);

    const headerRow = document.querySelector(
      '[data-automationid="team-panel-header-row"]'
    ) as HTMLElement;

    // Expanded by default — divider shown below the header, separating it from the body.
    expect(headerRow.className).toContain('teamTextContainerExpanded');

    userEvent.click(document.querySelector('[data-automationid="toggleShowHide"]') as HTMLElement);

    // Collapsed — nothing left to divide from, so the divider class drops off.
    expect(headerRow.className).not.toContain('teamTextContainerExpanded');
  });

  it('teamPresent_rendersDividerAboveViewMembersLink', () => {
    render(<PrimeTeamPanel team={assignedTeam} />);

    const divider = document.querySelector(
      '[data-automationid="team-panel-members-divider"]'
    ) as HTMLElement;
    const viewMembersLink = document.querySelector(
      '[data-automationid="team-panel-view-members"]'
    ) as HTMLElement;

    expect(divider).toBeInTheDocument();
    // DOCUMENT_POSITION_FOLLOWING means divider precedes viewMembersLink in the DOM — guards
    // against the divider being moved below/away from the link in a future change.
    const dividerPrecedesLink =
      divider.compareDocumentPosition(viewMembersLink) & Node.DOCUMENT_POSITION_FOLLOWING;
    expect(dividerPrecedesLink).toBeTruthy();
  });

  it('teamMembersDialog_escapeKeyPressed_closesDialog', () => {
    render(<PrimeTeamPanel team={assignedTeam} />);

    // Wrap in act() to flush the dialog-open state update and its resulting useFocusTrap
    // effect (keydown listener) before Escape is dispatched below.
    act(() => {
      userEvent.click(
        document.querySelector('[data-automationid="team-panel-view-members"]') as HTMLElement
      );
    });
    expect(document.querySelector('[data-automationid="team-members-dialog"]')).toBeInTheDocument();

    fireEvent.keyDown(document.querySelector('[role="dialog"]') as HTMLElement, {
      key: 'Escape',
    });

    expect(
      document.querySelector('[data-automationid="team-members-dialog"]')
    ).not.toBeInTheDocument();
  });
});
