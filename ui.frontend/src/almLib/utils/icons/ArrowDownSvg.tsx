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

import type { SVGProps } from 'react';

export function ARROW_DOWN_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      style={{ width: '18px' }}
      className={className}
      {...rest}
    >
      <path d="m150.5 172.62 62.128-62.72a5.526 5.526 0 0 1 3.837-1.476 5.011 5.011 0 0 1 3.689 1.476l13.724 13.724a5.252 5.252 0 0 1 1.623 3.837 4.778 4.778 0 0 1-1.623 3.689l-79.687 80.13a5.237 5.237 0 0 1-3.837 1.624 4.773 4.773 0 0 1-3.689-1.624L66.977 131.3a5.521 5.521 0 0 1-1.476-3.837 5.013 5.013 0 0 1 1.476-3.69l13.871-13.724a5 5 0 0 1 7.379 0Z" />
    </svg>
  );
}
