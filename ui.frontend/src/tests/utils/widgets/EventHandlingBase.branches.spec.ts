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
  const actual = jest.requireActual('@utils/global');
  return {
    ...actual,
    getALMUser: jest.fn(),
    getALMObject: jest.fn(),
    getWindowObject: jest.fn(),
    ShouldEmitEventLinks: jest.fn(),
    GetPrimeEmitEventLinks: jest.fn(),
  };
});

import * as Base from '@utils/widgets/base/EventHandlingBase';
import { PrimeEvent } from '@utils/widgets/common';
import { getALMObject, getALMUser, getWindowObject } from '@utils/global';

const {
  SendLinkEvent,
  SendMessageToParent,
  SendDimensionsToParent,
  PrimeDispatchEvent,
  PrimeLogEvent,
} = Base;

const navFns = [
  'navigateToCatalogPage',
  'navigateToSkillsPage',
  'navigateToLeaderboardPage',
  'navigateToBadgesPage',
  'navigateToSocial',
  'navigateToTrainingOverviewPage',
  'navigateToInstancePage',
  'navigateToHomePage',
  'navigateToProfilePage',
] as const;

describe('EventHandlingBase', () => {
  let alm: Record<string, jest.Mock>;

  beforeEach(() => {
    alm = {};
    navFns.forEach(n => {
      alm[n] = jest.fn();
    });
    (getALMObject as jest.Mock).mockReturnValue(alm);
    (getALMUser as jest.Mock).mockResolvedValue({ user: { id: 'u1', account: { id: 'a1' } } });
    (getWindowObject as jest.Mock).mockReturnValue(window);
  });

  const expectOnlyCalled = (name: string | null) => {
    navFns.forEach(n => {
      if (n !== name) {
        expect(alm[n]).not.toHaveBeenCalled();
      }
    });
    if (name) {
      expect(alm[name]).toHaveBeenCalledTimes(1);
    }
  };

  describe('link registration (Get*PageLink)', () => {
    it.each([
      ['GetCoursePageLink', 'primelink:coursePageLink'],
      ['GetCertPageLink', 'primelink:certPageLink'],
      ['GetLPPageLink', 'primelink:lpPageLink'],
      ['GetPersonalizedPathPageLink', 'primelink:personalizedPathPageLink'],
      ['GetCourseInstancePageLink', 'primelink:ciPageLink'],
      ['GetLPInstancePageLink', 'primelink:lpiPageLink'],
      ['GetHomePageLink', 'primelink:homePageLink'],
      ['GetSkillsPageLink', 'primelink:skillsPageLink'],
      ['GetAllBoardsPageLink', 'primelink:allboardsPageLink'],
      ['GetLeaderBoardPageLink', 'primelink:leaderboardPageLink'],
      ['GetCatalogPageLink', 'primelink:catalogPageLink'],
      ['GetPrlCatalogPageLink', 'primelink:catalogPrlPageLink'],
      ['GetCatalogOverviewPageLink', 'primelink:catalogOverviewPageLink'],
      ['GetCatalogGroupFilterLink', 'primelink:catalogGroupFilterLink'],
      ['GetAllCatalogGroupFilterLink', 'primelink:catalogAllGroupFilterLink'],
      ['GetMyLearningPageLink', 'primelink:myLearningPageLink'],
      ['GetSavedByMePageLink', 'primelink:savedByMePageLink'],
      ['GetBadgesPageLink', 'primelink:badgesPageLink'],
      ['GetPlayerOpenLink', 'primelink:playerOpenLink'],
      ['GetPostsLink', 'primelink:postsLink'],
      ['GetCourseInstancePreviewPageLink', 'primelink:courseInstancePreviewPageLink'],
      ['GetShowCourseInstancePreviewPageLink', 'primelink:courseInstancePreviewPageShowLink'],
      ['GetUserProfilePageLink', 'primelink:userProfilePageLink'],
      ['GetVirtualCoachPageLink', 'primelink:virtualCoachPageLink'],
    ])('%s_returnsItsRefLink', (fnName, expected) => {
      expect((Base as any)[fnName]()).toBe(expected);
    });

    it('GetCoursePageLink_calledTwice_returnsSameRefLinkBothTimes', () => {
      expect(Base.GetCoursePageLink()).toBe('primelink:coursePageLink');
      expect(Base.GetCoursePageLink()).toBe('primelink:coursePageLink');
    });
  });

  describe('SendLinkEvent', () => {
    it.each([null, ''])('SendLinkEvent_emptyRefLink_%p_doesNothing', async ref => {
      await SendLinkEvent(ref as any);
      expect(getALMUser).not.toHaveBeenCalled();
      expectOnlyCalled(null);
    });

    it('SendLinkEvent_registeredLink_fetchesUserOnce', async () => {
      await SendLinkEvent(Base.GetLeaderBoardPageLink());
      expect(getALMUser).toHaveBeenCalledTimes(1);
    });

    it('SendLinkEvent_userResponseNull_stillNavigates', async () => {
      (getALMUser as jest.Mock).mockResolvedValue(null);
      await SendLinkEvent(Base.GetLeaderBoardPageLink());
      expect(alm.navigateToLeaderboardPage).toHaveBeenCalledTimes(1);
    });

    describe('catalog links', () => {
      it.each([
        ['GetCatalogPageLink', '', {}],
        [
          'GetPrlCatalogPageLink',
          '?selectedRecommendationProducts=p1&selectedRecommendationRoles=r1&selectedPrlLevels=l1',
          {
            selectedRecommendationProducts: 'p1',
            selectedRecommendationRoles: 'r1',
            selectedPrlLevels: 'l1',
          },
        ],
        [
          'GetCatalogOverviewPageLink',
          '?catalogId=cat1',
          { selectedListableCatalogIds: 'cat1' },
        ],
        ['GetAllCatalogGroupFilterLink', '', { allGroupsSelected: 'true' }],
        [
          'GetMyLearningPageLink',
          '',
          { myLearning: 'true', selectedSortOption: 'dueDate' },
        ],
        [
          'GetVirtualCoachPageLink',
          '',
          { virtualCoachSelected: 'true', selectedSortOption: '-date' },
        ],
      ])('%s_navigatesToCatalogWithParsedQueryParams', async (fn, query, expected) => {
        await SendLinkEvent((Base as any)[fn]() + query);
        expect(alm.navigateToCatalogPage).toHaveBeenCalledWith(expected);
        expectOnlyCalled('navigateToCatalogPage');
      });

      it('SendLinkEvent_catalogParamWithSpecialChars_isUrlEncodedInParams', async () => {
        await SendLinkEvent(Base.GetCatalogOverviewPageLink() + '?catalogId=a b&x=1');
        expect(alm.navigateToCatalogPage).toHaveBeenCalledWith({
          selectedListableCatalogIds: 'a%20b',
        });
      });

      it('SendLinkEvent_arrayValuedParam_isNotEncodedButQuotesStripped', async () => {
        await SendLinkEvent(
          Base.GetCatalogGroupFilterLink() + '?userGroupId=' + encodeURIComponent('["g1","g2"]')
        );
        expect(alm.navigateToCatalogPage).toHaveBeenCalledWith({
          selectedGroups: '["[g1,g2]"]',
        });
      });

      it('SendLinkEvent_emptyArrayParam_becomesEmptyString', async () => {
        await SendLinkEvent(Base.GetCatalogGroupFilterLink() + '?userGroupId=%5B%5D');
        expect(alm.navigateToCatalogPage).toHaveBeenCalledWith({ selectedGroups: '[""]' });
      });

      it('SendLinkEvent_numericParam_isTreatedAsPlainValueNotArray', async () => {
        await SendLinkEvent(Base.GetCatalogOverviewPageLink() + '?catalogId=123');
        expect(alm.navigateToCatalogPage).toHaveBeenCalledWith({
          selectedListableCatalogIds: '123',
        });
      });
    });

    it('SendLinkEvent_skillsLink_navigatesToSkillsPageWithMode', async () => {
      await SendLinkEvent(Base.GetSkillsPageLink() + '?mode=achieved');
      expect(alm.navigateToSkillsPage).toHaveBeenCalledWith('achieved');
      expectOnlyCalled('navigateToSkillsPage');
    });

    it('SendLinkEvent_leaderboardLink_navigatesToLeaderboard', async () => {
      await SendLinkEvent(Base.GetLeaderBoardPageLink());
      expect(alm.navigateToLeaderboardPage).toHaveBeenCalledWith();
      expectOnlyCalled('navigateToLeaderboardPage');
    });

    it('SendLinkEvent_badgesLink_navigatesToBadges', async () => {
      await SendLinkEvent(Base.GetBadgesPageLink());
      expect(alm.navigateToBadgesPage).toHaveBeenCalledWith();
      expectOnlyCalled('navigateToBadgesPage');
    });

    it('SendLinkEvent_allBoardsLink_navigatesToAllBoardsPath', async () => {
      await SendLinkEvent(Base.GetAllBoardsPageLink());
      expect(alm.navigateToSocial).toHaveBeenCalledWith('/all-boards');
      expectOnlyCalled('navigateToSocial');
    });

    it('SendLinkEvent_postsLink_navigatesToSocialPathWithoutSocialPrefix', async () => {
      await SendLinkEvent(Base.GetPostsLink() + '?boardId=b1&postId=p1');
      expect(alm.navigateToSocial).toHaveBeenCalledWith('/board/b1?postId=p1');
      expectOnlyCalled('navigateToSocial');
    });

    describe('learning object overview links', () => {
      it.each([
        ['GetCoursePageLink', 'courseId', 'course:123', 'course:123'],
        ['GetCertPageLink', 'certId', 'certification:55', 'certification:55'],
        ['GetLPPageLink', 'lpId', 'learningProgram:77', 'learningProgram:77'],
        [
          'GetPersonalizedPathPageLink',
          'personalizedPathId',
          'personalizedPath:9',
          'personalizedPath:9',
        ],
      ])(
        '%s_stripsLoTypePrefixFromValueAndNavigatesToOverview',
        async (fn, param, value, expectedId) => {
          await SendLinkEvent(`${(Base as any)[fn]()}?${param}=${encodeURIComponent(value)}`);
          expect(alm.navigateToTrainingOverviewPage).toHaveBeenCalledWith(expectedId);
          expectOnlyCalled('navigateToTrainingOverviewPage');
        }
      );

      it('SendLinkEvent_courseIdWithoutTypePrefix_isUsedAsIs', async () => {
        await SendLinkEvent(`${Base.GetCoursePageLink()}?courseId=555`);
        expect(alm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('course:555');
      });
    });

    describe('instance links', () => {
      it('SendLinkEvent_courseInstanceLink_navigatesToInstanceWithCourseType', async () => {
        await SendLinkEvent(`${Base.GetCourseInstancePageLink()}?courseId=course:12`);
        expect(alm.navigateToInstancePage).toHaveBeenCalledWith('course:12');
        expectOnlyCalled('navigateToInstancePage');
      });

      it('SendLinkEvent_lpInstanceLink_navigatesToInstanceWithLearningProgramType', async () => {
        await SendLinkEvent(`${Base.GetLPInstancePageLink()}?lpId=learningProgram:34`);
        expect(alm.navigateToInstancePage).toHaveBeenCalledWith('learningProgram:34');
        expectOnlyCalled('navigateToInstancePage');
      });
    });

    describe('preview links', () => {
      it.each([['GetCourseInstancePreviewPageLink'], ['GetShowCourseInstancePreviewPageLink']])(
        '%s_navigatesToOverviewWithCompoundInstanceId',
        async fn => {
          await SendLinkEvent(`${(Base as any)[fn]()}?courseId=course:12&instanceId=5`);
          expect(alm.navigateToTrainingOverviewPage).toHaveBeenCalledWith(
            'course:12',
            'course:12_5'
          );
          expectOnlyCalled('navigateToTrainingOverviewPage');
        }
      );
    });

    it('SendLinkEvent_homeLink_navigatesHome', async () => {
      await SendLinkEvent(Base.GetHomePageLink());
      expect(alm.navigateToHomePage).toHaveBeenCalledWith();
      expectOnlyCalled('navigateToHomePage');
    });

    it('SendLinkEvent_registeredLinkWithNoRoute_navigatesNowhere', async () => {
      await SendLinkEvent(Base.GetPlayerOpenLink() + '?loId=course:1');
      expect(getALMUser).toHaveBeenCalledTimes(1);
      expectOnlyCalled(null);
    });
  });

  describe('SendMessageToParent', () => {
    let logSpy: jest.SpyInstance;
    beforeEach(() => {
      logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    });
    afterEach(() => {
      logSpy.mockRestore();
    });

    const makeFrame = () => {
      const parent = { postMessage: jest.fn() } as any;
      const self = { postMessage: jest.fn(), parent } as any;
      (getWindowObject as jest.Mock).mockReturnValue(self);
      return { self, parent };
    };

    it('SendMessageToParent_notInIframe_postsToSelfWithWildcardOrigin', () => {
      const self = { postMessage: jest.fn() } as any;
      self.parent = self;
      (getWindowObject as jest.Mock).mockReturnValue(self);
      SendMessageToParent({ type: 'KEYBOARD_SHORTCUTS' }, 'x');
      expect(self.postMessage).toHaveBeenCalledTimes(1);
      expect(self.postMessage).toHaveBeenCalledWith({ type: 'KEYBOARD_SHORTCUTS' }, '*');
    });

    it('SendMessageToParent_iframeKeyboardShortcut_postsDirectlyToParent', () => {
      const { self, parent } = makeFrame();
      SendMessageToParent({ type: 'KEYBOARD_SHORTCUTS', key: '1' }, 'x');
      expect(parent.postMessage).toHaveBeenCalledTimes(1);
      expect(parent.postMessage).toHaveBeenCalledWith({ type: 'KEYBOARD_SHORTCUTS', key: '1' }, '*');
      expect(self.postMessage).not.toHaveBeenCalled();
    });

    it('SendMessageToParent_iframeOtherMessage_postsToSelfNotParent', () => {
      const { self, parent } = makeFrame();
      SendMessageToParent({ type: 'acapClicked' }, 'x');
      expect(self.postMessage).toHaveBeenCalledTimes(1);
      expect(self.postMessage).toHaveBeenCalledWith({ type: 'acapClicked' }, '*');
      expect(parent.postMessage).not.toHaveBeenCalled();
    });
  });

  describe('SendDimensionsToParent', () => {
    let logSpy: jest.SpyInstance;
    let self: any;
    beforeEach(() => {
      logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
      self = { postMessage: jest.fn() };
      self.parent = self;
      (getWindowObject as jest.Mock).mockReturnValue(self);
    });
    afterEach(() => {
      logSpy.mockRestore();
    });

    it('SendDimensionsToParent_undefined_sendsNothing', () => {
      SendDimensionsToParent(undefined);
      expect(self.postMessage).not.toHaveBeenCalled();
      expect(getWindowObject).not.toHaveBeenCalled();
    });

    it('SendDimensionsToParent_withHeight_postsWidthAndHeight', () => {
      SendDimensionsToParent({ width: 300, height: 450 } as any);
      expect(self.postMessage).toHaveBeenCalledWith(
        { type: 'acapDimensions', width: 300, height: 450 },
        '*'
      );
    });

    it('SendDimensionsToParent_zeroHeight_fallsBackToBodyScrollHeightAndUpdatesInput', () => {
      Object.defineProperty(document.body, 'scrollHeight', { value: 777, configurable: true });
      const dims = { width: 300, height: 0 } as any;
      try {
        SendDimensionsToParent(dims);
      } finally {
        delete (document.body as any).scrollHeight;
      }
      expect(self.postMessage).toHaveBeenCalledWith(
        { type: 'acapDimensions', width: 300, height: 777 },
        '*'
      );
      expect(dims.height).toBe(777);
    });
  });

  describe('PrimeDispatchEvent', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('PrimeDispatchEvent_sync_dispatchesImmediatelyWithBubblingAndDetail', () => {
      const parent = document.createElement('div');
      const child = document.createElement('span');
      parent.appendChild(child);
      const listener = jest.fn();
      parent.addEventListener(PrimeEvent.PLAYER_LAUNCH, listener);
      PrimeDispatchEvent(child, PrimeEvent.PLAYER_LAUNCH, true, { loId: 'course:1' });
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'PLAYER_LAUNCH',
          bubbles: true,
          detail: { loId: 'course:1' },
        })
      );
    });

    it('PrimeDispatchEvent_notSync_dispatchesOnlyAfterTenMilliseconds', () => {
      jest.useFakeTimers();
      const el = document.createElement('div');
      const listener = jest.fn();
      el.addEventListener(PrimeEvent.PLAYER_CLOSE, listener);
      PrimeDispatchEvent(el, PrimeEvent.PLAYER_CLOSE, false, 'd');
      expect(listener).not.toHaveBeenCalled();
      jest.advanceTimersByTime(9);
      expect(listener).not.toHaveBeenCalled();
      jest.advanceTimersByTime(1);
      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({ detail: 'd' }));
    });

    it('PrimeDispatchEvent_syncOmitted_defaultsToAsync', () => {
      jest.useFakeTimers();
      const el = document.createElement('div');
      const listener = jest.fn();
      el.addEventListener(PrimeEvent.PLAYER_CLOSE, listener);
      PrimeDispatchEvent(el, PrimeEvent.PLAYER_CLOSE);
      expect(listener).not.toHaveBeenCalled();
      jest.runAllTimers();
      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

  describe('PrimeLogEvent', () => {
    let logSpy: jest.SpyInstance;
    beforeEach(() => {
      logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    });
    afterEach(() => {
      logSpy.mockRestore();
      delete (window as any).lepclientlog;
    });

    it('PrimeLogEvent_loggerPresent_forwardsNameAndProps', () => {
      const logEvent = jest.fn();
      (window as any).lepclientlog = { logEvent };
      PrimeLogEvent('evt', { a: 1 });
      expect(logEvent).toHaveBeenCalledTimes(1);
      expect(logEvent).toHaveBeenCalledWith('evt', { a: 1 });
    });

    it('PrimeLogEvent_noLogger_doesNothingAndDoesNotLog', () => {
      expect(() => PrimeLogEvent('evt')).not.toThrow();
      expect(logSpy).not.toHaveBeenCalled();
    });

    it('PrimeLogEvent_loggerWithoutLogEvent_isSkippedSilently', () => {
      (window as any).lepclientlog = {};
      expect(() => PrimeLogEvent('evt')).not.toThrow();
      expect(logSpy).not.toHaveBeenCalled();
    });

    it('PrimeLogEvent_logEventThrows_isSwallowedAndLogged', () => {
      const err = new Error('cors');
      (window as any).lepclientlog = {
        logEvent: jest.fn(() => {
          throw err;
        }),
      };
      expect(() => PrimeLogEvent('evt')).not.toThrow();
      expect(logSpy).toHaveBeenCalledWith('lepEx', err);
    });
  });
});
