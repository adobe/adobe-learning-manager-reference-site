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

// Kept in its own file: useAlert's message/type live in module-level state that persists across
// tests in a file, so the pristine default render can only be observed in a fresh module registry.
import React from 'react';
import { act } from '@testing-library/react';
import ReactDOM from 'react-dom';
import { useAlert } from '@common/Alert/useAlert';

let mockRenderCalls: any[] = [];

jest.mock('react-dom', () => {
  const actual = jest.requireActual('react-dom');
  return {
    ...actual,
    render: (...args: any[]) => {
      mockRenderCalls.push(args);
      return actual.render(...args);
    },
  };
});

jest.mock('@common/Alert/AlertDialog', () => ({
  AlertDialog: () => null,
  AlertType: { success: 'success', error: 'error' },
}));

describe('useAlert initial state', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('beforeAnyAlmAlertCall_rendersHiddenDialogWithUnknownErrorMessageAndNoType', () => {
    const alertContainer = document.createElement('div');
    alertContainer.id = 'alertDialog';
    document.body.appendChild(alertContainer);
    function TestComponent() {
      useAlert();
      return null;
    }
    const host = document.createElement('div');
    document.body.appendChild(host);

    act(() => { ReactDOM.render(React.createElement(TestComponent), host); });

    const calls = mockRenderCalls.filter(call => call[1]?.id === 'alertDialog');
    expect(calls).toHaveLength(1);
    const props = calls[0][0].props;
    expect(props.message).toBe('Unknown Error');
    expect(props.show).toBe(false);
    expect(props.type).toBeUndefined();
  });
});
