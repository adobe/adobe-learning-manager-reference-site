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
const mockConfigHolder: { config: any } = { config: undefined };

jest.mock('@utils/global', () => ({
  getALMConfig: () => mockConfigHolder.config,
  GetPrimeEmitEventLinks: () => 'emit-links-target',
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string, flag?: boolean) => (flag ? `T:${key}!` : `T:${key}`),
}));

jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  GetAllCatalogGroupFilterLink: () => '/catalog-all-groups',
  GetCatalogPageLink: () => '/catalog',
  GetMyLearningPageLink: () => '/my-learning',
  SendMessageToParent: jest.fn(),
}));

import {
  getEmptyActionCardDetails,
  getItemIndexFromList,
  getMaxItemsToFetchForWidget,
  getPageLimitForWidget,
  isAnnouncementRecoUGWLinkEnable,
  isAOIOrTrending_lxpv,
  sendSkipLinksEvent,
  shouldShuffleResults,
  showActionElement,
  showAddToMyLearning,
  showAuthorInfo,
  showDontRecommend,
  showEffectivenessIndex,
  showNavIcons,
  showPRLInfo,
  showProgressBar,
  showRating,
  showRecommendedReason,
  showSkills,
  shuffleResults,
  updateLOBookmark,
} from '@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper';
import { SendMessageToParent } from '@utils/widgets/base/EventHandlingBase';
import { WidgetTypeNew } from '@utils/widgets/common';

const w = (type?: WidgetTypeNew, extra: Record<string, any> = {}): any => ({ type, ...extra });

