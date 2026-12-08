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
// resetMocks:true wipes jest.fn implementations; the locale lives in a mutable object read lazily.
const mockCfg: any = { locale: 'en-US' };
jest.mock('@utils/global', () => ({
  getALMConfig: () => mockCfg,
}));

import {
  getLocalizedRecord,
  safeGetFileName,
} from '@components/ExternalLearning/externalLearningConstants';

beforeEach(() => {
  mockCfg.locale = 'en-US';
});

describe('getLocalizedRecord – real locale fallback cascade', () => {
  it('exactLocaleMatch_winsOverEverything', () => {
    mockCfg.locale = 'fr-FR';
    expect(getLocalizedRecord({ 'fr-FR': 'exact', fr_FR: 'norm', en_US: 'en' })).toBe('exact');
  });

  it('hyphenLocale_fallsBackToUnderscoreKey', () => {
    mockCfg.locale = 'ja-JP';
    expect(getLocalizedRecord({ ja_JP: 'norm', 'en-US': 'en' })).toBe('norm');
  });

  it('underscoreLocale_fallsBackToHyphenKey', () => {
    mockCfg.locale = 'ja_JP';
    expect(getLocalizedRecord({ 'ja-JP': 'denorm', en_US: 'en' })).toBe('denorm');
  });

  it('underscoreLocale_exactUnderscoreKeyMatches', () => {
    mockCfg.locale = 'ja_JP';
    expect(getLocalizedRecord({ ja_JP: 'exact', 'ja-JP': 'denorm' })).toBe('exact');
  });

  it('normalizedKeyPreferredOverDenormalized', () => {
    mockCfg.locale = 'ja-JP';
    expect(getLocalizedRecord({ 'ja-JP': '', ja_JP: 'norm' })).toBe('norm');
  });

  it('missingLocale_fallsBackToEnUnderscore', () => {
    mockCfg.locale = 'de-DE';
    expect(getLocalizedRecord({ en_US: 'english_', 'en-US': 'english-', fr_FR: 'fr' })).toBe(
      'english_'
    );
  });

  it('missingLocaleAndEnUnderscore_fallsBackToEnHyphen', () => {
    mockCfg.locale = 'de-DE';
    expect(getLocalizedRecord({ fr_FR: 'fr', 'en-US': 'english-' })).toBe('english-');
  });

  it('noEnglish_fallsBackToFirstValue', () => {
    mockCfg.locale = 'de-DE';
    expect(getLocalizedRecord({ fr_FR: 'fr', es_ES: 'es' })).toBe('fr');
  });

  it('emptyRecord_returnsEmptyString', () => {
    expect(getLocalizedRecord({})).toBe('');
  });

  it('allValuesEmpty_returnsEmptyString', () => {
    mockCfg.locale = 'de-DE';
    expect(getLocalizedRecord({ fr_FR: '' })).toBe('');
  });

  it('missingConfiguredLocale_defaultsToEnUs', () => {
    mockCfg.locale = '';
    expect(getLocalizedRecord({ 'en-US': 'hyphen-default', fr_FR: 'fr' })).toBe('hyphen-default');
  });

  it('missingConfiguredLocale_usesEnUnderscoreRecordViaNormalization', () => {
    mockCfg.locale = undefined;
    expect(getLocalizedRecord({ en_US: 'under-default', fr_FR: 'fr' })).toBe('under-default');
  });
});

describe('safeGetFileName', () => {
  it('absoluteUrl_returnsLastPathSegmentWithoutQuery', () => {
    expect(safeGetFileName('https://cdn.example.com/a/b/report.pdf?sig=1#x')).toBe('report.pdf');
  });

  it('absoluteUrlEndingInSlash_returnsEmptyString', () => {
    expect(safeGetFileName('https://cdn.example.com/a/b/')).toBe('');
  });

  it('relativePath_usesStringSplitFallback', () => {
    expect(safeGetFileName('files/dir/notes.docx')).toBe('notes.docx');
  });

  it('relativePathKeepsQueryInFallback', () => {
    expect(safeGetFileName('files/notes.docx?x=1')).toBe('notes.docx?x=1');
  });

  it('relativePathEndingInSlash_returnsEmptyString', () => {
    expect(safeGetFileName('files/dir/')).toBe('');
  });

  it('plainName_returnsItself', () => {
    expect(safeGetFileName('plain.txt')).toBe('plain.txt');
  });
});
