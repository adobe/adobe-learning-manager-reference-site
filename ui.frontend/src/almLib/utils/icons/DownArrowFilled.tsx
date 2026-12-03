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

export function DOWN_ARROW_FILLED({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="12"
      height="10"
      viewBox="0 0 12 10"
      className={className}
      {...rest}
    >
      <g
        id="Polygon_11"
        data-name="Polygon 11"
        transform="translate(12 10) rotate(180)"
        fill="currentColor"
      >
        <path
          d="M 11.11689949035645 9.500000953674316 L 0.8830994963645935 9.500000953674316 L 5.999999523162842 0.9718343019485474 L 11.11689949035645 9.500000953674316 Z"
          stroke="none"
        />
        <path
          d="M 5.999999523162842 1.94365119934082 L 1.766189575195312 9.000000953674316 L 10.23380947113037 9.000000953674316 L 5.999999523162842 1.94365119934082 M 5.999999523162842 9.5367431640625e-07 L 12 10.00000095367432 L -9.5367431640625e-07 10.00000095367432 L 5.999999523162842 9.5367431640625e-07 Z"
          stroke="none"
          fill="currentColor"
        />
      </g>
    </svg>
  );
}
