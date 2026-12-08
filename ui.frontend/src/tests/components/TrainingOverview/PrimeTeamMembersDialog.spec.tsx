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
import PrimeTeamMembersDialog from '@components/TrainingOverview/PrimeTeamMembersDialog/PrimeTeamMembersDialog';

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
}));

// PrimeTeamMembersDialog had no spec of its own before this file — it was only
// exercised indirectly via PrimeTeamPanel.spec.tsx and PrimeCourseItemContainer.spec.tsx.
describe('PrimeTeamMembersDialog', () => {
  const teamMembers = ['Clark Kent', 'Jane Doe'];

  it('rendered_showsTeamNameAndMemberList', () => {
    render(
      <PrimeTeamMembersDialog teamName="Team Falcons" teamMembers={teamMembers} onClose={jest.fn()} />
    );

    expect(screen.getByText(/Team Falcons/)).toBeInTheDocument();
    expect(screen.getByText('Clark Kent')).toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('alm.overview.team.teamMembers (2)')).toBeInTheDocument();
  });

  it('longTeamNameAndMemberNames_setTitleAttributeForHoverTooltip', () => {
    const longTeamName = 'A'.repeat(255);
    const longMemberName = 'B'.repeat(255);
    render(
      <PrimeTeamMembersDialog
        teamName={longTeamName}
        teamMembers={[longMemberName]}
        onClose={jest.fn()}
      />
    );

    expect(screen.getByText(longTeamName)).toHaveAttribute('title', longTeamName);
    expect(screen.getByText(longMemberName)).toHaveAttribute('title', longMemberName);
    // The "(Your team)" suffix stays a separate, always-visible node — not clamped.
    expect(screen.getByText('(alm.overview.yourTeam)')).toBeInTheDocument();
  });

  it('noMembers_showsEmptyListWithZeroCount', () => {
    render(<PrimeTeamMembersDialog teamName="Team Falcons" teamMembers={[]} onClose={jest.fn()} />);

    expect(screen.getByText('alm.overview.team.teamMembers (0)')).toBeInTheDocument();
    expect(document.querySelectorAll('.membersList li, [class*="membersList"] li')).toHaveLength(0);
  });

  it('closeButtonClicked_callsOnClose', () => {
    const onClose = jest.fn();
    render(
      <PrimeTeamMembersDialog teamName="Team Falcons" teamMembers={teamMembers} onClose={onClose} />
    );

    userEvent.click(document.querySelector('[data-automationid="team-members-dialog-close"]')!);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('overlayClicked_callsOnClose_dialogClickDoesNot', () => {
    const onClose = jest.fn();
    render(
      <PrimeTeamMembersDialog teamName="Team Falcons" teamMembers={teamMembers} onClose={onClose} />
    );

    userEvent.click(document.querySelector('[role="dialog"]')!);
    expect(onClose).not.toHaveBeenCalled();

    userEvent.click(document.querySelector('[data-automationid="team-members-dialog"]')!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('escapeKeyPressed_callsOnClose', () => {
    const onClose = jest.fn();
    render(
      <PrimeTeamMembersDialog teamName="Team Falcons" teamMembers={teamMembers} onClose={onClose} />
    );

    fireEvent.keyDown(document.querySelector('[role="dialog"]')!, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closedByUnmounting_restoresFocusToPreviouslyFocusedTrigger', () => {
    // PrimeTeamMembersDialog always renders with useFocusTrap's isOpen: true and is
    // closed by removing it from the tree (not by toggling isOpen) — this only
    // restores focus correctly via useFocusTrap's unmount-only restore effect.
    const trigger = document.createElement('button');
    trigger.textContent = 'View team';
    document.body.appendChild(trigger);
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    const { unmount } = render(
      <PrimeTeamMembersDialog teamName="Team Falcons" teamMembers={teamMembers} onClose={jest.fn()} />
    );
    expect(document.activeElement).not.toBe(trigger);

    act(() => {
      unmount();
    });

    expect(document.activeElement).toBe(trigger);
    document.body.removeChild(trigger);
  });

  it('twoInstancesMountedSimultaneously_haveDistinctTitleIds', () => {
    // Guards against a duplicate id="team-members-dialog-title" breaking the second
    // dialog's aria-labelledby binding if two instances are ever mounted at once.
    const { container: containerA } = render(
      <PrimeTeamMembersDialog teamName="Team Falcons" teamMembers={teamMembers} onClose={jest.fn()} />
    );
    const { container: containerB } = render(
      <PrimeTeamMembersDialog teamName="Team Titans" teamMembers={teamMembers} onClose={jest.fn()} />
    );

    const dialogA = containerA.querySelector('[role="dialog"]') as HTMLElement;
    const dialogB = containerB.querySelector('[role="dialog"]') as HTMLElement;
    const titleIdA = dialogA.getAttribute('aria-labelledby')!;
    const titleIdB = dialogB.getAttribute('aria-labelledby')!;

    expect(titleIdA).not.toBe(titleIdB);
    expect(document.getElementById(titleIdA)?.textContent).toContain('Team Falcons');
    expect(document.getElementById(titleIdB)?.textContent).toContain('Team Titans');
  });
});
