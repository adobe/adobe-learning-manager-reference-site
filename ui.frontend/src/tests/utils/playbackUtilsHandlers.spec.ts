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
  getALMObject: jest.fn(),
  getAuthKey: jest.fn(),
  GetPrimeEmitEventLinks: jest.fn(),
  getWindowObject: jest.fn(),
  redirectToLoginAndAbort: jest.fn(),
  sendEvent: jest.fn(),
}));
jest.mock('@utils/translationService', () => ({
  getLocale: jest.fn(),
  GetTranslation: jest.fn((key: string) => key),
}));
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  PrimeDispatchEvent: jest.fn(),
  SendMessageToParent: jest.fn(),
}));
jest.mock('@utils/widgets/common', () => ({
  PrimeEvent: { PLAYER_LAUNCH: 'PLAYER_LAUNCH', PLAYER_CLOSE: 'PLAYER_CLOSE' },
}));
jest.mock('@utils/mobileAppUtils/appUtils', () => ({
  isOfflineModeInApp: jest.fn(),
  launchOfflinePlayer: jest.fn(),
  isLoadedInsideApp: jest.fn(),
}));
jest.mock('@utils/mobileAppUtils/downloadUtils', () => ({
  generateAllOverviewLinksForLO: jest.fn(),
  getOfflineSyncUrls: jest.fn(),
}));

import * as g from '@utils/global';
import * as ts from '@utils/translationService';
import * as app from '@utils/mobileAppUtils/appUtils';
import { LaunchPlayer, GetPlayerURl, ClosePlayerFromOutside } from '@utils/playback-utils';

const asMock = (f: any) => f as jest.Mock;
let handler: (e: any) => void;
let win: any;
let almObject: any;
let almConfig: any;

function arrange(config: any = {}, obj: any = {}) {
  almConfig = { almBaseURL: 'https://lm.example.com', pageLocale: 'en-US', csrfToken: '', ...config };
  almObject = {
    isPrimeUserLoggedIn: jest.fn(() => true),
    getAccessToken: jest.fn(() => 'access-tok'),
    playerLaunchTimeStamp: 0,
    ...obj,
  };
  asMock(g.getALMConfig).mockReturnValue(almConfig);
  asMock(g.getALMObject).mockReturnValue(almObject);
  asMock(g.getAuthKey).mockReturnValue('access_token=abc');
  asMock(g.redirectToLoginAndAbort).mockReturnValue(false);
  asMock(ts.getLocale).mockReturnValue('');
  asMock(app.isOfflineModeInApp).mockReturnValue(false);
  asMock(app.isLoadedInsideApp).mockReturnValue(false);
  win = {
    addEventListener: jest.fn((evt: string, h: any) => {
      if (evt === 'message') handler = h;
    }),
    removeEventListener: jest.fn(),
    sendAuthInHeaders: false,
  };
  asMock(g.getWindowObject).mockReturnValue(win);
}

function launch(props: any = {}) {
  LaunchPlayer({ trainingId: 'course:1', instanceId: '', ...props });
  const iframe = document.getElementById('pplayer_iframe') as HTMLIFrameElement;
  const post = jest.spyOn(iframe.contentWindow as Window, 'postMessage').mockImplementation(() => {});
  return { iframe, post };
}

afterEach(() => {
  ClosePlayerFromOutside();
  document.body.innerHTML = '';
});

describe('player message handler: requiredAuth', () => {
  it('requiredAuth_csrfConfigured_postsCsrfTokenToIframe', () => {
    arrange({ csrfToken: 'csrf-1' });
    const { post } = launch();
    handler({ data: 'status:requiredAuth' });
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith({ value: 'csrf-1', type: 'authType:csrfToken' }, '*');
  });

  it('requiredAuth_noCsrf_postsAccessTokenToIframe', () => {
    arrange({ csrfToken: '' });
    const { post } = launch();
    handler({ data: 'status:requiredAuth' });
    expect(post).toHaveBeenCalledWith({ value: 'access-tok', type: 'authType:accessToken' }, '*');
  });

  it('requiredAuth_userNotLoggedIn_postsNothing', () => {
    arrange({ csrfToken: 'csrf-1' }, { isPrimeUserLoggedIn: jest.fn(() => false) });
    const { post } = launch();
    handler({ data: 'status:requiredAuth' });
    expect(post).not.toHaveBeenCalled();
  });
});

