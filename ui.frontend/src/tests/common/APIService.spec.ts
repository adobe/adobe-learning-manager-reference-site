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
import { CART_DATA, ERROR_ALREADY_ADDED } from '@utils/constants';

const mockGetALMConfig = jest.fn();
const mockGetItemFromStorage = jest.fn();

jest.mock('@utils/global', () => ({
  getALMConfig: () => mockGetALMConfig() ?? {},
  getItemFromStorage: (key: string) => mockGetItemFromStorage(key),
}));

// Keep the adapter modules (which self-register on load) out of this dispatch-only spec.
jest.mock('@utils/jsonAPIAdapter', () => ({ JsonApiParse: jest.fn() }));
jest.mock('@common/ALMCustomHooks', () => ({ __esModule: true, default: {} }));
jest.mock('@common/CommerceCustomHooks', () => ({ __esModule: true, default: {} }));
jest.mock('@common/ESCustomHooks', () => ({ __esModule: true, default: {} }));

// setupTests.ts globally mocks @common/APIService; this spec needs the real singleton.
const APIServiceInstance = jest.requireActual('@common/APIService').default;

const DEFAULT_CART = { redirectionUrl: '', error: [''] };

const buildAdapter = (): Record<string, jest.Mock> => {
  const names = [
    'getTrainings',
    'loadMoreTrainings',
    'getTrainingsForAuthor',
    'loadMore',
    'getTraining',
    'getTrainingInstanceSummary',
    'getRubricAssessment',
    'getEvaluationResult',
    'enrollToTraining',
    'unenrollFromTraining',
    'enrollToPersonalizedPath',
    'deletePersonalizedPath',
    'getFilters',
    'addProductToCart',
    'addProductToCartNative',
    'buyNowNative',
    'getUsersBadges',
    'loadMoreBadges',
    'getAllDiscussions',
    'loadMoreDiscussion',
    'postDiscussion',
    'deleteDiscussion',
    'getCatalogsByIds',
    'fetchCourseInstanceMapping',
    'getCoursePathWidgetTrainings',
    'getCoursePathWidgetRecommendations',
    'getCategoryWidgetData',
    'getSearchFilterList',
    'getExternalLearningSettings',
    'getExternalLearnings',
    'getExternalLearningsByUrl',
    'getExternalLearningById',
    'submitExternalLearning',
    'updateExternalLearning',
    'getUserById',
  ];
  const adapter: Record<string, jest.Mock> = {};
  names.forEach(name => {
    adapter[name] = jest.fn();
    adapter[name].mockResolvedValue(`${name}-result`);
  });
  return adapter;
};

const register = (adapter: Record<string, jest.Mock>) => {
  mockGetALMConfig.mockReturnValue({ usageType: 'aem-sites' });
  APIServiceInstance.registerServiceInstance('aem-sites', adapter as any);
};

