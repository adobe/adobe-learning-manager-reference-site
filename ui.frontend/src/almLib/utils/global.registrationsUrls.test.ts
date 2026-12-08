/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://cpcontentsdev.adobe.com/nl/account/70442/catalog"}
 */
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

// getRegistrationsURLs and its helper getQueryParamsFromUrl live in global.ts, which the
// shared setupTests mocks — so we requireActual to exercise the real implementation.
// The jsdom URL above deliberately puts the page on the content CDN so these tests prove
// the profile-scoped URLs are built on the passed-in almDomain (the BL host), not on
// window.location.origin: the content CDN does not serve /eplogin or /accountiplogin.
export {};

const { getRegistrationsURLs } = jest.requireActual('./global');

const ALM_DOMAIN = 'https://learningmanagerstage1.adobe.com';
const CDN_ORIGIN = 'https://cpcontentsdev.adobe.com'; // the page origin (see @jest-environment-options)
const ACCOUNT_CONFIG = {
  EBNLRegistrationProfile: {
    signUpURL: 'https://learningmanagerstage1.adobe.com/eplogin?groupid=21833&accesskey=default',
    signInURL:
      'https://learningmanagerstage1.adobe.com/accounteplogin?epId=21833&accesskey=default',
  },
};

const setQuery = (query: string) => {
  window.history.pushState({}, '', `/nl/account/70442/catalog${query}`);
};

describe('getRegistrationsURLs', () => {
  afterEach(() => setQuery(''));

  it('builds a profile-scoped (groupid) URL on almDomain — not the page CDN origin', () => {
    setQuery('?groupid=20278&accesskey=abc');
    const { signUpURL, signInURL } = getRegistrationsURLs(ACCOUNT_CONFIG, ALM_DOMAIN);
    expect(signUpURL).toBe(`${ALM_DOMAIN}/eplogin?groupid=20278&accesskey=abc`);
    expect(signInURL).toBe(`${ALM_DOMAIN}/accounteplogin?epId=20278&accesskey=abc`);
    // The scoped URL must target almDomain, never window.location.origin (the content CDN).
    expect(signUpURL).not.toContain(CDN_ORIGIN);
    expect(signInURL).not.toContain(CDN_ORIGIN);
  });

  it('builds an IP-scoped (ipId) URL on almDomain for both sign-up and sign-in', () => {
    setQuery('?ipId=20506&accesskey=xyz');
    const { signUpURL, signInURL } = getRegistrationsURLs(ACCOUNT_CONFIG, ALM_DOMAIN);
    expect(signUpURL).toBe(`${ALM_DOMAIN}/accountiplogin?ipId=20506&accesskey=xyz`);
    expect(signInURL).toBe(signUpURL);
    expect(signUpURL).not.toContain(CDN_ORIGIN);
  });

  it('prefers ipId over groupid when both are present', () => {
    setQuery('?ipId=20506&groupid=20278&accesskey=xyz');
    const { signUpURL } = getRegistrationsURLs(ACCOUNT_CONFIG, ALM_DOMAIN);
    expect(signUpURL).toBe(`${ALM_DOMAIN}/accountiplogin?ipId=20506&accesskey=xyz`);
  });

  it('falls back to the account-default stored URLs when no scoping param is present', () => {
    setQuery('');
    const { signUpURL, signInURL } = getRegistrationsURLs(ACCOUNT_CONFIG, ALM_DOMAIN);
    expect(signUpURL).toBe(ACCOUNT_CONFIG.EBNLRegistrationProfile.signUpURL);
    expect(signInURL).toBe(ACCOUNT_CONFIG.EBNLRegistrationProfile.signInURL);
  });
});
