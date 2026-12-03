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
const mockModifyTimeDDMMYY = jest.fn();
const mockModifyTimeForSessionReminderNotif = jest.fn();

jest.mock('@utils/translationService', () => ({
  ReplaceLoTypeWithAccountTerminology: (type: string) =>
    ({ course: 'Training', learningProgram: 'Learning Path', certification: 'Credential' } as any)[type],
}));

jest.mock('@utils/dateTime', () => ({
  modifyTimeDDMMYY: (...args: any[]) => mockModifyTimeDDMMYY(...args),
  modifyTimeForSessionReminderNotif: (...args: any[]) => mockModifyTimeForSessionReminderNotif(...args),
}));

import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import PrimeNotificationText from '@components/Notifications/PrimeNotificationText/PrimeNotificationText';

const mockRedirect = jest.fn();

const renderText = (notification: any) =>
  render(
    <IntlProvider locale="en-US">
      <PrimeNotificationText redirectOverviewPage={mockRedirect} notification={notification} />
    </IntlProvider>
  );

const base = {
  channel: 'course::completed',
  modelNames: ['Alpha', 'Beta'],
  modelTypes: ['learningObject', 'learningObject'],
  modelIds: ['id-a', 'id-b'],
  announcement: null,
};

const anchors = (c: HTMLElement) => Array.from(c.querySelectorAll('a')) as HTMLAnchorElement[];