describe('player message handler: autoplay / module change / close', () => {
  it('moduleLoaded_videoWithAutoPlay_postsPlay', () => {
    arrange();
    const { post } = launch({ isAutoPlay: true });
    handler({ data: { type: 'MODULE_LOADED', contentType: 'VIDEO' } });
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith({ type: 'play' }, '*');
  });

  it.each([
    ['autoPlayOff', { isAutoPlay: false }, { type: 'MODULE_LOADED', contentType: 'VIDEO' }],
    ['notVideo', { isAutoPlay: true }, { type: 'MODULE_LOADED', contentType: 'PDF' }],
    ['otherType', { isAutoPlay: true }, { type: 'MODULE_READY', contentType: 'VIDEO' }],
  ])('moduleLoaded_%s_postsNothing', (_n, props, data) => {
    arrange();
    const { post } = launch(props);
    handler({ data });
    expect(post).not.toHaveBeenCalled();
  });

  it('moduleChanged_withCallback_forwardsModuleId', () => {
    arrange();
    const onModuleChanged = jest.fn();
    launch({ onModuleChanged });
    handler({ data: { type: 'ALM_PLAYER_MODULE_CHANGED', moduleId: 'module:9' } });
    expect(onModuleChanged).toHaveBeenCalledTimes(1);
    expect(onModuleChanged).toHaveBeenCalledWith('module:9');
  });

  it('moduleChanged_callbackNotAFunction_doesNotThrow', () => {
    arrange();
    launch({ onModuleChanged: 'nope' });
    expect(() =>
      handler({ data: { type: 'ALM_PLAYER_MODULE_CHANGED', moduleId: 'module:9' } })
    ).not.toThrow();
  });

  it('statusCloseMessage_closesPlayerRemovesListenerAndNotifies', () => {
    arrange();
    const callBackFn = jest.fn();
    launch({ callBackFn });
    const registered = handler;
    handler({ data: 'status:close' });
    expect(callBackFn).toHaveBeenCalledTimes(1);
    expect(win.removeEventListener).toHaveBeenCalledWith('message', registered);
    expect(document.getElementById('primePlayerOverlay')).toBeNull();
  });

  it('closeFromParentMessage_closesPlayerAndNotifiesOnce', () => {
    arrange();
    const callBackFn = jest.fn();
    launch({ callBackFn });
    handler({ data: { type: 'ALM_PLAYER_CLOSE_FROM_PARENT' } });
    expect(callBackFn).toHaveBeenCalledTimes(1);
    expect(document.getElementById('primePlayerOverlay')).toBeNull();
    expect(asMock(g.sendEvent)).toHaveBeenLastCalledWith('ALM_PLAYER_CLOSE');
  });

  it('unrelatedMessage_doesNothing', () => {
    arrange();
    const callBackFn = jest.fn();
    const { post } = launch({ callBackFn });
    handler({ data: { type: 'SOMETHING_ELSE' } });
    expect(callBackFn).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
    expect(document.getElementById('primePlayerOverlay')).not.toBeNull();
  });
});

describe('GetPlayerURl host parsing and auth', () => {
  it('GetPlayerURl_nonHttpBase_usesRawHostnameParam', () => {
    arrange({ almBaseURL: 'learningmanager.adobe.com' });
    const url = GetPlayerURl('course:1', '', '', false, '', '', false);
    expect(url).toBe(
      'learningmanager.adobe.com/app/player?lo_id=course:1&hostname=learningmanager.adobe.com&trapfocus=true&is_native=true&reset_attempt=false&access_token=abc'
    );
  });

  it('GetPlayerURl_httpBaseWithPath_hostnameParamIsHostOnly', () => {
    arrange({ almBaseURL: 'https://lm.example.com:8443/base' });
    const url = GetPlayerURl('course:1', '', '', false, '', '', false);
    expect(url).toContain('&hostname=lm.example.com&');
    expect(url.startsWith('https://lm.example.com:8443/base/app/player?lo_id=course:1')).toBe(true);
  });

  it('GetPlayerURl_unparseableHttpBase_fallsBackToRawBase', () => {
    arrange({ almBaseURL: 'http://[bad' });
    const url = GetPlayerURl('course:1', '', '', false, '', '', false);
    expect(url).toContain('&hostname=http://[bad&');
  });

  it('GetPlayerURl_nonHttpSchemeBase_isNotHostnameParsed', () => {
    arrange({ almBaseURL: 'ftp://files.example.com/x' });
    const url = GetPlayerURl('course:1', '', '', false, '', '', false);
    expect(url).toContain('&hostname=ftp://files.example.com/x&');
  });

  it('GetPlayerURl_multienrolledWithoutInstance_omitsFlag', () => {
    arrange();
    const url = GetPlayerURl('course:1', '', '', true, '', '', false);
    expect(url).not.toContain('is_multienrolled');
    expect(url).not.toContain('instance_id');
  });

  it('GetPlayerURl_noteParams_appendedPositionThenId', () => {
    arrange();
    const url = GetPlayerURl('course:1', '', '', false, 'n1' as any, '77' as any, false);
    expect(url).toContain('&note_position=77&note_id=n1');
  });

  it('GetPlayerURl_sendAuthInHeaders_appendsFlagInsteadOfAuthKey', () => {
    arrange();
    asMock(g.getWindowObject).mockReturnValue({ sendAuthInHeaders: true });
    const url = GetPlayerURl('course:1', '', '', false, '', '', false);
    expect(url.endsWith('&send_auth_in_headers=true')).toBe(true);
    expect(url).not.toContain('access_token=abc');
  });

  it('GetPlayerURl_insideAppAndReset_appendsFlagsInOrder', () => {
    arrange();
    asMock(app.isLoadedInsideApp).mockReturnValue(true);
    const url = GetPlayerURl('course:1', '', '', false, '', '', true);
    expect(url).toContain('&is_native=true&isInsideApp=true&reset_attempt=true');
  });

  it('GetPlayerURl_noteIdWithoutPosition_omitsNoteParams', () => {
    arrange();
    const url = GetPlayerURl('course:1', '', '', false, 'n1' as any, '' as any, false);
    expect(url).not.toContain('note_id');
    expect(url).not.toContain('note_position');
  });
});
