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
  ALM_PLAYER_CLOSE,
  ALM_PLAYER_CLOSE_FROM_PARENT,
  ALM_PLAYER_LAUNCH,
  ALM_PLAYER_MODULE_CHANGED,
} from './constants';
import {
  getALMConfig,
  getALMObject,
  getAuthKey,
  GetPrimeEmitEventLinks,
  getWindowObject,
  redirectToLoginAndAbort,
  sendEvent,
} from './global';
import { getLocale } from './translationService';
import { PrimeDispatchEvent, SendMessageToParent } from './widgets/base/EventHandlingBase';
import { PrimeEvent } from './widgets/common';
import { GetTranslation } from './translationService';
import {
  isOfflineModeInApp,
  launchOfflinePlayer,
  isLoadedInsideApp,
} from './mobileAppUtils/appUtils';
import { generateAllOverviewLinksForLO, getOfflineSyncUrls } from './mobileAppUtils/downloadUtils';
// let currenttrainingId = "";
let playerIframe: HTMLIFrameElement | null = null;
let savedScrollPosition = 0;
let currentPlayerEventsHandler: ((event: MessageEvent) => void) | null = null;
let currentPlayerProps: any = null;
const dispatchEvent = (eventDetail: any, event: PrimeEvent) => {
  PrimeDispatchEvent(document, event, false, eventDetail);
};

