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
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import ALMSocialLearning from '@components/Widgets/ALMSocialLearningWidget/ALMSocialLearning';

const mockGetTranslation = jest.fn();
const mockGetTranslationReplaced = jest.fn();
const mockGetTranslationsReplaced = jest.fn();
const mockUseSocialLearning = jest.fn();
const mockUseWidgetLayout = jest.fn();
const mockUseUserContext = jest.fn();
const mockUseWidgetInspectMode = jest.fn();
const mockGetALMConfig = jest.fn();
const mockGetALMObject = jest.fn();
const mockGetWidgetConfig = jest.fn();
const mockGetIsCustomPage = jest.fn();
const mockGetFormattedDate = jest.fn();
const mockGetUserProfilePageLink = jest.fn();
const mockSendLinkEvent = jest.fn();
const mockNavigateToSocial = jest.fn();

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string, returnKey?: boolean) => mockGetTranslation(key, returnKey),
  GetTranslationReplaced: (key: string, value: any) => mockGetTranslationReplaced(key, value),
  GetTranslationsReplaced: (key: string, params: any) => mockGetTranslationsReplaced(key, params),
}));
jest.mock('@hooks/widgets/socialLearning/useSocialLearning', () => ({
  useSocialLearning: () => mockUseSocialLearning(),
}));
jest.mock('@hooks/widgets/useWidgetLayout', () => ({
  useWidgetLayout: (config: any) => mockUseWidgetLayout(config),
}));
jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => mockUseUserContext(),
}));
jest.mock('@hooks/customPages/useALMInspectMode', () => ({
  useWidgetInspectMode: (config: any) => mockUseWidgetInspectMode(config),
}));
jest.mock('@utils/global', () => ({
  getALMConfig: () => mockGetALMConfig(),
  getALMObject: () => mockGetALMObject(),
  getWidgetConfig: () => mockGetWidgetConfig(),
}));
jest.mock('@utils/widgets/utils', () => ({
  getIsCustomPage: () => mockGetIsCustomPage(),
  GetFormattedDate: (date: string, locale: string) => mockGetFormattedDate(date, locale),
  extractTextFromReactNode: (node: any) => (typeof node === 'string' ? node : ''),
}));
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  GetUserProfilePageLink: () => mockGetUserProfilePageLink(),
  SendLinkEvent: (link: string) => mockSendLinkEvent(link),
}));
jest.mock('@utils/icons/DefaultUserAvatarSvg', () => ({
  DEFAULT_USER_AVATAR_SVG: () => <svg data-testid="default-avatar" />,
}));
jest.mock('@components/Common/ALMImage', () => ({
  ALMImage: ({ src }: any) => <img data-testid="alm-image" src={src} />,
}));
jest.mock('@components/CustomPages/ALMStripWidgetHeader/ALMStripWidgetHeader', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@components/CustomPages/ALMNoAccessContainer/ALMNoAccessContainer', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@components/CustomPages/ALMWidgetLoader/ALMWidgetLoader', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@components/CustomPages/ALMWidgetInspectMode/ALMWidgetInspectMode', () => ({
  __esModule: true,
  default: () => <div />,
}));

const makePost = (overrides: any = {}) => ({
  id: 'post-1',
  text: 'Test post text',
  dateUpdated: new Date().toISOString(),
  createdBy: { id: 'u1', name: 'John Doe', avatarUrl: 'https://example.com/a.jpg', state: 'ACTIVE' },
  parent: { id: 'board-1' },
  userMentions: [],
  ...overrides,
});

const renderComponent = (props: any = {}) => {
  const widget = props.widget ?? { id: 'social-1', attributes: {} };
  render(
    <IntlProvider locale="en" messages={{}}>
      <ALMSocialLearning widget={widget} {...props} />
    </IntlProvider>
  );
  return widget;
};

const qAutoId = (id: string) => document.querySelector(`[data-automationid="${id}"]`);
const exploreButtons = () => document.querySelectorAll('[data-automationid="social-explore-button"]');

