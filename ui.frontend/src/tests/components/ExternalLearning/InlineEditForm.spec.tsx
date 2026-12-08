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
// resetMocks:true wipes jest.fn implementations before each test, so per-test state lives in the
// mutable `mockCtl` read lazily by plain-function mocks; jest.fn spies are re-armed in beforeEach.
const mockCtl: any = {
  isUploading: false,
  initialSubmitting: false,
  formFieldsProps: null,
  popupProps: null,
  hookState: null,
  hookArgs: null,
};
const mockUpdate = jest.fn();
const mockValidate = jest.fn();
const mockBuildPayload = jest.fn();
const mockToastInfo = jest.fn();
const mockToastNegative = jest.fn();
const mockCloseToast = jest.fn();

jest.mock('@react-spectrum/toast', () => ({
  ToastQueue: {
    info: (...a: any[]) => mockToastInfo(...a),
    negative: (...a: any[]) => mockToastNegative(...a),
  },
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
}));
jest.mock('@utils/externalLearning', () => ({
  updateExternalLearning: (...a: any[]) => mockUpdate(...a),
}));
jest.mock('@hooks/externalLearning/useExternalLearningForm', () => ({
  useExternalLearningForm: (...args: any[]) => {
    const React = jest.requireActual('react');
    const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
    const [isSubmitting, setIsSubmitting] = React.useState(mockCtl.initialSubmitting);
    const [showToastBackdrop, setShowToastBackdrop] = React.useState(false);
    mockCtl.hookArgs = args;
    mockCtl.hookState = {
      isUploading: mockCtl.isUploading,
      isSubmitting,
      setIsSubmitting,
      isConfirmOpen,
      setIsConfirmOpen,
      showToastBackdrop,
      setShowToastBackdrop,
      buildPayload: (...a: any[]) => mockBuildPayload(...a),
      validateForm: mockValidate,
    };
    return mockCtl.hookState;
  },
}));
jest.mock('@components/ExternalLearning/ExternalLearningFormFields', () => ({
  __esModule: true,
  default: (props: any) => {
    mockCtl.formFieldsProps = props;
    return <div data-testid="form-fields" />;
  },
}));
jest.mock('../../../almLib/components/ALMPopup/ALMPopup', () => ({
  __esModule: true,
  ALMPopup: (props: any) => {
    mockCtl.popupProps = props;
    return props.isOpen ? (
      <div data-testid="confirm-popup" id={props.id}>
        <button onClick={props.onClose}>popup-close</button>
        {props.children}
      </div>
    ) : null;
  },
  ALMPopupContent: ({ children }: any) => <div>{children}</div>,
}));

import React from 'react';
import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import InlineEditForm from '@components/ExternalLearning/InlineEditForm';

const SETTINGS: any = { coreFields: [], customFields: [] };
const OPTIONS: any = { initialValues: { a: 1 } };
const mockOnClear = jest.fn();
const mockOnSuccess = jest.fn();

const renderForm = (over: any = {}) =>
  render(
    <InlineEditForm
      submissionId="sub-42"
      settings={SETTINGS}
      formOptions={OPTIONS}
      pendingSubmit={false}
      onClearPendingSubmit={mockOnClear}
      onSuccess={mockOnSuccess}
      {...over}
    />
  );
const confirm = () => screen.getByTestId('confirm-popup');
const clickYes = () =>
  fireEvent.click(within(confirm()).getByText('alm.overview.unenrollment.confirmationYes'));
const openConfirm = () => {
  const view = renderForm({ pendingSubmit: true });
  confirm();
  return view;
};

afterEach(() => {
  // flush passive-effect cleanups (toast dismissal) now so they don't bleed into the next test's counts
  cleanup();
  act(() => {});
});

beforeEach(() => {
  Object.assign(mockCtl, {
    isUploading: false,
    initialSubmitting: false,
    formFieldsProps: null,
    popupProps: null,
  });
  mockValidate.mockReturnValue(true);
  mockBuildPayload.mockReturnValue({ payload: 1 });
  mockUpdate.mockResolvedValue(undefined);
  mockToastInfo.mockReturnValue(mockCloseToast);
  mockToastNegative.mockReturnValue(mockCloseToast);
});

