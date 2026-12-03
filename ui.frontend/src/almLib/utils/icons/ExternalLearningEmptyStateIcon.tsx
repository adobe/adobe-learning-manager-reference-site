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

export function EXTERNAL_LEARNING_EMPTY_STATE_ICON({
  className,
  ...rest
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="110"
      height="82"
      viewBox="0 0 110 82"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        d="M54.957 17.003L31.3199 26.917"
        stroke="#909090"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <mask
        id="mask0_5684_5308"
        style={{ maskType: 'luminance' }}
        maskUnits="userSpaceOnUse"
        x={0}
        y={0}
        width={110}
        height={82}
      >
        <path d="M109.16 0H0V81.052H109.16V0Z" fill="white" />
      </mask>
      <g mask="url(#mask0_5684_5308)">
        <path
          d="M54.957 17L96.726 34.42L107.855 19.705C108.368 19.0063 108.218 18.0236 107.52 17.5102C107.418 17.4355 107.307 17.3733 107.191 17.325L68.1 1.11899C67.4353 0.844089 66.6688 1.05832 66.243 1.638L54.957 17Z"
          stroke="#909090"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.5081 34.413L1 18.774L43.172 36.258L54.827 51.628L96.832 34.385L96.813 61.643C96.8136 62.2796 96.4302 62.8536 95.842 63.097L55.235 79.933C54.8511 80.0931 54.4189 80.0931 54.035 79.933L13.425 63.094C12.8413 62.8524 12.4607 62.2828 12.4611 61.651V34.758"
          stroke="#909090"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M55.037 56.241V74.209"
          stroke="#909090"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19.226 37.717L46.525 49.381"
          stroke="#909090"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
