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
jest.mock('@almLib/utils/restAdapter', () => ({ RestAdapter: { get: jest.fn() } }));
jest.mock('@almLib/utils/translationService', () => ({
  GetTranslation: jest.fn(),
  GetTranslationReplaced: jest.fn(),
}));
jest.mock('@almLib/utils/widgets/base/EventHandlingBase', () => ({
  GetAllCatalogGroupFilterLink: jest.fn(),
  GetCatalogPageLink: jest.fn(),
  GetSavedByMePageLink: jest.fn(),
  GetMyLearningPageLink: jest.fn(),
  GetSkillsPageLink: jest.fn(),
  SendLinkEvent: jest.fn(),
  GetVirtualCoachPageLink: jest.fn(),
}));
jest.mock('@almLib/utils/global', () => ({
  IsFlexibleWidth: jest.fn(),
  getALMConfig: jest.fn(),
  getWidgetConfig: jest.fn(),
  getWindowObject: jest.fn(),
  getALMAccount: jest.fn(),
  getALMObject: jest.fn(),
  getALMUser: jest.fn(),
}));

import { WidgetTypeNew } from '@almLib/utils/widgets/common';
import * as g from '@almLib/utils/global';
import * as ts from '@almLib/utils/translationService';
import * as eh from '@almLib/utils/widgets/base/EventHandlingBase';
import {
  getHeading,
  getCurrentWindowWidth,
  generateWidgetsForLayout,
  configureWidgetsForLayout,
  updateWidgetsForLayout,
  setupALMConfigEventListener,
  setupHTMLWidgetNavigationListener,
} from '@almLib/utils/widgets/utils';

const asMock = (f: any) => f as jest.Mock;

let widgetConfig: any;
let almConfig: any;
let almObject: any;
let innerWidth: number;

beforeEach(() => {
  innerWidth = 1920;
  widgetConfig = { isMobile: false, disableLinks: false };
  almConfig = {
    nativeExtensionToken: 'tok',
    primeApiURL: 'https://api.example.com',
    locale: 'en-US',
    learnerMobileApp: false,
  };
  almObject = {
    navigateToMyLearningPage: jest.fn(),
    navigateToSavedByMePage: jest.fn(),
    navigateToCatalogPage: jest.fn(),
    navigateToSkillsPage: jest.fn(),
    navigateToHomePage: jest.fn(),
    navigateToCustomPage: jest.fn(),
    navigateToTrainingOverviewPage: jest.fn(),
    navigateToInstancePage: jest.fn(),
  };
  asMock(g.getWindowObject).mockImplementation(() => ({ innerWidth }));
  asMock(g.getWidgetConfig).mockImplementation(() => widgetConfig);
  asMock(g.getALMConfig).mockImplementation(() => almConfig);
  asMock(g.getALMObject).mockImplementation(() => almObject);
  asMock(ts.GetTranslation).mockImplementation((k: string) => `T:${k}`);
  asMock(ts.GetTranslationReplaced).mockImplementation((k: string, o: string) => `TR:${k}:${o}`);
  asMock(eh.GetCatalogPageLink).mockReturnValue('/catalog');
  asMock(eh.GetSkillsPageLink).mockReturnValue('/skills');
  asMock(eh.GetAllCatalogGroupFilterLink).mockReturnValue('/groups');
  asMock(eh.GetVirtualCoachPageLink).mockReturnValue('/coach');
});

const W = (widgetRef: string, attributes: any = {}, layoutAttributes?: any) =>
  ({ widgetRef, attributes, layoutAttributes }) as any;
const REF = {
  calendar: 'com.adobe.captivateprime.calendar',
  leaderboard: 'com.adobe.captivateprime.leaderboard',
  social: 'com.adobe.captivateprime.social',
  mylearning: 'com.adobe.captivateprime.lostrip.mylearning',
  browse: 'com.adobe.captivateprime.lostrip.browsecatalog',
  catalog: 'com.adobe.captivateprime.lostrip.catalog',
  trending: 'com.adobe.captivateprime.lostrip.trending',
  admin: 'com.adobe.captivateprime.lostrip.adminreco',
  aoi: 'com.adobe.captivateprime.lostrip.myinterest',
  reco: 'com.adobe.captivateprime.lostrip.reco',
  discovery: 'com.adobe.captivateprime.lostrip.discovery',
  personalized: 'com.adobe.captivateprime.lostrip.personalizedpathstrip',
};

