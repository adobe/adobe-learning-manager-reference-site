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
const mockStore: Record<string, string> = {};
const mockStorage = {
  getItem: (k: string) => (k in mockStore ? JSON.parse(mockStore[k]) : null),
  setItem: (k: string, v: any) => {
    mockStore[k] = JSON.stringify(v);
  },
  removeItem: (k: string) => {
    delete mockStore[k];
  },
};

jest.mock('@almLib/utils/global', () => ({
  getALMObject: () => ({ storage: mockStorage }),
  getALMConfig: () => ({}),
}));

import {
  getBreadcrumbPath,
  pushToBreadcrumbPath,
  popFromBreadcrumbPath,
  clearBreadcrumbPathDetails,
  restorePreviousBreadcrumbPath,
} from '@almLib/utils/breadcrumbUtils';
import { CURRENT_BREADCRUMB_PATH, PREVIOUS_BREADCRUMB_PATH } from '@almLib/utils/constants';

const seed = (key: string, value: any) => {
  mockStore[key] = JSON.stringify(value);
};
const read = (key: string) => (key in mockStore ? JSON.parse(mockStore[key]) : undefined);

describe('breadcrumbUtils (stored state)', () => {
  beforeEach(() => {
    Object.keys(mockStore).forEach(k => delete mockStore[k]);
  });

  describe('getBreadcrumbPath', () => {
    it('getBreadcrumbPath_nothingStored_returnsEmptyDefault', () => {
      expect(getBreadcrumbPath()).toEqual({ parentPath: [], currentTrainingId: '' });
    });

    it('getBreadcrumbPath_nothingStored_returnsFreshObjectEachCall', () => {
      const first = getBreadcrumbPath();
      first.parentPath.push('leak');
      expect(getBreadcrumbPath().parentPath).toEqual([]);
    });

    it('getBreadcrumbPath_defaultKey_readsCurrentPath', () => {
      seed(CURRENT_BREADCRUMB_PATH, { parentPath: ['a::x'], currentTrainingId: 'a' });
      seed(PREVIOUS_BREADCRUMB_PATH, { parentPath: ['p::x'], currentTrainingId: 'p' });
      expect(getBreadcrumbPath()).toEqual({ parentPath: ['a::x'], currentTrainingId: 'a' });
    });

    it('getBreadcrumbPath_explicitKey_readsThatKey', () => {
      seed(CURRENT_BREADCRUMB_PATH, { parentPath: ['a::x'], currentTrainingId: 'a' });
      seed(PREVIOUS_BREADCRUMB_PATH, { parentPath: ['p::x'], currentTrainingId: 'p' });
      expect(getBreadcrumbPath(PREVIOUS_BREADCRUMB_PATH)).toEqual({
        parentPath: ['p::x'],
        currentTrainingId: 'p',
      });
    });
  });

  describe('pushToBreadcrumbPath', () => {
    it('pushToBreadcrumbPath_emptyStorage_storesPathAndTrainingIdUnderCurrentKey', () => {
      pushToBreadcrumbPath('course:1::/url1', 'course:1');
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({
        parentPath: ['course:1::/url1'],
        currentTrainingId: 'course:1',
      });
      expect(read(PREVIOUS_BREADCRUMB_PATH)).toBeUndefined();
    });

    it('pushToBreadcrumbPath_existingPath_appendsAndReplacesTrainingId', () => {
      seed(CURRENT_BREADCRUMB_PATH, { parentPath: ['a::x'], currentTrainingId: 'a' });
      pushToBreadcrumbPath('b::y', 'b');
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({
        parentPath: ['a::x', 'b::y'],
        currentTrainingId: 'b',
      });
    });
  });

  describe('popFromBreadcrumbPath', () => {
    const seedTrail = () =>
      seed(CURRENT_BREADCRUMB_PATH, {
        parentPath: ['id1::url1', 'id2::url2', 'id3::url3'],
        currentTrainingId: 'id4',
      });

    it('popFromBreadcrumbPath_matchIsLastItem_popsOnlyThatItem', () => {
      seedTrail();
      popFromBreadcrumbPath('id3');
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({
        parentPath: ['id1::url1', 'id2::url2'],
        currentTrainingId: 'id3',
      });
    });

    it('popFromBreadcrumbPath_matchInMiddle_popsThroughMatchAndKeepsEarlier', () => {
      seedTrail();
      popFromBreadcrumbPath('id2');
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({
        parentPath: ['id1::url1'],
        currentTrainingId: 'id2',
      });
    });

    it('popFromBreadcrumbPath_matchIsFirstItem_emptiesPath', () => {
      seedTrail();
      popFromBreadcrumbPath('id1');
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({ parentPath: [], currentTrainingId: 'id1' });
    });

    it('popFromBreadcrumbPath_noMatch_leavesStoredPathUntouched', () => {
      seedTrail();
      popFromBreadcrumbPath('zzz');
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({
        parentPath: ['id1::url1', 'id2::url2', 'id3::url3'],
        currentTrainingId: 'id4',
      });
    });

    it('popFromBreadcrumbPath_emptyPath_writesNothing', () => {
      popFromBreadcrumbPath('id1');
      expect(read(CURRENT_BREADCRUMB_PATH)).toBeUndefined();
    });

    it('popFromBreadcrumbPath_loIdOnlyInsideLaterItem_doesNotTreatAsMatch', () => {
      seed(CURRENT_BREADCRUMB_PATH, {
        parentPath: ['target::u', 'other::target-ish'],
        currentTrainingId: 'x',
      });
      popFromBreadcrumbPath('target');
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({
        parentPath: [],
        currentTrainingId: 'target',
      });
    });

    it('popFromBreadcrumbPath_repeatedLoId_stopsAtFirstMatchFromEnd', () => {
      seed(CURRENT_BREADCRUMB_PATH, {
        parentPath: ['id1::u', 'id2::a', 'id2::b'],
        currentTrainingId: 'x',
      });
      popFromBreadcrumbPath('id2');
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({
        parentPath: ['id1::u', 'id2::a'],
        currentTrainingId: 'id2',
      });
    });

    it('popFromBreadcrumbPath_matchesByPrefix_usesStartsWithOnItem', () => {
      seed(CURRENT_BREADCRUMB_PATH, {
        parentPath: ['course:12::u', 'course:1::u'],
        currentTrainingId: 'x',
      });
      popFromBreadcrumbPath('course:12');
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({
        parentPath: [],
        currentTrainingId: 'course:12',
      });
    });
  });

  describe('clearBreadcrumbPathDetails', () => {
    it('clearBreadcrumbPathDetails_differentTrainingId_archivesCurrentAndResetsTrail', () => {
      const current = { parentPath: ['a::x', 'b::y'], currentTrainingId: 'b' };
      seed(CURRENT_BREADCRUMB_PATH, current);
      clearBreadcrumbPathDetails('newId');
      expect(read(PREVIOUS_BREADCRUMB_PATH)).toEqual(current);
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({ parentPath: [], currentTrainingId: 'newId' });
    });

    it('clearBreadcrumbPathDetails_sameTrainingId_writesNothing', () => {
      const current = { parentPath: ['a::x'], currentTrainingId: 'a' };
      seed(CURRENT_BREADCRUMB_PATH, current);
      clearBreadcrumbPathDetails('a');
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual(current);
      expect(read(PREVIOUS_BREADCRUMB_PATH)).toBeUndefined();
    });

    it('clearBreadcrumbPathDetails_noCurrentTrainingId_writesNothing', () => {
      clearBreadcrumbPathDetails('newId');
      expect(read(CURRENT_BREADCRUMB_PATH)).toBeUndefined();
      expect(read(PREVIOUS_BREADCRUMB_PATH)).toBeUndefined();
    });

    it('clearBreadcrumbPathDetails_storedTrailWithEmptyId_writesNothing', () => {
      seed(CURRENT_BREADCRUMB_PATH, { parentPath: ['a::x'], currentTrainingId: '' });
      clearBreadcrumbPathDetails('newId');
      expect(read(PREVIOUS_BREADCRUMB_PATH)).toBeUndefined();
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({ parentPath: ['a::x'], currentTrainingId: '' });
    });
  });

  describe('restorePreviousBreadcrumbPath', () => {
    it('restorePreviousBreadcrumbPath_previousStored_promotesToCurrentAndRemovesPrevious', () => {
      const previous = { parentPath: ['p::x'], currentTrainingId: 'p' };
      seed(CURRENT_BREADCRUMB_PATH, { parentPath: [], currentTrainingId: 'new' });
      seed(PREVIOUS_BREADCRUMB_PATH, previous);
      restorePreviousBreadcrumbPath();
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual(previous);
      expect(read(PREVIOUS_BREADCRUMB_PATH)).toBeUndefined();
    });

    it('clear_thenRestore_roundTripsOriginalTrail', () => {
      const original = { parentPath: ['a::x', 'b::y'], currentTrainingId: 'b' };
      seed(CURRENT_BREADCRUMB_PATH, original);
      clearBreadcrumbPathDetails('other');
      restorePreviousBreadcrumbPath();
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual(original);
      expect(read(PREVIOUS_BREADCRUMB_PATH)).toBeUndefined();
    });

    // getBreadcrumbPath always returns a truthy default, so the `if (previous)` guard never
    // short-circuits: with nothing saved, the current trail is overwritten with the empty default.
    it('restorePreviousBreadcrumbPath_noPrevious_resetsCurrentToEmptyDefault', () => {
      seed(CURRENT_BREADCRUMB_PATH, { parentPath: ['a::x'], currentTrainingId: 'a' });
      restorePreviousBreadcrumbPath();
      expect(read(CURRENT_BREADCRUMB_PATH)).toEqual({ parentPath: [], currentTrainingId: '' });
    });
  });
});
