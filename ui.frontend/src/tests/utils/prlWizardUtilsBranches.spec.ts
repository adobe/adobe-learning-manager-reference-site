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
import {
  isNextButtonEnable,
  getIsRolesEnabled,
  getIsProductsEnabled,
  checkIfWeCanShowPRLWizard,
  getProductsData,
  getRolesData,
  getLevelsData,
  focusOnWizardStep,
  getElement,
} from '@almLib/utils/prlWizardUtils';
import { RECOMMENDATION_PRODUCTS, RECOMMENDATION_ROLES } from '@almLib/utils/constants';

const acct = (prl: any) => ({ prlCriteria: prl }) as any;
const item = [{}] as any;

describe('isNextButtonEnable', () => {
  it('isNextButtonEnable_productsStep_dependsOnSelectedProductsOnly', () => {
    expect(isNextButtonEnable('PRODUCTS', item, [])).toBe(true);
    expect(isNextButtonEnable('PRODUCTS', [], item)).toBe(false);
  });

  it('isNextButtonEnable_rolesStep_dependsOnSelectedRolesOnly', () => {
    expect(isNextButtonEnable('ROLES', [], item)).toBe(true);
    expect(isNextButtonEnable('ROLES', item, [])).toBe(false);
  });

  it('isNextButtonEnable_levelsStep_alwaysTrue', () => {
    expect(isNextButtonEnable('LEVELS', [], [])).toBe(true);
  });

  it('isNextButtonEnable_unknownStep_alwaysTrue', () => {
    expect(isNextButtonEnable('OTHER', [], [])).toBe(true);
  });

  it('isNextButtonEnable_undefinedSelection_isFalseNotThrow', () => {
    expect(isNextButtonEnable('PRODUCTS', undefined as any, [])).toBe(false);
    expect(isNextButtonEnable('ROLES', [], undefined as any)).toBe(false);
  });
});

describe('enabled getters', () => {
  it('getIsRolesEnabled_readsRolesFlagNotProducts', () => {
    expect(getIsRolesEnabled(acct({ roles: { enabled: true }, products: { enabled: false } }))).toBe(true);
    expect(getIsRolesEnabled(acct({ roles: { enabled: false }, products: { enabled: true } }))).toBe(false);
    expect(getIsRolesEnabled({} as any)).toBeUndefined();
  });

  it('getIsProductsEnabled_readsProductsFlagNotRoles', () => {
    expect(getIsProductsEnabled(acct({ products: { enabled: true }, roles: { enabled: false } }))).toBe(true);
    expect(getIsProductsEnabled(acct({ products: { enabled: false }, roles: { enabled: true } }))).toBe(false);
    expect(getIsProductsEnabled({} as any)).toBeUndefined();
  });
});

describe('checkIfWeCanShowPRLWizard', () => {
  const both = acct({ roles: { enabled: true }, products: { enabled: true } });
  const rolesOnly = acct({ roles: { enabled: true }, products: { enabled: false } });
  const productsOnly = acct({ roles: { enabled: false }, products: { enabled: true } });
  const none = acct({});

  it('checkIfWeCanShowPRLWizard_rolesEnabledButNoRoleOptions_false', () => {
    expect(checkIfWeCanShowPRLWizard(rolesOnly, item, [])).toBe(false);
  });

  it('checkIfWeCanShowPRLWizard_productsEnabledButNoProductOptions_false', () => {
    expect(checkIfWeCanShowPRLWizard(productsOnly, [], item)).toBe(false);
  });

  it('checkIfWeCanShowPRLWizard_enabledTypesHaveOptions_true', () => {
    expect(checkIfWeCanShowPRLWizard(both, item, item)).toBe(true);
  });

  it('checkIfWeCanShowPRLWizard_emptyOptionsForDisabledTypes_true', () => {
    expect(checkIfWeCanShowPRLWizard(rolesOnly, [], item)).toBe(true);
    expect(checkIfWeCanShowPRLWizard(productsOnly, item, [])).toBe(true);
    expect(checkIfWeCanShowPRLWizard(none, [], [])).toBe(true);
  });

  it('checkIfWeCanShowPRLWizard_bothEnabledOneMissing_false', () => {
    expect(checkIfWeCanShowPRLWizard(both, item, [])).toBe(false);
    expect(checkIfWeCanShowPRLWizard(both, [], item)).toBe(false);
  });
});

