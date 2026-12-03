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
import { render, screen } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import PrimeCommunityAddPostDialogTrigger from '../../../almLib/components/Community/PrimeCommunityAddPostDialogTrigger/PrimeCommunityAddPostDialogTrigger';

const mockGetUploadInfo = jest.fn();
const mockSavePostHandler = jest.fn();
const mockCloseDialogHandler = jest.fn();
const mockSpectrumClose = jest.fn();
let mockCallOrder: string[] = [];
let mockSaveResult: any = 'unset';
let mockSaveError: any = null;

jest.mock('../../../almLib/utils/uploadUtils', () => ({
  getUploadInfo: () => mockGetUploadInfo(),
}));
jest.mock('@react-spectrum/provider', () => ({
  Provider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock('@react-spectrum/theme-light', () => ({ theme: {} }));
jest.mock('@react-spectrum/dialog', () => ({
  DialogTrigger: ({ children }: any) => {
    const childArray = Array.isArray(children) ? children : [children];
    const dialogFn = childArray[1];
    return (
      <div>
        {childArray[0]}
        <div>{typeof dialogFn === 'function' ? dialogFn(mockSpectrumClose) : null}</div>
      </div>
    );
  },
}));
jest.mock('@react-spectrum/button', () => ({
  ActionButton: ({ id, onPress, isDisabled, children }: any) => (
    <button id={id} onClick={onPress} disabled={isDisabled} data-testid={id}>
      {children}
    </button>
  ),
}));
jest.mock('../../../almLib/components/Community/PrimeCommunityAddPostDialog', () => ({
  PrimeCommunityAddPostDialog: ({ saveHandler, close, closeHandler }: any) => (
    <div>
      <button
        data-testid="save-btn"
        onClick={async () => {
          try {
            mockSaveResult = await saveHandler(null, 'typed text', 'DISCUSSION', null, false, null, close);
          } catch (e) {
            mockSaveError = e;
          }
        }}
      >
        Save
      </button>
      <button data-testid="close-btn" onClick={closeHandler}>
        Close
      </button>
    </div>
  ),
}));

describe('PrimeCommunityAddPostDialogTrigger – hidden launch effect and absent-handler guards', () => {
  const baseProps = {
    buttonLabel: 'Add Post',
    openDialog: false,
    inMobileView: false,
    post: null,
    description: 'desc',
    mode: 'CREATE',
  };

  beforeEach(() => {
    mockCallOrder = [];
    mockSaveResult = 'unset';
    mockSaveError = null;
    mockGetUploadInfo.mockResolvedValue(undefined);
    mockSavePostHandler.mockResolvedValue('saved');
    mockCloseDialogHandler.mockImplementation(() => mockCallOrder.push('prop'));
    mockSpectrumClose.mockImplementation(() => mockCallOrder.push('spectrum'));
  });

  describe('openDialog auto-launch', () => {
    it('autoLaunch_openDialogTrue_clicksHiddenButtonExactlyOnceAcrossRerenders', async () => {
      const { rerender } = render(<PrimeCommunityAddPostDialogTrigger {...baseProps} openDialog={true} />);
      await waitFor(() => expect(mockGetUploadInfo).toHaveBeenCalledTimes(1));

      rerender(<PrimeCommunityAddPostDialogTrigger {...baseProps} openDialog={true} description="changed" />);
      rerender(<PrimeCommunityAddPostDialogTrigger {...baseProps} openDialog={true} description="changed again" />);
      await Promise.resolve();

      expect(mockGetUploadInfo).toHaveBeenCalledTimes(1);
    });

    it('autoLaunch_openDialogFalse_doesNotClickAnyButton', async () => {
      const { rerender } = render(<PrimeCommunityAddPostDialogTrigger {...baseProps} openDialog={false} />);
      rerender(<PrimeCommunityAddPostDialogTrigger {...baseProps} openDialog={false} description="changed" />);
      await Promise.resolve();

      expect(mockGetUploadInfo).not.toHaveBeenCalled();
    });

    it('autoLaunch_openDialogTurnsTrueLater_clicksHiddenButtonOnce', async () => {
      const { rerender } = render(<PrimeCommunityAddPostDialogTrigger {...baseProps} openDialog={false} />);
      expect(mockGetUploadInfo).not.toHaveBeenCalled();

      rerender(<PrimeCommunityAddPostDialogTrigger {...baseProps} openDialog={true} />);

      await waitFor(() => expect(mockGetUploadInfo).toHaveBeenCalledTimes(1));
    });
  });

  describe('closeDialogHandler prop guard', () => {
    it('close_propProvided_callsPropThenSpectrumClose', () => {
      render(<PrimeCommunityAddPostDialogTrigger {...baseProps} closeDialogHandler={mockCloseDialogHandler} />);

      userEvent.click(screen.getByTestId('close-btn'));

      expect(mockCallOrder).toEqual(['prop', 'spectrum']);
    });

    it('close_propAbsent_stillClosesSpectrumDialogWithoutError', () => {
      render(<PrimeCommunityAddPostDialogTrigger {...baseProps} />);

      userEvent.click(screen.getByTestId('close-btn'));

      expect(mockCallOrder).toEqual(['spectrum']);
      expect(mockCloseDialogHandler).not.toHaveBeenCalled();
    });
  });

  describe('savePostHandler prop guard', () => {
    it('save_propProvided_returnsItsResolvedValue', async () => {
      render(<PrimeCommunityAddPostDialogTrigger {...baseProps} savePostHandler={mockSavePostHandler} />);

      userEvent.click(screen.getByTestId('save-btn'));

      await waitFor(() => expect(mockSaveResult).toBe('saved'));
      expect(mockSavePostHandler).toHaveBeenCalledWith('typed text', 'DISCUSSION', null, false, null);
    });

    it('save_propAbsent_resolvesUndefinedWithoutErrorAndStillTogglesMobileState', async () => {
      render(<PrimeCommunityAddPostDialogTrigger {...baseProps} inMobileView={true} />);
      const trigger = screen.getByTestId('showAddPostDialog') as HTMLButtonElement;
      expect(trigger.disabled).toBe(false);

      userEvent.click(screen.getByTestId('save-btn'));

      await waitFor(() => expect(mockSaveResult).toBeUndefined());
      expect(mockSaveError).toBeNull();
      expect(trigger.disabled).toBe(true);
    });

    it('save_propAbsentNotMobile_doesNotDisableTrigger', async () => {
      render(<PrimeCommunityAddPostDialogTrigger {...baseProps} inMobileView={false} />);

      userEvent.click(screen.getByTestId('save-btn'));

      await waitFor(() => expect(mockSaveResult).toBeUndefined());
      expect((screen.getByTestId('showAddPostDialog') as HTMLButtonElement).disabled).toBe(false);
    });
  });
});