describe('APIService', () => {
  beforeEach(() => {
    APIServiceInstance.customHooks = null;
    mockGetALMConfig.mockReturnValue({ usageType: 'aem-sites' });
    mockGetItemFromStorage.mockReturnValue(null);
  });

  describe('registerServiceInstance', () => {
    it('newInstance_startsWithNoAdapter', () => {
      let fresh: any;
      jest.isolateModules(() => {
        fresh = jest.requireActual('@common/APIService').default;
      });

      expect(fresh.customHooks).toBeNull();
    });

    it.each([
      ['aem-sites', 0],
      ['aem-commerce', 1],
      ['aem-es', 2],
    ])('registerServiceInstance_usageType_%s_selectsOnlyMatchingAdapter', (usageType, index) => {
      const adapters = [buildAdapter(), buildAdapter(), buildAdapter()];
      mockGetALMConfig.mockReturnValue({ usageType });

      APIServiceInstance.registerServiceInstance('aem-sites', adapters[0] as any);
      APIServiceInstance.registerServiceInstance('aem-commerce', adapters[1] as any);
      APIServiceInstance.registerServiceInstance('aem-es', adapters[2] as any);

      expect(APIServiceInstance.customHooks).toBe(adapters[index]);
    });

    it('registerServiceInstance_unknownUsageType_leavesCustomHooksNullWithoutThrowing', () => {
      mockGetALMConfig.mockReturnValue({ usageType: 'something-else' });

      expect(() => {
        APIServiceInstance.registerServiceInstance('aem-sites', buildAdapter() as any);
        APIServiceInstance.registerServiceInstance('aem-commerce', buildAdapter() as any);
        APIServiceInstance.registerServiceInstance('aem-es', buildAdapter() as any);
      }).not.toThrow();

      expect(APIServiceInstance.customHooks).toBeNull();
    });

    it('registerServiceInstance_missingUsageType_leavesCustomHooksNull', () => {
      mockGetALMConfig.mockReturnValue({});

      APIServiceInstance.registerServiceInstance('aem-sites', buildAdapter() as any);

      expect(APIServiceInstance.customHooks).toBeNull();
    });

    it('registerServiceInstance_mismatchDoesNotReplaceAlreadyRegisteredAdapter', () => {
      const first = buildAdapter();
      register(first);

      APIServiceInstance.registerServiceInstance('aem-es', buildAdapter() as any);

      expect(APIServiceInstance.customHooks).toBe(first);
    });
  });

  describe('dispatch to the selected adapter', () => {
    const filterState = { f: 1 } as any;
    const params = { p: 1 } as any;
    const training = { id: 'course:1' } as any;
    const widgetFilters = { w: 1 } as any;
    const pagination = { pageLimit: 3 } as any;

    const cases: Array<[string, any[]]> = [
      ['getTrainings', [filterState, '-date', 'text', true]],
      ['loadMoreTrainings', [filterState, '-date', 'text', 'https://more', false]],
      ['getTrainingsForAuthor', ['42', 'user', '-date', 'https://page']],
      ['loadMore', ['https://more']],
      ['getTraining', ['course:1', params]],
      ['getTrainingInstanceSummary', ['course:1', 'inst1']],
      ['getRubricAssessment', ['course:1', 'res1', 'fr']],
      ['getEvaluationResult', ['grade1', 'fr']],
      ['enrollToTraining', [params, { h: 'v' }]],
      ['unenrollFromTraining', ['enr1']],
      ['enrollToPersonalizedPath', ['personalizedPath:1']],
      ['deletePersonalizedPath', ['personalizedPath:1']],
      ['getFilters', []],
      ['getUsersBadges', ['user1', params]],
      ['loadMoreBadges', ['https://badges']],
      ['getAllDiscussions', [params, 'course:1']],
      ['loadMoreDiscussion', ['https://discussions']],
      ['postDiscussion', ['course:1', { text: 'hi' }]],
      ['deleteDiscussion', ['course:1', 'post1']],
      ['getCatalogsByIds', [['c1', 'c2']]],
      ['fetchCourseInstanceMapping', [training, 'inst1']],
      ['getCoursePathWidgetTrainings', [widgetFilters, pagination]],
      ['getCoursePathWidgetRecommendations', [widgetFilters, pagination]],
      ['getCategoryWidgetData', [widgetFilters, pagination]],
      ['getSearchFilterList', ['q', 'skillName', { a: true }]],
      ['getExternalLearningSettings', []],
      ['getExternalLearnings', [params]],
      ['getExternalLearningsByUrl', ['https://ext']],
      ['getExternalLearningById', ['ext1']],
      ['submitExternalLearning', [{ title: 't' }]],
      ['updateExternalLearning', ['ext1', { title: 't' }]],
      ['getUserById', ['user1']],
    ];

    it.each(cases)(
      '%s_delegatesSameArgsToSelectedAdapter_returnsItsResult',
      async (method, args) => {
        const adapter = buildAdapter();
        register(adapter);

        const result = await (APIServiceInstance as any)[method](...args);

        expect(adapter[method]).toHaveBeenCalledTimes(1);
        expect(adapter[method]).toHaveBeenCalledWith(...args);
        expect(result).toBe(`${method}-result`);
        Object.keys(adapter)
          .filter(name => name !== method)
          .forEach(name => expect(adapter[name]).not.toHaveBeenCalled());
      }
    );

    it.each(cases)('%s_noAdapterRegistered_resolvesUndefined', async (method, args) => {
      await expect((APIServiceInstance as any)[method](...args)).resolves.toBeUndefined();
    });

    it('enrollToTraining_noArgs_forwardsEmptyParamsAndHeaders', async () => {
      const adapter = buildAdapter();
      register(adapter);

      await APIServiceInstance.enrollToTraining();

      expect(adapter.enrollToTraining).toHaveBeenCalledWith({}, {});
    });

    it('unenrollFromTraining_noArgs_forwardsEmptyEnrollmentId', async () => {
      const adapter = buildAdapter();
      register(adapter);

      await APIServiceInstance.unenrollFromTraining();

      expect(adapter.unenrollFromTraining).toHaveBeenCalledWith('');
    });

    it('getUsersBadges_noParams_forwardsEmptyParams', async () => {
      const adapter = buildAdapter();
      register(adapter);

      await APIServiceInstance.getUsersBadges('user1');

      expect(adapter.getUsersBadges).toHaveBeenCalledWith('user1', {});
    });

    it('adapterRejects_errorPropagatesToCaller', async () => {
      const adapter = buildAdapter();
      adapter.getTraining.mockRejectedValue(new Error('api down'));
      register(adapter);

      await expect(APIServiceInstance.getTraining('course:1', {})).rejects.toThrow('api down');
    });
  });

  describe('addProductToCart', () => {
    it('addProductToCart_noAdapter_returnsEmptyCartWithErrorTrue', async () => {
      await expect(APIServiceInstance.addProductToCart('sku')).resolves.toEqual({
        items: [],
        totalQuantity: 0,
        error: true,
      });
    });

    it('addProductToCart_withAdapter_delegatesSkuAndReturnsItsResult', async () => {
      const adapter = buildAdapter();
      register(adapter);

      const result = await APIServiceInstance.addProductToCart('sku-1');

      expect(adapter.addProductToCart).toHaveBeenCalledTimes(1);
      expect(adapter.addProductToCart).toHaveBeenCalledWith('sku-1');
      expect(result).toBe('addProductToCart-result');
    });
  });

  describe('addProductToCartNative', () => {
    it('addProductToCartNative_cartAlreadyContainsTraining_returnsAlreadyAddedErrorWithoutCallingAdapter', async () => {
      const adapter = buildAdapter();
      register(adapter);
      mockGetItemFromStorage.mockReturnValue([
        { sku: 'course:999:1' },
        { sku: 'course:123:456' },
      ]);

      const result = await APIServiceInstance.addProductToCartNative('course:123_456');

      expect(mockGetItemFromStorage).toHaveBeenCalledWith(CART_DATA);
      expect(result).toEqual({ redirectionUrl: '', error: [ERROR_ALREADY_ADDED] });
      expect(adapter.addProductToCartNative).not.toHaveBeenCalled();
    });

    it('addProductToCartNative_cartHasOtherTrainings_delegatesToAdapter', async () => {
      const adapter = buildAdapter();
      register(adapter);
      mockGetItemFromStorage.mockReturnValue([{ sku: 'course:999:1' }, { sku: 'course:12:456' }]);

      const result = await APIServiceInstance.addProductToCartNative('course:123_456');

      expect(adapter.addProductToCartNative).toHaveBeenCalledTimes(1);
      expect(adapter.addProductToCartNative).toHaveBeenCalledWith('course:123_456');
      expect(result).toBe('addProductToCartNative-result');
    });

    it('addProductToCartNative_trainingIdWithoutInstanceSuffix_matchesCartLoId', async () => {
      const adapter = buildAdapter();
      register(adapter);
      mockGetItemFromStorage.mockReturnValue([{ sku: 'course:123:456' }]);

      const result = await APIServiceInstance.addProductToCartNative('course:123');

      expect(result).toEqual({ redirectionUrl: '', error: [ERROR_ALREADY_ADDED] });
    });

    it('addProductToCartNative_emptyCart_delegatesToAdapter', async () => {
      const adapter = buildAdapter();
      register(adapter);
      mockGetItemFromStorage.mockReturnValue([]);

      const result = await APIServiceInstance.addProductToCartNative('course:123_456');

      expect(adapter.addProductToCartNative).toHaveBeenCalledWith('course:123_456');
      expect(result).toBe('addProductToCartNative-result');
    });

    it('addProductToCartNative_noCartInStorage_delegatesToAdapter', async () => {
      const adapter = buildAdapter();
      register(adapter);
      mockGetItemFromStorage.mockReturnValue(null);

      await APIServiceInstance.addProductToCartNative('course:123_456');

      expect(adapter.addProductToCartNative).toHaveBeenCalledWith('course:123_456');
    });

    it('addProductToCartNative_noAdapterAndNoCart_returnsDefaultCartValues', async () => {
      await expect(APIServiceInstance.addProductToCartNative('course:123_456')).resolves.toEqual(
        DEFAULT_CART
      );
    });

    it('addProductToCartNative_noAdapterButAlreadyInCart_stillReportsAlreadyAdded', async () => {
      mockGetItemFromStorage.mockReturnValue([{ sku: 'course:123:456' }]);

      await expect(APIServiceInstance.addProductToCartNative('course:123_456')).resolves.toEqual({
        redirectionUrl: '',
        error: [ERROR_ALREADY_ADDED],
      });
    });
  });

  describe('buyNowNative', () => {
    it('buyNowNative_noAdapter_returnsDefaultCartValues', async () => {
      await expect(APIServiceInstance.buyNowNative('course:1_2')).resolves.toEqual(DEFAULT_CART);
    });

    it('buyNowNative_withAdapter_delegatesTrainingIdAndReturnsItsResult', async () => {
      const adapter = buildAdapter();
      register(adapter);

      const result = await APIServiceInstance.buyNowNative('course:1_2');

      expect(adapter.buyNowNative).toHaveBeenCalledTimes(1);
      expect(adapter.buyNowNative).toHaveBeenCalledWith('course:1_2');
      expect(result).toBe('buyNowNative-result');
    });

    it('buyNowNative_doesNotConsultCartStorage', async () => {
      const adapter = buildAdapter();
      register(adapter);
      mockGetItemFromStorage.mockReturnValue([{ sku: 'course:1:2' }]);

      await APIServiceInstance.buyNowNative('course:1_2');

      expect(adapter.buyNowNative).toHaveBeenCalledTimes(1);
    });
  });
});
