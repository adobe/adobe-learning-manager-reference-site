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
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/extend-expect';
import { Provider as SpectrumProvider, defaultTheme } from '@adobe/react-spectrum';
import ALMTooltip from '@components/Common/ALMTooltip/ALMTooltip';

jest.mock('../../../almLib/utils/icons/AlmTooltip', () => ({
  ALM_TOOLTIP: jest.fn(() => <svg data-testid="alm-tooltip-icon" />),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn((key: string) => key),
}));

import { ALM_TOOLTIP } from '@utils/icons/AlmTooltip';
import { GetTranslation } from '@utils/translationService';

function renderTooltip(message: string) {
  return render(
    <SpectrumProvider theme={defaultTheme}>
      <ALMTooltip message={message} />
    </SpectrumProvider>
  );
}

describe('ALMTooltip', () => {
  beforeEach(() => {
    // jest config has resetMocks: true, which clears jest.fn() implementations
    // before every test - re-establish it so the mocked icon still renders.
    (ALM_TOOLTIP as jest.Mock).mockImplementation(() => <svg data-testid="alm-tooltip-icon" />);
    (GetTranslation as jest.Mock).mockImplementation((key: string) => key);
  });

  it('renders_messageText_inDOM', () => {
    renderTooltip('Helpful information');
    expect(screen.getByText('Helpful information')).toBeInTheDocument();
  });

  it('renders_emptyMessage_withoutCrashing', () => {
    const { container } = renderTooltip('');
    expect(container.querySelector('.showOnHover')).toBeInTheDocument();
  });

  it('renders_icon_viaALM_TOOLTIP', () => {
    renderTooltip('Test');
    // Verifies the component calls ALM_TOOLTIP() to render the icon;
    // what the icon renders is ALM_TOOLTIP's own responsibility
    expect(ALM_TOOLTIP).toHaveBeenCalled();
  });

  it('updatesMessage_whenPropChanges', () => {
    const { rerender } = renderTooltip('Initial');
    expect(screen.getByText('Initial')).toBeInTheDocument();

    rerender(
      <SpectrumProvider theme={defaultTheme}>
        <ALMTooltip message="Updated" />
      </SpectrumProvider>
    );

    expect(screen.getByText('Updated')).toBeInTheDocument();
    expect(screen.queryByText('Initial')).not.toBeInTheDocument();
  });

  it('rendersFocusableTrigger_withRoleNameAndDescription', () => {
    const { container } = renderTooltip('Helpful information');
    const trigger = container.querySelector('.showOnHover')!;

    // Focusable info affordance (span, not a button): role + name + describedby.
    expect(trigger).toBeInTheDocument();
    expect(trigger.tagName).toBe('SPAN');
    expect(trigger).toHaveAttribute('role', 'img');
    expect(trigger).toHaveAttribute('tabindex', '0');
    expect(trigger).toHaveAttribute('aria-label', 'text.moreInformation');

    // Verify aria-describedby resolves to a real element that actually carries
    // the message text - not just that the attribute is present.
    const describedById = trigger.getAttribute('aria-describedby');
    expect(describedById).toBeTruthy();
    const describedByElement = container.querySelector(`#${describedById}`);
    expect(describedByElement).not.toBeNull();
    expect(describedByElement).toHaveTextContent('Helpful information');
  });

  it('twoInstances_haveUniqueDescribedByIds', () => {
    const { container: first } = renderTooltip('First message');
    const { container: second } = renderTooltip('Second message');

    const firstId = first.querySelector('.showOnHover')!.getAttribute('aria-describedby');
    const secondId = second.querySelector('.showOnHover')!.getAttribute('aria-describedby');

    expect(firstId).toBeTruthy();
    expect(secondId).toBeTruthy();
    expect(firstId).not.toEqual(secondId);
  });

  it('click_doesNotBubbleToClickableAncestor', () => {
    // The tooltip can render inside a clickable ancestor (e.g. a module header
    // with role="button"). Clicking the "!" must NOT trigger the ancestor's
    // onClick (which would otherwise launch the player) — the button calls
    // stopPropagation. Removing that onClick makes this test fail.
    const ancestorClick = jest.fn();
    const { container } = render(
      <SpectrumProvider theme={defaultTheme}>
        <div onClick={ancestorClick} data-testid="ancestor">
          <ALMTooltip message="Info" />
        </div>
      </SpectrumProvider>
    );

    fireEvent.click(container.querySelector('.showOnHover')!);

    expect(ancestorClick).not.toHaveBeenCalled();
  });
});
