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
import { CatalogFilterState } from '../store/reducers/catalog';
import { getRequestObjectForESApi } from '../utils/catalog';
import { FILTER, JOBAID, WIDGET_SOURCE } from '../utils/constants';
import {
  FilterListObject,
  getDefaultFiltersState,
  getESSearchFilterList,
  updateFilterList,
} from '../utils/filters';
import {
  getALMConfig,
  getALMAccount,
  getALMUser,
  getQueryParamsFromUrl,
  isUserLoggedIn,
  redirectToLoginAndAbort,
  setALMAttribute,
} from '../utils/global';
import { parseESResponse } from '../utils/jsonAPIAdapter';
import { QueryParams, RestAdapter } from '../utils/restAdapter';
import AkamaiCustomHooksInstance from './AkamaiCustomHooks';
import { default as ALMCustomHooksInstance, DEFAULT_PAGE_LIMIT } from './ALMCustomHooks';
import APIServiceInstance from './APIService';
import ICustomHooks from './ICustomHooks';
import {
  PrimeCatalog,
  PrimeUserBadge,
  PrimeLearningObject,
  PaginationParams,
  WidgetTrainingFilters,
  CategoryWidgetFilters,
  WidgetRecommendationFilters,
} from '../models';
import { defaultCartValues } from '../utils/lo-utils';

const headers = {
  'Content-Type': 'application/json',
};
class ESCustomHooks implements ICustomHooks {
  almConfig = getALMConfig();
  primeCdnTrainingBaseEndpoint = this.almConfig.primeCdnTrainingBaseEndpoint;
  esBaseUrl = this.almConfig.esBaseUrl;
  almCdnBaseUrl = this.almConfig.almCdnBaseUrl;
  private publicCatalogCache = new Map<string, Promise<PrimeCatalog[]>>();

  setConfigUrls(): void {
    this.publicCatalogCache.clear();
    this.almConfig = getALMConfig();
    this.primeCdnTrainingBaseEndpoint = this.almConfig.primeCdnTrainingBaseEndpoint;
    this.esBaseUrl = this.almConfig.esBaseUrl;
    this.almCdnBaseUrl = this.almConfig.almCdnBaseUrl;
  }

  private async getAnonymousAccount() {
    return getALMConfig().useSyncedAccountData
      ? getALMAccount()
      : (await getALMUser())?.user?.account;
  }

  private async getPublicCatalogs(catalogIds?: string[]): Promise<PrimeCatalog[]> {
    if (!this.esBaseUrl) {
      this.setConfigUrls();
    }
    const ids = catalogIds?.map(id => id.replace(/^catalog:/, '').trim()).filter(Boolean);
    if (catalogIds && !ids?.length) return [];
    const key = JSON.stringify([this.esBaseUrl, getALMConfig().locale, ids?.slice().sort()]);
    let request = this.publicCatalogCache.get(key);
    if (!request) {
      request = (async () => {
        const catalogs: PrimeCatalog[] = [];
        const pageLimit = 100;
        const maxPages = 50;
        for (let page = 0; page < maxPages; page++) {
          const sourceIds = ids?.slice(page * pageLimit, (page + 1) * pageLimit);
          const response = await this.getCategoryWidgetData(
            { source: WIDGET_SOURCE.CATALOG_SOURCE, sourceIds },
            { page, pageLimit }
          );
          catalogs.push(
            ...response.categories
              .map(item => ({ ...item, id: String(item.id).replace(/^catalog:/, '') }))
              .filter(item => !ids || ids.includes(item.id))
          );
          if (ids ? (page + 1) * pageLimit >= ids.length : !response.next) return catalogs;
        }
        console.warn('Public catalog lookup truncated at', maxPages * pageLimit);
        return catalogs;
      })().catch(error => {
        this.publicCatalogCache.delete(key);
        throw error;
      });
      this.publicCatalogCache.set(key, request);
    }
    return request;
  }

