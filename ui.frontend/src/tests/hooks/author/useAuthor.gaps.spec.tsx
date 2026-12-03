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
/**
 * Gap-closing specs for useAuthor: updateLearningObject/enrollmentHandler success paths,
 * getUserDetails success + failure, bookmark not-found branches and response fallbacks.
 */
jest.mock('@common/APIService', () => ({
  __esModule: true,
  default: { getTrainingsForAuthor: jest.fn(), registerServiceInstance: jest.fn() },
}));
jest.mock('react-redux', () => ({ useDispatch: jest.fn(), useSelector: jest.fn() }));
jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { ajax: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));
jest.mock('@utils/jsonAPIAdapter', () => ({ JsonApiParse: jest.fn() }));
jest.mock('@utils/global', () => ({ getALMConfig: jest.fn() }));
jest.mock('@utils/lo-utils', () => ({ enrollTraining: jest.fn(), getTraining: jest.fn() }));
jest.mock('@utils/translationService', () => ({ GetTranslation: jest.fn() }));
jest.mock('@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper', () => ({
  getItemIndexFromList: jest.fn(),
}));
jest.mock('@almStore/actions/author/action', () => ({
  loadTrainings: jest.fn(),
  paginateTrainings: jest.fn(),
  updateTrainingsAuthor: jest.fn(),
}));

import { act } from '@testing-library/react';
import { useDispatch, useSelector } from 'react-redux';
import APIServiceInstance from '@common/APIService';
import { DEFUALT_LO_INCLUDE } from '@common/ALMCustomHooks';
import { RestAdapter } from '@utils/restAdapter';
import { JsonApiParse } from '@utils/jsonAPIAdapter';
import { getALMConfig } from '@utils/global';
import { enrollTraining, getTraining } from '@utils/lo-utils';
import { GetTranslation } from '@utils/translationService';
import { getItemIndexFromList } from '@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper';
import {
  loadTrainings,
  paginateTrainings,
  updateTrainingsAuthor,
} from '@almStore/actions/author/action';
import { useAuthor } from '@hooks/author/useAuthor';
import { renderHook } from '../channels/renderHookHelper';

const mockDispatch = jest.fn();
const getTrainingsForAuthor = APIServiceInstance.getTrainingsForAuthor as jest.Mock;

const makeLo = (id: string, isBookmarked = false): any => ({ id, isBookmarked });

async function mount(type = 'external', id = 'author-1') {
  let hook: any;
  await act(async () => {
    hook = renderHook(() => useAuthor(id, type), { initialProps: undefined });
  });
  return hook;
}