describe('ALMSocialLearning — residual gaps', () => {
  beforeEach(() => {
    mockGetTranslation.mockImplementation((key: string) => key);
    mockGetTranslationReplaced.mockImplementation((key: string, value: any) => `${key}: ${value}`);
    mockGetTranslationsReplaced.mockImplementation(
      (key: string, params: any) => `${key}: ${JSON.stringify(params)}`
    );
    mockUseUserContext.mockReturnValue({ user: { account: { enableSocialLearning: true } } });
    mockGetIsCustomPage.mockReturnValue(false);
    mockUseSocialLearning.mockReturnValue({
      posts: [makePost()],
      showExploreBox: false,
      emptyView: false,
      fetchingData: false,
    });
    mockUseWidgetLayout.mockReturnValue({
      containerWidth: 400,
      widgetId: 'widget-123',
      sectionRef: { current: null },
    });
    mockUseWidgetInspectMode.mockReturnValue({
      isHovered: false,
      widgetContainerWidth: 400,
      widgetContainerHeight: 300,
      changeHoverState: jest.fn(),
    });
    mockGetALMConfig.mockReturnValue({ learnerMobileApp: false });
    mockGetALMObject.mockReturnValue({ navigateToSocial: mockNavigateToSocial });
    mockGetWidgetConfig.mockReturnValue({ disableLinks: false, disableSocialWidgetLink: false });
    mockGetFormattedDate.mockReturnValue('2 hours ago');
    mockGetUserProfilePageLink.mockReturnValue('/profile');
  });

  describe('link disabling', () => {
    it('exploreButton_widgetAttributeDisableLinks_buttonHidden', () => {
      mockUseSocialLearning.mockReturnValue({
        posts: [makePost()],
        showExploreBox: true,
        emptyView: false,
        fetchingData: false,
      });

      renderComponent({ widget: { id: 'social-1', attributes: { disableLinks: true } } });

      expect(exploreButtons()).toHaveLength(0);
    });

    it('exploreButton_configDisableSocialWidgetLink_buttonHidden', () => {
      mockGetWidgetConfig.mockReturnValue({ disableLinks: false, disableSocialWidgetLink: true });
      mockUseSocialLearning.mockReturnValue({
        posts: [makePost()],
        showExploreBox: true,
        emptyView: false,
        fetchingData: false,
      });

      renderComponent();

      expect(exploreButtons()).toHaveLength(0);
    });

    it('exploreButton_configDisableLinks_buttonHidden', () => {
      mockGetWidgetConfig.mockReturnValue({ disableLinks: true, disableSocialWidgetLink: false });

      renderComponent();

      expect(exploreButtons()).toHaveLength(0);
    });

    it('exploreButton_noLinkDisabledAnywhere_footerButtonNavigatesToSocial', async () => {
      renderComponent();

      expect(exploreButtons()).toHaveLength(1);
      await userEvent.click(exploreButtons()[0] as HTMLElement);

      expect(mockNavigateToSocial).toHaveBeenCalledTimes(1);
      expect(mockNavigateToSocial).toHaveBeenCalledWith();
    });

    it('exploreButton_disableLinksProp_clickDoesNotNavigateAndPointerEventsNone', () => {
      renderComponent({ disableLinks: true });

      const button = exploreButtons()[0] as HTMLElement;
      fireEvent.click(button);

      expect(mockNavigateToSocial).not.toHaveBeenCalled();
      expect(button.style.pointerEvents).toBe('none');
    });

    it('exploreButton_widgetConfigMissing_footerButtonShown', () => {
      mockGetWidgetConfig.mockReturnValue(undefined);

      renderComponent();

      expect(exploreButtons()).toHaveLength(1);
    });

    it('postClick_widgetAttributeDisableLinks_noNavigationAndPointerEventsNone', async () => {
      renderComponent({ widget: { id: 'social-1', attributes: { disableLinks: true } } });

      const post = qAutoId('social-post-0') as HTMLElement;
      await userEvent.click(post);

      expect(mockNavigateToSocial).not.toHaveBeenCalled();
      expect(post.style.pointerEvents).toBe('none');
    });

    it('postClick_configDisableSocialWidgetLink_noNavigation', async () => {
      mockGetWidgetConfig.mockReturnValue({ disableLinks: false, disableSocialWidgetLink: true });

      renderComponent();
      await userEvent.click(qAutoId('social-post-0') as HTMLElement);

      expect(mockNavigateToSocial).not.toHaveBeenCalled();
    });

    it('postClick_linksEnabled_navigatesToBoardWithPostId', async () => {
      renderComponent();

      const post = qAutoId('social-post-0') as HTMLElement;
      await userEvent.click(post);

      expect(mockNavigateToSocial).toHaveBeenCalledWith('/board/board-1?postId=post-1');
      expect(post.style.pointerEvents).toBe('auto');
    });

    it('emptyCardExplore_widgetAttributeDisableLinks_buttonHidden', () => {
      mockUseSocialLearning.mockReturnValue({
        posts: [],
        showExploreBox: false,
        emptyView: true,
        fetchingData: false,
      });

      renderComponent({ widget: { id: 'social-1', attributes: { disableLinks: true } } });

      expect(exploreButtons()).toHaveLength(0);
    });
  });

  describe('avatar selection', () => {
    it.each([
      ['empty', ''],
      ['undefined', undefined],
      ['default svg url', 'https://cdn.example.com/img/default_user_avatar.svg'],
    ])('avatar_%sUrl_rendersDefaultAvatarInsteadOfImage', (_label, avatarUrl) => {
      mockUseSocialLearning.mockReturnValue({
        posts: [makePost({ createdBy: { id: 'u1', name: 'John Doe', avatarUrl, state: 'ACTIVE' } })],
        showExploreBox: false,
        emptyView: false,
        fetchingData: false,
      });

      renderComponent();

      expect(screen.getByTestId('default-avatar')).toBeTruthy();
      expect(screen.queryByTestId('alm-image')).toBeNull();
    });

    it('avatar_realUrl_rendersImageWithThatSource', () => {
      renderComponent();

      expect(screen.getByTestId('alm-image').getAttribute('src')).toBe('https://example.com/a.jpg');
      expect(screen.queryByTestId('default-avatar')).toBeNull();
    });
  });

  describe('header layout', () => {
    const header = () => qAutoId('social-header') as HTMLElement;

    it('header_postsWithExploreButton_usesFixedNarrowWidth', () => {
      renderComponent();

      expect(header().style.width).toBe('230px');
    });

    it('header_exploreBoxShown_usesFullContainerWidth', () => {
      mockUseSocialLearning.mockReturnValue({
        posts: [makePost()],
        showExploreBox: true,
        emptyView: false,
        fetchingData: false,
      });

      renderComponent();

      expect(header().style.width).toBe('400px');
    });

    it('header_emptyView_usesFullContainerWidthAndCenterClass', () => {
      mockUseSocialLearning.mockReturnValue({
        posts: [],
        showExploreBox: false,
        emptyView: true,
        fetchingData: false,
      });

      renderComponent();

      expect(header().style.width).toBe('400px');
      expect(header().className).toContain('headerCenter');
    });

    it('header_postsView_hasNoCenterClass', () => {
      renderComponent();

      expect(header().className).not.toContain('headerCenter');
    });

    it('userName_maxWidthIsContainerWidthMinus130', () => {
      renderComponent();

      expect((qAutoId('userName-0') as HTMLElement).style.maxWidth).toBe('270px');
    });
  });

  describe('mention links', () => {
    const mentionPost = () =>
      makePost({
        text: 'Hi @[user:7] there',
        userMentions: [{ id: 7, name: 'Mia', state: 'ACTIVE' }],
      });

    it('mentionClick_navigatesToThePostBoardAndDoesNotOpenProfile', async () => {
      mockUseSocialLearning.mockReturnValue({
        posts: [mentionPost()],
        showExploreBox: false,
        emptyView: false,
        fetchingData: false,
      });

      renderComponent();
      await userEvent.click(qAutoId('user-profile-7') as HTMLElement);

      expect(mockNavigateToSocial).toHaveBeenCalledWith('/board/board-1?postId=post-1');
      expect(mockSendLinkEvent).not.toHaveBeenCalled();
      expect(mockGetUserProfilePageLink).not.toHaveBeenCalled();
    });
  });

  describe('widget wiring', () => {
    it('mount_setsSkipLinkHeadingOnWidgetAttributes', () => {
      const widget = renderComponent();

      expect(widget.attributes.heading).toBe('text.skipToSocial');
    });
  });
});
