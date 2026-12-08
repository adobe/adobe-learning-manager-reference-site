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
const mockFetchNotifications = jest.fn();
const mockMarkReadNotification = jest.fn();
const mockRedirectOverviewPage = jest.fn();

jest.mock('@hooks', () => ({
  useNotifications: jest.fn(),
}));

jest.mock('@components/Common/ALMErrorBoundary', () => ({
  ALMErrorBoundary: ({ children }: any) => <>{children}</>,
}));

const mockNotif = { id: 'ann-1', channel: 'announcement::general' };

jest.mock('@components/Notifications/PrimeNotificationList', () => ({
  PrimeNotificationList: (props: any) => (
    <div data-testid="notification-list">
      <button
        data-testid="open-announcement"
        onClick={() => {
          props.setAnnouncementData(mockNotif);
          props.setAnnouncementOpen(true);
          props.setShowNotifications(false);
        }}
      />
      <button data-testid="redirect" onClick={() => props.redirectOverviewPage({ id: 'lo-1' })} />
    </div>
  ),
}));

jest.mock('@components/Notifications/PrimeAnnoucementContainer', () => ({
  PrimeAnnouncementContainer: (props: any) => (
    <div data-testid="announcement-container" data-notif-id={props.notifications.id}>
      <button data-testid="dismiss-announcement" onClick={() => props.setAnnouncementOpen(false)} />
    </div>
  ),
}));

jest.mock('@spectrum-icons/workflow/Bell', () => () => <svg data-testid="bell-icon" />);

import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import PrimeNotificationContainer from '@components/Notifications/PrimeNotificationContainer/PrimeNotificationContainer';
import { useNotifications } from '@hooks';

const mockUseNotifications = useNotifications as jest.MockedFunction<typeof useNotifications>;

const renderContainer = () =>
  render(
    <IntlProvider locale="en-US">
      <PrimeNotificationContainer />
    </IntlProvider>
  );

describe('PrimeNotificationContainer — announcement and redirect flows', () => {
  beforeEach(() => {
    mockUseNotifications.mockReturnValue({
      notifications: [],
      isLoading: false,
      unreadCount: 0,
      fetchNotifications: mockFetchNotifications,
      loadMoreNotifications: jest.fn(),
      markReadNotification: mockMarkReadNotification,
      redirectOverviewPage: mockRedirectOverviewPage,
      pollUnreadNotificationCount: jest.fn(),
    } as any);
    mockMarkReadNotification.mockResolvedValue(undefined);
  });

  const openList = () => userEvent.click(document.getElementById('userNotificationIcon') as HTMLElement);

  it('does not render the announcement container until an announcement is opened', () => {
    renderContainer();
    openList();
    expect(screen.queryByTestId('announcement-container')).toBeNull();
  });

  it('opens the announcement with the selected notification and closes the list', () => {
    renderContainer();
    openList();
    userEvent.click(screen.getByTestId('open-announcement'));
    expect(screen.getByTestId('announcement-container').getAttribute('data-notif-id')).toBe('ann-1');
    expect(screen.queryByTestId('notification-list')).toBeNull();
  });

  it('removes the announcement when it reports being dismissed', () => {
    renderContainer();
    openList();
    userEvent.click(screen.getByTestId('open-announcement'));
    userEvent.click(screen.getByTestId('dismiss-announcement'));
    expect(screen.queryByTestId('announcement-container')).toBeNull();
  });

  it('marks notifications read first and only then redirects to the LO page with the clicked notification', async () => {
    let resolveMarkRead: () => void = () => undefined;
    mockMarkReadNotification.mockImplementation(
      () => new Promise<void>(resolve => (resolveMarkRead = resolve))
    );
    renderContainer();
    openList();
    mockMarkReadNotification.mockClear();
    userEvent.click(screen.getByTestId('redirect'));
    expect(mockMarkReadNotification).toHaveBeenCalledTimes(1);
    expect(mockRedirectOverviewPage).not.toHaveBeenCalled();
    await act(async () => {
      resolveMarkRead();
    });
    expect(mockRedirectOverviewPage).toHaveBeenCalledTimes(1);
    expect(mockRedirectOverviewPage).toHaveBeenCalledWith({ id: 'lo-1' });
  });
});
