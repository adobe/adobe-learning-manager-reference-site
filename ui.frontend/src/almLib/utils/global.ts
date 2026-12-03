/**
Copyright 2021 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/

import {
  PrimeAccount,
  PrimeExtension,
  PrimeLearningObject,
  PrimeLearningObjectResource,
} from '../models/PrimeModels';
import { RestAdapter } from './restAdapter';
import { convertToLearnerDesktopParams } from './urlConv';
import { InitThemeData } from './themes';
import { SetupAccountTerminologies } from './translationService';
import { theme as darkTheme } from '@react-spectrum/theme-dark';
import { theme as lightTheme } from '@react-spectrum/theme-light';
import {
  ALM_LEARNER_UPDATE_URL,
  AUTHOR_ID_STR,
  AUTO_CORRECT_MODE,
  AUTUMN_THEME,
  CARNIVAL_THEME,
  CART_DATA,
  CPENEW,
  DEFAULT_THEME,
  FILTER,
  PEBBLES_THEME,
  SEPARATOR,
  TILE_VIEW,
  VIVID_THEME,
  WINTER_SKY_THEME,
} from './constants';
import { CardProperties, IThemeData, Widget } from './widgets/common';
import { JsonApiParse } from './jsonAPIAdapter';
import { ApplyInjectables } from './widgets/utils';
import { getLoViewRefLink } from '../components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper';
import { SendLinkEvent } from './widgets/base/EventHandlingBase';
import { CatalogFilterState } from '../store/reducers/catalog';
import { convertStringToObject } from './catalog';
import { initWidgetHelperALM } from './widgetHelperALM';
import { JNLExperienceBuilderConfig, JNLPublicContentConfig } from '../models';
import { storeActionInNonLoggedMode } from './overview';
const _fontLoading = require('./fontLoading');

export interface PrimeTheme {
  tileColors: Array<string>;
  primaryColor: string;
  secondaryColor: string;
  neutralColors: Array<string>;
  themeOverrides: IThemeData;
  primeThemeColors?: PrimeThemeColors;
  name: string;
  sidebarColor: string;
  sidebarIconColor: string;
  brandColor: string;
  homePageBackgroundColor?: string;
  homePageBackgroundImage?: string;
  fonts?: ExternalFont;
  cssUrl?: string;
}

export interface ExternalFont {
  fontName: string;
  fontFace: string;
}
export interface PrimeThemeColors {
  backgroundColor: string;
  color: string;
  subtleText: string;
  textAreaBorder: string;
  textAreaBackground: string;
}
export interface PrimeThemeData {
  id: string;
  name: string;
  url: string;
  className: string;
  brandColor: string;
  sidebarIconColor: string;
  sidebarColor: string;
  widgetPrimaryColor: string;
}

export interface PrimeConfig {
  accountId?: string;
  authorMode?: boolean;
  almBaseURL: string;
  primeApiURL: string;
  primeCdnTrainingBaseEndpoint: string;
  esBaseUrl: string;
  accessToken: string;
  csrfToken: string;
  nativeExtensionToken?: string;
  baseUrl: string;
  instancePath: string;
  homePath: string;
  catalogPath: string;
  trainingOverviewPath: string;
  authorPath: string;
  communityPath: string;
  communityBoardsPath: string;
  communityBoardDetailsPath: string;
  commerceBasePath: string;
  locale: string;
  pageLocale: string;
  almCdnBaseUrl: string;
  commerceURL: string;
  graphqlProxyPath: string;
  usageType: 'aem-sites' | 'aem-es' | 'aem-commerce';
  accountData: string;
  useSyncedAccountData?: boolean;
  commerceStoreName: string;
  frontendResourcesPath: string;
  mountingPoints: {
    [key: string]: string;
  };
  themeData: PrimeTheme;
  hideBackButton: boolean;
  hideSearchInput: boolean;
  hideSearchClearButton: boolean;
  handleShareExternally: boolean;
  handleLinkedInContentExternally: boolean;
  useConfigLocale: boolean;
  widgetConfig?: WidgetConfig;
  theme: IThemeData;
  _cardProperties: CardProperties;
  homePageLayoutConfig?: HomePageLayoutConfig;
  customInjections: PrimeInjection;
  defaultCatalogSort?: string;
  learnerDesktopApp?: boolean;
  learnerMobileApp?: boolean;
  customLoaderImage?: string;
  guest?: boolean;
  nonLoggedInEBConfig?: JNLExperienceBuilderConfig;
  nlPublicContentConfig?: JNLPublicContentConfig;
  customDomain: string;
}

export interface HomePageLayoutConfig {
  layoutMode: '';
  widgets: [];
}

export interface PrimeInjection {
  tileColors: string[];
  homePageBackground: string;
}

export interface WidgetConfig {
  displayType?: string;
  pageSetting: Widget;
  customizationUrl?: string;
  // _contentsHostName: string;
  // _contentsParentPath: string;
  ignoreHigherOrderLOEnrollment?: boolean;
  emitPageLinkEvents?: string | boolean;
  emitPlayerLaunchEvent?: boolean;
  sessionUid?: string;
  isMobile?: boolean;
  fixedWidth?: boolean;
  disableLinks?: boolean;
  emitL1FeedbackLaunchEvent?: boolean;
  locale?: string;
  disableLeaderBoardWidgetLink?: boolean;
  disableSocialWidgetLink?: boolean;
  hideSkillInterestViewUpdate?: boolean;
  isLoadedInsideApp?: boolean;
  notAllowedExtensionTypes?: string[];
  enableAnnouncementRecoUGWLink: boolean;
}

export interface ALM {
  getALMConfig: Function;
  navigateToCustomPage: Function;
  navigateToTrainingOverviewPage: Function;
  navigateToInstancePage: Function;
  navigateToModulePage: Function;
  updateModuleIdInUrl: Function;
  navigateToBoardDetailsPage: Function;
  navigateToBoardsPage: Function;
  navigateToBadgesPage: Function;
  navigateToAuthorPage: Function;
  navigateToCatalogPage: Function;
  navigateFromComplianceWidget: Function;
  navigateToHomePage: Function;
  navigateToSocial: Function;
  navigateToMyLearningPage: Function;
  navigateToSavedByMePage?: Function;
  navigateToLeaderboardPage: Function;
  navigateToExternalLearningPage: Function;
  navigateToAddExternalLearningPage: Function;
  navigateToExternalLearningDetailPage: Function;
  navigateToSkillsPage: Function;
  handleLpLeaderBoardSeeAllModal: Function;
  handleInstanceNavigationAfterEnroll: Function;
  getTrainingUrl: Function;
  isPrimeUserLoggedIn: Function;
  getALMUser: Function;
  getAccessToken: Function;
  getCsrfToken: Function;
  getNativeExtensionToken: Function;
  getCommerceToken: Function;
  setALMAttribute: Function;
  getALMAttribute: Function;
  updateALMUser: Function;
  updateUserProfileImage: Function;
  updateCart: Function;
  getAccountActiveFields: Function;
  handlePageLoad: Function;
  updateAccountActiveFieldsDetails: Function;
  handleLogIn: Function;
  handleLogOut: Function;
  storage: any;
  themeData: PrimeThemeData;
  isExtensionAllowed: Function;
  getWidgetConfig: Function;
  playerLaunchTimeStamp?: number;
  navigateToOfflinePage?: Function;
  navigateToDownloadsPage?: Function;
  navigateToProfilePage: Function;
  getLandingPageFromMenu: Function;
  sendCustomPageSkipLinks: Function;
  isMyLearningPage?: Function;
  getSearchOrCatalog?: Function;
}

export function getWindowObject() {
  return window as any;
}

export function getALMObject(): ALM {
  return getWindowObject().ALM;
}

export const setALMAttribute = (key: string, value: any) => {
  getWindowObject().ALM[key] = value;
};

export const getALMAttribute = (key: string) => {
  return getWindowObject().ALM[key];
};

export function getALMConfig(): PrimeConfig {
  return getALMObject().getALMConfig();
}

export function getAccessToken(): string {
  return getALMObject().getAccessToken();
}

export function getCsrfToken(): string {
  return getALMObject().getCsrfToken();
}

export function getNativeExtensionToken(): string {
  return getALMObject().getNativeExtensionToken();
}

export const getTokenForNativeExtensions = () => {
  if (getALMConfig().accessToken) {
    return getALMObject().getAccessToken();
  }
  return getALMObject().getNativeExtensionToken();
};

export const getAuthKey = () => {
  if (getALMConfig().csrfToken) {
    return `csrf_token=${getCsrfToken()}`;
  }
  return `access_token=${getAccessToken()}`;
};

export function getCommerceToken(): string {
  return getALMObject().getCommerceToken();
}
export function getWidgetConfig(): WidgetConfig {
  return getALMConfig().widgetConfig || ({} as WidgetConfig);
}

export function setHomePageLayoutConfig(config: any) {
  getALMConfig().homePageLayoutConfig = config;
}

export const getPathParams = (pagePath: string, pathParams: string[] = []) => {
  const config = getALMConfig();
  let paramsMap: {
    [key: string]: string;
  } = {};

  const currentUrl = getWindowObject().location;
  const pathname =
    currentUrl.pathname.indexOf(pagePath) > -1 && !config.learnerMobileApp
      ? currentUrl.pathname
      : currentUrl.hash;

  if (!pathname.includes(pagePath)) {
    return paramsMap;
  }

  const pathParts = pathname.split(pagePath)[1].split('/').filter(Boolean);

  for (let i = 0; i < pathParams.length; i++) {
    const pathParam = pathParams[i];
    const paramIdx = pathParts.findIndex((element: string) => element === pathParam);
    if (paramIdx !== -1 && paramIdx + 1 < pathParts.length) {
      paramsMap[pathParam] = pathParts[paramIdx + 1];
    }
  }
  return paramsMap;
};

export function getQueryParamsFromUrl() {
  const location = getWindowObject().location;
  const params: URLSearchParams = new URLSearchParams(decodeURI(location.search));
  return Object.fromEntries(params.entries());
}
export function isBookmarksEnabled() {
  const queryParams = getQueryParamsFromUrl();
  return queryParams.bookmarks === 'true';
}

export const getALMUser = async (displayType?: string) => {
  const response = await getALMObject().getALMUser(displayType);
  if (response) {
    return JsonApiParse(response);
  }
  return null;
};

export const getAccountActiveFields = async () => {
  return await getALMObject().getAccountActiveFields();
};

export const updateAccountActiveFieldsDetails = async (
  accountActiveFields: any,
  userId: string
) => {
  return await getALMObject().updateAccountActiveFieldsDetails(accountActiveFields, userId);
};

export const updateALMUser = async () => {
  return JsonApiParse(await getALMObject().updateALMUser());
};

export const updateUserProfileImage = async (imageUrl: any) => {
  return JsonApiParse(await getALMObject().updateUserProfileImage(imageUrl));
};

export const getConfigurableAttributes = (cssSelector: string) => {
  return (document.querySelector(cssSelector) as any)?.dataset;
};

export const isUserLoggedIn = () => {
  return getALMObject().isPrimeUserLoggedIn();
};

export const isAnonymousES = () => getALMConfig().usageType === 'aem-es' && !isUserLoggedIn();

export const redirectToLoginAndAbort = (forceRedirect = false) => {
  if (forceRedirect || !isUserLoggedIn()) {
    getALMObject().handleLogIn();
    return true;
  }
  return false;
};

export function updateURLParams(params: any) {
  const location = getWindowObject().location;

  // Check if this is a search scenario (has searchString or searchText)
  const hasValidSearch = params.searchString || params.searchText;

  if (hasValidSearch) {
    // For search scenarios, update the entire URL (original behavior)
    const existingQueryParams = new URLSearchParams(decodeURI(location.search));
    for (let key in params) {
      if (params[key] || (key === AUTO_CORRECT_MODE && params[key] !== '')) {
        existingQueryParams.set(key, params[key]);
      } else {
        existingQueryParams.delete(key);
      }
    }
    const newurl =
      window.location.protocol +
      '//' +
      window.location.host +
      (containsSubstr(window.location.pathname, '.html') ? window.location.pathname : '') +
      (existingQueryParams.toString().length !== 0
        ? '?' + encodeURI(existingQueryParams.toString()) + window.location.hash
        : '');
    window.history.replaceState({ path: newurl }, '', newurl);
    window.parent.postMessage(
      {
        data: convertToLearnerDesktopParams(),
        origin: window.origin,
        href: newurl,
        type: ALM_LEARNER_UPDATE_URL,
      },
      '*'
    );
  } else {
    // For non-search scenarios (filters), only update query parameters
    const currentUrl = new URL(location.href);

    for (let key in params) {
      if (params[key] || (key === AUTO_CORRECT_MODE && params[key] !== '')) {
        currentUrl.searchParams.set(key, params[key]);
      } else {
        currentUrl.searchParams.delete(key);
      }
    }

    const newurl = currentUrl.toString();
    window.history.replaceState({ path: newurl }, '', newurl);
    window.parent.postMessage(
      {
        data: convertToLearnerDesktopParams(),
        origin: window.origin,
        href: newurl,
        type: ALM_LEARNER_UPDATE_URL,
      },
      '*'
    );
  }
}

export const getALMAccount = async (displayType?: string) => {
  if (getALMObject().isPrimeUserLoggedIn()) {
    const response = await getALMUser(displayType);
    return response?.user?.account || ({} as PrimeAccount);
  }

  const accountDataStr = getALMConfig().accountData;
  const accountData = accountDataStr ? JSON.parse(accountDataStr) : null;
  const account = { id: accountData?.data?.id, ...accountData?.data?.attributes } as PrimeAccount;
  return account;
};

const getALMAccountInternal = async (displayType?: string) => {
  let url = `${getALMConfig().primeApiURL}/account`;
  if (displayType) {
    url += `?displayType=${displayType}`;
  }
  let data: any = await RestAdapter.ajax({
    url,
    method: 'GET',
  });
  data = JsonApiParse(data);
  return data.account as PrimeAccount;
};

export const getComputedDisplayType = async (): Promise<string> => {
  let displayType = 'DESKTOP_HOME_PG';

  const widgetConfig = getWidgetConfig();
  //checking for widgets
  if (widgetConfig) {
    //if we get displayType from widgetConfig
    if (widgetConfig.displayType) {
      displayType = widgetConfig.displayType;
    } else if (getALMObject().isPrimeUserLoggedIn()) {
      const account = await getALMAccountInternal(displayType);
      if (account?.prlCriteria?.enabled) {
        displayType = 'DESKTOP_HOME_PRL_PG';
      } else if (account?.recommendationAccountType === CPENEW) {
        displayType = 'DESKTOP_HOME_CPENEW_PG';
      }
    }
    widgetConfig.displayType = displayType;
  }

  return displayType;
};

export const init = async () => {
  let account: PrimeAccount | undefined;
  const displayType = await getComputedDisplayType();
  if (!getALMObject().isPrimeUserLoggedIn()) {
    account = await getALMAccount(displayType);
    const accountTerminologies = account?.accountTerminologies;
    SetupAccountTerminologies(accountTerminologies);
  } else {
    const response = await getALMUser(displayType);
    account = response?.user?.account;
    SetupAccountTerminologies(account?.accountTerminologies);
    // Initialize widgetHelperALM for external consumers
    initWidgetHelperALM();
  }
  const themeData = account?.themeData;
  if (account && themeData) {
    const configObj = getALMConfig();
    const themeOverrides = await ApplyInjectables(
      configObj.widgetConfig?.customizationUrl,
      configObj.theme as IThemeData
    );
    InitThemeData(account.themeData, themeOverrides);
  }
};
// Wrapper app does not need init, Solution needs to rechecked
!getWindowObject().initNotNeeded && init();

export const getItemFromStorage = (key: string) => {
  return getALMObject().storage.getItem(key);
};

export const setItemToStorage = (key: string, data: any, ttl = 900) => {
  return getALMObject().storage.setItem(key, data, ttl);
};

export const removeItemFromStorage = (key: string) => {
  return getALMObject().storage.removeItem(key);
};

export const getCommerceStoreName = () => {
  return getALMConfig().commerceStoreName;
};

export const getRegistrationsURLs = (accountConfig: any, almDomain: string) => {
  const registrationProfile: {
    [key: string]: string;
  } = accountConfig?.EBNLRegistrationProfile;
  const queryParams = getQueryParamsFromUrl();
  const epId = queryParams['groupid'];
  const ipId = queryParams['ipId'];
  const accesskey = queryParams['accesskey'];
  let signUpURL = '';
  let signInURL = '';
  if (ipId) {
    signUpURL = `${almDomain}/accountiplogin?ipId=${ipId}&accesskey=${accesskey}`;
    signInURL = signUpURL;
  } else if (epId) {
    signUpURL = `${almDomain}/eplogin?groupid=${epId}&accesskey=${accesskey}`;
    signInURL = `${almDomain}/accounteplogin?epId=${epId}&accesskey=${accesskey}`;
  } else {
    signUpURL = registrationProfile.signUpURL;
    signInURL = registrationProfile.signInURL;
  }
  return { signUpURL, signInURL };
};

export const getEBNLRegistrationURLs = () => {
  const nlEBConfig = getALMConfig().nonLoggedInEBConfig;
  const almDomain = getALMConfig().almBaseURL;
  return getRegistrationsURLs(nlEBConfig, almDomain);
};

export const isUrl = (link: string) => {
  let url;
  try {
    url = new URL(link);
  } catch (_) {
    return false;
  }
  return url.protocol === 'http:' || url.protocol === 'https:';
};

export const navigateToLogin = (url: any, loId: string, almDomain: any) => {
  let returnPathUrl = encodeURIComponent(
    almDomain + '/app/learner#/' + loId.split(':')[0] + '/' + loId.split(':')[1]
  );
  (window as any).location.href = url + '&returnPath=' + returnPathUrl;
};

export const navigateToLoggedInLO = (action?: string) => {
  if (action) {
    storeActionInNonLoggedMode(action);
  }
  getALMObject().handleLogIn();
};

export function getPageAttributes(container: string, pageAttributeName: string) {
  const config = getALMConfig();
  if (config) {
    let cssSelector = config.mountingPoints[container];
    let attributes = getConfigurableAttributes(cssSelector) || {};
    setALMAttribute(pageAttributeName, attributes);
    return attributes;
  }
}

export function isScreenBelowDesktop() {
  return window.innerWidth <= 992;
}

//isExtensionAllowed client Apps loading AEM app, needs to provide the extension allowed in method in config
export function isExtensionAllowed(extension: PrimeExtension) {
  return (
    extension &&
    typeof getALMObject().isExtensionAllowed === 'function' &&
    getALMObject().isExtensionAllowed(extension)
  );
}

export function getModalBackgroundColor(theme: string) {
  switch (theme) {
    case CARNIVAL_THEME:
    case WINTER_SKY_THEME:
      return '#F5F5F5';
    case VIVID_THEME:
      return '#232323';
  }
  return '#292929';
}

export const darkThemes = [DEFAULT_THEME, PEBBLES_THEME, AUTUMN_THEME, VIVID_THEME];

export function getModalTheme(theme: string) {
  return darkThemes.indexOf(theme) > -1 ? darkTheme : lightTheme;
}

export const isDarkThemeApplied = () => {
  const themeName = getALMConfig().themeData?.name;
  return darkThemes.indexOf(themeName) > -1;
};

export function getModalColorScheme(theme: string) {
  const darkColorSchemes = [DEFAULT_THEME, VIVID_THEME];
  return darkColorSchemes.indexOf(theme) > -1 ? 'dark' : 'light';
}

export function addHttpsToHref(htmlString: string): string {
  const anchorRegex = /<a\s+(?:[^>]*?\s+)?href=["']([^"']*)["']/gi;

  const modifiedHTML = htmlString.replace(anchorRegex, (match, url) => {
    if (!/^https?:\/\//i.test(url)) {
      return match.replace(url, `https://${url}`);
    } else {
      return match;
    }
  });

  return modifiedHTML;
}

export const canShowExternalLearning = (account: PrimeAccount): boolean => {
  return !!(account?.enableExternalLearning || account?.hasExternalLearningSubmissions);
};

export const canAddExternalLearning = (account: PrimeAccount): boolean => {
  return !!account?.enableExternalLearning;
};

export const launchContentUrlInNewWindow = async (
  training: PrimeLearningObject,
  module: PrimeLearningObjectResource
) => {
  const res: any = await RestAdapter.ajax({
    url:
      getALMConfig().almBaseURL +
      `/primeapi/v2/externalSessionUrl?loId=${training.id}&loResourceId=${module.id}&resourceId=${module.resources?.[0]?.id}`,
    method: 'GET',
  });
  const linkedInUrl = res && JSON.parse(res).location;
  if (linkedInUrl) {
    window.open(linkedInUrl, '_blank');
  }
};

export const checkIfLinkedInLearningCourse = (training: PrimeLearningObject) => {
  return training?.authorNames?.some(
    (author: string) => author.toLowerCase() === 'linkedin learning'
  );
};

//Consumed Externally by Learner Web App
export function sendEvent(type: string, body = '') {
  console.log('Sending Event: ', type, body);
  if (window.parent[0]) {
    window.parent[0].postMessage(
      {
        type: type,
        body: body,
      },
      '*'
    );
  }
}

export function GetPrimeEmitEventLinks(): string {
  return <string>getWidgetConfig()?.emitPageLinkEvents;
}
export function ShouldEmitEventLinks(): boolean {
  return getWidgetConfig()?.emitPageLinkEvents !== false;
}
export function IsFlexibleWidth(): boolean {
  return getWidgetConfig()?.fixedWidth || false;
}

export function isEmptyJson(json: any) {
  return json && JSON.stringify(json) === '{}';
}

export function isEmptyObject(obj: any) {
  return obj && Object.keys(obj).length === 0 && obj.constructor === Object;
}

export const setTrainingsLayout = (view: string, setView: (view: string) => void) => {
  setView(view);
};

export function getTrimmedText(text: string, lengthToShow: number) {
  if (text !== undefined && text.length > lengthToShow) {
    return text.substring(0, lengthToShow) + '...';
  }
  return text;
}

export function navigateToLo(training: PrimeLearningObject) {
  const loViewRefLink = getLoViewRefLink(training);
  SendLinkEvent(loViewRefLink);
}

function isPresent(value: any) {
  return value > -1;
}

export function containsElement(arr: string[], element: string) {
  return isPresent(arr.indexOf(element));
}

export function containsSubstr(str: string, subStr: string) {
  return isPresent(str.indexOf(subStr));
}

export const needsLearnerDesktopUrlChange = (hash: string) => {
  const staticRoutes = [AUTHOR_ID_STR];
  for (let i = 0; i < staticRoutes.length; i++) {
    if (containsSubstr(hash, `#/${staticRoutes[i]}`)) {
      return false;
    }
  }
  return true;
};

export function setCartData(data: any) {
  const cartData = data.body;
  if (cartData) {
    setItemToStorage(CART_DATA, cartData);
  }
}

export function getSkuId(trainingId: string) {
  return trainingId.replace('_', ':');
}

export function isNotEmptyStr(val: string) {
  return val !== '';
}

export function isEnrolled(training: PrimeLearningObject, loType: string) {
  return training.loType === loType && training.enrollment;
}

export const isStringAnArray = (str: string) => {
  try {
    var obj = JSON.parse(str);
    return Array.isArray(obj);
  } catch (e) {
    return false;
  }
};

export const isEmptyArrString = (val: string) => {
  return val === '[]';
};

export const getFormattedDataFromIndex = (arr: [], index: number) => {
  return arr.slice(index).join(SEPARATOR);
};

export const getDefaultFilterValues = () => {
  return {
    loTypes: 'course,learningProgram,certification,jobAid',
    skillName: {},
    tagName: {},
    catalogs: '',
    duration: '',
    learnerState: '',
    loFormat: '',
    price: '',
    skillLevel: '',
    cities: '',
    priceRange: '',
    products: '',
    roles: '',
    levels: '',
    announcedGroups: '',
  } as CatalogFilterState;
};

export const getSelectedOptionsForMobile = (filterType: string) => {
  const qp = { ...getQueryParamsFromUrl() };
  switch (filterType) {
    case FILTER.SKILL_NAME:
      return qp.skillName ? convertStringToObject(qp.skillName) : {};
    case FILTER.TAG_NAME:
      return qp.tagName ? convertStringToObject(qp.tagName) : {};
    case FILTER.CATALOGS: {
      // catalogs are passed as CSV of IDs in the query param; convert to boolean map
      const csv = qp.catalogs as string;
      if (!csv) return {};
      const ids = csv
        .split(',')
        .map(id => id.trim())
        .filter(Boolean);
      const map: { [key: string]: boolean } = {};
      ids.forEach(id => (map[id] = true));
      return map;
    }
  }
  return {};
};

export const customEncode = (str: string) => {
  return str ? str.split(':').map(encodeURIComponent).join(':') : '';
};

export const isAccAltCompletionEnabled = (account: PrimeAccount): boolean => {
  return account?.alternateCompletionEnabled || false;
};

export const isStructuredLocationEnabled = (account?: PrimeAccount): boolean => {
  return !!account?.structuredLocationEnabled;
};
