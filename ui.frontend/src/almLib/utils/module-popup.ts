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
import { getALMConfig, getAuthKey, getWindowObject } from './global';
import { RestAdapter } from './restAdapter';
import { getLocale } from './translationService';
import { PrimeDispatchEvent } from './widgets/base/EventHandlingBase';
import { PrimeEvent } from './widgets/common';

const POPUP_WINDOW_NAME = 'almModulePopup';
const POPUP_WIDTH = 900;
const POPUP_HEIGHT = 650;
const POPUP_CLOSE_POLL_MS = 500;
const PENDING_POPUP_TIMEOUT_MS = 60000;

let activePopup: Window | null = null;
let pendingPopup: Window | null = null;
let pendingTimer: ReturnType<typeof setTimeout> | undefined;
let watched: { moduleId: string; preview: boolean; timer: ReturnType<typeof setInterval> } | null =
  null;

const toHttpHref = (url: string): string | null => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
};

// `preview` is only sent for preview launches, so listeners can ignore them (no banner, no refresh).
const dispatchPopupEvent = (event: PrimeEvent, moduleId: string, preview = false) =>
  PrimeDispatchEvent(document, event, true, preview ? { moduleId, preview } : { moduleId });

// Closing the previous popup reports it as closed right away, so its module's progress still refreshes.
function closeActivePopup() {
  if (watched) {
    const { moduleId, preview, timer } = watched;
    clearInterval(timer);
    watched = null;
    dispatchPopupEvent(PrimeEvent.MODULE_POPUP_CLOSED, moduleId, preview);
  }
  if (activePopup && !activePopup.closed) {
    activePopup.close();
  }
  activePopup = null;
}

function openPopupWindow(href: string): Window | null {
  const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - POPUP_WIDTH) / 2));
  const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - POPUP_HEIGHT) / 2));
  // No noopener: that makes window.open return null, hiding both a blocked popup and its close.
  const features = `popup,width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${left},top=${top},toolbar=no,menubar=no,location=no,status=no,resizable=yes,scrollbars=yes`;
  closeActivePopup();
  // A reused window name would navigate an existing tab and ignore the size features.
  const popup = getWindowObject().open(href, `${POPUP_WINDOW_NAME}_${Date.now()}`, features);
  if (!popup) {
    return null;
  }
  activePopup = popup;
  try {
    popup.opener = null;
  } catch {
    // Cross-origin access can throw; the window is already open.
  }
  return popup;
}

function announcePopupOpened(popup: Window, moduleId: string, preview = false) {
  dispatchPopupEvent(PrimeEvent.MODULE_POPUP_OPENED, moduleId, preview);
  const timer = setInterval(() => {
    if (!popup.closed) {
      return;
    }
    clearInterval(timer);
    if (watched?.timer === timer) {
      watched = null;
    }
    dispatchPopupEvent(PrimeEvent.MODULE_POPUP_CLOSED, moduleId, preview);
  }, POPUP_CLOSE_POLL_MS);
  watched = { moduleId, preview, timer };
}

// Returns false when the URL is rejected or the browser blocks the popup.
export function LaunchModulePopup(url: string, moduleId = '', preview = false): boolean {
  const href = toHttpHref(url);
  const popup = href ? openPopupWindow(href) : null;
  if (!popup) {
    return false;
  }
  announcePopupOpened(popup, moduleId, preview);
  return true;
}

function takePendingPopup(): Window | null {
  clearTimeout(pendingTimer);
  pendingTimer = undefined;
  const popup = pendingPopup;
  pendingPopup = null;
  return popup;
}

// Blank window opened inside the click gesture, navigated once the async enrollment finishes.
export function OpenPendingModulePopup(): boolean {
  CancelPendingModulePopup();
  const popup = openPopupWindow('about:blank');
  pendingPopup = popup;
  if (popup) {
    // Safety net for flows that never navigate it, so no blank window is left behind.
    pendingTimer = setTimeout(CancelPendingModulePopup, PENDING_POPUP_TIMEOUT_MS);
  }
  return !!popup;
}

// Falls back to a fresh popup when no pending one exists; a pending window the learner closed stays closed.
export function CompleteModulePopupLaunch(url: string, moduleId = ''): boolean {
  const popup = takePendingPopup();
  if (!popup) {
    return LaunchModulePopup(url, moduleId);
  }
  if (popup.closed) {
    return false;
  }
  const href = toHttpHref(url);
  if (!href) {
    popup.close();
    return false;
  }
  try {
    popup.location.href = href;
  } catch {
    popup.close();
    return false;
  }
  announcePopupOpened(popup, moduleId);
  return true;
}

