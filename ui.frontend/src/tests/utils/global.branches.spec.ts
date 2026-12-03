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

jest.mock('@utils/translationService', () => ({ SetupAccountTerminologies: jest.fn() }));
jest.mock('@utils/themes', () => ({ InitThemeData: jest.fn() }));
jest.mock('@utils/widgets/utils', () => ({ ApplyInjectables: jest.fn() }));
jest.mock('@utils/restAdapter', () => ({ RestAdapter: { ajax: jest.fn() } }));
jest.mock('@utils/jsonAPIAdapter', () => ({ JsonApiParse: jest.fn() }));
jest.mock('@utils/urlConv', () => ({ convertToLearnerDesktopParams: jest.fn() }));
jest.mock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper', () => ({
  getLoViewRefLink: jest.fn(),
}));
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({ SendLinkEvent: jest.fn() }));
jest.mock('@utils/catalog', () => ({ convertStringToObject: jest.fn() }));
jest.mock('@utils/widgetHelperALM', () => ({ initWidgetHelperALM: jest.fn() }));
jest.mock('@utils/overview', () => ({ storeActionInNonLoggedMode: jest.fn() }));

jest.unmock('@utils/global');

import { ALM_LEARNER_UPDATE_URL, CART_DATA, FILTER } from '@utils/constants';
import {
  canAddExternalLearning,
  canShowExternalLearning,
  getALMAccount,
  getALMUser,
  getComputedDisplayType,
  getEBNLRegistrationURLs,
  getPageAttributes,
  getQueryParamsFromUrl,
  getSelectedOptionsForMobile,
  init,
  launchContentUrlInNewWindow,
  navigateToLo,
  navigateToLoggedInLO,
  navigateToLogin,
  sendEvent,
  setCartData,
  updateURLParams,
} from '@utils/global';
import { RestAdapter } from '@utils/restAdapter';
import { JsonApiParse } from '@utils/jsonAPIAdapter';
import { convertToLearnerDesktopParams } from '@utils/urlConv';
import { SetupAccountTerminologies } from '@utils/translationService';
import { InitThemeData } from '@utils/themes';
import { ApplyInjectables } from '@utils/widgets/utils';
import { convertStringToObject } from '@utils/catalog';
import { storeActionInNonLoggedMode } from '@utils/overview';
import { initWidgetHelperALM } from '@utils/widgetHelperALM';
import { getLoViewRefLink } from '@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper';
import { SendLinkEvent } from '@utils/widgets/base/EventHandlingBase';

const ajax = RestAdapter.ajax as jest.Mock;

let alm: any;
let config: any;

const setUrl = (url: string) => window.history.pushState({}, '', url);

beforeEach(() => {
  config = {
    primeApiURL: 'https://api.test/primeapi/v2',
    almBaseURL: 'https://alm.test',
    mountingPoints: {},
    theme: { t: 1 },
  };
  alm = {
    getALMConfig: jest.fn(() => config),
    isPrimeUserLoggedIn: jest.fn(() => true),
    getALMUser: jest.fn(),
    handleLogIn: jest.fn(),
    storage: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
  };
  (window as any).ALM = alm;
  (JsonApiParse as jest.Mock).mockImplementation(d => d);
  setUrl('/');
});

