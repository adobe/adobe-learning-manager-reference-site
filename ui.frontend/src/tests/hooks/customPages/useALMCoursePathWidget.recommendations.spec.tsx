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
/**
 * Gap-closing specs for useCoursePathWidget: recommendation-type switch (ADMIN/TRENDING/AOI),
 * AOI consolidated vs multi_skill_interest, DISCOVERY/RECOMMENDATIONS_STRIP recommendationConfig,
 * CPENEW vs prlCriteria filter fork, hideList for recommendation widgets, updateLearningObject.
 */
jest.mock('@utils/global', () => ({
  getALMConfig: () => ({ primeApiURL: 'https://api.test' }),
  getALMAccount: jest.fn(),
}));
jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { get: jest.fn(), post: jest.fn(), delete: jest.fn(), ajax: jest.fn() },
}));
jest.mock('@utils/lo-utils', () => ({ enrollTraining: jest.fn(), getTraining: jest.fn() }));
jest.mock('@utils/translationService', () => ({ GetTranslation: jest.fn() }));
jest.mock('@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper', () => ({
  getItemIndexFromList: jest.fn(),
  getMaxItemsToFetchForWidget: jest.fn(),
  getPageLimitForWidget: jest.fn(),
  updateLOBookmark: jest.fn(),
}));
jest.mock('@common/APIService', () => ({
  __esModule: true,
  default: {
    getCoursePathWidgetTrainings: jest.fn(),
    getCoursePathWidgetRecommendations: jest.fn(),
    registerServiceInstance: jest.fn(),
  },
}));
jest.mock('@utils/widgets/utils', () => ({
  calculatePaginationState: jest.fn(),
  isPrimeLearningObject: jest.fn(),
}));

import { act } from '@testing-library/react';
import { useCoursePathWidget } from '@hooks/customPages/useALMCoursePathWidget';
import { getALMAccount } from '@utils/global';
import { getTraining } from '@utils/lo-utils';
import {
  getItemIndexFromList,
  getMaxItemsToFetchForWidget,
  getPageLimitForWidget,
} from '@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper';
import APIServiceInstance from '@common/APIService';
import { calculatePaginationState } from '@utils/widgets/utils';
import { WidgetType } from '@utils/widgets/common';
import { DEFUALT_LO_INCLUDE } from '@common/ALMCustomHooks';
import { SORT_A_TO_Z_PARAM, SORT_MOST_RECOMMENDED_PARAM } from '@utils/constants';
import { renderHook } from '../channels/renderHookHelper';

const getReco = APIServiceInstance.getCoursePathWidgetRecommendations as jest.Mock;
const getTrainings = APIServiceInstance.getCoursePathWidgetTrainings as jest.Mock;

const PAGINATION = { cursor: null, offset: null, pageLimit: 10, page: 0 };

async function fetchWith(widget: any) {
  let hook: any;
  await act(async () => {
    hook = renderHook(() => useCoursePathWidget(widget), { initialProps: undefined });
  });
  await act(async () => {
    await hook.result.current.fetchMore();
  });
  return hook;
}