export function LaunchPlayer(props: any) {
  if (!props.isAnonymousMode && redirectToLoginAndAbort()) {
    return;
  }

  let playeURL: string;
  try {
    playeURL = GetPlayerURl(
      props.trainingId,
      props.moduleId,
      props.instanceId,
      props.isMultienrolled,
      props.note_id,
      props.note_position,
      props.isResetRequired,
      props.isAnonymousMode,
      props.parentTrainingId
    );
  } catch (error) {
    console.error('Unable to launch learning content', error);
    if (props.onError) {
      props.onError(error);
    } else {
      redirectToLoginAndAbort(true);
    }
    return;
  }
  sendEvent(ALM_PLAYER_LAUNCH);

  if (isOfflineModeInApp()) {
    console.log('LaunchPlayer: Offline mode detected, launching offline player');

    const lo = props.lo;
    const instanceId = props.instanceId || '';

    let overviewLinks: string[] = [];
    let offlineSyncLinks: string[] = [];

    if (lo) {
      overviewLinks = generateAllOverviewLinksForLO(lo, instanceId);
      offlineSyncLinks = getOfflineSyncUrls(lo, instanceId);
    }

    launchOfflinePlayer({
      offlinePlayerUrl: playeURL,
      loOverviewLink: overviewLinks[0] || '',
      offlineSyncLinks: offlineSyncLinks,
      subLoOverviewLinks: overviewLinks.slice(1),
    });

    getALMObject().playerLaunchTimeStamp = Date.now();
    return;
  }

  const playerEventsHandler = (event: MessageEvent) => {
    if (event.data === 'status:close' || event.data.type === ALM_PLAYER_CLOSE_FROM_PARENT) {
      closeCurrentPlayer();
    } else if (event.data === 'status:requiredAuth') {
      const almObject = getALMObject();
      if (!almObject.isPrimeUserLoggedIn()) {
        return;
      }

      const almConfig = getALMConfig();
      const playerAuth: { value?: string; type?: string } = {};
      playerAuth.value = almConfig.csrfToken || almObject.getAccessToken();
      playerAuth.type = almConfig.csrfToken ? 'authType:csrfToken' : 'authType:accessToken';
      playerIframe?.contentWindow?.postMessage(playerAuth, '*');
    } else if (
      event.data?.type === 'MODULE_LOADED' &&
      event.data?.contentType === 'VIDEO' &&
      props.isAutoPlay
    ) {
      playerIframe?.contentWindow?.postMessage({ type: 'play' }, '*');
    } else if (event.data?.type === ALM_PLAYER_MODULE_CHANGED) {
      props.onModuleChanged &&
        typeof props.onModuleChanged === 'function' &&
        props.onModuleChanged(event.data.moduleId);
    }
  };

  getWindowObject().addEventListener('message', playerEventsHandler, false);
  currentPlayerEventsHandler = playerEventsHandler;
  currentPlayerProps = props;

  // Save current scroll position BEFORE cleanup (in case cleanup restores a previous position)
  savedScrollPosition = window.scrollY;
  cleanUp();
  const iframeDimension = props?.playerDimension || '100%';
  const overlay = document.createElement('div');
  overlay.id = 'primePlayerOverlay';
  overlay.style.display = 'grid';
  overlay.style.position = 'fixed';
  overlay.style.width = '100%';
  overlay.style.height = CSS.supports('height', '100dvh') ? '100dvh' : '100%';
  overlay.style.top = '0';
  overlay.style.left = '0';
  overlay.style.right = '0';
  overlay.style.bottom = '0';
  overlay.style.backgroundColor = 'rgba(0,0,0,0.95)';
  overlay.style.zIndex = '99999';
  document.body.appendChild(overlay);
  // Apply fixed positioning with saved scroll position
  document.body.style.top = `-${savedScrollPosition}px`;
  document.body.style.position = 'fixed';
  document.body.style.width = '100%';
  document.body.style.height = '100%';
  document.body.style.overflow = 'hidden';
  document.body.style.touchAction = 'none';
  document.body.style.overscrollBehavior = 'none';
  playerIframe = document.createElement('iframe');
  playerIframe.style.display = 'flex';
  playerIframe.id = 'pplayer_iframe';
  playerIframe.name = 'pfplayer_frame';
  playerIframe.setAttribute('allowtransparency', 'true');
  playerIframe.setAttribute('webkitallowfullscreen', 'true');
  playerIframe.setAttribute('mozallowfullscreen', 'true');
  playerIframe.setAttribute('msallowfullscreen', 'true');
  playerIframe.setAttribute('allowfullscreen', 'true');
  playerIframe.setAttribute('title', GetTranslation('pplayer.iframe.title'));
  playerIframe.setAttribute('aria-label', GetTranslation('pplayer.iframe.aria'));
  // allow must be set before src so the permissions policy is locked in before navigation starts
  playerIframe.setAttribute(
    'allow',
    'camera *; microphone *; display-capture *; autoplay *; encrypted-media *'
  );
  playerIframe.src = playeURL;
  playerIframe.width = iframeDimension;
  playerIframe.height = iframeDimension;
  playerIframe.style.margin = 'auto';
  playerIframe.style.border = 'none';
  overlay.appendChild(playerIframe);

  SendMessageToParent(
    { type: PrimeEvent.PLAYER_LAUNCH, loId: props.trainingId },
    GetPrimeEmitEventLinks()
  );
  getALMObject().playerLaunchTimeStamp = Date.now();
}

function cleanUp() {
  const overlay = document.getElementById('primePlayerOverlay') as HTMLElement;
  if (playerIframe) {
    playerIframe.src = 'about:blank';
    playerIframe.remove();
    playerIframe = null;
  }
  if (overlay) {
    overlay.style.display = 'none';
    overlay.remove();
  }
  document.body.style.overflow = 'hidden scroll';
  document.body.style.touchAction = 'auto';
  // Restore scroll position only if we have a saved position
  if (savedScrollPosition !== 0 || document.body.style.position === 'fixed') {
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    document.body.style.height = '';
    document.body.style.overflow = '';
    document.body.style.overscrollBehavior = '';
    window.scrollTo(0, savedScrollPosition);
  }
  savedScrollPosition = 0;
}

function handlePlayerClose(trainingId: string) {
  if (!trainingId) {
    return;
  }
  cleanUp();
}

function closeCurrentPlayer() {
  const props = currentPlayerProps;
  if (currentPlayerEventsHandler) {
    getWindowObject().removeEventListener('message', currentPlayerEventsHandler);
    currentPlayerEventsHandler = null;
  }
  currentPlayerProps = null;
  handlePlayerClose(props.trainingId);
  props.callBackFn && typeof props.callBackFn === 'function' && props.callBackFn();
  sendEvent(ALM_PLAYER_CLOSE);
  dispatchEvent({ loId: props.trainingId }, PrimeEvent.PLAYER_CLOSE);
}

