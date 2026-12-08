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
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getAuthKey: jest.fn(),
  getWindowObject: jest.fn(),
}));

jest.mock('@utils/translationService', () => ({
  getLocale: jest.fn(),
}));

jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  PrimeDispatchEvent: jest.fn(),
}));

jest.mock('@utils/widgets/common', () => ({
  PrimeEvent: {
    MODULE_POPUP_OPENED: 'MODULE_POPUP_OPENED',
    MODULE_POPUP_CLOSED: 'MODULE_POPUP_CLOSED',
  },
}));

jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { ajax: jest.fn() },
}));

import * as globalUtils from '@utils/global';
import * as translationService from '@utils/translationService';
import { RestAdapter } from '@utils/restAdapter';
import {
  LaunchModulePopup,
  LaunchModuleInPopup,
  OpenPendingModulePopup,
  CompleteModulePopupLaunch,
  CancelPendingModulePopup,
  GetModuleLaunchUrl,
  ReportModuleStarted,
} from '@utils/module-popup';

const mockGetALMConfig = globalUtils.getALMConfig as jest.MockedFunction<typeof globalUtils.getALMConfig>;
const mockGetAuthKey = globalUtils.getAuthKey as jest.MockedFunction<typeof globalUtils.getAuthKey>;
const mockGetWindowObject = globalUtils.getWindowObject as jest.MockedFunction<typeof globalUtils.getWindowObject>;
const mockGetLocale = translationService.getLocale as jest.MockedFunction<typeof translationService.getLocale>;

function setupDefaultMocks() {
  mockGetALMConfig.mockReturnValue({
    almBaseURL: 'https://learningmanager.adobe.com',
    primeApiURL: 'https://learningmanager.adobe.com/primeapi/v2',
    pageLocale: 'en-US',
    csrfToken: '',
  } as any);
  mockGetAuthKey.mockReturnValue('access_token=test-token');
  mockGetLocale.mockReturnValue('');
}

