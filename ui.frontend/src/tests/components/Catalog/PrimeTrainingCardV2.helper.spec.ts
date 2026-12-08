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
import type { PrimeAccount, PrimeLearningObject, PrimeLearningObjectInstance } from '@models/PrimeModels';
import { WidgetTypeNew } from '@utils/widgets/common';
import { ACTIVE, COURSE, CERTIFICATION, LEARNING_PROGRAM, PERSONALIZED_PATH, JOBAID } from '@utils/constants';

jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(() => ({})),
  getALMObject: jest.fn(),
  getWidgetConfig: jest.fn(() => ({})),
  getWindowObject: jest.fn(),
  navigateToLo: jest.fn(),
  isUserLoggedIn: jest.fn(() => true),
}));

jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  GetCertPageLink: jest.fn(() => '/cert-page'),
  GetCourseInstancePageLink: jest.fn(() => '/course-instance-page'),
  GetCoursePageLink: jest.fn(() => '/course-page'),
  GetLPInstancePageLink: jest.fn(() => '/lp-instance-page'),
  GetLPPageLink: jest.fn(() => '/lp-page'),
  GetPersonalizedPathPageLink: jest.fn(() => '/personalized-path-page'),
  GetPlayerOpenLink: jest.fn(() => '/player-open'),
  SendLinkEvent: jest.fn(),
  SendMessageToParent: jest.fn(),
}));

jest.mock('@utils/playback-utils', () => ({
  LaunchPlayer: jest.fn(),
}));

jest.mock('@react-spectrum/toast', () => ({
  ToastQueue: { neutral: jest.fn() },
}));

jest.mock('@utils/catalog', () => ({
  getDefaultIntsance: jest.fn(() => []),
}));

jest.mock('@utils/widgets/utils', () => ({
  CalculateIfTablet: jest.fn(() => false),
}));

jest.mock('@utils/lo-utils', () => ({
  doesLPHaveActiveInstance: jest.fn(() => true),
}));

jest.mock('@utils/hooks', () => ({
  isEnrolledInAutoInstance: jest.fn(() => false),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn((key: string) => key),
  GetTranslationReplaced: jest.fn((key: string, value: string) => `${key}:${value}`),
}));

import {
  hasSingleActiveInstance,
  getActionTextForDisabledLinks,
  isLinkedinLO,
  canShowPrice,
  canStart,
  checkIfEnrollmentDeadlineNotPassed,
  getActiveInstance,
  isExtensionAllowed,
  hideEnrollIcon,
  checkIfRecoOrCPENEWDiscoveryStrip,
  getEnrolledInstancesCount,
  getLoViewRefLink,
  launchPlayerHandler,
  openJobAid,
  handleLinkCLick,
  showToast,
  handleRedirectionForLoggedIn,
  handleRedirectionForNonLoggedIn,
  getAuthorName,
  ratingFormatter,
} from '@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper';

import { getALMConfig, getALMObject, getWidgetConfig, getWindowObject, navigateToLo } from '@utils/global';
import {
  GetCertPageLink,
  GetCourseInstancePageLink,
  GetCoursePageLink,
  GetLPInstancePageLink,
  GetLPPageLink,
  GetPersonalizedPathPageLink,
  GetPlayerOpenLink,
  SendLinkEvent,
  SendMessageToParent,
} from '@utils/widgets/base/EventHandlingBase';
import { LaunchPlayer } from '@utils/playback-utils';
import { ToastQueue } from '@react-spectrum/toast';
import { getDefaultIntsance } from '@utils/catalog';
import { CalculateIfTablet } from '@utils/widgets/utils';
import { doesLPHaveActiveInstance } from '@utils/lo-utils';
import { isEnrolledInAutoInstance } from '@utils/hooks';
import { GetTranslation, GetTranslationReplaced } from '@utils/translationService';

