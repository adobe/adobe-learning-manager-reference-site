/**
Copyright 2026 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import RecordingDetailView from '@components/Channels/RecordingDetailView/RecordingDetailView';
import { useRecordingSocial } from '@hooks/channels/useRecordingSocial';
import { useRecordingComments } from '@hooks/channels/useRecordingComments';
import { useRecordingView } from '@hooks/channels/useRecordingView';
import { EVCChannel, EVCRecording } from '@models/ChannelModels';

// jsdom (used in CI) does not implement CSS.escape, which @react-aria/selection
// calls when the collapsed Breadcrumbs overflow menu opens. Provide a polyfill so
// the back-breadcrumb interaction test runs across all jsdom versions.
if (typeof (globalThis as any).CSS === 'undefined') {
  (globalThis as any).CSS = {};
}
(globalThis as any).CSS.escape = (value: string): string =>
  String(value).replace(/[^a-zA-Z0-9_-]/g, ch => '\\' + ch);

// Configurable hook state — reassigned in beforeEach and overridden per test.
// Names are prefixed with `mock` so jest's factory-hoisting allowlist permits them.
let mockSocial: any;
let mockComments: any;
let mockView: any;

jest.mock('@hooks/channels/useRecordingSocial', () => ({
  useRecordingSocial: jest.fn(),
}));

jest.mock('@hooks/channels/useRecordingComments', () => ({
  useRecordingComments: jest.fn(),
}));

jest.mock('@hooks/channels/useRecordingView', () => ({
  useRecordingView: jest.fn(),
}));

jest.mock('@utils/timeAgo', () => ({
  formatTimeAgo: () => '1 hour ago',
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationsReplaced: (key: string) => key,
}));

jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { get: jest.fn(), ajax: jest.fn().mockResolvedValue(undefined) },
}));

const mockRecording: EVCRecording = {
  id: 'rec-1',
  title: 'Deep Dive into React',
  speaker: 'Alice Smith',
  speakerInitials: 'AS',
  date: 'Apr 30, 2025',
  tag: 'Engineering',
  duration: '45 min',
  url: 'https://example.com/video',
  thumbUrl: '',
  sourceKey: 'sk-1',
  postId: 'p1',
  recordingId: 'rid-1',
  status: 'ACTIVE',
  isDeleted: false,
  isNew: false,
  durationSeconds: null,
  publishedDateMs: null,
  createdDateMs: null,
  activityType: 'ACTIVE',
  channelId: 1,
  channelName: 'Tech Talks',
  boardId: 100,
  color: '',
  titleBg: '',
  titleText: '',
  dateTxt: '',
  badgeColor: '',
};

const mockChannel: EVCChannel = {
  id: 'ch-1',
  name: 'Tech Talks',
  description: '',
  boardId: 100,
  isSubscribed: false,
  enabled: true,
  state: 'ACTIVE',
  recordingCount: 1,
  paletteIndex: 0,
  colorBase: '#5a4fcf',
  newCount: 0,
  deletedCount: 0,
  recordings: [],
  newRecordings: [],
  deletedRecordings: [],
};

const onBack = jest.fn();
const onBackToList = jest.fn();
const onLikeToggled = jest.fn();

function makeComment(over: Partial<any> = {}) {
  return {
    id: 'c1',
    userName: 'Bob Jones',
    initials: 'BJ',
    dateCreated: 1700000000000,
    text: 'Great talk!',
    ...over,
  };
}

function renderDetailView(
  recordingOverrides?: Partial<EVCRecording>,
  props?: { viewedAtMs?: number; patternUrl?: string }
) {
  return render(
    <RecordingDetailView
      recording={{ ...mockRecording, ...recordingOverrides }}
      channel={mockChannel}
      onBack={onBack}
      onBackToList={onBackToList}
      onLikeToggled={onLikeToggled}
      viewedAtMs={props?.viewedAtMs}
      patternUrl={props?.patternUrl}
    />
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockSocial = {
    stats: { likeCount: 3, viewCount: 10, commentCount: 1, isLiked: false, postId: 'p1' },
    isLiking: false,
    toggleLike: jest.fn().mockResolvedValue(undefined),
    refetchStats: jest.fn(),
    canLike: true,
  };
  mockComments = {
    comments: [],
    isLoading: false,
    commentError: null,
    commentText: '',
    setCommentText: jest.fn(),
    submitComment: jest.fn(),
    isPosting: false,
  };
  mockView = { trackView: jest.fn() };
  (useRecordingSocial as jest.Mock).mockImplementation(() => mockSocial);
  (useRecordingComments as jest.Mock).mockImplementation(() => mockComments);
  (useRecordingView as jest.Mock).mockImplementation(() => mockView);
});

const lastCall = (fn: unknown) => {
  const calls = (fn as jest.Mock).mock.calls;
  return calls[calls.length - 1];
};

describe('RecordingDetailView gaps', () => {
  describe('like button gating by canLike', () => {
    it('canLikeFalse_notLiking_likeButtonIsDisabled', () => {
      mockSocial.canLike = false;
      mockSocial.isLiking = false;
      const { getByLabelText } = renderDetailView();
      expect((getByLabelText('evc.learner.btn.like') as HTMLButtonElement).disabled).toBe(true);
    });

    it('canLikeFalse_pressingLike_doesNotToggle', () => {
      mockSocial.canLike = false;
      const { getByLabelText } = renderDetailView();
      fireEvent.click(getByLabelText('evc.learner.btn.like'));
      expect(mockSocial.toggleLike).not.toHaveBeenCalled();
    });

    it('canLikeTrue_likeInFlight_likeButtonIsDisabled', () => {
      mockSocial.isLiking = true;
      const { getByLabelText } = renderDetailView();
      expect((getByLabelText('evc.learner.btn.like') as HTMLButtonElement).disabled).toBe(true);
    });

    it('canLikeTrue_notLiking_likeButtonIsEnabled', () => {
      const { getByLabelText } = renderDetailView();
      expect((getByLabelText('evc.learner.btn.like') as HTMLButtonElement).disabled).toBe(false);
    });
  });

  describe('resolvedPostId fallback (stats.postId || recording.postId || null)', () => {
    it('statsPostId_winsOverRecordingPostId', () => {
      mockSocial.stats = { ...mockSocial.stats, postId: 'from-stats' };
      renderDetailView({ postId: 'from-recording' });
      expect(lastCall(useRecordingComments)).toEqual(['ch-1', 100, 'from-stats']);
      expect(lastCall(useRecordingView)[2]).toBe('from-stats');
    });

    it('statsPostIdAbsent_usesRecordingPostId_andShowsTheCommentInput', () => {
      mockSocial.stats = { ...mockSocial.stats, postId: null };
      const { getByLabelText } = renderDetailView({ postId: 'from-recording' });
      expect(lastCall(useRecordingComments)).toEqual(['ch-1', 100, 'from-recording']);
      expect(lastCall(useRecordingView)[2]).toBe('from-recording');
      expect(getByLabelText('evc.learner.comments.placeholder')).toBeTruthy();
    });

    it('statsMissingEntirely_usesRecordingPostId', () => {
      mockSocial.stats = null;
      renderDetailView({ postId: 'from-recording' });
      expect(lastCall(useRecordingComments)[2]).toBe('from-recording');
    });

    it('neitherPostId_resolvesToNull_andHidesTheCommentInput', () => {
      mockSocial.stats = { ...mockSocial.stats, postId: '' };
      const { queryByLabelText } = renderDetailView({ postId: '' as any });
      expect(lastCall(useRecordingComments)[2]).toBeNull();
      expect(lastCall(useRecordingView)[2]).toBeNull();
      expect(queryByLabelText('evc.learner.comments.placeholder')).toBeNull();
    });
  });

  describe('comment input gating', () => {
    const postButton = (r: ReturnType<typeof renderDetailView>) =>
      r.getByText('evc.learner.btn.post').closest('button') as HTMLButtonElement;
    const input = (r: ReturnType<typeof renderDetailView>) =>
      r.getByLabelText('evc.learner.comments.placeholder') as HTMLInputElement;

    it('isPosting_disablesTheTextFieldAndThePostButtonEvenWithText', () => {
      mockComments.isPosting = true;
      mockComments.commentText = 'Nice';
      const r = renderDetailView();
      expect(input(r).disabled).toBe(true);
      expect(postButton(r).disabled).toBe(true);
    });

    it('isPosting_pressingPost_doesNotSubmit', () => {
      mockComments.isPosting = true;
      mockComments.commentText = 'Nice';
      const r = renderDetailView();
      fireEvent.click(postButton(r));
      expect(mockComments.submitComment).not.toHaveBeenCalled();
    });

    it('notPostingWithText_enablesBoth', () => {
      mockComments.commentText = 'Nice';
      const r = renderDetailView();
      expect(input(r).disabled).toBe(false);
      expect(postButton(r).disabled).toBe(false);
    });

    it('whitespaceOnlyText_disablesPostButtonButNotTheTextField', () => {
      mockComments.commentText = '   ';
      const r = renderDetailView();
      expect(postButton(r).disabled).toBe(true);
      expect(input(r).disabled).toBe(false);
    });

    it('emptyText_disablesPostButton', () => {
      mockComments.commentText = '';
      const r = renderDetailView();
      expect(postButton(r).disabled).toBe(true);
    });
  });
});