describe('getProductsData / getRolesData', () => {
  it('getProductsData_enabledWithLevels_fetchesProductsAndHasProductsThenLevels', async () => {
    const fetcher = jest.fn().mockReturnValue(Promise.resolve('p'));
    const r = getProductsData(acct({ products: { enabled: true, levelsEnabled: true } }), fetcher);
    expect(fetcher).toHaveBeenCalledWith(RECOMMENDATION_PRODUCTS);
    expect(r.steps).toEqual(['PRODUCTS', 'LEVELS']);
    await expect(r.networkCall).resolves.toBe('p');
  });

  it('getProductsData_enabledWithoutLevels_onlyProductsStep', () => {
    const fetcher = jest.fn();
    const r = getProductsData(acct({ products: { enabled: true, levelsEnabled: false } }), fetcher);
    expect(r.steps).toEqual(['PRODUCTS']);
  });

  it('getProductsData_disabled_noFetchNoSteps', async () => {
    const fetcher = jest.fn();
    const r = getProductsData(
      acct({ products: { enabled: false, levelsEnabled: true }, roles: { enabled: true } }),
      fetcher
    );
    expect(fetcher).not.toHaveBeenCalled();
    expect(r.steps).toEqual([]);
    await expect(r.networkCall).resolves.toBeUndefined();
  });

  it('getRolesData_enabledWithLevels_fetchesRolesAndHasRolesThenLevels', async () => {
    const fetcher = jest.fn().mockReturnValue(Promise.resolve('r'));
    const r = getRolesData(acct({ roles: { enabled: true, levelsEnabled: true } }), fetcher);
    expect(fetcher).toHaveBeenCalledWith(RECOMMENDATION_ROLES);
    expect(r.steps).toEqual(['ROLES', 'LEVELS']);
    await expect(r.networkCall).resolves.toBe('r');
  });

  it('getRolesData_enabledWithoutLevels_onlyRolesStep', () => {
    const r = getRolesData(acct({ roles: { enabled: true, levelsEnabled: false } }), jest.fn());
    expect(r.steps).toEqual(['ROLES']);
  });

  it('getRolesData_disabled_noFetchNoSteps', async () => {
    const fetcher = jest.fn();
    const r = getRolesData(
      acct({ roles: { enabled: false, levelsEnabled: true }, products: { enabled: true } }),
      fetcher
    );
    expect(fetcher).not.toHaveBeenCalled();
    expect(r.steps).toEqual([]);
    await expect(r.networkCall).resolves.toBeUndefined();
  });
});

describe('getLevelsData', () => {
  it.each([
    ['rolesLevels', { roles: { levelsEnabled: true } }],
    ['productsLevels', { products: { levelsEnabled: true } }],
  ])('getLevelsData_%s_fetchesLevels', async (_n, prl) => {
    const fetcher = jest.fn().mockReturnValue(Promise.resolve('lv'));
    const r = getLevelsData(acct(prl), fetcher);
    expect(fetcher).toHaveBeenCalledTimes(1);
    await expect(r.networkCall).resolves.toBe('lv');
  });

  it('getLevelsData_noLevelsEnabled_noFetch', async () => {
    const fetcher = jest.fn();
    const r = getLevelsData(acct({ roles: { enabled: true }, products: { enabled: true } }), fetcher);
    expect(fetcher).not.toHaveBeenCalled();
    await expect(r.networkCall).resolves.toBeUndefined();
  });

  it('getLevelsData_noPrlCriteria_noFetch', async () => {
    const fetcher = jest.fn();
    const r = getLevelsData({} as any, fetcher);
    expect(fetcher).not.toHaveBeenCalled();
    await expect(r.networkCall).resolves.toBeUndefined();
  });
});

describe('getElement / focusOnWizardStep', () => {
  afterEach(() => {
    jest.useRealTimers();
    document.body.innerHTML = '';
  });

  it('getElement_returnsElementById', () => {
    document.body.innerHTML = '<button id="b1"></button>';
    expect(getElement('b1')).toBe(document.getElementById('b1'));
    expect(getElement('missing')).toBeNull();
  });

  it('focusOnWizardStep_existingElement_focusesAfterTimerNotBefore', () => {
    jest.useFakeTimers();
    document.body.innerHTML = '<button id="step"></button><button id="other"></button>';
    focusOnWizardStep('step');
    expect(document.activeElement).toBe(document.body);
    jest.runAllTimers();
    expect(document.activeElement).toBe(document.getElementById('step'));
  });

  it('focusOnWizardStep_missingElement_doesNothing', () => {
    jest.useFakeTimers();
    document.body.innerHTML = '<button id="other"></button>';
    focusOnWizardStep('nope');
    expect(() => jest.runAllTimers()).not.toThrow();
    expect(document.activeElement).toBe(document.body);
  });
});