  private async getSelectedPublicCatalogs(values: string | string[]): Promise<PrimeCatalog[]> {
    if (!values.length) return [];
    const ids = (typeof values === 'string' ? values.split(',') : values).map(value =>
      value.trim()
    );
    if (getALMConfig().useSyncedAccountData && ids.every(id => /^(?:catalog:)?\d+$/.test(id))) {
      return this.getPublicCatalogs(ids);
    }
    const catalogs = await this.getPublicCatalogs();
    const selections =
      typeof values === 'string'
        ? catalogs.some(catalog => catalog.name === values.trim())
          ? [values.trim()]
          : ids
        : ids;
    return catalogs.filter(catalog =>
      selections.some(
        value => catalog.id === value.replace(/^catalog:/, '') || catalog.name === value
      )
    );
  }

  async getTrainings(
    filterState: CatalogFilterState,
    sort: string,
    searchText: string = '',
    autoCorrectMode: boolean
  ) {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getTrainings(filterState, sort, searchText, autoCorrectMode);
    }
    const account = await this.getAnonymousAccount();
    const requestObject = getRequestObjectForESApi(
      filterState,
      sort,
      searchText,
      account?.prlCriteria
    );
    if (filterState.catalogs) {
      const catalogs = await this.getSelectedPublicCatalogs(filterState.catalogs);
      const names = catalogs.map(c => c.name).filter(name => name?.trim());
      if (!names.length) return { trainings: [], next: '', meta: { formalCount: 0 } };
      requestObject.filters.terms.catalogNames = names;
    }
    //below if needed for alm-non-logged-in
    if (!this.esBaseUrl) {
      this.almConfig = getALMConfig();
      this.primeCdnTrainingBaseEndpoint = this.almConfig.primeCdnTrainingBaseEndpoint;
      this.esBaseUrl = this.almConfig.esBaseUrl;
      this.almCdnBaseUrl = this.almConfig.almCdnBaseUrl;
    }

