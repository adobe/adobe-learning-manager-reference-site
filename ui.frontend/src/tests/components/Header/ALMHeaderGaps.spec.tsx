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
let mockPathname = '/';
let mockSearchOrCatalog = 'catalog';
let mockAlmObject: any;

jest.mock('react-router-dom', () => ({
  useLocation: () => ({ pathname: mockPathname }),
}));

jest.mock('@utils/catalog', () => ({
  getSearchOrCatalog: () => mockSearchOrCatalog,
}));

jest.mock('../../../almLib/utils/icons/SearchIcon', () => ({ SEARCH_ICON: () => null }));
jest.mock('../../../almLib/utils/icons/CrossIcon', () => ({ CROSS_ICON: () => null }));

jest.mock('@utils/global', () => ({
  getALMObject: () => mockAlmObject,
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
}));

import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ALMHeader from '@components/Header/ALMHeader';

const json = (attributes: Record<string, any>) => JSON.stringify({ data: { attributes } });

const typeSearch = (text: string) =>
  userEvent.type(screen.getByPlaceholderText('alm.header.search') as HTMLInputElement, text);

const searchInput = () => screen.getByPlaceholderText('alm.header.search') as HTMLInputElement;

describe('ALMHeader gaps', () => {
  beforeEach(() => {
    mockPathname = '/';
    mockSearchOrCatalog = 'catalog';
    mockAlmObject = {
      navigateToCatalogPage: jest.fn(),
      navigateToCustomPage: jest.fn(),
      handleLogIn: jest.fn(),
    };
  });

  describe('search text vs route changes', () => {
    it('routeChangesToNonSearchPage_typedSearchTextIsCleared', () => {
      const json1 = json({ name: 'Co' });
      const { rerender } = render(<ALMHeader accountJson={json1} />);
      typeSearch('react');
      expect(searchInput().value).toBe('react');

      mockPathname = '/catalog';
      rerender(<ALMHeader accountJson={json1} />);

      expect(searchInput().value).toBe('');
    });

    it('routeChangesWhileOnSearchPage_typedSearchTextIsPreserved', () => {
      const json1 = json({ name: 'Co' });
      const { rerender } = render(<ALMHeader accountJson={json1} />);
      typeSearch('react');
      mockSearchOrCatalog = 'search';

      mockPathname = '/search';
      rerender(<ALMHeader accountJson={json1} />);

      expect(searchInput().value).toBe('react');
    });

    it('rerenderWithSamePathname_typedSearchTextIsKept', () => {
      const json1 = json({ name: 'Co' });
      const { rerender } = render(<ALMHeader accountJson={json1} />);
      typeSearch('react');

      rerender(<ALMHeader accountJson={json1} />);

      expect(searchInput().value).toBe('react');
    });
  });

  describe('logoStyling edge cases', () => {
    it('unrecognizedLogoStyling_rendersNeitherLogoNorName', () => {
      const { container } = render(
        <ALMHeader
          accountJson={json({ logoUrl: 'https://x/logo.png', name: 'Test Co', logoStyling: 'OTHER' })}
        />
      );

      expect(container.querySelector('img')).toBeNull();
      expect(screen.queryByText('Test Co')).toBeNull();
    });

    it('logoStylingLogoNameWithEmptyUrlAndName_rendersNeither', () => {
      const { container } = render(<ALMHeader accountJson={json({ logoStyling: 'LOGO_NAME' })} />);

      expect(container.querySelector('img')).toBeNull();
      expect(container.querySelector('span')).toBeNull();
    });
  });

  describe('account payload fallbacks', () => {
    it.each([
      ['empty object', '{}'],
      ['data without attributes', '{"data":{}}'],
    ])('accountJson_%s_rendersHeaderShellWithoutLogoOrName', (_n, payload) => {
      const { container } = render(<ALMHeader accountJson={payload} />);

      expect(container.querySelector('img')).toBeNull();
      expect(container.querySelector('span')).toBeNull();
      expect(screen.getByText('alm.header.signUp')).not.toBeNull();
    });
  });

  describe('search actions without an ALM object', () => {
    const captureErrors = () => {
      const errors: any[] = [];
      const onError = (e: ErrorEvent) => {
        errors.push(e.message);
        e.preventDefault();
      };
      window.addEventListener('error', onError);
      return { errors, stop: () => window.removeEventListener('error', onError) };
    };

    it('almObjectUndefined_clearClickClearsInputWithoutThrowing', () => {
      mockAlmObject = undefined;
      render(<ALMHeader accountJson={json({ name: 'Co' })} />);
      typeSearch('abc');
      const { errors, stop } = captureErrors();

      fireEvent.click(screen.getByLabelText('alm.header.clearSearch'));
      stop();

      expect(errors).toEqual([]);
      expect(searchInput().value).toBe('');
    });

    it('almObjectUndefined_searchSubmitDoesNotThrow', () => {
      mockAlmObject = undefined;
      render(<ALMHeader accountJson={json({ name: 'Co' })} />);
      typeSearch('abc');
      const { errors, stop } = captureErrors();

      fireEvent.click(screen.getByRole('button', { name: 'alm.header.search' }));
      stop();

      expect(errors).toEqual([]);
      expect(searchInput().value).toBe('abc');
    });
  });

  describe('logo click without navigateToCustomPage', () => {
    it('handlerAbsent_clickDoesNotThrowAndTriggersNoOtherNavigation', () => {
      mockAlmObject = {
        navigateToCatalogPage: jest.fn(),
        handleLogIn: jest.fn(),
      };
      const errors: any[] = [];
      const onError = (e: ErrorEvent) => {
        errors.push(e.message);
        e.preventDefault();
      };
      window.addEventListener('error', onError);
      const { container } = render(<ALMHeader accountJson={json({ name: 'Co' })} />);

      fireEvent.click(container.querySelector('button[type="button"]') as HTMLElement);
      window.removeEventListener('error', onError);

      expect(errors).toEqual([]);
      expect(mockAlmObject.navigateToCatalogPage).not.toHaveBeenCalled();
      expect(mockAlmObject.handleLogIn).not.toHaveBeenCalled();
    });

    it('almObjectUndefined_logoClickDoesNotThrow', () => {
      mockAlmObject = undefined;
      const errors: any[] = [];
      const onError = (e: ErrorEvent) => {
        errors.push(e.message);
        e.preventDefault();
      };
      window.addEventListener('error', onError);
      const { container } = render(<ALMHeader accountJson={json({ name: 'Co' })} />);

      fireEvent.click(container.querySelector('button[type="button"]') as HTMLElement);
      window.removeEventListener('error', onError);

      expect(errors).toEqual([]);
    });

    it('handlerPresent_clickCallsNavigateToCustomPageOnceAndNothingElse', () => {
      const { container } = render(<ALMHeader accountJson={json({ name: 'Co' })} />);

      fireEvent.click(container.querySelector('button[type="button"]') as HTMLElement);

      expect(mockAlmObject.navigateToCustomPage).toHaveBeenCalledTimes(1);
      expect(mockAlmObject.navigateToCatalogPage).not.toHaveBeenCalled();
    });
  });
});