describe('LaunchModulePopup', () => {
  const open = jest.fn();
  const popup = { closed: false, close: jest.fn(), opener: {} as any };
  const { PrimeDispatchEvent } = jest.requireMock('@utils/widgets/base/EventHandlingBase');

  beforeEach(() => {
    jest.useFakeTimers();
    open.mockReset();
    popup.closed = false;
    popup.opener = {};
    open.mockReturnValue(popup);
    PrimeDispatchEvent.mockClear();
    mockGetWindowObject.mockReturnValue({ open } as any);
  });

  afterEach(() => {
    popup.closed = true;
    jest.advanceTimersByTime(500);
    jest.useRealTimers();
  });

  it('httpsUrl_opensSizedPopupKeepingHandleAndReturnsTrue', () => {
    expect(LaunchModulePopup('https://www.google.com', 'mod-1')).toBe(true);

    const [url, name, features] = open.mock.calls[0];
    expect(url).toBe('https://www.google.com/');
    expect(name).toMatch(/^almModulePopup_\d+$/);
    expect(features).toEqual(expect.stringContaining('popup,'));
    expect(features).toEqual(expect.stringContaining('toolbar=no'));
    expect(features).toEqual(expect.stringContaining('width=900'));
    expect(features).toEqual(expect.stringContaining('height=650'));
    // noopener would hide the handle, so the opener is cut after opening instead.
    expect(features).not.toEqual(expect.stringContaining('noopener'));
    expect(popup.opener).toBeNull();
  });

  it('previousPopupStillOpen_closesItAndReportsItClosedBeforeOpeningNext', () => {
    const first = { closed: false, close: jest.fn(), opener: {} as any };
    open.mockReturnValueOnce(first).mockReturnValueOnce(popup);
    LaunchModulePopup('https://www.google.com', 'mod-1');
    PrimeDispatchEvent.mockClear();

    LaunchModulePopup('https://www.google.com', 'mod-2');

    expect(first.close).toHaveBeenCalledTimes(1);
    expect(PrimeDispatchEvent).toHaveBeenCalledWith(document, 'MODULE_POPUP_CLOSED', true, {
      moduleId: 'mod-1',
    });
  });

  it('previousPopupReplaced_itsWatcherStopsSoNoDuplicateClosedEvent', () => {
    const first = { closed: false, close: jest.fn(), opener: {} as any };
    open.mockReturnValueOnce(first).mockReturnValueOnce(popup);
    LaunchModulePopup('https://www.google.com', 'mod-1');
    LaunchModulePopup('https://www.google.com', 'mod-2');
    PrimeDispatchEvent.mockClear();

    first.closed = true;
    jest.advanceTimersByTime(2000);

    expect(PrimeDispatchEvent).not.toHaveBeenCalled();
  });

  it('previewLaunch_eventsCarryThePreviewFlag', () => {
    LaunchModulePopup('https://www.google.com', 'mod-1', true);
    popup.closed = true;
    jest.advanceTimersByTime(500);

    expect(PrimeDispatchEvent).toHaveBeenCalledWith(document, 'MODULE_POPUP_OPENED', true, {
      moduleId: 'mod-1',
      preview: true,
    });
    expect(PrimeDispatchEvent).toHaveBeenCalledWith(document, 'MODULE_POPUP_CLOSED', true, {
      moduleId: 'mod-1',
      preview: true,
    });
  });

  it('opened_dispatchesOpenedEventWithModuleId', () => {
    LaunchModulePopup('https://www.google.com', 'mod-1');

    expect(PrimeDispatchEvent).toHaveBeenCalledWith(document, 'MODULE_POPUP_OPENED', true, {
      moduleId: 'mod-1',
    });
  });

  it('popupBlocked_returnsFalseAndDispatchesNothing', () => {
    open.mockReturnValue(null);

    expect(LaunchModulePopup('https://www.google.com', 'mod-1')).toBe(false);

    jest.advanceTimersByTime(2000);
    expect(PrimeDispatchEvent).not.toHaveBeenCalled();
  });

  it('popupClosed_dispatchesClosedEventOnceAndStopsPolling', () => {
    LaunchModulePopup('https://www.google.com', 'mod-1');
    PrimeDispatchEvent.mockClear();

    jest.advanceTimersByTime(1500);
    expect(PrimeDispatchEvent).not.toHaveBeenCalled();

    popup.closed = true;
    jest.advanceTimersByTime(500);
    expect(PrimeDispatchEvent).toHaveBeenCalledTimes(1);
    expect(PrimeDispatchEvent).toHaveBeenCalledWith(document, 'MODULE_POPUP_CLOSED', true, {
      moduleId: 'mod-1',
    });

    jest.advanceTimersByTime(5000);
    expect(PrimeDispatchEvent).toHaveBeenCalledTimes(1);
  });

  it.each(['javascript:alert(1)', 'data:text/html,hi', 'not a url', ''])(
    'unsafeOrInvalidUrl_%s_doesNotOpenAndReturnsFalse',
    url => {
      expect(LaunchModulePopup(url)).toBe(false);
      expect(open).not.toHaveBeenCalled();
    }
  );
});

