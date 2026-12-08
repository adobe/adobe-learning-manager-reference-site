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

export function Extension_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 18 18"
      className={className}
      {...rest}
    >
      <defs>
        <clipPath id="clip-NE_Icon">
          <rect width="18" height="18" />
        </clipPath>
      </defs>
      <g id="NE_Icon" data-name="NE Icon">
        <path
          id="Path_18747"
          data-name="Path 18747"
          d="M2,15.392V12.24H3.575A1.577,1.577,0,0,0,5.13,10.4,1.634,1.634,0,0,0,3.489,9.09H2V5.939a.788.788,0,0,1,.788-.788H5.939V3.575A1.577,1.577,0,0,1,7.783,2.021,1.634,1.634,0,0,1,9.09,3.659V5.148h3.151a.788.788,0,0,1,.788.788V9.09h1.489A1.634,1.634,0,0,1,16.157,10.4,1.577,1.577,0,0,1,14.6,12.24H13.029v3.152a.788.788,0,0,1-.788.788H9.878V14.6A1.577,1.577,0,0,0,8.034,13.05a1.634,1.634,0,0,0-1.307,1.641V16.18H2.788A.787.787,0,0,1,2,15.392Z"
          transform="translate(1 -0.089)"
        />
      </g>
    </svg>
  );
}
