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

export function NO_SKILL_INTEREST_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="111"
      height="82"
      viewBox="0 0 111 82"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <g clip-path="url(#clip0_4274_1146)">
        <path
          d="M55.8773 17.0029L32.2402 26.9169"
          stroke="#909090"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <mask
          id="mask0_4274_1146"
          style={{ maskType: 'luminance' }}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="111"
          height="82"
        >
          <path d="M110.08 0H0.92041V81.052H110.08V0Z" fill="white" />
        </mask>
        <g mask="url(#mask0_4274_1146)">
          <path
            d="M55.8774 17L97.6464 34.42L108.775 19.705C109.289 19.0063 109.139 18.0236 108.44 17.5102C108.338 17.4355 108.228 17.3733 108.111 17.325L69.0204 1.11902C68.3557 0.84412 67.5892 1.05835 67.1635 1.63803L55.8774 17Z"
            stroke="#909090"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M13.4285 34.4129L1.92041 18.7739L44.0924 36.2579L55.7474 51.6279L97.7524 34.3849L97.7334 61.6429C97.734 62.2795 97.3506 62.8536 96.7625 63.0969L56.1554 79.9329C55.7715 80.093 55.3394 80.093 54.9554 79.9329L14.3455 63.0939C13.7617 62.8523 13.3811 62.2827 13.3815 61.651V34.7579"
            stroke="#909090"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M55.9575 56.241V74.209"
            stroke="#909090"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M20.1465 37.717L47.4456 49.381"
            stroke="#909090"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </g>
      </g>
      <defs>
        <clipPath id="clip0_4274_1146">
          <rect width="109.16" height="81.052" fill="white" transform="translate(0.92041)" />
        </clipPath>
      </defs>
    </svg>
  );
}
