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
import { getVcProviderFromLocation, resolveVcConnectorId } from '@utils/almvc-recording-utils';

describe('almvc-recording-utils unparseable locations', () => {
  it('getVcProviderFromLocation_unparseableWithoutVcProvider_returnsUndefined', () => {
    expect(getVcProviderFromLocation('/relative/path?foo=bar')).toBeUndefined();
  });

  it('getVcProviderFromLocation_unparseableWithVcProviderNotFirst_extractsAndDecodes', () => {
    expect(getVcProviderFromLocation('/relative?x=1&vcProvider=2%30025&y=2')).toBe('20025');
  });

  it('getVcProviderFromLocation_unparseableWithEmptyVcProvider_returnsUndefined', () => {
    expect(getVcProviderFromLocation('/relative?vcProvider=&x=1')).toBeUndefined();
  });

  it('resolveVcConnectorId_missingIdAndUnparseableLocationWithoutProvider_returnsUndefined', () => {
    expect(resolveVcConnectorId(undefined, '/relative?foo=bar')).toBeUndefined();
    expect(resolveVcConnectorId('', '/relative?vcProvider=777')).toBe('777');
  });
});
