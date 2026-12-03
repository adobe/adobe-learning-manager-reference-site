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

export function JOBAID_ICON_ADD({ className, ...rest }: SVGProps<SVGSVGElement>) {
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
        d="M9 16.9014C4.65732 16.9014 1.125 13.369 1.125 9.02637C1.125 4.68369 4.65732 1.15137 9 1.15137C13.3427 1.15137 16.875 4.68369 16.875 9.02637C16.875 13.369 13.3427 16.9014 9 16.9014ZM9 2.50137C5.40175 2.50137 2.475 5.42812 2.475 9.02637C2.475 12.6246 5.40175 15.5514 9 15.5514C12.5982 15.5514 15.525 12.6246 15.525 9.02637C15.525 5.42812 12.5982 2.50137 9 2.50137Z"
        fill="var(--prime-color-primary)"
      />
      <path
        d="M11.4746 8.32501H9.67461V6.52501C9.67461 6.15235 9.37226 5.85001 8.99961 5.85001C8.62696 5.85001 8.32461 6.15235 8.32461 6.52501V8.32501H6.52461C6.15196 8.32501 5.84961 8.62735 5.84961 9.00001C5.84961 9.37266 6.15196 9.67501 6.52461 9.67501H8.32461V11.475C8.32461 11.8477 8.62696 12.15 8.99961 12.15C9.37226 12.15 9.67461 11.8477 9.67461 11.475V9.67501H11.4746C11.8473 9.67501 12.1496 9.37266 12.1496 9.00001C12.1496 8.62735 11.8473 8.32501 11.4746 8.32501Z"
        fill="var(--prime-color-primary)"
      />
    </svg>
  );
}
