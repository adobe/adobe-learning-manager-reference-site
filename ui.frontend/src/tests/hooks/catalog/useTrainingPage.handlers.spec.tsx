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
/**
 * useTrainingPage — enrollment and cart handlers returned by the hook.
 * Shared boundary mocks live in useTrainingPage.testUtils.tsx (import it first).
 */
import {
  API_URL,
  call,
  callAndCatch,
  loadCourse,
  mocks,
  renderTrainingPageHook,
  routeAjax,
  setupDefaultMocks,
} from './useTrainingPage.testUtils';
import { AlertType } from '@common/Alert/AlertDialog';

const setup = loadCourse;

const notesCalls = () =>
  mocks.ajax.mock.calls.filter(([c]: any[]) => c.url.endsWith('/note') && c.method === 'GET');

describe('useTrainingPage — enrollment handlers', () => {
  beforeEach(() => {
    setupDefaultMocks();
  });

  describe('enrollmentHandler', () => {
    it('enrollmentHandler_defaults_enrollsTheCurrentTrainingAndInstanceWithoutMultiEnrollment', async () => {
      mocks.enrollToTraining.mockResolvedValue({ learningObjectInstanceEnrollment: { id: 'e1' } });
      const { result, unmount } = await setup();

      const value = await call(() => result.current.enrollmentHandler());

      expect(mocks.enrollToTraining).toHaveBeenCalledTimes(1);
      expect(mocks.enrollToTraining).toHaveBeenCalledWith(
        { loId: 'course:1', loInstanceId: 'course:1_1', allowMultiEnrollment: false },
        {}
      );
      expect(value).toEqual({ id: 'e1' });
      unmount();
    });

    it('enrollmentHandler_explicitArgs_overrideTheCurrentTrainingAndForwardHeaders', async () => {
      mocks.enrollToTraining.mockResolvedValue({ learningObjectInstanceEnrollment: { id: 'e2' } });
      const { result, unmount } = await setup();

      await call(() =>
        result.current.enrollmentHandler({
          id: 'course:9',
          instanceId: 'course:9_3',
          allowMultiEnrollment: true,
          headers: { 'x-test': '1' },
        })
      );

      expect(mocks.enrollToTraining).toHaveBeenCalledWith(
        { loId: 'course:9', loInstanceId: 'course:9_3', allowMultiEnrollment: true },
        { 'x-test': '1' }
      );
      unmount();
    });

    it('enrollmentHandler_emptyResponse_returnsAnEmptyEnrollment', async () => {
      mocks.enrollToTraining.mockResolvedValue(undefined);
      const { result, unmount } = await setup();

      const value = await call(() => result.current.enrollmentHandler());

      expect(value).toEqual({});
      unmount();
    });

    it('enrollmentHandler_regularEnrollment_refreshesTheTrainingAndReloadsNotes', async () => {
      mocks.enrollToTraining.mockResolvedValue({ learningObjectInstanceEnrollment: { id: 'e1' } });
      routeAjax([['/note', () => ({ noteList: [{ id: 'n1' }] })]]);
      const { result, unmount } = await setup();
      expect(mocks.getTraining).toHaveBeenCalledTimes(1);

      await call(() => result.current.enrollmentHandler());

      expect(mocks.getTraining).toHaveBeenCalledTimes(2);
      expect(notesCalls()).toHaveLength(1);
      expect(result.current.notes).toEqual([{ id: 'n1' }]);
      unmount();
    });

    it('enrollmentHandler_supplementaryLO_doesNotRefreshOrReloadNotes', async () => {
      mocks.enrollToTraining.mockResolvedValue({ learningObjectInstanceEnrollment: { id: 'e1' } });
      const { result, unmount } = await setup();

      await call(() => result.current.enrollmentHandler({ isSupplementaryLO: true }));

      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      expect(notesCalls()).toHaveLength(0);
      unmount();
    });

    it('enrollmentHandler_failureWithKnownErrorMessage_throwsThatErrorCode', async () => {
      mocks.enrollToTraining.mockRejectedValue({ message: 'ERROR_ENROLLMENT_WAITLIST_FULL' });
      const { result, unmount } = await setup();

      const error = await callAndCatch(() => result.current.enrollmentHandler());

      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe('ERROR_ENROLLMENT_WAITLIST_FULL');
      unmount();
    });

    it('enrollmentHandler_failureWithErrorIdInResponseText_throwsTheErrorId', async () => {
      mocks.enrollToTraining.mockRejectedValue({
        responseText: JSON.stringify({ errorId: 'SOME_CUSTOM_ERROR' }),
      });
      const { result, unmount } = await setup();

      const error = await callAndCatch(() => result.current.enrollmentHandler());

      expect(error.message).toBe('SOME_CUSTOM_ERROR');
      unmount();
    });

    it('enrollmentHandler_failureWithoutDetails_throwsAnEmptyMessageAndDoesNotRefresh', async () => {
      mocks.enrollToTraining.mockRejectedValue(new Error('network'));
      const { result, unmount } = await setup();

      const error = await callAndCatch(() => result.current.enrollmentHandler());

      expect(error.message).toBe('');
      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      unmount();
    });
  });

  describe('flexLpEnrollHandler', () => {
    it('flexLpEnrollHandler_defaults_postsAnEmptyBodyWithJsonContentType', async () => {
      routeAjax([['enrollments', () => ({ learningObjectInstanceEnrollment: { id: 'fe1' } })]]);
      const { result, unmount } = await setup();

      const value = await call(() => result.current.flexLpEnrollHandler());

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}enrollments`,
        method: 'POST',
        params: { loId: 'course:1', loInstanceId: 'course:1_1', allowMultiEnrollment: false },
        body: '{}',
        headers: { 'content-type': 'application/json' },
      });
      expect(value).toEqual({ id: 'fe1' });
      unmount();
    });

    it('flexLpEnrollHandler_explicitArgs_sendThemInParamsBodyAndMergedHeaders', async () => {
      routeAjax([['enrollments', () => ({ learningObjectInstanceEnrollment: { id: 'fe2' } })]]);
      const { result, unmount } = await setup();

      await call(() =>
        result.current.flexLpEnrollHandler({
          id: 'learningProgram:5',
          instanceId: 'learningProgram:5_2',
          allowMultiEnrollment: true,
          body: { data: { a: 1 } } as any,
          headers: { 'x-test': '1', 'content-type': 'text/plain' } as any,
        })
      );

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}enrollments`,
        method: 'POST',
        params: {
          loId: 'learningProgram:5',
          loInstanceId: 'learningProgram:5_2',
          allowMultiEnrollment: true,
        },
        body: JSON.stringify({ data: { a: 1 } }),
        headers: { 'x-test': '1', 'content-type': 'application/json' },
      });
      unmount();
    });

    it('flexLpEnrollHandler_emptyParsedResponse_returnsAnEmptyEnrollment', async () => {
      const { result, unmount } = await setup();
      mocks.jsonApiParse.mockImplementation(() => undefined);

      const value = await call(() => result.current.flexLpEnrollHandler());

      expect(value).toEqual({});
      unmount();
    });

    it('flexLpEnrollHandler_regularEnrollment_refreshesTheTraining', async () => {
      routeAjax([['enrollments', () => ({ learningObjectInstanceEnrollment: {} })]]);
      const { result, unmount } = await setup();

      await call(() => result.current.flexLpEnrollHandler());

      expect(mocks.getTraining).toHaveBeenCalledTimes(2);
      unmount();
    });

    it('flexLpEnrollHandler_supplementaryLO_doesNotRefreshTheTraining', async () => {
      routeAjax([['enrollments', () => ({ learningObjectInstanceEnrollment: {} })]]);
      const { result, unmount } = await setup();

      await call(() => result.current.flexLpEnrollHandler({ isSupplementaryLO: true }));

      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      unmount();
    });

    it('flexLpEnrollHandler_windowNotOpenFailure_alertsTheWindowMessageAndReturnsEmpty', async () => {
      mocks.ajax.mockRejectedValue({ responseText: 'ENROLLMENT_WINDOW_NOT_OPEN' });
      const { result, unmount } = await setup();

      const value = await call(() => result.current.flexLpEnrollHandler());

      expect(mocks.almAlert).toHaveBeenCalledTimes(1);
      expect(mocks.almAlert).toHaveBeenCalledWith(
        true,
        'alm.enrollment.error.flexLp.windowNotOpen',
        AlertType.error
      );
      expect(value).toEqual({});
      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      unmount();
    });

    it('flexLpEnrollHandler_genericFailure_alertsTheGenericEnrollmentError', async () => {
      mocks.ajax.mockRejectedValue(new Error('boom'));
      const { result, unmount } = await setup();

      await call(() => result.current.flexLpEnrollHandler());

      expect(mocks.almAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error);
      unmount();
    });
  });

  describe('personalizedPathEnrollmentHandler', () => {
    it('personalizedPathEnrollmentHandler_success_enrollsAndRefreshesTheTraining', async () => {
      mocks.enrollToPersonalizedPath.mockResolvedValue({ ok: true });
      const { result, unmount } = await setup();

      await call(() => result.current.personalizedPathEnrollmentHandler('personalizedPath:7'));

      expect(mocks.enrollToPersonalizedPath).toHaveBeenCalledTimes(1);
      expect(mocks.enrollToPersonalizedPath).toHaveBeenCalledWith('personalizedPath:7');
      expect(mocks.getTraining).toHaveBeenCalledTimes(2);
      expect(mocks.almAlert).not.toHaveBeenCalled();
      unmount();
    });

    it('personalizedPathEnrollmentHandler_emptyResponse_doesNotRefresh', async () => {
      mocks.enrollToPersonalizedPath.mockResolvedValue(undefined);
      const { result, unmount } = await setup();

      await call(() => result.current.personalizedPathEnrollmentHandler('personalizedPath:7'));

      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      unmount();
    });

    it('personalizedPathEnrollmentHandler_failure_alertsTheEnrollmentError', async () => {
      mocks.enrollToPersonalizedPath.mockRejectedValue(new Error('x'));
      const { result, unmount } = await setup();

      await call(() => result.current.personalizedPathEnrollmentHandler('personalizedPath:7'));

      expect(mocks.almAlert).toHaveBeenCalledTimes(1);
      expect(mocks.almAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error);
      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      unmount();
    });
  });

  describe('deletePersonalizedPathHandler', () => {
    it('deletePersonalizedPathHandler_success_deletesThePathById', async () => {
      mocks.deletePersonalizedPath.mockResolvedValue(undefined);
      const { result, unmount } = await setup();

      await call(() => result.current.deletePersonalizedPathHandler('personalizedPath:7'));

      expect(mocks.deletePersonalizedPath).toHaveBeenCalledTimes(1);
      expect(mocks.deletePersonalizedPath).toHaveBeenCalledWith('personalizedPath:7');
      unmount();
    });

    it('deletePersonalizedPathHandler_failure_propagatesTheError', async () => {
      const failure = new Error('delete failed');
      mocks.deletePersonalizedPath.mockRejectedValue(failure);
      const { result, unmount } = await setup();

      const error = await callAndCatch(() =>
        result.current.deletePersonalizedPathHandler('personalizedPath:7')
      );

      expect(error).toBe(failure);
      unmount();
    });
  });

  describe('unEnrollmentHandler', () => {
    const seedMapping = async (result: any) => {
      await call(async () =>
        result.current.setSelectedInstanceInfo('course:2', 'course:2', 'C2', false, 'I', 5)
      );
    };

    it('unEnrollmentHandler_success_unenrollsRefreshesAndReturnsTrue', async () => {
      mocks.unenrollFromTraining.mockResolvedValue(undefined);
      const { result, unmount } = await setup();

      const value = await call(() => result.current.unEnrollmentHandler({ enrollmentId: 'en1' }));

      expect(mocks.unenrollFromTraining).toHaveBeenCalledTimes(1);
      expect(mocks.unenrollFromTraining).toHaveBeenCalledWith('en1');
      expect(value).toBe(true);
      expect(mocks.getTraining).toHaveBeenCalledTimes(2);
      unmount();
    });

    it('unEnrollmentHandler_flexLp_resetsTheCourseInstanceMapping', async () => {
      mocks.unenrollFromTraining.mockResolvedValue(undefined);
      const { result, unmount } = await setup();
      await seedMapping(result);
      expect(Object.keys(result.current.courseInstanceMapping)).toEqual(['course:2']);

      await call(() => result.current.unEnrollmentHandler({ enrollmentId: 'en1', isFlexLp: true }));

      expect(result.current.courseInstanceMapping).toEqual({});
      unmount();
    });

    it('unEnrollmentHandler_nonFlexLp_keepsTheCourseInstanceMapping', async () => {
      mocks.unenrollFromTraining.mockResolvedValue(undefined);
      const { result, unmount } = await setup();
      await seedMapping(result);

      await call(() => result.current.unEnrollmentHandler({ enrollmentId: 'en1' }));

      expect(Object.keys(result.current.courseInstanceMapping)).toEqual(['course:2']);
      unmount();
    });

    it('unEnrollmentHandler_supplementaryLO_unenrollsWithoutRefreshOrResult', async () => {
      mocks.unenrollFromTraining.mockResolvedValue(undefined);
      const { result, unmount } = await setup();
      await seedMapping(result);

      const value = await call(() =>
        result.current.unEnrollmentHandler({
          enrollmentId: 'en1',
          isFlexLp: true,
          isSupplementaryLO: true,
        })
      );

      expect(mocks.unenrollFromTraining).toHaveBeenCalledWith('en1');
      expect(value).toBeUndefined();
      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      expect(Object.keys(result.current.courseInstanceMapping)).toEqual(['course:2']);
      unmount();
    });

    it('unEnrollmentHandler_failure_throwsAnEmptyErrorAndDoesNotRefresh', async () => {
      mocks.unenrollFromTraining.mockRejectedValue(new Error('nope'));
      const { result, unmount } = await setup();

      const error = await callAndCatch(() =>
        result.current.unEnrollmentHandler({ enrollmentId: 'en1' })
      );

      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe('');
      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      unmount();
    });
  });

  describe('updateEnrollmentHandler', () => {
    const args = {
      enrollmentId: 'course:1_2_user1',
      instanceEnrollList: { data: { id: 'x', type: 'learningObjectInstanceEnrollment' } },
    };

    it('updateEnrollmentHandler_success_patchesTheEnrollmentAndRefreshes', async () => {
      const { result, unmount } = await setup();

      await call(() => result.current.updateEnrollmentHandler(args));

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}enrollments?enrollmentId=course:1_2_user1`,
        method: 'PATCH',
        body: JSON.stringify(args.instanceEnrollList),
        headers: { 'content-type': 'application/json' },
      });
      expect(mocks.getTraining).toHaveBeenCalledTimes(2);
      expect(mocks.almAlert).not.toHaveBeenCalled();
      unmount();
    });

    it('updateEnrollmentHandler_windowNotOpenFailure_alertsTheWindowMessageWithoutRefresh', async () => {
      mocks.ajax.mockRejectedValue({
        responseText: JSON.stringify({ errorId: 'ERROR_ENROLLMENT_WINDOW_NOT_OPEN' }),
      });
      const { result, unmount } = await setup();

      await call(() => result.current.updateEnrollmentHandler(args));

      expect(mocks.almAlert).toHaveBeenCalledTimes(1);
      expect(mocks.almAlert).toHaveBeenCalledWith(
        true,
        'alm.enrollment.error.windowNotOpen',
        AlertType.error
      );
      expect(mocks.getTraining).toHaveBeenCalledTimes(1);
      unmount();
    });

    it('updateEnrollmentHandler_genericFailure_alertsTheGenericEnrollmentError', async () => {
      mocks.ajax.mockRejectedValue(new Error('boom'));
      const { result, unmount } = await setup();

      await call(() => result.current.updateEnrollmentHandler(args));

      expect(mocks.almAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error);
      unmount();
    });
  });
});

describe('useTrainingPage — cart handlers', () => {
  beforeEach(() => {
    setupDefaultMocks();
  });

  it.each([
    ['addToCartHandler', 'addProductToCart', { items: [{ id: 1 }], totalQuantity: 1, error: null }],
    ['addToCartNativeHandler', 'addProductToCartNative', { redirectionUrl: 'https://cart', error: null }],
    ['buyNowNativeHandler', 'buyNowNative', { redirectionUrl: 'https://buy', error: null }],
  ])('%s_success_returnsTheApiResultForTheCurrentInstance', async (handler, apiMethod, payload) => {
    (mocks as any)[apiMethod].mockResolvedValue(payload);
    const { result, unmount } = await setup();

    const value = await call(() => result.current[handler]());

    expect((mocks as any)[apiMethod]).toHaveBeenCalledTimes(1);
    expect((mocks as any)[apiMethod]).toHaveBeenCalledWith('course:1_1');
    expect(value).toBe(payload);
    unmount();
  });

  it('addToCartHandler_failure_returnsEmptyCartWithTheError', async () => {
    const failure = new Error('cart down');
    mocks.addProductToCart.mockRejectedValue(failure);
    const { result, unmount } = await setup();

    const value = await call(() => result.current.addToCartHandler());

    expect(value).toEqual({ items: [], totalQuantity: 0, error: failure });
    expect(value.error).toBe(failure);
    unmount();
  });

  it.each([
    ['addToCartNativeHandler', 'addProductToCartNative'],
    ['buyNowNativeHandler', 'buyNowNative'],
  ])('%s_failure_returnsAnEmptyRedirectionWithTheError', async (handler, apiMethod) => {
    const failure = new Error('down');
    (mocks as any)[apiMethod].mockRejectedValue(failure);
    const { result, unmount } = await setup();

    const value = await call(() => result.current[handler]());

    expect(value).toEqual({ redirectionUrl: '', error: failure });
    expect(value.error).toBe(failure);
    unmount();
  });
});
