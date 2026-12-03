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

import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import PrimeCourseOverview from '@components/TrainingOverview/PrimeCourseOverview/PrimeCourseOverview';
import {
  PrimeLearningObject,
  PrimeLearningObjectInstance,
  PrimeLearningObjectResource,
} from '@models/PrimeModels';
import { COURSE_OVERVIEW_TAB_KEYS } from '@utils/constants';

const mockUseCourseGradebook = jest.fn();
const mockUser: { current: any } = { current: undefined };
const mockResources: { current: Record<string, any[]> } = { current: {} };
const mockDuration = jest.fn();

jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => ({ user: mockUser.current }),
}));

jest.mock('react-intl', () => ({
  useIntl: () => ({ locale: 'en-US' }),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationsReplaced: (key: string, rep: any) =>
    rep && 'x' in rep ? `${key}:${rep.x}` : key,
  getPreferredLocalizedMetadata: (md: any) => md?.[0] ?? { name: md ? 'Course Name' : '' },
}));

jest.mock('@utils/dateTime', () => ({
  calculateSecondsToTime: (seconds: number) => `${seconds}s`,
}));

jest.mock('@utils/hooks', () => ({
  filterLoReourcesBasedOnResourceType: (_instance: unknown, type: string) =>
    mockResources.current[type] ?? [],
  getDuration: (resources: unknown[], locale: string) => mockDuration(resources, locale),
  getEnrollment: () => ({ state: 'ENROLLED' }),
}));

jest.mock('@hooks/training/useCourseGradebook', () => ({
  useCourseGradebook: (...args: unknown[]) => mockUseCourseGradebook(...args),
}));

jest.mock('@utils/overview', () => ({
  checkIsEnrolled: () => true,
}));

jest.mock('@components/TrainingOverview/PrimeModuleList', () => ({
  PrimeModuleList: ({ loResources, isContent }: any) => (
    <div
      data-testid="module-list"
      data-resources={loResources.map((r: any) => r.id).join(',')}
      data-content={String(Boolean(isContent))}
    />
  ),
}));

jest.mock('@components/TrainingOverview/PrimeNoteList', () => ({
  PrimeNoteList: ({ notes }: any) => (
    <ul data-testid="note-list">
      {notes.map((n: any) => (
        <li key={n.id}>{n.text}</li>
      ))}
    </ul>
  ),
}));

jest.mock('@components/TrainingOverview/PrimeDiscussionList', () => ({
  PrimeDiscussionList: ({ discussionList }: any) => (
    <div data-testid="discussion-list">{discussionList.length}</div>
  ),
}));

jest.mock('@components/Common/ALMLoader', () => ({
  ALMLoader: () => <div data-testid="alm-loader" />,
}));

jest.mock('@react-spectrum/inlinealert', () => ({
  InlineAlert: ({ children }: any) => <div data-testid="inline-alert">{children}</div>,
}));

jest.mock('@react-spectrum/view', () => ({
  Content: ({ children }: any) => <div>{children}</div>,
}));

jest.mock('@spectrum-icons/workflow/EmailOutline', () => ({
  __esModule: true,
  default: () => <span data-testid="email-icon" />,
}));

jest.mock('@components/TrainingOverview/PrimeGradebook', () => ({
  PrimeGradebook: () => <div data-testid="gradebook-panel" />,
}));

jest.mock('@components/TrainingOverview/PrimeTrainingGradebookBanner', () => ({
  PrimeTrainingGradebookBanner: ({ onViewGradebook }: { onViewGradebook: () => void }) => (
    <button data-testid="gradebook-banner-link" onClick={onViewGradebook}>
      View gradebook
    </button>
  ),
}));

