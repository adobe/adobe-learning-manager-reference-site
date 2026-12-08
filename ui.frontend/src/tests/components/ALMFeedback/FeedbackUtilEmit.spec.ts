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
import {
  emitL1FeedbackLaunchSetup,
  emitL1FeedbackLaunched,
  emitL1FeedbackClosed,
} from '@components/ALMFeedback/FeedbackUtil';
import { hideBody, showBody } from '@utils/lo-utils';
import { SendMessageToParent } from '@utils/widgets/base/EventHandlingBase';
import { GetPrimeEmitEventLinks, sendEvent } from '@utils/global';

jest.mock('@utils/lo-utils', () => ({ hideBody: jest.fn(), showBody: jest.fn() }));
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({ SendMessageToParent: jest.fn() }));
jest.mock('@utils/global', () => ({ GetPrimeEmitEventLinks: jest.fn(), sendEvent: jest.fn() }));

const emitLinks = { prev: 'p', next: 'n' };

describe('FeedbackUtil emit functions', () => {
  beforeEach(() => {
    (GetPrimeEmitEventLinks as jest.Mock).mockReturnValue(emitLinks);
  });

  describe('emitL1FeedbackLaunchSetup', () => {
    it('emitL1FeedbackLaunchSetup_always_hidesBodyAndDisablesNav', () => {
      emitL1FeedbackLaunchSetup();
      expect(hideBody).toHaveBeenCalledTimes(1);
      expect(sendEvent).toHaveBeenCalledTimes(1);
      expect(sendEvent).toHaveBeenCalledWith('ALM_DISABLE_NAV_CONTROLS');
    });

    it('emitL1FeedbackLaunchSetup_always_doesNotShowBodyOrNotifyParent', () => {
      emitL1FeedbackLaunchSetup();
      expect(showBody).not.toHaveBeenCalled();
      expect(SendMessageToParent).not.toHaveBeenCalled();
    });
  });

  describe('emitL1FeedbackLaunched', () => {
    it('emitL1FeedbackLaunched_always_sendsLaunchedMessageWithLinks', () => {
      emitL1FeedbackLaunched();
      expect(SendMessageToParent).toHaveBeenCalledTimes(1);
      expect(SendMessageToParent).toHaveBeenCalledWith({ type: 'L1_FEEDBACK_LAUNCHED' }, emitLinks);
    });

    it('emitL1FeedbackLaunched_always_doesNotTouchBodyOrNav', () => {
      emitL1FeedbackLaunched();
      expect(hideBody).not.toHaveBeenCalled();
      expect(showBody).not.toHaveBeenCalled();
      expect(sendEvent).not.toHaveBeenCalled();
    });
  });

  describe('emitL1FeedbackClosed', () => {
    it('emitL1FeedbackClosed_withIds_showsBodyEnablesNavAndSendsIds', () => {
      emitL1FeedbackClosed(['n1', 'n2']);
      expect(showBody).toHaveBeenCalledTimes(1);
      expect(sendEvent).toHaveBeenCalledWith('ALM_ENABLE_NAV_CONTROLS');
      expect(SendMessageToParent).toHaveBeenCalledTimes(1);
      expect(SendMessageToParent).toHaveBeenCalledWith(
        { type: 'L1_FEEDBACK_CLOSED', notificationIds: ['n1', 'n2'] },
        emitLinks
      );
    });

    it('emitL1FeedbackClosed_noArgs_sendsEmptyIds', () => {
      emitL1FeedbackClosed();
      expect(SendMessageToParent).toHaveBeenCalledWith(
        { type: 'L1_FEEDBACK_CLOSED', notificationIds: [] },
        emitLinks
      );
    });

    it('emitL1FeedbackClosed_always_doesNotHideBody', () => {
      emitL1FeedbackClosed([]);
      expect(hideBody).not.toHaveBeenCalled();
    });
  });
});
