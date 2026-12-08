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

export function PLUS_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <mask
        id="mask0_5684_4213"
        style={{ maskType: 'alpha' }}
        maskUnits="userSpaceOnUse"
        x={0}
        y={0}
        width={18}
        height={18}
      >
        <path
          d="M14.625 8.32501H9.67495V3.37501C9.67495 3.00236 9.37261 2.70001 8.99995 2.70001C8.6273 2.70001 8.32495 3.00236 8.32495 3.37501V8.32501H3.37495C3.0023 8.32501 2.69995 8.62736 2.69995 9.00001C2.69995 9.37267 3.0023 9.67501 3.37495 9.67501H8.32495V14.625C8.32495 14.9977 8.6273 15.3 8.99995 15.3C9.37261 15.3 9.67495 14.9977 9.67495 14.625V9.67501H14.625C14.9976 9.67501 15.3 9.37267 15.3 9.00001C15.3 8.62736 14.9976 8.32501 14.625 8.32501Z"
          fill="#292929"
        />
      </mask>
      <g mask="url(#mask0_5684_4213)">
        <rect width={18} height={18} fill="white" />
      </g>
    </svg>
  );
}