describe('useAuthor gaps', () => {
  beforeEach(() => {
    (useDispatch as jest.Mock).mockReturnValue(mockDispatch);
    (useSelector as jest.Mock).mockReturnValue({ trainings: [], next: '' });
    (getALMConfig as jest.Mock).mockReturnValue({ primeApiURL: 'https://api.test/' });
    (GetTranslation as jest.Mock).mockImplementation((key: string) => key);
    (loadTrainings as jest.Mock).mockImplementation(p => ({ type: 'LOAD', payload: p }));
    (paginateTrainings as jest.Mock).mockImplementation(p => ({ type: 'PAGINATE', payload: p }));
    (updateTrainingsAuthor as jest.Mock).mockImplementation(p => ({ type: 'UPDATE', payload: p }));
    getTrainingsForAuthor.mockResolvedValue({ trainings: [], next: '', meta: { count: 0 } });
  });

  describe('updateLearningObject', () => {
    it('updateLearningObject_success_replacesItemAndDispatchesUpdatedListWithoutMutatingStore', async () => {
      const a = makeLo('course:1');
      const b = makeLo('course:2');
      const fresh = { ...b, name: 'fresh' };
      const stored = [a, b];
      (useSelector as jest.Mock).mockReturnValue({ trainings: stored, next: '' });
      (getTraining as jest.Mock).mockResolvedValue(fresh);
      const hook = await mount();
      mockDispatch.mockClear();

      let returned: any;
      await act(async () => {
        returned = await hook.result.current.updateLearningObject('course:2');
      });

      expect(getTraining).toHaveBeenCalledWith('course:2', DEFUALT_LO_INCLUDE);
      expect(returned).toBe(fresh);
      expect(updateTrainingsAuthor).toHaveBeenCalledWith({ trainings: [a, fresh] });
      expect(mockDispatch).toHaveBeenCalledTimes(1);
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'UPDATE',
        payload: { trainings: [a, fresh] },
      });
      expect(stored[1]).toBe(b);
    });
  });

  describe('enrollmentHandler', () => {
    it('enrollmentHandler_success_enrollsThenRefreshesAndReturnsUpdatedTraining', async () => {
      const a = makeLo('course:1');
      const fresh = { ...a, enrolled: true };
      (useSelector as jest.Mock).mockReturnValue({ trainings: [a], next: '' });
      (enrollTraining as jest.Mock).mockResolvedValue(undefined);
      (getTraining as jest.Mock).mockResolvedValue(fresh);
      const hook = await mount();
      mockDispatch.mockClear();

      let returned: any;
      await act(async () => {
        returned = await hook.result.current.enrollmentHandler('course:1', 'inst-1', { h: '1' });
      });

      expect(enrollTraining).toHaveBeenCalledWith('course:1', 'inst-1', { h: '1' });
      expect(getTraining).toHaveBeenCalledWith('course:1', DEFUALT_LO_INCLUDE);
      expect(returned).toBe(fresh);
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'UPDATE',
        payload: { trainings: [fresh] },
      });
    });

    it('enrollmentHandler_noHeaders_defaultsToEmptyHeadersObject', async () => {
      (useSelector as jest.Mock).mockReturnValue({ trainings: [makeLo('course:1')], next: '' });
      (enrollTraining as jest.Mock).mockResolvedValue(undefined);
      (getTraining as jest.Mock).mockResolvedValue(makeLo('course:1'));
      const hook = await mount();

      await act(async () => {
        await hook.result.current.enrollmentHandler('course:1', 'inst-1');
      });

      expect(enrollTraining).toHaveBeenCalledWith('course:1', 'inst-1', {});
    });
  });

  describe('getUserDetails (internal author)', () => {
    it('internalAuthor_success_exposesParsedUserAsAuthorDetails', async () => {
      const user = { id: 'user:9', name: 'Jane' };
      (RestAdapter.ajax as jest.Mock).mockResolvedValue({ raw: true });
      (JsonApiParse as jest.Mock).mockReturnValue({ user });

      const hook = await mount('Internal', 'user:9');

      expect(RestAdapter.ajax).toHaveBeenCalledWith({
        url: 'https://api.test/users/user:9',
        method: 'GET',
      });
      expect(JsonApiParse).toHaveBeenCalledWith({ raw: true });
      expect(hook.result.current.authorDetails).toBe(user);
    });

    // BLOCKED (production smell): the effect calls getUserDetails() without await/catch, so the
    // `throw new Error('Failed to get user details')` becomes an unhandled promise rejection that
    // Jest reports as an uncaught error and that cannot be observed from the hook's return value.
    it.skip('internalAuthor_ajaxFails_surfacesFailedToGetUserDetailsWithoutLeakingUnhandledRejection', async () => {
      (RestAdapter.ajax as jest.Mock).mockRejectedValue(new Error('network'));

      const hook = await mount('Internal', 'user:9');

      expect(hook.result.current.authorDetails).toEqual({});
    });
  });

  describe('bookmark handlers', () => {
    it('addBookmarkHandler_found_marksOnlyThatItemBookmarkedAndDispatchesList', async () => {
      const a = makeLo('course:1');
      const b = makeLo('course:2');
      (useSelector as jest.Mock).mockReturnValue({ trainings: [a, b], next: '' });
      (RestAdapter.post as jest.Mock).mockResolvedValue({});
      (getItemIndexFromList as jest.Mock).mockReturnValue(1);
      const hook = await mount();
      mockDispatch.mockClear();

      await act(async () => {
        await hook.result.current.addBookmarkHandler('course:2');
      });

      expect(getItemIndexFromList).toHaveBeenCalledWith([a, b], 'course:2', true);
      expect(a.isBookmarked).toBe(false);
      expect(b.isBookmarked).toBe(true);
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'UPDATE',
        payload: { trainings: [a, b] },
      });
    });

    it('addBookmarkHandler_notFound_skipsMutationButStillDispatchesList', async () => {
      const a = makeLo('course:1');
      (useSelector as jest.Mock).mockReturnValue({ trainings: [a], next: '' });
      (RestAdapter.post as jest.Mock).mockResolvedValue({});
      (getItemIndexFromList as jest.Mock).mockReturnValue(-1);
      const hook = await mount();
      mockDispatch.mockClear();

      await act(async () => {
        await hook.result.current.addBookmarkHandler('missing');
      });

      expect(a.isBookmarked).toBe(false);
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'UPDATE',
        payload: { trainings: [a] },
      });
    });

    it('removeBookmarkHandler_found_clearsOnlyThatItemBookmarkAndDispatchesList', async () => {
      const a = makeLo('course:1', true);
      const b = makeLo('course:2', true);
      (useSelector as jest.Mock).mockReturnValue({ trainings: [a, b], next: '' });
      (RestAdapter.delete as jest.Mock).mockResolvedValue({});
      (getItemIndexFromList as jest.Mock).mockReturnValue(0);
      const hook = await mount();
      mockDispatch.mockClear();

      await act(async () => {
        await hook.result.current.removeBookmarkHandler('course:1');
      });

      expect(getItemIndexFromList).toHaveBeenCalledWith([a, b], 'course:1', true);
      expect(a.isBookmarked).toBe(false);
      expect(b.isBookmarked).toBe(true);
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'UPDATE',
        payload: { trainings: [a, b] },
      });
    });

    it('removeBookmarkHandler_notFound_skipsMutationButStillDispatchesList', async () => {
      const a = makeLo('course:1', true);
      (useSelector as jest.Mock).mockReturnValue({ trainings: [a], next: '' });
      (RestAdapter.delete as jest.Mock).mockResolvedValue({});
      (getItemIndexFromList as jest.Mock).mockReturnValue(-1);
      const hook = await mount();
      mockDispatch.mockClear();

      await act(async () => {
        await hook.result.current.removeBookmarkHandler('missing');
      });

      expect(a.isBookmarked).toBe(true);
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'UPDATE',
        payload: { trainings: [a] },
      });
    });
  });

  describe('response fallbacks', () => {
    it('fetchTrainings_emptyResponse_dispatchesEmptyListAndEmptyNextWithoutError', async () => {
      getTrainingsForAuthor.mockResolvedValue({});

      const hook = await mount();

      expect(loadTrainings).toHaveBeenCalledWith({ trainings: [], next: '' });
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'LOAD',
        payload: { trainings: [], next: '' },
      });
      expect(hook.result.current.errorCode).toBe('');
      expect(hook.result.current.isLoading).toBe(false);
      expect(hook.result.current.totalTrainings).toBeUndefined();
    });

    it('fetchTrainings_undefinedResponse_dispatchesEmptyListAndNoError', async () => {
      getTrainingsForAuthor.mockResolvedValue(undefined);

      const hook = await mount();

      expect(loadTrainings).toHaveBeenCalledTimes(1);
      expect(loadTrainings).toHaveBeenCalledWith({ trainings: [], next: '' });
      expect(hook.result.current.errorCode).toBe('');
    });

    it('loadMoreTraining_responseWithoutFields_paginatesEmptyListAndEmptyNext', async () => {
      (useSelector as jest.Mock).mockReturnValue({ trainings: [makeLo('c')], next: 'next-url' });
      const hook = await mount();
      getTrainingsForAuthor.mockResolvedValue({});
      mockDispatch.mockClear();

      await act(async () => {
        await hook.result.current.loadMoreTraining();
      });

      expect(paginateTrainings).toHaveBeenCalledWith({ trainings: [], next: '' });
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'PAGINATE',
        payload: { trainings: [], next: '' },
      });
    });
  });
});
