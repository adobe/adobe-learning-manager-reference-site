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

export function SEARCH_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <g clip-path="url(#clip0_1460_1945)">
        <path
          fill-rule="evenodd"
          clip-rule="evenodd"
          d="M11.0573 10.072L8.46666 7.48131C9.09268 6.60832 9.36741 5.53179 9.23627 4.46558C9.10514 3.39937 8.57773 2.4215 7.75882 1.72624C6.93992 1.03097 5.88944 0.669184 4.81608 0.712752C3.74272 0.75632 2.72502 1.20205 1.96516 1.9614C1.20529 2.72075 0.758873 3.73815 0.714579 4.81148C0.670285 5.88481 1.03136 6.93553 1.72607 7.75491C2.42079 8.57428 3.3983 9.10235 4.46442 9.23421C5.53054 9.36607 6.60725 9.09207 7.48066 8.46664L10.0713 11.0573C10.2048 11.1734 10.3773 11.2346 10.554 11.2285C10.7308 11.2224 10.8987 11.1495 11.0238 11.0244C11.1489 10.8994 11.222 10.7316 11.2282 10.5548C11.2344 10.378 11.1733 10.2055 11.0573 10.072ZM2 4.99997C2 4.40663 2.17594 3.82661 2.50559 3.33326C2.83523 2.83991 3.30377 2.4554 3.85194 2.22833C4.40012 2.00127 5.00332 1.94186 5.58527 2.05762C6.16721 2.17337 6.70176 2.45909 7.12132 2.87865C7.54087 3.29821 7.8266 3.83276 7.94235 4.4147C8.05811 4.99664 7.9987 5.59984 7.77163 6.14802C7.54457 6.6962 7.16005 7.16474 6.66671 7.49438C6.17336 7.82403 5.59334 7.99997 5 7.99997C4.20435 7.99997 3.44128 7.6839 2.87867 7.12129C2.31607 6.55868 2 5.79562 2 4.99997Z"
          fill="#B1B1B1"
        />
      </g>
      <defs>
        <clipPath id="clip0_1460_1945">
          <rect width="12" height="12" fill="white" />
        </clipPath>
      </defs>
    </svg>
  );
}
