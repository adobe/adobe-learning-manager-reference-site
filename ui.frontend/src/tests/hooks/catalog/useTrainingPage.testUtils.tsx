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
 * Shared test setup for useTrainingPage specs.
 *
 * IMPORT THIS MODULE FIRST in a spec (before '@hooks/catalog/useTrainingPage'): it registers
 * the jest.mock() boundaries (APIService / RestAdapter / global / alert / user context /
 * breadcrumbs / player). Pure derivations (lo-utils, utils/hooks, getPreferredLocalizedMetadata,
 * isAccAltCompletionEnabled) run for real.
 *
 * jest.config has `resetMocks: true`, so call `setupDefaultMocks()` from a `beforeEach`.
 */

jest.mock('@utils/global', () => {
  (globalThis as any).initNotNeeded = true;
  const actual = jest.requireActual('@utils/global');
  return {
    getALMConfig: jest.fn(),
    getALMAccount: jest.fn(),
    getALMObject: jest.fn(),
    getALMUser: jest.fn(),
    getPageAttributes: jest.fn(),
    isAccAltCompletionEnabled: actual.isAccAltCompletionEnabled,
  };
});

jest.mock('@utils/translationService', () => ({
  ...jest.requireActual('@utils/translationService'),
  GetTranslation: jest.fn(),
}));

jest.mock('@utils/hooks', () => ({
  ...jest.requireActual('@utils/hooks'),
  useCardIcon: jest.fn(),
}));

