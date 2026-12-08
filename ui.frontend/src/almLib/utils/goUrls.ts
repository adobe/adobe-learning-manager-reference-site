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
import { getALMConfig } from './global';
import { getBrowserLocale } from './translationService';

const BASE_GO_URL = 'https://www.adobe.com/go';

// adobe.com/go/<key>_<suffix> only has locale variants for this fixed set of suffixes —
// an external contract of Adobe's go-link redirect service, not something either app owns.
// Any locale not listed here falls back to the English variant.
const GO_URL_LOCALE_SUFFIX_MAP: Record<string, string> = {
  'en-US': 'en',
  'fr-FR': 'fr',
  'de-DE': 'de',
  'zh-CN': 'cn',
  'zh-TW': 'tw',
  'es-ES': 'es',
  'it-IT': 'it',
  'pt-BR': 'pt',
  'ja-JP': 'jp',
  'ru-RU': 'ru',
  'ko-KR': 'kr',
  'nl-NL': 'nl',
  'tr-TR': 'tr',
  'pl-PL': 'pl',
  'nb-NO': 'no',
  'sv-SE': 'se',
};

export const getGoUrl = (key: string): string => {
  // Resolve the locale the same way the surrounding UI text does -- translationService layers
  // translations as page-default -> browser -> config -- so on hosts that ship no config locale the
  // link follows the browser locale instead of dropping to English (the CPRIME-120196 symptom for
  // mobile/immersive/widget users). getBrowserLocale already falls back to English, so no extra
  // fallback is needed here. Config locales can also arrive underscore-delimited (zh_TW, fr_FR)
  // while the map is dash-keyed, so normalize before the lookup.
  const locale = (getALMConfig()?.locale || getBrowserLocale()).replace('_', '-');
  const suffix = GO_URL_LOCALE_SUFFIX_MAP[locale] || 'en';
  return `${BASE_GO_URL}/${key}_${suffix}`;
};