describe('getHeading arms', () => {
  const account = (over: any = {}) => ({ name: 'Org', ...over }) as any;

  it('getHeading_discoveryReco_nameLinkAndAutomationId', () => {
    const h = getHeading({ widgetRef: 'com.adobe.captivateprime.lostrip.discovery' } as any, account());
    expect(h.name).toBe('T:text.trending.in.your.network');
    expect(h.link).toBe('/catalog?selectedSortOption=-date');
    expect(h.automationid).toBe('primelxp-discovery-strip-T:text.trending.in.your.network');
  });

  it('getHeading_catalogBrowser_nameLinkAndAutomationId', () => {
    const h = getHeading({ widgetRef: 'com.adobe.captivateprime.lostrip.browsecatalog' } as any, account());
    expect(h).toMatchObject({
      name: 'T:catalog.browser.name',
      link: '/catalog',
      automationid: 'primelxp-browsecatalog',
    });
  });

  it('getHeading_personalizedPathWithAttributes_usesTitleAndDescription', () => {
    const h = getHeading(
      { widgetRef: 'com.adobe.captivateprime.lostrip.personalizedpathstrip', attributes: { title: 'My Title', description: 'My desc' } } as any,
      account()
    );
    expect(h).toMatchObject({ name: 'My Title', description: 'My desc', automationid: 'primelxp-personalizedpathstrip' });
  });

  it('getHeading_personalizedPathWithoutAttributes_fallsBackToTranslationAndEmptyDescription', () => {
    const h = getHeading({ widgetRef: 'com.adobe.captivateprime.lostrip.personalizedpathstrip' } as any, account());
    expect(h.name).toBe('T:alm.strip.personalizedpath.title');
    expect(h.description).toBe('');
  });

  it('getHeading_personalizedPathNoTranslation_usesHardcodedDefaultTitle', () => {
    asMock(ts.GetTranslation).mockReturnValue('');
    const h = getHeading({ widgetRef: 'com.adobe.captivateprime.lostrip.personalizedpathstrip' } as any, account());
    expect(h.name).toBe('Personalized Learning Paths');
  });

  it.each([
    ['progress', '/catalog'],
    ['-date', '/catalog?selectedSortOption=-date'],
    [undefined, '/catalog?selectedSortOption=name'],
  ])('getHeading_catalogSort%s_buildsLink', (sort, link) => {
    const h = getHeading(W(REF.catalog, { heading: 'Cat', sort }), account());
    expect(h.link).toBe(link);
    expect(h.name).toBe('Cat');
    expect(h.automationid).toBe('primelxp-catalog');
  });

  it('getHeading_adminReco_seeAllOnlyWithFlagAndGroups', () => {
    const base = { name: 'Org', filterPanelSetting: { groups: true } } as any;
    const on = getHeading(W(REF.admin, { enableAnnouncementRecoUGWLink: true }), base);
    expect(on.seeAllLink).toBe('/groups');
    expect(on.link).toBe('/groups');
    expect(on.name).toBe('TR:adminReco:Org');
    const noFlag = getHeading(W(REF.admin, {}), base);
    expect(noFlag.seeAllLink).toBeUndefined();
    const noGroups = getHeading(
      W(REF.admin, { enableAnnouncementRecoUGWLink: true }),
      { name: 'Org', filterPanelSetting: { groups: false } } as any
    );
    expect(noGroups.seeAllLink).toBeUndefined();
  });

  describe('AOI_RECO', () => {
    it('aoi_exploreLinks_followAccountUnlessHiddenOrDisabled', () => {
      const a = account({ exploreSkills: true });
      expect(getHeading(W(REF.aoi, {}), a).showAOIExploreLinks).toBe(true);
      expect(getHeading(W(REF.aoi, { hideExploreSkills: true }), a).showAOIExploreLinks).toBe(false);
      expect(getHeading(W(REF.aoi, { disableLinks: true }), a).showAOIExploreLinks).toBe(false);
      expect(getHeading(W(REF.aoi, {}), account({ exploreSkills: false })).showAOIExploreLinks).toBe(false);
    });

    it('aoi_individualViewWithSkill_appendsSkillName', () => {
      const h = getHeading(W(REF.aoi, { view: 'individual' }), account(), undefined, { skillName: 'JS' });
      expect(h.name).toBe('T:yourInterest - JS');
      const consolidated = getHeading(W(REF.aoi, { view: 'consolidated' }), account(), undefined, { skillName: 'JS' });
      expect(consolidated.name).toBe('T:yourInterest');
      const noSkill = getHeading(W(REF.aoi, { view: 'individual' }), account(), undefined, {});
      expect(noSkill.name).toBe('T:yourInterest');
      const noExtra = getHeading(W(REF.aoi, { view: 'individual' }), account());
      expect(noExtra.name).toBe('T:yourInterest');
    });

    it('aoi_stripNum_shapesAutomationIdAndLinkAndPadding', () => {
      const h = getHeading(W(REF.aoi, { stripNum: 3 }), account());
      expect(h.automationid).toBe('primelxp-aoi-3');
      expect(getHeading(W(REF.aoi, {}), account()).automationid).toBe('primelxp-aoi');
      expect(h.link).toBe('/skills?mode=view');
      expect(h.needPaddedHeading).toBe(true);
    });
  });

  describe('RECOMMENDATIONS_STRIP', () => {
    const strip = (stripType: string, extra: any = {}) =>
      W(REF.reco, {
        heading: 'Reco',
        link: '/see-all',
        headerAriaLabel: 'aria',
        headingClass: 'cls',
        recommendationConfig: { stripType },
        ...extra,
      });

    it('reco_nonCpeNew_seeAllIsLinkAndNoExploreLinks', () => {
      const h = getHeading(strip('SUPER_RELEVANT_STRIP'), account({ exploreSkills: true }));
      expect(h).toMatchObject({
        name: 'Reco',
        link: '/see-all',
        seeAllLink: '/see-all',
        headerAriaLabel: 'aria',
        headingClass: 'cls',
        needPaddedHeading: true,
        showAOIExploreLinks: false,
        automationid: 'primelxp-recommendation-strip-Reco',
      });
    });

    it('reco_cpeNewWithPrlEnabled_behavesLikeNonCpeNew', () => {
      const h = getHeading(
        strip('SUPER_RELEVANT_STRIP'),
        account({ recommendationAccountType: 'CPENEW', prlCriteria: { enabled: true }, exploreSkills: true })
      );
      expect(h.seeAllLink).toBe('/see-all');
      expect(h.showAOIExploreLinks).toBe(false);
    });

    it('reco_cpeNewSuperRelevant_clearsSeeAllAndShowsExploreLinks', () => {
      const h = getHeading(
        strip('SUPER_RELEVANT_STRIP'),
        account({ recommendationAccountType: 'CPENEW', exploreSkills: true })
      );
      expect(h.seeAllLink).toBe('');
      expect(h.showAOIExploreLinks).toBe(true);
    });

    it('reco_cpeNewOtherStripType_noExploreLinks', () => {
      const h = getHeading(
        strip('OTHER'),
        account({ recommendationAccountType: 'CPENEW', exploreSkills: true })
      );
      expect(h.seeAllLink).toBe('');
      expect(h.showAOIExploreLinks).toBe(false);
    });

    it('reco_cpeNewExploreSkillsOff_noExploreLinks', () => {
      const h = getHeading(
        strip('SUPER_RELEVANT_STRIP'),
        account({ recommendationAccountType: 'CPENEW', exploreSkills: false })
      );
      expect(h.showAOIExploreLinks).toBe(false);
    });

    it('reco_cpeNewMobileWithoutApp_noExploreLinks_butMobileWithAppKeepsThem', () => {
      const a = account({ recommendationAccountType: 'CPENEW', exploreSkills: true });
      widgetConfig.isMobile = true;
      almConfig.learnerMobileApp = false;
      expect(getHeading(strip('SUPER_RELEVANT_STRIP'), a).showAOIExploreLinks).toBe(false);
      almConfig.learnerMobileApp = true;
      expect(getHeading(strip('SUPER_RELEVANT_STRIP'), a).showAOIExploreLinks).toBe(true);
    });
  });
});

