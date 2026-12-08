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
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getALMUser: jest.fn(),
  isUserLoggedIn: jest.fn(),
  getAccountActiveFields: jest.fn(),
  updateALMUser: jest.fn(),
  updateUserProfileImage: jest.fn(),
  updateAccountActiveFieldsDetails: jest.fn(),
}));
jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { get: jest.fn(), post: jest.fn(), delete: jest.fn(), ajax: jest.fn() },
}));
jest.mock('@utils/jsonAPIAdapter', () => ({ JsonApiParse: jest.fn() }));
jest.mock('@utils/translationService', () => ({ GetTranslation: jest.fn() }));
jest.mock('@utils/uploadUtils', () => ({ getUploadInfo: jest.fn(), uploadFile: jest.fn() }));
jest.mock('@common/Alert/useAlert', () => ({ useAlert: jest.fn() }));
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({ PrimeDispatchEvent: jest.fn() }));
jest.mock('react-redux', () => ({ useDispatch: jest.fn(), useSelector: jest.fn() }));
jest.mock('@almStore/actions/user/action', () => ({
  loadRecommendationLevels: jest.fn(),
  loadRecommendationProducts: jest.fn(),
  loadRecommendationRoles: jest.fn(),
  loadUserRecommendationPreference: jest.fn(),
}));

import { act } from '@testing-library/react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getALMConfig,
  getALMUser,
  isUserLoggedIn,
  getAccountActiveFields,
  updateALMUser,
  updateUserProfileImage,
} from '@utils/global';
import { RestAdapter } from '@utils/restAdapter';
import { JsonApiParse } from '@utils/jsonAPIAdapter';
import { useAlert } from '@common/Alert/useAlert';
import { PrimeDispatchEvent } from '@utils/widgets/base/EventHandlingBase';
import { PrimeEvent } from '@utils/widgets/common';
import { RECOMMENDATION_PRODUCTS } from '@utils/constants';
import {
  loadRecommendationLevels,
  loadRecommendationProducts,
  loadRecommendationRoles,
  loadUserRecommendationPreference,
} from '@almStore/actions/user/action';
import { useProfile } from '@hooks/profile/useProfile';
import { useRecommendations } from '@hooks/profile/useRecommendations';
import { renderHook } from '../channels/renderHookHelper';

const BASE = 'https://api.test/';
const mockDispatch = jest.fn();

async function mountProfile(user: any = { id: 'u1' }) {
  (getALMUser as jest.Mock).mockResolvedValue({ user });
  (getAccountActiveFields as jest.Mock).mockResolvedValue({ f: 1 });
  let hook: any;
  await act(async () => {
    hook = renderHook(() => useProfile(), { initialProps: undefined });
  });
  return hook;
}

