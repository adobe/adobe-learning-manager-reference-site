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

export function CUSTOM_CARD_LOADING_SVG({ className, ...rest }: SVGProps<SVGSVGElement> = {}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="280"
      height="110"
      viewBox="0 0 280 110"
      className={className}
      {...rest}
    >
      <rect
        id="Rectangle_68"
        data-name="Rectangle 68"
        width="280"
        height="110"
        rx="10"
        fill="#ddd"
      />
      <path
        id="Rectangle_69"
        data-name="Rectangle 69"
        d="M0,0H280a0,0,0,0,1,0,0V11a9,9,0,0,1-9,9H9a9,9,0,0,1-9-9V0A0,0,0,0,1,0,0Z"
        transform="translate(0 90)"
        fill="#F4F4F4"
      />
      <rect
        id="Rectangle_70"
        data-name="Rectangle 70"
        width="41"
        height="41"
        rx="3"
        transform="translate(225 14)"
        fill="#F4F4F4"
      />
      <rect
        id="Rectangle_71"
        data-name="Rectangle 71"
        width="98"
        height="13"
        rx="6.5"
        transform="translate(12 11)"
        fill="#F4F4F4"
      />
      <rect
        id="Rectangle_72"
        data-name="Rectangle 72"
        width="195"
        height="11"
        rx="5.5"
        transform="translate(12 31)"
        fill="#F4F4F4"
      />
      <rect
        id="Rectangle_73"
        data-name="Rectangle 73"
        width="129"
        height="11"
        rx="5.5"
        transform="translate(12 48)"
        fill="#F4F4F4"
      />
    </svg>
  );
}
