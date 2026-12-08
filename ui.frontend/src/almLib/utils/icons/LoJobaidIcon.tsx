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

export function LO_JOBAID_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="14"
      height="18"
      viewBox="0 0 14 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        d="M0.425 14.5C0.425 15.9221 1.57787 17.075 3 17.075H11C12.4221 17.075 13.575 15.9221 13.575 14.5V3.5C13.575 2.07787 12.4221 0.925 11 0.925H3C1.57787 0.925 0.425 2.07787 0.425 3.5V14.5ZM3 15.925C2.213 15.925 1.575 15.287 1.575 14.5V3.5C1.575 2.713 2.213 2.075 3 2.075H11C11.787 2.075 12.425 2.713 12.425 3.5V14.5C12.425 15.287 11.787 15.925 11 15.925H3Z"
        fill="var(--prime-icon-color)"
        stroke="var(--prime-icon-color)"
        strokeWidth="0.15"
      />
      <path
        d="M4 6H10C10.2761 6 10.5 6.22385 10.5 6.5C10.5 6.77615 10.2761 7 10 7H4C3.72385 7 3.5 6.77615 3.5 6.5C3.5 6.22385 3.72386 6 4 6Z"
        fill="var(--prime-icon-color)"
        stroke="var(--prime-icon-color)"
        strokeWidth="0.15"
      />
      <path
        d="M10 8.5H4C3.72386 8.5 3.5 8.72385 3.5 9C3.5 9.27615 3.72385 9.5 4 9.5H10C10.2761 9.5 10.5 9.27615 10.5 9C10.5 8.72385 10.2761 8.5 10 8.5Z"
        fill="var(--prime-icon-color)"
        stroke="var(--prime-icon-color)"
        strokeWidth="0.15"
      />
      <path
        d="M4 11H7.25C7.52615 11 7.75 11.2239 7.75 11.5C7.75 11.7761 7.52615 12 7.25 12H4C3.72385 12 3.5 11.7761 3.5 11.5C3.5 11.2239 3.72386 11 4 11Z"
        fill="var(--prime-icon-color)"
        stroke="var(--prime-icon-color)"
        strokeWidth="0.15"
      />
    </svg>
  );
}