jest.mock('@utils/catalog', () => ({
  ...jest.requireActual('@utils/catalog'),
  getJobaidUrl: jest.fn(),
  isJobaidContentTypeUrl: jest.fn(),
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
    fetchCourseInstanceMapping: jest.fn(),
    getRubricAssessment: jest.fn(),
    getEvaluationResult: jest.fn(),
    enrollToTraining: jest.fn(),
    deletePersonalizedPath: jest.fn(),
    enrollToPersonalizedPath: jest.fn(),
    unenrollFromTraining: jest.fn(),
    addProductToCart: jest.fn(),
    addProductToCartNative: jest.fn(),
    buyNowNative: jest.fn(),
    postDiscussion: jest.fn(),
    deleteDiscussion: jest.fn(),
    getAllDiscussions: jest.fn(),
    loadMoreDiscussion: jest.fn(),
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
  RestAdapter: { ajax: jest.fn(), get: jest.fn() },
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
import * as globalUtils from '@utils/global';
import * as hooksUtils from '@utils/hooks';
import * as translationService from '@utils/translationService';
import { useAlert } from '@common/Alert/useAlert';
import { useUserContext } from '@contextProviders/userContextProvider';
import { JsonApiParse } from '@utils/jsonAPIAdapter';
import { RestAdapter } from '@utils/restAdapter';
import * as breadcrumbUtils from '@utils/breadcrumbUtils';
import { findPrimaryEnrolledInstance } from '@hooks/catalog/useTrainingPageHelper';
import { LaunchPlayer, ClosePlayerFromOutside } from '@utils/playback-utils';
import { COURSE, LEARNING_PROGRAM } from '@utils/constants';
import { getJobaidUrl, isJobaidContentTypeUrl } from '@utils/catalog';

export const API_URL = 'https://test.api.com/primeapi/v2';

export const mocks = {
  getTraining: APIServiceInstance.getTraining as jest.Mock,
  getTrainingInstanceSummary: APIServiceInstance.getTrainingInstanceSummary as jest.Mock,
  apiFetchCourseInstanceMapping: APIServiceInstance.fetchCourseInstanceMapping as jest.Mock,
  getALMConfig: globalUtils.getALMConfig as jest.Mock,
  getALMAccount: globalUtils.getALMAccount as jest.Mock,
  getALMObject: globalUtils.getALMObject as jest.Mock,
  getALMUser: globalUtils.getALMUser as jest.Mock,
  getPageAttributes: globalUtils.getPageAttributes as jest.Mock,
  useCardIcon: hooksUtils.useCardIcon as jest.Mock,
  getTranslation: translationService.GetTranslation as jest.Mock,
  useAlert: useAlert as jest.Mock,
  useUserContext: useUserContext as jest.Mock,
  jsonApiParse: JsonApiParse as jest.Mock,
  ajax: RestAdapter.ajax as jest.Mock,
  restGet: RestAdapter.get as jest.Mock,
  getBreadcrumbPath: breadcrumbUtils.getBreadcrumbPath as jest.Mock,
  popFromBreadcrumbPath: breadcrumbUtils.popFromBreadcrumbPath as jest.Mock,
  restorePreviousBreadcrumbPath: breadcrumbUtils.restorePreviousBreadcrumbPath as jest.Mock,
  clearBreadcrumbPathDetails: breadcrumbUtils.clearBreadcrumbPathDetails as jest.Mock,
  findPrimaryEnrolledInstance: findPrimaryEnrolledInstance as jest.Mock,
  launchPlayer: LaunchPlayer as jest.Mock,
  closePlayerFromOutside: ClosePlayerFromOutside as jest.Mock,
  almAlert: jest.fn(),
  getJobaidUrl: getJobaidUrl as jest.Mock,
  isJobaidContentTypeUrl: isJobaidContentTypeUrl as jest.Mock,
  enrollToTraining: APIServiceInstance.enrollToTraining as jest.Mock,
  deletePersonalizedPath: APIServiceInstance.deletePersonalizedPath as jest.Mock,
  enrollToPersonalizedPath: APIServiceInstance.enrollToPersonalizedPath as jest.Mock,
  unenrollFromTraining: APIServiceInstance.unenrollFromTraining as jest.Mock,
  addProductToCart: APIServiceInstance.addProductToCart as jest.Mock,
  addProductToCartNative: APIServiceInstance.addProductToCartNative as jest.Mock,
  buyNowNative: APIServiceInstance.buyNowNative as jest.Mock,
  postDiscussion: APIServiceInstance.postDiscussion as jest.Mock,
  deleteDiscussion: APIServiceInstance.deleteDiscussion as jest.Mock,
  getAllDiscussions: APIServiceInstance.getAllDiscussions as jest.Mock,
  loadMoreDiscussion: APIServiceInstance.loadMoreDiscussion as jest.Mock,
};

export const almObject = {
  isPrimeUserLoggedIn: jest.fn(),
  navigateToCatalogPage: jest.fn(),
  navigateToHomePage: jest.fn(),
  navigateToTrainingOverviewPage: jest.fn(),
  updateModuleIdInUrl: jest.fn(),
};

export function setupDefaultMocks() {
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  almObject.isPrimeUserLoggedIn.mockReturnValue(true);
  mocks.getALMConfig.mockReturnValue({ primeApiURL: API_URL });
  mocks.getALMAccount.mockResolvedValue({});
  mocks.getALMObject.mockReturnValue(almObject);
  mocks.getALMUser.mockResolvedValue({ user: { id: 'user1', contentLocale: 'en-US' } });
  mocks.getPageAttributes.mockReturnValue({});
  mocks.useCardIcon.mockReturnValue({ cardIconUrl: '', color: '', bannerUrl: '', cardBgStyle: {} });
  mocks.getTranslation.mockImplementation((key: string) => key);
  mocks.useAlert.mockReturnValue([mocks.almAlert]);
  mocks.useUserContext.mockReturnValue({
    user: { id: 'user1', account: {}, contentLocale: 'en-US' },
  });
  mocks.jsonApiParse.mockImplementation((raw: any) => raw);
  mocks.ajax.mockResolvedValue(undefined);
  mocks.restGet.mockResolvedValue(undefined);
  mocks.getTrainingInstanceSummary.mockResolvedValue(null);
  mocks.apiFetchCourseInstanceMapping.mockResolvedValue(null);
  mocks.getBreadcrumbPath.mockReturnValue({ parentPath: [], currentTrainingId: '' });
}

/** Route RestAdapter.ajax by URL substring; unmatched URLs resolve to undefined. */
export function routeAjax(routes: Array<[string, (call: any) => any]>) {
  mocks.ajax.mockImplementation(async (call: any) => {
    const hit = routes.find(([fragment]) => call.url.includes(fragment));
    return hit ? hit[1](call) : undefined;
  });
}

export interface RenderOptions {
  instanceId?: string;
  params?: { include?: string };
  shouldSkipLOCalls?: boolean;
  moduleIdFromRoute?: string;
  childCourseId?: string;
  childCourseInstanceId?: string;
  isOnline?: boolean;
  offlineTrainings?: any[];
}

export const flush = async () => {
  for (let i = 0; i < 5; i++) {
    await act(async () => {
      for (let j = 0; j < 10; j++) {
        await Promise.resolve();
      }
    });
  }
};

export function renderTrainingPageHook(trainingId: string, initialOptions: RenderOptions = {}) {
  const result: any = { current: null };
  const container = document.createElement('div');
  document.body.appendChild(container);
  let options = initialOptions;

  const store = createStore((state: any, action: any) =>
    action.type === 'TEST_SET_STATE' ? action.payload : state, {
    appState: { isOnline: options.isOnline ?? true },
    catalog: { offlineTrainings: options.offlineTrainings ?? [] },
  });

  function TestComponent({ opts }: { opts: RenderOptions }) {
    result.current = useTrainingPage(
      trainingId,
      opts.instanceId ?? '',
      opts.params ?? {},
      opts.shouldSkipLOCalls ?? false,
      opts.moduleIdFromRoute ?? '',
      opts.childCourseId ?? '',
      opts.childCourseInstanceId ?? ''
    );
    return null;
  }

  const draw = () =>
    act(() => {
      ReactDOM.render(
        <Provider store={store}>
          <IntlProvider locale="en" messages={{}}>
            <TestComponent opts={options} />
          </IntlProvider>
        </Provider>,
        container
      );
    });
  draw();

  return {
    result,
    store,
    rerender: async (next: RenderOptions) => {
      options = { ...options, ...next };
      draw();
      await flush();
    },
    setStoreState: async (isOnline: boolean, offlineTrainings: any[] = []) => {
      act(() => {
        store.dispatch({
          type: 'TEST_SET_STATE',
          payload: { appState: { isOnline }, catalog: { offlineTrainings } },
        });
      });
      await flush();
    },
    unmount: () => {
      ReactDOM.unmountComponentAtNode(container);
      document.body.removeChild(container);
    },
  };
}


// Parsed JSON:API instances carry a back-reference to their learning object.
export const linkInstances = (lo: any) => {
  lo.instances.forEach((instance: any) => {
    instance.learningObject = lo;
  });
  return lo;
};

export const makeCourse = (overrides: any = {}) =>
  linkInstances({
    id: 'course:1',
    loType: COURSE,
    instances: [{ id: 'course:1_1', isDefault: true }, { id: 'course:1_2' }],
    ...overrides,
  });

export const makeLP = (overrides: any = {}) =>
  linkInstances({
    id: 'learningProgram:1',
    loType: LEARNING_PROGRAM,
    instances: [{ id: 'learningProgram:1_1', isDefault: true }],
    subLOs: [{ id: 'course:10', loType: COURSE }],
    ...overrides,
  });

/** Load a course (default instance selected) and return the rendered hook. */
export const loadCourse = async (opts: RenderOptions = {}, trainingId = 'course:1', lo?: any) => {
  (mocks.getTraining as jest.Mock).mockResolvedValue(lo ?? makeCourse());
  const rendered = renderTrainingPageHook(trainingId, opts);
  await flush();
  return rendered;
};

/** Invoke a hook handler inside act() and return its value. */
export const call = async (fn: () => Promise<any>) => {
  let value: any;
  await act(async () => {
    value = await fn();
  });
  await flush();
  return value;
};

/** Invoke a hook handler inside act() and return the error it rejects with (if any). */
export const callAndCatch = async (fn: () => Promise<any>) => {
  let error: any;
  await act(async () => {
    try {
      await fn();
    } catch (e) {
      error = e;
    }
  });
  await flush();
  return error;
};
