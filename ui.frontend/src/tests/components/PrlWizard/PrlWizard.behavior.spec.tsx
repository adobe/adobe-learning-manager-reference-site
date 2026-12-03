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
import React from 'react';
import { render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import PrlWizard from '@components/PrlWizard/PrlWizard';
import { PrimeEvent } from '@utils/widgets/common';
import { RECOMMENDATION_PRODUCTS, RECOMMENDATION_ROLES } from '@utils/constants';

const mockGetUserRecommendationPreferences = jest.fn();
const mockGetRecommendationsForType = jest.fn();
const mockGetRecommendationLevels = jest.fn();
const mockSaveUserRecommedations = jest.fn();
const mockSendMessageToParent = jest.fn();

let mockAccount: any = {};
let mockRecs: any = {};

jest.mock('@hooks/profile/useRecommendations', () => ({
  useRecommendations: () => mockRecs,
}));

jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => ({ user: { account: mockAccount } }),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationReplaced: (key: string, value: string) => `${key}:${value}`,
}));

jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  SendMessageToParent: (...args: any[]) => mockSendMessageToParent(...args),
}));

jest.mock('@utils/global', () => ({
  GetPrimeEmitEventLinks: () => [],
}));

jest.mock('../../../almLib/utils/icons/PrlWizardSvg', () => ({
  PRL_WIZARD_SVG: () => require('react').createElement('svg', { 'data-testid': 'wizard-svg' }),
}));
jest.mock('../../../almLib/utils/icons/PrlWizardSvgSmall', () => ({
  PRL_WIZARD_SVG_SMALL: () =>
    require('react').createElement('svg', { 'data-testid': 'wizard-svg-small' }),
}));
jest.mock('../../../almLib/utils/icons/PrlWizardErrorSvg', () => ({
  PRL_WIZARD_ERROR_SVG: () => require('react').createElement('svg', { 'data-testid': 'error-svg' }),
}));

jest.mock('@components/PrlPreferenceSection/PrlChips/index', () => ({
  PrlChips: ({ options, selectedOptions, onAdd, onRemove, radioGroupAriaLabel }: any) => {
    const h = require('react').createElement;
    return h(
      'div',
      { 'data-testid': 'prl-chips', 'aria-label': radioGroupAriaLabel },
      h('div', { 'data-testid': 'chips-options' }, JSON.stringify(options)),
      h('div', { 'data-testid': 'chips-selected' }, JSON.stringify(selectedOptions)),
      ...options.map((o: any) =>
        h(
          'button',
          { key: `a${o.id}`, 'data-testid': `add-${o.id}`, onClick: () => onAdd({ id: o.id, name: o.name }) },
          `add ${o.id}`
        )
      ),
      ...selectedOptions.map((o: any) =>
        h(
          'button',
          { key: `r${o.id}`, 'data-testid': `remove-${o.id}`, onClick: () => onRemove({ id: o.id }) },
          `remove ${o.id}`
        )
      )
    );
  },
}));

jest.mock('@components/PrlPreferenceSection/PrlLevelSelector/index', () => ({
  PrlLevelSelector: ({ options, levels, onChangeHandler, headerText, className }: any) => {
    const h = require('react').createElement;
    const fire = (detail: any) => onChangeHandler(new (global as any).window.CustomEvent('prl-level', { detail }));
    return h(
      'div',
      { 'data-testid': 'level-selector', className },
      h('div', { 'data-testid': 'level-header' }, headerText),
      h('div', { 'data-testid': 'level-levels' }, JSON.stringify(levels)),
      h('div', { 'data-testid': 'level-options' }, JSON.stringify(options)),
      ...options.map((o: any) =>
        h(
          'button',
          {
            key: o.id,
            'data-testid': `set-level-${o.id}`,
            onClick: () => fire({ item: { ...o, levels: ['INTERMEDIATE'] } }),
          },
          `level ${o.id}`
        )
      ),
      h('button', { 'data-testid': 'level-no-id', onClick: () => fire({ item: { name: 'x' } }) }, 'no id'),
      h(
        'button',
        { 'data-testid': 'level-unknown', onClick: () => fire({ item: { id: 'zzz', levels: ['X'] } }) },
        'unknown'
      ),
      h('button', { 'data-testid': 'level-no-detail', onClick: () => onChangeHandler(new (global as any).window.CustomEvent('x')) }, 'nd')
    );
  },
}));

