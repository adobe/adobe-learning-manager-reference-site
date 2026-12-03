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
jest.mock('@common/APIService', () => ({
  __esModule: true,
  default: { getUsersBadges: jest.fn(), loadMore: jest.fn() },
}));
jest.mock('react-redux', () => ({ useDispatch: jest.fn(), useSelector: jest.fn() }));
jest.mock('@utils/restAdapter', () => ({ RestAdapter: { get: jest.fn(), post: jest.fn() } }));
jest.mock('@utils/jsonAPIAdapter', () => ({ JsonApiParse: jest.fn() }));
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getALMObject: jest.fn(),
  getALMUser: jest.fn(),
}));
jest.mock('@almStore/actions/badge/action', () => ({ loadBadges: jest.fn(), paginateBadges: jest.fn() }));

import { act } from '@testing-library/react';
import { useDispatch, useSelector } from 'react-redux';
import APIServiceInstance from '@common/APIService';
import { RestAdapter } from '@utils/restAdapter';
import { JsonApiParse } from '@utils/jsonAPIAdapter';
import { getALMConfig, getALMObject, getALMUser } from '@utils/global';
import { loadBadges, paginateBadges } from '@almStore/actions/badge/action';
import { COMPLETED_IC } from '@utils/constants';
import { useBadges } from '@hooks/badges/useBadges';
import { renderHook } from '../channels/renderHookHelper';

const mockDispatch = jest.fn();
const getUsersBadges = APIServiceInstance.getUsersBadges as jest.Mock;

async function mount() {
  let hook: any;
  await act(async () => {
    hook = renderHook(() => useBadges(), { initialProps: undefined });
  });
  return hook;
}