describe('updateURLParams', () => {
  let replaceState: jest.SpyInstance;
  let postMessage: jest.SpyInstance;
  const sentinel = { sentinel: 'desktop-params' };

  beforeEach(() => {
    replaceState = jest.spyOn(window.history, 'replaceState').mockImplementation(() => undefined);
    postMessage = jest.spyOn(window, 'postMessage').mockImplementation(() => undefined);
    (convertToLearnerDesktopParams as jest.Mock).mockReturnValue(sentinel);
  });

  afterEach(() => {
    replaceState.mockRestore();
    postMessage.mockRestore();
  });

  it('updateURLParams_searchStringOnHtmlPage_rebuildsUrlWithPathnameQueryAndHash', () => {
    setUrl('/content/lms.html?a=1&b=2#/catalog');
    replaceState.mockClear();

    updateURLParams({ searchString: 'java', a: '', b: '3' });

    const expected = 'http://localhost/content/lms.html?b=3&searchString=java#/catalog';
    expect(replaceState).toHaveBeenCalledTimes(1);
    expect(replaceState).toHaveBeenCalledWith({ path: expected }, '', expected);
    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage).toHaveBeenCalledWith(
      { data: sentinel, origin: window.origin, href: expected, type: ALM_LEARNER_UPDATE_URL },
      '*'
    );
  });

  it('updateURLParams_searchTextOnNonHtmlPage_dropsPathnameButKeepsQueryAndHash', () => {
    setUrl('/app/learner?keep=1#/search');
    replaceState.mockClear();

    updateURLParams({ searchText: 'abc def' });

    const expected = 'http://localhost?keep=1&searchText=abc+def#/search';
    expect(replaceState).toHaveBeenCalledWith({ path: expected }, '', expected);
  });

  it('updateURLParams_searchWithExistingQuery_serialisesSpacesAsPlus', () => {
    setUrl('/x.html?q=a%20b');
    replaceState.mockClear();

    updateURLParams({ searchString: 's' });

    const expected = 'http://localhost/x.html?q=a+b&searchString=s';
    expect(replaceState).toHaveBeenCalledWith({ path: expected }, '', expected);
  });

  it('updateURLParams_searchWithDoubleEncodedExistingQuery_decodesSearchBeforeParsing', () => {
    setUrl('/x.html?q=a%2520b');
    replaceState.mockClear();

    updateURLParams({ searchString: 's' });

    expect(replaceState.mock.calls[0][2]).toBe('http://localhost/x.html?q=a+b&searchString=s');
  });

  it('updateURLParams_searchValueWithReservedChar_percentEncodesTheSerialisedQuery', () => {
    setUrl('/x.html');
    replaceState.mockClear();

    updateURLParams({ searchString: 'a&b' });

    expect(replaceState.mock.calls[0][2]).toBe('http://localhost/x.html?searchString=a%2526b');
  });

  it('updateURLParams_searchValueWithReservedChar_roundTripsThroughQueryParamReader', () => {
    setUrl('/x.html');
    replaceState.mockClear();

    updateURLParams({ searchString: 'a&b' });
    const writtenUrl = replaceState.mock.calls[0][2];
    replaceState.mockRestore();
    window.history.replaceState({}, '', writtenUrl);

    expect(getQueryParamsFromUrl()).toEqual({ searchString: 'a&b' });
  });

  it('updateURLParams_searchWithAutoCorrectModeFalse_keepsNonEmptyValueButDropsEmptyString', () => {
    setUrl('/x.html?autoCorrectMode=true&other=1');
    replaceState.mockClear();

    updateURLParams({ searchString: 's', autoCorrectMode: false, other: false });
    expect(replaceState.mock.calls[0][2]).toBe(
      'http://localhost/x.html?autoCorrectMode=false&searchString=s'
    );

    setUrl('/x.html?autoCorrectMode=true');
    replaceState.mockClear();
    updateURLParams({ searchString: 's', autoCorrectMode: '' });
    expect(replaceState.mock.calls[0][2]).toBe('http://localhost/x.html?searchString=s');
  });

  it('updateURLParams_filterOnly_keepsFullUrlAndOnlyEditsQuery', () => {
    setUrl('/content/lms?a=1&b=2#/catalog');
    replaceState.mockClear();

    updateURLParams({ a: '', b: '9', learnerState: 'enrolled' });

    const expected = 'http://localhost/content/lms?b=9&learnerState=enrolled#/catalog';
    expect(replaceState).toHaveBeenCalledWith({ path: expected }, '', expected);
    expect(postMessage).toHaveBeenCalledWith(
      { data: sentinel, origin: window.origin, href: expected, type: ALM_LEARNER_UPDATE_URL },
      '*'
    );
  });

  it('updateURLParams_filterOnlyWithAutoCorrectMode_keepsFalseButDropsEmptyString', () => {
    setUrl('/p?autoCorrectMode=true');
    replaceState.mockClear();

    updateURLParams({ autoCorrectMode: false });
    expect(replaceState.mock.calls[0][2]).toBe('http://localhost/p?autoCorrectMode=false');

    setUrl('/p?autoCorrectMode=true');
    replaceState.mockClear();
    updateURLParams({ autoCorrectMode: '' });
    expect(replaceState.mock.calls[0][2]).toBe('http://localhost/p');
  });

  it('updateURLParams_filterOnlyWithFalsyNonAutoCorrectKey_deletesTheParam', () => {
    setUrl('/p?other=1&keep=2');
    replaceState.mockClear();

    updateURLParams({ other: false });

    expect(replaceState.mock.calls[0][2]).toBe('http://localhost/p?keep=2');
  });
});

