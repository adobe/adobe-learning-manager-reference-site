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
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { runInNewContext } from 'vm';

const script = readFileSync(
  resolve(
    __dirname,
    '../../../../ui.apps/src/main/content/jcr_root/apps/learning/clientlibs/clientlib-site/js/site-login-impls.js'
  ),
  'utf8'
);

const overviewUrl =
  'http://localhost:4503/content/learning/en/overview.html/trainingId/course:13312308';
const validConfig = {
  almBaseURL: 'https://learningmanagerstage1.adobe.com',
  clientId: 'test-client',
  accountId: '70496',
};

function createLogin(config: Record<string, unknown>, url = overviewUrl) {
  const location = { href: url };
  const host = {
    location,
    ALM: {
      ALMConfig: config,
      isProxyEnabled: () => false,
      isAuthor: () => false,
      loginImpls: undefined as
        | Record<string, { getCpOauthUrl: () => string; handlePrimeLogIn: () => Promise<void>; handleRegister: () => void }>
        | undefined,
    },
  };
  const logger = { error: jest.fn() };
  runInNewContext(script, {
    window: host,
    document: { location, cookie: '' },
    URL,
    URLSearchParams,
    console: logger,
  });
  if (!host.ALM.loginImpls) {
    throw new Error('AEM login implementations were not registered');
  }
  return { login: host.ALM.loginImpls.AlmEsLogin, location, logger };
}

describe('AEM login authorization URL', () => {
  it.each(['almBaseURL', 'clientId', 'accountId'])(
    'rejects missing %s before navigating',
    async missingField => {
      const config: Record<string, unknown> = { ...validConfig };
      delete config[missingField];
      const { login, location, logger } = createLogin(config);
      await expect(login.handlePrimeLogIn()).rejects.toThrow(
        'Cannot start ALM login: base URL, client ID, and account ID are required'
      );
      expect(location.href).toBe(overviewUrl);
      expect(logger.error).toHaveBeenCalled();
    }
  );

  it('rejects empty configuration rather than navigating to a relative undefined URL', () => {
    const { login, location } = createLogin({});
    expect(() => login.getCpOauthUrl()).toThrow();
    expect(location.href).toBe(overviewUrl);
  });

  it('encodes return-URL parameters without duplicating OAuth parameters', () => {
    const returnUrl = overviewUrl + '?state=original&code=old-code&view=details';
    const { login } = createLogin(validConfig, returnUrl);
    const oauthUrl = new URL(login.getCpOauthUrl());
    expect(oauthUrl.origin).toBe(validConfig.almBaseURL);
    expect(oauthUrl.pathname).toBe('/oauth/o/authorize');
    expect(oauthUrl.searchParams.get('account')).toBe('70496');
    expect(oauthUrl.searchParams.get('client_id')).toBe('test-client');
    expect(oauthUrl.searchParams.get('redirect_uri')).toBe(returnUrl);
    expect(oauthUrl.searchParams.getAll('state')).toEqual(['cpState']);
    expect(oauthUrl.searchParams.has('code')).toBe(false);
    expect(oauthUrl.searchParams.get('scope')).toBe('learner:read,learner:write');
    expect(oauthUrl.searchParams.get('response_type')).toBe('CODE');
  });

  it('does not create a double slash for a trailing-slash ALM base URL', () => {
    const { login } = createLogin({ ...validConfig, almBaseURL: validConfig.almBaseURL + '/' });
    expect(new URL(login.getCpOauthUrl()).pathname).toBe('/oauth/o/authorize');
  });

  it('encodes registration return URLs and login URLs as single parameters', () => {
    const returnUrl = overviewUrl + '?action=enroll&catalogs=123';
    const almRegisterUrl = 'https://example.com/register?locale=en-US&source=aem';
    const { login, location } = createLogin({ ...validConfig, almRegisterUrl }, returnUrl);
    login.handleRegister();
    const url = new URL(location.href);
    expect(url.searchParams.get('redirect_uri')).toBe(returnUrl);
    expect(url.searchParams.get('loginUrl')).toBe(almRegisterUrl);
    expect(url.searchParams.get('state')).toBe('esRegisterState');
    expect(url.searchParams.has('account')).toBe(false);
    expect(url.searchParams.has('catalogs')).toBe(false);
    expect(url.searchParams.has('action')).toBe(false);
  });

  it('keeps registration independent of account ID', () => {
    const { login, location } = createLogin({
      almBaseURL: validConfig.almBaseURL,
      clientId: validConfig.clientId,
      almRegisterUrl: 'https://example.com/register',
    });

    login.handleRegister();

    const url = new URL(location.href);
    expect(url.searchParams.get('state')).toBe('esRegisterState');
    expect(url.searchParams.has('account')).toBe(false);
  });

  it.each([
    { ...validConfig, almBaseURL: undefined },
    { ...validConfig, clientId: undefined },
    { ...validConfig, almBaseURL: 'not a URL' },
  ])('does not throw or navigate when registration configuration is invalid', config => {
    const { login, location, logger } = createLogin(config);

    expect(() => login.handleRegister()).not.toThrow();
    expect(location.href).toBe(overviewUrl);
    expect(logger.error).toHaveBeenCalledWith(
      'Unable to start ALM registration',
      expect.anything()
    );
  });
});