jest.mock('@react-spectrum/tabs', () => {
  const React = require('react');

  const TabList = ({ children, UNSAFE_className }: any) => (
    <div data-component="tablist" className={UNSAFE_className}>
      {children}
    </div>
  );
  const TabPanels = ({ children }: any) => (
    <div data-component="tabpanels">{children}</div>
  );
  function Item({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
  }

  const Tabs = ({
    children,
    selectedKey,
    onSelectionChange,
    UNSAFE_className,
  }: {
    children: React.ReactNode;
    selectedKey: string;
    onSelectionChange: (key: string) => void;
    UNSAFE_className?: string;
  }) => {
    const normalizeKey = (key: string | null) => (key ?? '').replace(/^\.\$/, '');

    let tabListChild: React.ReactElement | null = null;
    let tabPanelsChild: React.ReactElement | null = null;

    React.Children.forEach(children, child => {
      if (!React.isValidElement(child)) {
        return;
      }
      if (child.type === TabList) {
        tabListChild = child;
      }
      if (child.type === TabPanels) {
        tabPanelsChild = child;
      }
    });

    const tabs = React.Children.toArray(tabListChild?.props.children ?? []);
    const panels = React.Children.toArray(tabPanelsChild?.props.children ?? []);
    const activePanel = panels.find(
      (panel: any) => normalizeKey(panel.key) === normalizeKey(selectedKey)
    );

    return (
      <div data-testid="course-overview-tabs" className={UNSAFE_className}>
        <div
          role="tablist"
          data-testid="course-overview-tablist"
          className={tabListChild?.props.UNSAFE_className}
        >
          {tabs.map((tab: any) => (
            <button
              key={tab.key}
              role="tab"
              aria-selected={normalizeKey(tab.key) === normalizeKey(selectedKey)}
              data-testid={`tab-${normalizeKey(tab.key)}`}
              onClick={() => onSelectionChange(normalizeKey(tab.key))}
            >
              {tab.props.children}
            </button>
          ))}
        </div>
        <div data-testid="course-overview-tabpanel">{activePanel}</div>
      </div>
    );
  };

  return { __esModule: true, Tabs, TabList, TabPanels, Item };
});

const makeTraining = (overrides: any = {}): PrimeLearningObject =>
  ({
    id: 'course-1',
    enableSocial: false,
    localizedMetadata: [],
    enrollment: { state: 'ENROLLED' },
    ...overrides,
  } as unknown as PrimeLearningObject);

const makeInstance = (): PrimeLearningObjectInstance =>
  ({
    id: 'instance-1',
    localizedMetadata: [],
    loResources: [{ id: 'module-1' }],
  } as unknown as PrimeLearningObjectInstance);

const defaultProps = {
  training: makeTraining(),
  trainingInstance: makeInstance(),
  launchPlayerHandler: jest.fn(),
  isPartOfLP: true,
  isParentLOEnrolled: true,
  isRootLOEnrolled: true,
  isRootLoPreviewEnabled: false,
  showNotes: false,
  isPreviewEnabled: false,
  updateFileSubmissionUrl: jest.fn(),
  updateNote: jest.fn(),
  deleteNote: jest.fn(),
  downloadNotes: jest.fn(),
  sendNotesOnMail: jest.fn(),
  getNotes: jest.fn(),
  notes: [],
  lastPlayingLoResourceId: '',
  setTimeBetweenAttemptEnabled: jest.fn(),
  timeBetweenAttemptEnabled: false,
  parentHasEnforcedPrerequisites: false,
  parentHasSubLoOrderEnforced: false,
  isTrainingLocked: false,
  updatePlayerLoState: jest.fn(),
  isRootLoCompleted: false,
  setEnrollViaModuleClick: jest.fn(),
  discussionUtils: {
    discussions: [],
    postDiscussion: jest.fn(),
    getAllDiscussion: jest.fn(),
    loadMoreDiscussion: jest.fn(),
    deleteDiscussion: jest.fn(),
    showMoreDiscussionLink: false,
  },
};

const standalone = (overrides: any = {}) => ({ ...defaultProps, isPartOfLP: false, ...overrides });

const mod = (id: string, extra: any = {}) => ({ id, localizedMetadata: [], ...extra });

const note = (id: string, text: string, moduleId: string | null, marker = '0', moduleName?: string) => ({
  id,
  text,
  marker,
  loResource: moduleId ? { id: moduleId, localizedMetadata: [{ name: moduleName ?? moduleId }] } : undefined,
});

const deferred = () => {
  let resolve!: (v?: unknown) => void;
  let reject!: (e?: unknown) => void;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

describe('PrimeCourseOverview', () => {
  beforeEach(() => {
    mockUser.current = { contentLocale: 'en_US', userType: 'INTERNAL', account: {} };
    mockResources.current = { Content: [mod('module-1')] };
    mockDuration.mockReturnValue(0);
    mockUseCourseGradebook.mockReturnValue({
      gradebookOrderedResources: [{ id: 'module-1' } as PrimeLearningObjectResource],
      showGradebook: true,
    });
  });

  describe('gradebook visibility inside LP', () => {
    it('hides gradebook tab and banner when course is part of an LP', () => {
      const { getByTestId, queryByTestId, getAllByRole } = render(
        <PrimeCourseOverview {...defaultProps} />
      );
      expect(getAllByRole('tab')).toHaveLength(1);
      expect(getByTestId(`tab-${COURSE_OVERVIEW_TAB_KEYS.MODULES}`)).toBeTruthy();
      expect(queryByTestId(`tab-${COURSE_OVERVIEW_TAB_KEYS.GRADEBOOK}`)).toBeNull();
      expect(queryByTestId('gradebook-banner-link')).toBeNull();
    });

    it('shows gradebook tab and banner when course is standalone', () => {
      const { getByTestId, getAllByRole } = render(
        <PrimeCourseOverview {...defaultProps} isPartOfLP={false} />
      );
      expect(getAllByRole('tab')).toHaveLength(2);
      expect(getByTestId(`tab-${COURSE_OVERVIEW_TAB_KEYS.MODULES}`)).toBeTruthy();
      expect(getByTestId(`tab-${COURSE_OVERVIEW_TAB_KEYS.GRADEBOOK}`)).toBeTruthy();
      expect(getByTestId('gradebook-banner-link')).toBeTruthy();
    });
  });

  describe('tab visibility gating', () => {
    it('testout_noTestoutResources_tabHidden', () => {
      const { queryByTestId } = render(<PrimeCourseOverview {...standalone()} />);
      expect(queryByTestId('tab-Testout')).toBeNull();
    });

    it('testout_withResources_tabShownAndPanelListsTestoutModules', () => {
      mockResources.current['Test Out'] = [mod('t1'), mod('t2')];
      const { getByTestId } = render(<PrimeCourseOverview {...standalone()} />);

      fireEvent.click(getByTestId('tab-Testout'));
      expect(getByTestId('module-list').getAttribute('data-resources')).toBe('t1,t2');
    });

    it.each([
      ['standalone with showNotes', { showNotes: true }, true],
      ['standalone without showNotes', { showNotes: false }, false],
      ['part of LP with showNotes', { showNotes: true, isPartOfLP: true }, false],
      ['part of certification with showNotes', { showNotes: true, isPartOfCertification: true }, false],
    ])('notesTab_%s', (_label, props, shown) => {
      const { queryByTestId } = render(<PrimeCourseOverview {...standalone(props)} />);
      expect(queryByTestId('tab-Notes') !== null).toBe(shown);
    });

    it.each([
      ['internal user, social enabled', 'INTERNAL', true, {}, true],
      ['external user, social enabled', 'External', true, {}, false],
      ['internal user, social disabled', 'INTERNAL', false, {}, false],
      ['internal user, social enabled, part of LP', 'INTERNAL', true, { isPartOfLP: true }, false],
    ])('discussionTab_%s', (_label, userType, enableSocial, props, shown) => {
      mockUser.current = { ...mockUser.current, userType };
      const { queryByTestId } = render(
        <PrimeCourseOverview {...standalone({ ...props, training: makeTraining({ enableSocial }) })} />
      );
      expect(queryByTestId('tab-Discussion') !== null).toBe(shown);
    });

    it('modulesTabLabel_standalone_modulesLabel_partOfLp_curriculumLabel', () => {
      const standaloneView = render(<PrimeCourseOverview {...standalone()} />);
      expect(standaloneView.getByTestId('tab-Modules').textContent).toBe('alm.training.modules');
      standaloneView.unmount();

      const lpView = render(<PrimeCourseOverview {...defaultProps} />);
      expect(lpView.getByTestId('tab-Modules').textContent).toBe('alm.text.curriculum');
    });

    it('tabList_partOfLpWithoutTestoutOrNotes_hidden_withTestout_visible', () => {
      const hidden = render(<PrimeCourseOverview {...defaultProps} />);
      expect(hidden.getByTestId('course-overview-tablist').className).toContain('hide');
      hidden.unmount();

      mockResources.current['Test Out'] = [mod('t1')];
      const visible = render(<PrimeCourseOverview {...defaultProps} />);
      expect(visible.getByTestId('course-overview-tablist').className).not.toContain('hide');
    });

    it('tabList_standalone_neverHidden', () => {
      const { getByTestId } = render(<PrimeCourseOverview {...standalone()} />);
      expect(getByTestId('course-overview-tablist').className).not.toContain('hide');
    });
  });

  describe('modules tab', () => {
    it('preWork_standalone_headerWithDurationAndSeparatePreworkList', () => {
      mockResources.current['Pre Work'] = [mod('pw1', { duration: 120 })];
      mockResources.current.Content = [mod('c1', { duration: 300 })];
      mockDuration.mockImplementation((r: any[]) => r.reduce((s, x) => s + (x.duration || 0), 0));
      const { container, getAllByTestId, getByText } = render(<PrimeCourseOverview {...standalone()} />);

      expect(container.querySelector('[data-automationid="preWorkResources"]')).not.toBeNull();
      expect(getByText('alm.text.prework')).toBeTruthy();
      expect(getByText('120s')).toBeTruthy();
      const lists = getAllByTestId('module-list');
      expect(lists.map(l => l.getAttribute('data-resources'))).toEqual(['pw1', 'c1']);
      expect(lists.map(l => l.getAttribute('data-content'))).toEqual(['false', 'true']);
    });

    it('preWork_showDurationFalse_headerShownWithoutDuration', () => {
      mockResources.current['Pre Work'] = [mod('pw1', { duration: 120 })];
      mockDuration.mockReturnValue(120);
      const { container, queryByText } = render(
        <PrimeCourseOverview {...standalone({ showDuration: false })} />
      );
      expect(container.querySelector('[data-automationid="preWorkResources"]')).not.toBeNull();
      expect(queryByText('120s')).toBeNull();
    });

    it('preWork_partOfLp_mergedIntoContentListAheadOfModulesAndNoPreworkHeader', () => {
      mockResources.current['Pre Work'] = [mod('pw1')];
      mockResources.current.Content = [mod('c1')];
      const { container, getAllByTestId } = render(<PrimeCourseOverview {...defaultProps} />);

      expect(container.querySelector('[data-automationid="preWorkResources"]')).toBeNull();
      const lists = getAllByTestId('module-list');
      expect(lists).toHaveLength(1);
      expect(lists[0].getAttribute('data-resources')).toBe('pw1,c1');
    });

    it('coreContent_headerShowsContentDuration', () => {
      mockResources.current.Content = [mod('c1'), mod('c2')];
      mockDuration.mockReturnValue(900);
      const { container, getByText } = render(<PrimeCourseOverview {...standalone()} />);

      expect(container.querySelector('[data-automationid="coreContent"]')).not.toBeNull();
      expect(getByText('alm.text.coreContent')).toBeTruthy();
      expect(getByText('900s')).toBeTruthy();
    });

    it('coreContent_zeroDuration_noTimeShown', () => {
      mockDuration.mockReturnValue(0);
      const { container } = render(<PrimeCourseOverview {...standalone()} />);
      expect(container.querySelector('[data-automationid="coreContent"]')).not.toBeNull();
      expect(container.querySelector('.time')).toBeNull();
    });

    it('coreContent_showDurationFalse_headerHiddenButModulesStillListed', () => {
      mockDuration.mockReturnValue(900);
      const { container, getByTestId, queryByText } = render(
        <PrimeCourseOverview {...standalone({ showDuration: false })} />
      );
      expect(container.querySelector('[data-automationid="coreContent"]')).toBeNull();
      expect(queryByText('900s')).toBeNull();
      expect(getByTestId('module-list').getAttribute('data-resources')).toBe('module-1');
    });

    it('noModules_inlineAlertShownAndNoModuleList', () => {
      mockResources.current.Content = [];
      const { getByTestId, queryByTestId, getByText } = render(<PrimeCourseOverview {...standalone()} />);

      expect(getByTestId('inline-alert')).toBeTruthy();
      expect(getByText('alm.overview.no.modules.header')).toBeTruthy();
      expect(getByText('alm.overview.no.modules')).toBeTruthy();
      expect(queryByTestId('module-list')).toBeNull();
    });

    it('withModules_noInlineAlert', () => {
      const { queryByTestId } = render(<PrimeCourseOverview {...standalone()} />);
      expect(queryByTestId('inline-alert')).toBeNull();
    });
  });

  describe('tab selection side effects', () => {
    const discussionProps = (extra: any = {}) =>
      standalone({ training: makeTraining({ enableSocial: true }), showNotes: true, ...extra });

    it('discussionTab_click_fetchesDiscussionsAndShowsLoaderUntilResolved', async () => {
      const pending = deferred();
      const props = discussionProps();
      props.discussionUtils.getAllDiscussion.mockReturnValue(pending.promise);
      const { getByTestId, queryByTestId } = render(<PrimeCourseOverview {...props} />);

      fireEvent.click(getByTestId('tab-Discussion'));
      expect(props.discussionUtils.getAllDiscussion).toHaveBeenCalledWith(true);
      expect(getByTestId('alm-loader')).toBeTruthy();
      expect(queryByTestId('discussion-list')).toBeNull();

      await act(async () => {
        pending.resolve();
      });
      expect(queryByTestId('alm-loader')).toBeNull();
      expect(getByTestId('discussion-list')).toBeTruthy();
    });

    it('discussionTab_fetchRejects_errorLoggedAndLoaderCleared', async () => {
      const failure = new Error('boom');
      const props = discussionProps();
      props.discussionUtils.getAllDiscussion.mockRejectedValue(failure);
      const log = jest.spyOn(console, 'log').mockImplementation(() => {});
      try {
        const { getByTestId, queryByTestId } = render(<PrimeCourseOverview {...props} />);
        await act(async () => {
          fireEvent.click(getByTestId('tab-Discussion'));
        });

        expect(log).toHaveBeenCalledWith(failure);
        expect(queryByTestId('alm-loader')).toBeNull();
      } finally {
        log.mockRestore();
      }
    });

    it('notesTab_click_fetchesNotes_withoutFetchingDiscussions', () => {
      const props = discussionProps();
      const { getByTestId } = render(<PrimeCourseOverview {...props} />);

      fireEvent.click(getByTestId('tab-Notes'));
      expect(props.getNotes).toHaveBeenCalledTimes(1);
      expect(props.discussionUtils.getAllDiscussion).not.toHaveBeenCalled();
    });

    it('notesTab_click_withoutGetNotesProp_doesNotThrow', () => {
      const { getByTestId } = render(<PrimeCourseOverview {...discussionProps({ getNotes: undefined })} />);
      expect(() => fireEvent.click(getByTestId('tab-Notes'))).not.toThrow();
    });

    it('otherTabs_click_triggerNoFetches', () => {
      mockResources.current['Test Out'] = [mod('t1')];
      const props = discussionProps();
      const { getByTestId } = render(<PrimeCourseOverview {...props} />);

      fireEvent.click(getByTestId('tab-Testout'));
      fireEvent.click(getByTestId('tab-Modules'));
      fireEvent.click(getByTestId('tab-Gradebook'));

      expect(props.getNotes).not.toHaveBeenCalled();
      expect(props.discussionUtils.getAllDiscussion).not.toHaveBeenCalled();
    });

    it('tabClick_switchesVisiblePanel', async () => {
      const { getByTestId, queryByTestId } = render(<PrimeCourseOverview {...discussionProps()} />);
      expect(queryByTestId('discussion-list')).toBeNull();

      await act(async () => {
        fireEvent.click(getByTestId('tab-Discussion'));
      });
      expect(getByTestId('discussion-list')).toBeTruthy();
      expect(queryByTestId('module-list')).toBeNull();
    });
  });

  describe('discussion tab', () => {
    const openDiscussion = async (extra: any = {}, trainingOverrides: any = {}) => {
      const props = standalone({
        training: makeTraining({ enableSocial: true, ...trainingOverrides }),
        ...extra,
      });
      const view = render(<PrimeCourseOverview {...props} />);
      await act(async () => {
        fireEvent.click(view.getByTestId('tab-Discussion'));
      });
      const box = () => view.container.querySelector('[data-automationid="discussion-comment-box"]') as HTMLTextAreaElement;
      const post = () => view.container.querySelector('[data-automationid="discussions-comment-post-button"]') as HTMLButtonElement;
      const type = (text: string) => fireEvent.change(box(), { target: { value: text } });
      return { props, view, box, post, type };
    };

    it('notEnrolled_commentBoxHiddenButDiscussionListShown', async () => {
      const { box, view } = await openDiscussion({}, { enrollment: null });
      expect(box()).toBeNull();
      expect(view.getByTestId('discussion-list')).toBeTruthy();
    });

    it('enrolled_commentBoxShownWithRemainingAndMinLengthLabels', async () => {
      const { box, view } = await openDiscussion();
      expect(box()).not.toBeNull();
      expect(box().maxLength).toBe(1000);
      expect(view.getByText('alm.text.discussion.remainingChars:1000')).toBeTruthy();
      expect(view.getByText('alm.text.discussion.minLength:10')).toBeTruthy();
    });

    it('typing_updatesRemainingCharacterCount', async () => {
      const { type, view } = await openDiscussion();
      type('twelve chars');
      expect(view.getByText('alm.text.discussion.remainingChars:988')).toBeTruthy();
    });

    it('postButton_disabledBelowMinLength_enabledAtExactlyMinLength', async () => {
      const { type, post } = await openDiscussion();
      expect(post().disabled).toBe(true);
      type('123456789');
      expect(post().disabled).toBe(true);
      type('1234567890');
      expect(post().disabled).toBe(false);
    });

    it('post_click_postsCommentForTrainingAndClearsBoxAfterwards', async () => {
      const pending = deferred();
      const { props, type, post, box } = await openDiscussion();
      props.discussionUtils.postDiscussion.mockReturnValue(pending.promise);
      type('a decent comment');

      fireEvent.click(post());
      expect(props.discussionUtils.postDiscussion).toHaveBeenCalledWith('course-1', 'a decent comment');
      expect(post().className).toBe('postProgressButton');
      expect(box().value).toBe('a decent comment');

      await act(async () => {
        pending.resolve();
      });
      expect(box().value).toBe('');
      expect(post().className).toBe('postButton');
    });

    it('post_rejects_errorLoggedProgressClearedAndBoxStillCleared', async () => {
      const failure = new Error('post failed');
      const { props, type, post, box } = await openDiscussion();
      props.discussionUtils.postDiscussion.mockRejectedValue(failure);
      const log = jest.spyOn(console, 'log').mockImplementation(() => {});
      try {
        type('a decent comment');
        await act(async () => {
          fireEvent.click(post());
        });

        expect(log).toHaveBeenCalledWith(failure);
        expect(post().className).toBe('postButton');
        expect(box().value).toBe('');
      } finally {
        log.mockRestore();
      }
    });

    it('showMoreLink_hiddenWhenNoMoreDiscussions', async () => {
      const { view } = await openDiscussion();
      expect(view.queryByText('lo.strip.showMore')).toBeNull();
    });

    it('showMoreLink_click_loadsMoreWithLoaderUntilResolved', async () => {
      const pending = deferred();
      const props = standalone({
        training: makeTraining({ enableSocial: true }),
        discussionUtils: { ...defaultProps.discussionUtils, showMoreDiscussionLink: true, loadMoreDiscussion: jest.fn(() => pending.promise) },
      });
      const view = render(<PrimeCourseOverview {...props} />);
      await act(async () => {
        fireEvent.click(view.getByTestId('tab-Discussion'));
      });

      await act(async () => {
        fireEvent.click(view.getByText('lo.strip.showMore'));
      });
      expect(props.discussionUtils.loadMoreDiscussion).toHaveBeenCalledTimes(1);
      expect(view.getByTestId('alm-loader')).toBeTruthy();

      await act(async () => {
        pending.resolve();
      });
      expect(view.queryByTestId('alm-loader')).toBeNull();
    });

    it('discussionList_receivesDiscussionsFromUtils', async () => {
      const props = standalone({
        training: makeTraining({ enableSocial: true }),
        discussionUtils: { ...defaultProps.discussionUtils, discussions: [{ id: 'd1' }, { id: 'd2' }] },
      });
      const view = render(<PrimeCourseOverview {...props} />);
      await act(async () => {
        fireEvent.click(view.getByTestId('tab-Discussion'));
      });
      expect(view.getByTestId('discussion-list').textContent).toBe('2');
    });
  });

  describe('notes tab', () => {
    const openNotes = (notes: any[], extra: any = {}) => {
      const props = standalone({ showNotes: true, notes, ...extra });
      const view = render(<PrimeCourseOverview {...props} />);
      fireEvent.click(view.getByTestId('tab-Notes'));
      return { props, view };
    };
    const renderedNoteTexts = (view: any) =>
      view.getAllByTestId('note-list').map((ul: HTMLElement) => Array.from(ul.querySelectorAll('li')).map(li => li.textContent));

    it('noNotes_emptyMessageShown', () => {
      const { view } = openNotes([]);
      expect(view.getByText('alm.text.noNotes')).toBeTruthy();
      expect(view.queryByTestId('note-list')).toBeNull();
    });

    it('onlyBookmarkNotes_treatedAsNoNotes', () => {
      const { view } = openNotes([note('b1', 'bookmark', 'module-1')]);
      expect(view.getByText('alm.text.noNotes')).toBeTruthy();
      expect(view.queryByTestId('note-list')).toBeNull();
    });

    it('loading_loaderShownInsteadOfNotes', () => {
      const { view } = openNotes([note('n1', 'hello', 'module-1')], { isLoadingNotes: true });
      expect(view.getByTestId('alm-loader')).toBeTruthy();
      expect(view.queryByTestId('note-list')).toBeNull();
    });

    it('notes_groupedByModuleWithModuleNameAndBookmarksExcluded', () => {
      mockResources.current.Content = [mod('module-1'), mod('module-2')];
      const { view } = openNotes([
        note('n1', 'first', 'module-1', '1', 'Module One'),
        note('b1', 'bookmark', 'module-1', '2', 'Module One'),
        note('n2', 'second', 'module-2', '1', 'Module Two'),
        note('n3', 'third', 'module-1', '1', 'Module One'),
      ]);

      expect(view.container.querySelector('[data-automationid="Module One"]')!.textContent).toBe('alm.text.moduleNameModule One');
      expect(view.container.querySelector('[data-automationid="Module Two"]')!.textContent).toBe('alm.text.moduleNameModule Two');
      const groups = renderedNoteTexts(view);
      expect(groups).toHaveLength(2);
      // same markers within a module are shown newest-first (reversed)
      expect(groups[0]).toEqual(['third', 'first']);
      expect(groups[1]).toEqual(['second']);
    });

    it('moduleGroups_orderedByModulePositionInCourse', () => {
      mockResources.current.Content = [mod('module-1'), mod('module-2')];
      const { view } = openNotes([
        note('n2', 'from-two', 'module-2', '1', 'Module Two'),
        note('n1', 'from-one', 'module-1', '1', 'Module One'),
      ]);
      expect(renderedNoteTexts(view)).toEqual([['from-one'], ['from-two']]);
    });

    it('notesForDeletedModule_shownLastWithoutModuleLabel', () => {
      mockResources.current.Content = [mod('module-1')];
      const { view } = openNotes([
        note('n0', 'orphan', null),
        note('n1', 'kept', 'module-1', '1', 'Module One'),
      ]);
      expect(renderedNoteTexts(view)).toEqual([['kept'], ['orphan']]);
      expect(view.getByText('alm.text.notesWithoutModule')).toBeTruthy();
    });

    it('differentMarkers_sortedAscendingNumericallyWithinModule', () => {
      const { view } = openNotes([
        note('n1', 'at-30', 'module-1', '30'),
        note('n2', 'at-5', 'module-1', '5'),
        note('n3', 'at-12', 'module-1', '12'),
      ]);
      expect(renderedNoteTexts(view)).toEqual([['at-5', 'at-12', 'at-30']]);
    });

    it('downloadAndEmail_shownOnFirstGroupOnly_andInvokeHandlersWithIds', () => {
      mockResources.current.Content = [mod('module-1'), mod('module-2')];
      const { props, view } = openNotes([
        note('n1', 'a', 'module-1'),
        note('n2', 'b', 'module-2'),
      ]);

      expect(view.getAllByText('alm.text.download')).toHaveLength(1);
      expect(view.getAllByText('alm.text.email')).toHaveLength(1);

      fireEvent.click(view.getByText('alm.text.download'));
      expect(props.downloadNotes).toHaveBeenCalledWith('course-1', 'instance-1', 'Course Name', 'Course Name');

      fireEvent.click(view.getByText('alm.text.email'));
      expect(props.sendNotesOnMail).toHaveBeenCalledWith('course-1', 'instance-1');
    });
  });
});
