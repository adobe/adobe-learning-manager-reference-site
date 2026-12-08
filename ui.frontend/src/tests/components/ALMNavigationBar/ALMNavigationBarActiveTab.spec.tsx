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
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import { MemoryRouter } from 'react-router-dom';
import ALMNavigationBar from '@components/NavigationBar/ALMNavigationBar';

jest.mock('@utils/global', () => ({
  getRegistrationsURLs: () => ({
    signUpURL: 'https://example.com/signup',
    signInURL: 'https://example.com/signin',
  }),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => (key === 'alm.text.catalog' ? 'Catalog' : key),
}));

jest.mock('@spectrum-icons/workflow/ShowMenu', () => () => <svg data-testid="show-menu-icon" />);
jest.mock('@spectrum-icons/workflow/Close', () => () => <svg data-testid="close-icon" />);

const ACTIVE = '3px solid var(--prime-color-primary)';

const messages = {
  'alm.text.home': 'Home',
  'alm.text.signUp': 'Sign Up',
  'alm.text.signIn': 'Sign In',
};

const props = {
  accountJson: {
    accountData: JSON.stringify({
      data: { attributes: { name: 'Acme', logoUrl: 'https://example.com/logo.png', logoStyling: 'LOGO_NAME' } },
    }),
    accountConfig: {},
    almDomain: 'https://example.learningmanager.adobe.com',
  },
  homeLink: '/home',
  catalogLink: '/catalog',
};

const setWindowPath = (path: string) => window.history.pushState({}, '', path);

const renderBar = () =>
  render(
    <MemoryRouter>
      <IntlProvider locale="en" messages={messages}>
        <ALMNavigationBar {...props} />
      </IntlProvider>
    </MemoryRouter>
  );

const home = () => document.getElementById('home') as HTMLElement;
const catalog = () => document.getElementById('catalog') as HTMLElement;

// jsdom's CSSOM discards `var(...)` and `none` for border-bottom, so the style property cannot be read
// back. Record every value assigned to borderBottom per element style object instead.
let assigned: Array<{ style: CSSStyleDeclaration; value: string }> = [];
const lastBorder = (el: HTMLElement): string | undefined => {
  const hits = assigned.filter(a => a.style === el.style);
  return hits.length ? hits[hits.length - 1].value : undefined;
};

describe('ALMNavigationBar — active tab highlight (real DOM)', () => {
  beforeEach(() => {
    assigned = [];
    const desc = Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype, 'borderBottom')!;
    Object.defineProperty(CSSStyleDeclaration.prototype, 'borderBottom', {
      configurable: true,
      get: desc.get,
      set(this: CSSStyleDeclaration, value: string) {
        assigned.push({ style: this, value });
        desc.set!.call(this, value);
      },
    });
    (CSSStyleDeclaration.prototype as any).__origDesc = desc;
  });

  afterEach(() => {
    Object.defineProperty(CSSStyleDeclaration.prototype, 'borderBottom', (CSSStyleDeclaration.prototype as any).__origDesc);
    delete (CSSStyleDeclaration.prototype as any).__origDesc;
    setWindowPath('/');
  });

  describe('setActiveTab on mount', () => {
    it('highlights Home and clears Catalog when the window path contains "home"', () => {
      setWindowPath('/content/home');
      renderBar();
      expect(lastBorder(home())).toBe(ACTIVE);
      expect(lastBorder(catalog())).toBe('none');
    });

    it('highlights Catalog and clears Home when the window path contains "catalog"', () => {
      setWindowPath('/content/catalog');
      renderBar();
      expect(lastBorder(catalog())).toBe(ACTIVE);
      expect(lastBorder(home())).toBe('none');
    });

    it('prefers Home when the path contains both "home" and "catalog"', () => {
      setWindowPath('/home/catalog');
      renderBar();
      expect(lastBorder(home())).toBe(ACTIVE);
      expect(lastBorder(catalog())).toBe('none');
    });

    it('highlights nothing when the path contains neither', () => {
      setWindowPath('/other');
      renderBar();
      expect(lastBorder(home())).toBeUndefined();
      expect(lastBorder(catalog())).toBeUndefined();
    });
  });

  describe('click handlers', () => {
    it('moves the highlight to Catalog when the Catalog link is clicked', () => {
      setWindowPath('/other');
      renderBar();
      fireEvent.click(catalog());
      expect(lastBorder(catalog())).toBe(ACTIVE);
      expect(lastBorder(home())).toBe('none');
    });

    it('moves the highlight to Home when the Home link is clicked', () => {
      setWindowPath('/other');
      renderBar();
      fireEvent.click(catalog());
      fireEvent.click(home());
      expect(lastBorder(home())).toBe(ACTIVE);
      expect(lastBorder(catalog())).toBe('none');
    });

    it('re-evaluates the highlight from the window path after a route change', () => {
      setWindowPath('/other');
      renderBar();
      setWindowPath('/home');
      fireEvent.click(catalog());
      // click highlights Catalog, then the router-location effect re-reads the window path (home)
      expect(lastBorder(home())).toBe(ACTIVE);
      expect(lastBorder(catalog())).toBe('none');
    });
  });

  describe('mobile menu duplicate ids', () => {
    it('renders a second #home and #catalog link inside the mobile menu (duplicate ids)', () => {
      renderBar();
      expect(document.querySelectorAll('#home')).toHaveLength(1);
      fireEvent.click(screen.getByTestId('show-menu-icon'));
      expect(document.querySelectorAll('#home')).toHaveLength(2);
      expect(document.querySelectorAll('#catalog')).toHaveLength(2);
    });

    it('getElementById resolves to the header (first) link, not the mobile-menu one', () => {
      renderBar();
      fireEvent.click(screen.getByTestId('show-menu-icon'));
      const headerHome = document.querySelector('ul li #home');
      expect(document.getElementById('home')).toBe(headerHome);
    });

    it('highlights the header Catalog link, not the mobile one, when the mobile Catalog link is clicked', () => {
      setWindowPath('/other');
      renderBar();
      fireEvent.click(screen.getByTestId('show-menu-icon'));
      const [headerCatalog, mobileCatalog] = Array.from(document.querySelectorAll('#catalog')) as HTMLElement[];
      fireEvent.click(mobileCatalog);
      expect(lastBorder(headerCatalog)).toBe(ACTIVE);
      expect(lastBorder(mobileCatalog)).toBeUndefined();
    });
  });

  describe('account data parsing', () => {
    it('throws when accountData is malformed JSON', () => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
      expect(() =>
        render(
          <MemoryRouter>
            <IntlProvider locale="en" messages={messages}>
              <ALMNavigationBar {...props} accountJson={{ ...props.accountJson, accountData: '{not json' }} />
            </IntlProvider>
          </MemoryRouter>
        )
      ).toThrow(SyntaxError);
      spy.mockRestore();
    });

    it('falls back to an empty logo/name and shows both when accountData parses to null', () => {
      const { container } = render(
        <MemoryRouter>
          <IntlProvider locale="en" messages={messages}>
            <ALMNavigationBar {...props} accountJson={{ ...props.accountJson, accountData: 'null' }} />
          </IntlProvider>
        </MemoryRouter>
      );
      const logo = container.querySelector('img') as HTMLImageElement;
      expect(logo.getAttribute('src')).toBe('');
      expect(logo.getAttribute('alt')).toBe('');
      expect(container.querySelector('[class*="companyName"]')!.textContent).toBe('');
    });
  });
});