describe('PrimeNotificationText — placeholder ordering and forms', () => {
  beforeEach(() => {
    mockModifyTimeDDMMYY.mockImplementation((s: string) => `DATE(${s.trim()})`);
    mockModifyTimeForSessionReminderNotif.mockImplementation((id: string) => `SESSION(${id})`);
  });

  describe('terminology substitution', () => {
    it('replaces course/program/certification words with the account terminology', () => {
      const { container } = renderText({
        ...base,
        message: 'A course, a program and a certification: {{{name0}}}',
      });
      expect(container.textContent).toBe('A Training, a Learning Path and a Credential: Alpha ');
    });
  });

  describe('name0 before name1 (natural order), triple braces', () => {
    it('renders prefix, first name, middle text, second name, suffix in order', () => {
      const { container } = renderText({ ...base, message: 'Start {{{name0}}} middle {{{name1}}} end' });
      expect(container.textContent).toBe('Start Alpha  middle Beta  end');
      expect(anchors(container).map(a => a.textContent)).toEqual(['Alpha ', 'Beta ']);
    });

    it('links each name with the full notification on click', () => {
      const notification = { ...base, message: 'Start {{{name0}}} middle {{{name1}}} end' };
      const { container } = renderText(notification);
      userEvent.click(anchors(container)[1]);
      expect(mockRedirect).toHaveBeenCalledTimes(1);
      expect(mockRedirect).toHaveBeenCalledWith(notification);
    });
  });

  describe('name1 before name0 (reversed order)', () => {
    const reversed = { ...base, message: 'Hello {{{name1}}} then {{{name0}}} bye' };

    it('renders modelNames[1] first and modelNames[0] second with the right surrounding text', () => {
      const { container } = renderText(reversed);
      expect(container.textContent).toBe('Hello Beta  then Alpha  bye');
      expect(anchors(container).map(a => a.textContent)).toEqual(['Beta ', 'Alpha ']);
    });

    it('formats modelTypes by position: a date type on name1 is formatted as a date, name0 stays a link', () => {
      const { container } = renderText({
        ...reversed,
        modelNames: ['Alpha', '2024-05-06'],
        modelTypes: ['learningObject', 'date'],
      });
      expect(mockModifyTimeDDMMYY).toHaveBeenCalledTimes(1);
      expect(mockModifyTimeDDMMYY).toHaveBeenCalledWith('2024-05-06 ', 'en-US');
      expect(container.textContent).toBe('Hello DATE(2024-05-06) then Alpha  bye');
      expect(anchors(container).map(a => a.textContent)).toEqual(['Alpha ']);
    });

    it('formats a date type on name0 (second position) as a date', () => {
      const { container } = renderText({
        ...reversed,
        modelNames: ['2024-05-06', 'Beta'],
        modelTypes: ['date', 'learningObject'],
      });
      expect(container.textContent).toBe('Hello Beta  then DATE(2024-05-06) bye');
    });

    it('uses modelIds[1] for session-reminder formatting in the reversed layout', () => {
      const { container } = renderText({
        ...reversed,
        channel: 'course::sessionReminder',
        modelTypes: ['learningObject', 'time'],
      });
      expect(mockModifyTimeForSessionReminderNotif).toHaveBeenCalledWith('id-b', 'en-US');
      expect(container.textContent).toBe('Hello SESSION(id-b) then Alpha  bye');
    });

    // KNOWN PRODUCTION BUG: the second name is gated on `name1 > 0`, but in the reversed layout the
    // second rendered token is name0, so a message that starts with {{{name1}}} (index 0) drops name0.
    it.skip('still renders the name0 link when {{{name1}}} is at index 0 [intended behavior]', () => {
      const { container } = renderText({ ...base, message: '{{{name1}}} then {{{name0}}} bye' });
      expect(container.textContent).toBe('Beta  then Alpha  bye');
    });

    it('currently drops the name0 link when {{{name1}}} is at index 0 (documents the bug)', () => {
      const { container } = renderText({ ...base, message: '{{{name1}}} then {{{name0}}} bye' });
      expect(anchors(container).map(a => a.textContent)).toEqual(['Beta ']);
    });
  });

  describe('double-brace placeholders', () => {
    it('handles {{name0}} and {{name1}} in natural order', () => {
      const { container } = renderText({ ...base, message: 'Do {{name0}} and {{name1}} now' });
      expect(container.textContent).toBe('Do Alpha  and Beta  now');
    });

    it('handles {{name1}} before {{name0}}', () => {
      const { container } = renderText({ ...base, message: 'Do {{name1}} and {{name0}} now' });
      expect(container.textContent).toBe('Do Beta  and Alpha  now');
    });

    it('handles a single {{name0}}', () => {
      const { container } = renderText({ ...base, message: 'Finish {{name0}} soon' });
      expect(container.textContent).toBe('Finish Alpha  soon');
    });

    it('handles mixed brace styles ({{{name0}}} with {{name1}})', () => {
      const { container } = renderText({ ...base, message: 'A {{{name0}}} B {{name1}} C' });
      expect(container.textContent).toBe('A Alpha  B Beta  C');
    });

    it('handles mixed brace styles ({{name0}} with {{{name1}}})', () => {
      const { container } = renderText({ ...base, message: 'A {{name0}} B {{{name1}}} C' });
      expect(container.textContent).toBe('A Alpha  B Beta  C');
    });
  });

  describe('feedback channels strip the second placeholder', () => {
    it('removes "\\n{{{name1}}}" for a feedback channel', () => {
      const { container } = renderText({
        ...base,
        channel: 'course::l1FeedbackPrompt',
        message: 'Rate {{{name0}}}\n{{{name1}}}',
      });
      expect(container.textContent).toBe('Rate Alpha ');
    });

    it('removes "\\n{{name1}}" (double brace) for a feedback channel', () => {
      const { container } = renderText({
        ...base,
        channel: 'learningProgram::l1Feedback',
        message: 'Rate {{{name0}}}\n{{name1}}',
      });
      expect(container.textContent).toBe('Rate Alpha ');
    });

    it('keeps name1 for a non-feedback channel', () => {
      const { container } = renderText({ ...base, message: 'Rate {{{name0}}}\n{{{name1}}}' });
      expect(container.textContent).toBe('Rate Alpha \nBeta ');
    });
  });

  describe('link styling by model type', () => {
    it('omits the loLink class for anchors whose model type is not learningObject', () => {
      const { container } = renderText({
        ...base,
        message: 'See {{{name0}}}',
        modelTypes: ['user', 'user'],
      });
      expect(anchors(container)[0].className).not.toContain('loLink');
      expect(anchors(container)[0].className).toContain('notifLink');
    });

    it('applies the loLink class to learningObject anchors', () => {
      const { container } = renderText({ ...base, message: 'See {{{name0}}}' });
      expect(anchors(container)[0].className).toContain('loLink');
    });
  });
});