describe('getComputedDisplayType', () => {
  const mockAccountResponse = (account: any) => {
    ajax.mockResolvedValue({ rawPayload: account });
    (JsonApiParse as jest.Mock).mockImplementation(d => ({ account: d.rawPayload }));
  };

  it('getComputedDisplayType_widgetConfigHasDisplayType_returnsItWithoutFetchingAccount', async () => {
    config.widgetConfig = { displayType: 'CUSTOM_PG' };

    await expect(getComputedDisplayType()).resolves.toBe('CUSTOM_PG');
    expect(ajax).not.toHaveBeenCalled();
    expect(config.widgetConfig.displayType).toBe('CUSTOM_PG');
  });

  it('getComputedDisplayType_loggedInPrlEnabled_returnsPrlPageAndPersistsOnWidgetConfig', async () => {
    config.widgetConfig = {};
    mockAccountResponse({ prlCriteria: { enabled: true } });

    await expect(getComputedDisplayType()).resolves.toBe('DESKTOP_HOME_PRL_PG');
    expect(ajax).toHaveBeenCalledWith({
      url: 'https://api.test/primeapi/v2/account?displayType=DESKTOP_HOME_PG',
      method: 'GET',
    });
    expect(config.widgetConfig.displayType).toBe('DESKTOP_HOME_PRL_PG');
  });

  it('getComputedDisplayType_cpenewAccount_returnsCpenewPage', async () => {
    config.widgetConfig = {};
    mockAccountResponse({ recommendationAccountType: 'CPENEW' });

    await expect(getComputedDisplayType()).resolves.toBe('DESKTOP_HOME_CPENEW_PG');
    expect(config.widgetConfig.displayType).toBe('DESKTOP_HOME_CPENEW_PG');
  });

  it('getComputedDisplayType_prlAndCpenewBothSet_prlWins', async () => {
    config.widgetConfig = {};
    mockAccountResponse({ prlCriteria: { enabled: true }, recommendationAccountType: 'CPENEW' });

    await expect(getComputedDisplayType()).resolves.toBe('DESKTOP_HOME_PRL_PG');
  });

  it('getComputedDisplayType_prlDisabledAndOtherAccountType_returnsDefaultHomePage', async () => {
    config.widgetConfig = {};
    mockAccountResponse({ prlCriteria: { enabled: false }, recommendationAccountType: 'OTHER' });

    await expect(getComputedDisplayType()).resolves.toBe('DESKTOP_HOME_PG');
    expect(config.widgetConfig.displayType).toBe('DESKTOP_HOME_PG');
  });

  it('getComputedDisplayType_guestUser_returnsDefaultWithoutFetchingAccount', async () => {
    config.widgetConfig = {};
    alm.isPrimeUserLoggedIn.mockReturnValue(false);

    await expect(getComputedDisplayType()).resolves.toBe('DESKTOP_HOME_PG');
    expect(ajax).not.toHaveBeenCalled();
  });
});

describe('getALMUser / getALMAccount', () => {
  it('getALMUser_noResponse_returnsNullAndSkipsParse', async () => {
    alm.getALMUser.mockResolvedValue(undefined);

    await expect(getALMUser('X')).resolves.toBeNull();
    expect(alm.getALMUser).toHaveBeenCalledWith('X');
    expect(JsonApiParse).not.toHaveBeenCalled();
  });

  it('getALMAccount_loggedIn_returnsUserAccountAndForwardsDisplayType', async () => {
    const account = { id: 'acc1', name: 'Acme' };
    alm.getALMUser.mockResolvedValue({ user: { account } });

    await expect(getALMAccount('DESKTOP_HOME_PG')).resolves.toBe(account);
    expect(alm.getALMUser).toHaveBeenCalledWith('DESKTOP_HOME_PG');
  });

  it('getALMAccount_loggedInButNoAccount_returnsEmptyObject', async () => {
    alm.getALMUser.mockResolvedValue({ user: {} });

    await expect(getALMAccount()).resolves.toEqual({});
  });

  it('getALMAccount_guestWithAccountData_mergesIdWithAttributes', async () => {
    alm.isPrimeUserLoggedIn.mockReturnValue(false);
    config.accountData = JSON.stringify({ data: { id: '42', attributes: { name: 'Guest Co' } } });

    await expect(getALMAccount()).resolves.toEqual({ id: '42', name: 'Guest Co' });
    expect(alm.getALMUser).not.toHaveBeenCalled();
  });

  it('getALMAccount_guestWithoutAccountData_returnsAccountWithUndefinedId', async () => {
    alm.isPrimeUserLoggedIn.mockReturnValue(false);
    config.accountData = '';

    const account = await getALMAccount();

    expect(Object.keys(account)).toEqual(['id']);
    expect(account.id).toBeUndefined();
  });
});

