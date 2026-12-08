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
    '../../../../ui.apps/src/main/content/jcr_root/apps/learning/clientlibs/clientlib-site/js/site-base.js'
  ),
  'utf8'
);

const baseConfig = {
  almBaseURL: 'https://learningmanagerstage1.adobe.com',
  almCdnBaseUrl: 'https://cpcontentsdev.adobe.com/public/guest/stage1/api/uuid/70496',
  accountId: '70496',
  trainingOverviewPath: '/content/learning/en/overview.html',
};

function createHost(overrides: Record<string, unknown> = {}) {
  const replace = jest.fn();
  const host = {
    ALM: {} as Record<string, any>,
    fetch: jest.fn(),
    location: {
      href: 'http://localhost:4503/content/learning/en/overview.html/trainingId/course:123/moduleId/99',
      pathname: '/content/learning/en/overview.html/trainingId/course:123/moduleId/99',
      search: '',
      replace,
    },
    history: { replaceState: jest.fn(), state: null },
  };
  const logger = { warn: jest.fn() };
  runInNewContext(script, {
    window: host,
    document: {
      querySelector: () => ({ content: JSON.stringify({ ...baseConfig, ...overrides }) }),
    },
    Granite: {},
    jQuery: jest.fn(),
    URL,
    console: logger,
  });
  return { host, logger, replace };
}