const mockGetALMConfig = getALMConfig as jest.Mock;
const mockGetALMObject = getALMObject as jest.Mock;
const mockGetWidgetConfig = getWidgetConfig as jest.Mock;
const mockGetWindowObject = getWindowObject as jest.Mock;
const mockNavigateToLo = navigateToLo as jest.Mock;
const mockSendLinkEvent = SendLinkEvent as jest.Mock;
const mockSendMessageToParent = SendMessageToParent as jest.Mock;
const mockLaunchPlayer = LaunchPlayer as jest.Mock;
const mockGetDefaultIntsance = getDefaultIntsance as jest.Mock;
const mockCalculateIfTablet = CalculateIfTablet as jest.Mock;
const mockDoesLPHaveActiveInstance = doesLPHaveActiveInstance as jest.Mock;
const mockIsEnrolledInAutoInstance = isEnrolledInAutoInstance as jest.Mock;
const mockGetCertPageLink = GetCertPageLink as jest.Mock;
const mockGetCourseInstancePageLink = GetCourseInstancePageLink as jest.Mock;
const mockGetCoursePageLink = GetCoursePageLink as jest.Mock;
const mockGetLPInstancePageLink = GetLPInstancePageLink as jest.Mock;
const mockGetLPPageLink = GetLPPageLink as jest.Mock;
const mockGetPersonalizedPathPageLink = GetPersonalizedPathPageLink as jest.Mock;
const mockGetPlayerOpenLink = GetPlayerOpenLink as jest.Mock;
const mockGetTranslation = GetTranslation as jest.Mock;
const mockGetTranslationReplaced = GetTranslationReplaced as jest.Mock;

const buildInstance = (overrides: Partial<PrimeLearningObjectInstance> = {}): PrimeLearningObjectInstance =>
  ({
    id: 'instance-1',
    state: ACTIVE,
    enrollmentDeadline: undefined,
    isFlexible: false,
    ...overrides,
  }) as unknown as PrimeLearningObjectInstance;

const buildTraining = (overrides: Partial<PrimeLearningObject> = {}): PrimeLearningObject =>
  ({
    id: 'training-1',
    loType: COURSE,
    instances: [],
    ...overrides,
  }) as unknown as PrimeLearningObject;

const buildAccount = (overrides: Partial<PrimeAccount> = {}): PrimeAccount =>
  ({
    enableECommerce: false,
    ...overrides,
  }) as unknown as PrimeAccount;

beforeEach(() => {
  jest.requireMock('@utils/global').isUserLoggedIn.mockReturnValue(true);
  jest.clearAllMocks();
  mockGetALMConfig.mockReturnValue({});
  mockGetWidgetConfig.mockReturnValue({});
  mockGetALMObject.mockReturnValue({
    navigateToTrainingOverviewPage: jest.fn(),
    navigateToInstancePage: jest.fn(),
  });
  mockGetDefaultIntsance.mockReturnValue([]);
  mockCalculateIfTablet.mockReturnValue(false);
  mockDoesLPHaveActiveInstance.mockReturnValue(true);
  mockIsEnrolledInAutoInstance.mockReturnValue(false);

  // resetMocks:true in jest config clears the jest.mock() factory implementations
  // above before every test — re-establish the defaults here.
  mockGetCertPageLink.mockReturnValue('/cert-page');
  mockGetCourseInstancePageLink.mockReturnValue('/course-instance-page');
  mockGetCoursePageLink.mockReturnValue('/course-page');
  mockGetLPInstancePageLink.mockReturnValue('/lp-instance-page');
  mockGetLPPageLink.mockReturnValue('/lp-page');
  mockGetPersonalizedPathPageLink.mockReturnValue('/personalized-path-page');
  mockGetPlayerOpenLink.mockReturnValue('/player-open');
  mockGetTranslation.mockImplementation((key: string) => key);
  mockGetTranslationReplaced.mockImplementation((key: string, value: string) => `${key}:${value}`);
});

