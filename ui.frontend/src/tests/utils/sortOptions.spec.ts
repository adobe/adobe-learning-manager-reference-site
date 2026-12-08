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
jest.mock('@almLib/utils/catalog', () => ({
  getSearchOrCatalog: jest.fn(),
  isMyLearningPage: jest.fn(),
}));
jest.mock('@almLib/utils/global', () => ({
  getALMConfig: jest.fn(),
  getALMObject: jest.fn(),
  getQueryParamsFromUrl: jest.fn(),
}));

import { allSortOptions, getAvailableSortOptions } from '@almLib/utils/sort';
import { getSearchOrCatalog, isMyLearningPage } from '@almLib/utils/catalog';
import { getALMObject, getQueryParamsFromUrl } from '@almLib/utils/global';

const t = (k: string) => `T:${k}`;
const ids = (r: { availableSortOptions: { id: string }[] }) => r.availableSortOptions.map(o => o.id);

const setup = ({
  page = 'catalog',
  myLearning = false,
  loggedIn = true,
  urlSort,
}: { page?: string; myLearning?: boolean; loggedIn?: boolean; urlSort?: string } = {}) => {
  (getSearchOrCatalog as jest.Mock).mockReturnValue(page);
  (isMyLearningPage as jest.Mock).mockReturnValue(myLearning);
  (getALMObject as jest.Mock).mockReturnValue({ isPrimeUserLoggedIn: () => loggedIn });
  (getQueryParamsFromUrl as jest.Mock).mockReturnValue(urlSort ? { sort: urlSort } : {});
};

const acct = (over: any = {}) => ({ prlCriteria: { enabled: false }, ...over }) as any;

describe('allSortOptions', () => {
  it('allSortOptions_translatorProvided_returnsEightOptionsWithTranslatedNames', () => {
    const calls: any[][] = [];
    const tr = (...a: any[]) => {
      calls.push(a);
      return `T:${a[0]}`;
    };
    expect(allSortOptions(tr)).toEqual([
      { id: '-recommendationScore', name: 'T:alm.picker.sort.mostRecommended' },
      { id: '-date', name: 'T:alm.picker.sort.recentlyPublished' },
      { id: 'name', name: 'T:alm.picker.sort.nameAZ' },
      { id: '-name', name: 'T:alm.picker.sort.nameZA' },
      { id: 'dueDate', name: 'T:alm.picker.sort.dueDate' },
      { id: 'effectiveness', name: 'T:alm.picker.sort.effectiveness' },
      { id: '-rating', name: 'T:alm.picker.sort.rating' },
      { id: 'relevance', name: 'T:alm.picker.sort.relevance' },
    ]);
    expect(calls.find(c => c[0] === 'alm.picker.sort.effectiveness')).toEqual([
      'alm.picker.sort.effectiveness',
      true,
    ]);
  });
});