describe('getCurrentWindowWidth', () => {
  it.each([
    [609, '100%', true],
    [610, '616px', false],
    [959, '616px', false],
    [960, '924px', false],
    [1259, '924px', false],
    [1260, '1232px', false],
    [1559, '1232px', false],
    [1560, '1540px', false],
  ])('getCurrentWindowWidth_innerWidth%i_bucket', (w, container, mobile) => {
    innerWidth = w;
    const r = getCurrentWindowWidth();
    expect(r.parentContainerWidth).toBe(container);
    expect(r.isMobile).toBe(mobile);
    expect(r.availableWidth).toBe(w - 10);
  });

  it('getCurrentWindowWidth_cardsPerRowFlooredAndCapped', () => {
    innerWidth = 1000;
    expect(getCurrentWindowWidth().maxCardsPossiblePerRow).toBe(3);
    innerWidth = 4000;
    expect(getCurrentWindowWidth().maxCardsPossiblePerRow).toBe(5);
  });

  it('getCurrentWindowWidth_tooSmallWindow_assumesFiveCards', () => {
    innerWidth = 300;
    expect(getCurrentWindowWidth()).toEqual({
      parentContainerWidth: '1232px',
      isMobile: false,
      maxCardsPossiblePerRow: 5,
      innerWidth: 1550,
      availableWidth: 1540,
    });
  });
});

