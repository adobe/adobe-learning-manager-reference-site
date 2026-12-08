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
 * useTrainingPage — notes and discussion handlers returned by the hook.
 * Shared boundary mocks live in useTrainingPage.testUtils.tsx (import it first).
 */
import {
  API_URL,
  call,
  flush,
  loadCourse,
  makeLP,
  mocks,
  routeAjax,
  setupDefaultMocks,
} from './useTrainingPage.testUtils';
import { AlertType } from '@common/Alert/AlertDialog';

const JSON_HEADERS = { 'content-type': 'application/json' };
const noteGets = () =>
  mocks.ajax.mock.calls.filter(([c]: any[]) => c.method === 'GET' && c.url.includes('/note'));

describe('useTrainingPage — notes handlers', () => {
  beforeEach(() => {
    setupDefaultMocks();
  });

  describe('getNotes', () => {
    it('getNotes_noInstance_requestsTheTrainingLevelNotesAndStoresThem', async () => {
      routeAjax([['/note', () => ({ noteList: [{ id: 'n1' }, { id: 'n2' }] })]]);
      const { result, unmount } = await loadCourse();

      await call(() => result.current.getNotes());

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}learningObjects/course:1/note`,
        method: 'GET',
        headers: JSON_HEADERS,
      });
      expect(result.current.notes).toEqual([{ id: 'n1' }, { id: 'n2' }]);
      expect(result.current.isLoadingNotes).toBe(false);
      unmount();
    });

    it('getNotes_instanceIdArgument_requestsTheInstanceLevelNotes', async () => {
      routeAjax([['/note', () => ({ noteList: [] })]]);
      const { result, unmount } = await loadCourse({ instanceId: 'course:1_2' });

      await call(() => result.current.getNotes());

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}learningObjects/course:1/instances/course:1_2/note`,
        method: 'GET',
        headers: JSON_HEADERS,
      });
      unmount();
    });

    it('getNotes_enrolledPrimaryInstance_requestsTheInstanceLevelNotesOfTheEnrollment', async () => {
      routeAjax([['/note', () => ({ noteList: [] })]]);
      const lp = makeLP({ enrollment: { id: 'enr1', loInstance: { id: 'learningProgram:1_1' } } });
      const { result, unmount } = await loadCourse({}, 'learningProgram:1', lp);

      await call(() => result.current.getNotes());

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}learningObjects/learningProgram:1/instances/learningProgram:1_1/note`,
        method: 'GET',
        headers: JSON_HEADERS,
      });
      unmount();
    });

    it('getNotes_instanceIdArgumentAndEnrollment_prefersTheInstanceIdArgument', async () => {
      routeAjax([['/note', () => ({ noteList: [] })]]);
      const lp = makeLP({
        instances: [{ id: 'learningProgram:1_1', isDefault: true }, { id: 'learningProgram:1_2' }],
        enrollment: { id: 'enr1', loInstance: { id: 'learningProgram:1_1' } },
      });
      const { result, unmount } = await loadCourse(
        { instanceId: 'learningProgram:1_2' },
        'learningProgram:1',
        lp
      );

      await call(() => result.current.getNotes());

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}learningObjects/learningProgram:1/instances/learningProgram:1_2/note`,
        method: 'GET',
        headers: JSON_HEADERS,
      });
      expect(noteGets().map(([c]: any[]) => c.url)).not.toContain(
        `${API_URL}learningObjects/learningProgram:1/instances/learningProgram:1_1/note`
      );
      unmount();
    });

    it('getNotes_responseWithoutNoteList_storesAnEmptyList', async () => {
      routeAjax([['/note', () => ({ noteList: [{ id: 'n1' }] })]]);
      const { result, unmount } = await loadCourse();
      await call(() => result.current.getNotes());
      expect(result.current.notes).toEqual([{ id: 'n1' }]);

      routeAjax([['/note', () => ({})]]);
      await call(() => result.current.getNotes());

      expect(result.current.notes).toEqual([]);
      unmount();
    });

    it('getNotes_requestFails_storesAnEmptyListAndStopsLoading', async () => {
      routeAjax([['/note', () => ({ noteList: [{ id: 'n1' }] })]]);
      const { result, unmount } = await loadCourse();
      await call(() => result.current.getNotes());

      mocks.ajax.mockRejectedValue(new Error('down'));
      await call(() => result.current.getNotes());

      expect(result.current.notes).toEqual([]);
      expect(result.current.isLoadingNotes).toBe(false);
      unmount();
    });

    it('getNotes_firstLoad_showsTheLoadingFlagUntilTheRequestSettles', async () => {
      let release: (v: any) => void = () => undefined;
      const { result, unmount } = await loadCourse();
      mocks.ajax.mockImplementation(
        () =>
          new Promise(resolve => {
            release = resolve;
          })
      );

      let pending: Promise<any> = Promise.resolve();
      await call(async () => {
        pending = result.current.getNotes();
      });
      expect(result.current.isLoadingNotes).toBe(true);

      await call(async () => {
        release({ noteList: [{ id: 'n1' }] });
        await pending;
      });
      expect(result.current.isLoadingNotes).toBe(false);
      unmount();
    });

    it('getNotes_notesAlreadyLoaded_doesNotShowTheLoadingFlagOnRefetch', async () => {
      routeAjax([['/note', () => ({ noteList: [{ id: 'n1' }] })]]);
      const { result, unmount } = await loadCourse();
      await call(() => result.current.getNotes());
      expect(result.current.notes).toEqual([{ id: 'n1' }]);

      let release: (v: any) => void = () => undefined;
      mocks.ajax.mockImplementation(
        () =>
          new Promise(resolve => {
            release = resolve;
          })
      );
      let pending: Promise<any> = Promise.resolve();
      await call(async () => {
        pending = result.current.getNotes();
      });
      expect(result.current.isLoadingNotes).toBe(false);

      await call(async () => {
        release({ noteList: [] });
        await pending;
      });
      unmount();
    });
  });

  describe('updateNote', () => {
    const note: any = { id: 'note1', loResource: { id: 'res1' } };

    it('updateNote_success_patchesTheNoteAndReloadsNotes', async () => {
      routeAjax([['/note', c => (c.method === 'GET' ? { noteList: [{ id: 'fresh' }] } : undefined)]]);
      const { result, unmount } = await loadCourse();

      await call(() => result.current.updateNote(note, 'new text', 'course:9', { id: 'resX' } as any));

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}learningObjects/course:9/resources/resX/note/note1`,
        method: 'PATCH',
        body: JSON.stringify({
          data: {
            id: 'note1',
            type: 'note',
            attributes: { text: 'new text' },
            relationships: { loResource: { data: { type: 'learningObjectResource', id: 'res1' } } },
          },
        }),
        headers: JSON_HEADERS,
      });
      expect(noteGets()).toHaveLength(1);
      expect(result.current.notes).toEqual([{ id: 'fresh' }]);
      expect(mocks.almAlert).not.toHaveBeenCalled();
      unmount();
    });

    it('updateNote_failure_alertsTheErrorAndDoesNotReloadNotes', async () => {
      mocks.ajax.mockRejectedValue(new Error('x'));
      const { result, unmount } = await loadCourse();

      await call(() => result.current.updateNote(note, 't', 'course:1', { id: 'resX' } as any));

      expect(mocks.almAlert).toHaveBeenCalledTimes(1);
      expect(mocks.almAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error);
      expect(noteGets()).toHaveLength(0);
      unmount();
    });
  });

  describe('deleteNote', () => {
    it('deleteNote_success_deletesTheNoteAndReloadsNotes', async () => {
      routeAjax([['/note', c => (c.method === 'GET' ? { noteList: [] } : undefined)]]);
      const { result, unmount } = await loadCourse();

      await call(() => result.current.deleteNote('note1', 'course:9', 'resX'));

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}learningObjects/course:9/resources/resX/note/note1`,
        method: 'DELETE',
        headers: JSON_HEADERS,
      });
      expect(noteGets()).toHaveLength(1);
      expect(mocks.almAlert).not.toHaveBeenCalled();
      unmount();
    });

    it('deleteNote_failure_alertsTheErrorAndDoesNotReloadNotes', async () => {
      mocks.ajax.mockRejectedValue(new Error('x'));
      const { result, unmount } = await loadCourse();

      await call(() => result.current.deleteNote('note1', 'course:9', 'resX'));

      expect(mocks.almAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error);
      expect(noteGets()).toHaveLength(0);
      unmount();
    });
  });

  describe('sendNotesOnMail', () => {
    it('sendNotesOnMail_success_postsTheEmailRequestAndAlertsSuccess', async () => {
      const { result, unmount } = await loadCourse();

      await call(() => result.current.sendNotesOnMail('course:9', 'course:9_2'));

      expect(mocks.ajax).toHaveBeenCalledWith({
        url: `${API_URL}learningObjects/course:9/instances/course:9_2/note/email`,
        method: 'POST',
        headers: JSON_HEADERS,
      });
      expect(mocks.almAlert).toHaveBeenCalledTimes(1);
      expect(mocks.almAlert).toHaveBeenCalledWith(
        true,
        'Notes have been mailed to your email account',
        AlertType.success
      );
      unmount();
    });

    it('sendNotesOnMail_failure_alertsTheErrorInsteadOfSuccess', async () => {
      mocks.ajax.mockRejectedValue(new Error('x'));
      const { result, unmount } = await loadCourse();

      await call(() => result.current.sendNotesOnMail('course:9', 'course:9_2'));

      expect(mocks.almAlert).toHaveBeenCalledTimes(1);
      expect(mocks.almAlert).toHaveBeenCalledWith(true, 'alm.enrollment.error', AlertType.error);
      unmount();
    });
  });

  describe('downloadNotes', () => {
    let clickSpy: jest.SpyInstance;
    let createObjectURL: jest.Mock;
    let clicked: Array<{ href: string; download: string | null; display: string; attached: boolean }>;
    const originalCreate = (URL as any).createObjectURL;

    beforeEach(() => {
      clicked = [];
      createObjectURL = jest.fn().mockReturnValue('blob:notes');
      (URL as any).createObjectURL = createObjectURL;
      clickSpy = jest
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(function (this: HTMLAnchorElement) {
          clicked.push({
            href: this.href,
            download: this.getAttribute('download'),
            display: this.style.display,
            attached: document.body.contains(this),
          });
        });
    });

    afterEach(() => {
      clickSpy.mockRestore();
      (URL as any).createObjectURL = originalCreate;
    });

    it('downloadNotes_success_fetchesThePdfAndTriggersAnAttachedDownloadLink', async () => {
      const { result, unmount } = await loadCourse();
      mocks.restGet.mockClear();
      mocks.restGet.mockResolvedValue('pdf-bytes');

      await call(() => result.current.downloadNotes('course:9', 'course:9_2', 'My Course', 'Inst'));

      expect(mocks.restGet).toHaveBeenCalledTimes(1);
      expect(mocks.restGet).toHaveBeenCalledWith({
        url: `${API_URL}learningObjects/course:9/instances/course:9_2/note/download`,
        headers: { 'content-type': 'application/pdf' },
        responseType: 'blob',
      });
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(createObjectURL).toHaveBeenCalledWith(expect.objectContaining({ type: 'application/pdf' }));
      expect(clicked).toEqual([
        {
          href: 'blob:notes',
          download: 'My Course - Inst(alm.text.notes).pdf',
          display: 'none',
          attached: true,
        },
      ]);
      expect(document.body.querySelector('a[download]')).toBeNull();
      unmount();
    });

    it('downloadNotes_failure_logsTheErrorAndDownloadsNothing', async () => {
      const failure = new Error('net');
      mocks.restGet.mockRejectedValue(failure);
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
      const { result, unmount } = await loadCourse();

      await call(() => result.current.downloadNotes('course:1', 'course:1_2', 'n', 'i'));

      expect(errorSpy).toHaveBeenCalledWith('Error downloading file:', failure);
      expect(createObjectURL).not.toHaveBeenCalled();
      expect(clicked).toEqual([]);
      unmount();
    });
  });
});