describe('hooks-profile gaps', () => {
  let logSpy: jest.SpyInstance;
  beforeEach(() => {
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    (getALMConfig as jest.Mock).mockReturnValue({ primeApiURL: BASE });
    (isUserLoggedIn as jest.Mock).mockReturnValue(true);
    (useAlert as jest.Mock).mockReturnValue([jest.fn()]);
    (useDispatch as jest.Mock).mockReturnValue(mockDispatch);
    (useSelector as jest.Mock).mockReturnValue({});
    (JsonApiParse as jest.Mock).mockImplementation(x => x);
    (loadRecommendationLevels as jest.Mock).mockImplementation(p => ({ type: 'LEVELS', p }));
    (loadRecommendationProducts as jest.Mock).mockImplementation(p => ({ type: 'PRODUCTS', p }));
    (loadRecommendationRoles as jest.Mock).mockImplementation(p => ({ type: 'ROLES', p }));
    (loadUserRecommendationPreference as jest.Mock).mockImplementation(p => ({ type: 'PREF', p }));
  });
  afterEach(() => logSpy.mockRestore());

  describe('useProfile.deleteProfileImage', () => {
    it('deleteProfileImage_success_deletesAvatarRefreshesUserAndReturnsIt', async () => {
      const hook = await mountProfile({ id: 'u1' });
      const updated = { id: 'u1', avatarUrl: 'https://img/new.png' };
      (RestAdapter.delete as jest.Mock).mockResolvedValue({});
      (updateALMUser as jest.Mock).mockResolvedValue({ user: updated });

      let returned: any;
      await act(async () => {
        returned = await hook.result.current.deleteProfileImage();
      });

      expect(RestAdapter.delete).toHaveBeenCalledWith({
        url: `${BASE}avatar`,
        method: 'DELETE',
        headers: { 'Content-Type': 'application/vnd.api+json;charset=UTF-8' },
      });
      expect(updateUserProfileImage).toHaveBeenCalledWith('https://img/new.png');
      expect(returned).toBe(updated);
      expect(hook.result.current.profileAttributes).toEqual({
        user: updated,
        accountActiveFields: { f: 1 },
      });
      expect(hook.result.current.errorCode).toBe('');
    });

    it('deleteProfileImage_deleteFails_setsErrorCodeReturnsNullAndSkipsRefresh', async () => {
      const hook = await mountProfile();
      (RestAdapter.delete as jest.Mock).mockRejectedValue({ status: '500' });

      let returned: any;
      await act(async () => {
        returned = await hook.result.current.deleteProfileImage();
      });

      expect(returned).toBeNull();
      expect(hook.result.current.errorCode).toBe('500');
      expect(updateALMUser).not.toHaveBeenCalled();
      expect(updateUserProfileImage).not.toHaveBeenCalled();
    });

    it('deleteProfileImage_succeedsAfterEarlierFailure_clearsErrorCode', async () => {
      const hook = await mountProfile();
      (RestAdapter.delete as jest.Mock).mockRejectedValueOnce({ status: '500' });
      await act(async () => {
        await hook.result.current.deleteProfileImage();
      });
      expect(hook.result.current.errorCode).toBe('500');
      (RestAdapter.delete as jest.Mock).mockResolvedValue({});
      (updateALMUser as jest.Mock).mockResolvedValue({ user: { id: 'u1', avatarUrl: 'a' } });

      await act(async () => {
        await hook.result.current.deleteProfileImage();
      });

      expect(hook.result.current.errorCode).toBe('');
    });

    it('deleteProfileImage_refreshFails_setsErrorCodeAndReturnsNull', async () => {
      const hook = await mountProfile();
      (RestAdapter.delete as jest.Mock).mockResolvedValue({});
      (updateALMUser as jest.Mock).mockRejectedValue({ status: '401' });

      let returned: any;
      await act(async () => {
        returned = await hook.result.current.deleteProfileImage();
      });

      expect(returned).toBeNull();
      expect(hook.result.current.errorCode).toBe('401');
    });
  });

  describe('useProfile.updateProfileSettings enrollOnClick fork', () => {
    const run = async (userEnroll: boolean | undefined, should: boolean) => {
      const hook = await mountProfile({ id: 'u1', enrollOnClick: userEnroll });
      (RestAdapter.ajax as jest.Mock).mockResolvedValue({});
      await act(async () => {
        await hook.result.current.updateProfileSettings({ shouldEnrollOnClick: should });
      });
      return JSON.parse((RestAdapter.ajax as jest.Mock).mock.calls[0][0].body);
    };

    it('updateProfileSettings_shouldEnrollTrue_sendsTrue', async () => {
      const body = await run(false, true);

      expect(body).toEqual({
        data: { id: 'u1', type: 'user', attributes: { enrollOnClick: true } },
      });
    });

    it('updateProfileSettings_shouldEnrollFalseButUserAlreadyTrue_keepsUserValueTrue', async () => {
      const body = await run(true, false);

      expect(body.data.attributes.enrollOnClick).toBe(true);
    });

    it('updateProfileSettings_bothFalse_sendsFalse', async () => {
      const body = await run(false, false);

      expect(body.data.attributes.enrollOnClick).toBe(false);
    });

    it('updateProfileSettings_patchesUserThenDispatchesProfileUpdatedEvent', async () => {
      const hook = await mountProfile({ id: 'u1', enrollOnClick: false });
      (RestAdapter.ajax as jest.Mock).mockResolvedValue({});

      await act(async () => {
        await hook.result.current.updateProfileSettings({ shouldEnrollOnClick: true });
      });

      expect(RestAdapter.ajax).toHaveBeenCalledWith(
        expect.objectContaining({
          url: `${BASE}/users/u1`,
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
        })
      );
      expect(PrimeDispatchEvent).toHaveBeenCalledWith(document, PrimeEvent.ALM_USER_PROFILE_UPDATED);
    });

    it('updateProfileSettings_patchFails_doesNotDispatchProfileUpdatedEvent', async () => {
      const hook = await mountProfile({ id: 'u1' });
      (RestAdapter.ajax as jest.Mock).mockRejectedValue(new Error('x'));

      await act(async () => {
        await expect(
          hook.result.current.updateProfileSettings({ shouldEnrollOnClick: true })
        ).rejects.toThrow('x');
      });

      expect(PrimeDispatchEvent).not.toHaveBeenCalled();
    });
  });

  describe('useRecommendations error and fallback branches', () => {
    const mountReco = async () => {
      let hook: any;
      await act(async () => {
        hook = renderHook(() => useRecommendations(), { initialProps: undefined });
      });
      return hook;
    };

    it('getRecommendationsForType_productsFetchFails_dispatchesEmptyProducts', async () => {
      const hook = await mountReco();
      (RestAdapter.get as jest.Mock).mockRejectedValue(new Error('x'));

      await act(async () => {
        await hook.result.current.getRecommendationsForType(RECOMMENDATION_PRODUCTS);
      });

      expect(loadRecommendationProducts).toHaveBeenCalledWith({ items: [], next: '' });
      expect(mockDispatch).toHaveBeenCalledWith({ type: 'PRODUCTS', p: { items: [], next: '' } });
      expect(loadRecommendationRoles).not.toHaveBeenCalled();
    });

    it('getRecommendationsForType_rolesFetchFails_dispatchesEmptyRoles', async () => {
      const hook = await mountReco();
      (RestAdapter.get as jest.Mock).mockRejectedValue(new Error('x'));

      await act(async () => {
        await hook.result.current.getRecommendationsForType('roles');
      });

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'ROLES', p: { items: [], next: '' } });
      expect(loadRecommendationProducts).not.toHaveBeenCalled();
    });

    it('getRecommendationsForType_malformedResponse_dispatchesEmptyItemsAndNext', async () => {
      const hook = await mountReco();
      (RestAdapter.get as jest.Mock).mockResolvedValue({});

      await act(async () => {
        await hook.result.current.getRecommendationsForType('roles');
      });

      expect(RestAdapter.get).toHaveBeenCalledWith({
        url: `${BASE}/roles?filter.showAllRecommendationCriteria=true`,
      });
      expect(mockDispatch).toHaveBeenCalledWith({ type: 'ROLES', p: { items: [], next: '' } });
    });

    it('getRecommendationsForType_successWithNext_dispatchesListAndNext', async () => {
      const hook = await mountReco();
      (RestAdapter.get as jest.Mock).mockResolvedValue({
        recommendationRoleList: [{ id: 'r' }],
        links: { next: 'n' },
      });

      await act(async () => {
        await hook.result.current.getRecommendationsForType('roles');
      });

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'ROLES', p: { items: [{ id: 'r' }], next: 'n' } });
    });

    it('getRecommendationLevels_fetchFails_dispatchesEmptyLevels', async () => {
      const hook = await mountReco();
      (RestAdapter.get as jest.Mock).mockRejectedValue(new Error('x'));

      await act(async () => {
        await hook.result.current.getRecommendationLevels();
      });

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'LEVELS', p: { items: [], next: '' } });
    });

    it('getRecommendationLevels_malformedResponse_dispatchesEmptyItemsAndNext', async () => {
      const hook = await mountReco();
      (RestAdapter.get as jest.Mock).mockResolvedValue({});

      await act(async () => {
        await hook.result.current.getRecommendationLevels();
      });

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'LEVELS', p: { items: [], next: '' } });
    });

    it('getRecommendationLevels_successWithNext_dispatchesDataAndNext', async () => {
      const hook = await mountReco();
      (RestAdapter.get as jest.Mock).mockResolvedValue({ data: [{ id: 'l' }], links: { next: 'n' } });

      await act(async () => {
        await hook.result.current.getRecommendationLevels();
      });

      expect(mockDispatch).toHaveBeenCalledWith({ type: 'LEVELS', p: { items: [{ id: 'l' }], next: 'n' } });
    });
  });
});