describe('pending module popup', () => {
  const open = jest.fn();
  const makePopup = () => ({
    closed: false,
    close: jest.fn(),
    opener: {} as any,
    location: { href: '' },
  });
  let popup: ReturnType<typeof makePopup>;
  const { PrimeDispatchEvent } = jest.requireMock('@utils/widgets/base/EventHandlingBase');

  beforeEach(() => {
    jest.useFakeTimers();
    popup = makePopup();
    open.mockReset();
    open.mockReturnValue(popup);
    PrimeDispatchEvent.mockClear();
    mockGetWindowObject.mockReturnValue({ open } as any);
  });

  afterEach(() => {
    CancelPendingModulePopup();
    popup.closed = true;
    jest.advanceTimersByTime(500);
    jest.useRealTimers();
  });

  it('openPending_opensSizedBlankWindowWithoutAnnouncingIt', () => {
    expect(OpenPendingModulePopup()).toBe(true);

    expect(open.mock.calls[0][0]).toBe('about:blank');
    expect(open.mock.calls[0][2]).toEqual(expect.stringContaining('width=900'));
    expect(PrimeDispatchEvent).not.toHaveBeenCalled();
  });

  it('openPending_blocked_returnsFalse', () => {
    open.mockReturnValue(null);

    expect(OpenPendingModulePopup()).toBe(false);
  });

  it('complete_navigatesPendingWindowAndAnnouncesOpened', () => {
    OpenPendingModulePopup();

    expect(CompleteModulePopupLaunch('https://lm.test/lti?x=1', 'mod-1')).toBe(true);

    expect(popup.location.href).toBe('https://lm.test/lti?x=1');
    expect(open).toHaveBeenCalledTimes(1);
    expect(PrimeDispatchEvent).toHaveBeenCalledWith(document, 'MODULE_POPUP_OPENED', true, {
      moduleId: 'mod-1',
    });
  });

  it('complete_afterNavigation_dispatchesClosedWhenLearnerClosesWindow', () => {
    OpenPendingModulePopup();
    CompleteModulePopupLaunch('https://lm.test/lti', 'mod-1');
    PrimeDispatchEvent.mockClear();

    popup.closed = true;
    jest.advanceTimersByTime(500);

    expect(PrimeDispatchEvent).toHaveBeenCalledWith(document, 'MODULE_POPUP_CLOSED', true, {
      moduleId: 'mod-1',
    });
  });

  it('complete_withoutPending_fallsBackToOpeningPopupDirectly', () => {
    expect(CompleteModulePopupLaunch('https://lm.test/lti', 'mod-1')).toBe(true);

    expect(open.mock.calls[0][0]).toBe('https://lm.test/lti');
  });

  it('complete_pendingWindowClosedByLearner_returnsFalseAndDoesNotReopen', () => {
    OpenPendingModulePopup();
    popup.closed = true;

    expect(CompleteModulePopupLaunch('https://lm.test/lti', 'mod-1')).toBe(false);

    expect(open).toHaveBeenCalledTimes(1);
    expect(PrimeDispatchEvent).not.toHaveBeenCalled();
  });

  it('complete_unsafeUrl_closesPendingWindowAndReturnsFalse', () => {
    OpenPendingModulePopup();

    expect(CompleteModulePopupLaunch('javascript:alert(1)', 'mod-1')).toBe(false);

    expect(popup.close).toHaveBeenCalled();
    expect(popup.location.href).toBe('');
  });

  it('complete_navigationThrows_closesPendingWindowAndReturnsFalse', () => {
    OpenPendingModulePopup();
    Object.defineProperty(popup.location, 'href', {
      set: () => {
        throw new Error('blocked');
      },
    });

    expect(CompleteModulePopupLaunch('https://lm.test/lti', 'mod-1')).toBe(false);

    expect(popup.close).toHaveBeenCalled();
    expect(PrimeDispatchEvent).not.toHaveBeenCalled();
  });

  it('cancel_closesPendingWindowSoLaterCompleteDoesNotNavigateIt', () => {
    OpenPendingModulePopup();
    CancelPendingModulePopup();

    expect(popup.close).toHaveBeenCalled();
    open.mockReturnValue(makePopup());
    CompleteModulePopupLaunch('https://lm.test/lti', 'mod-1');
    expect(popup.location.href).toBe('');
  });

  it('pendingPopupNeverCompleted_isClosedAfterTimeout', () => {
    OpenPendingModulePopup();

    jest.advanceTimersByTime(60000);

    expect(popup.close).toHaveBeenCalled();
  });
});

