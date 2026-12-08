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
import { act, fireEvent, render, screen } from '@testing-library/react';
import ALMPrimeStrip from '@components/Widgets/ALMPrimeStrip/ALMPrimeStrip';
import {
  CARD_WIDTH,
  PrimeEvent,
  WidgetType,
  WidgetTypeNew,
} from '@utils/widgets/common';
import { COMPACT_CARD_LAYOUT, JOBAID } from '@utils/constants';

const mockUsePrimeStrip = jest.fn();
const mockUseFeedback = jest.fn();
const mockGetALMConfig = jest.fn();
const mockGetWidgetConfig = jest.fn();
const mockGetWindowObject = jest.fn();
const mockPrimeDispatchEvent = jest.fn();
const mockCardProps: Record<string, any> = {};

jest.mock('@hooks', () => ({
  usePrimeStrip: (widget: any, account: any) => mockUsePrimeStrip(widget, account),
}));
jest.mock('@hooks/feedback', () => ({ useFeedback: () => mockUseFeedback() }));
jest.mock('@utils/translationService', () => ({ GetTranslation: (key: string) => key }));
jest.mock('@utils/global', () => ({
  getALMConfig: () => mockGetALMConfig(),
  getALMObject: () => ({ navigateToSkillsPage: jest.fn() }),
  getWidgetConfig: () => mockGetWidgetConfig(),
  getWindowObject: () => mockGetWindowObject(),
  IsFlexibleWidth: () => false,
}));
jest.mock('@utils/widgets/utils', () => ({
  getHeading: () => ({ name: 'Strip', headerAriaLabel: 'Strip', link: '/l', seeAllLink: '/all' }),
  handleLinkClick: jest.fn(),
  handleKeyDownEvent: jest.fn(),
  isPrimeLearningObject: (obj: any) => obj && obj.loType !== undefined,
  isSkillInterestViewUpdate: () => false,
  sliceArrayIntoChunks: (arr: any[], chunkSize: number) => {
    const chunks: any[][] = [];
    for (let i = 0; i < arr.length; i += chunkSize) chunks.push(arr.slice(i, i + chunkSize));
    return chunks;
  },
  BASE_AOI_STRIP_COUNT: 2,
  MAX_AOI_STRIP_COUNT: 10,
}));
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  GetSkillsPageLink: () => '/skills',
  PrimeDispatchEvent: (...args: any[]) => mockPrimeDispatchEvent(...args),
}));
jest.mock('@utils/icons/LeftArrowSvg', () => ({ LEFT_ARROW_SVG: () => <svg /> }));
jest.mock('@utils/icons/DownArrowFilled', () => ({ DOWN_ARROW_FILLED: () => <svg /> }));
jest.mock('@utils/icons/EmptyCardSvg', () => ({ EMPTY_CARD_SVG: () => <svg /> }));
jest.mock('@utils/icons/SearchIconSvg', () => ({ SEARCH_ICON_SVG: () => <svg /> }));
jest.mock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2', () => ({
  __esModule: true,
  default: (props: any) => {
    mockCardProps[props.training.id] = props;
    return <div data-testid={`training-card-${props.training.id}`} />;
  },
}));
jest.mock('@components/Widgets/ALMBrowseCatalog', () => ({ ALMBrowseCatalog: () => <div /> }));
jest.mock('@components/ALMFeedback', () => ({ PrimeFeedbackWrapper: () => <div /> }));
jest.mock('@components/CustomPages/ALMWidgetLoader', () => ({
  ALMWidgetLoader: () => <div data-testid="widget-loader" />,
}));
jest.mock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper', () => ({
  handleLinkCLick: jest.fn(),
  canShowPrice: jest.fn(),
  launchPlayerHandler: jest.fn(),
  openJobAid: jest.fn(),
}));
jest.mock('@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper', () => ({
  getEmptyActionCardDetails: jest.fn(),
  isAnnouncementRecoUGWLinkEnable: jest.fn(),
  showActionElement: jest.fn(),
  showAddToMyLearning: jest.fn(),
  showAuthorInfo: jest.fn(),
  showDontRecommend: jest.fn(),
  showEffectivenessIndex: jest.fn(),
  showNavIcons: jest.fn(),
  showPRLInfo: jest.fn(),
  showProgressBar: jest.fn(),
  showRating: jest.fn(),
  showRecommendedReason: jest.fn(),
  showSkills: jest.fn(),
}));

const cardHelper = jest.requireMock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper');
const stripHelper = jest.requireMock('@components/Widgets/ALMPrimeStrip/ALMPrimeStrip.helper');

