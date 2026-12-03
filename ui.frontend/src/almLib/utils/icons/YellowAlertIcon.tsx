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

export function YELLOW_ALERT_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20.108"
      height="20"
      viewBox="0 0 20.108 20"
      className={className}
      {...rest}
    >
      <g id="Group_24" data-name="Group 24" transform="translate(0 0)">
        <rect
          id="Canvas"
          width="20"
          height="20"
          transform="translate(0 0)"
          fill="#ffad13"
          opacity="0"
        />
        <path
          id="Path_18621"
          data-name="Path 18621"
          d="M9.622,1.322.208,18.169a.563.563,0,0,0,.491.837h18.83a.563.563,0,0,0,.491-.837L10.605,1.322a.563.563,0,0,0-.983,0ZM11.24,16.474a.281.281,0,0,1-.281.281H9.27a.281.281,0,0,1-.281-.281V14.785A.281.281,0,0,1,9.27,14.5h1.688a.281.281,0,0,1,.281.281Zm0-3.377a.281.281,0,0,1-.281.281H9.27a.281.281,0,0,1-.281-.281V6.343a.281.281,0,0,1,.281-.281h1.688a.281.281,0,0,1,.281.281Z"
          transform="translate(0.017 -0.132)"
          fill="#ffad13"
        />
      </g>
    </svg>
  );
}
