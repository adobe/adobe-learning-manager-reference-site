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

const mockHandleLogOut = jest.fn();
const mockRedirectToLoginAndAbort = jest.fn();
const mockGetCommerceToken = jest.fn(() => 'test-token');
const mockGetCommerceStoreName = jest.fn(() => 'test-store');

// Plain (non-jest.fn) wrappers here — jest.config's resetMocks would otherwise
// strip these implementations before each test, since the module factory only
// runs once at import time.
jest.mock('@utils/global', () => ({
  getALMConfig: () => ({
    graphqlProxyPath: '/graphql-proxy',
    commerceURL: 'https://commerce.test.com',
  }),
  getALMObject: () => ({
    handleLogOut: mockHandleLogOut,
  }),
  getCommerceToken: () => mockGetCommerceToken(),
  getCommerceStoreName: () => mockGetCommerceStoreName(),
  redirectToLoginAndAbort: (...args: any[]) => mockRedirectToLoginAndAbort(...args),
}));

jest.mock('@apollo/client', () => ({
  ApolloClient: jest.fn().mockImplementation((config: any) => ({ __config: config })),
  ApolloProvider: ({ children }: any) => children,
  createHttpLink: jest.fn((opts: any) => ({ __httpLink: opts })),
  InMemoryCache: jest.fn().mockImplementation(() => ({})),
}));

jest.mock('@apollo/client/link/context', () => ({
  setContext: jest.fn((fn: any) => ({
    concat: jest.fn(() => 'link-with-auth'),
    __fn: fn,
  })),
}));

jest.mock('@apollo/client/link/error', () => ({
  onError: jest.fn((fn: any) => ({
    concat: jest.fn(() => 'link-with-error-control'),
    __fn: fn,
  })),
}));

import { render, screen } from '@testing-library/react';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { createHttpLink } from '@apollo/client';
import CommerceApolloProvider from '@contextProviders/CommerceApolloProvider';

// Captured once, right after module load (before resetMocks clears mock.calls
// ahead of each test) — the underlying function references stay valid.
const contextFn = (setContext as jest.Mock).mock.calls[0][0];
const errorFn = (onError as jest.Mock).mock.calls[0][0];
const httpLinkOptions = (createHttpLink as jest.Mock).mock.calls[0][0];
const getContextFn = () => contextFn;
const getErrorFn = () => errorFn;

describe('CommerceApolloProvider', () => {
  afterEach(() => {
    mockHandleLogOut.mockClear();
    mockRedirectToLoginAndAbort.mockClear();
  });

  it('renders children through the Apollo provider', () => {
    render(
      <CommerceApolloProvider>
        <div>commerce-child</div>
      </CommerceApolloProvider>
    );
    expect(screen.getByText('commerce-child')).toBeInTheDocument();
  });

  it('attaches a bearer token and the resolved store to request headers', () => {
    mockGetCommerceToken.mockReturnValueOnce('abc123');
    mockGetCommerceStoreName.mockReturnValueOnce('my-store');
    const result = getContextFn()(null, { headers: { existing: 'header' } });
    expect(result.headers).toEqual({
      existing: 'header',
      authorization: 'Bearer abc123',
      store: 'my-store',
    });
  });

  it('falls back to an empty token and default store when neither is available', () => {
    mockGetCommerceToken.mockReturnValueOnce('');
    mockGetCommerceStoreName.mockReturnValueOnce('');
    const result = getContextFn()(null, { headers: {} });
    expect(result.headers.authorization).toBe('');
    expect(result.headers.store).toBe('default');
  });

  it('logs the user out and redirects when a graphql-authorization error occurs', () => {
    getErrorFn()({
      graphQLErrors: [{ extensions: { category: 'graphql-authorization' } }],
      networkError: undefined,
    });
    expect(mockHandleLogOut).toHaveBeenCalled();
    expect(mockRedirectToLoginAndAbort).toHaveBeenCalledWith(true);
  });

  it('uses graphqlProxyPath as the http link uri when configured, ahead of commerceURL', () => {
    expect(httpLinkOptions).toEqual({ uri: '/graphql-proxy' });
  });

  it('tolerates a graphQL error that has no extensions', () => {
    expect(() =>
      getErrorFn()({ graphQLErrors: [{ message: 'boom' }], networkError: undefined })
    ).not.toThrow();
    expect(mockHandleLogOut).not.toHaveBeenCalled();
    expect(mockRedirectToLoginAndAbort).not.toHaveBeenCalled();
  });

  it('handles a mix of error shapes, acting only on the authorization one', () => {
    getErrorFn()({
      graphQLErrors: [{ message: 'no ext' }, { extensions: { category: 'graphql-authorization' } }],
      networkError: undefined,
    });
    expect(mockHandleLogOut).toHaveBeenCalledTimes(1);
    expect(mockRedirectToLoginAndAbort).toHaveBeenCalledTimes(1);
  });

  it('ignores graphQL errors that are not authorization failures', () => {
    getErrorFn()({
      graphQLErrors: [{ extensions: { category: 'validation' } }],
      networkError: undefined,
    });
    expect(mockHandleLogOut).not.toHaveBeenCalled();
    expect(mockRedirectToLoginAndAbort).not.toHaveBeenCalled();
  });

  it('logs network errors to the console', () => {
    const consoleSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const networkError = new Error('network down');
    getErrorFn()({ graphQLErrors: undefined, networkError });
    expect(consoleSpy).toHaveBeenCalledWith(' [Network error]:', networkError);
    consoleSpy.mockRestore();
  });

  it('does nothing when there are neither graphQL nor network errors', () => {
    expect(() =>
      getErrorFn()({ graphQLErrors: undefined, networkError: undefined })
    ).not.toThrow();
  });

  it('falls back to commerceURL when graphqlProxyPath is not configured', () => {
    // uri is computed once at CommerceApolloProvider's module-load time, so exercising
    // the fallback requires a fresh module registry (jest.resetModules) with
    // getALMConfig already re-mocked (via doMock, which — unlike jest.mock — is not
    // hoisted, so it takes effect only for requires made after this point) to return
    // no graphqlProxyPath before the re-require.
    jest.doMock('@utils/global', () => ({
      getALMConfig: () => ({
        graphqlProxyPath: undefined,
        commerceURL: 'https://fallback-commerce.test.com',
      }),
      getALMObject: () => ({ handleLogOut: jest.fn() }),
      getCommerceToken: () => '',
      getCommerceStoreName: () => '',
      redirectToLoginAndAbort: jest.fn(),
    }));

    jest.resetModules();
    const apolloClientModule = require('@apollo/client');
    require('@contextProviders/CommerceApolloProvider');

    expect(apolloClientModule.createHttpLink).toHaveBeenCalledWith({
      uri: 'https://fallback-commerce.test.com',
    });
  });
});
