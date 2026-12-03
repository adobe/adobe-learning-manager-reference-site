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

// setupTests.ts globally mocks this module to prevent module-load-time
// execution of getALMConfig in unrelated test files. Restore the real
// implementation here since this spec targets it directly.
jest.unmock('@contextProviders/CommerceContextProviders');

const mockGetALMConfig = jest.fn(() => ({ usageType: 'aem-sites' }));
jest.mock('@utils/global', () => ({
  getALMConfig: () => mockGetALMConfig(),
}));

jest.mock('@contextProviders/CommerceApolloProvider', () => ({
  __esModule: true,
  default: ({ children }: any) => <div data-testid="commerce-apollo-provider">{children}</div>,
}));

import { render, screen } from '@testing-library/react';
import CommerceContextProviders from '@contextProviders/CommerceContextProviders';

describe('CommerceContextProviders', () => {
  it('renders children directly when usageType is not aem-commerce', () => {
    mockGetALMConfig.mockReturnValue({ usageType: 'aem-sites' });
    render(
      <CommerceContextProviders>
        <div>plain-child</div>
      </CommerceContextProviders>
    );
    expect(screen.getByText('plain-child')).toBeInTheDocument();
    expect(screen.queryByTestId('commerce-apollo-provider')).not.toBeInTheDocument();
  });

  it('lazily loads the Apollo provider when usageType is aem-commerce', async () => {
    mockGetALMConfig.mockReturnValue({ usageType: 'aem-commerce' });
    render(
      <CommerceContextProviders>
        <div>commerce-child</div>
      </CommerceContextProviders>
    );
    expect(await screen.findByTestId('commerce-apollo-provider')).toBeInTheDocument();
    expect(screen.getByText('commerce-child')).toBeInTheDocument();
  });
});