describe('generateWidgetsForLayout', () => {
  const build = () => ({
    layoutMode: 'GRID',
    widgets: [
      [W(REF.trending, { numCards: 2 }), W(REF.calendar)],
      [W(REF.catalog, { heading: 'C' })],
    ],
  });

  it('generateWidgetsForLayout_desktop_buildsRowsWithWidthsAndTypes', () => {
    const cfg: any = { widgets: [] };
    generateWidgetsForLayout(build(), cfg);
    expect(cfg.layoutMode).toBe('GRID');
    expect(cfg.widgets).toHaveLength(2);
    const [row1, row2] = cfg.widgets;
    expect(row1).toMatchObject({ parentContainerWidth: '1540px', maxCardsPossiblePerRow: 5 });
    expect(typeof row1.id).toBe('string');
    expect(row1.id).not.toBe('');
    expect(row1.id).not.toBe(row2.id);
    const [trending, calendar] = row1.widgets;
    expect(trending.layoutAttributes).toEqual({
      parentContainerWidth: '1540px',
      cardsToShow: 5,
      width: '616px',
      widthInNumber: 616,
      isFullRow: true,
    });
    expect(trending.attributes.disableLinks).toBe(false);
    expect(calendar.layoutAttributes).toMatchObject({
      cardsToShow: 1,
      width: '308px',
      widthInNumber: 308,
      isFullRow: false,
    });
    expect(row2.widgets[0].layoutAttributes.cardsToShow).toBe(5);
    expect(row2.widgets[0].layoutAttributes.isFullRow).toBe(true);
  });

  it('generateWidgetsForLayout_assignsWidgetTypeFromWidgetRef', () => {
    const cfg: any = { widgets: [] };
    generateWidgetsForLayout(build(), cfg);
    const [trending, calendar] = cfg.widgets[0].widgets;
    expect(trending.type).toBe(WidgetTypeNew.TRENDING_RECO);
    expect(calendar.type).toBe(WidgetTypeNew.CALENDAR);
    expect(cfg.widgets[1].widgets[0].type).toBe(WidgetTypeNew.CATALOG);
  });

  it('generateWidgetsForLayout_disableLinksConfig_copiedToEveryWidget', () => {
    widgetConfig.disableLinks = true;
    const cfg: any = { widgets: [] };
    generateWidgetsForLayout(build(), cfg);
    expect(cfg.widgets[0].widgets.every((w: any) => w.attributes.disableLinks === true)).toBe(true);
  });

  it('generateWidgetsForLayout_createsMissingAttributeObjects', () => {
    const cfg: any = { widgets: [] };
    generateWidgetsForLayout({ layoutMode: 'X', widgets: [[{ widgetRef: REF.catalog }]] }, cfg);
    const w = cfg.widgets[0].widgets[0];
    expect(w.attributes).toEqual({ disableLinks: false });
    expect(w.layoutAttributes.parentContainerWidth).toBe('1540px');
  });

  it('generateWidgetsForLayout_mobileViaConfig_forcesSingleCardFullRow', () => {
    widgetConfig.isMobile = true;
    const cfg: any = { widgets: [] };
    generateWidgetsForLayout(build(), cfg);
    const [trending, calendar] = cfg.widgets[0].widgets;
    expect(trending.layoutAttributes).toMatchObject({ cardsToShow: 1, width: '100%', isFullRow: true, widthInNumber: 308 });
    expect(calendar.layoutAttributes).toMatchObject({ cardsToShow: 1, width: '308px', isFullRow: false, widthInNumber: 308 });
  });

  it('generateWidgetsForLayout_narrowWindow_isMobileView', () => {
    innerWidth = 400;
    const cfg: any = { widgets: [] };
    generateWidgetsForLayout(build(), cfg);
    expect(cfg.widgets[0].parentContainerWidth).toBe('100%');
    expect(cfg.widgets[0].widgets[0].layoutAttributes.width).toBe('100%');
  });

  it('generateWidgetsForLayout_myLearningSideBySide_getsRemainingCards', () => {
    const cfg: any = { widgets: [] };
    generateWidgetsForLayout(
      { layoutMode: 'X', widgets: [[W(REF.mylearning, { numberOfCardsLoaded: 10 }), W(REF.trending, { numCards: 2 })]] },
      cfg
    );
    const ml = cfg.widgets[0].widgets[0].layoutAttributes;
    expect(ml).toMatchObject({ cardsToShow: 3, width: '924px', widthInNumber: 924, isFullRow: false });
  });
});