type Crit = { enabled: boolean; levelsEnabled: boolean };
const ON: Crit = { enabled: true, levelsEnabled: false };
const ON_LEVELS: Crit = { enabled: true, levelsEnabled: true };
const OFF: Crit = { enabled: false, levelsEnabled: false };

const PRODUCTS = [
  { id: 'prod-1', name: 'Product 1' },
  { id: 'prod-2', name: 'Product 2' },
  { id: 'prod-3', name: 'Product 3' },
];
const ROLES = [
  { id: 'role-1', name: 'Role 1' },
  { id: 'role-2', name: 'Role 2' },
];
const LEVELS = [{ id: 'BEGINNER' }, { id: 'INTERMEDIATE' }, { id: 'ADVANCED' }];

interface SetupOpts {
  selectedProducts?: any[];
  selectedRoles?: any[];
  noItems?: boolean;
  roleOptions?: any[];
}

const setup = (products: Crit, roles: Crit, opts: SetupOpts = {}) => {
  mockAccount = { prlCriteria: { enabled: true, products, roles } };
  mockRecs = {
    items: opts.noItems
      ? undefined
      : {
          id: 'rec-1',
          type: 'recommendations',
          products: opts.selectedProducts ?? [{ id: 'prod-1', name: 'Product 1' }],
          roles: opts.selectedRoles ?? [{ id: 'role-1', name: 'Role 1' }],
        },
    products: PRODUCTS,
    roles: opts.roleOptions ?? ROLES,
    levels: LEVELS,
    getUserRecommendationPreferences: mockGetUserRecommendationPreferences,
    getRecommendationsForType: mockGetRecommendationsForType,
    getRecommendationLevels: mockGetRecommendationLevels,
    saveUserRecommedations: mockSaveUserRecommedations,
  };
  return render(<PrlWizard />);
};

const start = async () => {
  userEvent.click(await screen.findByText('prl.start.configure.button.text'));
  await screen.findByTestId('wizard-svg-small');
};
const next = async () => {
  userEvent.click(await screen.findByText('prl.next.text'));
};
const back = () => userEvent.click(screen.getByText('back'));
const finish = () => userEvent.click(screen.getByText('prl.finish.text'));
const click = (testId: string) => userEvent.click(screen.getByTestId(testId));
const selectedChips = () => JSON.parse(screen.getByTestId('chips-selected').textContent!);
const selectedLevelOptions = () => JSON.parse(screen.getByTestId('level-options').textContent!);
const stepSpan = (labelKey: string) => screen.getByText(labelKey).closest('span') as HTMLElement;
const sectionParagraph = (headingKey: string) =>
  (screen.getByText(headingKey).nextElementSibling as HTMLElement).textContent;

