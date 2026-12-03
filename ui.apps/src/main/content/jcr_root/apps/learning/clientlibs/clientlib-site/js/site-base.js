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

window.ALM = window.ALM || {};
window.ALM.ALMConfig = window.ALM.ALMConfig || {};

(function (window, document, Granite, $) {
  "use strict";

  const CONFIG_META_TAG_NAME = "cp-config";
  const COMMERCE_CART_COUNTER_REL = ".alm-header-cart-counter";

  const isAuthor = () => window.ALM.ALMConfig.authorMode == true;

  const normalizeAccountPublicContentConfig = (config) => {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      return;
    }

    const fields = {
      nlContentConsumption: "contentConsumption",
      nlPublicDiscoverability: "publicDiscoverability",
      nlSearchCrawlers: "searchCrawlers",
      nlAiCrawlers: "aiCrawlers",
      nlContentIndexing: "contentIndexing",
      nlMetaTitle: "metaTitle",
      nlMetaDescription: "metaDescription",
      nlAllowLoMetadata: "allowLoMetadata",
      nlAutogenerateMetadata: "autogenerateMetadata",
      nlEditMetadata: "editMetadata",
      nlDisableFingerprint: "disableFingerprint",
    };
    const normalized = {};
    Object.entries(fields).forEach(([target, source]) => {
      const key = Object.prototype.hasOwnProperty.call(config, target) ? target : source;
      const value = config[key];
      const expectedType = source === "metaTitle" || source === "metaDescription"
        ? "string"
        : "boolean";
      if (typeof value === expectedType) {
        normalized[target] = value;
      } else if (value !== undefined) {
        console.warn("Invalid saved ALM public-content field: " + key);
      }
    });
    return Object.keys(normalized).length ? normalized : undefined;
  };

  const setALMConfig = () => {
    const cpConfigElmt = document.querySelector(
      'meta[name="' + CONFIG_META_TAG_NAME + '"]'
    );
    if (cpConfigElmt) {
      window.ALM.ALMConfig = JSON.parse(cpConfigElmt.content);
      const config = window.ALM.ALMConfig;
      config.useSyncedAccountData = true;
      if (config.accountData) {
        try {
          const account = JSON.parse(config.accountData)?.data?.attributes;
          const publicContentConfig = normalizeAccountPublicContentConfig(
            account?.nlPublicContentConfig
          );
          if (publicContentConfig) {
            config.nlPublicContentConfig = publicContentConfig;
          }
          if (account?.customDomain) {
            config.customDomain = account.customDomain;
          }
        } catch {
          console.warn("Saved ALM account configuration is not valid JSON");
        }
      }
      const primeBaseURL = window.ALM.ALMConfig["almBaseURL"];
      
      let primeApiURL = "";

      primeApiURL = `${primeBaseURL}/primeapi/v2/`;

      window.ALM.ALMConfig["primeApiURL"] = primeApiURL;
    }
    window.ALM.ALMConfig["frontendResourcesPath"] = "/etc.clientlibs/learning/clientlibs/clientlib-alm/resources";
  };

  const init = () => {
    setALMConfig();
  };

  const getALMConfig = () => {
    return window.ALM.ALMConfig;
  };

  const navigateToTrainingOverviewPage = (
    trainingId,
    trainingInstanceId = "",
    queryParams = "",
    { replace = false } = {}
  ) => {
    const loType = trainingId?.split(':')[0];
    if (loType === 'jobAid') {
      window.ALM.handleLogIn();
      return;
    }
    let { trainingOverviewPath } = getALMConfig();

    trainingOverviewPath = getUrl(trainingOverviewPath, {
      trainingId: trainingId,
    });
    trainingOverviewPath = trainingInstanceId
      ? getUrl(trainingOverviewPath, { trainingInstanceId: trainingInstanceId })
      : trainingOverviewPath;
    const targetUrl = typeof queryParams === "string" && queryParams
      ? trainingOverviewPath + "?" + queryParams
      : trainingOverviewPath;
    if (replace) {
      window.location.replace(targetUrl);
    } else {
      window.location = targetUrl;
    }
  };

  const getModuleNumericId = moduleId => moduleId.split("_")[2] || moduleId;

  const navigateToModulePage = (trainingId, moduleId, instanceId, parentId) => {
    const pathParams = { trainingId: parentId || trainingId };
    const currentPathParams = window.location.pathname.split("/").filter(Boolean);
    const instanceIndex = currentPathParams.indexOf("trainingInstanceId");
    if (parentId) {
      if (instanceIndex >= 0) {
        pathParams.trainingInstanceId = currentPathParams[instanceIndex + 1];
      }
      pathParams.childCourseId = trainingId.split(":")[1];
      if (instanceId) {
        pathParams.childCourseInstanceId = instanceId;
      }
    } else if (instanceId) {
      pathParams.trainingInstanceId = instanceId;
    }
    pathParams.moduleId = encodeURIComponent(getModuleNumericId(moduleId));
    const query = window.location.search || "";
    window.location = getUrl(getALMConfig().trainingOverviewPath, pathParams) + query;
  };

  const updateModuleIdInUrl = moduleId => {
    const url = new URL(window.location.href);
    url.pathname = url.pathname.replace(
      /\/moduleId\/[^/]+/,
      "/moduleId/" + encodeURIComponent(getModuleNumericId(moduleId))
    );
    window.history.replaceState(window.history.state, "", url.href);
  };

  const navigateToInstancePage = (trainingId) => {
    const loType = trainingId?.split(':')[0];
    if (loType === 'jobAid') {
      window.ALM.handleLogIn();
      return;
    }
    let { instancePath } = getALMConfig();
    window.location = getUrl(instancePath, { trainingId: trainingId });
  };

  const navigateToBoardDetailsPage = (boardId) => {
    let { communityBoardDetailsPath } = getALMConfig();
    window.location = getUrl(communityBoardDetailsPath, { boardId: boardId });
  };

  const navigateToCatalogPage = (queryParams) => {
    let { catalogPath } = getALMConfig();
    if (queryParams) {
      // Handle both string and object formats
      if (typeof queryParams === 'object') {
        // Convert object to query string, filtering out empty values
        const queryString = Object.entries(queryParams)
          .filter(([key, value]) => value !== '' && value !== null && value !== undefined)
          .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
          .join('&');
        if (queryString) {
          catalogPath += '?' + queryString;
        }
      } else {
        // String format - append directly (legacy support)
        catalogPath += queryParams;
      }
    }
    window.location = catalogPath;
  };

  const navigateToCatalogPageForStates = (learnerStates) => {
    let { catalogPath } = getALMConfig();
    let catalogUrl = catalogPath + "?learnerState=" + learnerStates;
    window.location = catalogUrl;
  };

  const navigateToCatalogPageFromCategory = (
    catalogNames,
    skillNames,
    tagNames
  ) => {
    let { catalogPath } = getALMConfig();
    let catalogUrl = catalogPath;

    catalogUrl += "?";
    if (catalogNames)
      catalogUrl += "catalogs=" + encodeURIComponent(catalogNames) + "&";
    if (skillNames)
      catalogUrl += "skillName=" + encodeURIComponent(skillNames) + "&";
    if (tagNames) catalogUrl += "tagName=" + encodeURIComponent(tagNames) + "&";

    catalogUrl = catalogUrl.slice(0, -1);

    window.location = catalogUrl;
  };

  const navigateToExplorePage = () => {
    let { catalogPath } = getALMConfig();
    window.location = catalogPath;
  };

  const navigateToBoardsPage = (skillNames) => {
    let { communityBoardsPath } = getALMConfig();
    let boardsUrl = communityBoardsPath;
    if (skillNames) boardsUrl += "?skill=" + skillNames;
    window.location = boardsUrl;
  };

  const navigateToSocialPage = (postUrl) => {
    let { communityBoardsPath } = getALMConfig();
    let { communityBoardDetailsPath } = getALMConfig();
    let url = communityBoardsPath;
    const boardId = postUrl.split('/')[2];
    if (post) {
      url = getUrl(communityBoardDetailsPath, { boardId: boardId })
    }
    window.location = url;
  };

  const navigateToHomePage = () => {
    let { homePath } = getALMConfig();
    window.location = homePath;
  };

  const navigateToLearningPage = () => {
    let { learningPath } = getALMConfig();
    window.location = learningPath;
  };

  const navigateToCommunityPage = () => {
    let { communityPath } = getALMConfig();
    window.location = communityPath;
  };

  const navigateToSupportPage = () => {
    let { supportPath } = getALMConfig();
    window.location = supportPath;
  };

  const navigateToCommerceSignInPage = () => {
    let { commerceSignInPath } = getALMConfig();
    window.location =
      commerceSignInPath +
      "?redirectPath=" +
      encodeURIComponent(window.location.href);
  };

  const navigateToCommerceCartPage = () => {
    let { commerceCartPath } = getALMConfig();
    window.location = commerceCartPath + "/cart";
  };

  const navigateToProfilePage = () => {
    let { profilePath } = getALMConfig();
    window.location = profilePath;
  };

  const navigateToSignOutPage = () => {
    let { signOutPath } = getALMConfig();
    window.location = signOutPath;
  };

  const getUrl = (urlStr, params) => {
    for (const param in params) {
      urlStr = `${urlStr}/${param}/${params[param]}`;
    }
    return urlStr;
  };

  const updateCart = (counter) => {
    if (counter > 0) {
      let counterElem = $(COMMERCE_CART_COUNTER_REL);
      counterElem.show();
      counterElem.text(counter);
    } else {
      $(COMMERCE_CART_COUNTER_REL).hide();
    }
  };

  const isProxyEnabled = () => {
    const {storeTokenInCookie} = getALMConfig();
    return storeTokenInCookie === "true";
  };

  const isSignOutPage = () =>
    window.location.pathname === window.ALM.getALMConfig().signOutPath;

  const isCommunityPage = () =>
    window.location.pathname === window.ALM.getALMConfig().communityPath;

  const isCommerceSignInPage = () =>
    window.location.pathname === window.ALM.getALMConfig().commerceSignInPath;

  const isLearningPage = () =>
    window.location.pathname === window.ALM.getALMConfig().learningPath;

  const isEmailRedirectPage = () =>
    window.location.pathname === window.ALM.getALMConfig().emailRedirectPath;

  const isBoardsPage = () =>
    window.location.pathname.includes(window.ALM.getALMConfig().communityBoardsPath);

  const isBoardDetailsPage = () =>
    window.location.pathname.includes(window.ALM.getALMConfig().communityBoardDetailsPath);

  const isProfilePage = () =>
    window.location.pathname.includes(window.ALM.getALMConfig().profilePath);

  const isExtensionAllowed = (extension) => {
    return Boolean(extension);
  };
  init();

  window.ALM.getALMConfig = getALMConfig;
  window.ALM.navigateToModulePage = navigateToModulePage;
  window.ALM.updateModuleIdInUrl = updateModuleIdInUrl;
  window.ALM.navigateToTrainingOverviewPage = navigateToTrainingOverviewPage;
  window.ALM.navigateToInstancePage = navigateToInstancePage;
  window.ALM.navigateToCatalogPage = navigateToCatalogPage;
  window.ALM.navigateToExplorePage = navigateToExplorePage;
  window.ALM.navigateToBoardDetailsPage = navigateToBoardDetailsPage;
  window.ALM.navigateToBoardsPage = navigateToBoardsPage;
  window.ALM.navigateToHomePage = navigateToHomePage;
  window.ALM.navigateToLearningPage = navigateToLearningPage;
  window.ALM.navigateToMyLearningPage = navigateToLearningPage;
  window.ALM.navigateToCommunityPage = navigateToCommunityPage;
  window.ALM.navigateToSupportPage = navigateToSupportPage;
  window.ALM.navigateToCommerceSignInPage = navigateToCommerceSignInPage;
  window.ALM.navigateToCommerceCartPage = navigateToCommerceCartPage;
  window.ALM.navigateToProfilePage = navigateToProfilePage;
  window.ALM.navigateToSignOutPage = navigateToSignOutPage;
  window.ALM.navigateToCatalogPageFromCategory =
    navigateToCatalogPageFromCategory;
  window.ALM.navigateToCatalogPageForStates = navigateToCatalogPageForStates;
  window.ALM.navigateToSocial = navigateToSocialPage;
  window.ALM.updateCart = updateCart;
  window.ALM.isProxyEnabled = isProxyEnabled;
  window.ALM.isAuthor = isAuthor;
  window.ALM.isSignOutPage = isSignOutPage;
  window.ALM.isCommerceSignInPage = isCommerceSignInPage;
  window.ALM.isEmailRedirectPage = isEmailRedirectPage;
  window.ALM.isLearningPage = isLearningPage;
  window.ALM.isCommunityPage = isCommunityPage;
  window.ALM.isBoardDetailsPage = isBoardDetailsPage;
  window.ALM.isBoardsPage = isBoardsPage;
  window.ALM.isProfilePage = isProfilePage;
  window.ALM.isExtensionAllowed = isExtensionAllowed;
  
})(window, document, Granite, jQuery);
