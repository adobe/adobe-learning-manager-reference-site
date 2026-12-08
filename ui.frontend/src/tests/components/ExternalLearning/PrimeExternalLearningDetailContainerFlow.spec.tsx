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
// resetMocks:true wipes jest.fn implementations, so per-test state lives in the mutable `mockCtl`
// read lazily by plain-function mocks.
const mockCtl: any = {
  detail: null,
  isMobile: false,
  isTablet: false,
  inlineProps: null,
  inlineMounts: 0,
};
const mockNav = {
  navigateToMyLearningPage: jest.fn(),
  navigateToExternalLearningPage: jest.fn(),
};

jest.mock('@hooks/externalLearning', () => ({
  useExternalLearningDetail: (...a: any[]) => {
    mockCtl.detailArgs = a;
    return mockCtl.detail;
  },
}));
jest.mock('@utils/global', () => ({
  __esModule: true,
  getALMConfig: () => ({ locale: 'en-US' }),
  getALMObject: () => mockNav,
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationsReplaced: (key: string, vars: any) => `${key}|${vars.name}|${vars.date}`,
}));
jest.mock('@utils/dateTime', () => ({
  modifyTimeDDMMYY: (d: string, locale: string) => `fmt(${d},${locale})`,
}));
jest.mock('@react-spectrum/toast', () => ({ ToastContainer: () => null }));
jest.mock('@react-spectrum/provider', () => ({
  __esModule: true,
  Provider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock('@react-spectrum/theme-light', () => ({ __esModule: true, theme: {} }));
jest.mock('@react-spectrum/text', () => ({
  __esModule: true,
  Heading: ({ children }: any) => <h1>{children}</h1>,
}));
jest.mock('@contextProviders/DeviceContextProvider', () => ({
  useDeviceTypeContext: () => ({ isMobile: mockCtl.isMobile, isTablet: mockCtl.isTablet }),
}));
jest.mock('@components/ExternalLearning/ExternalLearningBreadcrumb', () => ({
  __esModule: true,
  default: ({ onMyLearningClick, onExternalLearningClick, currentLabel }: any) => (
    <div data-testid="crumb" data-label={currentLabel}>
      <button onClick={onMyLearningClick}>crumb-my-learning</button>
      <button onClick={onExternalLearningClick}>crumb-external-learning</button>
    </div>
  ),
}));
jest.mock('../../../almLib/components/Common/ALMLoader', () => ({
  __esModule: true,
  ALMLoader: () => <div data-testid="alm-loader" />,
}));
jest.mock('../../../almLib/components/Common/ALMErrorBoundary', () => ({
  __esModule: true,
  ALMErrorBoundary: ({ children }: any) => <>{children}</>,
}));
jest.mock('../../../almLib/components/Common/StickyActionBar', () => ({
  __esModule: true,
  StickyActionBar: ({ children }: any) => <div data-testid="sticky-bar">{children}</div>,
}));
jest.mock('@components/ExternalLearning/StatusBadge', () => ({
  __esModule: true,
  default: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
}));
jest.mock('@components/ExternalLearning/AttachmentPreviewDialog', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('@components/ExternalLearning/InlineEditForm', () => ({
  __esModule: true,
  default: (props: any) => {
    const React = jest.requireActual('react');
    React.useEffect(() => {
      mockCtl.inlineMounts += 1;
    }, []);
    mockCtl.inlineProps = props;
    return (
      <div data-testid="inline-edit-form" data-pending={String(props.pendingSubmit)}>
        <button onClick={props.onClearPendingSubmit}>inline-clear</button>
        <button onClick={props.onSuccess}>inline-success</button>
      </div>
    );
  },
}));

import React from 'react';
import { render, screen, fireEvent, act, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import PrimeExternalLearningDetailContainer from '@components/ExternalLearning/PrimeExternalLearningDetailContainer';

const SETTINGS: any = { coreFields: [{ id: 'title' }], customFields: [] };

const makeSubmission = (over: any = {}): any => ({
  id: 'sub:1',
  title: 'My Course',
  status: 'PENDING',
  modifiedAt: '2026-01-15T10:00:00Z',
  reviewedAt: '',
  reviewerComment: '',
  submissionUrl: '',
  ...over,
});
const setDetail = (over: any = {}) => {
  mockCtl.detail = {
    submission: makeSubmission(),
    enrichedFields: [{ id: 'title', label: 'Title', description: '', rawValue: 'My Course', type: 'TEXT' }],
    settings: SETTINGS,
    reviewerName: '',
    isLoading: false,
    errorCode: '',
    ...over,
  };
};
const renderIt = (id = 'sub:1') => render(<PrimeExternalLearningDetailContainer id={id} />);

beforeEach(() => {
  Object.assign(mockCtl, { isMobile: false, isTablet: false, inlineProps: null, inlineMounts: 0 });
  setDetail();
});

describe('PrimeExternalLearningDetailContainer – load error', () => {
  it('fetchFinishedWithErrorCode_showsAlertAndNoContent', () => {
    setDetail({ submission: null, errorCode: 'NOT_FOUND', enrichedFields: [] });
    renderIt();
    expect(screen.getByRole('alert')).toHaveTextContent('alm.error.message');
    expect(screen.queryByTestId('alm-loader')).toBeNull();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('fetchFinishedWithoutId_showsAlert', () => {
    setDetail({ submission: null, errorCode: '', enrichedFields: [] });
    renderIt('');
    expect(screen.getByRole('alert')).toHaveTextContent('alm.error.message');
  });

  it('fetchFinishedNoErrorWithId_showsNoAlert', () => {
    setDetail({ submission: null, errorCode: '', enrichedFields: [] });
    renderIt('sub:1');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('stillLoadingWithoutSubmission_showsLoaderNotAlert', () => {
    setDetail({ submission: null, isLoading: true, errorCode: 'X', enrichedFields: [] });
    renderIt();
    expect(screen.getByTestId('alm-loader')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('submissionPresentWithErrorCode_showsNoAlert', () => {
    setDetail({ errorCode: 'X' });
    renderIt();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('heading', { name: 'My Course' })).toBeInTheDocument();
  });
});

describe('PrimeExternalLearningDetailContainer – reviewer line', () => {
  it('noReviewerNoDate_hidesReviewedByLine', () => {
    renderIt();
    expect(screen.queryByText(/alm\.externalLearning\.reviewedByOn/)).toBeNull();
  });

  it('reviewerNameOnly_showsNameWithEmptyFormattedDate', () => {
    setDetail({ reviewerName: 'Ann Lee' });
    renderIt();
    expect(screen.getByText('alm.externalLearning.reviewedByOn|Ann Lee|fmt(,en-US)')).toBeInTheDocument();
  });

  it.each([[null], [undefined]])('reviewerNameWithNullishReviewedAt_%s_formatsEmptyString', (v) => {
    setDetail({ reviewerName: 'Ann Lee', submission: makeSubmission({ reviewedAt: v }) });
    renderIt();
    expect(screen.getByText('alm.externalLearning.reviewedByOn|Ann Lee|fmt(,en-US)')).toBeInTheDocument();
  });

  it('reviewedAtOnly_showsFormattedDateWithEmptyName', () => {
    setDetail({ submission: makeSubmission({ reviewedAt: '2026-02-01T00:00:00Z' }) });
    renderIt();
    expect(
      screen.getByText('alm.externalLearning.reviewedByOn||fmt(2026-02-01T00:00:00Z,en-US)')
    ).toBeInTheDocument();
  });

  it('bothPresent_showsNameAndFormattedDate', () => {
    setDetail({
      reviewerName: 'Ann Lee',
      submission: makeSubmission({ reviewedAt: '2026-02-01T00:00:00Z' }),
    });
    renderIt();
    expect(
      screen.getByText('alm.externalLearning.reviewedByOn|Ann Lee|fmt(2026-02-01T00:00:00Z,en-US)')
    ).toBeInTheDocument();
  });

  it('reviewerComment_shownOrDashFallback', () => {
    setDetail({ submission: makeSubmission({ reviewerComment: 'Looks good' }) });
    const { unmount } = renderIt();
    expect(screen.getByText('Looks good')).toBeInTheDocument();
    unmount();
    setDetail();
    renderIt();
    expect(screen.queryByText('Looks good')).toBeNull();
    expect(screen.getAllByText('-').length).toBeGreaterThanOrEqual(2);
  });
});

describe('PrimeExternalLearningDetailContainer – submitted-on line', () => {
  it('modifiedAtPresent_showsLabelAndFormattedDate', () => {
    renderIt();
    expect(screen.getByText('text.externallearning.detail.requestSubmittedOn')).toBeInTheDocument();
    expect(screen.getByText('fmt(2026-01-15T10:00:00Z,en-US)')).toBeInTheDocument();
  });

  it('modifiedAtMissing_hidesSubmittedLine', () => {
    setDetail({ submission: makeSubmission({ modifiedAt: undefined }) });
    renderIt();
    expect(screen.queryByText('text.externallearning.detail.requestSubmittedOn')).toBeNull();
    expect(screen.getByRole('heading', { name: 'My Course' })).toBeInTheDocument();
  });
});

describe('PrimeExternalLearningDetailContainer – edit flow wiring', () => {
  const startEdit = () => fireEvent.click(screen.getByText('text.externallearning.detail.edit'));

  it('desktopSubmit_setsPendingSubmitOnInlineForm', () => {
    renderIt();
    startEdit();
    expect(screen.getByTestId('inline-edit-form').getAttribute('data-pending')).toBe('false');
    fireEvent.click(screen.getByText('alm.text.submit'));
    expect(screen.getByTestId('inline-edit-form').getAttribute('data-pending')).toBe('true');
  });

  it('mobileSubmit_inStickyBar_setsPendingSubmit', () => {
    mockCtl.isMobile = true;
    renderIt();
    startEdit();
    const bar = screen.getByTestId('sticky-bar');
    fireEvent.click(within(bar).getByText('alm.text.submit'));
    expect(screen.getByTestId('inline-edit-form').getAttribute('data-pending')).toBe('true');
  });

  it('inlineClearPendingSubmit_resetsPendingToFalse', () => {
    renderIt();
    startEdit();
    fireEvent.click(screen.getByText('alm.text.submit'));
    fireEvent.click(screen.getByText('inline-clear'));
    expect(screen.getByTestId('inline-edit-form').getAttribute('data-pending')).toBe('false');
  });

  it('inlineOnSuccess_navigatesToExternalLearningList', () => {
    renderIt();
    startEdit();
    fireEvent.click(screen.getByText('inline-success'));
    expect(mockNav.navigateToExternalLearningPage).toHaveBeenCalledTimes(1);
    expect(mockNav.navigateToMyLearningPage).not.toHaveBeenCalled();
  });

  it('inlineForm_receivesIdSettingsAndPendingFalseInitially', () => {
    renderIt('sub:1');
    startEdit();
    expect(mockCtl.inlineProps.submissionId).toBe('sub:1');
    expect(mockCtl.inlineProps.settings).toBe(SETTINGS);
    expect(mockCtl.inlineProps.pendingSubmit).toBe(false);
  });

  it('edit_withoutSettings_rendersNoInlineForm', () => {
    setDetail({ settings: null });
    renderIt();
    startEdit();
    expect(screen.queryByTestId('inline-edit-form')).toBeNull();
  });

  it('startEdit_buildsFormOptionsFromSubmissionUrlAndAttachmentName', () => {
    setDetail({
      submission: makeSubmission({ submissionUrl: 'https://cdn.example.com/a/report.pdf' }),
    });
    renderIt();
    startEdit();
    expect(mockCtl.inlineProps.formOptions.initialSubmissionUrl).toBe(
      'https://cdn.example.com/a/report.pdf'
    );
    expect(mockCtl.inlineProps.formOptions.initialFileNames).toEqual({
      attachments: ['report.pdf'],
    });
    expect(mockCtl.inlineProps.formOptions.initialValues).toEqual({ title: 'My Course' });
    expect(mockCtl.inlineProps.formOptions.initialDateTypes).toEqual({});
  });

  it('startEdit_withoutAttachment_hasEmptyInitialFileNames', () => {
    renderIt();
    startEdit();
    expect(mockCtl.inlineProps.formOptions.initialSubmissionUrl).toBe('');
    expect(mockCtl.inlineProps.formOptions.initialFileNames).toEqual({});
  });

  it('reEnteringEdit_remountsInlineForm', () => {
    renderIt();
    startEdit();
    expect(mockCtl.inlineMounts).toBe(1);
    fireEvent.click(screen.getByText('alm.text.cancel'));
    expect(screen.queryByTestId('inline-edit-form')).toBeNull();
    startEdit();
    expect(mockCtl.inlineMounts).toBe(2);
  });

  it('cancelAfterPendingSubmit_returnsToViewMode', () => {
    renderIt();
    startEdit();
    fireEvent.click(screen.getByText('alm.text.cancel'));
    expect(screen.queryByTestId('inline-edit-form')).toBeNull();
    expect(screen.getByText('text.externallearning.detail.edit')).toBeInTheDocument();
  });
});
