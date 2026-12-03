/*
Copyright 2026 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
jest.mock('react-intl', () => ({
  useIntl: jest.fn(() => ({
    formatMessage: jest.fn((descriptor: any) => descriptor.defaultMessage || descriptor.id),
  })),
}));

jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: jest.fn(() => ({ user: { contentLocale: 'en-US' } })),
}));

jest.mock('@utils/catalog', () => ({
  isJobaidContentTypeUrl: jest.fn(),
  getJobaidUrl: jest.fn(),
}));

jest.mock('@utils/global', () => ({
  getWidgetConfig: jest.fn(() => ({ isMobile: false })),
  updateURLParams: jest.fn(),
}));

jest.mock('@utils/widgets/utils', () => ({
  CalculateIfTablet: jest.fn(() => false),
}));

jest.mock('@utils/constants', () => ({
  ENGLISH_LOCALE: 'en-US',
  JOB_AID_ID: 'jobAidId',
  UPDATE_LO_ERROR: 'UPDATE_LO_ERROR',
  DEFUALT_LO_INCLUDE: 'enrollment',
}));

jest.mock('@common/APIService', () => ({
  __esModule: true,
  default: {
    unenrollFromTraining: jest.fn(),
  },
}));

jest.mock('@common/Alert/useAlert', () => ({
  useAlert: jest.fn(() => [jest.fn()]),
}));

jest.mock('@common/Alert/AlertDialog', () => ({
  AlertType: { error: 'error', success: 'success' },
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn((key: string) => key),
}));

jest.mock('@utils/playback-utils', () => ({
  LaunchPlayer: jest.fn(),
}));

jest.mock('@utils/lo-utils', () => ({
  getTraining: jest.fn(),
  fetchJobAidResource: jest.fn(),
}));

jest.mock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper', () => ({
  openJobAid: jest.fn(),
}));

jest.mock('@common/ALMCustomHooks', () => ({
  DEFUALT_LO_INCLUDE: 'enrollment',
}));

import React from 'react';
import ReactDOM from 'react-dom';
import { act } from '@testing-library/react';
import { useIntl } from 'react-intl';
import { useUserContext } from '@contextProviders/userContextProvider';
import { useJobAids } from '@hooks/useJobAids';
import * as catalogUtils from '@utils/catalog';
import APIServiceInstance from '@common/APIService';
import * as playbackUtils from '@utils/playback-utils';
import * as globalUtils from '@utils/global';
import { CalculateIfTablet } from '@utils/widgets/utils';

const mockLaunchPlayer = playbackUtils.LaunchPlayer as jest.Mock;
const mockUnenroll = APIServiceInstance.unenrollFromTraining as jest.Mock;

function renderUseJobAids(training: any, handlers: any = {}) {
  const result: any = { current: null };
  const container = document.createElement('div');
  document.body.appendChild(container);
  act(() => {
    ReactDOM.render(
      React.createElement(() => {
        result.current = useJobAids(
          training,
          handlers.handleLoEnrollment,
          handlers.updateLearningObject,
          handlers.unEnrollmentHandler,
          handlers.removeTrainingFromListById
        );
        return null;
      }),
      container
    );
  });
  return { result };
}

const makeTraining = (overrides: any = {}): any => ({
  id: 'jobAid:1',
  loType: 'jobAid',
  enrollment: null,
  instances: [{ id: 'inst:1' }],
  ...overrides,
});

describe('useJobAids gaps', () => {
  beforeEach(() => {
    (useIntl as jest.Mock).mockReturnValue({
      formatMessage: jest.fn((d: any) => d.defaultMessage || d.id),
    });
    (useUserContext as jest.Mock).mockReturnValue({ user: { contentLocale: 'en-US' } });
    (globalUtils.getWidgetConfig as jest.Mock).mockReturnValue({ isMobile: false });
    (CalculateIfTablet as jest.Mock).mockReturnValue(false);
    (require('@common/Alert/useAlert').useAlert as jest.Mock).mockReturnValue([jest.fn()]);
    (catalogUtils.isJobaidContentTypeUrl as jest.Mock).mockReturnValue(false);
  });

  describe('handleJobAidClick player dimension', () => {
    it('handleJobAidClick_desktop_launchesPlayerAt70PercentWithTraining', () => {
      const training = makeTraining();
      const { result } = renderUseJobAids(training);

      act(() => {
        result.current.handleJobAidClick(training);
      });

      expect(mockLaunchPlayer).toHaveBeenCalledWith({
        trainingId: 'jobAid:1',
        playerDimension: '70%',
        lo: training,
      });
    });

    it('handleJobAidClick_mobileNonTablet_uses100PercentDimension', () => {
      (globalUtils.getWidgetConfig as jest.Mock).mockReturnValue({ isMobile: true });
      const training = makeTraining();
      const { result } = renderUseJobAids(training);

      act(() => {
        result.current.handleJobAidClick(training);
      });

      expect(mockLaunchPlayer).toHaveBeenCalledWith(
        expect.objectContaining({ playerDimension: '100%' })
      );
    });

    it('handleJobAidClick_tabletViewport_uses100PercentDimension', () => {
      (CalculateIfTablet as jest.Mock).mockReturnValue(true);
      const training = makeTraining();
      const { result } = renderUseJobAids(training);

      act(() => {
        result.current.handleJobAidClick(training);
      });

      expect(mockLaunchPlayer).toHaveBeenCalledWith(
        expect.objectContaining({ playerDimension: '100%' })
      );
    });

    it('handleJobAidClick_explicitDimensionOption_overridesViewportDefault', () => {
      (globalUtils.getWidgetConfig as jest.Mock).mockReturnValue({ isMobile: true });
      const training = makeTraining();
      const { result } = renderUseJobAids(training);

      act(() => {
        result.current.handleJobAidClick(training, { playerDimension: '50%' });
      });

      expect(mockLaunchPlayer).toHaveBeenCalledWith(
        expect.objectContaining({ playerDimension: '50%' })
      );
    });

    it('handleJobAidClick_optionsWithoutDimension_fallsBackToViewportDefault', () => {
      const training = makeTraining();
      const { result } = renderUseJobAids(training);

      act(() => {
        result.current.handleJobAidClick(training, {});
      });

      expect(mockLaunchPlayer).toHaveBeenCalledWith(
        expect.objectContaining({ playerDimension: '70%' })
      );
    });
  });

  describe('unenroll without enrollment id', () => {
    it('unenroll_noEnrollmentId_marksEnrolledWhileRequestIsPendingThenClearsOnSuccess', async () => {
      let resolveUnenroll: (v?: any) => void = () => {};
      mockUnenroll.mockReturnValue(new Promise(resolve => (resolveUnenroll = resolve)));
      const { result } = renderUseJobAids(makeTraining({ enrollment: null }));
      expect(result.current.isEnrolled).toBe(false);

      act(() => {
        result.current.unenroll();
      });

      expect(mockUnenroll).toHaveBeenCalledWith(undefined);
      expect(result.current.isEnrolled).toBe(true);

      await act(async () => {
        resolveUnenroll({});
      });

      expect(result.current.isEnrolled).toBe(false);
    });

    it('unenroll_withEnrollmentId_doesNotFlipEnrolledBeforeRequestResolves', async () => {
      mockUnenroll.mockResolvedValueOnce({});
      const { result } = renderUseJobAids(makeTraining({ enrollment: { id: 'e1' } }));
      await act(async () => {
        await result.current.unenroll();
      });
      expect(result.current.isEnrolled).toBe(false);
      mockUnenroll.mockReturnValue(new Promise(() => {}));

      act(() => {
        result.current.unenroll();
      });

      expect(mockUnenroll).toHaveBeenLastCalledWith('e1');
      expect(result.current.isEnrolled).toBe(false);
    });
  });
});
