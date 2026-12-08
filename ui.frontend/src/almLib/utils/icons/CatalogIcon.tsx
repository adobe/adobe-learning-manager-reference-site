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

export function CATALOG_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        d="M15.9814 4.6875C17.3703 4.6875 18.5 5.81775 18.5 7.20605V15.9814C18.5 17.3697 17.3703 18.5 15.9814 18.5H7.20605C5.81723 18.5 4.6875 17.3697 4.6875 15.9814V7.20605C4.6875 5.81775 5.81723 4.6875 7.20605 4.6875H15.9814ZM7.20605 6.28125C6.69608 6.28125 6.28125 6.6966 6.28125 7.20605V15.9814C6.28125 16.4909 6.69608 16.9062 7.20605 16.9062H15.9814C16.4914 16.9062 16.9062 16.4909 16.9062 15.9814V7.20605C16.9062 6.69659 16.4914 6.28125 15.9814 6.28125H15.3125V10.6738C15.3125 11.0525 14.8547 11.2424 14.5869 10.9746L13.4883 9.875C13.3224 9.70912 13.0526 9.70913 12.8867 9.875L11.7881 10.9746C11.5203 11.2424 11.0625 11.0525 11.0625 10.6738V6.28125H7.20605ZM14.5156 1.5C14.9556 1.50001 15.3125 1.85694 15.3125 2.29688C15.3125 2.73681 14.9556 3.09374 14.5156 3.09375H3.89062C3.45121 3.09375 3.09375 3.45172 3.09375 3.89062V14.5156C3.09374 14.9556 2.73681 15.3125 2.29688 15.3125C1.85694 15.3125 1.50001 14.9556 1.5 14.5156V3.89062C1.5 2.57288 2.57236 1.5 3.89062 1.5H14.5156Z"
        fill="#0052CC"
      />
    </svg>
  );
}
