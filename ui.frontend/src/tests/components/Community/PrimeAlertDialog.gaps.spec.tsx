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
import React from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import PrimeAlertDialog from '../../../almLib/components/Community/PrimeAlertDialog/PrimeAlertDialog';

const mockGetALMConfig = jest.fn();
const mockSendEvent = jest.fn();

jest.mock('../../../almLib/utils/global', () => ({
  getALMConfig: () => mockGetALMConfig(),
  getModalTheme: () => 'theme',
  getModalColorScheme: () => 'light',
  sendEvent: (event: string) => mockSendEvent(event),
}));

jest.mock('../../../almLib/utils/widgets/common', () => ({
  PrimeEvent: {
    ALM_DISABLE_NAV_CONTROLS: 'ALM_DISABLE_NAV_CONTROLS',
    ALM_ENABLE_NAV_CONTROLS: 'ALM_ENABLE_NAV_CONTROLS',
  },
}));

jest.mock('@react-spectrum/provider', () => ({
  Provider: ({ children }: any) => <div data-testid="provider">{children}</div>,
}));

jest.mock('@react-spectrum/dialog', () => ({
  DialogTrigger: ({ children }: any) => {
    const childArray = Array.isArray(children) ? children : [children];
    return (
      <div>
        {childArray[0]}
        <div>{childArray[1]}</div>
      </div>
    );
  },
  AlertDialog: ({ UNSAFE_className, children }: any) => (
    <div data-testid="alert-dialog" className={UNSAFE_className}>
      {children}
    </div>
  ),
}));

jest.mock('@react-spectrum/button', () => ({
  ActionButton: ({ id }: any) => <button id={id} />,
}));

describe('PrimeAlertDialog – launch guard and classes prop', () => {
  const defaultProps = {
    show: true,
    variant: 'confirmation',
    title: 'Confirm Action',
    body: 'Are you sure?',
    primaryActionLabel: 'Confirm',
    secondaryActionLabel: 'Cancel',
  };

  let launchClicks = 0;
  const countLaunchClicks = (e: Event) => {
    if ((e.target as HTMLElement).id === 'showAlert') launchClicks += 1;
  };

  beforeEach(() => {
    launchClicks = 0;
    document.addEventListener('click', countLaunchClicks, true);
    mockGetALMConfig.mockReturnValue({ themeData: { name: 'light' } });
  });

  afterEach(async () => {
    document.removeEventListener('click', countLaunchClicks, true);
    await act(async () => {
      cleanup();
    });
  });

  it('launch_openDialogRerendered_launchesAndDisablesNavOnlyOnce', () => {
    const { rerender } = render(<PrimeAlertDialog {...defaultProps} />);
    rerender(<PrimeAlertDialog {...defaultProps} title="Changed title" />);
    rerender(<PrimeAlertDialog {...defaultProps} body="Changed body" />);

    expect(launchClicks).toBe(1);
    expect(mockSendEvent).toHaveBeenCalledTimes(1);
    expect(mockSendEvent).toHaveBeenCalledWith('ALM_DISABLE_NAV_CONTROLS');
  });

  it('launch_showFalse_doesNotLaunchDialog', () => {
    render(<PrimeAlertDialog {...defaultProps} show={false} />);

    expect(launchClicks).toBe(0);
  });

  it('launch_showTurnsTrueAfterMount_launchesOnceAndDisablesNav', () => {
    const { rerender } = render(<PrimeAlertDialog {...defaultProps} show={false} />);
    rerender(<PrimeAlertDialog {...defaultProps} show={true} />);

    expect(launchClicks).toBe(1);
    expect(mockSendEvent).toHaveBeenCalledTimes(1);
    expect(mockSendEvent).toHaveBeenCalledWith('ALM_DISABLE_NAV_CONTROLS');
  });

  it('classes_provided_appliesCallerClassAndDialogButtonClass', () => {
    render(<PrimeAlertDialog {...defaultProps} classes="custom-class" />);

    expect(Array.from(screen.getByTestId('alert-dialog').classList)).toEqual(['custom-class', 'dialogButton']);
  });

  it('classes_notProvided_appliesNoClass', () => {
    render(<PrimeAlertDialog {...defaultProps} />);

    expect(screen.getByTestId('alert-dialog').classList.length).toBe(0);
  });
});
