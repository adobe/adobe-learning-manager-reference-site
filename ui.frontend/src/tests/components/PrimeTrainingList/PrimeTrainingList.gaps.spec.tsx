/**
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
import { render, screen, fireEvent } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import { Provider as SpectrumProvider, defaultTheme } from '@adobe/react-spectrum';
import PrimeTrainingList from '@components/Catalog/PrimeTrainingList/PrimeTrainingList';
import { useTrainingCard } from '@hooks/catalog/useTrainingCard';
import { useJobAids } from '@hooks/useJobAids';
import { useAlert } from '@common/Alert/useAlert';
import { useRatingsTemplate } from '@utils/hooks';
import { useDeviceTypeContext } from '@contextProviders/DeviceContextProvider';
import {
  GetTranslation,
  GetTranslationReplaced,
  GetTranslationsReplaced,
} from '@utils/translationService';
import { canShowPrice } from '@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper';
import {
  getALMObject,
  isAccAltCompletionEnabled,
  redirectToLoginAndAbort,
} from '@utils/global';
import { canAddSnippet, getTrainingLink } from '@utils/lo-utils';
import { splitStringIntoArray } from '@utils/catalog';
import { modifyTimeDDMMYY } from '@utils/dateTime';
import { getFormattedPrice } from '@utils/price';
import { downloadFile } from '@utils/widgets/utils';
import { PrimeAccount, PrimeLearningObject } from '@models/PrimeModels';

// Factory mocks prevent transitive imports (e.g. ESCustomHooks) from executing at load time
jest.mock('@hooks/catalog/useTrainingCard', () => ({ useTrainingCard: jest.fn() }));
jest.mock('@hooks/useJobAids', () => ({ useJobAids: jest.fn() }));
jest.mock('@common/Alert/useAlert', () => ({ useAlert: jest.fn() }));
jest.mock('@utils/hooks', () => ({ useRatingsTemplate: jest.fn() }));
jest.mock('@contextProviders/DeviceContextProvider', () => ({ useDeviceTypeContext: jest.fn() }));
jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn(),
  GetTranslationReplaced: jest.fn(),
  GetTranslationsReplaced: jest.fn(),
  formatMap: { 'Self Paced': 'alm.format.self.paced' },
}));
jest.mock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper', () => ({
  canShowPrice: jest.fn(),
}));
jest.mock('@utils/global', () => ({
  getALMObject: jest.fn(),
  getALMConfig: jest.fn(() => ({})),
  isAccAltCompletionEnabled: jest.fn(),
  navigateToLogin: jest.fn(),
  redirectToLoginAndAbort: jest.fn(),
}));
jest.mock('@utils/lo-utils', () => ({
  canAddSnippet: jest.fn(),
  getTrainingLink: jest.fn(),
}));
jest.mock('@utils/catalog', () => ({ splitStringIntoArray: jest.fn() }));
jest.mock('@utils/dateTime', () => ({ modifyTimeDDMMYY: jest.fn() }));
jest.mock('@utils/price', () => ({ getFormattedPrice: jest.fn() }));
jest.mock('@utils/widgets/utils', () => ({ downloadFile: jest.fn() }));
jest.mock('@utils/overview', () => ({
  storeActionInNonLoggedMode: jest.fn(),
  storeJobAidIdInNonLoggedMode: jest.fn(),
}));
jest.mock('@components/Common/ALMEffectivenessDialog', () => ({
  ALMEffectivenessDialog: ({ onClose }: { onClose: () => void }) => (
    <div data-testid="effectiveness-dialog">
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));
jest.mock('@utils/icons/AddIcon', () => ({
  ADD_ICON: () => <svg data-testid="add-icon" />,
}));
jest.mock('@utils/icons/RemoveIcon', () => ({
  REMOVE_ICON: () => <svg data-testid="remove-icon" />,
}));
jest.mock('@utils/icons/DownloadIconWithoutCircle', () => ({
  DOWNLOAD_ICON_WITHOUT_CIRCLE: () => <svg data-testid="download-icon" />,
}));
jest.mock('@utils/icons/AlternateCompletionIcon', () => ({
  ALTERNATE_COMPLETION_ICON: () => <svg data-testid="alternate-completion-icon" />,
}));
jest.mock('@utils/icons/StandardCompletionIcon', () => ({
  STANDARD_COMPLETION_ICON: () => <svg data-testid="standard-completion-icon" />,
}));
jest.mock('@components/Common/ALMSessionAnalysisLink', () => ({
  ALMSessionAnalysisLink: (props: any) => (
    <div
      data-testid="session-analysis-link"
      data-analysis-launch-url={props.analysisLaunchUrl}
      data-analysis-download-url={props.analysisDownloadUrl}
      data-heading={props.heading}
    />
  ),
}));

const mockAccount: PrimeAccount = {
  id: 'account1',
  name: 'Test Account',
} as any;

const baseTraining: PrimeLearningObject = {
  id: 'training1',
  loType: 'course',
  localizedMetadata: [{ locale: 'en-US', name: 'Test Training', description: 'Test desc', overview: 'Test overview' }],
  instances: [{ id: 'instance1', state: 'ACTIVE' }],
  snippets: [],
  datePublished: '2024-01-01T00:00:00Z',
  price: 0,
  effectivenessIndex: 0,
} as any;

let mockCardClickHandler: jest.Mock;
let mockEnroll: jest.Mock;
let mockUnenroll: jest.Mock;
let mockHandleJobAidClick: jest.Mock;
let mockAlmAlert: jest.Mock;

// Default return for useTrainingCard — shared across all tests, overridden per-test as needed
const defaultTrainingCardReturn = () => ({
  format: 'Self Paced',
  type: 'course',
  skillNames: 'JavaScript, React',
  name: 'Test Training',
  description: 'Test desc',
  listThumbnailBgStyle: {},
  enrollment: null as any,
  cardClickHandler: mockCardClickHandler,
  overview: 'Test overview',
});

beforeEach(() => {
  mockCardClickHandler = jest.fn();
  mockEnroll = jest.fn().mockResolvedValue(undefined);
  mockUnenroll = jest.fn().mockResolvedValue(undefined);
  mockHandleJobAidClick = jest.fn();
  mockAlmAlert = jest.fn();

  (useTrainingCard as jest.Mock).mockReturnValue(defaultTrainingCardReturn());
  (useJobAids as jest.Mock).mockReturnValue({ enroll: mockEnroll, unenroll: mockUnenroll, handleJobAidClick: mockHandleJobAidClick });
  (useAlert as jest.Mock).mockReturnValue([mockAlmAlert]);
  (useRatingsTemplate as jest.Mock).mockReturnValue(null);
  (useDeviceTypeContext as jest.Mock).mockReturnValue({ isMobile: false, isTablet: false, isDesktop: true });
  (GetTranslation as jest.Mock).mockImplementation((key: string) => key);
  (GetTranslationReplaced as jest.Mock).mockImplementation((key: string) => key);
  (GetTranslationsReplaced as jest.Mock).mockImplementation((key: string) => key);
  (canShowPrice as jest.Mock).mockReturnValue(false);
  (isAccAltCompletionEnabled as jest.Mock).mockReturnValue(false);
  (getALMObject as jest.Mock).mockReturnValue({ getTrainingUrl: null });
  (canAddSnippet as jest.Mock).mockReturnValue(true);
  (getTrainingLink as jest.Mock).mockImplementation((id: string) => `/training/${id}`);
  (splitStringIntoArray as jest.Mock).mockImplementation((str: string) => str.split(', '));
  (modifyTimeDDMMYY as jest.Mock).mockReturnValue('01/01/2024');
  (getFormattedPrice as jest.Mock).mockImplementation((price: number) => `$${price}`);
});

const renderComponent = (
  trainingOverrides: Partial<PrimeLearningObject> = {},
  props: Record<string, any> = {}
) => {
  const training = { ...baseTraining, ...trainingOverrides } as PrimeLearningObject;
  return render(
    <SpectrumProvider theme={defaultTheme}>
      <IntlProvider locale="en" messages={{}}>
        <PrimeTrainingList
          training={training}
          account={mockAccount}
          guest={false}
          showRating={false}
          showEffectivenessIndex={false}
          handleLoEnrollment={jest.fn()}
          updateLearningObject={jest.fn()}
          removeTrainingFromListById={jest.fn()}
          {...props}
        />
      </IntlProvider>
    </SpectrumProvider>
  );
};

const jobAidResources = (contentType = 'PDF') =>
  [{ id: 'instance1', loResources: [{ resources: [{ downloadUrl: 'https://example.com/file.pdf', contentType }] }] }] as any;

const titleLink = (container: HTMLElement) =>
  container.querySelector('[data-automationid="Test Training-title"]') as HTMLElement;

describe('PrimeTrainingList gaps', () => {
  beforeEach(() => {
    (getTrainingLink as jest.Mock).mockImplementation((id: string) => `#/training/${id}`);
  });

  describe('redirectActionHandler: ctrl/meta click', () => {
    it('ctrlClick_whenWrapperProvidesGetTrainingUrl_letsBrowserOpenNewTabAndSkipsCardClick', () => {
      (getALMObject as jest.Mock).mockReturnValue({ getTrainingUrl: jest.fn() });
      const { container } = renderComponent();
      const notPrevented = fireEvent.click(titleLink(container), { ctrlKey: true });
      expect(notPrevented).toBe(true);
      expect(mockCardClickHandler).not.toHaveBeenCalled();
    });

    it('metaClick_whenWrapperProvidesGetTrainingUrl_letsBrowserOpenNewTabAndSkipsCardClick', () => {
      (getALMObject as jest.Mock).mockReturnValue({ getTrainingUrl: jest.fn() });
      const { container } = renderComponent();
      const notPrevented = fireEvent.click(titleLink(container), { metaKey: true });
      expect(notPrevented).toBe(true);
      expect(mockCardClickHandler).not.toHaveBeenCalled();
    });

    it('plainClick_whenWrapperProvidesGetTrainingUrl_preventsDefaultAndCallsCardClick', () => {
      (getALMObject as jest.Mock).mockReturnValue({ getTrainingUrl: jest.fn() });
      const { container } = renderComponent();
      const notPrevented = fireEvent.click(titleLink(container));
      expect(notPrevented).toBe(false);
      expect(mockCardClickHandler).toHaveBeenCalledTimes(1);
    });

    it('ctrlClick_withoutGetTrainingUrl_stillPreventsDefaultAndCallsCardClick', () => {
      (getALMObject as jest.Mock).mockReturnValue({ getTrainingUrl: null });
      const { container } = renderComponent();
      const notPrevented = fireEvent.click(titleLink(container), { ctrlKey: true });
      expect(notPrevented).toBe(false);
      expect(mockCardClickHandler).toHaveBeenCalledTimes(1);
    });

    it('ctrlClick_onJobAidTitle_doesNotStartExplore', () => {
      (useTrainingCard as jest.Mock).mockReturnValue({ ...defaultTrainingCardReturn(), type: 'jobAid' });
      (getALMObject as jest.Mock).mockReturnValue({ getTrainingUrl: jest.fn() });
      const { container } = renderComponent({ loType: 'jobAid' });
      fireEvent.click(titleLink(container), { ctrlKey: true });
      expect(mockEnroll).not.toHaveBeenCalled();
    });
  });

  describe('redirectActionHandler: closeModal', () => {
    let rafCallbacks: Array<() => void>;
    beforeEach(() => {
      rafCallbacks = [];
      jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: any) => {
        rafCallbacks.push(cb);
        return rafCallbacks.length;
      });
    });
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('click_withCloseModal_closesFirstAndDefersCardClickToNextFrame', () => {
      const closeModal = jest.fn();
      const { container } = renderComponent({}, { closeModal });
      userEvent.click(titleLink(container));
      expect(closeModal).toHaveBeenCalledTimes(1);
      expect(mockCardClickHandler).not.toHaveBeenCalled();
      rafCallbacks.forEach(cb => cb());
      expect(mockCardClickHandler).toHaveBeenCalledTimes(1);
    });

    it('click_withCloseModalOnJobAid_defersExploreToNextFrame', async () => {
      (useTrainingCard as jest.Mock).mockReturnValue({ ...defaultTrainingCardReturn(), type: 'jobAid' });
      const closeModal = jest.fn();
      const { container } = renderComponent({ loType: 'jobAid' }, { closeModal });
      userEvent.click(titleLink(container));
      expect(closeModal).toHaveBeenCalledTimes(1);
      expect(mockEnroll).not.toHaveBeenCalled();
      rafCallbacks.forEach(cb => cb());
      await waitFor(() => expect(mockHandleJobAidClick).toHaveBeenCalledTimes(1));
      expect(mockEnroll).toHaveBeenCalledTimes(1);
      expect(mockCardClickHandler).not.toHaveBeenCalled();
    });

    it('click_withoutCloseModal_callsCardClickImmediately', () => {
      const { container } = renderComponent();
      userEvent.click(titleLink(container));
      expect(mockCardClickHandler).toHaveBeenCalledTimes(1);
      expect(rafCallbacks).toHaveLength(0);
    });
  });

  describe('downloadClickHandler', () => {
    const jobAid = () =>
      (useTrainingCard as jest.Mock).mockReturnValue({ ...defaultTrainingCardReturn(), type: 'jobAid', enrollment: null });
    const clickDownload = () => userEvent.click(screen.getAllByTestId('download-icon')[0].closest('button')!);

    it('notEnrolled_enrollsThenAlertsAndDownloads', async () => {
      jobAid();
      renderComponent({ loType: 'jobAid', instances: jobAidResources() });
      clickDownload();
      await waitFor(() => expect(downloadFile).toHaveBeenCalledTimes(1));
      expect(downloadFile).toHaveBeenCalledWith('https://example.com/file.pdf');
      expect(mockEnroll).toHaveBeenCalledTimes(1);
      expect(mockAlmAlert).toHaveBeenCalledWith(true, 'alm.jobaid.added', 'success');
    });

    it('enrolled_downloadsWithoutEnrollingOrAlerting', async () => {
      const enrollment = { state: 'STARTED', loInstance: { id: 'instance1' } };
      (useTrainingCard as jest.Mock).mockReturnValue({ ...defaultTrainingCardReturn(), type: 'jobAid', enrollment });
      renderComponent({ loType: 'jobAid', instances: jobAidResources(), enrollment: enrollment as any });
      clickDownload();
      await waitFor(() => expect(downloadFile).toHaveBeenCalledWith('https://example.com/file.pdf'));
      expect(mockEnroll).not.toHaveBeenCalled();
      expect(mockAlmAlert).not.toHaveBeenCalled();
    });

    it('enrollFails_alertsErrorAndDoesNotDownload', async () => {
      jobAid();
      mockEnroll.mockRejectedValue(new Error('nope'));
      renderComponent({ loType: 'jobAid', instances: jobAidResources() });
      clickDownload();
      await waitFor(() => expect(mockAlmAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', 'error'));
      expect(downloadFile).not.toHaveBeenCalled();
    });
  });

  describe('due date: device visibility and loInstance fallback', () => {
    const enrolled = (extra: any = {}) => {
      const enrollment = { state: 'STARTED', progressPercent: 30, ...extra };
      (useTrainingCard as jest.Mock).mockReturnValue({ ...defaultTrainingCardReturn(), enrollment });
      return enrollment;
    };
    const dueContainers = (c: HTMLElement) => c.querySelectorAll('.dueDateContainer');
    const dueLabels = (c: HTMLElement) => c.querySelectorAll('[id="primelxp-dateDue"]');

    beforeEach(() => {
      (modifyTimeDDMMYY as jest.Mock).mockImplementation((date: string) => `fmt:${date}`);
    });

    it('mobileWithDueDate_showsDueDate', () => {
      (useDeviceTypeContext as jest.Mock).mockReturnValue({ isMobile: true, isTablet: false, isDesktop: false });
      const { container } = renderComponent({ enrollment: enrolled({ completionDeadline: '2024-03-03' }) as any });
      expect(dueLabels(container).length).toBeGreaterThan(0);
      expect(screen.getAllByText('fmt:2024-03-03').length).toBeGreaterThan(0);
    });

    it('mobileWithoutDueDate_hidesDueDateContainer', () => {
      (useDeviceTypeContext as jest.Mock).mockReturnValue({ isMobile: true, isTablet: false, isDesktop: false });
      const { container } = renderComponent({ enrollment: enrolled() as any });
      expect(dueContainers(container)).toHaveLength(0);
    });

    it('tabletWithoutDueDate_rendersContainerButNoDueLabel', () => {
      (useDeviceTypeContext as jest.Mock).mockReturnValue({ isMobile: false, isTablet: true, isDesktop: false });
      const { container } = renderComponent({ enrollment: enrolled() as any });
      expect(dueContainers(container).length).toBeGreaterThan(0);
      expect(dueLabels(container)).toHaveLength(0);
    });

    it('desktopWithoutDueDate_rendersContainerButNoDueLabel', () => {
      const { container } = renderComponent({ enrollment: enrolled() as any });
      expect(dueContainers(container).length).toBeGreaterThan(0);
      expect(dueLabels(container)).toHaveLength(0);
    });

    it('enrollmentCompletionDeadline_isPreferredOverLoInstanceDeadline', () => {
      const { container } = renderComponent({
        enrollment: enrolled({ completionDeadline: '2024-03-03', loInstance: { completionDeadline: '2025-05-05' } }) as any,
      });
      expect(dueLabels(container).length).toBeGreaterThan(0);
      expect(screen.getAllByText('fmt:2024-03-03').length).toBeGreaterThan(0);
      expect(screen.queryByText('fmt:2025-05-05')).not.toBeInTheDocument();
    });

    it('loInstanceCompletionDeadline_usedWhenEnrollmentHasNone', () => {
      const { container } = renderComponent({
        enrollment: enrolled({ completionDeadline: null, loInstance: { completionDeadline: '2025-05-05' } }) as any,
      });
      expect(dueLabels(container).length).toBeGreaterThan(0);
      expect(screen.getAllByText('fmt:2025-05-05').length).toBeGreaterThan(0);
    });
  });
});
