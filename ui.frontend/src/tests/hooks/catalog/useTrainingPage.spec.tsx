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
/**
 * Unit tests for useTrainingPage.tsx hook
 * Focused on the getTraining error-handling path: when fetching a training
 * fails, the hook should surface an alert and navigate away, routing
 * PERSONALIZED_PATH errors to the home page and everything else to the catalog.
 *
 * Note: jest.config.js sets `resetMocks: true`, which wipes mock implementations
 * (including ones set via the jest.mock() factory below) before every test.
 * All default return values are therefore (re-)established in beforeEach.
 */

jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getALMAccount: jest.fn(),
  getALMObject: jest.fn(),
  getALMUser: jest.fn(),
  getPageAttributes: jest.fn(),
  isAccAltCompletionEnabled: jest.fn(),
}));

jest.mock('@utils/lo-utils', () => ({
  determineLoType: jest.fn(),
  fetchCourseInstanceMapping: jest.fn(),
  getErrorMessage: jest.fn(),
  getTraining: jest.fn(),
  getTrainingFromOfflineCache: jest.fn(),
}));

jest.mock('@utils/hooks', () => ({
  filterTrainingInstance: jest.fn(),
  getLocale: jest.fn(),
  useBadge: jest.fn(),
  useCardIcon: jest.fn(),
  useLocalizedMetaData: jest.fn(),
  useTrainingSkills: jest.fn(),
}));

jest.mock('@utils/catalog', () => ({
  getJobaidUrl: jest.fn(),
  isJobaidContentTypeUrl: jest.fn(),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn(),
  getPreferredLocalizedMetadata: jest.fn(),
}));

jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: jest.fn(),
}));

jest.mock('@common/Alert/useAlert', () => ({
  useAlert: jest.fn(),
}));

jest.mock('@common/APIService', () => ({
  __esModule: true,
  default: {
    getTraining: jest.fn(),
    getTrainingInstanceSummary: jest.fn(),
    getRubricAssessment: jest.fn(),
    getEvaluationResult: jest.fn(),
  },
}));

jest.mock('@utils/jsonAPIAdapter', () => ({
  JsonApiParse: jest.fn(),
}));

jest.mock('@utils/playback-utils', () => ({
  LaunchPlayer: jest.fn(),
  ClosePlayerFromOutside: jest.fn(),
}));

jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { ajax: jest.fn() },
}));

jest.mock('@common/ALMCustomHooks', () => ({
  DEFUALT_LO_INCLUDE: '',
}));

jest.mock('@hooks/catalog/useTrainingPageHelper', () => ({
  findPrimaryEnrolledInstance: jest.fn(),
}));

jest.mock('@utils/breadcrumbUtils', () => ({
  clearBreadcrumbPathDetails: jest.fn(),
  getBreadcrumbPath: jest.fn(),
  popFromBreadcrumbPath: jest.fn(),
  restorePreviousBreadcrumbPath: jest.fn(),
}));

import React from 'react';
import ReactDOM from 'react-dom';
import { act } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { useTrainingPage } from '@hooks/catalog/useTrainingPage';
import APIServiceInstance from '@common/APIService';
import * as loUtils from '@utils/lo-utils';
import * as hooksUtils from '@utils/hooks';
import * as globalUtils from '@utils/global';
import { useAlert } from '@common/Alert/useAlert';
import { useUserContext } from '@contextProviders/userContextProvider';
import { getBreadcrumbPath, popFromBreadcrumbPath } from '@utils/breadcrumbUtils';
import { PERSONALIZED_PATH, COURSE } from '@utils/constants';
import { LaunchPlayer, ClosePlayerFromOutside } from '@utils/playback-utils';
import { GetTranslation } from '@utils/translationService';

const mockLaunchPlayer = LaunchPlayer as jest.MockedFunction<typeof LaunchPlayer>;
const mockClosePlayerFromOutside = ClosePlayerFromOutside as jest.MockedFunction<
  typeof ClosePlayerFromOutside
>;
const mockGetTraining = APIServiceInstance.getTraining as jest.MockedFunction<
  typeof APIServiceInstance.getTraining
