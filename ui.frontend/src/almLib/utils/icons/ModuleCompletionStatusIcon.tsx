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

export function MODULE_COMPLETION_STATUS_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      fill="none"
      className={className}
      {...rest}
    >
      <path
        fillRule="evenodd"
        d="M11.492 2.65A7.5 7.5 0 0 0 3.78 5.809 7.5 7.5 0 0 0 2.5 9.971.75.75 0 1 1 1 9.965a9 9 0 0 1 5.588-8.293 9 9 0 0 1 9.381 1.592l-.059-1.126a.75.75 0 1 1 1.498-.079l.159 3.037a.75.75 0 0 1-.71.788l-3.037.159a.75.75 0 0 1-.079-1.498l1.332-.07a7.5 7.5 0 0 0-3.582-1.827zm2.216 5.143a.75.75 0 0 1 0 1.061L9.03 13.53a.75.75 0 0 1-1.078-.017L5.776 11.19a.75.75 0 0 1 1.094-1.026l1.647 1.758 4.129-4.129a.75.75 0 0 1 1.061 0zM18.25 9.25A.75.75 0 0 1 19 10a9 9 0 0 1-5.556 8.315 9 9 0 0 1-9.387-1.556l.063 1.125a.75.75 0 1 1-1.498.084l-.171-3.037a.75.75 0 0 1 .707-.791l3.037-.171a.75.75 0 0 1 .084 1.498l-1.332.075a7.5 7.5 0 0 0 7.922 1.386A7.5 7.5 0 0 0 17.5 10a.75.75 0 0 1 .75-.75z"
        fill="var(--prime-icon-color)"
      />
    </svg>
  );
}