describe('useTrainingPage — discussion handlers', () => {
  beforeEach(() => {
    setupDefaultMocks();
  });

  const seed = async (result: any, list: any[], next = 'https://next') => {
    mocks.getAllDiscussions.mockResolvedValue({ discussionPostList: list, links: { next } });
    await call(() => result.current.discussionUtils.getAllDiscussion());
  };

  describe('getAllDiscussion', () => {
    it('getAllDiscussion_default_requestsNewestFirstAndStoresPostsAndNextLink', async () => {
      mocks.getAllDiscussions.mockResolvedValue({
        discussionPostList: [{ id: 'd1' }, { id: 'd2' }],
        links: { next: 'https://next' },
      });
      const { result, unmount } = await loadCourse();

      await call(() => result.current.discussionUtils.getAllDiscussion());

      expect(mocks.getAllDiscussions).toHaveBeenCalledTimes(1);
      expect(mocks.getAllDiscussions).toHaveBeenCalledWith(
        { sort: 'dateCreated', 'page[offset]': 0, 'page[limit]': 10, include: 'learner' },
        'course:1'
      );
      expect(result.current.discussionUtils.discussions).toEqual([{ id: 'd1' }, { id: 'd2' }]);
      expect(result.current.discussionUtils.showMoreDiscussionLink).toBe('https://next');
      unmount();
    });

    it('getAllDiscussion_ascending_requestsTheDescendingDateSort', async () => {
      mocks.getAllDiscussions.mockResolvedValue({ discussionPostList: [] });
      const { result, unmount } = await loadCourse();

      await call(() => result.current.discussionUtils.getAllDiscussion(true));

      expect(mocks.getAllDiscussions).toHaveBeenCalledWith(
        { sort: '-dateCreated', 'page[offset]': 0, 'page[limit]': 10, include: 'learner' },
        'course:1'
      );
      unmount();
    });

    it('getAllDiscussion_emptyResponse_clearsPostsAndLink', async () => {
      const { result, unmount } = await loadCourse();
      await seed(result, [{ id: 'd1' }]);

      mocks.getAllDiscussions.mockResolvedValue(undefined);
      await call(() => result.current.discussionUtils.getAllDiscussion());

      expect(result.current.discussionUtils.discussions).toEqual([]);
      expect(result.current.discussionUtils.showMoreDiscussionLink).toBeUndefined();
      unmount();
    });

    it('getAllDiscussion_failure_keepsTheCurrentPosts', async () => {
      const { result, unmount } = await loadCourse();
      await seed(result, [{ id: 'd1' }]);

      mocks.getAllDiscussions.mockRejectedValue(new Error('x'));
      await call(() => result.current.discussionUtils.getAllDiscussion());

      expect(result.current.discussionUtils.discussions).toEqual([{ id: 'd1' }]);
      expect(result.current.discussionUtils.showMoreDiscussionLink).toBe('https://next');
      unmount();
    });
  });

  describe('postDiscussion', () => {
    it('postDiscussion_success_postsTheCommentAndPrependsTheNewPost', async () => {
      const { result, unmount } = await loadCourse();
      await seed(result, [{ id: 'd1' }]);
      mocks.postDiscussion.mockResolvedValue({ discussionPostList: [{ id: 'dNew' }, { id: 'x' }] });

      await call(() => result.current.discussionUtils.postDiscussion('course:1', 'hello'));

      expect(mocks.postDiscussion).toHaveBeenCalledTimes(1);
      expect(mocks.postDiscussion).toHaveBeenCalledWith('course:1', {
        data: { type: 'discussionPost', attributes: { comment: 'hello' } },
      });
      expect(result.current.discussionUtils.discussions).toEqual([{ id: 'dNew' }, { id: 'd1' }]);
      unmount();
    });

    it.each([
      ['no response', undefined],
      ['an empty post list', { discussionPostList: [] }],
    ])('postDiscussion_%s_leavesThePostsUntouched', async (_label, response) => {
      const { result, unmount } = await loadCourse();
      await seed(result, [{ id: 'd1' }]);
      mocks.postDiscussion.mockResolvedValue(response);

      await call(() => result.current.discussionUtils.postDiscussion('course:1', 'hello'));

      expect(result.current.discussionUtils.discussions).toEqual([{ id: 'd1' }]);
      unmount();
    });

    it('postDiscussion_failure_leavesThePostsUntouched', async () => {
      const { result, unmount } = await loadCourse();
      await seed(result, [{ id: 'd1' }]);
      mocks.postDiscussion.mockRejectedValue(new Error('x'));

      await call(() => result.current.discussionUtils.postDiscussion('course:1', 'hello'));

      expect(result.current.discussionUtils.discussions).toEqual([{ id: 'd1' }]);
      unmount();
    });
  });

  describe('deleteDiscussion', () => {
    it('deleteDiscussion_success_removesOnlyTheDeletedPost', async () => {
      const { result, unmount } = await loadCourse();
      await seed(result, [{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }]);
      mocks.deleteDiscussion.mockResolvedValue(undefined);

      await call(() => result.current.discussionUtils.deleteDiscussion('course:1', 'd2'));

      expect(mocks.deleteDiscussion).toHaveBeenCalledTimes(1);
      expect(mocks.deleteDiscussion).toHaveBeenCalledWith('course:1', 'd2');
      expect(result.current.discussionUtils.discussions).toEqual([{ id: 'd1' }, { id: 'd3' }]);
      unmount();
    });

    it('deleteDiscussion_failure_keepsAllPosts', async () => {
      const { result, unmount } = await loadCourse();
      await seed(result, [{ id: 'd1' }, { id: 'd2' }]);
      mocks.deleteDiscussion.mockRejectedValue(new Error('x'));

      await call(() => result.current.discussionUtils.deleteDiscussion('course:1', 'd2'));

      expect(result.current.discussionUtils.discussions).toEqual([{ id: 'd1' }, { id: 'd2' }]);
      unmount();
    });
  });

  describe('loadMoreDiscussion', () => {
    it('loadMoreDiscussion_noNextLink_doesNotCallTheApi', async () => {
      const { result, unmount } = await loadCourse();
      await flush();

      await call(() => result.current.discussionUtils.loadMoreDiscussion());

      expect(mocks.loadMoreDiscussion).not.toHaveBeenCalled();
      expect(result.current.discussionUtils.discussions).toEqual([]);
      unmount();
    });

    it('loadMoreDiscussion_withNextLink_appendsPostsAndAdvancesTheLink', async () => {
      const { result, unmount } = await loadCourse();
      await seed(result, [{ id: 'd1' }], 'https://page2');
      mocks.loadMoreDiscussion.mockResolvedValue({
        discussionPostList: [{ id: 'd2' }, { id: 'd3' }],
        links: { next: 'https://page3' },
      });

      await call(() => result.current.discussionUtils.loadMoreDiscussion());

      expect(mocks.loadMoreDiscussion).toHaveBeenCalledTimes(1);
      expect(mocks.loadMoreDiscussion).toHaveBeenCalledWith('https://page2');
      expect(result.current.discussionUtils.discussions).toEqual([
        { id: 'd1' },
        { id: 'd2' },
        { id: 'd3' },
      ]);
      expect(result.current.discussionUtils.showMoreDiscussionLink).toBe('https://page3');
      unmount();
    });

    it('loadMoreDiscussion_lastPage_keepsPostsAndClearsTheLink', async () => {
      const { result, unmount } = await loadCourse();
      await seed(result, [{ id: 'd1' }], 'https://page2');
      mocks.loadMoreDiscussion.mockResolvedValue({ links: {} });

      await call(() => result.current.discussionUtils.loadMoreDiscussion());

      expect(result.current.discussionUtils.discussions).toEqual([{ id: 'd1' }]);
      expect(result.current.discussionUtils.showMoreDiscussionLink).toBeUndefined();
      unmount();
    });

    it('loadMoreDiscussion_failure_keepsPostsAndLink', async () => {
      const { result, unmount } = await loadCourse();
      await seed(result, [{ id: 'd1' }], 'https://page2');
      mocks.loadMoreDiscussion.mockRejectedValue(new Error('x'));

      await call(() => result.current.discussionUtils.loadMoreDiscussion());

      expect(result.current.discussionUtils.discussions).toEqual([{ id: 'd1' }]);
      expect(result.current.discussionUtils.showMoreDiscussionLink).toBe('https://page2');
      unmount();
    });
  });
});