describe('updateWidgetsForLayout', () => {
  const rows = () => ({
    widgets: [
      {
        parentContainerWidth: 'old',
        maxCardsPossiblePerRow: 0,
        widgets: [W(REF.trending, { numCards: 1 }, {}), W(REF.social, {}, {})],
      },
    ],
  });

  it('updateWidgetsForLayout_desktop_recomputesRowAndWidgetAttributes', () => {
    innerWidth = 1000;
    const cfg = rows();
    updateWidgetsForLayout(cfg);
    const row = cfg.widgets[0];
    expect(row.parentContainerWidth).toBe('924px');
    expect(row.maxCardsPossiblePerRow).toBe(3);
    expect(row.widgets[0].layoutAttributes).toMatchObject({
      parentContainerWidth: '924px',
      cardsToShow: 3,
      isFullRow: true,
    });
    expect(row.widgets[1].layoutAttributes).toMatchObject({
      parentContainerWidth: '924px',
      width: '308px',
      isFullRow: false,
    });
  });

  it('updateWidgetsForLayout_mobileConfig_forcesFullWidthSingleCard', () => {
    widgetConfig.isMobile = true;
    const cfg = rows();
    updateWidgetsForLayout(cfg);
    expect(cfg.widgets[0].widgets[0].layoutAttributes).toMatchObject({
      cardsToShow: 1,
      width: '100%',
      isFullRow: true,
    });
  });

  it('updateWidgetsForLayout_narrowWindow_usesMobileLayout', () => {
    innerWidth = 400;
    const cfg = rows();
    updateWidgetsForLayout(cfg);
    expect(cfg.widgets[0].parentContainerWidth).toBe('100%');
    expect(cfg.widgets[0].maxCardsPossiblePerRow).toBe(1);
    expect(cfg.widgets[0].widgets[0].layoutAttributes.width).toBe('100%');
  });
});