describe('AEM anonymous overview host bridge', () => {
  it.each([true, false])(
    'normalizes raw saved account API settings with contentConsumption=%s without modifying the snapshot',
    contentConsumption => {
      const accountData = JSON.stringify({
        data: {
          id: '70496',
          attributes: {
            nlPublicContentConfig: {
              contentConsumption,
              publicDiscoverability: false,
              searchCrawlers: true,
              aiCrawlers: false,
              contentIndexing: true,
              metaTitle: '',
              metaDescription: 'Public training catalog',
              allowLoMetadata: true,
              autogenerateMetadata: false,
              editMetadata: true,
              disableFingerprint: false,
              allCatalogPublicVisible: false,
            },
            customDomain: 'learning.example.com',
          },
        },
      });
      const { host } = createHost({ accountData });

      expect(host.ALM.getALMConfig().nlPublicContentConfig).toEqual({
        nlContentConsumption: contentConsumption,
        nlPublicDiscoverability: false,
        nlSearchCrawlers: true,
        nlAiCrawlers: false,
        nlContentIndexing: true,
        nlMetaTitle: '',
        nlMetaDescription: 'Public training catalog',
        nlAllowLoMetadata: true,
        nlAutogenerateMetadata: false,
        nlEditMetadata: true,
        nlDisableFingerprint: false,
      });
      expect(host.ALM.getALMConfig().accountData).toBe(accountData);
      expect(host.ALM.getALMConfig().useSyncedAccountData).toBe(true);
      expect(host.ALM.getALMConfig().customDomain).toBe('learning.example.com');
      expect(host.fetch).not.toHaveBeenCalled();
    }
  );

  it.each([true, false])(
    'preserves canonical-only saved settings with nlContentConsumption=%s',
    nlContentConsumption => {
      const settings = {
        nlContentConsumption,
        nlPublicDiscoverability: false,
        nlSearchCrawlers: true,
        nlAiCrawlers: false,
        nlContentIndexing: true,
        nlMetaTitle: '',
        nlMetaDescription: 'Existing public training catalog',
        nlAllowLoMetadata: true,
        nlAutogenerateMetadata: false,
        nlEditMetadata: true,
        nlDisableFingerprint: false,
      };
      const accountData = JSON.stringify({
        data: { attributes: { nlPublicContentConfig: settings } },
      });
      const { host } = createHost({ accountData });

      expect(host.ALM.getALMConfig().nlPublicContentConfig).toEqual(settings);
      expect(host.ALM.getALMConfig().accountData).toBe(accountData);
      expect(host.fetch).not.toHaveBeenCalled();
    }
  );

  it.each([true, false])(
    'preserves canonical permission %s and empty strings in mixed saved settings',
    nlContentConsumption => {
      const { host } = createHost({
        accountData: JSON.stringify({
          data: {
            attributes: {
              nlPublicContentConfig: {
                contentConsumption: !nlContentConsumption,
                nlContentConsumption,
                disableFingerprint: true,
                nlDisableFingerprint: false,
                metaTitle: 'API title',
                nlMetaTitle: '',
                searchCrawlers: false,
                nlContentIndexing: true,
              },
            },
          },
        }),
      });

      expect(host.ALM.getALMConfig().nlPublicContentConfig).toEqual({
        nlContentConsumption,
        nlDisableFingerprint: false,
        nlMetaTitle: '',
        nlSearchCrawlers: false,
        nlContentIndexing: true,
      });
    }
  );

  it('does not replace an invalid canonical permission with a permissive API alias', () => {
    const { host, logger } = createHost({
      accountData: JSON.stringify({
        data: {
          attributes: {
            nlPublicContentConfig: {
              contentConsumption: true,
              nlContentConsumption: null,
              metaTitle: 'Public training',
            },
          },
        },
      }),
    });

    expect(host.ALM.getALMConfig().nlPublicContentConfig).toEqual({
      nlMetaTitle: 'Public training',
    });
    expect(logger.warn).toHaveBeenCalledWith(
      'Invalid saved ALM public-content field: nlContentConsumption'
    );
  });

  it.each([{}, { contentConsumption: 'true' }])(
    'retains valid metadata without granting consumption when permission is missing or invalid: %j',
    permission => {
      const { host } = createHost({
        accountData: JSON.stringify({
          data: {
            attributes: {
              nlPublicContentConfig: {
                ...permission,
                metaTitle: 'Public training',
                metaDescription: '',
                searchCrawlers: false,
                allowLoMetadata: 'true',
              },
            },
          },
        }),
      });

      expect(host.ALM.getALMConfig().nlPublicContentConfig).toEqual({
        nlMetaTitle: 'Public training',
        nlMetaDescription: '',
        nlSearchCrawlers: false,
      });
    }
  );

  it.each([
    {},
    { accountData: JSON.stringify({ data: { id: '70496', attributes: {} } }) },
    {
      accountData: JSON.stringify({
        data: {
          id: '70496',
          attributes: { nlPublicContentConfig: { nlContentConsumption: 'true' } },
        },
      }),
    },
    {
      accountData: JSON.stringify({
        data: {
          attributes: {
            nlPublicContentConfig: { contentConsumption: true, nlContentConsumption: 'true' },
          },
        },
      }),
    },
  ])('does not enable playback for missing or invalid saved account settings: %j', overrides => {
    const { host } = createHost(overrides);

    expect(host.ALM.getALMConfig().nlPublicContentConfig).toBeUndefined();
    expect(host.ALM.getALMConfig().primeApiURL).toBe(
      'https://learningmanagerstage1.adobe.com/primeapi/v2/'
    );
    expect(host.fetch).not.toHaveBeenCalled();
  });

  it('does not break host initialization when a saved account snapshot is malformed', () => {
    const { host, logger } = createHost({ accountData: '{invalid' });

    expect(host.ALM.getALMConfig().nlPublicContentConfig).toBeUndefined();
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(host.fetch).not.toHaveBeenCalled();
  });

  it('preserves the configured custom domain when the synced account omits it', () => {
    const { host } = createHost({
      customDomain: 'learning.example.com',
      accountData: JSON.stringify({
        data: { attributes: { nlPublicContentConfig: { contentConsumption: false } } },
      }),
    });

    expect(host.ALM.getALMConfig().customDomain).toBe('learning.example.com');
  });

  it('navigates a standalone module using AEM suffix parameters', () => {
    const { host } = createHost();
    host.location.search = '?wcmmode=disabled';
    host.ALM.navigateToModulePage('course:123', 'course:123_456_99_0', 'course:123_456');
    expect(host.location).toBe(
      '/content/learning/en/overview.html/trainingId/course:123/trainingInstanceId/course:123_456/moduleId/99?wcmmode=disabled'
    );
  });

  it.each(['learningProgram:10', 'certification:10'])(
    'preserves parent and child instance context for %s',
    parentId => {
      const { host } = createHost();
      host.location.pathname =
        '/content/learning/en/overview.html/trainingId/' +
        parentId +
        '/trainingInstanceId/parent_7';
      host.ALM.navigateToModulePage('course:123', 'course:123_456_99_0', 'course:123_456', parentId);
      expect(host.location).toBe(
        '/content/learning/en/overview.html/trainingId/' +
          parentId +
          '/trainingInstanceId/parent_7/childCourseId/123/childCourseInstanceId/course:123_456/moduleId/99'
      );
    }
  );

  it('updates the module URL without reloading or losing query parameters', () => {
    const { host } = createHost();
    host.location.href += '?wcmmode=disabled';
    host.ALM.updateModuleIdInUrl('course:123_456_100_0');
    expect(host.history.replaceState).toHaveBeenCalledWith(
      null,
      '',
      'http://localhost:4503/content/learning/en/overview.html/trainingId/course:123/moduleId/100?wcmmode=disabled'
    );
  });

  it('replaces the module route with its overview on player close', () => {
    const { host, replace } = createHost();
    host.ALM.navigateToTrainingOverviewPage('course:123', 'course:123_456', 'view=details', {
      replace: true,
    });
    expect(replace).toHaveBeenCalledWith(
      '/content/learning/en/overview.html/trainingId/course:123/trainingInstanceId/course:123_456?view=details'
    );
  });
});
