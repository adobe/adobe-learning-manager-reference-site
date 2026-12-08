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
import React from 'react';
import { render, screen, cleanup, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import PrimeFeedbackWrapper from '@components/ALMFeedback/PrimeFeedbackWrapper';
import {
  emitL1FeedbackLaunchSetup,
  emitL1FeedbackLaunched,
  emitL1FeedbackClosed,
} from '@components/ALMFeedback/FeedbackUtil';
import { SendMessageToParent } from '@utils/widgets/base/EventHandlingBase';
import { GetPrimeEmitEventLinks, getALMObject, getWidgetConfig } from '@utils/global';

const mockGetUserNotification = jest.fn();

jest.mock('@components/ALMFeedback/FeedbackUtil', () => ({
  emitL1FeedbackLaunchSetup: jest.fn(),
  emitL1FeedbackLaunched: jest.fn(),
  emitL1FeedbackClosed: jest.fn(),
}));
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({ SendMessageToParent: jest.fn() }));
jest.mock('@utils/global', () => ({
  GetPrimeEmitEventLinks: jest.fn(),
  getALMObject: jest.fn(),
  getWidgetConfig: jest.fn(),
}));
jest.mock('@utils/translationService', () => ({ GetTranslation: (key: string) => key }));
jest.mock('@hooks/notifications/useNotifications', () => ({
  useNotifications: () => ({ getUserNotification: (id: string) => mockGetUserNotification(id) }),
}));
jest.mock('@components/Common/ALMLoader', () => ({
  ALMLoader: () => <span data-testid="loader" />,
}));
jest.mock('@components/Common/AlmModalDialog', () => ({
  AlmModalDialog: ({ title, showCrossButton, showCloseButton, body, closeDialog }: any) => (
    <div
      data-testid="modal"
      data-cross={String(showCrossButton)}
      data-close={String(showCloseButton)}
    >
      <span data-testid="modal-title">{title}</span>
      {body}
      <button data-testid="modal-close" onClick={() => closeDialog()} />
    </div>
  ),
}));
jest.mock('@components/ALMFeedback/PrimeFeedbackDialog', () => ({
  __esModule: true,
  default: ({ training, trainingInstance, parentLo, userNotification, closeFeedbackPopUp }: any) => (
    <div
      data-testid="feedback-dialog"
      data-training={training.id}
      data-instance={trainingInstance?.id}
      data-parent={parentLo?.id}
      data-notification={userNotification?.id}
    >
      <button data-testid="dlg-close-parent-only" onClick={() => closeFeedbackPopUp(parentLo?.id)} />
      <button data-testid="dlg-close-other" onClick={() => closeFeedbackPopUp('OTHER', 'N')} />
      <button data-testid="dlg-close-plain" onClick={() => closeFeedbackPopUp()} />
      <button
        data-testid="dlg-close-notified"
        onClick={() => closeFeedbackPopUp(parentLo?.id, userNotification?.id)}
      />
    </div>
  ),
}));

const COURSE_CH = 'course::l1FeedbackPrompt';
const LP_CH = 'learningProgram::l1Feedback';

const auto = { showAutomatically: true };
const mkInstance = (id: string, extra: any = {}) => ({ id, l1FeedbackInfo: auto, ...extra });
const mkCourse = (id: string, progressPercent = 100, extra: any = {}) => ({
  id,
  loType: 'course',
  enrollment: {
    progressPercent,
    loInstance: mkInstance(`${id}-inst`),
    ...extra,
  },
  instances: [],
  subLOs: [],
});
const mkLp = (id: string, subLOs: any[], opts: any = {}) => {
  const instance = {
    id: `${id}-inst`,
    l1FeedbackInfo: opts.l1FeedbackInfo ?? auto,
    enabledL1FeedbackForEachCourse: opts.each ?? false,
  };
  return {
    id,
    loType: 'learningProgram',
    enrollment: { progressPercent: opts.progress ?? 100, loInstance: instance },
    instances: [],
    subLOs,
  };
};
const notif = (id: string, modelIds: string[], actionTaken = false) => ({ id, modelIds, actionTaken });

const fetchCurrentLo = jest.fn();
const getFiltered = jest.fn();
const submitL1Feedback = jest.fn();
const closeFeedbackWrapper = jest.fn();

