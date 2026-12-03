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

export function STANDARD_COMPLETION_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      fill="none"
      viewBox="0 0 17 17"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <g clip-path="url(#a)">
        <path
          d="M14.155 3.571a7.45 7.45 0 0 0-5.14-2.554 7.47 7.47 0 0 0-5.442 1.83 7.45 7.45 0 0 0-2.554 5.14 7.45 7.45 0 0 0 1.83 5.441 7.45 7.45 0 0 0 5.664 2.573c1.81 0 3.54-.647 4.918-1.848 3.117-2.718 3.441-7.465.724-10.582m-1.656 2.694L8.396 11.72a.833.833 0 0 1-1.236.107l-2.8-2.629a.834.834 0 0 1 1.141-1.216l2.122 1.993 3.544-4.713A.833.833 0 1 1 12.5 6.265"
          clip-rule="evenodd"
          fill="green"
          fill-rule="evenodd"
        />
      </g>
      <defs>
        <clipPath id="a">
          <path fill="#fff" d="M1 1h15v15H1z" />
        </clipPath>
      </defs>
    </svg>
  );
}