describe('ALMPrimeStrip.helper functions', () => {
  beforeEach(() => {
    mockConfigHolder.config = undefined;
  });

  describe('showProgressBar', () => {
    it('showProgressBar_loWithEnrollment_returnsTrue', () => {
      expect(showProgressBar({ enrollment: { id: 'e1' } } as any)).toBe(true);
    });
    it('showProgressBar_loWithoutEnrollment_returnsFalse', () => {
      expect(showProgressBar({ enrollment: undefined } as any)).toBe(false);
      expect(showProgressBar({ enrollment: null } as any)).toBe(false);
    });
  });

  describe('showDontRecommend', () => {
    const acct = (type: string, enabled: boolean): any => ({
      recommendationAccountType: type,
      prlCriteria: { enabled },
    });

    it.each([
      ['MYLEARNING', WidgetTypeNew.MYLEARNING],
      ['BOOKMARKS', WidgetTypeNew.BOOKMARKS],
      ['ADMIN_RECO', WidgetTypeNew.ADMIN_RECO],
      ['VIRTUAL_COACH', WidgetTypeNew.VIRTUAL_COACH],
    ])('showDontRecommend_%s_returnsFalseEvenWhenPrlEnabled', (_n, type) => {
      expect(showDontRecommend(w(type), acct('OTHER', true))).toBe(false);
    });

    it.each(['CPENEW', 'CPE', 'LMS'])(
      'showDontRecommend_accountType%s_prlDisabled_returnsFalse',
      accountType => {
        expect(showDontRecommend(w(WidgetTypeNew.AOI_RECO), acct(accountType, false))).toBe(false);
      }
    );

    it.each(['CPENEW', 'CPE', 'LMS'])(
      'showDontRecommend_accountType%s_prlEnabled_returnsTrue',
      accountType => {
        expect(showDontRecommend(w(WidgetTypeNew.AOI_RECO), acct(accountType, true))).toBe(true);
      }
    );

    it('showDontRecommend_unlistedAccountType_prlDisabled_returnsTrue', () => {
      expect(showDontRecommend(w(WidgetTypeNew.TRENDING_RECO), acct('OTHER', false))).toBe(true);
    });
  });

  describe('showSkills', () => {
    it.each([
      ['MYLEARNING', WidgetTypeNew.MYLEARNING],
      ['BOOKMARKS', WidgetTypeNew.BOOKMARKS],
      ['ADMIN_RECO', WidgetTypeNew.ADMIN_RECO],
      ['DISCOVERY_RECO', WidgetTypeNew.DISCOVERY_RECO],
      ['AOI_RECO', WidgetTypeNew.AOI_RECO],
      ['TRENDING_RECO', WidgetTypeNew.TRENDING_RECO],
      ['PERSONALIZED_PATH_STRIP', WidgetTypeNew.PERSONALIZED_PATH_STRIP],
    ])('showSkills_type%s_returnsTrue', (_n, type) => {
      expect(showSkills(w(type))).toBe(true);
    });

    it.each([
      ['COURSES_AND_PATHS', 'com.adobe.captivateprime.courses.and.paths'],
      ['MYLEARNING', 'com.adobe.captivateprime.lostrip.mylearning'],
      ['BOOKMARKS', 'com.adobe.captivateprime.lostrip.mybookmarks'],
    ])('showSkills_widgetRef%s_returnsTrueEvenForUnlistedType', (_n, widgetRef) => {
      expect(showSkills(w(WidgetTypeNew.CATALOG_BROWSER, { widgetRef }))).toBe(true);
    });

    it.each([
      ['CATALOG_BROWSER', WidgetTypeNew.CATALOG_BROWSER],
      ['RECOMMENDATIONS_STRIP', WidgetTypeNew.RECOMMENDATIONS_STRIP],
      ['VIRTUAL_COACH', WidgetTypeNew.VIRTUAL_COACH],
      ['COMPLIANCE', WidgetTypeNew.COMPLIANCE],
    ])('showSkills_type%s_withUnrelatedWidgetRef_returnsFalse', (_n, type) => {
      expect(showSkills(w(type, { widgetRef: 'com.adobe.captivateprime.compliance' }))).toBe(false);
    });
  });

  describe('showPRLInfo', () => {
    it.each([
      WidgetTypeNew.RECOMMENDATIONS,
      WidgetTypeNew.RECOMMENDATIONS_STRIP,
      WidgetTypeNew.DISCOVERY_RECO,
    ])('showPRLInfo_prlType%s_returnsTrue', type => {
      expect(showPRLInfo(w(type))).toBe(true);
    });
    it.each([WidgetTypeNew.MYLEARNING, WidgetTypeNew.ADMIN_RECO, WidgetTypeNew.AOI_RECO])(
      'showPRLInfo_nonPrlType%s_returnsFalse',
      type => {
        expect(showPRLInfo(w(type))).toBe(false);
      }
    );
  });

  describe('showRating', () => {
    it('showRating_course_accountShowsRating_returnsTrue', () => {
      expect(showRating({ loType: 'course' } as any, { showRating: true } as any)).toBe(true);
    });
    it('showRating_learningProgram_accountShowsRating_returnsTrue', () => {
      expect(showRating({ loType: 'learningProgram' } as any, { showRating: true } as any)).toBe(
        true
      );
    });
    it('showRating_otherLoType_returnsFalse', () => {
      expect(showRating({ loType: 'jobAid' } as any, { showRating: true } as any)).toBe(false);
      expect(showRating({ loType: 'certification' } as any, { showRating: true } as any)).toBe(
        false
      );
    });
    it('showRating_courseButAccountHidesRating_returnsFalse', () => {
      expect(showRating({ loType: 'course' } as any, { showRating: false } as any)).toBe(false);
      expect(showRating({ loType: 'learningProgram' } as any, { showRating: false } as any)).toBe(
        false
      );
    });
  });

  describe('showEffectivenessIndex', () => {
    it('showEffectivenessIndex_enabledAndIndexPresent_returnsTrue', () => {
      expect(
        showEffectivenessIndex({ effectivenessIndex: 80 } as any, { showEffectiveness: true } as any)
      ).toBe(true);
    });
    it('showEffectivenessIndex_zeroIndex_stillReturnsTrue', () => {
      expect(
        showEffectivenessIndex({ effectivenessIndex: 0 } as any, { showEffectiveness: true } as any)
      ).toBe(true);
    });
    it('showEffectivenessIndex_undefinedOrNullIndex_returnsFalse', () => {
      expect(
        showEffectivenessIndex(
          { effectivenessIndex: undefined } as any,
          { showEffectiveness: true } as any
        )
      ).toBe(false);
      expect(
        showEffectivenessIndex({ effectivenessIndex: null } as any, { showEffectiveness: true } as any)
      ).toBe(false);
    });
    it('showEffectivenessIndex_accountDisabled_returnsFalse', () => {
      expect(
        showEffectivenessIndex({ effectivenessIndex: 80 } as any, { showEffectiveness: false } as any)
      ).toBe(false);
    });
  });

  describe('showRecommendedReason', () => {
    it.each([WidgetTypeNew.ADMIN_RECO, WidgetTypeNew.AOI_RECO, WidgetTypeNew.TRENDING_RECO])(
      'showRecommendedReason_recoType%s_returnsTrue',
      type => {
        expect(showRecommendedReason(w(type), {} as any)).toBe(true);
      }
    );
    it.each([WidgetTypeNew.MYLEARNING, WidgetTypeNew.DISCOVERY_RECO, WidgetTypeNew.BOOKMARKS])(
      'showRecommendedReason_otherType%s_returnsFalse',
      type => {
        expect(showRecommendedReason(w(type), {} as any)).toBe(false);
      }
    );
  });

  describe('showAuthorInfo', () => {
    it('showAuthorInfo_hasAuthors_returnsTrue', () => {
      expect(showAuthorInfo({ authorNames: ['A'] } as any)).toBe(true);
    });
    it('showAuthorInfo_emptyOrMissingAuthors_returnsFalse', () => {
      expect(showAuthorInfo({ authorNames: [] } as any)).toBe(false);
      expect(showAuthorInfo({} as any)).toBe(false);
    });
  });

  describe('isAnnouncementRecoUGWLinkEnable', () => {
    const acct = (groups: boolean): any => ({ filterPanelSetting: { groups } });
    it('isAnnouncementRecoUGWLinkEnable_flagAndGroups_returnsTrue', () => {
      expect(
        isAnnouncementRecoUGWLinkEnable(
          w(undefined, { attributes: { enableAnnouncementRecoUGWLink: true } }),
          acct(true)
        )
      ).toBe(true);
    });
    it('isAnnouncementRecoUGWLinkEnable_flagButNoGroups_returnsFalse', () => {
      expect(
        isAnnouncementRecoUGWLinkEnable(
          w(undefined, { attributes: { enableAnnouncementRecoUGWLink: true } }),
          acct(false)
        )
      ).toBe(false);
    });
    it('isAnnouncementRecoUGWLinkEnable_groupsButNoFlag_returnsFalse', () => {
      expect(
        isAnnouncementRecoUGWLinkEnable(
          w(undefined, { attributes: { enableAnnouncementRecoUGWLink: false } }),
          acct(true)
        )
      ).toBe(false);
      expect(isAnnouncementRecoUGWLinkEnable(w(undefined, {}), acct(true))).toBe(false);
    });
  });

  describe('getEmptyActionCardDetails', () => {
    const catalog = {
      actionLink: '/catalog',
      actionText: 'T:go.to.catalog!',
      actionHelpText: 'T:go.to.catalog.help.text',
      actionLinkHeading: 'T:alm.keep.going',
    };
    const myLearning = {
      actionLink: '/my-learning?myLearning=true&selectedSortOption=dueDate',
      actionText: 'T:go.to.myLearningList!',
      actionHelpText: 'T:go.to.myLearningList.help.text',
      actionLinkHeading: 'T:alm.start.learning',
    };

    it('getEmptyActionCardDetails_myLearningWithItems_pointsToMyLearning', () => {
      expect(getEmptyActionCardDetails(w(WidgetTypeNew.MYLEARNING), [{}] as any)).toEqual(
        myLearning
      );
    });
    it('getEmptyActionCardDetails_myLearningEmpty_pointsToCatalog', () => {
      expect(getEmptyActionCardDetails(w(WidgetTypeNew.MYLEARNING), [])).toEqual(catalog);
      expect(getEmptyActionCardDetails(w(WidgetTypeNew.MYLEARNING), [], true)).toEqual(catalog);
    });
    it.each([WidgetTypeNew.TRENDING_RECO, WidgetTypeNew.DISCOVERY_RECO])(
      'getEmptyActionCardDetails_type%s_secondRow_pointsToMyLearning',
      type => {
        expect(getEmptyActionCardDetails(w(type), [{}] as any, true)).toEqual(myLearning);
      }
    );
    it.each([WidgetTypeNew.TRENDING_RECO, WidgetTypeNew.DISCOVERY_RECO])(
      'getEmptyActionCardDetails_type%s_firstRow_pointsToCatalogEvenWithItems',
      type => {
        expect(getEmptyActionCardDetails(w(type), [{}] as any)).toEqual(catalog);
        expect(getEmptyActionCardDetails(w(type), [{}] as any, false)).toEqual(catalog);
      }
    );
    it('getEmptyActionCardDetails_adminRecoWithUgwFlag_usesAllGroupsCatalogLink', () => {
      expect(
        getEmptyActionCardDetails(
          w(WidgetTypeNew.ADMIN_RECO, { attributes: { enableAnnouncementRecoUGWLink: true } }),
          [{}] as any,
          true
        )
      ).toEqual({ ...catalog, actionLink: '/catalog-all-groups' });
    });
    it('getEmptyActionCardDetails_adminRecoWithoutUgwFlag_usesPlainCatalogLink', () => {
      expect(
        getEmptyActionCardDetails(
          w(WidgetTypeNew.ADMIN_RECO, { attributes: { enableAnnouncementRecoUGWLink: false } }),
          []
        )
      ).toEqual(catalog);
      expect(getEmptyActionCardDetails(w(WidgetTypeNew.ADMIN_RECO), [])).toEqual(catalog);
    });
    it('getEmptyActionCardDetails_otherTypeIgnoresUgwFlagAndItems_pointsToCatalog', () => {
      expect(
        getEmptyActionCardDetails(
          w(WidgetTypeNew.BOOKMARKS, { attributes: { enableAnnouncementRecoUGWLink: true } }),
          [{}] as any,
          true
        )
      ).toEqual(catalog);
    });
  });

  describe('showActionElement', () => {
    const acct = (enabled?: boolean): any => ({ prlCriteria: { enabled } });

    it('showActionElement_defaultWidget_returnsCardPropertyValue', () => {
      mockConfigHolder.config = { _cardProperties: { showActionElement: true } };
      expect(showActionElement(w(WidgetTypeNew.MYLEARNING), acct())).toBe(true);
      mockConfigHolder.config = { _cardProperties: { showActionElement: false } };
      expect(showActionElement(w(WidgetTypeNew.MYLEARNING), acct())).toBe(false);
    });
    it('showActionElement_noConfig_returnsUndefined', () => {
      expect(showActionElement(w(WidgetTypeNew.MYLEARNING), acct())).toBeUndefined();
    });
    it('showActionElement_disableLinks_returnsFalse', () => {
      mockConfigHolder.config = { _cardProperties: { showActionElement: true } };
      expect(
        showActionElement(w(WidgetTypeNew.MYLEARNING, { attributes: { disableLinks: true } }), acct())
      ).toBe(false);
    });
    it('showActionElement_recoStripWithPrlEnabled_returnsFalse', () => {
      mockConfigHolder.config = { _cardProperties: { showActionElement: true } };
      expect(showActionElement(w(WidgetTypeNew.RECOMMENDATIONS_STRIP), acct(true))).toBe(false);
    });
    it('showActionElement_recoStripWithPrlDisabledOrMissing_returnsCardPropertyValue', () => {
      mockConfigHolder.config = { _cardProperties: { showActionElement: true } };
      expect(showActionElement(w(WidgetTypeNew.RECOMMENDATIONS_STRIP), acct(false))).toBe(true);
      expect(showActionElement(w(WidgetTypeNew.RECOMMENDATIONS_STRIP), {} as any)).toBe(true);
    });
    it('showActionElement_prlEnabledOnOtherType_doesNotSuppress', () => {
      mockConfigHolder.config = { _cardProperties: { showActionElement: true } };
      expect(showActionElement(w(WidgetTypeNew.TRENDING_RECO), acct(true))).toBe(true);
    });
    it.each([
      WidgetTypeNew.ADMIN_RECO,
      WidgetTypeNew.BOOKMARKS,
      WidgetTypeNew.CATALOG_BROWSER,
      WidgetTypeNew.AOI_RECO,
      WidgetTypeNew.VIRTUAL_COACH,
      WidgetTypeNew.PERSONALIZED_PATH_STRIP,
    ])('showActionElement_suppressedType%s_returnsFalse', type => {
      mockConfigHolder.config = { _cardProperties: { showActionElement: true } };
      expect(showActionElement(w(type), acct())).toBe(false);
    });
  });

  describe('showAddToMyLearning / showNavIcons', () => {
    it('showAddToMyLearning_virtualCoach_returnsFalse_otherReturnsTrue', () => {
      expect(showAddToMyLearning(w(WidgetTypeNew.VIRTUAL_COACH))).toBe(false);
      expect(showAddToMyLearning(w(WidgetTypeNew.MYLEARNING))).toBe(true);
    });
    it('showNavIcons_virtualCoachOnMobile_returnsFalse', () => {
      expect(showNavIcons(w(WidgetTypeNew.VIRTUAL_COACH), true)).toBe(false);
    });
    it('showNavIcons_virtualCoachOnDesktopOrOtherType_returnsTrue', () => {
      expect(showNavIcons(w(WidgetTypeNew.VIRTUAL_COACH), false)).toBe(true);
      expect(showNavIcons(w(WidgetTypeNew.VIRTUAL_COACH))).toBe(true);
      expect(showNavIcons(w(WidgetTypeNew.MYLEARNING), true)).toBe(true);
    });
  });

  describe('getMaxItemsToFetchForWidget / getPageLimitForWidget', () => {
    it.each([WidgetTypeNew.RECOMMENDATIONS_STRIP, WidgetTypeNew.DISCOVERY_RECO])(
      'getMaxItemsToFetchForWidget_type%s_returns15AndPageLimit5',
      type => {
        expect(getMaxItemsToFetchForWidget(w(type))).toBe(15);
        expect(getPageLimitForWidget(w(type))).toBe(5);
      }
    );
    it.each([WidgetTypeNew.MYLEARNING, WidgetTypeNew.AOI_RECO])(
      'getMaxItemsToFetchForWidget_type%s_returnsUndefinedAndPageLimit10',
      type => {
        expect(getMaxItemsToFetchForWidget(w(type))).toBeUndefined();
        expect(getPageLimitForWidget(w(type))).toBe(10);
      }
    );
  });

  describe('getItemIndexFromList / updateLOBookmark', () => {
    const loList = () => [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const recoList = () => [
      { learningObject: { id: 'a' } },
      { learningObject: { id: 'b' } },
      { learningObject: { id: 'c' } },
    ];

    it('getItemIndexFromList_loList_findsById', () => {
      expect(getItemIndexFromList(loList(), 'c', true)).toBe(2);
      expect(getItemIndexFromList(loList(), 'zzz', true)).toBe(-1);
    });
    it('getItemIndexFromList_recoList_findsByNestedLoId', () => {
      expect(getItemIndexFromList(recoList(), 'b', false)).toBe(1);
      expect(getItemIndexFromList(recoList(), 'zzz', false)).toBe(-1);
    });
    it('updateLOBookmark_loList_setsOnlyMatchingItemAndReturnsNewArray', () => {
      const items: any[] = loList();
      const result = updateLOBookmark(items, 'b', true, true);
      expect(result).not.toBe(items);
      expect(result.map(i => i.isBookmarked)).toEqual([undefined, true, undefined]);
    });
    it('updateLOBookmark_loList_canUnbookmark', () => {
      const items: any[] = [{ id: 'a', isBookmarked: true }];
      expect(updateLOBookmark(items, 'a', false, true)[0].isBookmarked).toBe(false);
    });
    it('updateLOBookmark_recoList_setsNestedLearningObjectOnly', () => {
      const items: any[] = recoList();
      const result = updateLOBookmark(items, 'c', true, false);
      expect(result).not.toBe(items);
      expect(result.map(i => i.learningObject.isBookmarked)).toEqual([undefined, undefined, true]);
      expect(result[2].isBookmarked).toBeUndefined();
    });
  });

  describe('updateLOBookmark (recommendation unbookmark)', () => {
    it('updateLOBookmark_recoList_canUnbookmark', () => {
      const items: any[] = [{ learningObject: { id: 'a', isBookmarked: true } }];
      expect(updateLOBookmark(items, 'a', false, false)[0].learningObject.isBookmarked).toBe(false);
    });
  });

  describe('shouldShuffleResults / isAOIOrTrending_lxpv', () => {
    const AOI = 'com.adobe.captivateprime.lostrip.myinterest';
    const TRENDING = 'com.adobe.captivateprime.lostrip.trending';

    it('isAOIOrTrending_lxpv_aoiOrTrendingRef_returnsTrue', () => {
      expect(isAOIOrTrending_lxpv({ widgetRef: AOI } as any)).toBe(true);
      expect(isAOIOrTrending_lxpv({ widgetRef: TRENDING } as any)).toBe(true);
    });
    it('isAOIOrTrending_lxpv_otherRef_returnsFalse', () => {
      expect(
        isAOIOrTrending_lxpv({ widgetRef: 'com.adobe.captivateprime.lostrip.mylearning' } as any)
      ).toBe(false);
    });
    it('shouldShuffleResults_lmsAccountWithAoiOrTrending_returnsTrue', () => {
      const account: any = { recommendationAccountType: 'LMS' };
      expect(shouldShuffleResults({ widgetRef: AOI } as any, account)).toBe(true);
      expect(shouldShuffleResults({ widgetRef: TRENDING } as any, account)).toBe(true);
    });
    it('shouldShuffleResults_lmsAccountWithOtherWidget_returnsFalse', () => {
      expect(
        shouldShuffleResults({ widgetRef: 'other' } as any, { recommendationAccountType: 'LMS' } as any)
      ).toBe(false);
    });
    it('shouldShuffleResults_nonLmsAccountWithAoi_returnsFalse', () => {
      expect(
        shouldShuffleResults({ widgetRef: AOI } as any, { recommendationAccountType: 'CPE' } as any)
      ).toBe(false);
    });
  });

  describe('shuffleResults', () => {
    const input = Array.from({ length: 12 }, (_v, i) => i);

    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2026-01-01T00:30:00Z'));
    });
    afterEach(() => {
      jest.useRealTimers();
    });

    it('shuffleResults_fixedHour_returnsDeterministicChunkWisePermutation', () => {
      const copy = [...input];
      const result = shuffleResults(input);
      expect(input).toEqual(copy);
      expect(result).toEqual(shuffleResults(input));
      expect(result.slice(0, 5).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4]);
      expect(result.slice(5, 10).sort((a, b) => a - b)).toEqual([5, 6, 7, 8, 9]);
      expect(result.slice(10).sort((a, b) => a - b)).toEqual([10, 11]);
      expect(result).toEqual(GOLDEN_SHUFFLE);
    });

    it('shuffleResults_emptyInput_returnsEmpty', () => {
      expect(shuffleResults([])).toEqual([]);
    });
  });

  describe('sendSkipLinksEvent', () => {
    const lo = (id: string, heading: string, extra: Record<string, any> = {}): any => ({
      widgetRef: `ref-${id}`,
      type: WidgetTypeNew.MYLEARNING,
      attributes: { heading, ...(extra.attributes || {}) },
      layoutAttributes: { id, ...(extra.layoutAttributes || {}) },
    });
    const sent = () => (SendMessageToParent as jest.Mock).mock.calls;

    it('sendSkipLinksEvent_regularWidgets_postsLinksWithHeadingLabelToEmitTarget', () => {
      sendSkipLinksEvent([{ widgets: [lo('s1', 'My Learning'), lo('s2', 'Bookmarks')] }] as any);
      expect(sent()).toHaveLength(1);
      expect(sent()[0]).toEqual([
        {
          type: 'ALM_SKIP_LINKS',
          widgets: [
            { elementId: 's1', label: 'My Learning', widgetRef: 'ref-s1' },
            { elementId: 's2', label: 'Bookmarks', widgetRef: 'ref-s2' },
          ],
        },
        'emit-links-target',
      ]);
    });

    it('sendSkipLinksEvent_collectsAcrossMultipleContainers', () => {
      sendSkipLinksEvent([
        { widgets: [lo('a', 'A')] },
        { widgets: [lo('b', 'B')] },
      ] as any);
      expect(sent()[0][0].widgets.map((x: any) => x.elementId)).toEqual(['a', 'b']);
    });

    it('sendSkipLinksEvent_skipsMissingHeadingHiddenStripAndMissingId', () => {
      sendSkipLinksEvent([
        {
          widgets: [
            lo('no-heading', ''),
            lo('hidden', 'Hidden', { attributes: { isStripHidden: true } }),
            lo('', 'No id'),
            { widgetRef: 'x', type: WidgetTypeNew.MYLEARNING },
            lo('shown-false', 'Shown', { attributes: { isStripHidden: false } }),
          ],
        },
      ] as any);
      expect(sent()[0][0].widgets).toEqual([
        { elementId: 'shown-false', label: 'Shown', widgetRef: 'ref-shown-false' },
      ]);
    });

    it('sendSkipLinksEvent_containersWithoutOrWithEmptyWidgets_areIgnored', () => {
      sendSkipLinksEvent([{}, { widgets: [] }, { widgets: [lo('ok', 'Ok')] }] as any);
      expect(sent()[0][0].widgets).toEqual([
        { elementId: 'ok', label: 'Ok', widgetRef: 'ref-ok' },
      ]);
    });

    it('sendSkipLinksEvent_noWidgets_stillPostsEmptyList', () => {
      sendSkipLinksEvent([]);
      expect(sent()[0]).toEqual([{ type: 'ALM_SKIP_LINKS', widgets: [] }, 'emit-links-target']);
    });

    describe('recommendations widget with strip list', () => {
      const reco: any = {
        widgetRef: 'reco-ref',
        type: WidgetTypeNew.RECOMMENDATIONS,
        attributes: { heading: 'Own heading' },
        layoutAttributes: { id: 'reco-own-id' },
      };
      const strip = (id: string, attributes: any, layoutId: string | null = id): any => ({
        attributes,
        layoutAttributes: { id: layoutId },
      });

      it('sendSkipLinksEvent_recoWidgetWithStrips_emitsOneLinkPerVisibleStripUsingAriaLabelFirst', () => {
        sendSkipLinksEvent(
          [{ widgets: [reco] }] as any,
          [
            strip('st1', { heading: 'H1', headerAriaLabel: 'Aria 1' }),
            strip('st2', { heading: 'H2' }),
          ] as any
        );
        expect(sent()[0][0].widgets).toEqual([
          { elementId: 'st1', label: 'Aria 1', widgetRef: 'reco-ref' },
          { elementId: 'st2', label: 'H2', widgetRef: 'reco-ref' },
        ]);
      });

      it('sendSkipLinksEvent_recoWidgetStrips_skipHiddenNoHeadingNoId', () => {
        sendSkipLinksEvent(
          [{ widgets: [reco] }] as any,
          [
            strip('hidden', { heading: 'H', isStripHidden: true }),
            strip('nohead', {}),
            strip('x', { heading: 'H' }, null),
            strip('ok', { heading: 'OK', isStripHidden: false }),
          ] as any
        );
        expect(sent()[0][0].widgets).toEqual([
          { elementId: 'ok', label: 'OK', widgetRef: 'reco-ref' },
        ]);
      });

      it('sendSkipLinksEvent_recoWidgetWithEmptyOrMissingStripList_fallsBackToOwnAttributes', () => {
        sendSkipLinksEvent([{ widgets: [reco] }] as any, []);
        sendSkipLinksEvent([{ widgets: [reco] }] as any);
        const own = [{ elementId: 'reco-own-id', label: 'Own heading', widgetRef: 'reco-ref' }];
        expect(sent()[0][0].widgets).toEqual(own);
        expect(sent()[1][0].widgets).toEqual(own);
      });

      it('sendSkipLinksEvent_nonRecoWidgetIgnoresStripList', () => {
        sendSkipLinksEvent(
          [{ widgets: [lo('r', 'Regular')] }] as any,
          [strip('st1', { heading: 'H1' })] as any
        );
        expect(sent()[0][0].widgets).toEqual([
          { elementId: 'r', label: 'Regular', widgetRef: 'ref-r' },
        ]);
      });
    });
  });
});

const GOLDEN_SHUFFLE: number[] = [0, 2, 4, 3, 1, 5, 7, 9, 8, 6, 11, 10];
