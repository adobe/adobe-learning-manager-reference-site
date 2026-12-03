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
import type { Key } from '@react-types/shared';
import {
  PrimeLearningObject,
  PrimeLearningObjectInstance,
  PrimeLearningObjectResource,
  PrimeLoInstanceSummary,
  PrimeLocalizationMetadata,
  PrimeResource,
} from '../models/PrimeModels';
import { PAPI_ERROR_CODES, PENDING_SUBMISSION } from './constants';
import { GetTranslation } from './translationService';

export interface EnrollmentWindowState {
  isOpen: boolean;
  /** Date on which self-enrollment opens for this learner; only set when the window is not open */
  opensOn?: string;
  /** true when `opensOn` is the reserved-group (early) date */
  isGroupOpenDate: boolean;
}

const isFutureDate = (date: string | null | undefined, now: Date) => {
  if (!date) {
    return false;
  }
  const time = new Date(date).getTime();
  // Unparseable dates fail open - the server remains the source of truth for the window check
  return !isNaN(time) && time > now.getTime();
};

/**
 * Mirrors server-core `EnrollmentWindowPolicy.evaluateForEnroll`:
 *  - reserved-group member with an open-for-groups date: that date alone decides
 *  - everyone else (or no group date): open-for-all decides (null => open)
 * `inReservedGroup` comes from the learner-personalised instance summary and is only present when
 * the course has group reservation on.
 */
export const getEnrollmentWindowState = (
  instance?: Partial<
    Pick<PrimeLearningObjectInstance, 'enrollmentOpenDateForAll' | 'enrollmentOpenDateForGroups'>
  >,
  summary?: Partial<Pick<PrimeLoInstanceSummary, 'inReservedGroup'>>,
  now: Date = new Date()
): EnrollmentWindowState => {
  const openForGroups = instance?.enrollmentOpenDateForGroups;
  const isGroupOpenDate = !!summary?.inReservedGroup && !!openForGroups;
  const opensOn = isGroupOpenDate ? openForGroups : instance?.enrollmentOpenDateForAll;

  return isFutureDate(opensOn, now)
    ? { isOpen: false, opensOn: opensOn!, isGroupOpenDate }
    : { isOpen: true, isGroupOpenDate: false };
};

// public-api ApiStrings.ResponseStrings.ERROR_ENROLLMENT_WINDOW_NOT_OPEN
const ENROLLMENT_WINDOW_NOT_OPEN_API_MESSAGE = 'Enrollment is not open yet for the instance';

/**
 * Extracts the most specific known error code from a failed enrollment request. The code may be the
 * top-level `errorId`, sit in `source.info`, or be nested in a per-course list (flex LP
 * `CREATION_FAILED`), so the raw response is scanned for known codes before falling back to `errorId`.
 */
export const getEnrollmentErrorCode = (error: any): string => {
  if (!error) {
    return '';
  }
  const KNOWN_ENROLLMENT_ERROR_CODES: string[] = Object.values(PAPI_ERROR_CODES || {});
  if (typeof error.message === 'string' && KNOWN_ENROLLMENT_ERROR_CODES.includes(error.message)) {
    return error.message;
  }
  const responseText = error.responseText;
  if (typeof responseText !== 'string' || !responseText) {
    return '';
  }
  const knownCode = KNOWN_ENROLLMENT_ERROR_CODES.find(code =>
    new RegExp(`\\b${code}\\b`).test(responseText)
  );
  if (knownCode) {
    return knownCode;
  }
  // public-api maps the instance-switch (PATCH) rejection to a plain BAD_REQUEST without an errorId
  if (responseText.includes(ENROLLMENT_WINDOW_NOT_OPEN_API_MESSAGE)) {
    return PAPI_ERROR_CODES.ERROR_ENROLLMENT_WINDOW_NOT_OPEN;
  }
  try {
    return JSON.parse(responseText)?.errorId || '';
  } catch (e) {
    return '';
  }
};

/** Learner-facing message for enrollment-window rejections; undefined for other codes */
export const getEnrollmentWindowErrorMessage = (errorCode: string): string | undefined => {
  switch (errorCode) {
    case PAPI_ERROR_CODES.ERROR_ENROLLMENT_WINDOW_NOT_OPEN:
      return GetTranslation('alm.enrollment.error.windowNotOpen', true);
    case PAPI_ERROR_CODES.FLEX_LP_ENROLLMENT_WINDOW_NOT_OPEN:
      return GetTranslation('alm.enrollment.error.flexLp.windowNotOpen', true);
    default:
      return undefined;
  }
};

/** Message for a failed enrollment request, falling back to the generic enrollment error */
export const getEnrollmentErrorMessage = (error: any): string =>
  getEnrollmentWindowErrorMessage(getEnrollmentErrorCode(error)) ||
  GetTranslation('alm.enrollment.error');

