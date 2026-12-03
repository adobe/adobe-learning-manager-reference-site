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
jest.mock('@almLib/utils/global', () => ({
  getALMConfig: jest.fn(),
}));

import { getGoUrl } from '@almLib/utils/goUrls';
import { getALMConfig } from '@almLib/utils/global';

// When there is no config locale, getGoUrl falls back to the real getBrowserLocale
// (translationService), which reads window.navigator.languages. These helpers drive that raw signal
// and always restore the original navigator, so the browser-path assertions exercise the real
// getLocale/langMap resolution rather than a stubbed value.
function withNavigatorLanguages(languages: string[], run: () => void) {
  const originalNavigator = window.navigator;
  Object.defineProperty(window, 'navigator', {
    value: { languages },
    writable: true,
    configurable: true,
  });
  try {
    run();
  } finally {
    Object.defineProperty(window, 'navigator', {
      value: originalNavigator,
      writable: true,
      configurable: true,
    });
  }
}

describe('goUrls', () => {
  beforeEach(() => {
    (getALMConfig as jest.Mock).mockReset();
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'en-US' });
  });

  it('getGoUrl_supportedLocale_appendsMappedSuffix', () => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'de-DE' });
    expect(getGoUrl('alm_tms')).toBe('https://www.adobe.com/go/alm_tms_de');
  });

  it('getGoUrl_japaneseLocale_usesJpSuffixNotJa', () => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'ja-JP' });
    expect(getGoUrl('alm_tms')).toBe('https://www.adobe.com/go/alm_tms_jp');
  });

  it('getGoUrl_englishLocale_appendsEnSuffix', () => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'en-US' });
    expect(getGoUrl('alm_tms')).toBe('https://www.adobe.com/go/alm_tms_en');
  });

  it('getGoUrl_differentKeys_buildDistinctUrls', () => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'en-US' });
    expect(getGoUrl('alm_lti')).toBe('https://www.adobe.com/go/alm_lti_en');
    expect(getGoUrl('cp_prime_classroom')).toBe('https://www.adobe.com/go/cp_prime_classroom_en');
  });

  // Each supported config locale maps to its adobe.com/go suffix. Several suffixes differ from the
  // ISO language code (ja->jp, ko->kr, zh-CN->cn, zh-TW->tw, nb-NO->no, sv-SE->se). Underscore-
  // delimited tags (fr_FR, zh_TW) are normalized to dashes first, so they map like their dash forms.
  it.each([
    ['fr-FR', 'fr'],
    ['fr_FR', 'fr'],
    ['de-DE', 'de'],
    ['es-ES', 'es'],
    ['it-IT', 'it'],
    ['pt-BR', 'pt'],
    ['ja-JP', 'jp'],
    ['ko-KR', 'kr'],
    ['zh-CN', 'cn'],
    ['zh-TW', 'tw'],
    ['zh_TW', 'tw'],
    ['ru-RU', 'ru'],
    ['nl-NL', 'nl'],
    ['tr-TR', 'tr'],
    ['pl-PL', 'pl'],
    ['nb-NO', 'no'],
    ['sv-SE', 'se'],
  ])('maps config locale %s to the adobe.com/go suffix %s', (locale, code) => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale });
    expect(getGoUrl('alm_learner_gradebook')).toBe(
      `https://www.adobe.com/go/alm_learner_gradebook_${code}`
    );
  });

  it('keeps Simplified Chinese (zh-CN) on _cn and Traditional Chinese (zh-TW) on _tw', () => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'zh-CN' });
    expect(getGoUrl('alm_learner_gradebook')).toBe(
      'https://www.adobe.com/go/alm_learner_gradebook_cn'
    );
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'zh-TW' });
    expect(getGoUrl('alm_learner_gradebook')).toBe(
      'https://www.adobe.com/go/alm_learner_gradebook_tw'
    );
  });

  // After underscore normalization the map is matched on the exact config locale tag. Any tag that
  // is not a key -- region variants (fr-CA), Chinese script/region tags other than zh-CN/zh-TW
  // (zh-Hant, zh-HK, zh-MO), and unmapped or unknown languages (hi-IN, id-ID) -- is uncovered and
  // falls back to the English (_en) doc.
  it.each([
    'fr-CA',
    'zh-Hant',
    'zh-Hant-TW',
    'zh-HK',
    'zh-MO',
    'hi-IN',
    'id-ID',
    'zz-ZZ',
    'xx-XX',
  ])('falls back to English (_en) for the uncovered tag %s', locale => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale });
    expect(getGoUrl('alm_learner_gradebook')).toBe(
      'https://www.adobe.com/go/alm_learner_gradebook_en'
    );
  });

  // Embedded/immersive/widget hosts ship no config locale; there the UI text renders in the browser
  // locale (translationService layers page-default -> browser -> config), so the link follows the
  // real getBrowserLocale. getBrowserLocale runs each navigator tag through getLocale/langMap, which
  // collapses every zh* tag to zh-CN and always returns a dash-form value (or English), so these
  // assertions reflect what production actually produces -- not a stubbed locale.
  describe('no config locale -> browser locale fallback', () => {
    it.each([{ locale: '' }, { locale: undefined }, {}])(
      'follows the browser locale when the config locale is missing (%p)',
      config => {
        (getALMConfig as jest.Mock).mockReturnValue(config);
        withNavigatorLanguages(['de-DE'], () => {
          expect(getGoUrl('alm_tms')).toBe('https://www.adobe.com/go/alm_tms_de');
        });
      }
    );

    // Known limitation: getLocale collapses zh-TW/zh-Hant/zh-HK/zh-MO to zh-CN, so a Traditional-
    // Chinese browser locale reaches the Simplified (_cn) doc. zh-TW -> _tw is served only via an
    // explicit zh-TW config locale (covered above), not via browser detection.
    it('routes a Traditional-Chinese browser locale to the Simplified _cn doc', () => {
      (getALMConfig as jest.Mock).mockReturnValue({ locale: '' });
      withNavigatorLanguages(['zh-TW', 'en-US'], () => {
        expect(getGoUrl('alm_learner_gradebook')).toBe(
          'https://www.adobe.com/go/alm_learner_gradebook_cn'
        );
      });
    });

    it('falls back to English when the browser lists no resolvable locale', () => {
      (getALMConfig as jest.Mock).mockReturnValue({ locale: '' });
      withNavigatorLanguages([], () => {
        expect(getGoUrl('alm_tms')).toBe('https://www.adobe.com/go/alm_tms_en');
      });
    });

    it('prefers the config locale over the browser locale when both are present', () => {
      (getALMConfig as jest.Mock).mockReturnValue({ locale: 'ja-JP' });
      withNavigatorLanguages(['de-DE'], () => {
        expect(getGoUrl('alm_tms')).toBe('https://www.adobe.com/go/alm_tms_jp');
      });
    });
  });
});
