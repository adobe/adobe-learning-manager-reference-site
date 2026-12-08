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
jest.mock('../../.transient/outputFileMap.json', () => ({
  'en_US.json': 'en_US.json',
  'fr_FR.json': 'fr_FR.json',
}), { virtual: true });
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
}));
jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { get: jest.fn() },
}));
jest.mock('@utils/translationService', () => ({
  SetupTranslations: jest.fn(),
  getBrowserLocale: jest.fn(),
}));

import loadI18n from '../../i18n/i18n';
import { getALMConfig } from '@utils/global';
import { RestAdapter } from '@utils/restAdapter';
import { SetupTranslations } from '@utils/translationService';
import english from '@almLib/i18n/en_US.json';

describe('locale fallback', () => {
  it('keeps translated strings and fills missing enrollment keys with English for both translation APIs', async () => {
    (getALMConfig as jest.Mock).mockReturnValue({
      locale: 'fr_FR',
      frontendResourcesPath: '/resources',
    });
    const translated = { 'alm.overview.button.enroll': 'Inscription' };
    (RestAdapter.get as jest.Mock).mockImplementation(({ url }: { url: string }) =>
      Promise.resolve(JSON.stringify(url.endsWith('fr_FR.json') ? translated : english))
    );

    const { locale, messages } = await loadI18n();

    expect(locale).toBe('fr_FR');
    expect(messages['alm.overview.button.enroll']).toBe('Inscription');
    expect(messages['alm.card.enrollment.summaryError']).toBe(english['alm.card.enrollment.summaryError']);
    expect(messages['alm.card.enrollment.conflictError']).toBe(english['alm.card.enrollment.conflictError']);
    expect(messages['alm.training.overview.enrollmentOpensOn.reservedGroup']).toBe(
      english['alm.training.overview.enrollmentOpensOn.reservedGroup']
    );
    expect(SetupTranslations).toHaveBeenCalledWith(JSON.stringify(messages));
  });
});
