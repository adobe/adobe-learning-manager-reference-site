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
// mutable `mockCtl` object read lazily by plain-function mocks; jest.fn spies are re-armed in beforeEach.
const mockCtl: any = {
  userContext: undefined,
  canAdd: true,
  isMobile: false,
  isTablet: false,
  isLoading: false,
  form: { coreFields: [], customFields: [] },
  isUploading: false,
  validateResult: true,
  submitImpl: () => Promise.resolve(),
  formFieldsProps: null,
  hookState: null,
};
const mockNav = {
  navigateToMyLearningPage: jest.fn(),
  navigateToExternalLearningPage: jest.fn(),
  navigateToHomePage: jest.fn(),
};
const mockSubmit = jest.fn();
const mockValidate = jest.fn();
const mockBuildPayload = jest.fn();
const mockToastInfo = jest.fn();
const mockToastNegative = jest.fn();
const mockCloseToast = jest.fn();

jest.mock('@react-spectrum/provider', () => ({
  __esModule: true,
  Provider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock('@react-spectrum/text', () => ({
  __esModule: true,
  Heading: ({ children }: any) => <h1>{children}</h1>,
}));
jest.mock('@react-spectrum/theme-light', () => ({ __esModule: true, theme: {} }));
jest.mock('@react-spectrum/toast', () => ({
  ToastContainer: () => null,
  ToastQueue: {
    info: (...a: any[]) => mockToastInfo(...a),
    negative: (...a: any[]) => mockToastNegative(...a),
  },
}));
jest.mock('@utils/global', () => ({
  __esModule: true,
  getALMConfig: () => ({ locale: 'en-US' }),
  getALMObject: () => mockNav,
  canAddExternalLearning: (account: any) => (mockCtl.canAdd ? true : (mockCtl.deniedFor = account) && false),
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
}));
jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => mockCtl.userContext,
}));
jest.mock('@contextProviders/DeviceContextProvider', () => ({
  useDeviceTypeContext: () => ({ isMobile: mockCtl.isMobile, isTablet: mockCtl.isTablet }),
}));
jest.mock('@hooks/externalLearning', () => ({
  useExternalLearningAddForm: () => ({
    externalLearningForm: mockCtl.form,
    isLoading: mockCtl.isLoading,
    submitExternalLearning: (...a: any[]) => mockSubmit(...a),
  }),
}));
jest.mock('@hooks/externalLearning/useExternalLearningForm', () => ({
  useExternalLearningForm: () => {
    const React = jest.requireActual('react');
    const [isConfirmOpen, setIsConfirmOpen] = React.useState(false);
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [showToastBackdrop, setShowToastBackdrop] = React.useState(false);
    mockCtl.hookState = {
      isUploading: mockCtl.isUploading,
      isSubmitting,
      setIsSubmitting,
      isConfirmOpen,
      setIsConfirmOpen,
      showToastBackdrop,
      setShowToastBackdrop,
      buildPayload: (...a: any[]) => mockBuildPayload(...a),
      validateForm: (...a: any[]) => mockValidate(...a),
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
jest.mock('@components/ExternalLearning/ExternalLearningBreadcrumb', () => ({
  __esModule: true,
  default: ({ onMyLearningClick, onExternalLearningClick }: any) => (
    <div>
      <button onClick={onMyLearningClick}>crumb-my-learning</button>
      <button onClick={onExternalLearningClick}>crumb-external-learning</button>
    </div>
  ),
}));
jest.mock('../../../almLib/components/Common/StickyActionBar', () => ({
  __esModule: true,
  StickyActionBar: ({ children }: any) => <div data-testid="sticky-bar">{children}</div>,
}));
jest.mock('../../../almLib/components/Common/ALMErrorBoundary', () => ({
  __esModule: true,
  ALMErrorBoundary: ({ children }: any) => <>{children}</>,
}));
jest.mock('../../../almLib/components/Common/ALMLoader', () => ({
  __esModule: true,
  ALMLoader: () => <div data-testid="alm-loader" />,
}));
jest.mock('../../../almLib/components/ALMPopup/ALMPopup', () => ({
  __esModule: true,
  ALMPopup: ({ children, isOpen, onClose }: any) =>
    isOpen ? (
      <div data-testid="confirm-popup">
        <button onClick={onClose}>popup-close</button>
        {children}
      </div>
    ) : null,
  ALMPopupContent: ({ children }: any) => <div>{children}</div>,
}));

import React from 'react';
import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import '@testing-library/jest-dom';
import PrimeExternalLearningAddForm from '@components/ExternalLearning/PrimeExternalLearningAddForm';

const ACCOUNT = { id: 'acc1' };
const confirm = () => screen.getByTestId('confirm-popup');
const clickSubmit = () => fireEvent.click(screen.getByText('alm.text.submit'));
const openConfirm = () => {
  clickSubmit();
  return confirm();
};
const clickYes = () =>
  fireEvent.click(within(confirm()).getByText('alm.overview.unenrollment.confirmationYes'));

afterEach(() => {
  // flush passive-effect cleanups (toast dismissal) now so they don't bleed into the next test's counts
  cleanup();
  act(() => {});
});

beforeEach(() => {
  Object.assign(mockCtl, {
    userContext: { user: { account: ACCOUNT } },
    canAdd: true,
    deniedFor: undefined,
    isMobile: false,
    isTablet: false,
    isLoading: false,
    form: { coreFields: [], customFields: [] },
    isUploading: false,
    formFieldsProps: null,
  });
  mockValidate.mockReturnValue(true);
  mockBuildPayload.mockReturnValue({ payload: 1 });
  mockSubmit.mockResolvedValue(undefined);
  mockToastInfo.mockReturnValue(mockCloseToast);
  mockToastNegative.mockReturnValue(mockCloseToast);
});

describe('PrimeExternalLearningAddForm – access gate', () => {
  it('accessDenied_redirectsHomeAndRendersNothing', () => {
    mockCtl.canAdd = false;
    const { container } = render(<PrimeExternalLearningAddForm />);
    expect(mockNav.navigateToHomePage).toHaveBeenCalledTimes(1);
    expect(mockCtl.deniedFor).toBe(ACCOUNT);
    expect(container).toBeEmpty();
  });

  it('accessDenied_doesNotMountFormContent', () => {
    mockCtl.canAdd = false;
    render(<PrimeExternalLearningAddForm />);
    expect(screen.queryByTestId('form-fields')).toBeNull();
    expect(mockSubmit).not.toHaveBeenCalled();
  });

  it('accessAllowed_rendersFormAndDoesNotRedirect', () => {
    render(<PrimeExternalLearningAddForm />);
    expect(screen.getByTestId('form-fields')).toBeInTheDocument();
    expect(mockNav.navigateToHomePage).not.toHaveBeenCalled();
  });

  it('accountMissing_rendersNothingAndDoesNotRedirect', () => {
    mockCtl.userContext = { user: {} };
    const { container } = render(<PrimeExternalLearningAddForm />);
    expect(container).toBeEmpty();
    expect(mockNav.navigateToHomePage).not.toHaveBeenCalled();
  });

  it('accountMissing_withCanAddFalse_doesNotRedirect', () => {
    mockCtl.userContext = { user: {} };
    mockCtl.canAdd = false;
    render(<PrimeExternalLearningAddForm />);
    expect(mockNav.navigateToHomePage).not.toHaveBeenCalled();
  });

  it('userContextUndefined_rendersNothing', () => {
    mockCtl.userContext = undefined;
    const { container } = render(<PrimeExternalLearningAddForm />);
    expect(container).toBeEmpty();
    expect(mockNav.navigateToHomePage).not.toHaveBeenCalled();
  });
});

describe('PrimeExternalLearningAddForm – loading and fields', () => {
  it('loading_showsLoaderAndHidesFormFields', () => {
    mockCtl.isLoading = true;
    render(<PrimeExternalLearningAddForm />);
    expect(screen.getByTestId('alm-loader')).toBeInTheDocument();
    expect(screen.queryByTestId('form-fields')).toBeNull();
  });

  it('loaded_passesFormAndStateToFields_noLoader', () => {
    render(<PrimeExternalLearningAddForm />);
    expect(screen.queryByTestId('alm-loader')).toBeNull();
    expect(mockCtl.formFieldsProps.form).toBe(mockCtl.form);
    expect(mockCtl.formFieldsProps.state).toBe(mockCtl.hookState);
  });

  it('formNull_rendersNoFields', () => {
    mockCtl.form = null;
    render(<PrimeExternalLearningAddForm />);
    expect(screen.queryByTestId('form-fields')).toBeNull();
    expect(screen.queryByTestId('alm-loader')).toBeNull();
  });
});

describe('PrimeExternalLearningAddForm – navigation', () => {
  it('breadcrumbMyLearning_navigatesToMyLearning', () => {
    render(<PrimeExternalLearningAddForm />);
    fireEvent.click(screen.getByText('crumb-my-learning'));
    expect(mockNav.navigateToMyLearningPage).toHaveBeenCalledTimes(1);
    expect(mockNav.navigateToExternalLearningPage).not.toHaveBeenCalled();
  });

  it('breadcrumbExternalLearning_navigatesToExternalLearning', () => {
    render(<PrimeExternalLearningAddForm />);
    fireEvent.click(screen.getByText('crumb-external-learning'));
    expect(mockNav.navigateToExternalLearningPage).toHaveBeenCalledTimes(1);
    expect(mockNav.navigateToMyLearningPage).not.toHaveBeenCalled();
  });

  it('cancelButton_navigatesToExternalLearning', () => {
    render(<PrimeExternalLearningAddForm />);
    fireEvent.click(screen.getByText('alm.text.cancel'));
    expect(mockNav.navigateToExternalLearningPage).toHaveBeenCalledTimes(1);
  });
});

describe('PrimeExternalLearningAddForm – responsive layout', () => {
  it('desktop_rendersInlineActionsWithoutStickyBar', () => {
    render(<PrimeExternalLearningAddForm />);
    expect(screen.queryByTestId('sticky-bar')).toBeNull();
    expect(screen.getAllByText('alm.text.submit')).toHaveLength(1);
    expect(screen.getAllByText('alm.text.cancel')).toHaveLength(1);
  });

  it.each([
    ['mobile', { isMobile: true, isTablet: false }],
    ['tablet', { isMobile: false, isTablet: true }],
  ])('%s_rendersStickyBarActionsOnly', (_n, flags) => {
    Object.assign(mockCtl, flags);
    render(<PrimeExternalLearningAddForm />);
    const bar = screen.getByTestId('sticky-bar');
    expect(within(bar).getByText('alm.text.submit')).toBeInTheDocument();
    expect(within(bar).getByText('alm.text.cancel')).toBeInTheDocument();
    expect(screen.getAllByText('alm.text.submit')).toHaveLength(1);
    expect(screen.getAllByText('alm.text.cancel')).toHaveLength(1);
  });

  it('mobile_cancelNavigatesToExternalLearning', () => {
    mockCtl.isMobile = true;
    render(<PrimeExternalLearningAddForm />);
    fireEvent.click(screen.getByText('alm.text.cancel'));
    expect(mockNav.navigateToExternalLearningPage).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['desktop', {}],
    ['mobile', { isMobile: true }],
  ])('%s_submitInvalid_doesNotOpenConfirm', (_n, flags) => {
    Object.assign(mockCtl, flags);
    mockValidate.mockReturnValue(false);
    render(<PrimeExternalLearningAddForm />);
    clickSubmit();
    expect(mockValidate).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
  });

  it.each([
    ['desktop', {}],
    ['mobile', { isMobile: true }],
  ])('%s_submitValid_opensConfirm', (_n, flags) => {
    Object.assign(mockCtl, flags);
    render(<PrimeExternalLearningAddForm />);
    clickSubmit();
    expect(mockValidate).toHaveBeenCalledTimes(1);
    expect(confirm()).toBeInTheDocument();
    expect(mockSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['desktop', {}],
    ['mobile', { isMobile: true }],
  ])('%s_uploading_disablesSubmit', (_n, flags) => {
    Object.assign(mockCtl, flags);
    mockCtl.isUploading = true;
    render(<PrimeExternalLearningAddForm />);
    expect(screen.getByText('alm.text.submit')).toBeDisabled();
  });

  it.each([
    ['desktop', {}],
    ['mobile', { isMobile: true }],
  ])('%s_idle_submitEnabled', (_n, flags) => {
    Object.assign(mockCtl, flags);
    render(<PrimeExternalLearningAddForm />);
    expect(screen.getByText('alm.text.submit')).toBeEnabled();
  });

  it.each([
    ['desktop', {}],
    ['mobile', { isMobile: true }],
  ])('%s_submitting_disablesSubmit', async (_n, flags) => {
    Object.assign(mockCtl, flags);
    mockSubmit.mockReturnValue(new Promise(() => {}));
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    clickYes();
    await waitFor(() => expect(screen.getByText('alm.text.submit')).toBeDisabled());
  });

  it.each([
    ['desktop', {}, false],
    ['mobile', { isMobile: true }, true],
    ['tablet', { isTablet: true }, true],
  ])('%s_stickyOffsetClassOnlyOnMobileOrTablet', (_n, flags, expected) => {
    Object.assign(mockCtl, flags);
    const { container } = render(<PrimeExternalLearningAddForm />);
    expect(container.querySelector('.pageContainer')).not.toBeNull();
    expect(!!container.querySelector('.pageContainer.pageContainerStickyOffset')).toBe(expected);
  });
});

describe('PrimeExternalLearningAddForm – confirm dialog', () => {
  it('confirmOpen_showsBackdropAndCopy', () => {
    const { container } = render(<PrimeExternalLearningAddForm />);
    expect(container.querySelector('.confirmBackdrop')).toBeNull();
    openConfirm();
    const dlg = confirm();
    expect(within(dlg).getByText('alm.text.submitExternalLearning')).toBeInTheDocument();
    expect(within(dlg).getByText('alm.text.submitExternalLearning.message')).toBeInTheDocument();
    expect(within(dlg).getByText('alm.text.doYouWantToContinue')).toBeInTheDocument();
    expect(container.querySelector('.confirmBackdrop')).not.toBeNull();
  });

  it('noButton_closesWithoutSubmitting', () => {
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    fireEvent.click(within(confirm()).getByText('alm.overview.unenrollment.confirmationNo'));
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
    expect(mockSubmit).not.toHaveBeenCalled();
  });

  it('popupOnClose_closesConfirm', () => {
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    fireEvent.click(screen.getByText('popup-close'));
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
    expect(mockSubmit).not.toHaveBeenCalled();
  });
});

describe('PrimeExternalLearningAddForm – submit flow', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('yes_submitsBuiltPayloadAndClosesConfirm', async () => {
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockBuildPayload).toHaveBeenCalledTimes(1);
    expect(mockSubmit).toHaveBeenCalledTimes(1);
    expect(mockSubmit).toHaveBeenCalledWith({ payload: 1 });
    expect(screen.queryByTestId('confirm-popup')).toBeNull();
  });

  it('success_showsInfoToastThenNavigatesAfter2s', async () => {
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockToastInfo).toHaveBeenCalledTimes(1);
    expect(mockToastInfo).toHaveBeenCalledWith('alm.text.externalLearning.submittedForReview', {
      timeout: 2000,
    });
    expect(mockToastNegative).not.toHaveBeenCalled();
    expect(mockNav.navigateToExternalLearningPage).not.toHaveBeenCalled();
    expect(mockCloseToast).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(1999);
    });
    expect(mockNav.navigateToExternalLearningPage).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(mockNav.navigateToExternalLearningPage).toHaveBeenCalledTimes(1);
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
  });

  it('success_showsBackdropUntilNavigation', async () => {
    const { container } = render(<PrimeExternalLearningAddForm />);
    openConfirm();
    expect(container.querySelectorAll('.confirmBackdrop')).toHaveLength(1);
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
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockCtl.hookState.isSubmitting).toBe(false);
    expect(screen.getByText('alm.text.submit')).toBeEnabled();
  });

  it('error_showsNegativeToastLogsAndDoesNotNavigate', async () => {
    const err = new Error('boom');
    mockSubmit.mockRejectedValue(err);
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockToastNegative).toHaveBeenCalledTimes(1);
    expect(mockToastNegative).toHaveBeenCalledWith('alm.text.externalLearning.submitError', {
      timeout: 2000,
    });
    expect(mockToastInfo).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledWith('Error submitting external learning', err);
    expect(mockCtl.hookState.showToastBackdrop).toBe(false);
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(mockNav.navigateToExternalLearningPage).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('error_resetsIsSubmitting', async () => {
    mockSubmit.mockRejectedValue(new Error('x'));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockCtl.hookState.isSubmitting).toBe(false);
    expect(screen.getByText('alm.text.submit')).toBeEnabled();
    spy.mockRestore();
  });

  it('errorAfterSuccess_dismissesPreviousToastBeforeNegative', async () => {
    mockSubmit.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('x'));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockCloseToast).not.toHaveBeenCalled();
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
    expect(mockToastNegative).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('secondSuccess_dismissesPreviousToastBeforeNewInfo', async () => {
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    await act(async () => {
      clickYes();
    });
    openConfirm();
    await act(async () => {
      clickYes();
    });
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
    expect(mockToastInfo).toHaveBeenCalledTimes(2);
  });

  it('timerFired_dismissesToastExactlyOnce', async () => {
    render(<PrimeExternalLearningAddForm />);
    openConfirm();
    await act(async () => {
      clickYes();
    });
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
  });

  it('unmountBeforeTimer_cancelsNavigationAndDismissesToast', async () => {
    const { unmount } = render(<PrimeExternalLearningAddForm />);
    openConfirm();
    await act(async () => {
      clickYes();
    });
    unmount();
    act(() => {});
    expect(mockCloseToast).toHaveBeenCalledTimes(1);
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(mockNav.navigateToExternalLearningPage).not.toHaveBeenCalled();
  });

  it('unmountAfterTimerFired_doesNotDismissAgain', async () => {
    const { unmount } = render(<PrimeExternalLearningAddForm />);
    openConfirm();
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

  it('unmountWithoutSubmitting_doesNotThrowOrDismiss', () => {
    const { unmount } = render(<PrimeExternalLearningAddForm />);
    unmount();
    act(() => {});
    expect(mockCloseToast).not.toHaveBeenCalled();
  });
});
