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
import { render, screen, fireEvent } from '@testing-library/react';
import ALMPageNotFound from '@components/CustomPages/ALMPageNotFound/ALMPageNotFound';

const mockGetTranslation = jest.fn();
const mockGetTranslationsReplaced = jest.fn();
const mockGetLocalizedData = jest.fn();
const mockGetALMConfig = jest.fn();

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string, flag?: boolean) => mockGetTranslation(key, flag),
  GetTranslationsReplaced: (key: string, params: any) => mockGetTranslationsReplaced(key, params),
}));

jest.mock('@utils/hooks', () => ({
  getLocalizedData: (data: any, locale: string) => mockGetLocalizedData(data, locale),
}));

jest.mock('@utils/global', () => ({
  getALMConfig: () => mockGetALMConfig(),
}));

jest.mock('@utils/icons/LeftArrowSvg', () => ({
  LEFT_ARROW_SVG: () => <svg data-testid="left-arrow" />,
}));

const customPage: any = {
  isDefault: false,
  pageType: 'CUSTOM',
  localizedMetadata: [{ locale: 'fr', name: 'Ma page' }],
};

describe('ALMPageNotFound', () => {
  beforeEach(() => {
    mockGetTranslation.mockReset().mockImplementation((key: string) => `t:${key}`);
    mockGetTranslationsReplaced
      .mockReset()
      .mockImplementation((key: string, params: any) => `${key}|${params.pageName}`);
    mockGetLocalizedData.mockReset().mockReturnValue({ name: 'Localized Name' });
    mockGetALMConfig.mockReset().mockReturnValue({ locale: 'fr' });
  });

  it('render_always_showsTitleAndMessage', () => {
    render(<ALMPageNotFound />);

    expect(screen.getByRole('heading').textContent).toBe('t:alm.custom.page.not.found');
    expect(screen.getByText('t:alm.custom.page.not.found.message')).not.toBeNull();
  });

  it('render_defaultShowNavigationLink_noLink', () => {
    render(<ALMPageNotFound url="/home" />);

    expect(screen.queryByRole('link')).toBeNull();
  });

  describe('navigation link', () => {
    it('showNavigationLink_urlProvided_hrefIsUrl', () => {
      render(<ALMPageNotFound showNavigationLink url="/custom/page" page={customPage} />);

      expect(screen.getByRole('link').getAttribute('href')).toBe('/custom/page');
    });

    it('showNavigationLink_noUrl_hrefFallsBackToVoid', () => {
      render(<ALMPageNotFound showNavigationLink page={customPage} />);

      expect(screen.getByRole('link').getAttribute('href')).toBe('javascript:void(0)');
    });

    it('click_withHandler_callsHandlerWithEventAndPage', () => {
      const handler = jest.fn();
      render(<ALMPageNotFound showNavigationLink handleNavigation={handler} page={customPage} />);

      fireEvent.click(screen.getByRole('link'));

      expect(handler).toHaveBeenCalledTimes(1);
      expect(handler).toHaveBeenCalledWith(expect.objectContaining({ type: 'click' }), customPage);
    });

    it('click_withoutHandler_isHarmlessAndLeavesTheLinkRendered', () => {
      const error = jest.spyOn(console, 'error').mockImplementation(() => {});
      render(<ALMPageNotFound showNavigationLink url="/custom/page" page={customPage} />);

      fireEvent.click(screen.getByRole('link'));

      expect(screen.getByRole('link').getAttribute('href')).toBe('/custom/page');
      expect(error).not.toHaveBeenCalledWith(expect.stringContaining('is not a function'));
      error.mockRestore();
    });
  });

  describe('page name derivation', () => {
    it('pageNull_usesDefaultHomeTranslation', () => {
      render(<ALMPageNotFound showNavigationLink page={null as any} />);

      expect(mockGetTranslation).toHaveBeenCalledWith('alm.default.page.HOME', true);
      expect(mockGetTranslationsReplaced).toHaveBeenCalledWith('alm.custom.page.not.found.action', {
        pageName: 't:alm.default.page.HOME',
      });
      expect(mockGetLocalizedData).not.toHaveBeenCalled();
    });

    it('pageIsDefault_usesTypeSpecificTranslation', () => {
      render(
        <ALMPageNotFound
          showNavigationLink
          page={{ ...customPage, isDefault: true, pageType: 'CATALOG' }}
        />
      );

      expect(mockGetTranslation).toHaveBeenCalledWith('alm.default.page.CATALOG', true);
      expect(mockGetTranslationsReplaced).toHaveBeenCalledWith('alm.custom.page.not.found.action', {
        pageName: 't:alm.default.page.CATALOG',
      });
      expect(mockGetLocalizedData).not.toHaveBeenCalled();
    });

    it('pageCustom_usesLocalizedMetadataNameForConfigLocale', () => {
      render(<ALMPageNotFound showNavigationLink page={customPage} />);

      expect(mockGetLocalizedData).toHaveBeenCalledWith(customPage.localizedMetadata, 'fr');
      expect(mockGetTranslationsReplaced).toHaveBeenCalledWith('alm.custom.page.not.found.action', {
        pageName: 'Localized Name',
      });
    });

    it('pageCustomWithoutMetadata_passesEmptyListToLocalizer', () => {
      render(<ALMPageNotFound showNavigationLink page={{ isDefault: false } as any} />);

      expect(mockGetLocalizedData).toHaveBeenCalledWith([], 'fr');
    });
  });
});