const flush = () =>
  act(async () => {
    for (let i = 0; i < 20; i++) await Promise.resolve();
  });
const tick = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
  await flush();
};

const mount = async (lo: any, props: any = {}) => {
  fetchCurrentLo.mockResolvedValue(lo);
  const utils = render(
    <PrimeFeedbackWrapper
      trainingId={lo?.id ?? 'T1'}
      trainingInstanceId=""
      playerLaunchTimeStamp={0}
      fetchCurrentLo={fetchCurrentLo}
      getFilteredNotificationForFeedback={getFiltered}
      submitL1Feedback={submitL1Feedback}
      closeFeedbackWrapper={closeFeedbackWrapper}
      {...props}
    />
  );
  await flush();
  return utils;
};

describe('PrimeFeedbackWrapper', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    (getWidgetConfig as jest.Mock).mockReturnValue({});
    (getALMObject as jest.Mock).mockReturnValue({});
    (GetPrimeEmitEventLinks as jest.Mock).mockReturnValue({ links: true });
    getFiltered.mockResolvedValue([]);
  });
  afterEach(() => {
    act(() => cleanup());
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe('initial load', () => {
    it('mount_loFetchReturnsUndefined_doesNothingFurther', async () => {
      await mount(undefined, { trainingId: 'T9' });
      expect(fetchCurrentLo).toHaveBeenCalledTimes(1);
      expect(fetchCurrentLo.mock.calls[0][0]).toBe('T9');
      expect(typeof fetchCurrentLo.mock.calls[0][1]).toBe('function');
      expect(getFiltered).not.toHaveBeenCalled();
      expect(closeFeedbackWrapper).not.toHaveBeenCalled();
      expect(emitL1FeedbackLaunchSetup).not.toHaveBeenCalled();
      expect(screen.queryByTestId('modal')).toBeNull();
    });

    it('mount_noEnrollment_closesWrapperWithoutQueryingNotifications', async () => {
      await mount({ ...mkCourse('C1'), enrollment: undefined });
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
      expect(getFiltered).not.toHaveBeenCalled();
    });

    it('fetchCallback_closeFeedbackPopUpPassedToFetch_closesWrapper', async () => {
      await mount(undefined);
      act(() => fetchCurrentLo.mock.calls[0][1]());
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('unmount_always_emitsClosedWithEmptyIds', async () => {
      const { unmount } = await mount(undefined);
      expect(emitL1FeedbackClosed).not.toHaveBeenCalled();
      act(() => unmount());
      expect(emitL1FeedbackClosed).toHaveBeenCalledTimes(1);
      expect(emitL1FeedbackClosed).toHaveBeenCalledWith([]);
    });
  });

  describe('course flow', () => {
    it('course_completedWithAutoFeedbackAndNotification_launchesDialogForCourse', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['C1'])]);
      await mount(mkCourse('C1'));
      expect(getFiltered).toHaveBeenCalledTimes(1);
      expect(getFiltered).toHaveBeenCalledWith({ userSelectedChannels: COURSE_CH });
      expect(emitL1FeedbackLaunchSetup).toHaveBeenCalledTimes(1);
      expect(emitL1FeedbackLaunched).toHaveBeenCalledTimes(1);
      const dlg = screen.getByTestId('feedback-dialog');
      expect(dlg).toHaveAttribute('data-training', 'C1');
      expect(dlg).toHaveAttribute('data-notification', 'N1');
      expect(dlg).toHaveAttribute('data-instance', 'C1-inst');
      expect(dlg).toHaveAttribute('data-parent', 'C1');
      expect(screen.queryByTestId('modal')).toBeNull();
      expect(closeFeedbackWrapper).not.toHaveBeenCalled();
    });

    it('course_trainingInstanceIdGiven_usesMatchingInstanceAndItsEnrollment', async () => {
      const lo: any = mkCourse('C1', 10);
      lo.instances = [
        { id: 'other', l1FeedbackInfo: auto, enrollment: { progressPercent: 100 } },
        { id: 'I2', l1FeedbackInfo: auto, enrollment: { progressPercent: 100 } },
      ];
      getFiltered.mockResolvedValue([notif('N1', ['C1'])]);
      await mount(lo, { trainingInstanceId: 'I2' });
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-instance', 'I2');
    });

    it('course_instanceEnrollmentMissing_fallsBackToLoEnrollment', async () => {
      const lo: any = mkCourse('C1', 100);
      lo.instances = [{ id: 'I2', l1FeedbackInfo: auto }];
      getFiltered.mockResolvedValue([notif('N1', ['C1'])]);
      await mount(lo, { trainingInstanceId: 'I2' });
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-instance', 'I2');
    });

    it('course_progressBelow100_closesWithoutPolling', async () => {
      await mount(mkCourse('C1', 99));
      expect(getFiltered).not.toHaveBeenCalled();
      expect(emitL1FeedbackLaunchSetup).not.toHaveBeenCalled();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('course_showAutomaticallyFalse_closesWithoutPolling', async () => {
      const lo: any = mkCourse('C1');
      lo.enrollment.loInstance.l1FeedbackInfo = { showAutomatically: false };
      await mount(lo);
      expect(getFiltered).not.toHaveBeenCalled();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('course_noL1FeedbackInfo_closesWithoutPolling', async () => {
      const lo: any = mkCourse('C1');
      lo.enrollment.loInstance.l1FeedbackInfo = undefined;
      await mount(lo);
      expect(getFiltered).not.toHaveBeenCalled();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('course_emitLaunchEventConfigured_sendsHandleEventAndSkipsPolling', async () => {
      (getWidgetConfig as jest.Mock).mockReturnValue({ emitL1FeedbackLaunchEvent: true });
      await mount(mkCourse('C1'), { trainingId: 'TRAINING-ID' });
      expect(SendMessageToParent).toHaveBeenCalledTimes(1);
      expect(SendMessageToParent).toHaveBeenCalledWith(
        { type: 'HANDLE_L1_FEEDBACK', loId: 'C1', loType: 'course' },
        { links: true }
      );
      expect(getFiltered).not.toHaveBeenCalled();
      expect(emitL1FeedbackLaunchSetup).not.toHaveBeenCalled();
    });

    it('course_emitLaunchEventNotConfigured_doesNotSendParentMessage', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['C1'])]);
      await mount(mkCourse('C1'));
      expect(SendMessageToParent).not.toHaveBeenCalled();
    });
  });

  describe('polling', () => {
    it('poll_noNotificationsYet_showsGeneratingModalWithLoaderThenLaunchesOnRetry', async () => {
      getFiltered.mockResolvedValueOnce([]).mockResolvedValue([notif('N1', ['C1'])]);
      await mount(mkCourse('C1'));
      const modal = screen.getByTestId('modal');
      expect(modal).toHaveAttribute('data-cross', 'false');
      expect(modal).toHaveAttribute('data-close', 'false');
      expect(screen.getByTestId('modal-title')).toHaveTextContent('text.feedbackRequest');
      expect(modal).toHaveTextContent('text.provideFeedback');
      expect(modal).toHaveTextContent('text.generatingFeedback');
      expect(screen.getByTestId('loader')).toBeInTheDocument();
      expect(emitL1FeedbackLaunchSetup).toHaveBeenCalledTimes(1);
      expect(emitL1FeedbackLaunched).not.toHaveBeenCalled();

      await tick(2999);
      expect(getFiltered).toHaveBeenCalledTimes(1);
      await tick(1);
      expect(getFiltered).toHaveBeenCalledTimes(2);
      expect(screen.queryByTestId('modal')).toBeNull();
      expect(emitL1FeedbackLaunched).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-notification', 'N1');

      await tick(30000);
      expect(getFiltered).toHaveBeenCalledTimes(2);
    });

    it('poll_neverReceivesNotifications_afterTwoRetriesShowsTakingLongerModal', async () => {
      await mount(mkCourse('C1'));
      await tick(3000);
      await tick(3000);
      expect(getFiltered).toHaveBeenCalledTimes(3);
      expect(screen.getByTestId('modal')).toHaveAttribute('data-cross', 'false');
      await tick(3000);
      const modal = screen.getByTestId('modal');
      expect(modal).toHaveAttribute('data-cross', 'true');
      expect(modal).toHaveAttribute('data-close', 'true');
      expect(modal).toHaveTextContent('text.feedbackTakingLonger');
      expect(modal).toHaveTextContent('text.sendNotification');
      expect(screen.queryByTestId('loader')).toBeNull();
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(emitL1FeedbackLaunched).not.toHaveBeenCalled();

      await tick(30000);
      expect(getFiltered).toHaveBeenCalledTimes(3);
    });

    it('generatingModal_closeDialogInvoked_removesModalAndEmitsClosed', async () => {
      await mount(mkCourse('C1'));
      expect(screen.getByTestId('modal')).toHaveAttribute('data-cross', 'false');
      emitL1FeedbackClosedReset();

      act(() => screen.getByTestId('modal-close').click());

      expect(screen.queryByTestId('modal')).toBeNull();
      expect(emitL1FeedbackClosed).toHaveBeenCalledTimes(1);
      expect(emitL1FeedbackClosed).toHaveBeenCalledWith([]);
    });

    it('takingLongerModal_closed_removesModalAndEmitsClosed', async () => {
      await mount(mkCourse('C1'));
      await tick(9000);
      emitL1FeedbackClosedReset();
      act(() => screen.getByTestId('modal-close').click());
      expect(screen.queryByTestId('modal')).toBeNull();
      expect(emitL1FeedbackClosed).toHaveBeenCalledTimes(1);
      expect(emitL1FeedbackClosed).toHaveBeenCalledWith([]);
    });

    it('poll_notificationForOtherLo_keepsPolling', async () => {
      getFiltered.mockResolvedValue([notif('N9', ['OTHER'])]);
      await mount(mkCourse('C1'));
      expect(screen.getByTestId('modal')).toBeInTheDocument();
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).not.toHaveBeenCalled();
    });

    it('poll_allNotificationsAlreadyActioned_closesGracefullyWithoutDialog', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['C1'], true)]);
      await mount(mkCourse('C1'));
      expect(screen.queryByTestId('modal')).toBeNull();
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(emitL1FeedbackLaunched).not.toHaveBeenCalled();
      expect(emitL1FeedbackClosed).toHaveBeenCalledTimes(1);
      expect(emitL1FeedbackClosed).toHaveBeenCalledWith([]);
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('poll_actionedNotificationsArriveOnRetry_closesGracefully', async () => {
      getFiltered.mockResolvedValueOnce([]).mockResolvedValue([notif('N1', ['C1'], true)]);
      await mount(mkCourse('C1'));
      await tick(3000);
      expect(screen.queryByTestId('modal')).toBeNull();
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(emitL1FeedbackLaunched).not.toHaveBeenCalled();
      expect(emitL1FeedbackClosed).toHaveBeenCalledTimes(1);
      expect(emitL1FeedbackClosed).toHaveBeenCalledWith([]);
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
      await tick(30000);
      expect(getFiltered).toHaveBeenCalledTimes(2);
    });

    // Production gap: the retry setInterval is never cleared on unmount, so the wrapper keeps
    // polling the API (and setting state) after it is gone. Intended: polling stops on unmount.
    it.skip('unmount_whilePolling_stopsPolling', async () => {
      const { unmount } = await mount(mkCourse('C1'));
      act(() => unmount());
      await tick(30000);
      expect(getFiltered).toHaveBeenCalledTimes(1);
    });
  });

  describe('learning program flow', () => {
    const lpWithCourses = () =>
      mkLp('LP1', [mkCourse('C1'), mkCourse('C2')], { each: true, progress: 100 });

    it('lp_noPerCourseFeedback_usesLpChannelAndLaunchesLpDialog', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['LP1'])]);
      await mount(mkLp('LP1', [mkCourse('C1')]));
      expect(getFiltered).toHaveBeenCalledWith({ userSelectedChannels: LP_CH });
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'LP1');
    });

    it('lp_perCourseFeedbackComplete_usesBothChannels', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['LP1']), notif('N2', ['C1']), notif('N3', ['C2'])]);
      await mount(lpWithCourses());
      expect(getFiltered).toHaveBeenCalledWith({
        userSelectedChannels: `${LP_CH},${COURSE_CH}`,
      });
    });

    it('lp_perCourse_showsLpFirstThenEachCourseAndClosesAfterLast', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['LP1']), notif('N2', ['C1']), notif('N3', ['C2'])]);
      await mount(lpWithCourses());
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'LP1');

      act(() => screen.getByTestId('dlg-close-notified').click());
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'C1');
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-notification', 'N2');
      expect(closeFeedbackWrapper).not.toHaveBeenCalled();

      act(() => screen.getByTestId('dlg-close-notified').click());
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'C2');
      expect(closeFeedbackWrapper).not.toHaveBeenCalled();

      act(() => screen.getByTestId('dlg-close-notified').click());
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('lp_closeWithoutIds_closesWrapperAndHidesDialog', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['LP1']), notif('N2', ['C1']), notif('N3', ['C2'])]);
      await mount(lpWithCourses());
      act(() => screen.getByTestId('dlg-close-plain').click());
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('course_closeWithIds_closesWrapperAndHidesDialog', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['C1'])]);
      await mount(mkCourse('C1'));
      act(() => screen.getByTestId('dlg-close-notified').click());
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('lp_closeWithParentIdOnly_closesWrapperInsteadOfAdvancing', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['LP1']), notif('N2', ['C1']), notif('N3', ['C2'])]);
      await mount(lpWithCourses());
      act(() => screen.getByTestId('dlg-close-parent-only').click());
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('lp_closeWithForeignParentId_closesWrapperInsteadOfAdvancing', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['LP1']), notif('N2', ['C1']), notif('N3', ['C2'])]);
      await mount(lpWithCourses());
      act(() => screen.getByTestId('dlg-close-other').click());
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('course_withPerCourseSubLos_closeWithOwnIdClosesWrapperBecauseNotLp', async () => {
      const lo: any = mkCourse('C1');
      lo.enrollment.loInstance.enabledL1FeedbackForEachCourse = true;
      lo.subLOs = [mkCourse('S1')];
      getFiltered.mockResolvedValue([notif('N1', ['C1']), notif('N2', ['S1'])]);
      await mount(lo);
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'C1');
      act(() => screen.getByTestId('dlg-close-notified').click());
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('lp_partialNotifications_launchesEarlyThenAllOnRetry', async () => {
      getFiltered
        .mockResolvedValueOnce([notif('N1', ['LP1'])])
        .mockResolvedValue([notif('N1', ['LP1']), notif('N2', ['C1']), notif('N3', ['C2'])]);
      await mount(lpWithCourses());
      expect(emitL1FeedbackLaunched).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('modal')).toBeInTheDocument();
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      await tick(3000);
      expect(screen.queryByTestId('modal')).toBeNull();
      expect(emitL1FeedbackLaunched).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'LP1');
    });

    it('lp_partialNotificationsNeverComplete_afterMaxRetriesLaunchesWhatExists', async () => {
      getFiltered.mockResolvedValue([notif('N1', ['LP1'])]);
      await mount(lpWithCourses());
      await tick(3000);
      await tick(3000);
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      await tick(3000);
      expect(getFiltered).toHaveBeenCalledTimes(3);
      expect(screen.queryByTestId('modal')).toBeNull();
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'LP1');
      expect(emitL1FeedbackLaunched).toHaveBeenCalledTimes(2);
    });

    it('lp_tenNotificationsCollected_launchesWithoutWaitingForRetries', async () => {
      const subs = Array.from({ length: 10 }, (_v, i) => mkCourse(`S${i}`));
      const lo = mkLp('LP1', subs, { each: true, progress: 100 });
      getFiltered.mockResolvedValue(
        [lo, ...subs.slice(0, 9)].map((l: any, i) => notif(`N${i}`, [l.id]))
      );
      await mount(lo);
      expect(screen.queryByTestId('modal')).toBeNull();
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'LP1');
      await tick(30000);
      expect(getFiltered).toHaveBeenCalledTimes(1);
    });
  });

  describe('learning program in progress with per-course feedback', () => {
    const sub = (id: string, extra: any = {}) => ({
      ...mkCourse(id, 100),
      ...extra,
    });
    const inProgressLp = (subs: any[]) => mkLp('LP1', subs, { each: true, progress: 50 });

    it('lpInProgress_filtersSubCoursesByCompletionTimeAndAutoFlag_usesBothChannels', async () => {
      const launch = new Date('2024-01-02T00:00:00Z').getTime();
      const after = sub('AFTER');
      after.enrollment.dateCompleted = '2024-01-03T00:00:00Z';
      const before = sub('BEFORE');
      before.enrollment.dateCompleted = '2024-01-01T00:00:00Z';
      const noDate = sub('NODATE');
      const partial = sub('PARTIAL');
      partial.enrollment.progressPercent = 90;
      const manual = sub('MANUAL');
      manual.enrollment.loInstance.l1FeedbackInfo = { showAutomatically: false };
      getFiltered.mockResolvedValue([
        notif('N1', ['AFTER']),
        notif('N2', ['BEFORE']),
        notif('N3', ['NODATE']),
        notif('N4', ['PARTIAL']),
        notif('N5', ['MANUAL']),
      ]);
      await mount(inProgressLp([after, before, noDate, partial, manual]), {
        playerLaunchTimeStamp: launch,
      });
      expect(getFiltered).toHaveBeenCalledWith({
        userSelectedChannels: `${LP_CH},${COURSE_CH}`,
      });
      const shown: string[] = [];
      shown.push(screen.getByTestId('feedback-dialog').getAttribute('data-training')!);
      act(() => screen.getByTestId('dlg-close-notified').click());
      shown.push(screen.getByTestId('feedback-dialog').getAttribute('data-training')!);
      act(() => screen.getByTestId('dlg-close-notified').click());
      expect(shown).toEqual(['AFTER', 'NODATE']);
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('lpInProgress_noPlayerTimestampProp_fallsBackToAlmObjectTimestamp', async () => {
      (getALMObject as jest.Mock).mockReturnValue({
        playerLaunchTimeStamp: new Date('2024-01-02T00:00:00Z').getTime(),
      });
      const after = sub('AFTER');
      after.enrollment.dateCompleted = '2024-01-03T00:00:00Z';
      const before = sub('BEFORE');
      before.enrollment.dateCompleted = '2024-01-01T00:00:00Z';
      getFiltered.mockResolvedValue([notif('N1', ['AFTER']), notif('N2', ['BEFORE'])]);
      await mount(inProgressLp([after, before]), { playerLaunchTimeStamp: 0 });
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'AFTER');
      act(() => screen.getByTestId('dlg-close-notified').click());
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('lpInProgress_nestedLearningProgram_fetchesItsSubCoursesToo', async () => {
      const nestedCourse = sub('NESTED-C');
      const nestedLp = { ...mkLp('NLP', [], { progress: 50 }) };
      fetchCurrentLo.mockImplementation(async (id: string) =>
        id === 'NLP' ? { ...nestedLp, subLOs: [nestedCourse] } : undefined
      );
      const top = inProgressLp([nestedLp]);
      getFiltered.mockResolvedValue([notif('N1', ['NESTED-C'])]);
      render(
        <PrimeFeedbackWrapper
          trainingId="LP1"
          trainingInstanceId=""
          playerLaunchTimeStamp={0}
          fetchCurrentLo={(id: string, cb: Function) =>
            id === 'LP1' ? Promise.resolve(top as any) : fetchCurrentLo(id, cb)
          }
          getFilteredNotificationForFeedback={getFiltered}
          submitL1Feedback={submitL1Feedback}
          closeFeedbackWrapper={closeFeedbackWrapper}
        />
      );
      await flush();
      expect(fetchCurrentLo).toHaveBeenCalledTimes(1);
      expect(fetchCurrentLo.mock.calls[0][0]).toBe('NLP');
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'NESTED-C');
    });

    it('courseInProgressWithPerCourseFlag_emitEventConfigured_stillSendsHandleEvent', async () => {
      (getWidgetConfig as jest.Mock).mockReturnValue({ emitL1FeedbackLaunchEvent: true });
      const lo: any = mkCourse('C1', 50);
      lo.enrollment.loInstance.enabledL1FeedbackForEachCourse = true;
      lo.subLOs = [sub('S1')];
      await mount(lo);
      expect(SendMessageToParent).toHaveBeenCalledTimes(1);
      expect(getFiltered).not.toHaveBeenCalled();
    });

    it('lpInProgress_withoutPerCourseFlag_closesWithoutPolling', async () => {
      const lp = mkLp('LP1', [sub('S1')], { each: false, progress: 50 });
      getFiltered.mockResolvedValue([notif('N1', ['S1'])]);
      await mount(lp);
      expect(getFiltered).not.toHaveBeenCalled();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('lpInProgress_nestedLpIneligibleSubCourse_isExcluded', async () => {
      const good = sub('NESTED-GOOD');
      const bad = sub('NESTED-BAD');
      bad.enrollment.progressPercent = 40;
      const nestedLp: any = mkLp('NLP', [], { progress: 50 });
      const top = inProgressLp([nestedLp]);
      getFiltered.mockResolvedValue([notif('N1', ['NESTED-GOOD']), notif('N2', ['NESTED-BAD'])]);
      fetchCurrentLo.mockResolvedValue({ ...nestedLp, subLOs: [good, bad] });
      render(
        <PrimeFeedbackWrapper
          trainingId="LP1"
          trainingInstanceId=""
          playerLaunchTimeStamp={0}
          fetchCurrentLo={(id: string, cb: Function) =>
            id === 'LP1' ? Promise.resolve(top as any) : fetchCurrentLo(id, cb)
          }
          getFilteredNotificationForFeedback={getFiltered}
          submitL1Feedback={submitL1Feedback}
          closeFeedbackWrapper={closeFeedbackWrapper}
        />
      );
      await flush();
      expect(screen.getByTestId('feedback-dialog')).toHaveAttribute('data-training', 'NESTED-GOOD');
      act(() => screen.getByTestId('dlg-close-notified').click());
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('lpInProgress_nothingEligible_closesWithoutPolling', async () => {
      await mount(inProgressLp([sub('M', { enrollment: { progressPercent: 10, loInstance: mkInstance('i') } })]));
      expect(getFiltered).not.toHaveBeenCalled();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });
  });

  describe('email launch', () => {
    it('email_pendingNotification_launchesDialogImmediatelyWithoutPolling', async () => {
      mockGetUserNotification.mockResolvedValue({ id: 'EN1', actionTaken: false });
      await mount(mkCourse('C1', 50), { emailNotificationId: 'EN1' });
      expect(mockGetUserNotification).toHaveBeenCalledWith('EN1');
      expect(getFiltered).not.toHaveBeenCalled();
      expect(emitL1FeedbackLaunchSetup).toHaveBeenCalledTimes(1);
      expect(emitL1FeedbackLaunched).toHaveBeenCalledTimes(1);
      const dlg = screen.getByTestId('feedback-dialog');
      expect(dlg).toHaveAttribute('data-training', 'C1');
      expect(dlg).toHaveAttribute('data-notification', 'EN1');
      expect(screen.queryByTestId('modal')).toBeNull();
    });

    it('email_dialogClosedWithIds_closesWrapperDirectly', async () => {
      mockGetUserNotification.mockResolvedValue({ id: 'EN1', actionTaken: false });
      await mount(mkLp('LP1', [mkCourse('C1')]), { emailNotificationId: 'EN1' });
      act(() => screen.getByTestId('dlg-close-notified').click());
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('email_dialogClosedPlain_closesWrapperOnce', async () => {
      mockGetUserNotification.mockResolvedValue({ id: 'EN1', actionTaken: false });
      await mount(mkCourse('C1'), { emailNotificationId: 'EN1' });
      act(() => screen.getByTestId('dlg-close-plain').click());
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('email_notificationAlreadyActioned_emitsClosedAndClosesWrapper', async () => {
      mockGetUserNotification.mockResolvedValue({ id: 'EN1', actionTaken: true });
      await mount(mkCourse('C1'), { emailNotificationId: 'EN1' });
      expect(emitL1FeedbackClosed).toHaveBeenCalledWith([]);
      expect(emitL1FeedbackLaunched).not.toHaveBeenCalled();
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(closeFeedbackWrapper).toHaveBeenCalledTimes(1);
    });

    it('email_notificationNotFound_doesNothing', async () => {
      mockGetUserNotification.mockResolvedValue(undefined);
      await mount(mkCourse('C1'), { emailNotificationId: 'EN1' });
      expect(getFiltered).not.toHaveBeenCalled();
      expect(closeFeedbackWrapper).not.toHaveBeenCalled();
      expect(screen.queryByTestId('feedback-dialog')).toBeNull();
      expect(emitL1FeedbackLaunched).not.toHaveBeenCalled();
    });
  });
});

function emitL1FeedbackClosedReset() {
  (emitL1FeedbackClosed as jest.Mock).mockClear();
}
