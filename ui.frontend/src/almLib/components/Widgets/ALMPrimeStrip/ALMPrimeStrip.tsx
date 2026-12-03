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
/* eslint-disable jsx-a11y/anchor-is-valid */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  CATALOG_CARD_HEIGHT,
  DEFAULT_MAX_CARDS,
  PrimeEvent,
  Widget,
  WidgetType,
  WidgetTypeNew,
} from '../../../utils/widgets/common';
import {
  BASE_AOI_STRIP_COUNT,
  IPrimeStripHeading,
  MAX_AOI_STRIP_COUNT,
  getHeading,
  handleKeyDownEvent,
  handleLinkClick,
  isPrimeLearningObject,
  isSkillInterestViewUpdate,
  sliceArrayIntoChunks,
} from '../../../utils/widgets/utils';

import { usePrimeStrip } from '../../../hooks';
import { SEARCH_ICON_SVG } from '../../../utils/inline_svg';
import { DOWN_ARROW_FILLED } from '../../../utils/icons/DownArrowFilled';
import { EMPTY_CARD_SVG } from '../../../utils/icons/EmptyCardSvg';
import { LEFT_ARROW_SVG } from '../../../utils/icons/LeftArrowSvg';
import { PrimeLearningObject, PrimeTemplateConfig } from '../../../models';
import {
  GetSkillsPageLink,
  PrimeDispatchEvent,
} from '../../../utils/widgets/base/EventHandlingBase';
import {
  IsFlexibleWidth,
  getALMConfig,
  getALMObject,
  getWidgetConfig,
  getWindowObject,
} from '../../../utils/global';
import styles from './ALMPrimeStrip.module.css';
import { GetTranslation } from '../../../utils/translationService';
import PrimeTrainingCardV2 from '../../Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2';
import {
  getEmptyActionCardDetails,
  isAnnouncementRecoUGWLinkEnable,
  showActionElement,
  showAuthorInfo,
  showDontRecommend,
  showEffectivenessIndex,
  showPRLInfo,
  showProgressBar,
  showRating,
  showRecommendedReason,
  showSkills,
  showAddToMyLearning,
  showNavIcons,
} from './ALMPrimeStrip.helper';
import {
  COMPACT_CARD_LAYOUT,
  INDIVIDUAL,
  JOBAID,
  MODE,
  update,
  VIEW,
} from '../../../utils/constants';
import { ALMBrowseCatalog } from '../ALMBrowseCatalog';
import {
  handleLinkCLick,
  canShowPrice,
  launchPlayerHandler,
  openJobAid,
} from '../../Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper';
import { PrimeFeedbackWrapper } from '../../ALMFeedback';
import { useFeedback } from '../../../hooks/feedback';
import { ALMWidgetLoader } from '../../CustomPages/ALMWidgetLoader';

export const EXTRA_PADDING = 36;
const ROLL_SCROLL_TIME = 1000;

export interface IPrimeStripElementMeta {
  numRows?: number;
  itemsPerRow: number;
  heightPerRow: number;
}

const nameId = 'cb-name';
const leftArrowId = 'cb-leftNav';
const rightArrowId = 'cb-rightNav';
const cardContainerId = 'cb-cardHolder';

