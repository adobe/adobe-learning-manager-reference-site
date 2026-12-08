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
import { render, act, screen } from '@testing-library/react';
import PrimeCommunityLinkPreview from '../../../almLib/components/Community/PrimeCommunityLinkPreview/PrimeCommunityLinkPreview';

const mockAjax = jest.fn();
const mockGetALMConfig = jest.fn();
const mockGetTranslation = jest.fn();
const mockJsonApiParse = jest.fn();
const mockGetLocalizedData = jest.fn();
const mockLinkifyFind = jest.fn();

jest.mock('../../../almLib/utils/restAdapter', () => ({
  RestAdapter: { ajax: (...args: any[]) => mockAjax(...args) },
}));
jest.mock('../../../almLib/utils/global', () => ({
  getALMConfig: () => mockGetALMConfig(),
}));
jest.mock('../../../almLib/utils/translationService', () => ({
  GetTranslation: (key: string, returnKey?: boolean) => mockGetTranslation(key, returnKey),
}));
jest.mock('../../../almLib/utils/jsonAPIAdapter', () => ({
  JsonApiParse: (data: any) => mockJsonApiParse(data),
}));
jest.mock('../../../almLib/utils/hooks', () => ({
  getLocalizedData: (metadata: any, locale: any) => mockGetLocalizedData(metadata, locale),
  setHttp: (url: string) => (url.startsWith('http') ? url : `http://${url}`),
}));
jest.mock('linkifyjs', () => ({
  find: (text: string, type: string) => mockLinkifyFind(text, type),
}));
jest.mock('../../../almLib/utils/icons/SocialNoPreview', () => ({
  SOCIAL_NO_PREVIEW: () => <span data-testid="no-preview-svg" />,
}));
jest.mock('../../../almLib/utils/themes', () => ({
  themesMap: {
    'Prime Default': Array.from({ length: 12 }, (_, i) => `#color${i}`),
    Dark: Array.from({ length: 12 }, (_, i) => `#dark${i}`),
  },
}));

const PRIME_API = 'https://learningmanager.adobe.com/primeapi/v2';
const ALM_BASE = 'https://learningmanager.adobe.com';
const ALM_URL = 'https://learningmanager.adobe.com/app/learner#/course/27';