describe('init', () => {
  it('init_loggedInWithTheme_setsTerminologiesHelperAndAppliesTheme', async () => {
    const themeData = { name: 'T' };
    const accountTerminologies = { x: 'y' };
    const overrides = { o: 1 };
    config.widgetConfig = { displayType: 'D', customizationUrl: 'https://c/u' };
    alm.getALMUser.mockResolvedValue({ user: { account: { themeData, accountTerminologies } } });
    (ApplyInjectables as jest.Mock).mockResolvedValue(overrides);

    await init();

    expect(alm.getALMUser).toHaveBeenCalledWith('D');
    expect(SetupAccountTerminologies).toHaveBeenCalledWith(accountTerminologies);
    expect(initWidgetHelperALM).toHaveBeenCalledTimes(1);
    expect(ApplyInjectables).toHaveBeenCalledWith('https://c/u', { t: 1 });
    expect(InitThemeData).toHaveBeenCalledWith(themeData, overrides);
  });

  it('init_loggedInAccountWithoutThemeData_skipsThemeInitialisation', async () => {
    config.widgetConfig = { displayType: 'D' };
    alm.getALMUser.mockResolvedValue({ user: { account: { accountTerminologies: {} } } });

    await init();

    expect(ApplyInjectables).not.toHaveBeenCalled();
    expect(InitThemeData).not.toHaveBeenCalled();
    expect(SetupAccountTerminologies).toHaveBeenCalledTimes(1);
  });

  it('init_guest_usesConfigAccountAndDoesNotInitWidgetHelper', async () => {
    config.widgetConfig = { displayType: 'D' };
    alm.isPrimeUserLoggedIn.mockReturnValue(false);
    config.accountData = JSON.stringify({
      data: { id: '1', attributes: { accountTerminologies: { g: 'h' }, themeData: { name: 'G' } } },
    });
    (ApplyInjectables as jest.Mock).mockResolvedValue({});

    await init();

    expect(SetupAccountTerminologies).toHaveBeenCalledWith({ g: 'h' });
    expect(initWidgetHelperALM).not.toHaveBeenCalled();
    expect(InitThemeData).toHaveBeenCalledWith({ name: 'G' }, {});
    expect(alm.getALMUser).not.toHaveBeenCalled();
  });
});

describe('launchContentUrlInNewWindow', () => {
  const training: any = { id: 'course:1' };
  const module: any = { id: 'module:2', resources: [{ id: 'res:3' }] };
  let open: jest.SpyInstance;

  beforeEach(() => {
    open = jest.spyOn(window, 'open').mockImplementation(() => null);
  });
  afterEach(() => open.mockRestore());

  it('launchContentUrlInNewWindow_responseHasLocation_requestsExactUrlAndOpensNewTab', async () => {
    ajax.mockResolvedValue(JSON.stringify({ location: 'https://linkedin.test/c' }));

    await launchContentUrlInNewWindow(training, module);

    expect(ajax).toHaveBeenCalledWith({
      url: 'https://alm.test/primeapi/v2/externalSessionUrl?loId=course:1&loResourceId=module:2&resourceId=res:3',
      method: 'GET',
    });
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('https://linkedin.test/c', '_blank');
  });

  it('launchContentUrlInNewWindow_moduleWithoutResources_putsUndefinedResourceId', async () => {
    ajax.mockResolvedValue(undefined);

    await launchContentUrlInNewWindow(training, { id: 'module:2' } as any);

    expect(ajax.mock.calls[0][0].url).toContain('&resourceId=undefined');
  });

  it('launchContentUrlInNewWindow_responseWithoutLocation_doesNotOpenWindow', async () => {
    ajax.mockResolvedValue(JSON.stringify({ other: 1 }));

    await launchContentUrlInNewWindow(training, module);

    expect(open).not.toHaveBeenCalled();
  });

  it('launchContentUrlInNewWindow_emptyResponse_doesNotOpenWindow', async () => {
    ajax.mockResolvedValue('');

    await launchContentUrlInNewWindow(training, module);

    expect(open).not.toHaveBeenCalled();
  });
});