>;
const mockGetTrainingInstanceSummary =
  APIServiceInstance.getTrainingInstanceSummary as jest.MockedFunction<
    typeof APIServiceInstance.getTrainingInstanceSummary
  >;
const mockGetRubricAssessment = APIServiceInstance.getRubricAssessment as jest.MockedFunction<
  typeof APIServiceInstance.getRubricAssessment
>;
const mockGetEvaluationResult = APIServiceInstance.getEvaluationResult as jest.MockedFunction<
  typeof APIServiceInstance.getEvaluationResult
>;
const mockDetermineLoType = loUtils.determineLoType as jest.MockedFunction<
  typeof loUtils.determineLoType
>;
const mockGetErrorMessage = loUtils.getErrorMessage as jest.MockedFunction<
  typeof loUtils.getErrorMessage
>;
const mockGetTrainingFromOfflineCache = loUtils.getTrainingFromOfflineCache as jest.MockedFunction<
  typeof loUtils.getTrainingFromOfflineCache
>;
const mockFilterTrainingInstance = hooksUtils.filterTrainingInstance as jest.MockedFunction<
  typeof hooksUtils.filterTrainingInstance
>;
const mockGetLocale = hooksUtils.getLocale as jest.MockedFunction<typeof hooksUtils.getLocale>;
const mockUseBadge = hooksUtils.useBadge as jest.MockedFunction<typeof hooksUtils.useBadge>;
const mockUseCardIcon = hooksUtils.useCardIcon as jest.MockedFunction<
  typeof hooksUtils.useCardIcon
>;
const mockUseLocalizedMetaData = hooksUtils.useLocalizedMetaData as jest.MockedFunction<
  typeof hooksUtils.useLocalizedMetaData
>;
const mockUseTrainingSkills = hooksUtils.useTrainingSkills as jest.MockedFunction<
  typeof hooksUtils.useTrainingSkills
>;
const mockGetALMConfig = globalUtils.getALMConfig as jest.MockedFunction<
  typeof globalUtils.getALMConfig
>;
const mockGetALMAccount = globalUtils.getALMAccount as jest.MockedFunction<
  typeof globalUtils.getALMAccount
>;
const mockGetALMObject = globalUtils.getALMObject as jest.MockedFunction<
  typeof globalUtils.getALMObject
>;
const mockGetPageAttributes = globalUtils.getPageAttributes as jest.MockedFunction<
  typeof globalUtils.getPageAttributes
>;
const mockIsAccAltCompletionEnabled = globalUtils.isAccAltCompletionEnabled as jest.MockedFunction<
  typeof globalUtils.isAccAltCompletionEnabled
>;
const mockUseAlert = useAlert as jest.MockedFunction<typeof useAlert>;
const mockUseUserContext = useUserContext as jest.MockedFunction<typeof useUserContext>;
const mockGetBreadcrumbPath = getBreadcrumbPath as jest.MockedFunction<typeof getBreadcrumbPath>;
const mockPopFromBreadcrumbPath = popFromBreadcrumbPath as jest.MockedFunction<
  typeof popFromBreadcrumbPath
>;

function createStoreWithState() {
  return createStore(() => ({
    appState: { isOnline: true },
    catalog: { offlineTrainings: [] },
  }));
}

function renderTrainingPageHook(
  trainingId: string,
  routeParams: {
    moduleIdFromRoute?: string;
    childCourseId?: string;
    childCourseInstanceId?: string;
  } = {}
) {
  const result: any = { current: null };
  const store = createStoreWithState();
  const container = document.createElement('div');
  document.body.appendChild(container);

  function TestComponent({
    moduleIdFromRoute,
    childCourseId,
    childCourseInstanceId,
  }: {
    moduleIdFromRoute: string;
    childCourseId: string;
    childCourseInstanceId: string;
  }) {
    result.current = useTrainingPage(
      trainingId,
      '',
      {},
      false,
      moduleIdFromRoute,
      childCourseId,
      childCourseInstanceId
    );
    return null;
  }

  const renderWithRouteParams = (params: typeof routeParams) => {
    act(() => {
      ReactDOM.render(
        <Provider store={store}>
          <IntlProvider locale="en" messages={{}}>
            <TestComponent
              moduleIdFromRoute={params.moduleIdFromRoute || ''}
              childCourseId={params.childCourseId || ''}
              childCourseInstanceId={params.childCourseInstanceId || ''}
            />
          </IntlProvider>
        </Provider>,
        container
      );
    });
  };

  renderWithRouteParams(routeParams);

  return {
    result,
    rerenderWithRouteParams: async (params: typeof routeParams) => {
      renderWithRouteParams(params);
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
    },
    unmount: () => {
      ReactDOM.unmountComponentAtNode(container);
      document.body.removeChild(container);
    },
  };
}