const account = { id: 'acc', templatesConfig: JSON.stringify({ loCardConfig: {} }) };
const user = { id: 'user-1' };

const makeWidget = (overrides: any = {}) =>
  ({
    id: 'w1',
    type: WidgetTypeNew.MYLEARNING,
    widgetRef: 'mylearning',
    attributes: { heading: 'x' },
    layoutAttributes: { id: 'strip', cardsToShow: 5, isFullRow: true },
    ...overrides,
  }) as any;

const makeItems = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `lo-${i}`, name: `Course ${i}`, loType: 'course' }));

let mockFetchMore: jest.Mock;
let handlers: Record<string, jest.Mock>;

const stripReturn = (overrides: any = {}) => ({
  fetchedAll: false,
  fetchingData: false,
  items: makeItems(20),
  maxStripCount: 0,
  skillName: '',
  fetchMore: mockFetchMore,
  firstFetchDone: true,
  addBookmarkHandler: handlers.add,
  removeBookmarkHandler: handlers.remove,
  removeItemFromList: handlers.removeItem,
  blockLORecommendationHandler: handlers.block,
  unblockLORecommendationHandler: handlers.unblock,
  enrollmentHandler: handlers.enroll,
  updateLearningObject: handlers.update,
  ...overrides,
});

const renderStrip = (props: any = {}) =>
  render(<ALMPrimeStrip widget={makeWidget()} account={account} user={user} {...props} />);

const holder = () => document.querySelector('[data-automationid="cb-cardHolder"]') as HTMLElement;
const leftBtn = () => document.getElementById('cb-leftNav') as HTMLButtonElement;
const rightBtn = () => document.getElementById('cb-rightNav') as HTMLButtonElement;

const scrollHolder = (m: { scrollLeft: number; offsetWidth?: number; scrollWidth?: number }) => {
  const el = holder();
  Object.defineProperty(el, 'scrollLeft', { value: m.scrollLeft, configurable: true });
  Object.defineProperty(el, 'offsetWidth', { value: m.offsetWidth ?? 1000, configurable: true });
  Object.defineProperty(el, 'scrollWidth', { value: m.scrollWidth ?? 100000, configurable: true });
  fireEvent.scroll(el);
};

const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

