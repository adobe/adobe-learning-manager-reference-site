/**
Copyright 2026 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import React from 'react';
import { render } from '@testing-library/react';

// @testing-library/react v9 has no built-in renderHook; this minimal version supports
// initialProps + rerender(props) + unmount, which the channel hook specs need.
export function renderHook<T, P>(hookCallback: (props: P) => T, options: { initialProps: P }) {
  const result: { current: T } = { current: undefined as unknown as T };
  function TestComponent({ hookProps }: { hookProps: P }) {
    result.current = hookCallback(hookProps);
    return null;
  }
  const utils = render(<TestComponent hookProps={options.initialProps} />);
  return {
    result,
    rerender: (props: P) => utils.rerender(<TestComponent hookProps={props} />),
    unmount: () => utils.unmount(),
  };
}
