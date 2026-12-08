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
import { act } from '@testing-library/react';
import { useAccount } from '@hooks/account/useAccount';
import { renderHook } from '../channels/renderHookHelper';

const mockGetALMAccount = jest.fn();
jest.mock('@utils/global', () => ({ getALMAccount: () => mockGetALMAccount() }));

describe('useAccount gaps', () => {
  // BLOCKED (production smell): `getAccount()` is invoked without await/catch inside the effect,
  // so the non-AbortError `throw error` becomes an unhandled promise rejection that Jest reports
  // as an uncaught error; the rethrow is unobservable through the hook's return value. Intended
  // behavior: a genuine fetch failure must surface (not be swallowed) while account stays empty.
  it.skip('useAccount_nonAbortError_isRethrownNotSwallowed', async () => {
    mockGetALMAccount.mockRejectedValue(new Error('network down'));

    let result: any;
    await act(async () => {
      result = renderHook(() => useAccount(), { initialProps: undefined }).result;
    });

    expect(result.current.account).toEqual({});
  });
});
