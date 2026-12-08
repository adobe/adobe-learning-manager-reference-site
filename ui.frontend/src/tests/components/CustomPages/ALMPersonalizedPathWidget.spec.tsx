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
import { render, screen } from '@testing-library/react';
import ALMPersonalizedPathWidget from '@components/CustomPages/ALMPersonalizedPathWidget';
import { useUserContext } from '@contextProviders/userContextProvider';
import { GetTranslation } from '@utils/translationService';

const mockPrimeStrip = jest.fn();

jest.mock('@contextProviders/userContextProvider');
jest.mock('@utils/translationService');

jest.mock('@components/Widgets/ALMPrimeStrip', () => ({
  ALMPrimeStrip: (props: any) => {
    mockPrimeStrip(props);
    return <div data-testid="prime-strip" />;
  },
}));

const widget = { id: 'widget-1', attributes: { pageSize: 5 } } as any;

describe('ALMPersonalizedPathWidget', () => {
  beforeEach(() => {
    (GetTranslation as jest.Mock).mockImplementation((key: string) => `t:${key}`);
  });

  it('passesTranslatedTitleAndDescriptionKeyedByWidgetIdToStrip', () => {
    (useUserContext as jest.Mock).mockReturnValue({ user: { id: 'u1', account: { id: 'a1' } } });

    render(<ALMPersonalizedPathWidget widget={widget} />);

    expect(screen.getByTestId('prime-strip')).toBeInTheDocument();
    const { widget: stripWidget } = mockPrimeStrip.mock.calls[0][0];
    expect(stripWidget.attributes.title).toBe('t:widget-1.title');
    expect(stripWidget.attributes.description).toBe('t:widget-1.description');
  });

  it('preservesExistingWidgetAttributesAndFields', () => {
    (useUserContext as jest.Mock).mockReturnValue({ user: { id: 'u1', account: { id: 'a1' } } });

    render(<ALMPersonalizedPathWidget widget={widget} />);

    const { widget: stripWidget } = mockPrimeStrip.mock.calls[0][0];
    expect(stripWidget.id).toBe('widget-1');
    expect(stripWidget.attributes.pageSize).toBe(5);
  });

  it('passesUserAndAccountFromContextToStrip', () => {
    const user = { id: 'u1', account: { id: 'a1' } };
    (useUserContext as jest.Mock).mockReturnValue({ user });

    render(<ALMPersonalizedPathWidget widget={widget} />);

    const props = mockPrimeStrip.mock.calls[0][0];
    expect(props.user).toBe(user);
    expect(props.account).toBe(user.account);
  });

  it('noUserContext_rendersStripWithUndefinedUserAndAccount', () => {
    (useUserContext as jest.Mock).mockReturnValue(undefined);

    render(<ALMPersonalizedPathWidget widget={widget} />);

    const props = mockPrimeStrip.mock.calls[0][0];
    expect(props.user).toBeUndefined();
    expect(props.account).toBeUndefined();
    expect(screen.getByTestId('prime-strip')).toBeInTheDocument();
  });
});
