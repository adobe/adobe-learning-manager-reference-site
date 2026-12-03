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

export function ADD_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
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
        d="M11.4751 8.32498H9.6751V6.52498C9.6751 6.15232 9.37275 5.84998 9.0001 5.84998C8.62744 5.84998 8.3251 6.15232 8.3251 6.52498V8.32498H6.5251C6.15244 8.32498 5.8501 8.62732 5.8501 8.99998C5.8501 9.37263 6.15244 9.67498 6.5251 9.67498H8.3251V11.475C8.3251 11.8476 8.62744 12.15 9.0001 12.15C9.37275 12.15 9.6751 11.8476 9.6751 11.475V9.67498H11.4751C11.8478 9.67498 12.1501 9.37263 12.1501 8.99998C12.1501 8.62732 11.8478 8.32498 11.4751 8.32498Z"
        fill="var(--prime-color-primary)"
      />
    </svg>
  );
}