describe('getAvailableSortOptions list content', () => {
  it('catalog_noFlags_hidesRecommendedEffectivenessRating', () => {
    setup();
    const r = getAvailableSortOptions(acct(), t);
    expect(ids(r)).toEqual(['-date', 'name', '-name']);
    expect(r.availableSortOptions[0]).toEqual({ id: '-date', name: 'T:alm.picker.sort.recentlyPublished' });
    expect(r.defaultOption).toBe('-date');
  });

  it('catalog_prlEnabled_keepsMostRecommendedAndDefaultsToIt', () => {
    setup();
    const r = getAvailableSortOptions(acct({ prlCriteria: { enabled: true } }), t);
    expect(ids(r)).toEqual(['-recommendationScore', '-date', 'name', '-name']);
    expect(r.defaultOption).toBe('-recommendationScore');
  });

  it('catalog_cpeNewWithoutImmersive_keepsMostRecommendedButDefaultStaysDate', () => {
    setup();
    const r = getAvailableSortOptions(
      acct({ recommendationAccountType: 'CPENEW', learnerLayout: 'CLASSIC' }),
      t
    );
    expect(ids(r)).toContain('-recommendationScore');
    expect(r.defaultOption).toBe('-date');
  });

  it('catalog_cpeNewWithImmersive_defaultsToMostRecommended', () => {
    setup();
    const r = getAvailableSortOptions(
      acct({ recommendationAccountType: 'CPENEW', learnerLayout: 'IMMERSIVE' }),
      t
    );
    expect(r.defaultOption).toBe('-recommendationScore');
  });

  it('catalog_immersiveWithoutCpeNew_defaultStaysDate', () => {
    setup();
    const r = getAvailableSortOptions(
      acct({ recommendationAccountType: 'OTHER', learnerLayout: 'IMMERSIVE' }),
      t
    );
    expect(r.defaultOption).toBe('-date');
    expect(ids(r)).not.toContain('-recommendationScore');
  });

  it('catalog_showEffectivenessOnly_keepsEffectiveness', () => {
    setup();
    const r = getAvailableSortOptions(acct({ showEffectiveness: true }), t);
    expect(ids(r)).toEqual(['-date', 'name', '-name', 'effectiveness']);
  });

  it('catalog_showRatingOnly_keepsRating', () => {
    setup();
    const r = getAvailableSortOptions(acct({ showRating: true }), t);
    expect(ids(r)).toEqual(['-date', 'name', '-name', '-rating']);
  });

  it('catalog_allFlags_keepsAllSixInAllSortOptionsOrder', () => {
    setup();
    const r = getAvailableSortOptions(
      acct({ prlCriteria: { enabled: true }, showEffectiveness: true, showRating: true }),
      t
    );
    expect(ids(r)).toEqual([
      '-recommendationScore',
      '-date',
      'name',
      '-name',
      'effectiveness',
      '-rating',
    ]);
  });

  it('search_noFlags_hidesEffectivenessAndRatingDefaultsRelevance', () => {
    setup({ page: 'search' });
    const r = getAvailableSortOptions(acct(), t);
    expect(ids(r)).toEqual(['-date', 'name', '-name', 'relevance']);
    expect(r.defaultOption).toBe('relevance');
  });

  it('search_flags_keepEffectivenessAndRating', () => {
    setup({ page: 'search' });
    const r = getAvailableSortOptions(acct({ showEffectiveness: true, showRating: true }), t);
    expect(ids(r)).toEqual(['-date', 'name', '-name', 'effectiveness', '-rating', 'relevance']);
  });

  it('search_prlEnabled_defaultStaysRelevance', () => {
    setup({ page: 'search' });
    const r = getAvailableSortOptions(acct({ prlCriteria: { enabled: true } }), t);
    expect(r.defaultOption).toBe('relevance');
  });

  it('myLearning_ignoresFlagsAndOffersNameAndDueDate', () => {
    setup({ myLearning: true });
    const r = getAvailableSortOptions(
      acct({ prlCriteria: { enabled: true }, showRating: true, showEffectiveness: true }),
      t
    );
    expect(ids(r)).toEqual(['name', '-name', 'dueDate']);
    expect(r.defaultOption).toBe('dueDate');
  });

  it('myLearning_winsOverGuest', () => {
    setup({ myLearning: true, loggedIn: false });
    const r = getAvailableSortOptions(acct(), t);
    expect(ids(r)).toEqual(['name', '-name', 'dueDate']);
  });
});

describe('getAvailableSortOptions guest', () => {
  it('guestCatalog_offersThreeBasicOptionsEvenWithFlags', () => {
    setup({ loggedIn: false });
    const r = getAvailableSortOptions(
      acct({ prlCriteria: { enabled: true }, showRating: true, showEffectiveness: true }),
      t
    );
    expect(ids(r)).toEqual(['-date', 'name', '-name']);
    expect(r.defaultOption).toBe('-date');
  });

  it('guestSearch_offersRelevanceAndDefaultsToIt', () => {
    setup({ loggedIn: false, page: 'search' });
    const r = getAvailableSortOptions(acct({ showRating: true }), t);
    expect(ids(r)).toEqual(['-date', 'name', '-name', 'relevance']);
    expect(r.defaultOption).toBe('relevance');
  });
});

describe('getAvailableSortOptions URL sort', () => {
  it('urlSortValidForContext_overridesDefault', () => {
    setup({ urlSort: 'name' });
    expect(getAvailableSortOptions(acct(), t).defaultOption).toBe('name');
  });

  it('urlSortFilteredOutByFlags_isIgnored', () => {
    setup({ urlSort: '-rating' });
    expect(getAvailableSortOptions(acct(), t).defaultOption).toBe('-date');
    setup({ urlSort: '-rating' });
    expect(getAvailableSortOptions(acct({ showRating: true }), t).defaultOption).toBe('-rating');
  });

  it('urlSortNotInGuestList_isIgnored', () => {
    setup({ urlSort: 'effectiveness', loggedIn: false });
    expect(getAvailableSortOptions(acct({ showEffectiveness: true }), t).defaultOption).toBe('-date');
  });

  it('urlSortOverridesMostRecommendedDefault', () => {
    setup({ urlSort: 'name' });
    const r = getAvailableSortOptions(acct({ prlCriteria: { enabled: true } }), t);
    expect(r.defaultOption).toBe('name');
  });

  it('missingQueryParams_isTolerated', () => {
    setup();
    (getQueryParamsFromUrl as jest.Mock).mockReturnValue(undefined);
    expect(getAvailableSortOptions(acct(), t).defaultOption).toBe('-date');
  });
});