//training actions for “active” learner enrollment */
const OFFLINE_DOWNLOAD_ENROLLMENT_STATES = new Set(['ENROLLED', 'STARTED', 'COMPLETED']);

/** Whether any module on this instance is a team-based activity. */
export const hasTeamBasedActivity = (trainingInstance?: PrimeLearningObjectInstance): boolean =>
  trainingInstance?.loResources?.some((res: any) => res.teamBasedActivity ?? false) ?? false;

/** Whether switching away from this instance should be blocked due to an existing team submission. */
export const isTeamSubmissionSwitchBlocked = (
  currentInstance?: PrimeLearningObjectInstance
): boolean =>
  !!currentInstance?.loResources?.some(
    (loResource: any) =>
      loResource.teamBasedActivity &&
      loResource.submissionState &&
      loResource.submissionState !== PENDING_SUBMISSION
  );

/**
 * Instance ids to include in offline download (multi-enrollment: all active instance enrollments).
 * Falls back to primary / caller instance when instance-level enrollment is not on the payload.
 */
export const getInstanceIdsForOfflineDownload = (
  lo: PrimeLearningObject,
  fallbackInstanceId?: string
): string[] => {
  const downloadInstanceIds = (lo.instances ?? [])
    .filter(
      inst =>
        inst.enrollment?.state && OFFLINE_DOWNLOAD_ENROLLMENT_STATES.has(inst.enrollment.state)
    )
    .map(inst => inst.id);
  const uniqueDownloadInstanceIds = [...new Set(downloadInstanceIds)];
  if (uniqueDownloadInstanceIds.length > 0) {
    return uniqueDownloadInstanceIds;
  }
  const primaryInstanceId =
    lo.enrollment?.loInstance?.id || (fallbackInstanceId ? String(fallbackInstanceId) : '');
  return primaryInstanceId ? [primaryInstanceId] : [];
};

export const checkIfEnrollmentDeadlineNotPassed = (instance: PrimeLearningObjectInstance) => {
  const enrollmentDeadlineStr = instance.enrollmentDeadline;
  return enrollmentDeadlineStr && new Date(enrollmentDeadlineStr) < new Date() ? false : true;
};

export const checkIfCompletionDeadlineNotPassed = (instance: PrimeLearningObjectInstance) => {
  const completionDeadlineStr = instance.completionDeadline;
  return completionDeadlineStr && new Date(completionDeadlineStr) < new Date() ? false : true;
};

export const checkIfUnenrollmentDeadlinePassed = (instance: PrimeLearningObjectInstance) => {
  const unenrollmentDeadlineStr = instance.unenrollmentDeadline;
  return unenrollmentDeadlineStr && new Date(unenrollmentDeadlineStr) >= new Date() ? false : true;
};

export const getResourceBasedOnLocale = (
  loResource: PrimeLearningObjectResource,
  locale: string
): PrimeResource => {
  if (!loResource || !loResource.resources) {
    return {} as PrimeResource;
  }
  return (
    loResource.resources.filter(item => item.locale === locale)[0] ||
    loResource.resources.filter(item => item.locale === 'en-US')[0] ||
    loResource.resources[0]
  );
};

export const filterInstanceList = (listArray: any[], selectedLanguage: Key): any[] =>
  getInstancesByLocale(listArray, selectedLanguage.toString());

export const getLoInstanceLocales = (
  instances: PrimeLearningObjectInstance[]
): Set<string | undefined | null> => {
  const loInstanceLocales: Set<string | undefined | null> = new Set();
  instances?.forEach(instance => {
    loInstanceLocales.add(instance.locale);
  });
  return loInstanceLocales;
};

export const getLanguageDropdownObject = (
  contentLocales: PrimeLocalizationMetadata[],
  loInstanceLocales: Set<string | undefined | null>
): { [key: string]: string } => {
  const languageDropdownObject: { [key: string]: string } = {};
  languageDropdownObject['all'] = GetTranslation('alm.instance.all');
  contentLocales?.forEach((contentLocale: { locale: string; name: string }) => {
    if (loInstanceLocales.has(contentLocale.locale)) {
      languageDropdownObject[contentLocale.locale] = contentLocale.name;
    }
  });
  if (loInstanceLocales.has(undefined) || loInstanceLocales.has(null)) {
    languageDropdownObject['notAssigned'] = GetTranslation('alm.instance.notAssigned');
  }
  return languageDropdownObject;
};

const getInstancesByLocale = (arr: any, locale: string) => {
  return arr.filter((item: any) => {
    if (locale === 'all') {
      return item;
    } else if (locale === 'notAssigned') {
      return !item.locale;
    } else if (item.locale === locale) {
      return item;
    }
  });
};
