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
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import ALMActiveFields from '@components/ActiveFields/ALMActiveFields';

jest.mock('@react-spectrum/provider', () => ({
  Provider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock('@react-spectrum/theme-light', () => ({ theme: {} }));
jest.mock('@react-stately/collections', () => ({
  Item: ({ children }: any) => <span data-testid="picker-item">{children}</span>,
}));
jest.mock('@react-spectrum/textfield', () => ({
  TextField: ({ value, placeholder, onChange }: any) => (
    <input
      data-testid="text-field"
      data-raw={value === undefined ? 'undefined' : value === null ? 'null' : `v:${value}`}
      placeholder={placeholder}
      value={value}
      onChange={(e: any) => onChange(e.target.value)}
    />
  ),
}));
jest.mock('@react-spectrum/picker', () => ({
  Picker: ({ items, children, selectedKey, onSelectionChange }: any) => (
    <div
      data-testid="picker"
      data-selected={selectedKey === null ? 'null' : String(selectedKey)}
      data-items={JSON.stringify(items)}
    >
      <button data-testid="pick-b" onClick={() => onSelectionChange('b')} />
      {items.map((item: any) => (
        <div key={item.id}>{children(item)}</div>
      ))}
    </div>
  ),
}));
jest.mock('@react-spectrum/switch', () => ({
  Switch: ({ isSelected, onChange }: any) => (
    <input
      type="checkbox"
      role="switch"
      data-selected={String(isSelected)}
      checked={!!isSelected}
      onChange={(e: any) => onChange(e.target.checked)}
    />
  ),
}));

const onActiveFieldUpdate = jest.fn();
const onSwitchValueUpdate = jest.fn();
const updateSelectedMultiValues = jest.fn();

const field = (name: string, allowedValues: string[], isMultiValue: boolean) => ({
  name,
  allowedValues,
  isMultiValue,
});

const renderFields = (props: any = {}) =>
  render(
    <IntlProvider locale="en-US" onError={() => undefined}>
      <ALMActiveFields
        activeFields="Dept"
        description="Desc text"
        title="Title text"
        user={{} as any}
        accountActiveFields={{ fields: [field('Dept', [], false)] } as any}
        onActiveFieldUpdate={onActiveFieldUpdate}
        onSwitchValueUpdate={onSwitchValueUpdate}
        updateSelectedMultiValues={updateSelectedMultiValues}
        userFieldData={undefined}
        predefinedMultiValues={undefined}
        {...props}
      />
    </IntlProvider>
  );

const MULTI_LABEL = /Supports one or more/;

describe('ALMActiveFields', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  describe('section & field filtering', () => {
    it('render_withTitle_showsTitleAndDescription', () => {
      renderFields();
      expect(screen.getByText('Title text')).toBeInTheDocument();
      expect(screen.getByText('Desc text')).toBeInTheDocument();
    });

    it('render_emptyTitle_rendersNothing', () => {
      const { container } = renderFields({ title: '' });
      expect(container.innerHTML).toBe("");
    });

    it('render_configuredFieldsWithSpaces_showsOnlyConfiguredFields', () => {
      renderFields({
        activeFields: 'Dept ,  Region',
        accountActiveFields: {
          fields: [field('Dept', [], false), field('Other', [], false), field('Region', [], false)],
        },
      });
      expect(screen.getByText('Dept')).toBeInTheDocument();
      expect(screen.getByText('Region')).toBeInTheDocument();
      expect(screen.queryByText('Other')).toBeNull();
      expect(screen.getAllByTestId('text-field')).toHaveLength(2);
    });

    it('render_emptyActiveFieldsConfig_showsNoFields', () => {
      renderFields({ activeFields: '' });
      expect(screen.getByText('Title text')).toBeInTheDocument();
      expect(screen.queryByTestId('text-field')).toBeNull();
    });

    it('render_accountWithoutFields_showsNoFieldsAndDoesNotThrow', () => {
      renderFields({ accountActiveFields: {} });
      expect(screen.getByText('Desc text')).toBeInTheDocument();
      expect(screen.queryByTestId('text-field')).toBeNull();
    });
  });

  describe('free text single value (no allowed values, not multi)', () => {
    it('render_freeText_showsSingleTextFieldWithTypeHerePlaceholder', () => {
      renderFields();
      const input = screen.getByTestId('text-field');
      expect(input).toHaveAttribute('placeholder', 'Type here...');
      expect(screen.getAllByTestId('text-field')).toHaveLength(1);
      expect(screen.queryByTestId('picker')).toBeNull();
      expect(screen.queryByRole('switch')).toBeNull();
      expect(screen.queryByText(MULTI_LABEL)).toBeNull();
    });

    it('render_userValuePresent_prefillsTextField', () => {
      renderFields({ userFieldData: { fields: { Dept: 'Sales' } } });
      expect(screen.getByTestId('text-field')).toHaveValue('Sales');
    });

    it.each([
      ['undefined userFieldData', undefined],
      ['undefined fields', {}],
      ['empty fields object', { fields: {} }],
      ['field not set', { fields: { Other: 'x' } }],
    ])('render_%s_textFieldEmpty', (_n, userFieldData) => {
      renderFields({ userFieldData });
      expect(screen.getByTestId('text-field')).toHaveValue('');
      expect(screen.getByTestId('text-field')).toHaveAttribute('data-raw', 'v:');
    });

    it('change_typing_callsOnActiveFieldUpdateWithValueAndName', () => {
      renderFields();
      fireEvent.change(screen.getByTestId('text-field'), { target: { value: 'HR' } });
      expect(onActiveFieldUpdate).toHaveBeenCalledTimes(1);
      expect(onActiveFieldUpdate).toHaveBeenCalledWith('HR', 'Dept');
    });
  });

  describe('free text multi value (no allowed values, multi)', () => {
    const multiText = { fields: [field('Dept', [], true)] };

    it('render_multiFreeText_showsOneTextFieldWithCommaPlaceholderAndLabel', () => {
      renderFields({ accountActiveFields: multiText });
      expect(screen.getAllByTestId('text-field')).toHaveLength(1);
      expect(screen.getByTestId('text-field')).toHaveAttribute(
        'placeholder',
        'Use comma to separate multiple values'
      );
      expect(screen.getByText(MULTI_LABEL)).toBeInTheDocument();
      expect(screen.queryByTestId('picker')).toBeNull();
      expect(screen.queryByRole('switch')).toBeNull();
    });

    it('render_multiFreeText_prefillsUserValue', () => {
      renderFields({
        accountActiveFields: multiText,
        userFieldData: { fields: { Dept: 'a,b' } },
      });
      expect(screen.getByTestId('text-field')).toHaveValue('a,b');
    });

    it('render_multiFreeTextNoUserValue_passesEmptyStringNotUndefined', () => {
      renderFields({ accountActiveFields: multiText, userFieldData: { fields: { Other: 'x' } } });
      expect(screen.getByTestId('text-field')).toHaveAttribute('data-raw', 'v:');
    });

    it('change_multiFreeTextTyping_callsOnActiveFieldUpdate', () => {
      renderFields({ accountActiveFields: multiText });
      fireEvent.change(screen.getByTestId('text-field'), { target: { value: 'x,y' } });
      expect(onActiveFieldUpdate).toHaveBeenCalledTimes(1);
      expect(onActiveFieldUpdate).toHaveBeenCalledWith('x,y', 'Dept');
    });
  });

  describe('dropdown (allowed values, not multi)', () => {
    const dropdown = { fields: [field('Dept', ['a', 'b'], false)] };

    it('render_dropdown_showsPickerWithIdNameItemsAndNoOtherControls', () => {
      renderFields({ accountActiveFields: dropdown });
      const picker = screen.getByTestId('picker');
      expect(JSON.parse(picker.getAttribute('data-items')!)).toEqual([
        { id: 'a', name: 'a' },
        { id: 'b', name: 'b' },
      ]);
      expect(within(picker).getAllByTestId('picker-item').map(i => i.textContent)).toEqual(['a', 'b']);
      expect(screen.queryByTestId('text-field')).toBeNull();
      expect(screen.queryByRole('switch')).toBeNull();
      expect(screen.queryByText(MULTI_LABEL)).toBeNull();
    });

    it('render_dropdownWithUserValue_selectsIt', () => {
      renderFields({
        accountActiveFields: dropdown,
        userFieldData: { fields: { Dept: 'b' } },
      });
      expect(screen.getByTestId('picker')).toHaveAttribute('data-selected', 'b');
    });

    it.each([
      ['undefined userFieldData', undefined],
      ['undefined fields', {}],
      ['empty fields object', { fields: {} }],
    ])('render_dropdown_%s_selectedKeyNull', (_n, userFieldData) => {
      renderFields({ accountActiveFields: dropdown, userFieldData });
      expect(screen.getByTestId('picker')).toHaveAttribute('data-selected', 'null');
    });

    it('select_option_callsOnActiveFieldUpdateWithKeyAndName', () => {
      renderFields({ accountActiveFields: dropdown });
      fireEvent.click(screen.getByTestId('pick-b'));
      expect(onActiveFieldUpdate).toHaveBeenCalledTimes(1);
      expect(onActiveFieldUpdate).toHaveBeenCalledWith('b', 'Dept');
    });
  });

  describe('predefined multi values (allowed values, multi)', () => {
    const predefined = { fields: [field('Dept', ['a', 'b'], true)] };

    it('render_predefinedMulti_showsLabelAndSwitchRowPerValueWithoutTextOrPicker', () => {
      renderFields({ accountActiveFields: predefined, predefinedMultiValues: new Map() });
      expect(screen.getByText(MULTI_LABEL)).toBeInTheDocument();
      expect(screen.getAllByRole('switch')).toHaveLength(2);
      expect(screen.getByText('a')).toBeInTheDocument();
      expect(screen.getByText('b')).toBeInTheDocument();
      expect(screen.getAllByText('No')).toHaveLength(2);
      expect(screen.getAllByText('Yes')).toHaveLength(2);
      expect(screen.queryByTestId('text-field')).toBeNull();
      expect(screen.queryByTestId('picker')).toBeNull();
    });

    it('render_selectedValue_switchOnAndYesBoldNoNormal', () => {
      renderFields({
        accountActiveFields: predefined,
        predefinedMultiValues: new Map([['a', true]]),
      });
      const [switchA, switchB] = screen.getAllByRole('switch');
      expect(switchA).toHaveAttribute('data-selected', 'true');
      expect(switchB).not.toBeChecked();
      const [noA, noB] = screen.getAllByText('No');
      const [yesA, yesB] = screen.getAllByText('Yes');
      expect(noA).toHaveStyle('font-weight: normal');
      expect(yesA).toHaveStyle('font-weight: bold');
      expect(noB).toHaveStyle('font-weight: bold');
      expect(yesB).toHaveStyle('font-weight: normal');
    });

    it('render_noPredefinedMap_allSwitchesOffAndDoesNotThrow', () => {
      renderFields({ accountActiveFields: predefined, predefinedMultiValues: undefined });
      screen.getAllByRole('switch').forEach(s => expect(s).not.toBeChecked());
      screen.getAllByText('No').forEach(n => expect(n).toHaveStyle('font-weight: bold'));
    });

    it('toggle_switch_updatesSelectedMultiValuesAndSwitchValueUpdate', () => {
      renderFields({ accountActiveFields: predefined, predefinedMultiValues: new Map() });
      fireEvent.click(screen.getAllByRole('switch')[1]);
      expect(updateSelectedMultiValues).toHaveBeenCalledTimes(1);
      expect(updateSelectedMultiValues).toHaveBeenCalledWith('b', true);
      expect(onSwitchValueUpdate).toHaveBeenCalledTimes(1);
      expect(onSwitchValueUpdate).toHaveBeenCalledWith('b', true, 'Dept');
      expect(onActiveFieldUpdate).not.toHaveBeenCalled();
    });
  });

  it('render_mixedFields_eachRendersItsOwnControl', () => {
    renderFields({
      activeFields: 'T,D,M,P',
      accountActiveFields: {
        fields: [
          field('T', [], false),
          field('D', ['a'], false),
          field('M', [], true),
          field('P', ['x'], true),
        ],
      },
      predefinedMultiValues: new Map(),
    });
    expect(screen.getAllByTestId('text-field')).toHaveLength(2);
    expect(screen.getAllByTestId('picker')).toHaveLength(1);
    expect(screen.getAllByRole('switch')).toHaveLength(1);
    expect(screen.getAllByText(MULTI_LABEL)).toHaveLength(2);
  });
});
