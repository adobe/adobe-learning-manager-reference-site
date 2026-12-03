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
jest.mock('../App', () => ({
  __esModule: true,
  default: () => <div data-testid="application">Browsing</div>,
}));
jest.mock('../i18n/i18n', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('@utils/global', () => ({
  init: jest.fn(),
}));

import ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import loadLocaleData from '../i18n/i18n';
import { init } from '@utils/global';
import '../index';

const initializeFrontend = window.onload!;
window.onload = null;

describe('AEM frontend initialization', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    jest.spyOn(ReactDOM, 'render');
    (loadLocaleData as jest.Mock).mockResolvedValue({ locale: 'en-US', messages: {} });
  });

  afterEach(() => {
    const root = document.getElementById('root');
    if (root) {
      ReactDOM.unmountComponentAtNode(root);
    }
    jest.restoreAllMocks();
  });

  it('waits for account initialization before rendering and preserves existing page content', async () => {
    const existing = document.createElement('main');
    document.body.appendChild(existing);
    let resolveInit!: () => void;
    (init as jest.Mock).mockImplementation(
      () => new Promise<void>(resolve => { resolveInit = resolve; })
    );

    await act(async () => {
      const initialization = initializeFrontend.call(window, new Event('load'));
      await Promise.resolve();
      expect(ReactDOM.render).not.toHaveBeenCalled();
      resolveInit();
      await initialization;
    });

    expect(document.body.firstElementChild).toBe(existing);
    expect(document.body.lastElementChild?.id).toBe('root');
    expect(document.querySelector('[data-testid="application"]')).not.toBeNull();
  });
});