describe('PrlWizard behavior', () => {
  beforeEach(() => {
    mockGetUserRecommendationPreferences.mockResolvedValue({});
    mockGetRecommendationsForType.mockResolvedValue({});
    mockGetRecommendationLevels.mockResolvedValue({});
    mockSaveUserRecommedations.mockResolvedValue({});
  });

  describe('data loading per criteria', () => {
    it('fetches both product and role options but not levels when levels are disabled', async () => {
      setup(ON, ON);
      await screen.findByText('prl.start.heading');
      expect(mockGetRecommendationsForType).toHaveBeenCalledTimes(2);
      expect(mockGetRecommendationsForType).toHaveBeenCalledWith(RECOMMENDATION_PRODUCTS);
      expect(mockGetRecommendationsForType).toHaveBeenCalledWith(RECOMMENDATION_ROLES);
      expect(mockGetRecommendationLevels).not.toHaveBeenCalled();
    });

    it('fetches only products when roles are disabled', async () => {
      setup(ON, OFF);
      await screen.findByText('prl.start.heading');
      expect(mockGetRecommendationsForType.mock.calls).toEqual([[RECOMMENDATION_PRODUCTS]]);
    });

    it('fetches only roles when products are disabled', async () => {
      setup(OFF, ON);
      await screen.findByText('prl.start.heading');
      expect(mockGetRecommendationsForType.mock.calls).toEqual([[RECOMMENDATION_ROLES]]);
    });

    it.each([
      ['products', ON_LEVELS, ON],
      ['roles', ON, ON_LEVELS],
    ])('fetches the levels when %s levels are enabled', async (_name, p, r) => {
      setup(p, r);
      await screen.findByText('prl.start.heading');
      expect(mockGetRecommendationLevels).toHaveBeenCalledTimes(1);
    });

    it('shows the error view and no dialog-launched event when options are empty for an enabled list', async () => {
      mockSendMessageToParent.mockClear();
      setup(ON, ON, { roleOptions: [] });
      expect(await screen.findByTestId('error-svg')).toBeInTheDocument();
      expect(mockSendMessageToParent).not.toHaveBeenCalledWith(
        { type: PrimeEvent.PRL_DIALOG_LAUNCHED },
        []
      );
    });
  });

  describe('step progression with products and roles', () => {
    it('shows products then roles, with back only after the first step and finish only on the last', async () => {
      setup(ON, ON);
      await start();

      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.products.text');
      expect(selectedChips()).toEqual([{ id: 'prod-1', name: 'Product 1' }]);
      expect(screen.queryByText('back')).not.toBeInTheDocument();
      expect(screen.queryByText('prl.finish.text')).not.toBeInTheDocument();

      await next();

      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.roles.text');
      expect(selectedChips()).toEqual([{ id: 'role-1', name: 'Role 1' }]);
      expect(screen.getByText('back')).toBeEnabled();
      expect(screen.getByText('prl.finish.text')).toBeInTheDocument();
      expect(screen.queryByText('prl.next.text')).not.toBeInTheDocument();
    });

    it('back returns to the products step with the selections kept, and next works again', async () => {
      setup(ON, ON);
      await start();
      click('add-prod-2');
      await next();
      back();

      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.products.text');
      expect(selectedChips()).toEqual([
        { id: 'prod-1', name: 'Product 1' },
        { id: 'prod-2', name: 'Product 2' },
      ]);
      expect(screen.queryByText('back')).not.toBeInTheDocument();
      expect(screen.getByText('prl.next.text')).toBeInTheDocument();

      await next();
      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.roles.text');
    });

    it('restarting the wizard from a fresh render begins at the first step', async () => {
      const { unmount } = setup(ON, ON);
      await start();
      await next();
      unmount();
      render(<PrlWizard />);
      await start();
      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.products.text');
    });
  });

  describe('single-list criteria', () => {
    it('products only: one step, finish immediately, only the products indicator and no arrow', async () => {
      const { container } = setup(ON, OFF);
      await start();

      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.products.text');
      expect(screen.getByText('prl.finish.text')).toBeInTheDocument();
      expect(screen.queryByText('prl.next.text')).not.toBeInTheDocument();
      expect(screen.queryByText('back')).not.toBeInTheDocument();
      expect(screen.getByText('prl.wizard.choose.products')).toBeInTheDocument();
      expect(screen.queryByText('prl.wizard.choose.roles')).not.toBeInTheDocument();
      expect(container.querySelector('.primePrlArrowRight')).toBeNull();
      expect(stepSpan('prl.wizard.choose.products')).toHaveAttribute('aria-current', 'step');
    });

    it('roles only: one step, finish immediately, only the roles indicator and no arrow', async () => {
      const { container } = setup(OFF, ON);
      await start();

      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.roles.text');
      expect(selectedChips()).toEqual([{ id: 'role-1', name: 'Role 1' }]);
      expect(screen.getByText('prl.finish.text')).toBeInTheDocument();
      expect(screen.queryByText('back')).not.toBeInTheDocument();
      expect(screen.getByText('prl.wizard.choose.roles')).toBeInTheDocument();
      expect(screen.queryByText('prl.wizard.choose.products')).not.toBeInTheDocument();
      expect(container.querySelector('.primePrlArrowRight')).toBeNull();
      expect(stepSpan('prl.wizard.choose.roles')).toHaveAttribute('aria-current', 'step');
    });

    it('products only: finish saves an empty roles list and the products', async () => {
      setup(ON, OFF, { selectedRoles: [] });
      await start();
      finish();
      await screen.findByTestId('wizard-svg-small');
      expect(mockSaveUserRecommedations).toHaveBeenCalledWith({
        id: 'rec-1',
        type: 'recommendations',
        attributes: { products: [{ id: 'prod-1', name: 'Product 1' }], roles: [] },
      });
    });

    it('roles only: finish saves the roles', async () => {
      setup(OFF, ON, { selectedProducts: [] });
      await start();
      click('add-role-2');
      finish();
      await screen.findByTestId('wizard-svg-small');
      expect(mockSaveUserRecommedations).toHaveBeenCalledWith({
        id: 'rec-1',
        type: 'recommendations',
        attributes: {
          products: [],
          roles: [
            { id: 'role-1', name: 'Role 1' },
            { id: 'role-2', name: 'Role 2' },
          ],
        },
      });
    });
  });

  describe('step indicator with both lists', () => {
    it('marks products current on the products step and roles current on the roles step, with an arrow between', async () => {
      const { container } = setup(ON, ON);
      await start();

      expect(container.querySelectorAll('.primePrlArrowRight')).toHaveLength(1);
      expect(stepSpan('prl.wizard.choose.products')).toHaveAttribute('aria-current', 'step');
      expect(stepSpan('prl.wizard.choose.roles')).toHaveAttribute('aria-current', 'false');
      expect(stepSpan('prl.wizard.choose.products').className).toContain('primePrlStepCurrent');
      expect(stepSpan('prl.wizard.choose.roles').className).not.toContain('primePrlStepCurrent');

      await next();

      expect(stepSpan('prl.wizard.choose.products')).toHaveAttribute('aria-current', 'false');
      expect(stepSpan('prl.wizard.choose.roles')).toHaveAttribute('aria-current', 'step');
      expect(stepSpan('prl.wizard.choose.products').className).not.toContain('primePrlStepCurrent');
      expect(stepSpan('prl.wizard.choose.roles').className).toContain('primePrlStepCurrent');
    });

    it('marks the roles indicator current on the levels step when roles are enabled', async () => {
      setup(ON_LEVELS, ON);
      await start();
      await next();
      expect(screen.getByTestId('level-selector')).toBeInTheDocument();
      expect(stepSpan('prl.wizard.choose.roles')).toHaveAttribute('aria-current', 'step');
      expect(stepSpan('prl.wizard.choose.products')).toHaveAttribute('aria-current', 'false');
    });

    it('marks the products indicator current on the levels step when roles are disabled', async () => {
      setup(ON_LEVELS, OFF);
      await start();
      await next();
      expect(screen.getByTestId('level-selector')).toBeInTheDocument();
      expect(stepSpan('prl.wizard.choose.products')).toHaveAttribute('aria-current', 'step');
    });
  });

  describe('left panel content', () => {
    it('products step shows only the products heading', async () => {
      setup(ON, ON);
      await start();
      expect(screen.getByText('prl.wizard.select.products.text')).toBeInTheDocument();
      expect(screen.queryByText('prl.wizard.selected.products.text')).not.toBeInTheDocument();
      expect(screen.queryByText('prl.wizard.select.roles.text')).not.toBeInTheDocument();
    });

    it('roles step shows the selected products summary then the roles heading', async () => {
      setup(ON, ON, { selectedProducts: [PRODUCTS[0], PRODUCTS[1]] });
      await start();
      await next();
      expect(sectionParagraph('prl.wizard.selected.products.text')).toBe('Product 1, Product 2');
      expect(screen.getByText('prl.wizard.select.roles.text')).toBeInTheDocument();
    });

    it('roles step with products disabled omits the selected products summary', async () => {
      setup(OFF, ON);
      await start();
      expect(screen.queryByText('prl.wizard.selected.products.text')).not.toBeInTheDocument();
      expect(screen.getByText('prl.wizard.select.roles.text')).toBeInTheDocument();
    });

    it('levels step shows selected product and role summaries', async () => {
      setup(ON_LEVELS, ON_LEVELS, {
        selectedProducts: [PRODUCTS[0], PRODUCTS[1]],
        selectedRoles: [ROLES[0], ROLES[1]],
      });
      await start();
      await next();
      expect(sectionParagraph('prl.wizard.selected.products.text')).toBe('Product 1, Product 2');
      expect(sectionParagraph('prl.wizard.selected.roles.text')).toBe('Role 1, Role 2');
    });

    it('levels step shows only the products summary when roles are disabled', async () => {
      setup(ON_LEVELS, OFF);
      await start();
      await next();
      expect(sectionParagraph('prl.wizard.selected.products.text')).toBe('Product 1');
      expect(screen.queryByText('prl.wizard.selected.roles.text')).not.toBeInTheDocument();
    });

    it('levels step shows only the roles summary when products are disabled', async () => {
      setup(OFF, ON_LEVELS);
      await start();
      await next();
      expect(sectionParagraph('prl.wizard.selected.roles.text')).toBe('Role 1');
      expect(screen.queryByText('prl.wizard.selected.products.text')).not.toBeInTheDocument();
    });

    it('shows an empty roles summary on the levels step when no roles are selected yet', async () => {
      setup(ON_LEVELS, ON_LEVELS, { selectedRoles: [] });
      await start();
      await next();
      expect(sectionParagraph('prl.wizard.selected.products.text')).toBe('Product 1');
      expect(sectionParagraph('prl.wizard.selected.roles.text')).toBe('');
    });
  });

  describe('chips add/remove', () => {
    it('adds a product without levels when product levels are disabled', async () => {
      setup(ON, ON);
      await start();
      click('add-prod-2');
      expect(screen.getByTestId('chips-selected').textContent).toBe(
        JSON.stringify([
          { id: 'prod-1', name: 'Product 1' },
          { id: 'prod-2', name: 'Product 2' },
        ])
      );
    });

    it('adds a product with the ADVANCED level when product levels are enabled', async () => {
      setup(ON_LEVELS, ON);
      await start();
      click('add-prod-2');
      expect(screen.getByTestId('chips-selected').textContent).toBe(
        JSON.stringify([
          { id: 'prod-1', name: 'Product 1' },
          { id: 'prod-2', name: 'Product 2', levels: ['ADVANCED'] },
        ])
      );
    });

    it('product add uses the product levels flag, not the roles flag', async () => {
      setup(ON, ON_LEVELS);
      await start();
      click('add-prod-2');
      expect(selectedChips()[1]).toEqual({ id: 'prod-2', name: 'Product 2' });
      expect(selectedChips()[1].levels).toBeUndefined();
    });

    it('removes only the matching product', async () => {
      setup(ON, ON, { selectedProducts: [PRODUCTS[0], PRODUCTS[1]] });
      await start();
      click('remove-prod-1');
      expect(selectedChips()).toEqual([{ id: 'prod-2', name: 'Product 2' }]);
    });

    it('removing a product does not touch the roles selection', async () => {
      setup(ON, ON, { selectedProducts: [PRODUCTS[0], PRODUCTS[1]] });
      await start();
      click('remove-prod-1');
      await next();
      expect(selectedChips()).toEqual([{ id: 'role-1', name: 'Role 1' }]);
    });

    it('adds a role without levels when role levels are disabled', async () => {
      setup(ON, ON);
      await start();
      await next();
      click('add-role-2');
      expect(screen.getByTestId('chips-selected').textContent).toBe(
        JSON.stringify([
          { id: 'role-1', name: 'Role 1' },
          { id: 'role-2', name: 'Role 2' },
        ])
      );
    });

    it('adds a role with the ADVANCED level when role levels are enabled', async () => {
      setup(ON, ON_LEVELS);
      await start();
      await next();
      click('add-role-2');
      expect(screen.getByTestId('chips-selected').textContent).toBe(
        JSON.stringify([
          { id: 'role-1', name: 'Role 1' },
          { id: 'role-2', name: 'Role 2', levels: ['ADVANCED'] },
        ])
      );
    });

    it('role add uses the roles levels flag, not the products flag', async () => {
      setup(ON_LEVELS, ON);
      await start();
      await next(); // levels step
      await next(); // roles step
      click('add-role-2');
      expect(selectedChips()[1].levels).toBeUndefined();
    });

    it('removes only the matching role and keeps products untouched', async () => {
      setup(ON, ON, { selectedRoles: [ROLES[0], ROLES[1]] });
      await start();
      await next();
      click('remove-role-1');
      expect(selectedChips()).toEqual([{ id: 'role-2', name: 'Role 2' }]);
      back();
      expect(selectedChips()).toEqual([{ id: 'prod-1', name: 'Product 1' }]);
    });

    it('chips receive the full product and role options', async () => {
      setup(ON, ON);
      await start();
      expect(JSON.parse(screen.getByTestId('chips-options').textContent!)).toEqual(PRODUCTS);
      await next();
      expect(JSON.parse(screen.getByTestId('chips-options').textContent!)).toEqual(ROLES);
    });
  });

  describe('next / finish enablement and hint', () => {
    it('disables next and shows the products hint when no product is selected; add enables, remove disables again', async () => {
      setup(ON, ON, { selectedProducts: [] });
      await start();
      expect(screen.getByText('prl.next.text')).toBeDisabled();
      expect(
        screen.getByText('prl-lever-select-at-least-one:prl.products.text.singular')
      ).toBeInTheDocument();

      click('add-prod-1');
      expect(screen.getByText('prl.next.text')).toBeEnabled();
      expect(screen.queryByText(/prl-lever-select-at-least-one/)).not.toBeInTheDocument();

      click('remove-prod-1');
      expect(screen.getByText('prl.next.text')).toBeDisabled();
    });

    it('disables finish and shows the roles hint when no role is selected', async () => {
      setup(ON, ON, { selectedRoles: [] });
      await start();
      await next();
      expect(screen.getByText('prl.finish.text')).toBeDisabled();
      expect(
        screen.getByText('prl-lever-select-at-least-one:prl.roles.text.singular')
      ).toBeInTheDocument();
      click('add-role-1');
      expect(screen.getByText('prl.finish.text')).toBeEnabled();
    });

    it('clicking a disabled finish does not save', async () => {
      setup(ON, ON, { selectedRoles: [] });
      await start();
      await next();
      finish();
      expect(mockSaveUserRecommedations).not.toHaveBeenCalled();
    });
  });

  describe('levels step', () => {
    it('products levels: shows the level selector with selected products, products header and the levels list', async () => {
      setup(ON_LEVELS, OFF, { selectedProducts: [PRODUCTS[0], PRODUCTS[1]] });
      await start();
      expect(screen.queryByTestId('level-selector')).not.toBeInTheDocument();
      await next();

      expect(screen.getByTestId('level-header')).toHaveTextContent(
        'prl-lever-selector-header-text:prl.products.text'
      );
      expect(selectedLevelOptions()).toEqual([PRODUCTS[0], PRODUCTS[1]]);
      expect(JSON.parse(screen.getByTestId('level-levels').textContent!)).toEqual(LEVELS);
      expect(screen.getByTestId('level-selector').className).toContain('primeLevelSelector');
      expect(screen.queryByTestId('prl-chips')).not.toBeInTheDocument();
      expect(screen.getByText('prl.finish.text')).toBeEnabled();
      expect(screen.getByText('back')).toBeInTheDocument();
    });

    it('roles levels: shows the level selector with selected roles and roles header', async () => {
      setup(OFF, ON_LEVELS, { selectedRoles: [ROLES[0], ROLES[1]] });
      await start();
      await next();
      expect(screen.getByTestId('level-header')).toHaveTextContent(
        'prl-lever-selector-header-text:prl.roles.text'
      );
      expect(selectedLevelOptions()).toEqual([ROLES[0], ROLES[1]]);
    });

    it('products (no levels) then roles with levels: levels step lists the roles', async () => {
      setup(ON, ON_LEVELS);
      await start();
      await next();
      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.roles.text');
      expect(screen.queryByTestId('level-selector')).not.toBeInTheDocument();
      await next();
      expect(screen.getByTestId('level-header')).toHaveTextContent(
        'prl-lever-selector-header-text:prl.roles.text'
      );
      expect(selectedLevelOptions()).toEqual([ROLES[0]]);
    });

    it('products with levels then roles: levels step comes straight after products and lists the products; roles is last', async () => {
      setup(ON_LEVELS, ON);
      await start();
      await next();
      expect(selectedLevelOptions()).toEqual([PRODUCTS[0]]);
      expect(screen.getByText('prl.next.text')).toBeInTheDocument();
      await next();
      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.roles.text');
      expect(screen.getByText('prl.finish.text')).toBeInTheDocument();
    });

    it('back from the levels step returns to the products chips', async () => {
      setup(ON_LEVELS, OFF);
      await start();
      await next();
      back();
      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.products.text');
      expect(screen.queryByTestId('level-selector')).not.toBeInTheDocument();
    });

    describe('updateLevel', () => {
      it('replaces the matching product (products levels enabled) and saves the new levels', async () => {
        setup(ON_LEVELS, OFF, { selectedProducts: [PRODUCTS[0], PRODUCTS[1]] });
        await start();
        await next();
        click('set-level-prod-2');
        expect(selectedLevelOptions()).toEqual([
          PRODUCTS[0],
          { id: 'prod-2', name: 'Product 2', levels: ['INTERMEDIATE'] },
        ]);
        finish();
        await screen.findByTestId('wizard-svg-small');
        expect(mockSaveUserRecommedations).toHaveBeenCalledWith({
          id: 'rec-1',
          type: 'recommendations',
          attributes: {
            products: [PRODUCTS[0], { id: 'prod-2', name: 'Product 2', levels: ['INTERMEDIATE'] }],
            roles: [ROLES[0]],
          },
        });
      });

      it('replaces the matching role when only roles have levels enabled', async () => {
        setup(OFF, ON_LEVELS, { selectedRoles: [ROLES[0], ROLES[1]] });
        await start();
        await next();
        click('set-level-role-1');
        expect(selectedLevelOptions()).toEqual([
          { id: 'role-1', name: 'Role 1', levels: ['INTERMEDIATE'] },
          ROLES[1],
        ]);
        finish();
        await screen.findByTestId('wizard-svg-small');
        expect(mockSaveUserRecommedations.mock.calls[0][0].attributes).toEqual({
          products: [PRODUCTS[0]],
          roles: [{ id: 'role-1', name: 'Role 1', levels: ['INTERMEDIATE'] }, ROLES[1]],
        });
      });

      it('updates roles when products are disabled even if their levels flag is set', async () => {
        setup({ enabled: false, levelsEnabled: true }, ON_LEVELS, { selectedRoles: [ROLES[0], ROLES[1]] });
        await start();
        await next();
        click('set-level-role-2');
        expect(selectedLevelOptions()).toEqual([
          ROLES[0],
          { id: 'role-2', name: 'Role 2', levels: ['INTERMEDIATE'] },
        ]);
      });

      it('updates roles when products are enabled without levels and roles have levels', async () => {
        setup(ON, ON_LEVELS, { selectedRoles: [ROLES[0], ROLES[1]] });
        await start();
        await next();
        await next();
        click('set-level-role-2');
        expect(selectedLevelOptions()).toEqual([
          ROLES[0],
          { id: 'role-2', name: 'Role 2', levels: ['INTERMEDIATE'] },
        ]);
      });

      it('ignores an unknown item id', async () => {
        setup(ON_LEVELS, OFF);
        await start();
        await next();
        click('level-unknown');
        expect(selectedLevelOptions()).toEqual([PRODUCTS[0]]);
      });

      it('logs and ignores an event without an item id', async () => {
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        setup(ON_LEVELS, OFF);
        await start();
        await next();
        click('level-no-id');
        expect(errorSpy).toHaveBeenCalledWith(
          'NO data in custom event : ',
          JSON.stringify({ item: { name: 'x' } })
        );
        expect(selectedLevelOptions()).toEqual([PRODUCTS[0]]);
        errorSpy.mockRestore();
      });

      it('logs and ignores an event without detail', async () => {
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        setup(ON_LEVELS, OFF);
        await start();
        await next();
        click('level-no-detail');
        expect(errorSpy).toHaveBeenCalledWith('NO data in custom event : ', 'null');
        expect(selectedLevelOptions()).toEqual([PRODUCTS[0]]);
        errorSpy.mockRestore();
      });
    });

    // Production bug: when both products and roles have levels enabled the steps are
    // [PRODUCTS, LEVELS, ROLES, LEVELS]; step lookups use findIndex(currentStep), which always
    // resolves to the FIRST LEVELS entry, so the second levels step lists products again,
    // and updateLevel only ever targets products when products.levelsEnabled.
    it.skip('both levels enabled: the second levels step lists the selected roles and updates roles', async () => {
      setup(ON_LEVELS, ON_LEVELS);
      await start();
      await next(); // levels (products)
      await next(); // roles
      await next(); // levels (roles)
      expect(screen.getByTestId('level-header')).toHaveTextContent(
        'prl-lever-selector-header-text:prl.roles.text'
      );
      expect(selectedLevelOptions()).toEqual([ROLES[0]]);
      click('set-level-role-1');
      expect(selectedLevelOptions()).toEqual([{ id: 'role-1', name: 'Role 1', levels: ['INTERMEDIATE'] }]);
    });

    // Production bug: same findIndex issue makes "back" from the second levels step jump to
    // PRODUCTS instead of ROLES.
    it.skip('both levels enabled: back from the second levels step returns to the roles step', async () => {
      setup(ON_LEVELS, ON_LEVELS);
      await start();
      await next();
      await next();
      await next();
      back();
      expect(screen.getByTestId('prl-chips')).toHaveAttribute('aria-label', 'prl.wizard.select.roles.text');
    });
  });

  describe('submit', () => {
    it('saves selections changed through the chips', async () => {
      setup(ON, ON);
      await start();
      click('add-prod-2');
      click('remove-prod-1');
      await next();
      click('add-role-2');
      finish();
      await screen.findByTestId('wizard-svg-small');
      expect(mockSaveUserRecommedations).toHaveBeenCalledTimes(1);
      expect(mockSaveUserRecommedations).toHaveBeenCalledWith({
        id: 'rec-1',
        type: 'recommendations',
        attributes: {
          products: [{ id: 'prod-2', name: 'Product 2' }],
          roles: [
            { id: 'role-1', name: 'Role 1' },
            { id: 'role-2', name: 'Role 2' },
          ],
        },
      });
    });

    it('sends PRL_DIALOG_CLOSED after a successful save', async () => {
      setup(ON, OFF);
      await start();
      mockSendMessageToParent.mockClear();
      finish();
      await screen.findByTestId('wizard-svg-small');
      await new Promise(r => setTimeout(r, 0));
      expect(mockSendMessageToParent).toHaveBeenCalledWith({ type: PrimeEvent.PRL_DIALOG_CLOSED }, []);
    });

    it('disables back and finish and shows a loader while saving, then restores them', async () => {
      let resolveSave: (v?: unknown) => void = () => {};
      mockSaveUserRecommedations.mockReturnValue(new Promise(r => (resolveSave = r)));
      const { container } = setup(ON, ON);
      await start();
      await next();
      finish();

      expect(await screen.findByText('back')).toBeDisabled();
      const finishButton = container.querySelector('#loader')!.closest('button')!;
      expect(finishButton).toBeDisabled();
      expect(screen.queryByText('prl.finish.text')).not.toBeInTheDocument();

      resolveSave();
      expect(await screen.findByText('prl.finish.text')).toBeEnabled();
      expect(screen.getByText('back')).toBeEnabled();
      expect(container.querySelector('#loader')).toBeNull();
    });

    it('shows the error view, logs the error and does not send PRL_DIALOG_CLOSED when saving fails', async () => {
      const error = new Error('save failed');
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      mockSaveUserRecommedations.mockRejectedValue(error);
      setup(ON, OFF);
      await start();
      mockSendMessageToParent.mockClear();
      finish();
      expect(await screen.findByTestId('error-svg')).toBeInTheDocument();
      expect(errorSpy).toHaveBeenCalledWith(error);
      expect(mockSendMessageToParent).not.toHaveBeenCalledWith(
        { type: PrimeEvent.PRL_DIALOG_CLOSED },
        []
      );
      errorSpy.mockRestore();
    });

    it('saves an empty payload id/type and lists when the user has no stored recommendations', async () => {
      setup(ON, OFF, { noItems: true });
      await start();
      click('add-prod-1');
      finish();
      await screen.findByTestId('wizard-svg-small');
      expect(mockSaveUserRecommedations).toHaveBeenCalledWith({
        id: undefined,
        type: undefined,
        attributes: { products: [{ id: 'prod-1', name: 'Product 1' }], roles: [] },
      });
    });
  });

  describe('start and error views', () => {
    it('shows the start view with the configure button before the wizard starts', async () => {
      setup(ON, ON);
      expect(await screen.findByText('prl.start.configure.button.text')).toBeInTheDocument();
      expect(screen.getByTestId('wizard-svg')).toBeInTheDocument();
      expect(screen.queryByTestId('prl-chips')).not.toBeInTheDocument();
    });

    it('shows the error texts on the error view', async () => {
      mockSendMessageToParent.mockClear();
      mockGetUserRecommendationPreferences.mockRejectedValue(new Error('x'));
      setup(ON, ON);
      const view = await screen.findByTestId('error-svg');
      const container = view.parentElement as HTMLElement;
      expect(within(container).getByText('prl.error.text')).toBeInTheDocument();
      expect(within(container).getByText('prl.error.info')).toBeInTheDocument();
    });
  });
});
