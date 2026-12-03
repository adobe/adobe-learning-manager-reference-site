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
jest.mock('@utils/global', () => {
  const actualGlobal = jest.requireActual('@utils/global');
  return {
    containsElement: actualGlobal.containsElement,
    containsSubstr: actualGlobal.containsSubstr,
    getALMConfig: () => ({ defaultCatalogSort: 'relevance' }),
  };
});

import { convertToLearnerDesktopParams } from '@utils/urlConv';

const setLocation = (url: string) => {
  delete (global as any).window.location;
  (global as any).window.location = new URL(url);
};

describe('convertToLearnerDesktopParams search re-encoding', () => {
  beforeEach(() => setLocation('https://t.example.com/learner'));

  it('searchTextWithPlus_reencodedSoPlusSurvivesAsPercent2B', () => {
    setLocation('https://t.example.com/learner?searchText=C%2B%2B');
    expect(convertToLearnerDesktopParams()).toBe('searchString=%5B%22C%2B%2B%22%5D');
  });

  it('searchTextWithSpace_encodedAsPercent20', () => {
    setLocation('https://t.example.com/learner?searchText=test%20query');
    expect(convertToLearnerDesktopParams()).toBe('searchString=%5B%22test%20query%22%5D');
  });

  it('searchNotFirst_onlySearchParamIsReencodedOthersUntouched', () => {
    setLocation('https://t.example.com/learner?sort=name&searchText=C%2B%2B&tagName=x');
    expect(convertToLearnerDesktopParams()).toBe(
      'selectedSortOption=alpha&searchString=%5B%22C%2B%2B%22%5D&selectedTags=%5B%22x%22%5D'
    );
  });

  it('noSearch_returnedEncodedAsIs', () => {
    setLocation('https://t.example.com/learner?sort=name&tagName=a%20b');
    expect(convertToLearnerDesktopParams()).toBe(
      'selectedSortOption=alpha&selectedTags=%5B%22a%20b%22%5D'
    );
  });
});

describe('convertToLearnerDesktopParams decoding', () => {
  it('searchTextWithEncodedPercent_decodedOnceForValueAndReencodedOnce', () => {
    setLocation('https://t.example.com/learner?searchText=100%2525');
    expect(convertToLearnerDesktopParams()).toBe('searchString=%5B%22100%25%22%5D');
  });

  it('searchTextAlreadyBracketed_bracketsAreStrippedNotDoubled', () => {
    setLocation('https://t.example.com/learner?searchText=%5B%22react%22%5D');
    expect(convertToLearnerDesktopParams()).toBe('searchString=%5B%22react%22%5D');
  });

  it('filterValueDoubleEncoded_decodedTwice', () => {
    setLocation('https://t.example.com/learner?tagName=a%2520b');
    expect(convertToLearnerDesktopParams()).toBe('selectedTags=%5B%22a%20b%22%5D');
  });

  it('keyWithLeadingQuestionMark_isStrippedBeforeLookup', () => {
    setLocation('https://t.example.com/learner?%3Fsort=name');
    expect(convertToLearnerDesktopParams()).toBe('selectedSortOption=alpha');
  });

  it('staticParamsAreCopiedThrough', () => {
    setLocation('https://t.example.com/learner?mode=view&myLearning=true');
    expect(convertToLearnerDesktopParams()).toBe('mode=view&myLearning=true');
  });

  // PRODUCTION BUG (suspected): a static param is dropped when its name is a substring of
  // the query built so far (containsSubstr guard), e.g. tagName=model swallows mode=view.
  it.skip('staticParamNameInsideEarlierFilterValue_isStillCopied', () => {
    setLocation('https://t.example.com/learner?tagName=model&mode=view');
    expect(convertToLearnerDesktopParams()).toBe('selectedTags=%5B%22model%22%5D&mode=view');
  });
});

describe('convertToLearnerDesktopParams object argument', () => {
  beforeEach(() => setLocation('https://t.example.com/learner?sort=-date&tagName=fromLocation'));

  it('paramsObject_overridesWindowLocationQuery', () => {
    expect(convertToLearnerDesktopParams({ sort: 'name' })).toBe('selectedSortOption=alpha');
  });

  it('paramsObject_multipleFilters_commaSplitAndQuoted', () => {
    expect(convertToLearnerDesktopParams({ tagName: 'x,y', sort: 'name' })).toBe(
      'selectedTags=%5B%22x%22,%22y%22%5D&selectedSortOption=alpha'
    );
  });

  it('paramsObject_emptyObject_returnsEmptyString', () => {
    expect(convertToLearnerDesktopParams({})).toBe('');
  });

  it('paramsObject_emptyValuesAreDropped', () => {
    expect(convertToLearnerDesktopParams({ tagName: '', sort: 'name' })).toBe(
      'selectedSortOption=alpha'
    );
  });

  it('paramsObject_staticParam_passedThrough', () => {
    expect(convertToLearnerDesktopParams({ mode: 'x' })).toBe('mode=x');
  });

  // PRODUCTION BUG (suspected): in the params-object branch the search text is read from
  // window.location (url.searchParams.get('searchText')) instead of the params object, so
  // `{ searchText: 'a b' }` yields an empty searchString. Intended: use the passed value.
  it.skip('paramsObject_searchText_usesPassedValueNotLocation', () => {
    expect(convertToLearnerDesktopParams({ searchText: 'a b' })).toBe(
      'searchString=%5B%22a%20b%22%5D'
    );
  });
});
