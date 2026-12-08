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

import { render, screen, fireEvent, act } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import { IntlProvider } from 'react-intl';
import ActiveFieldsContainter from '@components/ActiveFields/ActiveFieldsContainter';

const mockUseProfile = jest.fn();
const mockGetALMConfig = jest.fn();
const mockGetConfigurableAttributes = jest.fn();
const mockUpdateAccountActiveFields = jest.fn();
const mockSetUserFieldData = jest.fn();

// Captures the last set of props passed to ALMActiveFields — used to inspect
// predefinedMultiValues state after useEffect runs.
let mockCapturedProps: any = null;

jest.mock('@hooks', () => ({
  useProfile: () => mockUseProfile(),
}));

jest.mock('@utils/global', () => ({
  getALMConfig: () => mockGetALMConfig(),
  getConfigurableAttributes: (selector: string) => mockGetConfigurableAttributes(selector),
}));

jest.mock('@components/Common/ALMErrorBoundary', () => ({
  ALMErrorBoundary: ({ children }: any) => <>{children}</>,
}));

jest.mock('@components/ActiveFields/ALMActiveFields', () => ({
  __esModule: true,
  default: (props: any) => {
    mockCapturedProps = props;
    return <div data-testid="alm-active-fields">{String(props.title)}</div>;
  },
}));

const mockConfig = {
  mountingPoints: { activeFieldsContainer: '#active-fields-container' },
};

const mockAccountActiveFields = {
  fields: [
    { name: 'skills', allowedValues: ['React', 'TypeScript', 'Node.js'], isMultiValue: true },
  ],
};

const mockUser = {
  id: 'user-123',
  fields: { skills: ['React', 'TypeScript'] },
};

const renderComponent = () =>
  render(
    <IntlProvider locale="en" messages={{ 'alm.profile.fields.saveProfileChanges': 'Save Changes' }}>
      <ActiveFieldsContainter />
    </IntlProvider>
  );

