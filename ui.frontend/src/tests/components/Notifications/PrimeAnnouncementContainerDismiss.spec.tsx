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
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getAuthKey: jest.fn(),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  getPreferredLocalizedMetadata: () => null,
}));

jest.mock('@components/Common/ALMLoader/ALMLoader', () => ({
  ALMLoader: () => <div data-testid="loader" />,
}));

jest.mock('@utils/dateTime', () => ({
  modifyTimeDDMMYY: () => '01/15/2024',
}));

jest.mock('../../../almLib/assets/images/aposInv.svg', () => 'aposInv.svg');

import { render, screen, fireEvent, wait } from '@testing-library/react';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import { getALMConfig, getAuthKey } from '@utils/global';
import PrimeAnnouncementContainer from '@components/Notifications/PrimeAnnoucementContainer/PrimeAnnouncementContainer';

const notification = {
  id: 'n1',
  modelIds: ['asset-1'],
  modelTypes: ['course'],
  announcement: {
    description: 'Big news',
    contentType: 'IMAGE',
    contentUrl: 'https://example.com/i.jpg',
    sentDate: '2024-01-15T10:00:00Z',
    contentId: 'c1',
  },
} as any;

describe('PrimeAnnouncementContainer — dismissal', () => {
  const setAnnouncementOpen = jest.fn();

  const renderContainer = () =>
    render(
      <IntlProvider locale="en-US" messages={{ 'alm.text.sentOn': 'Sent On ' }}>
        <PrimeAnnouncementContainer notifications={notification} setAnnouncementOpen={setAnnouncementOpen} />
      </IntlProvider>
    );

  beforeEach(() => {
    setAnnouncementOpen.mockClear();
    (getALMConfig as jest.Mock).mockReturnValue({ almBaseURL: 'https://example.com' });
    (getAuthKey as jest.Mock).mockReturnValue('auth_key=test');
  });

  it('shows the dialog and does not report closure before any dismissal', () => {
    renderContainer();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(setAnnouncementOpen).not.toHaveBeenCalled();
  });

  it('reports closure to the parent exactly once with false when dismissed with Escape', () => {
    renderContainer();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape', code: 'Escape' });
    expect(setAnnouncementOpen).toHaveBeenCalledTimes(1);
    expect(setAnnouncementOpen).toHaveBeenCalledWith(false);
  });

  it('reports closure when the Dismiss button of the dialog is clicked', () => {
    renderContainer();
    fireEvent.click(screen.getByLabelText('Dismiss'));
    expect(setAnnouncementOpen).toHaveBeenCalledTimes(1);
    expect(setAnnouncementOpen).toHaveBeenCalledWith(false);
  });

  it('removes the dialog from the DOM once the dismissal has been handled', async () => {
    renderContainer();
    fireEvent.click(screen.getByLabelText('Dismiss'));
    await wait(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