describe('configureWidgetsForLayout', () => {
  const layout = () => [
    [W(REF.leaderboard), W(REF.social), W(REF.trending)],
    [W(REF.browse), W(REF.calendar)],
  ];
  const refs = (rows: any[][]) => rows.map(r => r.map(w => w.widgetRef.split('.').pop()));

  it('configureWidgetsForLayout_allFlagsOn_keepsEverything', () => {
    const user = {
      gamificationEnabled: true,
      account: { enableSocialLearning: true, catalogsVisible: true },
    } as any;
    expect(refs(configureWidgetsForLayout(layout(), user))).toEqual([
      ['leaderboard', 'social', 'trending'],
      ['browsecatalog', 'calendar'],
    ]);
  });

  it.each([
    ['gamification', { gamificationEnabled: false, account: { enableSocialLearning: true, catalogsVisible: true } }, [['social', 'trending'], ['browsecatalog', 'calendar']]],
    ['social', { gamificationEnabled: true, account: { enableSocialLearning: false, catalogsVisible: true } }, [['leaderboard', 'trending'], ['browsecatalog', 'calendar']]],
    ['catalogsVisible', { gamificationEnabled: true, account: { enableSocialLearning: true, catalogsVisible: false } }, [['leaderboard', 'social', 'trending'], ['calendar']]],
  ])('configureWidgetsForLayout_%sOff_dropsOnlyThatWidget', (_n, user, expected) => {
    expect(refs(configureWidgetsForLayout(layout(), user as any))).toEqual(expected);
  });

  it('configureWidgetsForLayout_nullUser_dropsFlagGatedWidgetsKeepsOthers', () => {
    expect(refs(configureWidgetsForLayout(layout(), null))).toEqual([['trending'], ['calendar']]);
  });

  it('configureWidgetsForLayout_leaderboardUsesUserFlagNotAccount', () => {
    const user = { gamificationEnabled: false, account: { gamificationEnabled: true } } as any;
    expect(refs(configureWidgetsForLayout([[W(REF.leaderboard)]], user))).toEqual([[]]);
  });
});

describe('setupALMConfigEventListener', () => {
  const widgets = { a: { id: 'w-1' } } as any;
  let cleanup: (() => void) | undefined;
  afterEach(() => cleanup?.());

  const request = (detail: any) =>
    document.dispatchEvent(new CustomEvent('ALM_EB_GET_CONFIG', { detail }));
  const nextConfig = () =>
    new Promise<any>(resolve =>
      document.addEventListener('ALM_EB_SENT_CONFIG', e => resolve((e as CustomEvent).detail), {
        once: true,
      })
    );

  it('validWidget_dispatchesConfigPayloadWithUserAndAccount', async () => {
    asMock(g.getALMUser).mockResolvedValue({ user: { id: 'u1', account: { id: 'a1' } } });
    cleanup = setupALMConfigEventListener(widgets);
    const p = nextConfig();
    request({ widgetId: 'w-1' });
    expect(await p).toEqual({
      ALM_WidgetId: 'w-1',
      ALM_token: 'tok',
      ALM_primeApiUrl: 'https://api.example.com',
      ALM_locale: 'en-US',
      ALM_userId: 'u1',
      ALM_accountId: 'a1',
    });
  });

  it('validWidgetWithoutUser_dispatchesUndefinedIds', async () => {
    asMock(g.getALMUser).mockResolvedValue(undefined);
    cleanup = setupALMConfigEventListener(widgets);
    const p = nextConfig();
    request({ widgetId: 'w-1' });
    const detail = await p;
    expect(detail.ALM_userId).toBeUndefined();
    expect(detail.ALM_accountId).toBeUndefined();
    expect(detail.ALM_WidgetId).toBe('w-1');
  });

  it('unknownOrMissingWidgetId_dispatchesNothing', async () => {
    asMock(g.getALMUser).mockResolvedValue({ user: { id: 'u1' } });
    const sent = jest.fn();
    document.addEventListener('ALM_EB_SENT_CONFIG', sent);
    cleanup = setupALMConfigEventListener(widgets);
    request({ widgetId: 'other' });
    request({});
    request(undefined);
    await Promise.resolve();
    await Promise.resolve();
    document.removeEventListener('ALM_EB_SENT_CONFIG', sent);
    expect(sent).not.toHaveBeenCalled();
    expect(g.getALMUser).not.toHaveBeenCalled();
  });

  it('cleanup_removesListener', async () => {
    asMock(g.getALMUser).mockResolvedValue({ user: { id: 'u1' } });
    const off = setupALMConfigEventListener(widgets);
    off();
    request({ widgetId: 'w-1' });
    await Promise.resolve();
    expect(g.getALMUser).not.toHaveBeenCalled();
  });
});