describe('ActiveFieldsContainter gaps', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCapturedProps = null;
    mockGetALMConfig.mockReturnValue(mockConfig);
    mockGetConfigurableAttributes.mockReturnValue({
      section1ActiveFields: 'department',
      section1Description: 'Section 1 desc',
      section1Title: 'Section 1',
      section2ActiveFields: 'skills',
      section2Description: 'Section 2 desc',
      section2Title: 'Section 2',
    });
    mockUpdateAccountActiveFields.mockResolvedValue(undefined);
    mockUseProfile.mockReturnValue({
      profileAttributes: { user: mockUser, accountActiveFields: mockAccountActiveFields },
      updateAccountActiveFields: mockUpdateAccountActiveFields,
      userFieldData: { fields: {} },
      setUserFieldData: mockSetUserFieldData,
    });
  });

  const profileWith = (over: any = {}) => ({
    profileAttributes: { user: mockUser, accountActiveFields: mockAccountActiveFields, ...over.profileAttributes },
    updateAccountActiveFields: mockUpdateAccountActiveFields,
    userFieldData: over.userFieldData ?? { fields: {} },
    setUserFieldData: mockSetUserFieldData,
  });
  const map = () => mockCapturedProps.predefinedMultiValues as Map<any, any>;

  describe('onSwitchValueUpdate: switch-on branch', () => {
    it('switchOn_appendsToTheSharedFieldsArray_withoutCallingSetUserFieldData', () => {
      const userFieldData = { fields: {} as any };
      mockUseProfile.mockReturnValue(profileWith({ userFieldData }));
      renderComponent();

      act(() => mockCapturedProps.onSwitchValueUpdate('React', 'true', 'skills'));
      expect(userFieldData.fields.skills).toEqual(['React']);
      act(() => mockCapturedProps.onSwitchValueUpdate('Node', 'true', 'skills'));
      expect(userFieldData.fields.skills).toEqual(['React', 'Node']);
      expect(mockSetUserFieldData).not.toHaveBeenCalled();
    });

    it('switchOn_appendsToAnExistingArrayWithoutResettingIt', () => {
      const userFieldData = { fields: { skills: ['TypeScript'] } as any };
      mockUseProfile.mockReturnValue(profileWith({ userFieldData }));
      renderComponent();

      act(() => mockCapturedProps.onSwitchValueUpdate('React', 'true', 'skills'));
      expect(userFieldData.fields.skills).toEqual(['TypeScript', 'React']);
    });

    it('switchOn_thenSave_sendsTheMutatedFieldsToTheApi', async () => {
      const userFieldData = { fields: {} as any };
      mockUseProfile.mockReturnValue(profileWith({ userFieldData }));
      const { container } = renderComponent();

      act(() => mockCapturedProps.onSwitchValueUpdate('React', 'true', 'skills'));
      fireEvent.click(container.querySelector('.almButton.primary') as HTMLButtonElement);

      await waitFor(() =>
        expect(mockUpdateAccountActiveFields).toHaveBeenCalledWith({ skills: ['React'] }, 'user-123')
      );
    });

    it('switchOnForOneField_doesNotTouchOtherFields', () => {
      const userFieldData = { fields: { other: ['keep'] } as any };
      mockUseProfile.mockReturnValue(profileWith({ userFieldData }));
      renderComponent();

      act(() => mockCapturedProps.onSwitchValueUpdate('React', 'true', 'skills'));
      expect(userFieldData.fields).toEqual({ other: ['keep'], skills: ['React'] });
    });
  });

  describe('predefinedMultiValues init across several fields', () => {
    const multi = (name: string, allowedValues: string[], isMultiValue = true) => ({ name, allowedValues, isMultiValue });

    it('multipleFields_eachFieldContributesOnlyItsOwnAllowedSelections', () => {
      mockUseProfile.mockReturnValue(
        profileWith({
          profileAttributes: {
            user: { id: 'u', fields: { a: ['x', 'zzz'], b: ['p', 'x'] } },
            accountActiveFields: { fields: [multi('a', ['x', 'y']), multi('b', ['p', 'q'])] },
          },
        })
      );
      renderComponent();
      expect(Array.from(map().entries())).toEqual([
        ['x', true],
        ['p', true],
      ]);
    });

    it('fieldWithoutUserEntryAfterOneWithEntry_addsNothingNew', () => {
      mockUseProfile.mockReturnValue(
        profileWith({
          profileAttributes: {
            user: { id: 'u', fields: { a: ['x'] } },
            accountActiveFields: { fields: [multi('a', ['x', 'y']), multi('b', ['p', 'q'])] },
          },
        })
      );
      renderComponent();
      expect(Array.from(map().entries())).toEqual([['x', true]]);
    });

    it('fieldWithoutUserEntryBeforeOneWithEntry_isSkippedSafely', () => {
      mockUseProfile.mockReturnValue(
        profileWith({
          profileAttributes: {
            user: { id: 'u', fields: { b: ['p'] } },
            accountActiveFields: { fields: [multi('a', ['x', 'y']), multi('b', ['p', 'q'])] },
          },
        })
      );
      renderComponent();
      expect(Array.from(map().entries())).toEqual([['p', true]]);
    });

    it('fieldsWithoutAllowedValuesOrNotMultiValued_areIgnored', () => {
      mockUseProfile.mockReturnValue(
        profileWith({
          profileAttributes: {
            user: { id: 'u', fields: { none: ['n'], single: ['s'], ok: ['o'] } },
            accountActiveFields: {
              fields: [multi('none', []), multi('single', ['s'], false), multi('ok', ['o'])],
            },
          },
        })
      );
      renderComponent();
      expect(Array.from(map().entries())).toEqual([['o', true]]);
    });

    it('userFieldsPresentButNoAccountFields_yieldsEmptyMap', () => {
      mockUseProfile.mockReturnValue(
        profileWith({ profileAttributes: { user: { id: 'u', fields: { a: ['x'] } }, accountActiveFields: {} } })
      );
      renderComponent();
      expect(map().size).toBe(0);
    });
  });

  describe('save button visibility (showActiveFieldButton OR-fallback)', () => {
    const saveButton = (c: HTMLElement) => c.querySelector('.almButton.primary');

    it('accountFieldsNullish_fallsBackToUserFields', () => {
      mockUseProfile.mockReturnValue(
        profileWith({ profileAttributes: { user: { id: 'u', fields: ['department'] }, accountActiveFields: { fields: undefined } } })
      );
      const { container } = renderComponent();
      expect(saveButton(container)).not.toBeNull();
    });

    it('accountFieldsNullishAndUserFieldsNullish_hidesTheButton', () => {
      mockUseProfile.mockReturnValue(
        profileWith({ profileAttributes: { user: { id: 'u', fields: null }, accountActiveFields: { fields: undefined } } })
      );
      const { container } = renderComponent();
      expect(saveButton(container)).toBeNull();
    });

    it('accountFieldsEmptyArray_isTruthyAndDoesNotFallBack', () => {
      mockUseProfile.mockReturnValue(
        profileWith({ profileAttributes: { user: { id: 'u', fields: ['department'] }, accountActiveFields: { fields: [] } } })
      );
      const { container } = renderComponent();
      expect(saveButton(container)).toBeNull();
    });

    it('accountFieldsPresent_showsTheButtonEvenWithoutUserFields', () => {
      mockUseProfile.mockReturnValue(
        profileWith({ profileAttributes: { user: { id: 'u', fields: undefined }, accountActiveFields: { fields: [{ name: 'f', allowedValues: [] }] } } })
      );
      const { container } = renderComponent();
      expect(saveButton(container)).not.toBeNull();
    });
  });

  describe('getActiveFieldAttributes {} fallback', () => {
    it.each([undefined, null])('configurableAttributes_%s_rendersBothSectionsWithUndefinedProps', value => {
      mockGetConfigurableAttributes.mockReturnValue(value);
      renderComponent();
      expect(screen.getAllByTestId('alm-active-fields')).toHaveLength(2);
      expect(mockCapturedProps.title).toBeUndefined();
      expect(mockCapturedProps.activeFields).toBeUndefined();
    });
  });
});
