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
import { render, screen, fireEvent, within } from '@testing-library/react';
import { Provider, defaultTheme } from '@adobe/react-spectrum';
import MobileTrainingActions from '@components/TrainingOverview/PrimeTrainingPageMetadata/MobileTrainingActions';

beforeAll(() => {
  CSS.escape = (value: string) =>
    String(value).replace(/[^a-zA-Z0-9_-]/g, character => '\\' + character);
});

const makeActions = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `action-${index}`,
    label: `Action ${index}`,
    visible: true,
    render: jest.fn(() => <button>{`Action ${index}`}</button>),
    onAction: jest.fn(),
  }));

const renderActions = (actions: ReturnType<typeof makeActions>) =>
  render(
    <Provider theme={defaultTheme}>
      <MobileTrainingActions actions={actions} menuLabel="Actions">
        <button>Enroll</button>
      </MobileTrainingActions>
    </Provider>
  );

describe('MobileTrainingActions', () => {
  it('excludes invisible actions before deciding whether overflow is needed', () => {
    const actions = makeActions(4);
    actions[0].visible = false;
    renderActions(actions);
    expect(actions[0].render).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Action 0' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Actions' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Action 3' })).toBeVisible();
  });

  it('moves actions between inline controls and overflow when eligibility changes', async () => {
    const actions = makeActions(4);
    const { rerender } = renderActions(actions);
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    expect(await screen.findByRole('menu')).toBeVisible();
    const view = (count: number) => (
      <Provider theme={defaultTheme}>
        <MobileTrainingActions actions={actions.slice(0, count)} menuLabel="Actions">
          <button>Enroll</button>
        </MobileTrainingActions>
      </Provider>
    );
    rerender(view(3));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Actions' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Action 2' })).toBeVisible();
    rerender(view(4));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    fireEvent.click(
      within(await screen.findByRole('menu')).getByRole('menuitem', { name: 'Action 3' })
    );
    expect(actions[3].onAction).toHaveBeenCalledTimes(1);
  });

  it('keeps three secondary actions inline without an overflow menu', () => {
    renderActions(makeActions(3));
    expect(screen.getByRole('button', { name: 'Enroll' })).toBeVisible();
    for (const index of [0, 1, 2]) {
      expect(screen.getByRole('button', { name: `Action ${index}` })).toBeVisible();
    }
    expect(screen.queryByRole('button', { name: 'Actions' })).not.toBeInTheDocument();
  });

  it('keeps two icons and moves remaining actions into an operable menu', async () => {
    const actions = makeActions(4);
    renderActions(actions);
    expect(screen.getByRole('button', { name: 'Action 1' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Action 2' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Action 3' })).not.toBeInTheDocument();
    expect(actions[2].render).not.toHaveBeenCalled();
    expect(actions[3].render).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const menu = await screen.findByRole('menu');
    expect(menu).toHaveAttribute('id', 'alm-training-actions-menu');
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Action 3' }));
    expect(actions[3].onAction).toHaveBeenCalledTimes(1);
    expect(actions[2].onAction).not.toHaveBeenCalled();
    expect(actions[3].render).not.toHaveBeenCalled();
  });

  it('keeps disabled overflow actions unavailable', async () => {
    const actions = makeActions(5).map((action, index) => ({ ...action, disabled: index === 3 }));
    renderActions(actions);
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const menu = await screen.findByRole('menu');
    const disabledAction = within(menu).getByRole('menuitem', { name: 'Action 3' });
    expect(disabledAction).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(disabledAction);
    expect(actions[3].onAction).not.toHaveBeenCalled();
    expect(within(menu).getByRole('menuitem', { name: 'Action 4' })).toBeVisible();
  });
});