export function CancelPendingModulePopup() {
  const popup = takePendingPopup();
  if (popup && !popup.closed) {
    popup.close();
  }
}

// The popup player does not report progress itself, so the "started" statement and the
// last-playing state that the embedded player used to send are posted here instead.
export async function ReportModuleStarted({
  userId,
  loId,
  instanceId,
  moduleId,
  moduleType = '',
}: {
  userId?: string;
  loId: string;
  instanceId: string;
  moduleId: string;
  moduleType?: string;
}): Promise<void> {
  if (!userId || !loId || !instanceId || !moduleId) {
    return;
  }
  const baseUrl = `${getALMConfig().primeApiURL}/users/${encodeURIComponent(userId)}`;
  const headers = { 'content-type': 'application/json' };
  const timestamp = new Date().toISOString();
  const post = async (url: string, body: unknown) => {
    try {
      await RestAdapter.ajax({ url, method: 'POST', body: JSON.stringify(body), headers });
    } catch (e) {
      console.error('Failed to report module start', e);
    }
  };

  await post(
    `${baseUrl}/playerStatement?loId=${encodeURIComponent(loId)}&loResourceId=${encodeURIComponent(moduleId)}`,
    [{ verb: { id: 'started' }, timestamp }]
  );
  await post(
    `${baseUrl}/playerLOState?loId=${encodeURIComponent(loId)}&loInstanceId=${encodeURIComponent(instanceId)}`,
    {
      lastPlayingModule: 0,
      lastPlayingModuleUuid: null,
      lastPlayingCourseModuleType: moduleType.toUpperCase(),
      lastPlayingLoResourceId: moduleId,
      timestamp,
    }
  );
}

// "course:123_456_789_0" -> part at `index` of "123_456_789_0"; empty when the id is too short.
const numericIdPart = (id: string, index: number): string =>
  id.replace(/^[a-zA-Z]+:/, '').split('_')[index] ?? '';

export function GetModuleLaunchUrl({
  internalResourceId,
  courseId,
  instanceId,
  moduleId,
  contentLocale,
  preview = false,
}: {
  internalResourceId: string;
  courseId: string;
  instanceId?: string;
  moduleId?: string;
  contentLocale?: string;
  preview?: boolean;
}): string {
  const config = getALMConfig();
  const locale = contentLocale || getLocale(config.pageLocale) || config.pageLocale || 'en_US';
  const params = new URLSearchParams({
    resourceId: String(internalResourceId),
    preview: String(preview),
    locale: locale.replace(/-/g, '_'),
    courseId: numericIdPart(courseId, 0),
    launchMode: 'POPUP',
  });
  const courseInstanceId = instanceId && numericIdPart(instanceId, 1);
  if (courseInstanceId) {
    params.set('courseInstanceId', courseInstanceId);
  }
  const numericModuleId = moduleId && numericIdPart(moduleId, 2);
  if (numericModuleId) {
    params.set('moduleId', numericModuleId);
  }
  const authKey = getAuthKey();
  return `${config.primeApiURL}/lti/launch/oidcLoginParams?${params.toString()}${
    authKey ? `&${authKey}` : ''
  }`;
}

// Builds the LTI URL, opens it (into the pending window when `usePending`), and reports the start once it opened.
export function LaunchModuleInPopup({
  internalResourceId,
  courseId,
  instanceId,
  moduleId,
  moduleType,
  userId,
  contentLocale,
  usePending = false,
  reportStart = true,
  preview = false,
}: {
  internalResourceId: string;
  courseId: string;
  instanceId: string;
  moduleId: string;
  moduleType?: string;
  userId?: string;
  contentLocale?: string;
  usePending?: boolean;
  reportStart?: boolean;
  preview?: boolean;
}): boolean {
  const url = GetModuleLaunchUrl({
    internalResourceId,
    courseId,
    instanceId,
    moduleId,
    contentLocale,
    preview,
  });
  const opened = usePending
    ? CompleteModulePopupLaunch(url, moduleId)
    : LaunchModulePopup(url, moduleId, preview);
  if (opened && reportStart) {
    ReportModuleStarted({ userId, loId: courseId, instanceId, moduleId, moduleType });
  }
  return opened;
}
