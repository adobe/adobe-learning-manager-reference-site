/**
Copyright 2021 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/

import { CustomPageConfig, Translations } from '../models';
import { PrimeAccountTerminology, PrimePage } from '../models/PrimeModels';
import { ENGLISH_LOCALE, AI_COACH } from './constants';
import { getALMConfig } from './global';
interface AccountTerminology {
  name_lxpv: string;
  pluralName_lxpv: string;
}

let _translations: Record<string, string>;
const pluralRegex = /\|\|\|\s*(.*?)\s*\|\|\|/g;
const singularRegex = /\|\|\s*(.*?)\s*\|\|/g;
const pluralPrefix = /\|\|\|/g;
const singularPrefix = /\|\|/g;

//let _userLocale: string | undefined = undefined;
let accountTerminologyMap: { [key: string]: AccountTerminology };

export const langMap: { [key: string]: string } = {
  de: 'de-DE',
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  hi: 'hi-IN',
  id: 'id-ID',
  it: 'it-IT',
  ja: 'ja-JP',
  ko: 'ko-KR',
  nb: 'nb-NO',
  nl: 'nl-NL',
  pl: 'pl-PL',
  pt: 'pt-BR',
  ru: 'ru-RU',
  sv: 'sv-SE',
  tr: 'tr-TR',
  zh: 'zh-CN',
  zz: 'zz-ZZ',
  ca: 'fr-CA',
};
export const availableLanguages = [
  'de',
  'en',
  'es',
  'fr',
  'hi',
  'id',
  'it',
  'ja',
  'ko',
  'nb',
  'nl',
  'pl',
  'pt',
  'ru',
  'sv',
  'tr',
  'zh',
  'zz',
  'ca',
];

export function getLocale(locale: string): string | undefined {
  if (locale) {
    if (locale.length == 2) {
      return langMap[locale];
    }
    if (locale.length > 2 && availableLanguages.includes(locale.slice(0, 2).toLowerCase())) {
      return langMap[locale.slice(0, 2)];
    }
  }
  return undefined;
}

export function getPreferredLocalizedMetadata<T>(localizedMetadata: T[], locale: string): T {
  if (!localizedMetadata) {
    return {} as T;
  }

  const formattedLocale = locale?.replace('-', '_');
  const alternativeLocale = formattedLocale?.replace('_', '-');

  let data = localizedMetadata.find(
    (item: any) => item.locale === formattedLocale || item.locale === alternativeLocale
  );

  // ENGLISH_LOCALE is 'en-US' but metadata locales use underscores ('en_US'),
  // so the fallback must accept both forms or it silently picks the first entry.
  const englishLocaleAlt = ENGLISH_LOCALE.replace('-', '_');
  const localizedData =
    data ||
    localizedMetadata.find(
      (item: any) => item.locale === ENGLISH_LOCALE || item.locale === englishLocaleAlt
    )! ||
    localizedMetadata[0];

  // By default, HTML collapses consecutive whitespace characters (including newlines) into a single space.
  // To preserve newlines for plain text content, we replace \n with <br> tags.
  // If the string already contains HTML tags (i.e., is HTML content), we skip this replacement.
  if ((localizedData as any).richTextOverview) {
    const richTextOverview = (localizedData as any).richTextOverview;
    const containsHtmlTags = /<\/?[a-z][\s\S]*>/i.test(richTextOverview);

    if (!containsHtmlTags) {
      (localizedData as any).richTextOverview = richTextOverview.replace(
        /\n/g,
        `<br style="display: block; content: ''; margin-top: 0;"/>`
      );
    }
  }

  return localizedData;
}

export function SetupTranslations(translations: string): void {
  _translations = JSON.parse(translations);
}

export function isTranslated(val: string): boolean {
  return !pluralPrefix.test(val) && !singularPrefix.test(val);
}

export function GetTranslation(key: string, replaceAccountTerminology = false): string {
  let val = _translations[key];
  if (replaceAccountTerminology) {
    val = ReplaceAccountTerminology(val);
  }
  return val;
}
export function GetTranslationReplaced(
  key: string,
  repVal: string,
  replaceAccountTerminology = false
): string {
  let val = _translations[key];
  if (replaceAccountTerminology) {
    val = ReplaceAccountTerminology(val);
  }
  return val.replace(/\{{(.+)\}}/g, repVal);
}

export function GetTranslationForStrings(
  key: string,
  translations: string,
  params: Record<string, string | number | boolean>,
  replaceAccountTerminology = false
): string {
  const translationsJson = JSON.parse(translations);
  let val = translationsJson[key];
  if (!val) {
    return '';
  }
  if (replaceAccountTerminology) {
    val = ReplaceAccountTerminology(val);
  }
  return interpolateTemplateAndMap(val, params);
}

export function interpolateTemplateAndMap(
  template: string,
  params: Record<string, string | number | boolean>
): any {
  const names = Object.keys(params);
  const vals = Object.values(params);
  // eslint-disable-next-line no-new-func
  return new Function(...names, `return \`${template}\`;`)(...vals);
}

export function GetTranslationsReplaced(
  key: string,
  paramMap: Record<string, string | number | boolean>,
  replaceAccountTerminology = false
): string {
  let val = _translations[key];
  if (replaceAccountTerminology) {
    val = ReplaceAccountTerminology(val);
  }
  return interpolateTemplateAndMap(val, paramMap);
}

export function ReplaceAccountTerminology(translation: string): string {
  if (!accountTerminologyMap || !translation) {
    return translation;
  }
  const pluralTokens = translation.match(pluralRegex);
  if (pluralTokens) {
    pluralTokens.forEach(function (token) {
      translation = translation.replace(
        token,
        accountTerminologyMap[token.replace(pluralPrefix, '')]?.pluralName_lxpv
      );
    });
  }
  const singularTokens = translation.match(singularRegex);
  if (singularTokens) {
    singularTokens.forEach(function (token) {
      translation = translation.replace(
        token,
        accountTerminologyMap[token.replace(singularPrefix, '')]?.name_lxpv
      );
    });
  }
  return translation;
}

export function getBrowserLocale(): string {
  let i = 0;
  let language = undefined;
  // support for other well known properties in browsers
  console.log('Languages: ' + window.navigator.languages);
  for (i = 0; i < window.navigator.languages.length; i++) {
    const navLocale = window.navigator.languages[i];
    language = getLocale(navLocale);
    if (language) {
      break;
    }
  }

  console.log('Selected lang ' + language);
  return language || ENGLISH_LOCALE;
}

export function SetupAccountTerminologies(
  accountTerminologies: PrimeAccountTerminology[] = defaultAccountTerminologies
): void {
  accountTerminologyMap = {};
  accountTerminologies.forEach(item => {
    accountTerminologyMap[item.entityType] = {
      name_lxpv: item.name,
      pluralName_lxpv: item.pluralName,
    };
  });
}

export function ReplaceLoTypeWithAccountTerminology(term: string): string {
  const terminologiesLoType =
    term === 'learningProgram'
      ? 'LEARNING_PATH'
      : term === 'jobAid'
        ? 'JOB_AID'
        : term === 'certification'
          ? 'CERTIFICATION'
          : term === 'MODULES'
            ? 'MODULES'
            : term === 'MODULE'
              ? 'MODULE'
              : 'COURSE';
  return accountTerminologyMap[terminologiesLoType]
    ? accountTerminologyMap[terminologiesLoType]['name_lxpv']
    : term;
}

const defaultAccountTerminologies = [
  {
    entityType: 'MODULE',
    locale: 'en-US',
    name: 'Module',
    pluralName: 'Modules',
  },
  {
    entityType: 'COURSE',
    locale: 'en-US',
    name: 'Course',
    pluralName: 'Courses',
  },
  {
    entityType: 'LEARNING_PATH',
    locale: 'en-US',
    name: 'Learning Path',
    pluralName: 'Learning Paths',
  },
  {
    entityType: 'CERTIFICATION',
    locale: 'en-US',
    name: 'Certification',
    pluralName: 'Certifications',
  },
  {
    entityType: 'LEARNING_PLAN',
    locale: 'en-US',
    name: 'Learning Plan',
    pluralName: 'Learning Plans',
  },
  {
    entityType: 'JOB_AID',
    locale: 'en-US',
    name: 'Job Aid',
    pluralName: 'Job Aids',
  },
  {
    entityType: 'CATALOG',
    locale: 'en-US',
    name: 'Catalog',
    pluralName: 'Catalogs',
  },
  {
    entityType: 'SKILL',
    locale: 'en-US',
    name: 'Skill',
    pluralName: 'Skills',
  },
  {
    entityType: 'BADGE',
    locale: 'en-US',
    name: 'Badge',
    pluralName: 'Badges',
  },
  {
    entityType: 'ANNOUNCEMENT',
    locale: 'en-US',
    name: 'Announcement',
    pluralName: 'Announcements',
  },
  {
    entityType: 'MY_LEARNING',
    locale: 'en-US',
    name: 'My Learning',
    pluralName: 'My Learning',
  },
  {
    entityType: 'LEADERBOARD',
    locale: 'en-US',
    name: 'Leaderboard',
    pluralName: 'Leaderboard',
  },
  {
    entityType: 'EFFECTIVENESS',
    locale: 'en-US',
    name: 'Effectiveness',
    pluralName: 'Effectiveness',
  },
  {
    entityType: 'PREREQUISITE',
    locale: 'en-US',
    name: 'Prerequisite',
    pluralName: 'Prerequisites',
  },
  {
    entityType: 'PREWORK',
    locale: 'en-US',
    name: 'Prework',
    pluralName: 'Prework',
  },
  {
    entityType: 'CORE_CONTENT',
    locale: 'en-US',
    name: 'Core Content',
    pluralName: 'Core Content',
  },
  {
    entityType: 'TESTOUT',
    locale: 'en-US',
    name: 'Testout',
    pluralName: 'Testout',
  },
  {
    entityType: 'SELF_PACED',
    locale: 'en-US',
    name: 'Self Paced',
    pluralName: 'Self Paced',
  },
  {
    entityType: 'BLENDED',
    locale: 'en-US',
    name: 'Blended',
    pluralName: 'Blended',
  },
  {
    entityType: 'CLASSROOM',
    locale: 'en-US',
    name: 'Classroom',
    pluralName: 'Classrooms',
  },
  {
    entityType: 'VIRTUAL_CLASSROOM',
    locale: 'en-US',
    name: 'Virtual Classroom',
    pluralName: 'Virtual Classroom',
  },
  {
    entityType: 'ACTIVITY',
    locale: 'en-US',
    name: 'Activity',
    pluralName: 'Activities',
  },
  {
    entityType: 'PATH',
    locale: 'en-US',
    name: 'Path',
    pluralName: 'Paths',
  },
  {
    entityType: 'SKILL_LEVEL',
    locale: 'en-US',
    name: 'Skill Level',
    pluralName: 'Skill Levels',
  },
  {
    entityType: 'SOCIAL_LEARNING',
    locale: 'en-US',
    name: 'Social Learning',
    pluralName: 'Social Learning',
  },
  {
    entityType: 'SOCIAL',
    locale: 'en-US',
    name: 'Social',
    pluralName: 'Social',
  },
  {
    entityType: 'CREDIT_DURATION',
    locale: 'en-US',
    name: 'Credit Duration',
    pluralName: 'Credit Duration',
  },
] as PrimeAccountTerminology[];

export const formatMap: any = {
  Elearning: 'alm.catalog.card.self.paced',
  Activity: 'alm.catalog.card.activity',
  Blended: 'alm.catalog.card.blended',
  'Virtual Classroom': 'alm.catalog.card.virtual.classroom',
  Classroom: 'alm.catalog.card.classroom',
  'Self Paced': 'alm.catalog.card.self.paced',
  Checklist: 'alm.catalog.card.checklistActivity',
  [AI_COACH]: 'alm.training.jobAid',
};

export function setupCustomPageTranslations(
  pageData: PrimePage,
  pageConfig: CustomPageConfig
): void {
  const widgetIds = Object.keys(pageConfig.widgets || {});
  // Order of locales (lowest to highest priority): page default locale, browser locale, interface (config) locale
  // Later locales override earlier ones if the same translation key exists.
  const locales: string[] = [];
  if (pageData.defaultLocale) {
    locales.push(pageData.defaultLocale);
  }
  const browserLocale = getBrowserLocale();
  locales.push(browserLocale);

  const configLocale = getALMConfig().locale;
  locales.push(configLocale);

  const pageTranslations = flattenTranslations(pageConfig.translations || {}, widgetIds, locales);
  _translations = { ..._translations, ...pageTranslations };
}

function flattenTranslations(
  translations: Translations,
  widgetIds: string[],
  languages: string[]
): Record<string, string> {
  const result: Record<string, string> = {};
  widgetIds.forEach(widgetId => {
    for (const lang of languages) {
      const normalizedLang = lang.replace('-', '_');
      const widgetTranslations = translations[normalizedLang]?.[widgetId];
      if (widgetTranslations) {
        for (const [key, value] of Object.entries(widgetTranslations)) {
          result[`${widgetId}.${key}`] = value || result[`${widgetId}.${key}`] || '';
        }
      }
    }
  });

  return result;
}