describe('useCoursePathWidget recommendations', () => {
  beforeEach(() => {
    (getPageLimitForWidget as jest.Mock).mockReturnValue(10);
    (getMaxItemsToFetchForWidget as jest.Mock).mockReturnValue(100);
    (calculatePaginationState as jest.Mock).mockReturnValue({
      totalFetched: 10,
      fetchedAll: false,
      currentCursor: null,
      currentOffset: null,
      cursorBased: false,
    });
    (getItemIndexFromList as jest.Mock).mockImplementation((list: any[], id: string) =>
      list.findIndex(i => i.id === id)
    );
    (getALMAccount as jest.Mock).mockResolvedValue({ recommendationAccountType: 'CPE' });
    getReco.mockResolvedValue({ trainings: [{ id: 'r1' }], next: '' });
    getTrainings.mockResolvedValue({ trainings: [{ id: 't1' }], next: '' });
  });

  describe('recommendation-type switch', () => {
    it.each([
      [WidgetType.ADMIN_RECO, 'announcement'],
      [WidgetType.TRENDING_RECO, 'peer_group'],
    ])('fetchMore_%s_requestsRecommendationsWithMappedType', async (widgetRef, recommendationType) => {
      const hook = await fetchWith({ widgetRef, attributes: {} });

      expect(getReco).toHaveBeenCalledTimes(1);
      expect(getReco).toHaveBeenCalledWith(
        { recommendationType, sort: SORT_MOST_RECOMMENDED_PARAM },
        PAGINATION
      );
      expect(getTrainings).not.toHaveBeenCalled();
      expect(hook.result.current.items).toEqual([{ id: 'r1' }]);
    });

    it('fetchMore_aoiWithoutView_usesConsolidatedSkillInterestWithoutStrip', async () => {
      await fetchWith({ widgetRef: WidgetType.AOI_RECO, attributes: {} });

      expect(getReco).toHaveBeenCalledWith(
        { recommendationType: 'skill_interest', sort: SORT_MOST_RECOMMENDED_PARAM },
        PAGINATION
      );
      expect(Object.keys(getReco.mock.calls[0][0])).not.toContain('strip');
    });

    it('fetchMore_aoiConsolidatedView_usesSkillInterestWithoutStrip', async () => {
      await fetchWith({
        widgetRef: WidgetType.AOI_RECO,
        attributes: { view: 'consolidated', stripNum: 4 },
      });

      expect(getReco).toHaveBeenCalledWith(
        { recommendationType: 'skill_interest', sort: SORT_MOST_RECOMMENDED_PARAM },
        PAGINATION
      );
      expect(Object.keys(getReco.mock.calls[0][0])).not.toContain('strip');
    });

    it('fetchMore_aoiMultiSkillView_usesMultiSkillInterestWithStripNumber', async () => {
      await fetchWith({
        widgetRef: WidgetType.AOI_RECO,
        attributes: { view: 'multi_skill', stripNum: 3 },
      });

      expect(getReco).toHaveBeenCalledWith(
        { recommendationType: 'multi_skill_interest', sort: SORT_MOST_RECOMMENDED_PARAM, strip: 3 },
        PAGINATION
      );
    });

    it('fetchMore_aoiMultiSkillViewWithoutStripNumber_defaultsStripToOne', async () => {
      await fetchWith({ widgetRef: WidgetType.AOI_RECO, attributes: { view: 'multi_skill' } });

      expect(getReco).toHaveBeenCalledWith(
        { recommendationType: 'multi_skill_interest', sort: SORT_MOST_RECOMMENDED_PARAM, strip: 1 },
        PAGINATION
      );
    });

    it('fetchMore_recommendationApiRejects_marksCallFailedAndFetchedAll', async () => {
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
      getReco.mockRejectedValue(new Error('boom'));

      const hook = await fetchWith({ widgetRef: WidgetType.ADMIN_RECO, attributes: {} });

      expect(hook.result.current.callFailed).toBe(true);
      expect(hook.result.current.fetchedAll).toBe(true);
      expect(hook.result.current.hideList).toBe(true);
      expect(hook.result.current.fetchingData).toBe(false);
      logSpy.mockRestore();
    });

    it('fetchMore_bookmarksWidget_requestsBookmarkedTrainingsSortedAToZ', async () => {
      await fetchWith({ widgetRef: WidgetType.BOOKMARKS, attributes: { source: 'catalog' } });

      expect(getReco).not.toHaveBeenCalled();
      expect(getTrainings).toHaveBeenCalledWith(
        expect.objectContaining({ bookmarks: true, sort: SORT_A_TO_Z_PARAM }),
        PAGINATION
      );
    });
  });

  describe('hideList on empty response', () => {
    it.each([
      [WidgetType.ADMIN_RECO, true],
      [WidgetType.AOI_RECO, true],
      [WidgetType.RECOMMENDATIONS_STRIP, true],
      [WidgetType.TRENDING_RECO, false],
      [WidgetType.DISCOVERY_RECO, false],
      [WidgetType.MYLEARNING, false],
    ])('fetchMore_emptyFirstPageFor_%s_hideListIs_%s', async (widgetRef, hideList) => {
      getReco.mockResolvedValue({ trainings: [], next: '' });
      getTrainings.mockResolvedValue({ trainings: [], next: '' });

      const hook = await fetchWith({ widgetRef, attributes: {} });

      expect(hook.result.current.hideList).toBe(hideList);
      expect(hook.result.current.fetchedAll).toBe(true);
      expect(hook.result.current.firstFetchDone).toBe(true);
    });
  });

  describe('hideList with existing items', () => {
    it('fetchMore_emptyLaterPageForAdminReco_keepsListVisibleWhenItemsAlreadyLoaded', async () => {
      const hook = await fetchWith({ widgetRef: WidgetType.ADMIN_RECO, attributes: {} });
      expect(hook.result.current.items).toEqual([{ id: 'r1' }]);
      getReco.mockResolvedValue({ trainings: [], next: '' });

      await act(async () => {
        await hook.result.current.fetchMore();
      });

      expect(hook.result.current.fetchedAll).toBe(true);
      expect(hook.result.current.hideList).toBe(false);
      expect(hook.result.current.items).toEqual([{ id: 'r1' }]);
    });
  });

  describe('discovery / recommendations-strip filters', () => {
    const recommendationConfig = {
      products: [
        { name: 'Photoshop', levels: ['Beginner'], extra: 'dropped' },
        { name: 'Illustrator', levels: ['Advanced', 'Expert'] },
      ],
      roles: [{ name: 'Designer', levels: ['Intermediate'], extra: 'dropped' }],
      skills: [{ name: 'Color' }, { name: 'Layout' }],
    };
    const baseExpected = {
      source: 'catalog',
      learnerState: ['notenrolled'],
      sort: SORT_MOST_RECOMMENDED_PARAM,
      subLOsLang: false,
      externalCertifications: false,
      enrollmentType: ['SELF_ENROLL', 'AUTO_ENROLL'],
    };

    it.each([[WidgetType.DISCOVERY_RECO], [WidgetType.RECOMMENDATIONS_STRIP]])(
      'fetchMore_%s_nonCpeNewAccount_sendsMappedConfigAndEnforcedFields',
      async widgetRef => {
        await fetchWith({
          widgetRef,
          attributes: { source: 'catalog', recommendationConfig },
        });

        expect(getReco).not.toHaveBeenCalled();
        expect(getTrainings).toHaveBeenCalledWith(
          {
            ...baseExpected,
            recommendationConfig: {
              products: [
                { name: 'Photoshop', levels: ['Beginner'] },
                { name: 'Illustrator', levels: ['Advanced', 'Expert'] },
              ],
              roles: [{ name: 'Designer', levels: ['Intermediate'] }],
              skills: ['Color', 'Layout'],
            },
            include: 'instances,instances.loResources.resources',
            enforcedFieldsLO: 'products,roles,extensionOverrides,effectivenessData',
            excludeIgnoredRecommendations: true,
          },
          PAGINATION
        );
        expect(Object.keys(getTrainings.mock.calls[0][0].recommendationConfig).sort()).toEqual([
          'products',
          'roles',
          'skills',
        ]);
      }
    );

    it('fetchMore_discoveryWithEmptyConfigLists_sendsEmptyRecommendationConfig', async () => {
      await fetchWith({
        widgetRef: WidgetType.DISCOVERY_RECO,
        attributes: {
          source: 'catalog',
          recommendationConfig: { products: [], roles: [], skills: [] },
        },
      });

      expect(getTrainings.mock.calls[0][0].recommendationConfig).toStrictEqual({});
    });

    it('fetchMore_discoveryWithoutConfig_sendsEmptyRecommendationConfig', async () => {
      await fetchWith({ widgetRef: WidgetType.DISCOVERY_RECO, attributes: { source: 'catalog' } });

      expect(getTrainings.mock.calls[0][0].recommendationConfig).toStrictEqual({});
    });

    it('fetchMore_discoveryOnlySkills_sendsOnlySkillNames', async () => {
      await fetchWith({
        widgetRef: WidgetType.DISCOVERY_RECO,
        attributes: { source: 'catalog', recommendationConfig: { skills: [{ name: 'Color' }] } },
      });

      expect(getTrainings.mock.calls[0][0].recommendationConfig).toStrictEqual({
        skills: ['Color'],
      });
    });

    it('fetchMore_discoveryOnlyRoles_sendsOnlyMappedRoles', async () => {
      await fetchWith({
        widgetRef: WidgetType.DISCOVERY_RECO,
        attributes: {
          source: 'catalog',
          recommendationConfig: { roles: [{ name: 'Designer', levels: ['L1'], x: 1 }] },
        },
      });

      expect(getTrainings.mock.calls[0][0].recommendationConfig).toStrictEqual({
        roles: [{ name: 'Designer', levels: ['L1'] }],
      });
    });

    it('fetchMore_discoveryCpeNewAccountWithoutPrl_restrictsLoTypesAndSkipsEnforcedFields', async () => {
      (getALMAccount as jest.Mock).mockResolvedValue({
        recommendationAccountType: 'CPENEW',
        prlCriteria: { enabled: false },
      });

      await fetchWith({ widgetRef: WidgetType.DISCOVERY_RECO, attributes: { source: 'catalog' } });

      const filters = getTrainings.mock.calls[0][0];
      expect(filters.loTypes).toEqual(['course', 'learningProgram', 'certification']);
      expect(filters.include).toBe(
        'instances,instances.loResources.resources,skills.skillLevel.skill'
      );
      expect(Object.keys(filters)).not.toContain('enforcedFieldsLO');
      expect(Object.keys(filters)).not.toContain('excludeIgnoredRecommendations');
    });

    it('fetchMore_discoveryCpeNewAccountWithoutPrlCriteriaObject_restrictsLoTypes', async () => {
      (getALMAccount as jest.Mock).mockResolvedValue({ recommendationAccountType: 'CPENEW' });

      await fetchWith({ widgetRef: WidgetType.DISCOVERY_RECO, attributes: { source: 'catalog' } });

      expect(getTrainings.mock.calls[0][0].loTypes).toEqual([
        'course',
        'learningProgram',
        'certification',
      ]);
    });

    it('fetchMore_discoveryCpeNewAccountWithPrlEnabled_usesEnforcedFields', async () => {
      (getALMAccount as jest.Mock).mockResolvedValue({
        recommendationAccountType: 'CPENEW',
        prlCriteria: { enabled: true },
      });

      await fetchWith({ widgetRef: WidgetType.DISCOVERY_RECO, attributes: { source: 'catalog' } });

      const filters = getTrainings.mock.calls[0][0];
      expect(filters.enforcedFieldsLO).toBe('products,roles,extensionOverrides,effectivenessData');
      expect(filters.excludeIgnoredRecommendations).toBe(true);
      expect(filters.loTypes).toBeUndefined();
      expect(filters.include).toBe('instances,instances.loResources.resources');
    });

    it('fetchMore_discoveryNonCpeNewAccountWithPrlDisabled_usesEnforcedFields', async () => {
      (getALMAccount as jest.Mock).mockResolvedValue({
        recommendationAccountType: 'CPE',
        prlCriteria: { enabled: false },
      });

      await fetchWith({ widgetRef: WidgetType.DISCOVERY_RECO, attributes: { source: 'catalog' } });

      expect(getTrainings.mock.calls[0][0].excludeIgnoredRecommendations).toBe(true);
    });

    it('fetchMore_nonDiscoveryWidget_doesNotLoadAccount', async () => {
      await fetchWith({ widgetRef: WidgetType.MYLEARNING, attributes: { source: 'catalog' } });

      expect(getALMAccount).not.toHaveBeenCalled();
    });
  });

  describe('updateLearningObject', () => {
    it('updateLearningObject_success_replacesMatchingItemInStateAndReturnsFresh', async () => {
      getTrainings.mockResolvedValue({ trainings: [{ id: 'a' }, { id: 'b' }], next: '' });
      const fresh = { id: 'b', fresh: true };
      (getTraining as jest.Mock).mockResolvedValue(fresh);
      const hook = await fetchWith({ widgetRef: WidgetType.MYLEARNING, attributes: {} });

      let returned: any;
      await act(async () => {
        returned = await hook.result.current.updateLearningObject('b');
      });

      expect(getTraining).toHaveBeenCalledWith('b', DEFUALT_LO_INCLUDE);
      expect(returned).toBe(fresh);
      expect(hook.result.current.items).toEqual([{ id: 'a' }, fresh]);
    });

    it('enrollmentHandler_success_refreshesLearningObjectInState', async () => {
      getTrainings.mockResolvedValue({ trainings: [{ id: 'a' }], next: '' });
      const fresh = { id: 'a', enrolled: true };
      (getTraining as jest.Mock).mockResolvedValue(fresh);
      const hook = await fetchWith({ widgetRef: WidgetType.MYLEARNING, attributes: {} });

      await act(async () => {
        await hook.result.current.enrollmentHandler('a', 'inst');
      });

      expect(hook.result.current.items).toEqual([fresh]);
    });
  });
});