describe('GetModuleLaunchUrl', () => {
  beforeEach(() => {
    setupDefaultMocks();
  });

  it('buildsLtiLaunchUrlWithAllParamsAndAuthKey', () => {
    const url = GetModuleLaunchUrl({
      internalResourceId: '1635138',
      courseId: 'course:3175990',
      instanceId: 'course:3175990_4781552',
      moduleId: 'course:3175990_4781552_3766491_0',
    });
    const parsed = new URL(url);
    expect(parsed.origin + parsed.pathname).toBe(
      'https://learningmanager.adobe.com/primeapi/v2/lti/launch/oidcLoginParams'
    );
    expect(parsed.searchParams.get('resourceId')).toBe('1635138');
    expect(parsed.searchParams.get('preview')).toBe('false');
    expect(parsed.searchParams.get('locale')).toBe('en_US');
    expect(parsed.searchParams.get('courseId')).toBe('3175990');
    expect(parsed.searchParams.get('courseInstanceId')).toBe('4781552');
    expect(parsed.searchParams.get('moduleId')).toBe('3766491');
    expect(parsed.searchParams.get('launchMode')).toBe('POPUP');
    expect(parsed.searchParams.get('access_token')).toBe('test-token');
  });

  it('preview_isReflectedInTheUrl', () => {
    const params = new URL(
      GetModuleLaunchUrl({ internalResourceId: '1', courseId: 'course:1', preview: true })
    ).searchParams;

    expect(params.get('preview')).toBe('true');
  });

  it('contentLocale_overridesPageLocaleAndUsesUnderscores', () => {
    const params = new URL(
      GetModuleLaunchUrl({ internalResourceId: '1', courseId: 'course:1', contentLocale: 'fr-FR' })
    ).searchParams;

    expect(params.get('locale')).toBe('fr_FR');
  });

  it('emptyLocale_fallsBackToEnUnderscoreUs', () => {
    mockGetLocale.mockReturnValue('');
    mockGetALMConfig.mockReturnValue({
      almBaseURL: 'https://learningmanager.adobe.com',
      primeApiURL: 'https://learningmanager.adobe.com/primeapi/v2',
      pageLocale: '',
      csrfToken: '',
    } as any);

    const params = new URL(GetModuleLaunchUrl({ internalResourceId: 'res:1', courseId: 'course:1' }))
      .searchParams;
    expect(params.get('locale')).toBe('en_US');
  });

  it('numericInternalResourceId_isSentAsAString', () => {
    const params = new URL(
      GetModuleLaunchUrl({ internalResourceId: 1635138 as any, courseId: 'course:1' })
    ).searchParams;

    expect(params.get('resourceId')).toBe('1635138');
  });

  it('idsTooShort_areOmittedInsteadOfGuessed', () => {
    const params = new URL(
      GetModuleLaunchUrl({
        internalResourceId: '1',
        courseId: 'course:5',
        instanceId: 'course:5',
        moduleId: 'course:5_6',
      })
    ).searchParams;

    expect(params.get('courseId')).toBe('5');
    expect(params.has('courseInstanceId')).toBe(false);
    expect(params.has('moduleId')).toBe(false);
  });

  it('omitsInstanceAndModuleWhenNotProvided', () => {
    const params = new URL(GetModuleLaunchUrl({ internalResourceId: 'res:1', courseId: 'course:123' }))
      .searchParams;
    expect(params.has('courseInstanceId')).toBe(false);
    expect(params.has('moduleId')).toBe(false);
    expect(params.get('preview')).toBe('false');
  });
});