describe('PrimeTrainingCardV2.helper', () => {
  describe('hasSingleActiveInstance', () => {
    it('returns true for exactly one active, non-expired instance', () => {
      const training = buildTraining({ instances: [buildInstance()] });
      expect(hasSingleActiveInstance(training)).toBe(true);
    });

    it('returns false for two active, non-expired instances', () => {
      const training = buildTraining({ instances: [buildInstance(), buildInstance({ id: 'instance-2' })] });
      expect(hasSingleActiveInstance(training)).toBe(false);
    });

    it('returns false when there are no instances', () => {
      const training = buildTraining({ instances: [] });
      expect(hasSingleActiveInstance(training)).toBe(false);
    });

    it('excludes an active instance whose enrollment deadline has passed', () => {
      const training = buildTraining({
        instances: [buildInstance({ enrollmentDeadline: new Date(Date.now() - 100000).toISOString() })],
      });
      expect(hasSingleActiveInstance(training)).toBe(false);
    });

    it('excludes an instance that is not ACTIVE', () => {
      const training = buildTraining({ instances: [buildInstance({ state: 'Retired' })] });
      expect(hasSingleActiveInstance(training)).toBe(false);
    });
  });

  describe('getActionTextForDisabledLinks', () => {
    it("returns '' when widget links are disabled", () => {
      expect(getActionTextForDisabledLinks({ attributes: { disableLinks: true } } as any)).toBe('');
    });

    it('returns the translated explore text when links are not disabled', () => {
      expect(getActionTextForDisabledLinks({ attributes: {} } as any)).toBe('text.explore');
    });
  });

  describe('isLinkedinLO', () => {
    it('returns true when an author name matches LinkedIn Learning (case-insensitively)', () => {
      const training = buildTraining({ authorNames: ['LINKEDIN LEARNING'] } as any);
      expect(isLinkedinLO(training)).toBe(true);
    });

    it('returns false when no author name matches', () => {
      const training = buildTraining({ authorNames: ['Jane Doe'] } as any);
      expect(isLinkedinLO(training)).toBe(false);
    });

    it('returns a falsy value when authorNames is undefined', () => {
      const training = buildTraining({ authorNames: undefined } as any);
      expect(isLinkedinLO(training)).toBeFalsy();
    });
  });

  describe('canShowPrice', () => {
    it('returns true when unenrolled, eCommerce is enabled, and price is positive', () => {
      const training = buildTraining({ enrollment: null, price: 49.99 } as any);
      expect(canShowPrice(training, buildAccount({ enableECommerce: true } as any))).toBe(true);
    });

    it('returns false when already enrolled', () => {
      const training = buildTraining({ enrollment: { state: 'STARTED' }, price: 49.99 } as any);
      expect(canShowPrice(training, buildAccount({ enableECommerce: true } as any))).toBe(false);
    });

    it('returns false when eCommerce is disabled', () => {
      const training = buildTraining({ enrollment: null, price: 49.99 } as any);
      expect(canShowPrice(training, buildAccount({ enableECommerce: false } as any))).toBe(false);
    });

    it('returns false when price is 0', () => {
      const training = buildTraining({ enrollment: null, price: 0 } as any);
      expect(canShowPrice(training, buildAccount({ enableECommerce: true } as any))).toBe(false);
    });
  });

  describe('canStart — the 5-condition disable gate plus the flexible-instance check', () => {
    it('returns false for an anonymous learner without relying on the guest flag', () => {
      jest.requireMock('@utils/global').isUserLoggedIn.mockReturnValueOnce(false);
      mockGetALMConfig.mockReturnValue({ guest: true });
      const training = buildTraining({ instances: [buildInstance()] });
      expect(canStart(training, false, buildAccount())).toBe(false);
    });

    it('returns false when the training has MQA enabled', () => {
      const training = buildTraining({ instances: [buildInstance()], isMqaEnabled: true } as any);
      expect(canStart(training, false, buildAccount())).toBe(false);
    });

    it('returns false when unenrolled and the training is priced (canShowPrice)', () => {
      const training = buildTraining({
        instances: [buildInstance()],
        enrollment: null,
        price: 20,
      } as any);
      expect(canStart(training, false, buildAccount({ enableECommerce: true } as any))).toBe(false);
    });

    it('returns false for a LinkedIn learning object loaded inside the app', () => {
      mockGetWidgetConfig.mockReturnValue({ isLoadedInsideApp: true });
      const training = buildTraining({
        instances: [buildInstance()],
        authorNames: ['LinkedIn Learning'],
      } as any);
      expect(canStart(training, false, buildAccount())).toBe(false);
    });

    it('returns false when an enroll extension is present and there is no enrollment', () => {
      const training = buildTraining({ instances: [buildInstance()], enrollment: null } as any);
      expect(canStart(training, true, buildAccount())).toBe(false);
    });

    it('returns true when enrolled and the active instance is not flexible', () => {
      const training = buildTraining({
        instances: [buildInstance({ isFlexible: false })],
        enrollment: { state: 'STARTED' },
      } as any);
      expect(canStart(training, false, buildAccount())).toBe(true);
    });

    it('returns false when enrolled but the active instance is flexible', () => {
      const training = buildTraining({
        instances: [buildInstance({ isFlexible: true })],
        enrollment: { state: 'STARTED' },
      } as any);
      expect(canStart(training, false, buildAccount())).toBe(false);
    });

    it('returns true when unenrolled with exactly one active, non-flexible instance', () => {
      const training = buildTraining({
        instances: [buildInstance({ isFlexible: false })],
        enrollment: null,
      } as any);
      expect(canStart(training, false, buildAccount())).toBe(true);
    });

    it('returns false when unenrolled with more than one active instance', () => {
      const training = buildTraining({
        instances: [buildInstance(), buildInstance({ id: 'instance-2' })],
        enrollment: null,
      } as any);
      expect(canStart(training, false, buildAccount())).toBe(false);
    });
  });

  describe('checkIfEnrollmentDeadlineNotPassed', () => {
    it('returns true when there is no enrollment deadline', () => {
      expect(checkIfEnrollmentDeadlineNotPassed(buildInstance({ enrollmentDeadline: undefined }))).toBe(true);
    });

    it('returns true when the enrollment deadline is in the future', () => {
      const future = new Date(Date.now() + 100000).toISOString();
      expect(checkIfEnrollmentDeadlineNotPassed(buildInstance({ enrollmentDeadline: future }))).toBe(true);
    });

    it('returns false when the enrollment deadline has passed', () => {
      const past = new Date(Date.now() - 100000).toISOString();
      expect(checkIfEnrollmentDeadlineNotPassed(buildInstance({ enrollmentDeadline: past }))).toBe(false);
    });
  });

  describe('getActiveInstance', () => {
    it('returns undefined when there are no instances', () => {
      expect(getActiveInstance(buildTraining({ instances: [] }))).toBeUndefined();
    });

    it('returns undefined when no instance is active', () => {
      const training = buildTraining({ instances: [buildInstance({ state: 'Retired' })] });
      expect(getActiveInstance(training)).toBeUndefined();
    });

    it('returns the active instance when exactly one qualifies', () => {
      const instance = buildInstance({ id: 'only-active' });
      const training = buildTraining({ instances: [instance] });
      expect(getActiveInstance(training)).toBe(instance);
    });

    it('returns the last matching instance when several are active', () => {
      const first = buildInstance({ id: 'first' });
      const last = buildInstance({ id: 'last' });
      const training = buildTraining({ instances: [first, last] });
      expect(getActiveInstance(training)).toBe(last);
    });
  });

  describe('isExtensionAllowed', () => {
    it('disallows a course that is not self-enroll', () => {
      expect(isExtensionAllowed({ loType: COURSE, enrollmentType: 'Admin Enroll' } as any)).toBe(false);
    });

    it('allows a self-enroll course', () => {
      expect(isExtensionAllowed({ loType: COURSE, enrollmentType: 'Self Enroll' } as any)).toBe(true);
    });

    it('disallows a certification instance that has a validity period', () => {
      expect(
        isExtensionAllowed({ loType: CERTIFICATION } as any, { validity: '1y' } as any)
      ).toBe(false);
    });

    it('allows a certification instance without a validity period', () => {
      expect(isExtensionAllowed({ loType: CERTIFICATION } as any, { validity: undefined } as any)).toBe(
        true
      );
    });

    it('disallows a learning program that is not self-enroll', () => {
      expect(isExtensionAllowed({ loType: LEARNING_PROGRAM, enrollmentType: 'Admin Enroll' } as any)).toBe(
        false
      );
    });

    it('allows any other learning object type', () => {
      expect(isExtensionAllowed({ loType: JOBAID } as any)).toBe(true);
    });
  });

  describe('hideEnrollIcon', () => {
    it('returns true when already enrolled', () => {
      const training = buildTraining({ enrollment: { state: 'STARTED' } } as any);
      expect(hideEnrollIcon(training, false, buildAccount())).toBe(true);
    });

    it('returns true when the training can show a price', () => {
      const training = buildTraining({ enrollment: null, price: 10 } as any);
      expect(hideEnrollIcon(training, false, buildAccount({ enableECommerce: true } as any))).toBe(true);
    });

    it('returns true when an enroll extension is present', () => {
      const training = buildTraining({ enrollment: null } as any);
      expect(hideEnrollIcon(training, true, buildAccount())).toBe(true);
    });

    it('returns false when unenrolled, unpriced, and no extension is present', () => {
      const training = buildTraining({ enrollment: null } as any);
      expect(hideEnrollIcon(training, false, buildAccount())).toBe(false);
    });
  });

  describe('checkIfRecoOrCPENEWDiscoveryStrip', () => {
    it('returns true for the recommendations strip widget', () => {
      expect(
        checkIfRecoOrCPENEWDiscoveryStrip({ type: WidgetTypeNew.RECOMMENDATIONS_STRIP } as any, buildAccount())
      ).toBe(true);
    });

    it('returns true for a CPENEW discovery-reco widget', () => {
      expect(
        checkIfRecoOrCPENEWDiscoveryStrip(
          { type: WidgetTypeNew.DISCOVERY_RECO } as any,
          buildAccount({ recommendationAccountType: 'CPENEW' } as any)
        )
      ).toBe(true);
    });

    it('returns false for a discovery-reco widget on a non-CPENEW account', () => {
      expect(
        checkIfRecoOrCPENEWDiscoveryStrip(
          { type: WidgetTypeNew.DISCOVERY_RECO } as any,
          buildAccount({ recommendationAccountType: 'STANDARD' } as any)
        )
      ).toBe(false);
    });
  });

  describe('getEnrolledInstancesCount', () => {
    it('returns 0 when no instances are enrolled', () => {
      const training = buildTraining({ instances: [buildInstance(), buildInstance({ id: 'i2' })] });
      expect(getEnrolledInstancesCount(training)).toBe(0);
    });

    it('counts only the instances with an enrollment', () => {
      const training = buildTraining({
        instances: [
          buildInstance({ enrollment: { state: 'STARTED' } } as any),
          buildInstance({ id: 'i2' }),
          buildInstance({ id: 'i3', enrollment: { state: 'COMPLETED' } } as any),
        ],
      });
      expect(getEnrolledInstancesCount(training)).toBe(2);
    });
  });

  describe('getLoViewRefLink', () => {
    it('links to the course page for a single-instance course', () => {
      const training = buildTraining({
        loType: COURSE,
        instances: [buildInstance()],
      });
      expect(getLoViewRefLink(training)).toBe('/course-page?courseId=training-1');
    });

    it('links to the course instance page for a multi-instance, unenrolled course', () => {
      const training = buildTraining({
        loType: COURSE,
        instances: [buildInstance(), buildInstance({ id: 'i2' })],
        enrollment: null,
      } as any);
      expect(getLoViewRefLink(training)).toBe('/course-instance-page?courseId=training-1');
    });

    it('links to the LP instance page for a multi-instance, unenrolled learning program', () => {
      const training = buildTraining({
        loType: LEARNING_PROGRAM,
        instances: [buildInstance(), buildInstance({ id: 'i2' })],
        enrollment: null,
      } as any);
      expect(getLoViewRefLink(training)).toBe('/lp-instance-page?lpId=training-1');
    });

    it('links to the LP page when enrolled, even with multiple instances', () => {
      const training = buildTraining({
        loType: LEARNING_PROGRAM,
        instances: [buildInstance(), buildInstance({ id: 'i2' })],
        enrollment: { state: 'STARTED' },
      } as any);
      expect(getLoViewRefLink(training)).toBe('/lp-page?lpId=training-1');
    });

    it('links to the certification page', () => {
      const training = buildTraining({ loType: CERTIFICATION, instances: [] });
      expect(getLoViewRefLink(training)).toBe('/cert-page?certId=training-1');
    });

    it('links to the personalized-path page', () => {
      const training = buildTraining({ loType: PERSONALIZED_PATH, instances: [] });
      expect(getLoViewRefLink(training)).toBe('/personalized-path-page?personalizedPathId=training-1');
    });

    it("returns '' for an unrecognized loType", () => {
      const training = buildTraining({ loType: JOBAID, instances: [] });
      expect(getLoViewRefLink(training)).toBe('');
    });
  });

  describe('launchPlayerHandler', () => {
    it('sends a link event instead of launching the player when emitPlayerLaunchEvent is set', () => {
      mockGetWidgetConfig.mockReturnValue({ emitPlayerLaunchEvent: true });
      launchPlayerHandler(buildTraining({ id: 'training-1' }));
      expect(mockSendLinkEvent).toHaveBeenCalledWith('/player-open?loId=training-1');
      expect(mockLaunchPlayer).not.toHaveBeenCalled();
    });

    it('launches the player at 100% width on mobile', () => {
      mockGetWidgetConfig.mockReturnValue({ isMobile: true });
      const training = buildTraining({ id: 'training-1' });
      launchPlayerHandler(training);
      expect(mockLaunchPlayer).toHaveBeenCalledWith({ trainingId: 'training-1', playerDimension: '100%', lo: training });
    });

    it('launches the player at 70% width on desktop', () => {
      mockGetWidgetConfig.mockReturnValue({ isMobile: false });
      mockCalculateIfTablet.mockReturnValue(false);
      const training = buildTraining({ id: 'training-1' });
      launchPlayerHandler(training);
      expect(mockLaunchPlayer).toHaveBeenCalledWith({ trainingId: 'training-1', playerDimension: '70%', lo: training });
    });
  });

  describe('openJobAid', () => {
    it('launches the player when no url is provided', () => {
      mockGetWidgetConfig.mockReturnValue({});
      const training = buildTraining({ id: 'training-1' });
      openJobAid(training);
      expect(mockLaunchPlayer).toHaveBeenCalled();
      expect(mockGetWindowObject).not.toHaveBeenCalled();
    });

    it('opens the url in a new tab and focuses it when a url is provided', () => {
      const focus = jest.fn();
      mockGetWindowObject.mockReturnValue({ open: jest.fn(() => ({ focus })) });
      openJobAid(buildTraining(), 'https://example.com/job-aid.pdf');
      expect(mockGetWindowObject().open).toBeDefined();
      expect(focus).toHaveBeenCalled();
    });

    it('opens the url but does not attempt to focus when the popup is blocked (window.open returns null)', () => {
      const open = jest.fn(() => null);
      mockGetWindowObject.mockReturnValue({ open });
      openJobAid(buildTraining(), 'https://example.com/job-aid.pdf');
      expect(open).toHaveBeenCalledWith('https://example.com/job-aid.pdf', '_blank');
    });
  });

  describe('handleLinkCLick', () => {
    it('navigates when links are not disabled', () => {
      const training = buildTraining();
      handleLinkCLick(training, { attributes: {} } as any);
      expect(mockNavigateToLo).toHaveBeenCalledWith(training);
    });

    it('does not navigate when links are disabled', () => {
      handleLinkCLick(buildTraining(), { attributes: { disableLinks: true } } as any);
      expect(mockNavigateToLo).not.toHaveBeenCalled();
    });
  });

  describe('showToast', () => {
    it('uses the default 2000ms timeout when none is provided', () => {
      showToast('hello');
      expect(ToastQueue.neutral).toHaveBeenCalledWith('hello', { timeout: 2000 });
    });

    it('passes through a custom timeout', () => {
      showToast('hello', 5000);
      expect(ToastQueue.neutral).toHaveBeenCalledWith('hello', { timeout: 5000 });
    });
  });

  describe('handleRedirectionForLoggedIn — per-loType routing', () => {
    it('navigates to the overview page for a personalized path, ignoring enrollment/instances', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      const training = buildTraining({ loType: PERSONALIZED_PATH });

      handleRedirectionForLoggedIn(training, []);

      expect(alm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-1');
      expect(alm.navigateToInstancePage).not.toHaveBeenCalled();
    });

    it('navigates to the overview page (with instance id) for an enrolled non-course LO', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      const training = buildTraining({
        loType: CERTIFICATION,
        enrollment: { loInstance: { id: 'enrolled-instance' } },
      } as any);

      handleRedirectionForLoggedIn(training, []);

      expect(alm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-1', 'enrolled-instance');
    });

    it('navigates to the instance page for an enrolled course with multiple instances not auto-enrolled', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      mockIsEnrolledInAutoInstance.mockReturnValue(false);
      const training = buildTraining({
        loType: COURSE,
        enrollment: { loInstance: { id: 'enrolled-instance' } },
        instances: [buildInstance(), buildInstance({ id: 'i2' })],
      } as any);

      handleRedirectionForLoggedIn(training, []);

      expect(alm.navigateToInstancePage).toHaveBeenCalledWith('training-1');
      expect(alm.navigateToTrainingOverviewPage).not.toHaveBeenCalled();
    });

    it('navigates to the overview page for an enrolled single-instance course', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      const training = buildTraining({
        loType: COURSE,
        enrollment: { loInstance: { id: 'enrolled-instance' } },
        instances: [buildInstance()],
      } as any);

      handleRedirectionForLoggedIn(training, []);

      expect(alm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-1', 'enrolled-instance');
    });

    it('navigates to the instance page for an unenrolled learning program with no active instance', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      mockDoesLPHaveActiveInstance.mockReturnValue(false);
      const training = buildTraining({ loType: LEARNING_PROGRAM, enrollment: null } as any);

      handleRedirectionForLoggedIn(training, []);

      expect(alm.navigateToInstancePage).toHaveBeenCalledWith('training-1');
      expect(alm.navigateToTrainingOverviewPage).not.toHaveBeenCalled();
    });

    it('navigates to the overview page using the single active instance when unenrolled', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      const training = buildTraining({ loType: COURSE, enrollment: null } as any);
      const activeInstances = [buildInstance({ id: 'only-active' })];

      handleRedirectionForLoggedIn(training, activeInstances as any);

      expect(alm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-1', 'only-active');
    });

    it('navigates to the instance page when unenrolled with zero active instances on a learning program', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      mockDoesLPHaveActiveInstance.mockReturnValue(true);
      const training = buildTraining({ loType: LEARNING_PROGRAM, enrollment: null } as any);

      handleRedirectionForLoggedIn(training, []);

      expect(alm.navigateToInstancePage).toHaveBeenCalledWith('training-1');
    });

    it('falls back to the default instance when unenrolled with zero active instances on a course', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      mockGetDefaultIntsance.mockReturnValue([{ id: 'default-instance' }]);
      const training = buildTraining({ loType: COURSE, enrollment: null } as any);

      handleRedirectionForLoggedIn(training, []);

      expect(alm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-1', 'default-instance');
    });

    it('messages the parent and navigates to the instance page when unenrolled with several active instances', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      const training = buildTraining({ loType: COURSE, enrollment: null } as any);
      const activeInstances = [buildInstance({ id: 'a' }), buildInstance({ id: 'b' })];

      handleRedirectionForLoggedIn(training, activeInstances as any);

      expect(mockSendMessageToParent).toHaveBeenCalled();
      expect(alm.navigateToInstancePage).toHaveBeenCalledWith('training-1');
      expect(alm.navigateToTrainingOverviewPage).not.toHaveBeenCalled();
    });
  });

  describe('handleRedirectionForNonLoggedIn', () => {
    it('navigates to the overview page when activeInstances is undefined', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      handleRedirectionForNonLoggedIn(buildTraining(), undefined as any);
      expect(alm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-1');
    });

    it('navigates to the overview page when there is exactly one active instance', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      handleRedirectionForNonLoggedIn(buildTraining(), [buildInstance()] as any);
      expect(alm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-1');
    });

    it('navigates to the instance page when there are multiple active instances', () => {
      const alm = { navigateToTrainingOverviewPage: jest.fn(), navigateToInstancePage: jest.fn() };
      mockGetALMObject.mockReturnValue(alm);
      handleRedirectionForNonLoggedIn(buildTraining(), [buildInstance(), buildInstance({ id: 'i2' })] as any);
      expect(alm.navigateToInstancePage).toHaveBeenCalledWith('training-1');
    });
  });

  describe('getAuthorName', () => {
    it('normalizes a LinkedIn Learning author to the canonical constant', () => {
      const training = buildTraining({ authorNames: ['linkedin learning'] } as any);
      expect(getAuthorName(training)).toBe('LinkedIn Learning');
    });

    it('normalizes a getAbstract author to the canonical constant', () => {
      const training = buildTraining({ authorNames: ['getabstract.com'] } as any);
      expect(getAuthorName(training)).toBe('getabstract.com');
    });

    it('returns the first author name when no external match is found', () => {
      const training = buildTraining({ authorNames: ['Jane Doe', 'John Smith'] } as any);
      expect(getAuthorName(training)).toBe('Jane Doe');
    });

    it("returns '' when there are no author names", () => {
      const training = buildTraining({ authorNames: [] } as any);
      expect(getAuthorName(training)).toBe('');
    });
  });

  describe('ratingFormatter', () => {
    it('formats numbers over 999 as a translated thousands string', () => {
      expect(ratingFormatter(1500)).toBe('text.thousands:1.5');
    });

    it('returns numbers of 999 or fewer as a plain string', () => {
      expect(ratingFormatter(500)).toBe('500');
    });

    it('treats 999 itself as the boundary and keeps it a plain string', () => {
      expect(ratingFormatter(999)).toBe('999');
    });
  });
});