describe('setupHTMLWidgetNavigationListener / navigateToPageHandler', () => {
  const widgets = { a: { id: 'w-1' } } as any;
  let cleanup: (() => void) | undefined;
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    cleanup = setupHTMLWidgetNavigationListener(widgets);
  });
  afterEach(() => cleanup?.());

  const navigate = (detail: any) =>
    document.dispatchEvent(new CustomEvent('ALM_EB_NAVIGATE', { detail }));
  const called = () =>
    Object.entries(almObject)
      .filter(([, fn]) => (fn as jest.Mock).mock.calls.length > 0)
      .map(([name]) => name);

  it.each([
    ['MYLEARNING', 'navigateToMyLearningPage'],
    ['SAVED_BY_ME', 'navigateToSavedByMePage'],
    ['CATALOG', 'navigateToCatalogPage'],
    ['SKILLS', 'navigateToSkillsPage'],
    ['HOME', 'navigateToHomePage'],
  ])('navigate_%s_callsOnlyThatNavigator', (page, fn) => {
    navigate({ widgetId: 'w-1', navigateToPage: page });
    expect(called()).toEqual([fn]);
    expect(almObject[fn]).toHaveBeenCalledWith();
  });

  it('navigate_customPageWithId_forwardsPageId', () => {
    navigate({ widgetId: 'w-1', navigateToPage: 'CUSTOM_PAGE', pageId: 'p1' });
    expect(almObject.navigateToCustomPage).toHaveBeenCalledWith('p1');
  });

  it('navigate_customPageWithoutId_logsAndSkips', () => {
    navigate({ widgetId: 'w-1', navigateToPage: 'CUSTOM_PAGE' });
    expect(called()).toEqual([]);
    expect(console.log).toHaveBeenCalledWith('Navigation failed: pageId is required for CUSTOM_PAGE');
  });

  it('navigate_trainingOverviewWithIds_forwardsBoth', () => {
    navigate({ widgetId: 'w-1', navigateToPage: 'TRAINING_OVERVIEW_PAGE', trainingId: 't1', instanceId: 'i1' });
    expect(almObject.navigateToTrainingOverviewPage).toHaveBeenCalledWith('t1', 'i1');
  });

  it.each([
    [{ trainingId: 't1' }],
    [{ instanceId: 'i1' }],
    [{}],
  ])('navigate_trainingOverviewMissingId_%j_logsAndSkips', extra => {
    navigate({ widgetId: 'w-1', navigateToPage: 'TRAINING_OVERVIEW_PAGE', ...extra });
    expect(called()).toEqual([]);
    expect(console.log).toHaveBeenCalledWith('Navigation failed: Id is required for TRAINING_OVERVIEW_PAGE');
  });

  it('navigate_instancePageWithTrainingId_forwardsId', () => {
    navigate({ widgetId: 'w-1', navigateToPage: 'INSTANCE_PAGE', trainingId: 't9' });
    expect(almObject.navigateToInstancePage).toHaveBeenCalledWith('t9');
  });

  it('navigate_instancePageWithoutTrainingId_logsAndSkips', () => {
    navigate({ widgetId: 'w-1', navigateToPage: 'INSTANCE_PAGE' });
    expect(called()).toEqual([]);
    expect(console.log).toHaveBeenCalledWith('Navigation failed: trainingId is required for INSTANCE_PAGE');
  });

  it('navigate_unknownPageOrWidget_doesNothing', () => {
    navigate({ widgetId: 'w-1', navigateToPage: 'NOPE' });
    navigate({ widgetId: 'other', navigateToPage: 'HOME' });
    navigate(undefined);
    expect(called()).toEqual([]);
  });

  it('navigate_savedByMeUnavailable_isSafe', () => {
    delete almObject.navigateToSavedByMePage;
    expect(() => navigate({ widgetId: 'w-1', navigateToPage: 'SAVED_BY_ME' })).not.toThrow();
  });

  it('cleanup_removesNavigationListener', () => {
    cleanup?.();
    cleanup = undefined;
    navigate({ widgetId: 'w-1', navigateToPage: 'HOME' });
    expect(called()).toEqual([]);
  });
});