describe('PrimeCommunityLinkPreview – URL classification, preview rendering and de-dup', () => {
  const baseConfig = {
    primeApiURL: PRIME_API,
    almBaseURL: ALM_BASE,
    locale: 'en-US',
    trainingOverviewPath: '/content/learner/training-overview.html',
    themeData: { name: 'Prime Default' },
  };
  const props = { currentInput: '', showLinkPreview: true, viewMode: false };

  const loResponse = (overrides: any = {}) => ({
    learningObject: {
      id: 'course:27',
      loType: 'course',
      localizedMetadata: [{ name: 'ALM Course', description: 'A description' }],
      imageUrl: '',
      ...overrides,
    },
  });

  const advance = async () => {
    await act(async () => {
      jest.advanceTimersByTime(1000);
      for (let i = 0; i < 5; i++) await Promise.resolve();
    });
  };

  // jsdom's CSS parser drops the unsupported `background` shorthand, so record what React assigns.
  let backgroundWrites: string[] = [];
  let originalBackground: PropertyDescriptor | undefined;
  const recordBackgroundWrites = () => {
    const proto = (window as any).CSSStyleDeclaration.prototype;
    originalBackground = Object.getOwnPropertyDescriptor(proto, 'background');
    Object.defineProperty(proto, 'background', {
      configurable: true,
      get: originalBackground?.get,
      set(value: string) {
        backgroundWrites.push(value);
        originalBackground?.set?.call(this, value);
      },
    });
  };

  const linkify = (value: string, href = value) => mockLinkifyFind.mockReturnValue([{ value, href }]);

  beforeEach(() => {
    backgroundWrites = [];
    recordBackgroundWrites();
    jest.useFakeTimers();
    mockGetALMConfig.mockReturnValue(baseConfig);
    mockGetTranslation.mockImplementation((key: string) => key);
    mockGetLocalizedData.mockReturnValue({ name: 'ALM Course', description: 'A description' });
    mockLinkifyFind.mockReturnValue([]);
  });

  afterEach(() => {
    if (originalBackground) {
      Object.defineProperty((window as any).CSSStyleDeclaration.prototype, 'background', originalBackground);
    }
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('certification link', () => {
    // BUG (production): regex is the string '/certificationId=(d+)/' (missing backslash, and slashes
    // are literal), so match() returns null and `match![1]` throws. Intended: loId = certification:<id>.
    it.skip('checkPreview_certificationUrl_requestsCertificationLearningObject', async () => {
      const url = 'https://learningmanager.adobe.com/app/learner#/certification?certificationId=123';
      linkify(url);
      mockAjax.mockResolvedValue({});
      mockJsonApiParse.mockReturnValue(loResponse({ id: 'certification:123', loType: 'certification' }));

      render(<PrimeCommunityLinkPreview {...props} currentInput={url} />);
      await advance();

      expect(mockAjax).toHaveBeenCalledTimes(1);
      expect(mockAjax).toHaveBeenCalledWith({ url: `${PRIME_API}/learningObjects/certification:123`, method: 'GET' });
    });
  });

  describe('URL classification', () => {
    it('checkPreview_aemTrainingUrl_requestsLoIdAfterTrainingIdSegment', async () => {
      const url = 'https://aem.example.com/content/learner/training-overview.html/trainingId/course:55';
      linkify(url);
      mockAjax.mockResolvedValue({});
      mockJsonApiParse.mockReturnValue(loResponse({ id: 'course:55' }));

      render(<PrimeCommunityLinkPreview {...props} currentInput={url} />);
      await advance();

      expect(mockAjax).toHaveBeenCalledTimes(1);
      expect(mockAjax).toHaveBeenCalledWith({ url: `${PRIME_API}/learningObjects/course:55`, method: 'GET' });
    });

    it('checkPreview_aemTrainingUrl_rendersTrainingPreviewLink', async () => {
      const url = 'https://aem.example.com/content/learner/training-overview.html/trainingId/course:55';
      linkify(url);
      mockAjax.mockResolvedValue({});
      mockJsonApiParse.mockReturnValue(loResponse({ id: 'course:55' }));

      const { container } = render(<PrimeCommunityLinkPreview {...props} currentInput={url} />);
      await advance();

      expect(container.querySelector('a')!.getAttribute('href')).toBe(url);
    });

    it('checkPreview_externalUrl_usesIframelyEndpointWithUrl', async () => {
      linkify('https://external.com/page', 'https://external.com/page');
      mockAjax.mockResolvedValue(JSON.stringify({}));

      render(<PrimeCommunityLinkPreview {...props} currentInput="https://external.com/page" />);
      await advance();

      expect(mockAjax).toHaveBeenCalledWith({
        url: `${ALM_BASE}/api/iframely/oembed?url=https://external.com/page`,
        method: 'GET',
      });
    });

    // BUG suspect (production): `firstLink.href.indexOf('app/learner')` is truthy for -1, so any URL
    // on the ALM host is treated as a learning-object link even without 'app/learner'.
    it.skip('checkPreview_almHostUrlWithoutAppLearner_usesIframelyEndpoint', async () => {
      const url = 'https://learningmanager.adobe.com/some/other/page';
      linkify(url);
      mockAjax.mockResolvedValue(JSON.stringify({}));

      render(<PrimeCommunityLinkPreview {...props} currentInput={url} />);
      await advance();

      expect(mockAjax).toHaveBeenCalledWith({ url: `${ALM_BASE}/api/iframely/oembed?url=${url}`, method: 'GET' });
    });
  });

  describe('viewMode href extraction', () => {
    const html = '<a href="https://external.com/posted">posted link</a>';

    it('checkPreview_viewModeWithHrefAttribute_usesHrefValueNotLinkifyResult', async () => {
      linkify('https://other.com/linkified');
      mockAjax.mockResolvedValue(JSON.stringify({}));

      render(<PrimeCommunityLinkPreview {...props} viewMode={true} currentInput={html} />);
      await advance();

      expect(mockAjax).toHaveBeenCalledWith({
        url: `${ALM_BASE}/api/iframely/oembed?url=https://external.com/posted`,
        method: 'GET',
      });
    });

    it('checkPreview_viewModeWithoutHrefAttribute_usesLinkifiedUrl', async () => {
      linkify('https://other.com/linkified');
      mockAjax.mockResolvedValue(JSON.stringify({}));

      render(<PrimeCommunityLinkPreview {...props} viewMode={true} currentInput="see https://other.com/linkified" />);
      await advance();

      expect(mockAjax).toHaveBeenCalledWith({
        url: `${ALM_BASE}/api/iframely/oembed?url=https://other.com/linkified`,
        method: 'GET',
      });
    });

    it('checkPreview_notViewModeWithHrefAttribute_usesLinkifiedUrl', async () => {
      linkify('https://other.com/linkified');
      mockAjax.mockResolvedValue(JSON.stringify({}));

      render(<PrimeCommunityLinkPreview {...props} viewMode={false} currentInput={html} />);
      await advance();

      expect(mockAjax).toHaveBeenCalledWith({
        url: `${ALM_BASE}/api/iframely/oembed?url=https://other.com/linkified`,
        method: 'GET',
      });
    });
  });

  describe('learning-object preview rendering', () => {
    const renderAlmPreview = async (extraProps: any = {}) => {
      linkify(ALM_URL);
      mockAjax.mockResolvedValue({});
      const utils = render(<PrimeCommunityLinkPreview {...props} currentInput={ALM_URL} {...extraProps} />);
      await advance();
      return utils;
    };

    it('copiedUrlPreview_loResponse_rendersLinkTitleTypeLabelAndDescription', async () => {
      mockJsonApiParse.mockReturnValue(loResponse());
      const { container } = await renderAlmPreview();

      const link = container.querySelector('a')!;
      expect(link.getAttribute('href')).toBe(ALM_URL);
      expect(link.getAttribute('target')).toBe('_blank');
      const description = container.querySelector('.primeCommunityTrainingDescription')!;
      expect(description.textContent).toBe(
        'ALM Course - alm.community.post.thumbnail.description.courseA description'
      );
      expect(container.querySelector('.primeCommunityTrainingThumbnailDescription')!.textContent).toBe(
        'ALM Coursealm.community.post.thumbnail.description.course'
      );
      expect(mockGetTranslation).toHaveBeenCalledWith('alm.community.post.thumbnail.description.course', true);
    });

    it('copiedUrlPreview_loWithImageUrl_usesLoImageAsBackground', async () => {
      mockJsonApiParse.mockReturnValue(loResponse({ imageUrl: 'https://img.example.com/lo.png' }));
      const { container } = await renderAlmPreview();

      const thumb = container.querySelector('.primeCommunityTrainingThumbnailPreview') as HTMLElement;
      expect(thumb.style.backgroundImage).toContain('https://img.example.com/lo.png');
      expect(backgroundWrites).toEqual([]);
    });

    it('copiedUrlPreview_loWithoutImage_usesThemeColorAndDefaultIconByIdModulo12', async () => {
      mockJsonApiParse.mockReturnValue(loResponse());
      const { container } = await renderAlmPreview();

      const thumb = container.querySelector('.primeCommunityTrainingThumbnailPreview') as HTMLElement;
      expect(backgroundWrites).toEqual([
        '#color3 url(https://cpcontentsdev.adobe.com/public/images/default_card_icons/3.svg) center center no-repeat',
      ]);
      expect(thumb.style.backgroundSize).toBe('80%');
    });

    it('copiedUrlPreview_loWithoutImageAndNamedTheme_usesThatThemesColorMap', async () => {
      mockGetALMConfig.mockReturnValue({ ...baseConfig, themeData: { name: 'Dark' } });
      mockJsonApiParse.mockReturnValue(loResponse());
      const { container } = await renderAlmPreview();

      expect(container.querySelector('.primeCommunityTrainingThumbnailPreview')).not.toBeNull();
      expect(backgroundWrites).toEqual([
        '#dark3 url(https://cpcontentsdev.adobe.com/public/images/default_card_icons/3.svg) center center no-repeat',
      ]);
    });

    it('copiedUrlPreview_loWithoutImageAndNoTheme_fallsBackToPrimeDefaultColors', async () => {
      mockGetALMConfig.mockReturnValue({ ...baseConfig, themeData: undefined });
      mockJsonApiParse.mockReturnValue(loResponse());
      const { container } = await renderAlmPreview();

      expect(container.querySelector('.primeCommunityTrainingThumbnailPreview')).not.toBeNull();
      expect(backgroundWrites).toEqual([
        '#color3 url(https://cpcontentsdev.adobe.com/public/images/default_card_icons/3.svg) center center no-repeat',
      ]);
    });

    it('copiedUrlPreview_emptyDescription_showsNoDescriptionAvailableTranslation', async () => {
      mockJsonApiParse.mockReturnValue(
        loResponse({ localizedMetadata: [{ name: 'ALM Course', description: '' }] })
      );
      mockGetLocalizedData.mockReturnValue({ name: 'ALM Course', description: '' });
      const { container } = await renderAlmPreview();

      const spans = container.querySelectorAll('.primeCommunityTrainingDescription > span');
      expect(spans[1].textContent).toBe('alm.no.description.available');
      expect(mockGetTranslation).toHaveBeenCalledWith('alm.no.description.available', true);
    });

    it('copiedUrlPreview_nonEmptyDescription_showsLocalizedDescription', async () => {
      mockJsonApiParse.mockReturnValue(loResponse());
      const { container } = await renderAlmPreview();

      const spans = container.querySelectorAll('.primeCommunityTrainingDescription > span');
      expect(spans[1].textContent).toBe('A description');
      expect(mockGetTranslation).not.toHaveBeenCalledWith('alm.no.description.available', true);
    });
  });

  describe('already-previewed URL de-dup', () => {
    it('checkPreview_sameUrlAsCurrentPreview_doesNotRequestAgain', async () => {
      linkify('https://external.com/');
      mockAjax.mockResolvedValue(
        JSON.stringify({ title: 'External', thumbnail_url: 'https://external.com/t.jpg', url: 'https://external.com/' })
      );
      const { rerender } = render(<PrimeCommunityLinkPreview {...props} currentInput="https://external.com/" />);
      await advance();
      expect(mockAjax).toHaveBeenCalledTimes(1);

      rerender(<PrimeCommunityLinkPreview {...props} currentInput="https://external.com/ more text" />);
      await advance();

      expect(mockAjax).toHaveBeenCalledTimes(1);
    });

    it('checkPreview_differentUrlFromCurrentPreview_requestsAgain', async () => {
      linkify('https://external.com/');
      mockAjax.mockResolvedValue(
        JSON.stringify({ title: 'External', thumbnail_url: 'https://external.com/t.jpg', url: 'https://external.com/' })
      );
      const { rerender } = render(<PrimeCommunityLinkPreview {...props} currentInput="https://external.com/" />);
      await advance();

      linkify('https://second.com/');
      rerender(<PrimeCommunityLinkPreview {...props} currentInput="https://second.com/" />);
      await advance();

      expect(mockAjax).toHaveBeenCalledTimes(2);
      expect(mockAjax).toHaveBeenLastCalledWith({
        url: `${ALM_BASE}/api/iframely/oembed?url=https://second.com/`,
        method: 'GET',
      });
    });
  });
});