    let response: any = await RestAdapter.post({
      url: `${this.esBaseUrl}/search?size=${DEFAULT_PAGE_LIMIT}`,
      method: 'POST',
      headers,
      body: JSON.stringify(requestObject),
    });
    response = JSON.parse(response);
    const results = parseESResponse(response.results);
    return {
      trainings: results || [],
      next: response.next || '',
      meta: {
        formalCount: response?.count,
      },
    };
  }

  async loadMoreTrainings(
    filterState: CatalogFilterState,
    sort: string,
    searchText: string = '',
    url: string,
    autoCorrectMode: boolean
  ) {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.loadMoreTrainings(
        filterState,
        sort,
        searchText,
        url,
        autoCorrectMode
      );
    }
    const account = await this.getAnonymousAccount();
    const requestObject = getRequestObjectForESApi(
      filterState,
      sort,
      searchText,
      account?.prlCriteria
    );
    if (filterState.catalogs) {
      const catalogs = await this.getSelectedPublicCatalogs(filterState.catalogs);
      const names = catalogs.map(c => c.name).filter(name => name?.trim());
      if (!names.length) return { learningObjectList: [], links: { next: '' } };
      requestObject.filters.terms.catalogNames = names;
    }
    let response: any = await RestAdapter.post({
      url,
      method: 'POST',
      headers,
      body: JSON.stringify(requestObject),
    });
    response = JSON.parse(response);
    const results = parseESResponse(response.results);

    return {
      learningObjectList: results || [],
      links: {
        next: response.next || '',
      },
    };
  }
  async loadMore(url: string) {
    if (redirectToLoginAndAbort()) {
      return;
    }
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.loadMore(url);
    }
  }

  async getTraining(id: string, params: QueryParams = {} as QueryParams) {
    return AkamaiCustomHooksInstance.getTraining(id, params);
  }

  async getTrainingsForAuthor(authorId: string, authorType: string, sort: string, url?: string) {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getTrainingsForAuthor(authorId, authorType, sort, url);
    }
  }
  async getTrainingInstanceSummary(trainingId: string, instanceId: string) {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getTrainingInstanceSummary(trainingId, instanceId);
    }
    return null;
  }
  async getRubricAssessment(loId: string, loResourceId: string, locale?: string) {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getRubricAssessment(loId, loResourceId, locale);
    }
    return null;
  }
  async getEvaluationResult(loResourceGradeId: string, locale?: string) {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getEvaluationResult(loResourceGradeId, locale);
    }
    return null;
  }
  async enrollToTraining(params: QueryParams = {}, headers: Record<string, string> = {}) {
    if (redirectToLoginAndAbort()) {
      return;
    }
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.enrollToTraining(params, headers);
    }
  }
  async unenrollFromTraining(enrollmentId: string) {
    if (redirectToLoginAndAbort()) {
      return;
    }
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.unenrollFromTraining(enrollmentId);
    }
  }

  async enrollToPersonalizedPath(id: string) {
    if (redirectToLoginAndAbort()) {
      return;
    }
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.enrollToPersonalizedPath(id);
    }
  }

  async deletePersonalizedPath(id: string) {
    if (redirectToLoginAndAbort()) {
      return;
    }
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.deletePersonalizedPath(id);
    }
  }

  async getFilters() {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getFilters();
    }
    const queryParams = getQueryParamsFromUrl();
    const esBaseUrl = getALMConfig().esBaseUrl;
    const response = await RestAdapter.get({
      url: `${esBaseUrl}/filterableData`,
    });
    const data = JSON.parse(response as string);
    if (data) {
      const { terms } = data;
      //generating the skill name list
      let skillsList = terms?.loSkillNames?.map((item: string) => ({
        value: item,
        label: item,
        checked: false,
      }));
      skillsList = updateFilterList(skillsList, queryParams, 'skillName');

      //generating the Taglist
      let tagsList = terms?.tags?.map((item: string) => ({
        value: item,
        label: item,
        checked: false,
      }));
      tagsList = updateFilterList(tagsList, queryParams, 'tagName');

      let citiesList = terms?.cities?.map((item: string) => ({
        value: item,
        label: item,
        checked: false,
      }));
      citiesList = updateFilterList(citiesList, queryParams, 'cities');

      const availableCatalogNames = new Set<string>(terms?.catalogNames || []);
      const catalogs = availableCatalogNames.size
        ? await this.getPublicCatalogs().catch(error => {
            console.error('Unable to load public catalogs for filters', error);
            return [];
          })
        : [];
      const useCatalogIds = getALMConfig().useSyncedAccountData;
      let catalogList: any[] = catalogs
        .filter(item => availableCatalogNames.has(item.name))
        .map(item => ({
          value: useCatalogIds ? item.id : item.name,
          label: item.name,
          id: item.id,
          name: item.name,
          checked: false,
        }));
      catalogList = updateFilterList(catalogList, queryParams, 'catalogs');
      if (queryParams.catalogs) {
        const selected = catalogList.some(item => item.name === queryParams.catalogs.trim())
          ? [queryParams.catalogs.trim()]
          : queryParams.catalogs.split(',').map(value => value.trim());
        catalogList = catalogList.map(item => ({
          ...item,
          checked: selected.some(
            value => item.id === value.replace(/^catalog:/, '').trim() || item.name === value
          ),
        }));
      }

      //generating the products list
      let productsList: any[] = terms.recommendationProductNames?.map((item: string) => ({
        value: item,
        label: item,
        checked: false,
      }));
      productsList = updateFilterList(productsList, queryParams, 'products');

      //generating the roles list
      let rolesList: any[] = terms.recommendationRoleNames?.map((item: string) => ({
        value: item,
        label: item,
        checked: false,
      }));
      rolesList = updateFilterList(rolesList, queryParams, 'roles');

      let recommendationLevels =
        terms.recommendationRoleLevels || terms.recommendationProductLevels;
      let levelsList: any[] = recommendationLevels?.map((item: string) => ({
        value: item,
        label: item,
        checked: false,
      }));
      levelsList = updateFilterList(levelsList, queryParams, 'levels');

      // Store filter data for guest mode client-side search
      setALMAttribute(FILTER.SKILL_NAME, terms?.loSkillNames || []);
      setALMAttribute(FILTER.TAG_NAME, terms?.tags || []);
      setALMAttribute(FILTER.CATALOGS, catalogList || []);
      setALMAttribute(FILTER.CITIES, terms?.cities || []);
      if (terms?.recommendationProductNames) {
        setALMAttribute(FILTER.PRODUCTS, terms.recommendationProductNames || []);
      }
      if (terms?.recommendationRoleNames) {
        setALMAttribute(FILTER.ROLES, terms.recommendationRoleNames || []);
      }
      if (terms?.recommendationLevels) {
        setALMAttribute(FILTER.LEVELS, terms.recommendationLevels || []);
      }

      const defaultFiltersState: any = getDefaultFiltersState();

      return {
        ...defaultFiltersState,
        skillName: {
          ...defaultFiltersState.skillName,
          list: skillsList,
        },
        tagName: {
          ...defaultFiltersState.tagName,
          list: tagsList,
        },
        catalogs: {
          ...defaultFiltersState.catalogs,
          list: catalogList,
        },
        cities: {
          ...defaultFiltersState.cities,
          list: citiesList,
        },
        ...(productsList && {
          products: {
            ...defaultFiltersState.products,
            list: productsList,
          },
        }),
        ...(rolesList && {
          roles: {
            ...defaultFiltersState.roles,
            list: rolesList,
          },
        }),
        ...(levelsList && {
          levels: {
            ...defaultFiltersState.levels,
            list: levelsList,
          },
        }),
      };
    }
  }
  async addProductToCart(sku: string) {
    const defaultCartValues = { items: [], totalQuantity: 0, error: null };
    return { ...defaultCartValues, error: true };
  }
  async addProductToCartNative(
    trainingId: string
  ): Promise<{ redirectionUrl: string; error: Array<string> }> {
    return { ...defaultCartValues };
  }
  async buyNowNative(
    trainingId: string
  ): Promise<{ redirectionUrl: string; error: Array<string> }> {
    return { ...defaultCartValues };
  }
  async getUsersBadges(
    userId: string,
    params: QueryParams
  ): Promise<
    | {
        badgeList: PrimeUserBadge[];
        links: { next: any };
      }
    | undefined
  > {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getUsersBadges(userId, params);
    }
    return;
  }
  async loadMoreBadges(url: string) {
    if (redirectToLoginAndAbort()) {
      return;
    }
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.loadMoreBadges(url);
    }
  }
  async getAllDiscussions(params: QueryParams, trainingId: string) {
    if (redirectToLoginAndAbort()) {
      return;
    }
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getAllDiscussions(params, trainingId);
    }
  }
  async loadMoreDiscussion(url: string) {
    if (redirectToLoginAndAbort()) {
      return;
    }
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.loadMoreDiscussion(url);
    }
  }
  async postDiscussion(trainingId: string, body: Object) {
    if (redirectToLoginAndAbort()) {
      return;
    }
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.postDiscussion(trainingId, body);
    }
  }
  async deleteDiscussion(loId: string, discussionPostId: string) {
    if (redirectToLoginAndAbort()) {
      return;
    }
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.deleteDiscussion(loId, discussionPostId);
    }
  }
  async getCatalogsByIds(catalogIds: string[]): Promise<PrimeCatalog[] | null> {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getCatalogsByIds(catalogIds);
    }
    const catalogs = await this.getSelectedPublicCatalogs(catalogIds);
    return catalogIds.flatMap(id => {
      const catalog = catalogs.find(
        c => c.id === id.trim().replace(/^catalog:/, '') || c.name === id.trim()
      );
      return catalog ? [{ ...catalog, id }] : [];
    });
  }
  async fetchCourseInstanceMapping(training: PrimeLearningObject, trainingInstanceId: string) {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.fetchCourseInstanceMapping(training, trainingInstanceId);
    }
    return;
  }

  async getCoursePathWidgetTrainings(filters: WidgetTrainingFilters, pagination: PaginationParams) {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getCoursePathWidgetTrainings(filters, pagination);
    }

    const { loIds, source, sourceDetails: configuredSourceDetails, loTypes } = filters;
    const sourceItems = (
      Array.isArray(configuredSourceDetails) ? configuredSourceDetails : [configuredSourceDetails]
    )
      .filter(Boolean)
      .map(item =>
        typeof item === 'string'
          ? source === WIDGET_SOURCE.CATALOG_SOURCE
            ? { id: item }
            : { name: item }
          : item
      );
    const sourceNames = sourceItems.map(item => item?.name).filter(name => name?.trim());
    const { page = 0, pageLimit } = pagination;

    if (!this.esBaseUrl) {
      this.setConfigUrls();
    }

    // Build ES query request object
    const requestObject: any = {
      query: '',
      lang: [this.almConfig.locale || 'en-US'],
      filters: {
        terms: {},
        range: {},
      },
    };

    // Build filters - loIds takes precedence
    if (loIds && loIds.length > 0) {
      requestObject.filters.terms.loId = loIds;
    } else {
      // Apply source-based filtering when loIds is not provided
      if (source === WIDGET_SOURCE.PRODUCT_SOURCE || source === WIDGET_SOURCE.ROLE_SOURCE) {
        if (!sourceNames.length || sourceNames.length !== sourceItems.length) {
          throw new Error('No product or role name configured for the courses and paths strip');
        }
        const key =
          source === WIDGET_SOURCE.PRODUCT_SOURCE
            ? 'recommendationProductNames'
            : 'recommendationRoleNames';
        requestObject.filters.terms[key] = sourceNames;
      } else if (source === WIDGET_SOURCE.CATALOG_SOURCE) {
        if (!sourceItems.length) {
          throw new Error('No catalog name or ID configured for the courses and paths strip');
        }
        const ids: string[] = [];
        for (const item of sourceItems) {
          if (!item?.id && item?.name?.trim()) continue;
          const itemIds = item?.id ? ([] as string[]).concat(item.id) : [];
          if (!itemIds.length || itemIds.some(id => !id.replace(/^catalog:/, '').trim())) {
            throw new Error('No catalog name or ID configured for the courses and paths strip');
          }
          ids.push(...itemIds);
        }
        const catalogs = ids.length ? await this.getPublicCatalogs(ids) : [];
        const names = [
          ...sourceItems.filter(item => !item?.id).map(item => item?.name),
          ...catalogs.map(c => c.name),
        ].filter(name => name?.trim());
        if (!names.length) return { trainings: [], next: '', meta: {} };
        requestObject.filters.terms.catalogNames = names;
      } else if (source === WIDGET_SOURCE.SKILL_SOURCE) {
        if (!sourceNames.length || sourceNames.length !== sourceItems.length) {
          throw new Error('No skill name configured for the courses and paths strip');
        }
        requestObject.filters.terms.loSkillNames = sourceNames;
      }
    }

    if (loTypes && loTypes.length > 0) {
      requestObject.filters.terms.loType = loTypes;
    }

    const response: any = await RestAdapter.post({
      url: `${this.esBaseUrl}/search?page=${loIds?.length ? 0 : page}&size=${pageLimit}`,
      method: 'POST',
      headers,
      body: JSON.stringify(requestObject),
    });

    const parsedResponse = JSON.parse(response);
    const results = parseESResponse(parsedResponse.results);

    return {
      trainings: results || [],
      next: parsedResponse.next || '',
      meta: {},
    };
  }

  async getCoursePathWidgetRecommendations(
    filters: WidgetRecommendationFilters,
    pagination: PaginationParams
  ) {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getCoursePathWidgetRecommendations(filters, pagination);
    }
    return null;
  }

  async getCategoryWidgetData(filters: CategoryWidgetFilters, pagination: PaginationParams) {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getCategoryWidgetData(filters, pagination);
    }

    const { sourceIds, source } = filters;
    const { pageLimit, page } = pagination;

    if (!this.esBaseUrl) {
      this.setConfigUrls();
    }

    try {
      const requestedSize = pageLimit ?? DEFAULT_PAGE_LIMIT;
      const requestBody: any = {
        lang: this.almConfig.locale || 'en-US',
        size: requestedSize,
        page: sourceIds?.length ? 0 : (page ?? 0),
      };

      // Set the appropriate flag based on source
      if (source === WIDGET_SOURCE.CATALOG_SOURCE) {
        requestBody.includeCatalogInfo = true;
      } else if (source === WIDGET_SOURCE.PRODUCT_SOURCE) {
        requestBody.includeRecommendationProducts = true;
      } else if (source === WIDGET_SOURCE.ROLE_SOURCE) {
        requestBody.includeRecommendationRoles = true;
      }

      if (sourceIds && sourceIds.length > 0) {
        if (source === WIDGET_SOURCE.CATALOG_SOURCE) {
          requestBody.catalogIds = sourceIds.map(
            (id: string) => `catalog:${id.replace(/^catalog:/, '')}`
          );
        } else if (source === WIDGET_SOURCE.PRODUCT_SOURCE) {
          requestBody.productIds = sourceIds.map((id: string) => `recommendationProduct:${id}`);
        } else if (source === WIDGET_SOURCE.ROLE_SOURCE) {
          requestBody.roleIds = sourceIds.map((id: string) => `recommendationRole:${id}`);
        }
      }

      // Fetch filterable data with POST request
      const response = await RestAdapter.post({
        url: `${this.esBaseUrl}/categories`,
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      const data = JSON.parse(response as string);

      let allItems: any[] = [];

      // Determine which array to use based on source
      if (source === WIDGET_SOURCE.CATALOG_SOURCE) {
        allItems = data.catalogInfo || [];
      } else if (source === WIDGET_SOURCE.PRODUCT_SOURCE) {
        allItems = data.recommendationProducts || [];
      } else if (source === WIDGET_SOURCE.ROLE_SOURCE) {
        allItems = data.recommendationRoles || [];
      }

      // Transform to minimal structure matching widget expectations
      const categories = allItems.map(item => ({
        ...item,
        ...(item.contentImageUrl && { imageUrl: item.contentImageUrl }),
      })) as any[];

      return {
        categories,
        next: categories.length >= requestedSize ? 'has_more' : '',
        meta: {},
      };
    } catch (error) {
      console.error('Error fetching category data from ES:', error);
      throw error;
    }
  }

  async getSearchFilterList(
    query: string,
    type: string,
    selectedItemsFromStore: { [key: string]: boolean }
  ): Promise<FilterListObject[]> {
    if (isUserLoggedIn()) {
      return ALMCustomHooksInstance.getSearchFilterList(query, type, selectedItemsFromStore);
    }
    if (type === FILTER.CATALOGS) {
      const catalogs = await this.getPublicCatalogs().catch(error => {
        console.error('Unable to search public catalogs', error);
        return [];
      });
      const useCatalogIds = getALMConfig().useSyncedAccountData;
      return catalogs
        .filter(catalog => catalog.name?.toLowerCase().includes(query.toLowerCase()))
        .map(catalog => ({
          value: useCatalogIds ? catalog.id : catalog.name,
          label: catalog.name,
          checked: !!(selectedItemsFromStore[catalog.id] || selectedItemsFromStore[catalog.name]),
        }));
    }
    return await getESSearchFilterList(query, type, selectedItemsFromStore);
  }

  async getExternalLearningSettings() {
    return ALMCustomHooksInstance.getExternalLearningSettings();
  }

  async getExternalLearnings(params: QueryParams) {
    return ALMCustomHooksInstance.getExternalLearnings(params);
  }

  async getExternalLearningsByUrl(url: string) {
    return ALMCustomHooksInstance.getExternalLearningsByUrl(url);
  }

  async getExternalLearningById(id: string) {
    return ALMCustomHooksInstance.getExternalLearningById(id);
  }

  async submitExternalLearning(payload: object) {
    return ALMCustomHooksInstance.submitExternalLearning(payload);
  }

  async updateExternalLearning(id: string, payload: object) {
    return ALMCustomHooksInstance.updateExternalLearning(id, payload);
  }

  async getUserById(userId: string) {
    return ALMCustomHooksInstance.getUserById(userId);
  }
}

const ESCustomHooksInstance = new ESCustomHooks();

APIServiceInstance.registerServiceInstance('aem-es', ESCustomHooksInstance);
export default ESCustomHooksInstance;
