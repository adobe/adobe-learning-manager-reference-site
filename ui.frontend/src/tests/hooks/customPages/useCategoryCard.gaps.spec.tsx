/*
Copyright 2026 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
jest.mock('@utils/global', () => ({ getALMConfig: jest.fn(), getALMObject: jest.fn() }));
jest.mock('@utils/hooks', () => ({ getLocalizedData: jest.fn() }));
jest.mock('@utils/themes', () => ({ GetTileColor: jest.fn() }));

import { useCategoryCard } from '@hooks/customPages/useCategoryCard';
import { getALMObject } from '@utils/global';
import { CategorySource } from '@models';
import { renderHook } from '../channels/renderHookHelper';

const navigateToCatalogPage = jest.fn();
const navigateToCustomPage = jest.fn();

function setup(item: any, source: CategorySource, almOverrides: any = {}) {
  (getALMObject as jest.Mock).mockReturnValue({
    navigateToCatalogPage,
    navigateToCustomPage,
    ...almOverrides,
  });
  return renderHook(() => useCategoryCard({ item, source }), { initialProps: undefined }).result;
}

describe('useCategoryCard gaps', () => {
  it('navigateToCustomPage_withPageId_navigatesToPageAndSkipsCatalogFallback', () => {
    const result = setup({ id: 'c1', name: 'N', pageId: 'page:1' }, CategorySource.CATEGORIES);

    result.current.navigateToCustomPage();

    expect(navigateToCustomPage).toHaveBeenCalledWith('page:1');
    expect(navigateToCatalogPage).not.toHaveBeenCalled();
  });

  it('navigateToCustomPage_withoutPageId_fallsBackToCatalogPageWithSourceParams', () => {
    const result = setup({ id: 'role:1', name: 'Designer' }, CategorySource.ROLES);

    result.current.navigateToCustomPage();

    expect(navigateToCustomPage).not.toHaveBeenCalled();
    expect(navigateToCatalogPage).toHaveBeenCalledTimes(1);
    expect(navigateToCatalogPage).toHaveBeenCalledWith({
      catalogs: '',
      roles: 'Designer',
      products: '',
      convertParams: true,
    });
  });

  it('navigateToCustomPage_pageIdButHostLacksFunction_fallsBackToCatalogPageWithoutThrowing', () => {
    const result = setup({ id: 'prod:1', name: 'Photoshop', pageId: 'page:1' }, CategorySource.PRODUCTS, {
      navigateToCustomPage: undefined,
    });

    expect(() => result.current.navigateToCustomPage()).not.toThrow();

    expect(navigateToCatalogPage).toHaveBeenCalledWith({
      catalogs: '',
      roles: '',
      products: 'Photoshop',
      convertParams: true,
    });
  });

  it('navigateToCustomPage_catalogSourceWithoutPageId_fallsBackWithCatalogId', () => {
    const result = setup({ id: 'catalog:9', name: 'Cat' }, CategorySource.CATALOGS);

    result.current.navigateToCustomPage();

    expect(navigateToCatalogPage).toHaveBeenCalledWith({
      catalogs: 'catalog:9',
      roles: '',
      products: '',
      convertParams: true,
    });
  });
});