describe('external learning predicates', () => {
  it.each([
    [{ enableExternalLearning: true, hasExternalLearningSubmissions: false }, true],
    [{ enableExternalLearning: false, hasExternalLearningSubmissions: true }, true],
    [{ enableExternalLearning: false, hasExternalLearningSubmissions: false }, false],
    [{}, false],
    [undefined, false],
  ])('canShowExternalLearning_%j_returns%p', (account, expected) => {
    expect(canShowExternalLearning(account as any)).toBe(expected);
  });

  it.each([
    [{ enableExternalLearning: true, hasExternalLearningSubmissions: false }, true],
    [{ enableExternalLearning: false, hasExternalLearningSubmissions: true }, false],
    [{}, false],
    [undefined, false],
  ])('canAddExternalLearning_%j_returns%p', (account, expected) => {
    expect(canAddExternalLearning(account as any)).toBe(expected);
  });
});

describe('navigation helpers', () => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'location') as PropertyDescriptor;

  afterEach(() => {
    Object.defineProperty(window, 'location', originalDescriptor);
  });

  it('navigateToLogin_loId_setsHrefWithEncodedReturnPath', () => {
    const fakeLocation: any = { href: '' };
    Object.defineProperty(window, 'location', { value: fakeLocation, configurable: true });

    navigateToLogin('https://alm.test/login?x=1', 'course:123', 'https://alm.test');

    expect(fakeLocation.href).toBe(
      'https://alm.test/login?x=1&returnPath=' +
        encodeURIComponent('https://alm.test/app/learner#/course/123')
    );
  });

  it('navigateToLoggedInLO_withAction_storesActionThenLogsIn', () => {
    const order: string[] = [];
    (storeActionInNonLoggedMode as jest.Mock).mockImplementation(() => order.push('store'));
    alm.handleLogIn.mockImplementation(() => order.push('login'));

    navigateToLoggedInLO('enroll');

    expect(storeActionInNonLoggedMode).toHaveBeenCalledWith('enroll');
    expect(order).toEqual(['store', 'login']);
  });

  it('navigateToLoggedInLO_noAction_onlyLogsIn', () => {
    navigateToLoggedInLO();

    expect(storeActionInNonLoggedMode).not.toHaveBeenCalled();
    expect(alm.handleLogIn).toHaveBeenCalledTimes(1);
  });

  it('navigateToLo_training_sendsLinkEventWithViewRefLink', () => {
    const training: any = { id: 'course:9' };
    (getLoViewRefLink as jest.Mock).mockReturnValue('#/overview/course:9');

    navigateToLo(training);

    expect(getLoViewRefLink).toHaveBeenCalledWith(training);
    expect(SendLinkEvent).toHaveBeenCalledWith('#/overview/course:9');
  });
});

describe('getPageAttributes', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('getPageAttributes_containerElementPresent_returnsDatasetAndStoresOnAlm', () => {
    document.body.innerHTML = '<div id="cat" data-foo="bar" data-baz="1"></div>';
    config.mountingPoints = { catalog: '#cat' };

    const attrs = getPageAttributes('catalog', 'catalogAttributes');

    expect({ ...attrs }).toEqual({ foo: 'bar', baz: '1' });
    expect(alm.catalogAttributes).toBe(attrs);
  });

  it('getPageAttributes_secondContainer_usesThatContainersSelector', () => {
    document.body.innerHTML = '<div id="cat" data-a="1"></div><div id="home" data-b="2"></div>';
    config.mountingPoints = { catalog: '#cat', home: '#home' };

    const attrs = getPageAttributes('home', 'homeAttributes');

    expect({ ...attrs }).toEqual({ b: '2' });
    expect(alm.homeAttributes).toBe(attrs);
  });

  it('getPageAttributes_containerElementMissing_storesEmptyObject', () => {
    config.mountingPoints = { catalog: '#nope' };

    const attrs = getPageAttributes('catalog', 'catalogAttributes');

    expect(attrs).toEqual({});
    expect(alm.catalogAttributes).toBe(attrs);
  });

  it('getPageAttributes_noConfig_returnsUndefinedAndStoresNothing', () => {
    alm.getALMConfig.mockReturnValue(undefined);

    expect(getPageAttributes('catalog', 'catalogAttributes')).toBeUndefined();
    expect('catalogAttributes' in alm).toBe(false);
  });
});

