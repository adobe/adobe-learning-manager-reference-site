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
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ALMWidgetEmptyState } from '@components/CustomPages/ALMWidgetEmptyState';

describe('ALMWidgetEmptyState', () => {
  it('renders icon, title, description and an actionable button when all props are provided', () => {
    const onAction = jest.fn();
    render(
      <ALMWidgetEmptyState
        icon={<span data-testid="icon" />}
        title="Nothing saved yet"
        description="Save trainings to see them here"
        actionLabel="Browse catalog"
        onAction={onAction}
      />
    );

    expect(screen.getByTestId('icon')).toBeInTheDocument();
    expect(screen.getByText('Nothing saved yet')).toBeInTheDocument();
    expect(screen.getByText('Save trainings to see them here')).toBeInTheDocument();

    const button = screen.getByText(/Browse catalog/).closest('button');
    fireEvent.click(button!);
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('omits the description when none is provided', () => {
    render(<ALMWidgetEmptyState icon={<span data-testid="icon" />} title="Nothing saved yet" />);

    expect(screen.queryByText('Save trainings to see them here')).not.toBeInTheDocument();
  });

  it('omits the action button when actionLabel or onAction is missing', () => {
    const { container } = render(
      <ALMWidgetEmptyState icon={<span data-testid="icon" />} title="Nothing saved yet" />
    );

    expect(container.querySelector('button')).not.toBeInTheDocument();
  });

  it('omits the action button when only actionLabel is provided', () => {
    const { container } = render(
      <ALMWidgetEmptyState icon={<span />} title="Nothing saved yet" actionLabel="Browse catalog" />
    );

    expect(container.querySelector('button')).not.toBeInTheDocument();
    expect(screen.queryByText(/Browse catalog/)).not.toBeInTheDocument();
  });

  it('omits the action button when only onAction is provided', () => {
    const { container } = render(
      <ALMWidgetEmptyState icon={<span />} title="Nothing saved yet" onAction={jest.fn()} />
    );

    expect(container.querySelector('button')).not.toBeInTheDocument();
  });
});