// Allows callers outside the player iframe (e.g. a browser back/popstate handler
// navigating away from a module route) to close the player the same way the
// in-player close button / postMessage('status:close') does.
export function ClosePlayerFromOutside() {
  if (!playerIframe) {
    // Player isn't open — nothing to do.
    return;
  }
  closeCurrentPlayer();
}

function getAnonymousAccountId(): string {
  const config = getALMConfig();
  if (config.accountId) {
    return config.accountId;
  }
  let accountData;
  try {
    accountData = JSON.parse(config.accountData || '{}');
  } catch {
    throw new Error('Invalid account configuration for anonymous playback');
  }
  const accountId = accountData?.id || accountData?.data?.id;
  if (!accountId) {
    throw new Error('An account ID is required for anonymous playback');
  }
  return accountId;
}

export function GetPlayerURl(
  trainingId = '',
  moduleId = '',
  instanceId = '',
  isMultienrolled: boolean,
  note_id: '',
  note_position: '',
  isResetRequired = false,
  isAnonymousMode = false,
  parentTrainingId = ''
): string {
  const primeConfig = getALMConfig();
  const hostName = primeConfig.almBaseURL;
  let parsedHostName;
  try {
    if (typeof hostName === 'string' && hostName.startsWith('http')) {
      const hostUrl = new URL(hostName);
      parsedHostName = hostUrl.hostname;
    }
  } catch (error) {
    //do nothing, hostname=hostname
  }
  parsedHostName = parsedHostName || hostName;
  const playerEndPoint = '/app/player?';

  if (isAnonymousMode) {
    if (primeConfig.customDomain) {
      parsedHostName = primeConfig.customDomain;
    }
    // When a custom domain is configured, load the player from that domain itself rather
    // than the generic almBaseURL — hostName already carries its own scheme (from
    // almDomain), so only the bare customDomain needs one prepended.
    const playerBaseUrl = primeConfig.customDomain
      ? `https://${primeConfig.customDomain}`
      : hostName;
    const accountId = getAnonymousAccountId();
    let anonUrl = `${playerBaseUrl}${playerEndPoint}anonymous_mode=true&account_id=${accountId}&lo_id=${trainingId}&hostname=${parsedHostName}&trapfocus=true&is_native=true`;
    if (moduleId) {
      anonUrl = `${anonUrl}&module_id=${moduleId}`;
    }
    if (instanceId) {
      anonUrl = `${anonUrl}&instance_id=${instanceId}`;
    }
    if (parentTrainingId.startsWith('certification:')) {
      anonUrl = `${anonUrl}&certification_id=${encodeURIComponent(parentTrainingId)}`;
    } else if (parentTrainingId.startsWith('learningProgram:')) {
      anonUrl = `${anonUrl}&learning_program_id=${encodeURIComponent(parentTrainingId)}`;
    }
    return anonUrl;
  }

  const key = `lo_id=${trainingId}`;
  //to-do handle preview/guest
  const insideApp = isLoadedInsideApp();
  let url = `${hostName}${playerEndPoint}${key}&hostname=${parsedHostName}&trapfocus=true&is_native=true${insideApp ? '&isInsideApp=true' : ''}&reset_attempt=${isResetRequired}`;
  if (moduleId) {
    url = `${url}&module_id=${moduleId}`;
  }
  const locale = getLocale(primeConfig.pageLocale);
  if (locale) {
    url = `${url}&locale=${locale}`;
  }
  if (instanceId) {
    url = `${url}&instance_id=${instanceId}`;
    if (isMultienrolled) {
      url = `${url}&is_multienrolled=true`;
    }
  }
  if (note_id && note_position) {
    url = `${url}&note_position=${note_position}&note_id=${note_id}`;
  }
  if (getWindowObject().sendAuthInHeaders) {
    url = `${url}&send_auth_in_headers=true`;
  } else {
    const authKey = getAuthKey();
    url = `${url}&${authKey}`;
  }

  return url;
}