describe('setCartData', () => {
  it('setCartData_bodyPresent_storesItUnderCartKeyWithDefaultTtl', () => {
    setCartData({ body: '{"items":1}' });

    expect(alm.storage.setItem).toHaveBeenCalledTimes(1);
    expect(alm.storage.setItem).toHaveBeenCalledWith(CART_DATA, '{"items":1}', 900);
  });

  it.each([[undefined], [''], [null]])('setCartData_body_%p_doesNotStore', body => {
    setCartData({ body });

    expect(alm.storage.setItem).not.toHaveBeenCalled();
  });
});

describe('getEBNLRegistrationURLs', () => {
  beforeEach(() => {
    config.nonLoggedInEBConfig = {
      EBNLRegistrationProfile: { signUpURL: 'https://up', signInURL: 'https://in' },
    };
  });

  it('getEBNLRegistrationURLs_noGroupOrIp_returnsProfileUrls', () => {
    expect(getEBNLRegistrationURLs()).toEqual({ signUpURL: 'https://up', signInURL: 'https://in' });
  });

  it('getEBNLRegistrationURLs_ipIdInQuery_buildsAccountIpLoginFromAlmBaseUrl', () => {
    setUrl('/?ipId=7&accesskey=k1');

    const expected = 'https://alm.test/accountiplogin?ipId=7&accesskey=k1';
    expect(getEBNLRegistrationURLs()).toEqual({ signUpURL: expected, signInURL: expected });
  });

  it('getEBNLRegistrationURLs_groupIdInQuery_buildsDistinctSignUpAndSignInUrls', () => {
    setUrl('/?groupid=5&accesskey=k2');

    expect(getEBNLRegistrationURLs()).toEqual({
      signUpURL: 'https://alm.test/eplogin?groupid=5&accesskey=k2',
      signInURL: 'https://alm.test/accounteplogin?epId=5&accesskey=k2',
    });
  });
});

describe('getSelectedOptionsForMobile', () => {
  it('getSelectedOptionsForMobile_skillNameInQuery_returnsConvertedObject', () => {
    const converted = { java: true };
    (convertStringToObject as jest.Mock).mockReturnValue(converted);
    setUrl('/?skillName=java&tagName=other');

    expect(getSelectedOptionsForMobile(FILTER.SKILL_NAME)).toBe(converted);
    expect(convertStringToObject).toHaveBeenCalledWith('java');
  });

  it('getSelectedOptionsForMobile_tagNameInQuery_returnsConvertedObjectOfTagParam', () => {
    const converted = { t1: true };
    (convertStringToObject as jest.Mock).mockReturnValue(converted);
    setUrl('/?skillName=java&tagName=t1,t2');

    expect(getSelectedOptionsForMobile(FILTER.TAG_NAME)).toBe(converted);
    expect(convertStringToObject).toHaveBeenCalledWith('t1,t2');
  });

  it.each([[FILTER.SKILL_NAME], [FILTER.TAG_NAME]])(
    'getSelectedOptionsForMobile_%s_absentFromQuery_returnsEmptyObject',
    filterType => {
      setUrl('/?other=1');

      expect(getSelectedOptionsForMobile(filterType)).toEqual({});
      expect(convertStringToObject).not.toHaveBeenCalled();
    }
  );
});

describe('sendEvent', () => {
  let log: jest.SpyInstance;
  const parentDescriptor = Object.getOwnPropertyDescriptor(window, 'parent');

  beforeEach(() => {
    log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });
  afterEach(() => {
    log.mockRestore();
    if (parentDescriptor) Object.defineProperty(window, 'parent', parentDescriptor);
  });

  it('sendEvent_parentFramePresent_postsTypedPayloadToFirstFrame', () => {
    const post = jest.fn();
    Object.defineProperty(window, 'parent', {
      value: [{ postMessage: post }],
      configurable: true,
    });

    sendEvent('ALM_X', 'body-1');

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith({ type: 'ALM_X', body: 'body-1' }, '*');
  });

  it('sendEvent_noBodyArgument_defaultsBodyToEmptyString', () => {
    const post = jest.fn();
    Object.defineProperty(window, 'parent', {
      value: [{ postMessage: post }],
      configurable: true,
    });

    sendEvent('ALM_Y');

    expect(post).toHaveBeenCalledWith({ type: 'ALM_Y', body: '' }, '*');
  });

  it('sendEvent_noParentFrame_doesNotThrowAndPostsNothing', () => {
    const post = jest.fn();
    Object.defineProperty(window, 'parent', { value: { postMessage: post }, configurable: true });

    expect(() => sendEvent('ALM_Z', 'b')).not.toThrow();
    expect(post).not.toHaveBeenCalled();
  });
});
