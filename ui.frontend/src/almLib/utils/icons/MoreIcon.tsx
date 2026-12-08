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

export function MORE_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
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
      <path
        d="M4.50001 10.425C5.28702 10.425 5.92501 9.78702 5.92501 9.00001C5.92501 8.21301 5.28702 7.57501 4.50001 7.57501C3.71301 7.57501 3.07501 8.21301 3.07501 9.00001C3.07501 9.78702 3.71301 10.425 4.50001 10.425Z"
        fill="#0052CC"
      />
      <path
        d="M9.00001 10.425C9.78702 10.425 10.425 9.78702 10.425 9.00001C10.425 8.21301 9.78702 7.57501 9.00001 7.57501C8.21301 7.57501 7.57501 8.21301 7.57501 9.00001C7.57501 9.78702 8.21301 10.425 9.00001 10.425Z"
        fill="#0052CC"
      />
      <path
        d="M13.5 10.425C14.287 10.425 14.925 9.78702 14.925 9.00001C14.925 8.21301 14.287 7.57501 13.5 7.57501C12.713 7.57501 12.075 8.21301 12.075 9.00001C12.075 9.78702 12.713 10.425 13.5 10.425Z"
        fill="#0052CC"
      />
    </svg>
  );
}
