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

type OfflineIconProps = { text: string } & SVGProps<SVGSVGElement>;

export function OFFLINE_ICON({ text, className, ...rest }: OfflineIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="73.611"
      height="78.207"
      viewBox="0 0 73.611 78.207"
      aria-label={text}
      className={className}
      {...rest}
    >
      <g id="Group_174682" data-name="Group 174682" transform="translate(0 0.001)">
        <g id="Group_174683" data-name="Group 174683" transform="translate(0 -0.001)">
          <path
            id="Path_36648"
            data-name="Path 36648"
            d="M60.692,12.919A33.78,33.78,0,1,0,70.585,36.8a33.674,33.674,0,0,0-9.894-23.886M36.806,0A36.806,36.806,0,1,1,10.78,10.779,36.69,36.69,0,0,1,36.806,0"
            transform="translate(0 0.001)"
            style={{ fill: 'var(--prime-color-popup-color)' }}
          />
          <rect
            id="Rectangle_161140"
            data-name="Rectangle 161140"
            width="3.026"
            height="69.793"
            transform="translate(35.293 1.812)"
            style={{ fill: 'var(--prime-color-popup-color)' }}
          />
          <rect
            id="Rectangle_161141"
            data-name="Rectangle 161141"
            width="69.793"
            height="3.026"
            transform="translate(1.909 35.196)"
            style={{ fill: 'var(--prime-color-popup-color)' }}
          />
          <path
            id="Path_36649"
            data-name="Path 36649"
            d="M120.711,233.866q13.453,8.858,27.115,8.858t27.663-8.876l1.619,2.553q-14.742,9.349-29.283,9.349t-28.77-9.367Z"
            transform="translate(-111.479 -218.966)"
            style={{ fill: 'var(--prime-color-popup-color)' }}
          />
          <path
            id="Path_36650"
            data-name="Path 36650"
            d="M119.056,745.2q14.225-9.367,28.77-9.367t29.283,9.349l-1.619,2.553q-14-8.876-27.663-8.876t-27.115,8.858Z"
            transform="translate(-111.479 -689.011)"
            style={{ fill: 'var(--prime-color-popup-color)' }}
          />
          <path
            id="Path_36651"
            data-name="Path 36651"
            d="M301.967,29.968c-3-5.741-7.048-9.292-11.426-9.292s-8.424,3.551-11.426,9.292c-3.156,6.035-5.109,14.413-5.109,23.7s1.952,17.668,5.109,23.7c3,5.741,7.048,9.292,11.426,9.292s8.424-3.551,11.426-9.292c3.156-6.035,5.109-14.414,5.109-23.7s-1.952-17.668-5.109-23.7M290.541,17.65c5.59,0,10.568,4.174,14.1,10.923,3.376,6.454,5.463,15.33,5.463,25.1s-2.088,18.644-5.463,25.1c-3.53,6.749-8.508,10.923-14.1,10.923s-10.568-4.174-14.1-10.923c-3.376-6.454-5.463-15.331-5.463-25.1s2.088-18.644,5.463-25.1c3.53-6.749,8.508-10.923,14.1-10.923"
            transform="translate(-253.735 -16.527)"
            style={{ fill: 'var(--prime-color-popup-color)' }}
          />
          <path
            id="Path_36652"
            data-name="Path 36652"
            d="M626.561,695.543a16.972,16.972,0,1,1-16.972,16.972,16.972,16.972,0,0,1,16.972-16.972"
            transform="translate(-570.796 -651.28)"
            style={{ fill: 'var(--prime-background)' }}
            fill-rule="evenodd"
          />
          <path
            id="Path_36653"
            data-name="Path 36653"
            d="M666.928,738.654A14.229,14.229,0,1,1,652.7,752.883a14.229,14.229,0,0,1,14.229-14.229"
            transform="translate(-611.162 -691.647)"
            style={{ fill: 'var(--prime-color-popup-color)' }}
            fill-rule="evenodd"
          />
          <path
            id="Path_36654"
            data-name="Path 36654"
            d="M710.582,785.276a11.262,11.262,0,1,1-11.262,11.262,11.262,11.262,0,0,1,11.262-11.262"
            transform="translate(-654.817 -735.302)"
            style={{ fill: 'var(--prime-background)' }}
            fill-rule="evenodd"
          />
          <rect
            id="Rectangle_161142"
            data-name="Rectangle 161142"
            width="2.682"
            height="14.262"
            transform="matrix(0.707, -0.707, 0.707, 0.707, 49.774, 57.141)"
            style={{ fill: 'var(--prime-color-popup-color)' }}
          />
          <rect
            id="Rectangle_161143"
            data-name="Rectangle 161143"
            width="14.262"
            height="2.682"
            transform="translate(49.774 65.329) rotate(-44.999)"
            style={{ fill: 'var(--prime-color-popup-color)' }}
          />
        </g>
      </g>
    </svg>
  );
}