describe('useTrainingPage', () => {
  const mockAlmAlert = jest.fn();
  let almObject: {
    isPrimeUserLoggedIn: jest.Mock;
    navigateToCatalogPage: jest.Mock;
    navigateToHomePage: jest.Mock;
    navigateToTrainingOverviewPage: jest.Mock;
    updateModuleIdInUrl: jest.Mock;
  };

  beforeEach(() => {
    almObject = {
      isPrimeUserLoggedIn: jest.fn(() => true),
      navigateToCatalogPage: jest.fn(),
      navigateToHomePage: jest.fn(),
      navigateToTrainingOverviewPage: jest.fn(),
      updateModuleIdInUrl: jest.fn(),
    };

    mockGetALMConfig.mockReturnValue({ primeApiURL: 'https://test.api.com/primeapi/v2' } as any);
    mockGetALMAccount.mockResolvedValue({} as any);
    mockGetALMObject.mockReturnValue(almObject as any);
    mockGetPageAttributes.mockReturnValue({} as any);
    mockIsAccAltCompletionEnabled.mockReturnValue(false);

    mockGetTrainingFromOfflineCache.mockReturnValue(null as any);
    mockGetErrorMessage.mockReturnValue('Something went wrong');

    mockFilterTrainingInstance.mockImplementation(
      (response: any) => ({ learningObject: response } as any)
    );
    mockGetLocale.mockReturnValue('');
    mockUseBadge.mockReturnValue(undefined as any);
    mockUseCardIcon.mockReturnValue({
      cardIconUrl: '',
      color: '',
      bannerUrl: '',
      cardBgStyle: {},
    } as any);
    mockUseLocalizedMetaData.mockReturnValue({} as any);
    mockUseTrainingSkills.mockReturnValue([] as any);

    mockUseAlert.mockReturnValue([mockAlmAlert] as any);
    mockUseUserContext.mockReturnValue({
      user: { account: {}, contentLocale: 'en-US' },
    } as any);

    mockGetTrainingInstanceSummary.mockResolvedValue(null as any);
    mockGetBreadcrumbPath.mockReturnValue({ parentPath: [], currentTrainingId: '' } as any);
  });

  describe('getTraining error handling', () => {
    it('navigates to the home page when a PERSONALIZED_PATH training fails to load', async () => {
      jest.useFakeTimers();
      mockDetermineLoType.mockReturnValue(PERSONALIZED_PATH as any);
      mockGetTraining.mockRejectedValue({ status: 500 });

      const { unmount } = renderTrainingPageHook('personalizedPath:123');

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockAlmAlert).toHaveBeenCalledWith(true, 'Something went wrong', 'error');
      expect(almObject.navigateToHomePage).not.toHaveBeenCalled();

      act(() => {
        jest.advanceTimersByTime(3000);
      });

      expect(almObject.navigateToHomePage).toHaveBeenCalled();
      expect(almObject.navigateToCatalogPage).not.toHaveBeenCalled();

      jest.useRealTimers();
      unmount();
    });

    it('navigates to the catalog page when a non-PERSONALIZED_PATH training fails to load', async () => {
      mockDetermineLoType.mockReturnValue(COURSE as any);
      mockGetTraining.mockRejectedValue({ status: 500 });

      const { unmount } = renderTrainingPageHook('course:123');

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockAlmAlert).toHaveBeenCalledWith(true, 'Something went wrong', 'error');
      expect(almObject.navigateToCatalogPage).toHaveBeenCalledWith({ timeOut: 300 });
      expect(almObject.navigateToHomePage).not.toHaveBeenCalled();

      unmount();
    });

    it('does not navigate away when getErrorMessage returns an empty message', async () => {
      mockDetermineLoType.mockReturnValue(PERSONALIZED_PATH as any);
      mockGetErrorMessage.mockReturnValue('');
      mockGetTraining.mockRejectedValue({ status: 500 });

      const { unmount } = renderTrainingPageHook('personalizedPath:123');

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockAlmAlert).not.toHaveBeenCalled();
      expect(almObject.navigateToHomePage).not.toHaveBeenCalled();
      expect(almObject.navigateToCatalogPage).not.toHaveBeenCalled();

      unmount();
    });
  });

  describe('breadcrumb cleanup on overview load', () => {
    it('cleans up the breadcrumb stack for a personalized path even though its instance has no id', async () => {
      mockGetTraining.mockResolvedValue({
        id: 'personalizedPath:123',
        loType: PERSONALIZED_PATH,
      } as any);

      const { unmount } = renderTrainingPageHook('personalizedPath:123');

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockPopFromBreadcrumbPath).toHaveBeenCalledWith('personalizedPath:123');

      unmount();
    });

    it('skips breadcrumb cleanup while the training instance is still unresolved', async () => {
      mockDetermineLoType.mockReturnValue(COURSE as any);
      mockGetTraining.mockRejectedValue({ status: 500 });

      const { unmount } = renderTrainingPageHook('course:123');

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockPopFromBreadcrumbPath).not.toHaveBeenCalled();

      unmount();
    });
  });

  describe('getRubricAssessment / getEvaluationResult error classification', () => {
    beforeEach(() => {
      mockGetTraining.mockResolvedValue({} as any);
    });

    it('getRubricAssessment resolves with the real result on success', async () => {
      mockGetRubricAssessment.mockResolvedValue({ rubricAssessmentId: 1 } as any);

      const { result, unmount } = renderTrainingPageHook('course:123');
      const value = await result.current.getRubricAssessment('course:123', 'resource-1', 'en_US');

      expect(mockGetRubricAssessment).toHaveBeenCalledWith('course:123', 'resource-1', 'en_US');
      expect(value).toEqual({ rubricAssessmentId: 1 });
      unmount();
    });

    it('getRubricAssessment resolves to undefined on a 404 (not yet evaluated)', async () => {
      mockGetRubricAssessment.mockRejectedValue({ status: 404 });

      const { result, unmount } = renderTrainingPageHook('course:123');
      const value = await result.current.getRubricAssessment('course:123', 'resource-1');

      expect(value).toBeUndefined();
      unmount();
    });

    it('getRubricAssessment resolves to null on a non-404 error', async () => {
      mockGetRubricAssessment.mockRejectedValue({ status: 500 });

      const { result, unmount } = renderTrainingPageHook('course:123');
      const value = await result.current.getRubricAssessment('course:123', 'resource-1');

      expect(value).toBeNull();
      unmount();
    });

    it('getEvaluationResult resolves with the real result on success', async () => {
      mockGetEvaluationResult.mockResolvedValue({ submittedBy: 'Jane Doe' } as any);

      const { result, unmount } = renderTrainingPageHook('course:123');
      const value = await result.current.getEvaluationResult('resource-1_grade', 'en_US');

      expect(mockGetEvaluationResult).toHaveBeenCalledWith('resource-1_grade', 'en_US');
      expect(value).toEqual({ submittedBy: 'Jane Doe' });
      unmount();
    });

    it('getEvaluationResult resolves to undefined on a 404 (not yet evaluated)', async () => {
      mockGetEvaluationResult.mockRejectedValue({ status: 404 });

      const { result, unmount } = renderTrainingPageHook('course:123');
      const value = await result.current.getEvaluationResult('resource-1_grade');

      expect(value).toBeUndefined();
      unmount();
    });

    it('getEvaluationResult resolves to null on a non-404 error', async () => {
      mockGetEvaluationResult.mockRejectedValue({ status: 500 });

      const { result, unmount } = renderTrainingPageHook('course:123');
      const value = await result.current.getEvaluationResult('resource-1_grade');

      expect(value).toBeNull();
      unmount();
    });
  });

  describe('guest module-route auto-launch', () => {
    beforeEach(() => {
      almObject.isPrimeUserLoggedIn.mockReturnValue(false);
    });

    const loResource = { id: 'resource:1_2_2001_0', publicallyConsumable: true } as any;

    function mockMainResponse(extraLoResource: any = loResource, subLOs: any[] = []) {
      const response: any = {
        id: 'course:123',
        loType: COURSE,
        subLOs,
      };
      mockDetermineLoType.mockReturnValue(COURSE as any);
      mockGetTraining.mockResolvedValue(response);
      mockFilterTrainingInstance.mockImplementation((resp: any) => {
        if (resp === response) {
          return {
            id: 'instance:1',
            learningObject: resp,
            loResources: extraLoResource ? [extraLoResource] : [],
          } as any;
        }
        return { id: 'instance:unknown', learningObject: resp, loResources: [] } as any;
      });
      return response;
    }

    it('auto-launches for an anonymous visitor without a guest flag', async () => {
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      mockMainResponse();

      const { unmount } = renderTrainingPageHook('course:123', { moduleIdFromRoute: '2001' });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockLaunchPlayer).toHaveBeenCalledWith(
        expect.objectContaining({
          trainingId: 'course:123',
          moduleId: 'resource:1_2_2001_0',
          instanceId: 'instance:1',
          isAnonymousMode: true,
          onModuleChanged: expect.any(Function),
        })
      );

      unmount();
    });

    it('does not auto-launch for a logged-in visitor even with a stale guest flag', async () => {
      almObject.isPrimeUserLoggedIn.mockReturnValue(true);
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      mockMainResponse();

      const { unmount } = renderTrainingPageHook('course:123', { moduleIdFromRoute: '2001' });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockLaunchPlayer).not.toHaveBeenCalled();
      expect(mockClosePlayerFromOutside).not.toHaveBeenCalled();

      unmount();
    });

    it('does not auto-launch when the module is not publicly consumable', async () => {
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      mockMainResponse({ id: 'resource:1_2_2001_0', publicallyConsumable: false });

      const { unmount } = renderTrainingPageHook('course:123', { moduleIdFromRoute: '2001' });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockLaunchPlayer).not.toHaveBeenCalled();

      unmount();
    });

    it('does not auto-launch when nlContentConsumption is disabled', async () => {
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: false },
      } as any);
      mockMainResponse();

      const { unmount } = renderTrainingPageHook('course:123', { moduleIdFromRoute: '2001' });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockLaunchPlayer).not.toHaveBeenCalled();

      unmount();
    });

    it('closes the player when the module route is left after an auto-launch (e.g. browser back)', async () => {
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      mockMainResponse();

      const { rerenderWithRouteParams, unmount } = renderTrainingPageHook('course:123', {
        moduleIdFromRoute: '2001',
      });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockLaunchPlayer).toHaveBeenCalledTimes(1);
      expect(mockClosePlayerFromOutside).not.toHaveBeenCalled();

      // Simulate the browser back button: the route no longer has a moduleId.
      await rerenderWithRouteParams({});

      expect(mockClosePlayerFromOutside).toHaveBeenCalledTimes(1);

      unmount();
    });

    it('does not attempt to close the player when leaving a route that never auto-launched', async () => {
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      mockMainResponse();

      const { rerenderWithRouteParams, unmount } = renderTrainingPageHook('course:123');
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockLaunchPlayer).not.toHaveBeenCalled();

      await rerenderWithRouteParams({});

      expect(mockClosePlayerFromOutside).not.toHaveBeenCalled();

      unmount();
    });

    it.each(['certification:172479', 'learningProgram:55512'])(
      'auto-launches a child course with its parent %s context',
      async parentTrainingId => {
        const childLoResource = { id: 'resource:c_c_3001_0', publicallyConsumable: true } as any;
        const childCourse = { id: 'course:child1', loType: COURSE };
        const response: any = { id: parentTrainingId, loType: COURSE, subLOs: [childCourse] };

        mockGetALMConfig.mockReturnValue({
          primeApiURL: 'https://test.api.com/primeapi/v2',
          guest: true,
          nlPublicContentConfig: { nlContentConsumption: true },
        } as any);
        mockDetermineLoType.mockReturnValue(COURSE as any);
        mockGetTraining.mockResolvedValue(response);
        mockFilterTrainingInstance.mockImplementation((resp: any) => {
          if (resp === childCourse) {
            return { id: 'child-instance:1', loResources: [childLoResource] } as any;
          }
          return { id: 'instance:1', learningObject: resp, loResources: [] } as any;
        });

        const { unmount } = renderTrainingPageHook(parentTrainingId, {
          moduleIdFromRoute: '3001',
          childCourseId: 'child1',
        });
        await act(async () => {
          await Promise.resolve();
          await Promise.resolve();
        });

        expect(mockLaunchPlayer).toHaveBeenCalledWith(
          expect.objectContaining({
            moduleId: 'resource:c_c_3001_0',
            instanceId: 'child-instance:1',
            isAnonymousMode: true,
            trainingId: 'course:child1',
            parentTrainingId,
          })
        );

        unmount();
      }
    );

    it('invoking onModuleChanged updates the module id in the URL via getALMObject', async () => {
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      mockMainResponse();

      const { unmount } = renderTrainingPageHook('course:123', { moduleIdFromRoute: '2001' });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      const onModuleChanged = mockLaunchPlayer.mock.calls[0][0].onModuleChanged;
      onModuleChanged('resource:1_2_2002_0');

      expect(almObject.updateModuleIdInUrl).toHaveBeenCalledWith('resource:1_2_2002_0');

      unmount();
    });

    it('calling launchPlayerHandler directly (non-route launch) does not set anonymous-mode props', async () => {
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: false,
      } as any);
      mockMainResponse();

      const { result, unmount } = renderTrainingPageHook('course:123');
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      await act(async () => {
        await result.current.launchPlayerHandler({ id: 'course:123', moduleId: 'resource:1' });
      });

      expect(mockLaunchPlayer).toHaveBeenCalledWith(
        expect.objectContaining({
          isAnonymousMode: false,
          onModuleChanged: undefined,
        })
      );

      unmount();
    });

    it('invoking the auto-launch callBackFn navigates back to the training overview page', async () => {
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      mockMainResponse();

      const { unmount } = renderTrainingPageHook('course:123', { moduleIdFromRoute: '2001' });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      const callBackFn = mockLaunchPlayer.mock.calls[0][0].callBackFn;
      callBackFn();

      expect(almObject.navigateToTrainingOverviewPage).toHaveBeenCalledWith(
        'course:123', '', '', { replace: true }
      );

      unmount();
    });

    it('shows launch errors, allows retry, and clears module-route cleanup state', async () => {
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      (GetTranslation as jest.Mock).mockImplementation(key => key);
      mockMainResponse();
      const { rerenderWithRouteParams, unmount } = renderTrainingPageHook('course:123', {
        moduleIdFromRoute: '2001',
      });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      act(() => mockLaunchPlayer.mock.calls[0][0].onError!(new Error('Invalid player URL')));
      expect(mockAlmAlert).toHaveBeenCalledWith(true, 'prl.error.text', 'error');

      await rerenderWithRouteParams({
        moduleIdFromRoute: '2001', childCourseInstanceId: 'retry',
      });
      expect(mockLaunchPlayer).toHaveBeenCalledTimes(2);
      expect(mockLaunchPlayer.mock.calls[1][0].isAnonymousMode).toBe(true);

      act(() => mockLaunchPlayer.mock.calls[1][0].onError!(new Error('Retry failed')));
      await rerenderWithRouteParams({});
      expect(mockClosePlayerFromOutside).not.toHaveBeenCalled();
      unmount();
    });

    it('does not relaunch when the effect reruns for the same already-auto-launched module', async () => {
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      mockMainResponse();

      const { rerenderWithRouteParams, unmount } = renderTrainingPageHook('course:123', {
        moduleIdFromRoute: '2001',
      });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockLaunchPlayer).toHaveBeenCalledTimes(1);

      // Force the effect to rerun (by changing another dependency, childCourseInstanceId)
      // while moduleIdFromRoute stays the same — should hit the "already auto-launched"
      // early-return rather than triggering a second launch.
      await rerenderWithRouteParams({ moduleIdFromRoute: '2001', childCourseInstanceId: 'x' });

      expect(mockLaunchPlayer).toHaveBeenCalledTimes(1);

      unmount();
    });

    it('does not auto-launch when childCourseId does not match any sub-learning-object', async () => {
      const response: any = {
        id: 'course:123',
        loType: COURSE,
        subLOs: [{ id: 'course:other', loType: COURSE }],
      };
      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      mockDetermineLoType.mockReturnValue(COURSE as any);
      mockGetTraining.mockResolvedValue(response);
      mockFilterTrainingInstance.mockImplementation(
        (resp: any) => ({ id: 'instance:1', learningObject: resp, loResources: [] } as any)
      );

      const { unmount } = renderTrainingPageHook('course:123', {
        moduleIdFromRoute: '2001',
        childCourseId: 'child1',
      });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockLaunchPlayer).not.toHaveBeenCalled();

      unmount();
    });

    it('does not auto-launch when the child course has no resolvable instance', async () => {
      const childCourse = { id: 'course:child1', loType: COURSE };
      const response: any = { id: 'course:123', loType: COURSE, subLOs: [childCourse] };

      mockGetALMConfig.mockReturnValue({
        primeApiURL: 'https://test.api.com/primeapi/v2',
        guest: true,
        nlPublicContentConfig: { nlContentConsumption: true },
      } as any);
      mockDetermineLoType.mockReturnValue(COURSE as any);
      mockGetTraining.mockResolvedValue(response);
      mockFilterTrainingInstance.mockImplementation((resp: any) => {
        if (resp === childCourse) {
          return null as any; // no matching instance for this child course
        }
        return { id: 'instance:1', learningObject: resp, loResources: [] } as any;
      });

      const { unmount } = renderTrainingPageHook('course:123', {
        moduleIdFromRoute: '2001',
        childCourseId: 'child1',
      });
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(mockLaunchPlayer).not.toHaveBeenCalled();

      unmount();
    });
  });

  describe('module popup close', () => {
    const flush = () =>
      act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

    it('refetchesTheTrainingWhenAModulePopupCloses', async () => {
      mockGetTraining.mockResolvedValue({ id: 'course:123' } as any);
      const { unmount } = renderTrainingPageHook('course:123');
      await flush();
      const callsBefore = mockGetTraining.mock.calls.length;

      await act(async () => {
        document.dispatchEvent(new CustomEvent('MODULE_POPUP_CLOSED', { detail: { moduleId: 'm' } }));
      });
      await flush();

      expect(mockGetTraining.mock.calls.length).toBeGreaterThan(callsBefore);
      unmount();
    });

    it('doesNotRefetchWhenAPreviewPopupCloses', async () => {
      mockGetTraining.mockResolvedValue({ id: 'course:123' } as any);
      const { unmount } = renderTrainingPageHook('course:123');
      await flush();
      const callsBefore = mockGetTraining.mock.calls.length;

      await act(async () => {
        document.dispatchEvent(
          new CustomEvent('MODULE_POPUP_CLOSED', { detail: { moduleId: 'm', preview: true } })
        );
      });
      await flush();

      expect(mockGetTraining.mock.calls.length).toBe(callsBefore);
      unmount();
    });

    it('stopsListeningAfterUnmount', async () => {
      mockGetTraining.mockResolvedValue({ id: 'course:123' } as any);
      const { unmount } = renderTrainingPageHook('course:123');
      await flush();
      unmount();
      const callsBefore = mockGetTraining.mock.calls.length;

      await act(async () => {
        document.dispatchEvent(new CustomEvent('MODULE_POPUP_CLOSED', { detail: { moduleId: 'm' } }));
      });
      await flush();

      expect(mockGetTraining.mock.calls.length).toBe(callsBefore);
    });
  });
});