describe('useBadges gaps', () => {
  let errorSpy: jest.SpyInstance;
  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    (useDispatch as jest.Mock).mockReturnValue(mockDispatch);
    (useSelector as jest.Mock).mockReturnValue({ badges: [], next: '' });
    (getALMObject as jest.Mock).mockReturnValue({ isPrimeUserLoggedIn: () => true });
    (getALMUser as jest.Mock).mockResolvedValue({ user: { id: 'user:1' } });
    (getALMConfig as jest.Mock).mockReturnValue({ primeApiURL: 'https://api.test/' });
    (loadBadges as jest.Mock).mockImplementation(p => ({ type: 'LOAD', payload: p }));
    (paginateBadges as jest.Mock).mockImplementation(p => ({ type: 'PAGINATE', payload: p }));
    (JsonApiParse as jest.Mock).mockImplementation(x => x);
    getUsersBadges.mockResolvedValue({ badgeList: [], links: {} });
  });

  afterEach(() => errorSpy.mockRestore());

  describe('dispatch payload fallbacks', () => {
    it('fetchBadges_responseWithBadgesAndNext_dispatchesThemUnchanged', async () => {
      const badges = [{ id: 'b1' }];
      getUsersBadges.mockResolvedValue({ badgeList: badges, links: { next: 'next-url' } });

      await mount();

      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'LOAD',
        payload: { badges, next: 'next-url' },
      });
    });

    it('fetchBadges_responseWithoutBadgeListOrLinks_dispatchesEmptyListAndEmptyNext', async () => {
      getUsersBadges.mockResolvedValue({});

      const hook = await mount();

      expect(loadBadges).toHaveBeenCalledWith({ badges: [], next: '' });
      expect(mockDispatch).toHaveBeenCalledWith({ type: 'LOAD', payload: { badges: [], next: '' } });
      expect(hook.result.current.isLoading).toBe(false);
      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('fetchBadges_responseWithLinksButNoNext_dispatchesEmptyNext', async () => {
      getUsersBadges.mockResolvedValue({ badgeList: [{ id: 'b' }], links: {} });

      await mount();

      expect(loadBadges).toHaveBeenCalledWith({ badges: [{ id: 'b' }], next: '' });
      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('fetchBadges_undefinedResponse_dispatchesEmptyListAndEmptyNext', async () => {
      getUsersBadges.mockResolvedValue(undefined);

      await mount();

      expect(loadBadges).toHaveBeenCalledWith({ badges: [], next: '' });
      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('loadMoreBadge_responseWithUsersBadgesAndNext_paginatesThemUnchanged', async () => {
      (useSelector as jest.Mock).mockReturnValue({ badges: [], next: 'cur-next' });
      const userBadgeList = [{ id: 'b2' }];
      (APIServiceInstance.loadMore as jest.Mock).mockResolvedValue({
        userBadgeList,
        links: { next: 'after' },
      });
      const hook = await mount();
      mockDispatch.mockClear();

      await act(async () => {
        await hook.result.current.loadMoreBadge();
      });

      expect(APIServiceInstance.loadMore).toHaveBeenCalledWith('cur-next');
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'PAGINATE',
        payload: { badges: userBadgeList, next: 'after' },
      });
    });

    it('loadMoreBadge_noNextPage_doesNotRequestMore', async () => {
      (useSelector as jest.Mock).mockReturnValue({ badges: [], next: '' });
      const hook = await mount();
      mockDispatch.mockClear();

      await act(async () => {
        await hook.result.current.loadMoreBadge();
      });

      expect(APIServiceInstance.loadMore).not.toHaveBeenCalled();
      expect(mockDispatch).not.toHaveBeenCalled();
    });

    it('loadMoreBadge_responseWithoutListOrLinks_paginatesEmptyListAndEmptyNext', async () => {
      (useSelector as jest.Mock).mockReturnValue({ badges: [], next: 'cur-next' });
      (APIServiceInstance.loadMore as jest.Mock).mockResolvedValue({});
      const hook = await mount();
      mockDispatch.mockClear();

      await act(async () => {
        await hook.result.current.loadMoreBadge();
      });

      expect(paginateBadges).toHaveBeenCalledWith({ badges: [], next: '' });
      expect(mockDispatch).toHaveBeenCalledWith({
        type: 'PAGINATE',
        payload: { badges: [], next: '' },
      });
    });

    it('loadMoreBadge_responseWithLinksButNoNext_paginatesEmptyNext', async () => {
      (useSelector as jest.Mock).mockReturnValue({ badges: [], next: 'cur-next' });
      (APIServiceInstance.loadMore as jest.Mock).mockResolvedValue({
        userBadgeList: [{ id: 'x' }],
        links: {},
      });
      const hook = await mount();

      await act(async () => {
        await hook.result.current.loadMoreBadge();
      });

      expect(paginateBadges).toHaveBeenCalledWith({ badges: [{ id: 'x' }], next: '' });
    });
  });

  describe('handleDownloadPdfClick polling', () => {
    let clickSpy: jest.SpyInstance;
    beforeEach(() => {
      jest.useFakeTimers();
      clickSpy = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    });
    afterEach(() => {
      jest.useRealTimers();
      clickSpy.mockRestore();
    });

    const tick = () =>
      act(async () => {
        jest.advanceTimersByTime(2000);
      });

    it('pdfJob_notCompletedYet_keepsPollingAndDownloadsOnlyAfterCompletion', async () => {
      const hook = await mount();
      (RestAdapter.post as jest.Mock).mockResolvedValue({ job: { id: 'job-1' } });
      (RestAdapter.get as jest.Mock)
        .mockResolvedValueOnce({ job: { status: { code: 'IN_PROGRESS' } } })
        .mockResolvedValueOnce({
          job: { status: { code: COMPLETED_IC, data: { s3Url: 'https://s3/badge.pdf' } } },
        })
        .mockResolvedValue({
          job: { status: { code: COMPLETED_IC, data: { s3Url: 'https://s3/badge.pdf' } } },
        });
      const event: any = { preventDefault: jest.fn(), stopPropagation: jest.fn() };

      await act(async () => {
        await hook.result.current.handleDownloadPdfClick(event, 'badge-9');
      });

      await tick();
      expect(RestAdapter.get).toHaveBeenCalledTimes(1);
      expect(RestAdapter.get).toHaveBeenCalledWith({ url: 'https://api.test/jobs/job-1' });
      expect(clickSpy).not.toHaveBeenCalled();

      await tick();
      expect(RestAdapter.get).toHaveBeenCalledTimes(2);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      const link = clickSpy.mock.instances[0] as HTMLAnchorElement;
      expect(link.getAttribute('href')).toBe('https://s3/badge.pdf');

      await tick();
      await tick();
      expect(RestAdapter.get).toHaveBeenCalledTimes(2);
      expect(clickSpy).toHaveBeenCalledTimes(1);
    });

    it('pdfClick_startsJobForBadgeIdAndSuppressesEvent', async () => {
      const hook = await mount();
      (RestAdapter.post as jest.Mock).mockResolvedValue({ job: { id: 'job-1' } });
      const event: any = { preventDefault: jest.fn(), stopPropagation: jest.fn() };

      await act(async () => {
        await hook.result.current.handleDownloadPdfClick(event, 'badge-9');
      });

      expect(event.preventDefault).toHaveBeenCalledTimes(1);
      expect(event.stopPropagation).toHaveBeenCalledTimes(1);
      const call = (RestAdapter.post as jest.Mock).mock.calls[0][0];
      expect(call.url).toBe('https://api.test/jobs');
      expect(JSON.parse(call.body).data.attributes.payload).toEqual({ userBadgeId: 'badge-9' });
    });
  });
});