describe('ALMPrimeStrip — residual gaps', () => {
  beforeEach(() => {
    Object.keys(mockCardProps).forEach(k => delete mockCardProps[k]);
    mockFetchMore = jest.fn();
    handlers = {
      add: jest.fn().mockResolvedValue('added'),
      remove: jest.fn().mockResolvedValue('removed'),
      removeItem: jest.fn(),
      block: jest.fn().mockResolvedValue('blocked'),
      unblock: jest.fn().mockResolvedValue('unblocked'),
      enroll: jest.fn().mockResolvedValue('enrolled'),
      update: jest.fn(),
    };
    HTMLElement.prototype.scrollTo = jest.fn();
    mockUsePrimeStrip.mockReturnValue(stripReturn());
    mockUseFeedback.mockReturnValue({
      shouldLaunchFeedback: false,
      handleL1FeedbackLaunch: jest.fn(),
    });
    mockGetALMConfig.mockReturnValue({ _cardProperties: { height: 300, cardLayoutName: 'default' } });
    mockGetWidgetConfig.mockReturnValue({ isMobile: false });
    mockGetWindowObject.mockReturnValue({ innerWidth: 1200 });
    stripHelper.showNavIcons.mockReturnValue(true);
    stripHelper.showActionElement.mockReturnValue(false);
    stripHelper.showProgressBar.mockReturnValue(false);
    stripHelper.getEmptyActionCardDetails.mockReturnValue({});
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.useRealTimers();
    (console.error as jest.Mock).mockRestore?.();
  });

  describe('onScroll', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    it('scroll_pastLoadThreshold_fetchesMore', () => {
      renderStrip();
      mockFetchMore.mockClear();

      // 20 items, 5 per page → threshold (20 - 10) * CARD_WIDTH
      scrollHolder({ scrollLeft: 10 * CARD_WIDTH + 1 });

      expect(mockFetchMore).toHaveBeenCalledTimes(1);
    });

    it('scroll_exactlyAtLoadThreshold_doesNotFetchMore', () => {
      renderStrip();
      mockFetchMore.mockClear();

      scrollHolder({ scrollLeft: 10 * CARD_WIDTH });

      expect(mockFetchMore).not.toHaveBeenCalled();
    });

    it('scroll_whileFetching_ignoredCompletely', () => {
      mockUsePrimeStrip.mockReturnValue(stripReturn({ fetchingData: true }));
      renderStrip();
      mockFetchMore.mockClear();

      scrollHolder({ scrollLeft: 15 * CARD_WIDTH });
      advance(600);

      expect(mockFetchMore).not.toHaveBeenCalled();
      expect(leftBtn().disabled).toBe(true);
    });

    it('scroll_afterSettling_enablesLeftArrowOnlyAfterHalfSecond', () => {
      renderStrip();
      expect(leftBtn().disabled).toBe(true);

      scrollHolder({ scrollLeft: 3 * CARD_WIDTH });
      advance(499);
      expect(leftBtn().disabled).toBe(true);

      advance(1);
      expect(leftBtn().disabled).toBe(false);
      expect(rightBtn().disabled).toBe(false);
    });

    it('scroll_burst_restartsSettleTimer', () => {
      renderStrip();

      scrollHolder({ scrollLeft: 3 * CARD_WIDTH });
      advance(400);
      scrollHolder({ scrollLeft: 3 * CARD_WIDTH });
      advance(400);
      expect(leftBtn().disabled).toBe(true);

      advance(100);
      expect(leftBtn().disabled).toBe(false);
    });

    it('scroll_reachesEnd_disablesRightArrowAndKeepsLeftEnabled', () => {
      renderStrip();

      scrollHolder({ scrollLeft: 3 * CARD_WIDTH, offsetWidth: 1000, scrollWidth: 3 * CARD_WIDTH + 1000 });
      advance(500);

      expect(rightBtn().disabled).toBe(true);
      expect(leftBtn().disabled).toBe(false);
    });

    it('scroll_notAtEnd_rightArrowStaysEnabled', () => {
      renderStrip();

      scrollHolder({ scrollLeft: 3 * CARD_WIDTH, offsetWidth: 1000, scrollWidth: 3 * CARD_WIDTH + 1001 });
      advance(500);

      expect(rightBtn().disabled).toBe(false);
    });

    it('scroll_backToStart_disablesLeftArrowAgain', () => {
      renderStrip();
      scrollHolder({ scrollLeft: 3 * CARD_WIDTH });
      advance(500);
      expect(leftBtn().disabled).toBe(false);

      scrollHolder({ scrollLeft: 0 });
      advance(500);

      expect(leftBtn().disabled).toBe(true);
    });

    it('scroll_halfVisibleCard_snapsToNearestCardWithSmoothScroll', () => {
      renderStrip();

      scrollHolder({ scrollLeft: 3 * CARD_WIDTH + 10 });
      advance(500);

      expect(HTMLElement.prototype.scrollTo).toHaveBeenCalledWith({
        left: 3 * CARD_WIDTH,
        behavior: 'smooth',
      });
    });

    it('scroll_pastFirstPage_alignedToCard_doesNotSnap', () => {
      renderStrip();

      scrollHolder({ scrollLeft: 7 * CARD_WIDTH });
      advance(500);

      expect(HTMLElement.prototype.scrollTo).not.toHaveBeenCalled();
      expect(leftBtn().disabled).toBe(false);
    });

    it('scroll_pastFirstPage_halfVisibleCard_snapsToCardWithinCorrectPage', () => {
      renderStrip();

      scrollHolder({ scrollLeft: 7 * CARD_WIDTH + 10 });
      advance(500);

      expect(HTMLElement.prototype.scrollTo).toHaveBeenCalledWith({
        left: 7 * CARD_WIDTH,
        behavior: 'smooth',
      });
    });

    it('scroll_alignedToCard_doesNotSnap', () => {
      renderStrip();

      scrollHolder({ scrollLeft: 3 * CARD_WIDTH });
      advance(500);

      expect(HTMLElement.prototype.scrollTo).not.toHaveBeenCalled();
    });
  });

  describe('card callbacks', () => {
    const cardProps = () => mockCardProps['lo-0'];

    it.each([
      ['handleAddBookmark', 'add', 'added'],
      ['handleRemoveBookmark', 'remove', 'removed'],
      ['handleBlockLORecommendation', 'block', 'blocked'],
      ['handleUnblockLORecommendation', 'unblock', 'unblocked'],
    ])('%s_delegatesLoIdAndReturnsResult', async (propName, handlerKey, result) => {
      renderStrip();

      const returned = await cardProps()[propName]('lo-42');

      expect(handlers[handlerKey]).toHaveBeenCalledTimes(1);
      expect(handlers[handlerKey]).toHaveBeenCalledWith('lo-42');
      expect(returned).toBe(result);
    });

    it('handleLoEnrollment_delegatesLoAndInstanceIdAndReturnsResult', async () => {
      renderStrip();

      const returned = await cardProps().handleLoEnrollment('lo-1', 'inst-9');

      expect(handlers.enroll).toHaveBeenCalledWith('lo-1', 'inst-9');
      expect(returned).toBe('enrolled');
    });

    it.each([
      'handleAddBookmark',
      'handleRemoveBookmark',
      'handleBlockLORecommendation',
      'handleUnblockLORecommendation',
      'handleLoEnrollment',
    ])('%s_hookHandlerMissing_resolvesUndefined', async propName => {
      mockUsePrimeStrip.mockReturnValue(
        stripReturn({
          addBookmarkHandler: undefined,
          removeBookmarkHandler: undefined,
          blockLORecommendationHandler: undefined,
          unblockLORecommendationHandler: undefined,
          enrollmentHandler: undefined,
        })
      );
      renderStrip();

      await expect(cardProps()[propName]('lo-1', 'inst')).resolves.toBeUndefined();
    });

    it('handleLoNameClick_jobAid_opensJobAidWithResourceLocationAndSkipsLinkHandler', () => {
      const widget = makeWidget();
      renderStrip({ widget });
      const training = { id: 'lo-0', loType: JOBAID };

      cardProps().handleLoNameClick(training, 'resource-url');

      expect(cardHelper.openJobAid).toHaveBeenCalledTimes(1);
      expect(cardHelper.openJobAid).toHaveBeenCalledWith(training, 'resource-url');
      expect(cardHelper.handleLinkCLick).not.toHaveBeenCalled();
    });

    it('handleLoNameClick_course_navigatesViaLinkHandlerWithWidget', () => {
      const widget = makeWidget();
      renderStrip({ widget });
      const training = { id: 'lo-0', loType: 'course' };

      cardProps().handleLoNameClick(training, 'ignored');

      expect(cardHelper.handleLinkCLick).toHaveBeenCalledTimes(1);
      expect(cardHelper.handleLinkCLick).toHaveBeenCalledWith(training, widget);
      expect(cardHelper.openJobAid).not.toHaveBeenCalled();
    });

    it('handleActionClick_navigatesViaLinkHandlerWithWidget', () => {
      const widget = makeWidget();
      renderStrip({ widget });
      const training = { id: 'lo-0', loType: JOBAID };

      cardProps().handleActionClick(training);

      expect(cardHelper.handleLinkCLick).toHaveBeenCalledWith(training, widget);
      expect(cardHelper.openJobAid).not.toHaveBeenCalled();
    });

    it('card_receivesHookAndHelperCallbacksUnchanged', () => {
      renderStrip();

      expect(cardProps().removeItemFromList).toBe(handlers.removeItem);
      expect(cardProps().updateLearningObject).toBe(handlers.update);
      expect(cardProps().handlePlayerLaunch).toBe(cardHelper.launchPlayerHandler);
      expect(cardProps().handleL1FeedbackLaunch).toBe(
        mockUseFeedback.mock.results[0].value.handleL1FeedbackLaunch
      );
    });

    it('card_helperFlags_passedThroughByTheirOwnNames', () => {
      stripHelper.showProgressBar.mockReturnValue(true);
      stripHelper.showRating.mockReturnValue(true);
      stripHelper.showAddToMyLearning.mockReturnValue(true);
      stripHelper.showSkills.mockReturnValue(false);
      cardHelper.canShowPrice.mockReturnValue(true);

      renderStrip();

      expect(cardProps().showProgressBar).toBe(true);
      expect(cardProps().showRating).toBe(true);
      expect(cardProps().showAddToMyLearning).toBe(true);
      expect(cardProps().showSkills).toBe(false);
      expect(cardProps().showPrice).toBe(true);
    });

    it('card_normalStrip_showsSaveAction', () => {
      renderStrip();

      expect(cardProps().showSaveAction).toBe(true);
    });

    it('card_personalizedPathStrip_hidesSaveAction', () => {
      renderStrip({ widget: makeWidget({ widgetRef: WidgetType.PERSONALIZED_PATH_STRIP }) });

      expect(cardProps().showSaveAction).toBe(false);
    });

    it('card_recommendationItem_receivesReasonFromWrapperAndUnwrappedLearningObject', () => {
      const wrapped = {
        learningObject: { id: 'lo-r', loType: 'course', name: 'Reco' },
        reason: 'because',
        reasonModel: { kind: 'skill' },
      };
      mockUsePrimeStrip.mockReturnValue(stripReturn({ items: [wrapped] }));

      renderStrip();

      expect(mockCardProps['lo-r'].training).toBe(wrapped.learningObject);
      expect(mockCardProps['lo-r'].recoReason).toBe('because');
      expect(mockCardProps['lo-r'].recoReasonModel).toEqual({ kind: 'skill' });
    });
  });

  describe('MYLEARNING resize dispatch', () => {
    const mylearning = (layout: any, type = WidgetTypeNew.MYLEARNING) =>
      makeWidget({ type, layoutAttributes: { id: 'strip', cardsToShow: 5, ...layout } });

    it('fetchedAll_fewCardsAndNotFullRow_overridesCardsToShowAndDispatchesResize', () => {
      mockUsePrimeStrip.mockReturnValue(stripReturn({ fetchedAll: true, items: makeItems(3) }));
      const widget = mylearning({ isFullRow: false });

      renderStrip({ widget });

      expect(widget.layoutAttributes.overrideCardsToShow).toBe(true);
      expect(mockPrimeDispatchEvent).toHaveBeenCalledTimes(1);
      expect(mockPrimeDispatchEvent).toHaveBeenCalledWith(
        document,
        PrimeEvent.ALM_RESIZE_STRIP,
        false
      );
    });

    it('fetchedAll_cardCountEqualsCardsToShow_stillDispatches', () => {
      mockUsePrimeStrip.mockReturnValue(stripReturn({ fetchedAll: true, items: makeItems(5) }));

      renderStrip({ widget: mylearning({ isFullRow: false }) });

      expect(mockPrimeDispatchEvent).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['fullRow', { isFullRow: true }, 3, true, WidgetTypeNew.MYLEARNING],
      ['isFullRowUnset', {}, 3, true, WidgetTypeNew.MYLEARNING],
      ['moreCardsThanFit', { isFullRow: false }, 6, true, WidgetTypeNew.MYLEARNING],
      ['notFetchedAll', { isFullRow: false }, 3, false, WidgetTypeNew.MYLEARNING],
      ['otherWidgetType', { isFullRow: false }, 3, true, WidgetTypeNew.BOOKMARKS],
    ])('%s_noResizeDispatchAndNoOverride', (_name, layout, count, fetchedAll, type) => {
      mockUsePrimeStrip.mockReturnValue(stripReturn({ fetchedAll, items: makeItems(count) }));
      const widget = mylearning(layout, type);

      renderStrip({ widget });

      expect(mockPrimeDispatchEvent).not.toHaveBeenCalled();
      expect(widget.layoutAttributes.overrideCardsToShow).toBeUndefined();
    });
  });

  describe('loading cards', () => {
    it('fetching_compactLayout_showsConfiguredLoadingImageInsteadOfLoader', () => {
      mockGetALMConfig.mockReturnValue({
        _cardProperties: {
          height: 300,
          cardLayoutName: COMPACT_CARD_LAYOUT,
          cardLoadingImage: <i data-testid="compact-loading" />,
        },
      });
      mockUsePrimeStrip.mockReturnValue(stripReturn({ fetchingData: true, items: [] }));

      renderStrip();

      expect(screen.getAllByTestId('compact-loading')).toHaveLength(5);
      expect(screen.queryByTestId('widget-loader')).toBeNull();
    });

    it('fetching_defaultLayout_showsLoaderPerPlaceholderCard', () => {
      mockUsePrimeStrip.mockReturnValue(stripReturn({ fetchingData: true, items: [] }));

      renderStrip();

      expect(screen.getAllByTestId('widget-loader')).toHaveLength(5);
      expect(screen.queryByTestId('compact-loading')).toBeNull();
    });
  });

  describe('row layout', () => {
    it('numStripsTwo_tenItems_rendersTwoRowsOfFiveInOnePage', () => {
      mockUsePrimeStrip.mockReturnValue(stripReturn({ items: makeItems(10) }));
      const widget = makeWidget({ attributes: { heading: 'x', numStrips: 2 } });

      renderStrip({ widget });

      const rows = document.querySelectorAll('[data-page-index="0"] > div');
      expect(rows).toHaveLength(2);
      expect(rows[0].querySelectorAll('li')).toHaveLength(5);
      expect(rows[1].querySelectorAll('li')).toHaveLength(5);
      expect((rows[1] as HTMLElement).style.paddingTop).toBe('36px');
      expect((rows[0] as HTMLElement).style.paddingTop).toBe('0px');
    });

    it('noNumStrips_tenItems_rendersSingleRowPages', () => {
      mockUsePrimeStrip.mockReturnValue(stripReturn({ items: makeItems(10) }));

      renderStrip();

      expect(document.querySelectorAll('[data-page-index]')).toHaveLength(2);
      expect(document.querySelectorAll('[data-page-index="0"] > div')).toHaveLength(1);
    });
  });
});