const ALMPrimeStrip = (props: any) => {
  const { widget, doRefresh = false, aoiStripCount, account, user } = props;
  const rollContainer = useRef<HTMLDivElement>(null);
  const {
    fetchedAll,
    fetchingData,
    items,
    maxStripCount,
    skillName,
    fetchMore,
    firstFetchDone,
    addBookmarkHandler,
    removeBookmarkHandler,
    removeItemFromList,
    blockLORecommendationHandler,
    unblockLORecommendationHandler,
    enrollmentHandler,
    updateLearningObject,
  } = usePrimeStrip(widget, account);
  const [state, setState] = useState({
    heading: undefined as IPrimeStripHeading | undefined,
    containerWidth: '',
    numRows: 1,
    itemsPerPage: 1,
    enableArrows: true,
    cardContainerWidth: '',
    searchString: '',
    firstVisibleItemPosition: 0,
    loadingItemsNeeded: 0, //at max = itemsPerPage
    noResultsItemsNeeded: getWidgetConfig()?.isMobile ? 2 : 5,
    hideList: false,
    isSmoothScrolling: false,
    maxScrollWidthAvailable: Number.POSITIVE_INFINITY, //caching this instead of querying dom
    disableRightNavIcon: false,
    disableLeftNavIcon: false,
  });

  // Extract template configuration
  const templateConfig = account
    ? (JSON.parse(account?.templatesConfig || '{}') as PrimeTemplateConfig)
    : ({} as PrimeTemplateConfig);
  const {
    showSkillsInfo = true,
    showRatingInfo = true,
    showEnrollAction = true,
    showAuthorNameInfo = true,
  } = templateConfig?.loCardConfig || {};

  const {
    heading,
    containerWidth,
    numRows,
    itemsPerPage,
    enableArrows,
    cardContainerWidth,
    searchString,
    firstVisibleItemPosition,
    hideList,
    disableRightNavIcon,
    disableLeftNavIcon,
  } = state;

  const headerLabel =
    heading?.headerAriaLabel || (heading?.name ? String(heading.name).replace(/<[^>]*>/g, '') : '');
  const headingId = useMemo(() => {
    const safe = headerLabel
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `${nameId}-${safe || 'section'}`;
  }, [headerLabel]);
  const {
    feedbackTrainingId,
    trainingInstanceId,
    playerLaunchTimeStamp,
    shouldLaunchFeedback,
    handleL1FeedbackLaunch,
    fetchCurrentLo,
    getFilteredNotificationForFeedback,
    submitL1Feedback,
    closeFeedbackWrapper,
  } = useFeedback();

  const scrollTimeout = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    fetchMore();
  }, []);
  useEffect(() => {
    const { attributes, type, layoutAttributes } = widget;
    const numberOfCardsLoaded = items.length || 0;
    attributes!.numberOfCardsLoaded = numberOfCardsLoaded;
    const canHideList = [
      WidgetTypeNew.ADMIN_RECO,
      WidgetTypeNew.RECOMMENDATIONS_STRIP,
      WidgetTypeNew.BOOKMARKS,
      WidgetTypeNew.AOI_RECO,
      WidgetTypeNew.CATALOG_BROWSER,
      WidgetTypeNew.CATALOG,
      WidgetTypeNew.VIRTUAL_COACH,
      WidgetTypeNew.PERSONALIZED_PATH_STRIP,
    ].includes(type as WidgetTypeNew);

    if (firstFetchDone && numberOfCardsLoaded === 0 && canHideList) {
      setState(prevState => ({ ...prevState, hideList: true }));
      attributes!.isStripHidden = true;
    }

    if (
      fetchedAll &&
      type === WidgetTypeNew.MYLEARNING &&
      layoutAttributes?.cardsToShow! >= numberOfCardsLoaded &&
      layoutAttributes?.isFullRow === false
    ) {
      widget.layoutAttributes!.overrideCardsToShow = true;
      PrimeDispatchEvent(document, PrimeEvent.ALM_RESIZE_STRIP, false);
    }
  }, [firstFetchDone, items.length, fetchedAll]);

  useEffect(() => {
    if (!account) {
      return;
    }
    let stripMetaInfo: any;
    if (!heading || skillName) {
      stripMetaInfo = getHeading(widget, account, searchString, {
        skillName: skillName,
      });
      if (stripMetaInfo && widget.attributes!.disableLinks) {
        stripMetaInfo.link = undefined;
        stripMetaInfo.seeAllLink = undefined;
      }
    }

    if (!stripMetaInfo) {
      return;
    }
    const lastUpdated = new Date();
    widget.attributes!.heading = stripMetaInfo.name;
    setState(prevState => ({
      ...prevState,
      heading: stripMetaInfo,
      lastUpdated: lastUpdated,
    }));
  }, [widget, skillName, account]);
  const onResizeInternal = useCallback(() => {
    //for now taking the entire width, but this should change
    const stripMetaInfo = getStripMetaInfo(widget);
    const numRows = stripMetaInfo.numRows || 1;

    let numCardsToConsider = (widget?.layoutAttributes as any)?.cardsToShow || DEFAULT_MAX_CARDS;

    if (IsFlexibleWidth()) {
      const isMobile = getWidgetConfig()?.isMobile;
      if (isMobile && widget?.layoutAttributes?.isFullRow) {
        numCardsToConsider = 2;
      }
    }
    const itemsPerPage = numCardsToConsider * numRows;

    const containerWidth =
      Math.min(getWindowObject().innerWidth, numCardsToConsider * CARD_WIDTH) + 'px';
    const cardContainerWidth = numCardsToConsider * CARD_WIDTH + 'px';

    setState(prevState => ({
      ...prevState,
      numRows,
      itemsPerPage,
      containerWidth,
      cardContainerWidth,
      enableArrows,
    }));
    // updateTotalItems();
  }, [numRows, itemsPerPage, containerWidth, cardContainerWidth, enableArrows]);
  useEffect(() => {
    onResizeInternal();
  }, [doRefresh]);

  const getLoadingCards = useCallback(() => {
    const arr = getRowArrsByPageArr(Array.from({ length: itemsPerPage * numRows }));

    return arr.map((rowArrs, _pageIdx) => {
      return (
        <div
          className={styles.stripCardContainerPage}
          style={{
            width: cardContainerWidth,
          }}
          data-page-index={_pageIdx}
          key={`loading-${_pageIdx}`}
        >
          {rowArrs.map((rowArr, _rowIdx) => {
            return (
              <div
                className={styles.stripCardContainerPageRow}
                style={{ paddingTop: `${_rowIdx > 0 ? 20 : 0}px` }}
                key={_pageIdx + '_' + _rowIdx}
              >
                <ul>
                  {rowArr.map((element, idx) => {
                    return (
                      <li
                        key={_pageIdx + '_' + _rowIdx + '_' + idx}
                        data-index={_pageIdx + '_' + _rowIdx + '_' + idx}
                      >
                        <div className={styles.loadingCard}>
                          {/* Use custom card SVG for compact layout; otherwise, use ALMWidgetLoader */}
                          {getALMConfig()?._cardProperties?.cardLayoutName ===
                          COMPACT_CARD_LAYOUT ? (
                            getALMConfig()._cardProperties.cardLoadingImage
                          ) : (
                            <ALMWidgetLoader />
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      );
    });
  }, [itemsPerPage, numRows]);
  const pageTemplate = useCallback(
    (rowsArrByPage: any[][], _pageIdx: number, widgetType: WidgetTypeNew) => {
      const isBrowseCatalogWidget = widget.type === WidgetTypeNew.CATALOG_BROWSER;
      const stripMetaInfo = getStripMetaInfo(widget);
      return (
        <div
          className={styles.stripCardContainerPage}
          style={{
            width: cardContainerWidth,
          }}
          data-page-index={_pageIdx}
          key={_pageIdx}
        >
          {rowsArrByPage.map((rowArr, _rowIdx) => {
            return (
              <div
                className={styles.stripCardContainerPageRow}
                style={{ paddingTop: `${_rowIdx > 0 ? EXTRA_PADDING : 0}px` }}
                key={_pageIdx + '_' + _rowIdx}
              >
                <ul>
                  {rowArr.map((element, idx) => {
                    const item = isPrimeLearningObject(element.learningObject)
                      ? (element.learningObject as PrimeLearningObject)
                      : element;
                    return (
                      <li
                        key={`${item.id}_${widgetType}`}
                        data-index={_pageIdx + '_' + _rowIdx + '_' + idx}
                      >
                        <div
                          className={`${styles.loCard} ${
                            isBrowseCatalogWidget ? styles.catalogCard : ''
                          }`}
                        >
                          {getItemTemplate(widget, item, idx, element)}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      );
    },
    [items.length, cardContainerWidth]
  );
  const getRowArrsByPageArr = useCallback(
    items => {
      const rowArrsByPageArr: any[][][] = [];
      const itemsPerRow = itemsPerPage / numRows;
      const pageSlicedElementsArr: any[][] = sliceArrayIntoChunks(items, itemsPerPage);
      for (let ii = 0; ii < pageSlicedElementsArr.length; ii++) {
        const rowSlicedElementsArrPerPage: any[] = sliceArrayIntoChunks(
          pageSlicedElementsArr[ii],
          itemsPerRow
        );
        //this is to show empty card on the second row
        if (
          numRows === 2 &&
          showActionElement(widget, account) &&
          rowSlicedElementsArrPerPage.length > 0 &&
          fetchedAll &&
          (!rowSlicedElementsArrPerPage[1] || rowSlicedElementsArrPerPage[1].length < itemsPerRow)
        ) {
          rowSlicedElementsArrPerPage[1] = [
            { actionElement: true, isSecondRowAction: true } as never,
          ];
        }
        rowArrsByPageArr.push(rowSlicedElementsArrPerPage);
      }
      return rowArrsByPageArr;
    },
    [itemsPerPage, numRows, items.length]
  );

  const getStripMetaInfo = (widget: Widget): IPrimeStripElementMeta => {
    let numRows = widget.attributes?.numStrips;
    if (!numRows) {
      if (
        widget.widgetRef == WidgetType.TRENDING_RECO ||
        widget.widgetRef == WidgetType.DISCOVERY_RECO
      )
        numRows = 2;
      else numRows = 1;

      numRows = 1;
    }

    const retval: IPrimeStripElementMeta = {
      numRows: numRows,
      itemsPerRow:
        widget.attributes?.numCards || widget.layoutAttributes?.cardsToShow || DEFAULT_MAX_CARDS,
      heightPerRow:
        WidgetTypeNew.CATALOG_BROWSER === widget.type
          ? CATALOG_CARD_HEIGHT
          : getALMConfig()?._cardProperties?.height || CARD_HEIGHT,
    };
    return retval;
  };

  const fetchIfNeeded = useCallback(
    (firstVisibleItemPosition: number) => {
      if (
        !fetchingData &&
        items.length &&
        items.length - firstVisibleItemPosition < itemsPerPage * 2
      ) {
        fetchMore();
      }
    },
    [itemsPerPage, items.length, fetchingData]
  );

  useEffect(() => {
    fetchIfNeeded(firstVisibleItemPosition);
  }, [items.length, firstVisibleItemPosition]);
  const resetSearch = () => {
    // (this.shadowRoot?.getElementById('search-input') as HTMLInputElement).value = '';
    // this.onInit();
  };

  const getFirstVisibleItemAfterSwipe = useCallback(
    (offsetLeftToUse: number): number => {
      //get the page which contains it
      const itemsPerRow = itemsPerPage / numRows;
      const oneItemWidth = CARD_WIDTH;
      const numItems = Math.round(offsetLeftToUse / oneItemWidth);
      const numPages = Math.floor(numItems / itemsPerRow);
      const retval = numPages * itemsPerPage + (numItems % itemsPerRow);
      //console.log("getFirstVisibleItemAfterSwipe offsetLeftToUse: ", offsetLeftToUse, "numItems: ", numItems, " firstVisibleReturned:", retval);
      return retval;
    },
    [itemsPerPage, numRows]
  );
  const rollAPage = useCallback(
    (right: boolean) => {
      let firstVisibleItemPosition_local = firstVisibleItemPosition;
      if (right) {
        firstVisibleItemPosition_local += itemsPerPage;
        fetchIfNeeded(firstVisibleItemPosition);
      } else {
        firstVisibleItemPosition_local -= itemsPerPage;
      }
      if (firstVisibleItemPosition < 0) {
        firstVisibleItemPosition_local = 0;
      }
      scrollTo(firstVisibleItemPosition_local, false, ROLL_SCROLL_TIME);
    },
    [firstVisibleItemPosition, itemsPerPage, items.length, fetchIfNeeded]
  );
  const scrollTo = useCallback(
    (firstVisibleItemPosition: number, smoothScrolling: boolean, scrollTime: number) => {
      const positionToUse = getItemOffsetLeft(
        firstVisibleItemPosition,
        smoothScrolling,
        itemsPerPage,
        numRows
      );
      if (positionToUse != rollContainer.current?.scrollLeft) {
        rollContainer.current?.scrollTo({
          left: positionToUse,
          behavior: 'smooth',
        });
      }
      setState(prevState => ({
        ...prevState,
        firstVisibleItemPosition,
      }));
    },
    [itemsPerPage, numRows]
  );

  const getItemOffsetLeft = useCallback(
    (
      firstVisibleItemPosition: number,
      smoothScrolling: boolean,
      itemsPerPage: number,
      numRows: number
    ): number => {
      //get the page which contains it
      const itemsPerRow = itemsPerPage / numRows;
      const pageIdx = Math.floor(firstVisibleItemPosition / itemsPerPage);
      let smoothScrollingPartialCards = 0;
      if (smoothScrolling) {
        //find the nearest card
        smoothScrollingPartialCards = firstVisibleItemPosition % itemsPerRow;
        //console.log("smoothScrollingPartialCards", smoothScrollingPartialCards);
      }
      return (pageIdx * itemsPerRow + smoothScrollingPartialCards) * CARD_WIDTH;
    },
    [itemsPerPage, numRows]
  );
  const onScroll = useCallback(
    (event: any) => {
      if (fetchingData) return;
      const { target } = event;
      if ((items.length - (itemsPerPage + 5)) * CARD_WIDTH < target.scrollLeft) {
        fetchMore();
      }
      if (scrollTimeout.current) {
        clearTimeout(scrollTimeout.current);
      }
      //this will be exexuted once the scrolls stops
      scrollTimeout.current = setTimeout(() => {
        setState(prevState => {
          const { scrollLeft, offsetWidth, scrollWidth } = target;
          const disableLeftNavIcon = scrollLeft === 0;
          const disableRightNavIcon = scrollLeft + offsetWidth === scrollWidth;
          const firstVisibleItemPosition = disableLeftNavIcon
            ? 0
            : getFirstVisibleItemAfterSwipe(scrollLeft);
          //NOTE: THis is to handle HAlf visible cards
          if (scrollLeft !== firstVisibleItemPosition * CARD_WIDTH) {
            const positionToScroll = getFirstVisibleItemAfterSwipe(target.scrollLeft);
            scrollTo(positionToScroll, true, ROLL_SCROLL_TIME);
          }
          return {
            ...prevState,
            disableRightNavIcon,
            firstVisibleItemPosition,
            disableLeftNavIcon,
          };
        });
      }, 500);
    },
    [
      itemsPerPage,
      items.length,
      fetchingData,
      firstVisibleItemPosition,
      fetchMore,
      getFirstVisibleItemAfterSwipe,
    ]
  );

  const isLeftNavIconDisabled = useCallback((): boolean => {
    return firstVisibleItemPosition === 0 || disableLeftNavIcon;
  }, [firstVisibleItemPosition, disableLeftNavIcon]);

  const isRightNavIconDisabled = useCallback((): boolean => {
    //if the list contains less items than itemsper page * numRows, then disable
    return (
      items.length <= itemsPerPage ||
      (firstVisibleItemPosition + itemsPerPage >= items.length && fetchedAll) ||
      disableRightNavIcon
    );
  }, [
    firstVisibleItemPosition,
    items.length,
    itemsPerPage,
    numRows,
    disableRightNavIcon,
    doRefresh,
  ]);

  const getStripLink = (
    id: string,
    automationdid: string,
    classToApply: string,
    labelKey: string,
    link: string
  ) => {
    return (
      <a
        className={classToApply}
        tabIndex={0}
        id={id}
        data-automationdid={automationdid}
        aria-label={GetTranslation(labelKey)}
        onClick={event => handleLinkClick(event, link)}
        onKeyDown={event => handleKeyDownEvent(event, link)}
      >
        {GetTranslation(labelKey)}
      </a>
    );
  };

  const containerHeadWithIconsHtml = () => {
    const headerAriaLabel = headerLabel;
    return (
      <>
        {heading?.name ? (
          <div className={styles.stripHeader}>
            <div className={styles.stripHeaderLeft}>
              {heading?.icon ? <div className={styles.stripHeaderIcon}>{heading?.icon}</div> : null}
              <div>
                <div className={styles.stripHeaderNameContainer}>
                  <h2 className={styles.stripContainerName}>
                    <a
                      href="#"
                      className={`${styles.stripContainerName} ${heading?.headingClass}`}
                      id={headingId}
                      data-automationid={headerAriaLabel}
                      title={headerAriaLabel}
                      style={{
                        cursor: heading?.link ? 'pointer' : '',
                      }}
                      dangerouslySetInnerHTML={{ __html: heading?.name! }}
                      onClick={event => handleLinkClick(event, heading?.link)}
                      data-skip-link-target={widget.layoutAttributes?.id}
                    />
                  </h2>
                  {heading?.showNewTag ? (
                    <span className={styles.stripHeaderNewTag}>
                      {GetTranslation('alm.text.new')}
                    </span>
                  ) : null}
                </div>
                {heading?.description ? (
                  <div
                    title={heading?.description}
                    data-automationid={`${headingId}-description`}
                    aria-label={heading?.description}
                    className={styles.stripHeaderDescription}
                  >
                    {heading?.description}
                  </div>
                ) : null}
              </div>
            </div>
            <div className={styles.stripHeaderRight}>
              {heading?.showAOIExploreLinks &&
                isSkillInterestViewUpdate() &&
                (!widget.attributes?.view || widget.attributes?.view !== INDIVIDUAL) && (
                  <>
                    {getStripLink(
                      'primelxp-view-skills',
                      'primelxp-view-skills',
                      `${styles.seeAll} ${styles.view}`,
                      'lo.strip.view',
                      `${GetSkillsPageLink()}?${MODE}=${VIEW}`
                    )}
                    <span className={`${styles.seeAll} ${styles.view}`}>/</span>
                    {getStripLink(
                      'primelxp-update-skills',
                      'primelxp-update-skills',
                      styles.seeAll,
                      'lo.strip.update',
                      `${GetSkillsPageLink()}?${MODE}=${update}`
                    )}
                  </>
                )}
              {heading?.seeAllLink &&
                getStripLink(
                  `${nameId}-see-all`,
                  `${nameId}-see-all`,
                  styles.seeAll,
                  'text.viewAll',
                  heading?.seeAllLink
                )}
              {getNavIcons()}
            </div>
          </div>
        ) : null}
      </>
    );
  };

  const getNavIcons = () => {
    const rightNavIconDisabled = isRightNavIconDisabled();
    const leftNavIconDisabled = isLeftNavIconDisabled();
    const headingName = heading?.headerAriaLabel || heading?.name;
    if (!showNavIcons(widget, getWidgetConfig()?.isMobile)) return null;
    if (rightNavIconDisabled && leftNavIconDisabled) return null;
    return (
      <div>
        <button
          id={leftArrowId}
          data-automationid={leftArrowId}
          disabled={leftNavIconDisabled}
          aria-label={`${headingName}, ${GetTranslation('text.leftNavigation')}`}
          aria-disabled={leftNavIconDisabled}
          onClick={() => rollAPage(false)}
          className={`${styles.navIcon} ${styles.left}`}
        >
          {<LEFT_ARROW_SVG />}
        </button>
        <button
          id={rightArrowId}
          data-automationid={rightArrowId}
          disabled={rightNavIconDisabled}
          aria-label={`${headingName}, ${GetTranslation('text.rightNavigation')}`}
          aria-disabled={rightNavIconDisabled}
          onClick={() => rollAPage(true)}
          className={`${styles.navIcon}`}
        >
          {<LEFT_ARROW_SVG />}
        </button>
      </div>
    );
  };

  const getFooterTemplate = useCallback(() => {
    const stripNum = widget.attributes?.stripNum;
    const stipCount = maxStripCount;
    const config = getALMObject();
    if (
      stripNum &&
      (stripNum == BASE_AOI_STRIP_COUNT || (stripNum == 1 && stipCount == 1)) &&
      aoiStripCount === 0
    ) {
      return (
        <div id="primelxp-container-footer-strip2" className={styles.extraActionContainer}>
          {heading?.showAOIExploreLinks && isSkillInterestViewUpdate() ? (
            <span>
              <a
                href="javascript:void(0)"
                data-automationid="primelxp-view-skills"
                onClick={() => {
                  config.navigateToSkillsPage(VIEW);
                }}
                className={styles.skillLinkReco}
              >
                {GetTranslation('lo.strip.view')}
              </a>
              /
              <a
                href="javascript:void(0)"
                data-automationid="primelxp-update-skills"
                onClick={() => {
                  config.navigateToSkillsPage(update);
                }}
                className={styles.skillLinkReco}
              >
                {GetTranslation('lo.strip.update')}
              </a>
            </span>
          ) : (
            ''
          )}
          {stipCount > 2 ? (
            <div className={styles.loadMoreButtonContainer}>
              <button
                className={styles.loadMoreButton}
                id="primelxp-aoi-strip-showmore-button"
                data-automationid="primelxp-aoi-strip-showmore-button"
                onClick={loadMoreAoiStrips}
              >
                <span>{GetTranslation('viewMore')}</span>
                {<DOWN_ARROW_FILLED />}
              </button>
            </div>
          ) : (
            ''
          )}
        </div>
      );
    }
    if (
      stripNum &&
      stripNum > 2 &&
      (stripNum == stipCount || stripNum == MAX_AOI_STRIP_COUNT) &&
      aoiStripCount &&
      aoiStripCount > 0
    ) {
      return (
        <div className={styles.extraActionContainer}>
          {isSkillInterestViewUpdate() ? (
            <span>
              <a
                href="javascript:void(0)"
                data-automationid="primelxp-view-skills"
                className={styles.skillLinkReco}
                onClick={() => {
                  config.navigateToSkillsPage(VIEW);
                }}
              >
                {GetTranslation('lo.strip.view')}
              </a>
              /
              <a
                href="javascript:void(0)"
                data-automationid="primelxp-update-skills"
                // data-reflink={`${GetSkillsPageLink()}?mode=update`}
                className={styles.skillLinkReco}
                onClick={() => {
                  config.navigateToSkillsPage(update);
                }}
              >
                {GetTranslation('lo.strip.update')}
              </a>
            </span>
          ) : (
            ''
          )}
        </div>
      );
    }
  }, [maxStripCount, heading, aoiStripCount]);

  const loadMoreAoiStrips = useCallback(() => {
    const stripCount = maxStripCount || 0;
    const eventDetail = {
      maxStripCount: stripCount,
    };
    PrimeDispatchEvent(document, PrimeEvent.LOAD_EXTRA_STRIPS, false, eventDetail);
  }, [maxStripCount]);

  const handleAddBookmark = async (loId: string) => {
    return addBookmarkHandler && (await addBookmarkHandler(loId));
  };
  const handleRemoveBookmark = async (loId: string) => {
    return removeBookmarkHandler && (await removeBookmarkHandler(loId));
  };

  const handleBlockLORecommendation = async (loId: string) => {
    return blockLORecommendationHandler && (await blockLORecommendationHandler(loId));
  };
  const handleUnblockLORecommendation = async (loId: string) => {
    return unblockLORecommendationHandler && (await unblockLORecommendationHandler(loId));
  };
  const handleLoEnrollment = async (loId: string, loInstanceId: string) => {
    return enrollmentHandler && (await enrollmentHandler(loId, loInstanceId));
  };

  const getEmptyCardTemplate = useCallback(
    (isSecondRowAction?: boolean) => {
      // For single-row widgets, always show "Start Learning" (original behavior).
      // For two-row widgets, row 0 (isSecondRowAction=false) shows "Go To Catalog"
      // and row 1 (isSecondRowAction=true) shows "Start Learning".
      const effectiveIsSecondRow = numRows !== 2 ? true : isSecondRowAction;
      const { actionLink, actionHelpText, actionText, actionLinkHeading } =
        getEmptyActionCardDetails(widget, items, effectiveIsSecondRow);

      const showFullCard =
        (showSkillsInfo || showRatingInfo) && showEnrollAction && showAuthorNameInfo;

      return (
        <div className={styles.emptyCard}>
          {showFullCard && (
            <div className={styles.emptyCardImageContainer}>{<EMPTY_CARD_SVG />}</div>
          )}
          <div className={styles.emptyCardMessageContainer}>
            <h2 className={`${styles.emptyCardHeading} ${styles.ellipsis}`}>{actionLinkHeading}</h2>
            <p className={`${styles.emptyCardHelper} ${styles.ellipsis}`}>{actionHelpText}</p>
            <a
              className={`${styles.emptyCardLink} ${styles.ellipsis}`}
              data-automationid="primelxp-lo-link"
              href="javascript:void(0)"
              onClick={event => handleLinkClick(event, actionLink)}
            >
              {actionText}
            </a>
          </div>
        </div>
      );
    },
    [
      items.length,
      widget,
      account,
      numRows,
      showSkillsInfo,
      showRatingInfo,
      showEnrollAction,
      showAuthorNameInfo,
    ]
  );
  const getItemTemplate = (widget: Widget, item: any, index: number, arrayItem: any) => {
    const isBrowseCatalogWidget = widget.type === WidgetTypeNew.CATALOG_BROWSER;
    if (isBrowseCatalogWidget) {
      return (
        <ALMBrowseCatalog
          widget={widget}
          catalog={item}
          account={account}
          user={user}
          index={index}
        ></ALMBrowseCatalog>
      );
    }
    if (item.actionElement) {
      return getEmptyCardTemplate(item.isSecondRowAction);
    }
    return (
      <PrimeTrainingCardV2
        widget={widget}
        training={item}
        showProgressBar={showProgressBar(item)}
        showDontRecommend={showDontRecommend(widget, account)}
        showSkills={showSkills(widget)}
        showPRLInfo={showPRLInfo(widget)}
        showRating={showRating(item, account)}
        showEffectivenessIndex={showEffectivenessIndex(item, account)}
        showRecommendedReason={showRecommendedReason(widget, item)}
        showAuthorInfo={showAuthorInfo(item)}
        showPrice={canShowPrice(item, account)}
        enableAnnouncementRecoUGWLink={isAnnouncementRecoUGWLinkEnable(widget, account)}
        recoReason={arrayItem?.reason}
        recoReasonModel={arrayItem?.reasonModel}
        account={account}
        user={user}
        handleAddBookmark={handleAddBookmark}
        handleRemoveBookmark={handleRemoveBookmark}
        removeItemFromList={removeItemFromList}
        handleBlockLORecommendation={handleBlockLORecommendation}
        handleUnblockLORecommendation={handleUnblockLORecommendation}
        handleLoEnrollment={handleLoEnrollment}
        updateLearningObject={updateLearningObject}
        handleLoNameClick={handleLoNameClick}
        handleActionClick={handleActionClick}
        handlePlayerLaunch={launchPlayerHandler}
        handleL1FeedbackLaunch={handleL1FeedbackLaunch}
        showAddToMyLearning={showAddToMyLearning(widget)}
        showSaveAction={widget.widgetRef !== WidgetType.PERSONALIZED_PATH_STRIP}
      ></PrimeTrainingCardV2>
    );
  };

  const handleLoNameClick = (training: PrimeLearningObject, resourceLocation?: string) => {
    if (training.loType === JOBAID) {
      openJobAid(training, resourceLocation);
      return;
    }
    handleLinkCLick(training, widget);
  };
  const handleActionClick = (training: PrimeLearningObject) => {
    handleLinkCLick(training, widget);
  };
  return (
    <>
      {shouldLaunchFeedback && (
        <PrimeFeedbackWrapper
          trainingId={feedbackTrainingId}
          trainingInstanceId={trainingInstanceId}
          playerLaunchTimeStamp={playerLaunchTimeStamp}
          fetchCurrentLo={fetchCurrentLo}
          getFilteredNotificationForFeedback={getFilteredNotificationForFeedback}
          submitL1Feedback={submitL1Feedback}
          closeFeedbackWrapper={closeFeedbackWrapper}
        />
      )}
      <section
        style={{
          display: hideList ? 'none' : '',
        }}
        role="region"
        aria-labelledby={headingId}
        className={styles.stripContainer}
      >
        {containerHeadWithIconsHtml()}
        <div
          id={cardContainerId}
          data-automationid={cardContainerId}
          className={styles.stripCardContainer}
          ref={rollContainer}
          onScroll={onScroll}
          tabIndex={0}
          aria-label={headerLabel}
        >
          {getRowArrsByPageArr(items).map((rowArrs, _pageIdx) =>
            pageTemplate(rowArrs, _pageIdx, widget.type!)
          )}
          {fetchingData && getLoadingCards()}
        </div>
        {getFooterTemplate()}
      </section>
    </>
  );
};

export default ALMPrimeStrip;