describe('InlineEditForm – rendering', () => {
  it('passesSettingsAndOptionsToFormHook', () => {
    renderForm();
    expect(mockCtl.hookArgs[0]).toBe(SETTINGS);
    expect(mockCtl.hookArgs[1]).toBe(OPTIONS);
  });

  it('passesSettingsAsFormAndHookStateToFields', () => {
    renderForm();
    expect(mockCtl.formFieldsProps.form).toBe(SETTINGS);
    expect(mockCtl.formFieldsProps.state).toBe(mockCtl.hookState);
  });

  it('idle_confirmClosedNoBackdrop', () => {
    const { container } = renderForm();
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
    expect(container.querySelector('.confirmBackdrop')).toBeNull();
  });

  it('popupConfiguredAsCenteredNonOutsideDismissable', () => {
    renderForm();
    expect(mockCtl.popupProps.id).toBe('external-learning-update-confirm');
    expect(mockCtl.popupProps.direction).toBe('center');
    expect(mockCtl.popupProps.borderRadius).toBe('all');
    expect(mockCtl.popupProps.closeOnClickOutside).toBe(false);
    expect(mockCtl.popupProps.dialogClass).toBe('confirmDialog');
  });
});

describe('InlineEditForm – pendingSubmit', () => {
  it('notPending_doesNotValidateOrClear', () => {
    renderForm({ pendingSubmit: false });
    expect(mockValidate).not.toHaveBeenCalled();
    expect(mockOnClear).not.toHaveBeenCalled();
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
  });

  it('pendingAndValid_clearsPendingAndOpensConfirmWithBackdrop', () => {
    const { container } = renderForm({ pendingSubmit: true });
    expect(mockOnClear).toHaveBeenCalledTimes(1);
    expect(mockValidate).toHaveBeenCalledTimes(1);
    const dlg = confirm();
    expect(within(dlg).getByText('alm.text.submitExternalLearning')).toBeInTheDocument();
    expect(within(dlg).getByText('alm.text.submitExternalLearning.message')).toBeInTheDocument();
    expect(within(dlg).getByText('alm.text.doYouWantToContinue')).toBeInTheDocument();
    expect(container.querySelector('.confirmBackdrop')).not.toBeNull();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('pendingAndInvalid_clearsPendingButDoesNotOpenConfirm', () => {
    mockValidate.mockReturnValue(false);
    const { container } = renderForm({ pendingSubmit: true });
    expect(mockOnClear).toHaveBeenCalledTimes(1);
    expect(mockValidate).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
    expect(container.querySelector('.confirmBackdrop')).toBeNull();
  });

  it('pendingFlipsToTrueAfterMount_triggersValidation', () => {
    const { rerender } = renderForm({ pendingSubmit: false });
    expect(mockValidate).not.toHaveBeenCalled();
    rerender(
      <InlineEditForm
        submissionId="sub-42"
        settings={SETTINGS}
        formOptions={OPTIONS}
        pendingSubmit={true}
        onClearPendingSubmit={mockOnClear}
        onSuccess={mockOnSuccess}
      />
    );
    expect(mockValidate).toHaveBeenCalledTimes(1);
    expect(confirm()).toBeInTheDocument();
  });
});

describe('InlineEditForm – confirm dialog', () => {
  it('noButton_closesWithoutUpdating', () => {
    openConfirm();
    fireEvent.click(within(confirm()).getByText('alm.overview.unenrollment.confirmationNo'));
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('popupOnClose_closesConfirm', () => {
    openConfirm();
    fireEvent.click(screen.getByText('popup-close'));
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('idle_yesButtonEnabled', () => {
    openConfirm();
    expect(within(confirm()).getByText('alm.overview.unenrollment.confirmationYes')).toBeEnabled();
  });

  it('uploading_yesButtonDisabled', () => {
    mockCtl.isUploading = true;
    openConfirm();
    expect(
      within(confirm()).getByText('alm.overview.unenrollment.confirmationYes')
    ).toBeDisabled();
  });

  it('submitting_yesButtonDisabled', () => {
    mockCtl.initialSubmitting = true;
    openConfirm();
    expect(
      within(confirm()).getByText('alm.overview.unenrollment.confirmationYes')
    ).toBeDisabled();
  });
});

describe('InlineEditForm – submit flow', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('yes_updatesSubmissionWithBuiltPayloadAndClosesConfirm', async () => {
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockBuildPayload).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpdate).toHaveBeenCalledWith('sub-42', { payload: 1 });
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
  });

  it('yes_marksSubmittingWhileRequestInFlight', async () => {
    mockUpdate.mockReturnValue(new Promise(() => {}));
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockCtl.hookState.isSubmitting).toBe(true);
  });

  it('success_showsInfoToastThenCallsOnSuccessAfter2s', async () => {
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockToastInfo).toHaveBeenCalledTimes(1);
    expect(mockToastInfo).toHaveBeenCalledWith('alm.text.externalLearning.submittedForReview', {
      timeout: 2000,
    });
    expect(mockToastNegative).not.toHaveBeenCalled();
    expect(mockOnSuccess).not.toHaveBeenCalled();
    expect(mockCloseToast).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(1999);
    });
    expect(mockOnSuccess).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(mockOnSuccess).toHaveBeenCalledTimes(1);
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
  });

  it('success_showsBackdropUntilTimerFires', async () => {
    const { container } = openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockCtl.hookState.showToastBackdrop).toBe(true);
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
    expect(container.querySelectorAll('.confirmBackdrop')).toHaveLength(1);
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(mockCtl.hookState.showToastBackdrop).toBe(false);
    expect(container.querySelector('.confirmBackdrop')).toBeNull();
  });

  it('success_resetsIsSubmitting', async () => {
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockCtl.hookState.isSubmitting).toBe(false);
  });

  it('error_showsNegativeToastLogsAndNeverCallsOnSuccess', async () => {
    const err = new Error('boom');
    mockUpdate.mockRejectedValue(err);
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockToastNegative).toHaveBeenCalledTimes(1);
    expect(mockToastNegative).toHaveBeenCalledWith('alm.text.externalLearning.submitError', {
      timeout: 3000,
    });
    expect(mockToastInfo).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith('Error updating external learning', err);
    expect(mockCtl.hookState.showToastBackdrop).toBe(false);
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(mockOnSuccess).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('error_resetsIsSubmitting', async () => {
    mockUpdate.mockRejectedValue(new Error('x'));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockCtl.hookState.isSubmitting).toBe(false);
    spy.mockRestore();
  });

  it('errorAfterSuccess_dismissesPreviousToastBeforeNegative', async () => {
    mockUpdate.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('x'));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockCloseToast).not.toHaveBeenCalled();
    act(() => {
      mockCtl.hookState.setIsConfirmOpen(true);
    });
    await act(async () => {
      clickYes();
    });
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
    expect(mockToastNegative).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('secondSuccess_dismissesPreviousToastBeforeNewInfo', async () => {
    openConfirm();
    await act(async () => {
      clickYes();
    });
    act(() => {
      mockCtl.hookState.setIsConfirmOpen(true);
    });
    await act(async () => {
      clickYes();
    });
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
    expect(mockToastInfo).toHaveBeenCalledTimes(2);
  });

  it('timerFired_dismissesToastExactlyOnce', async () => {
    openConfirm();
    await act(async () => {
      clickYes();
    });
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
  });

  it('unmountBeforeTimer_cancelsOnSuccessAndDismissesToast', async () => {
    const { unmount } = openConfirm();
    await act(async () => {
      clickYes();
    });
    unmount();
    act(() => {});
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(mockOnSuccess).not.toHaveBeenCalled();
  });

  it('unmountAfterTimerFired_doesNotDismissAgain', async () => {
    const { unmount } = openConfirm();
    await act(async () => {
      clickYes();
    });
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
    unmount();
    act(() => {});
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
  });

  it('unmountWithoutSubmitting_doesNotDismiss', () => {
    const { unmount } = renderForm();
    unmount();
    act(() => {});
    expect(mockCloseToast).not.toHaveBeenCalled();
  });
});