describe('ReportModuleStarted', () => {
  const mockAjax = RestAdapter.ajax as jest.Mock;
  const args = {
    userId: 'user 1',
    loId: 'course:123',
    instanceId: 'course:123_456',
    moduleId: 'course:123_456_789_0',
    moduleType: 'Elearning',
  };

  beforeEach(() => {
    setupDefaultMocks();
    mockAjax.mockResolvedValue({});
  });

  it('postsStartedStatementThenPlayerLoState', async () => {
    await ReportModuleStarted(args);

    expect(mockAjax).toHaveBeenCalledTimes(2);
    const [statementCall, stateCall] = mockAjax.mock.calls.map(c => c[0]);
    expect(statementCall.method).toBe('POST');
    expect(statementCall.url).toBe(
      'https://learningmanager.adobe.com/primeapi/v2/users/user%201/playerStatement?loId=course%3A123&loResourceId=course%3A123_456_789_0'
    );
    const statementBody = JSON.parse(statementCall.body);
    expect(statementBody).toEqual([{ verb: { id: 'started' }, timestamp: expect.any(String) }]);

    expect(stateCall.method).toBe('POST');
    expect(stateCall.url).toBe(
      'https://learningmanager.adobe.com/primeapi/v2/users/user%201/playerLOState?loId=course%3A123&loInstanceId=course%3A123_456'
    );
    expect(JSON.parse(stateCall.body)).toEqual({
      lastPlayingModule: 0,
      lastPlayingModuleUuid: null,
      lastPlayingCourseModuleType: 'ELEARNING',
      lastPlayingLoResourceId: 'course:123_456_789_0',
      timestamp: statementBody[0].timestamp,
    });
    expect(statementCall.headers).toEqual({ 'content-type': 'application/json' });
  });

  it('missingIds_postsNothing', async () => {
    await ReportModuleStarted({ ...args, userId: '' });
    await ReportModuleStarted({ ...args, instanceId: '' });

    expect(mockAjax).not.toHaveBeenCalled();
  });

  it('defaultsModuleTypeToEmptyString', async () => {
    await ReportModuleStarted({ ...args, moduleType: undefined });

    expect(JSON.parse(mockAjax.mock.calls[1][0].body).lastPlayingCourseModuleType).toBe('');
  });

  it('statementFailure_isSwallowedAndStillPostsPlayerLoState', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockAjax.mockRejectedValueOnce(new Error('boom'));

    await expect(ReportModuleStarted(args)).resolves.toBeUndefined();

    expect(mockAjax).toHaveBeenCalledTimes(2);
    expect(consoleError).toHaveBeenCalledTimes(1);
    consoleError.mockRestore();
  });
});

describe('LaunchModuleInPopup', () => {
  const open = jest.fn();
  const popup = { closed: false, close: jest.fn(), opener: {} as any, location: { href: '' } };
  const mockAjax = RestAdapter.ajax as jest.Mock;
  const args = {
    internalResourceId: '1635138',
    courseId: 'course:3175990',
    instanceId: 'course:3175990_4781552',
    moduleId: 'course:3175990_4781552_3766491_0',
    moduleType: 'Elearning',
    userId: 'user-1',
  };

  beforeEach(() => {
    jest.useFakeTimers();
    setupDefaultMocks();
    popup.closed = false;
    popup.location.href = '';
    open.mockReset();
    open.mockReturnValue(popup);
    mockAjax.mockResolvedValue({});
    mockGetWindowObject.mockReturnValue({ open } as any);
  });

  afterEach(() => {
    CancelPendingModulePopup();
    popup.closed = true;
    jest.advanceTimersByTime(500);
    jest.useRealTimers();
  });

  it('opened_launchesLtiUrlAndReportsStart', () => {
    expect(LaunchModuleInPopup(args)).toBe(true);

    expect(open.mock.calls[0][0]).toContain('/lti/launch/oidcLoginParams?');
    expect(mockAjax).toHaveBeenCalledTimes(1);
    expect(mockAjax.mock.calls[0][0].url).toContain('/users/user-1/playerStatement');
  });

  it('preview_launchesPreviewUrl', () => {
    expect(LaunchModuleInPopup({ ...args, preview: true, reportStart: false })).toBe(true);

    expect(new URL(open.mock.calls[0][0]).searchParams.get('preview')).toBe('true');
  });

  it('reportStartFalse_opensWithoutReporting', () => {
    expect(LaunchModuleInPopup({ ...args, reportStart: false })).toBe(true);

    expect(mockAjax).not.toHaveBeenCalled();
  });

  it('popupBlocked_returnsFalseAndDoesNotReport', () => {
    open.mockReturnValue(null);

    expect(LaunchModuleInPopup(args)).toBe(false);

    expect(mockAjax).not.toHaveBeenCalled();
  });

  it('usePending_navigatesPendingWindowInsteadOfOpeningAnother', () => {
    OpenPendingModulePopup();

    expect(LaunchModuleInPopup({ ...args, usePending: true })).toBe(true);

    expect(open).toHaveBeenCalledTimes(1);
    expect(popup.location.href).toContain('/lti/launch/oidcLoginParams');
    expect(mockAjax).toHaveBeenCalledTimes(1);
  });
});
