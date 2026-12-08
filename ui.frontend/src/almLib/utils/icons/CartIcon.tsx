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

export function CART_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="19"
      viewBox="0 0 18 19"
      fill="none"
      className={className}
      {...rest}
    >
      <path
        d="M15.4623 4.82773C15.0765 4.36543 14.51 4.1 13.9075 4.1H4.57799L4.45136 3.3248C4.29097 2.33955 3.45029 1.625 2.45273 1.625H0.900586C0.527932 1.625 0.225586 1.92735 0.225586 2.3C0.225586 2.67265 0.527932 2.975 0.900586 2.975H2.45273C2.7854 2.975 3.06533 3.21319 3.11894 3.54189L4.54937 12.3002C4.70976 13.2855 5.55044 14 6.548 14H14.4001C14.7728 14 15.0751 13.6977 15.0751 13.325C15.0751 12.9523 14.7728 12.65 14.4001 12.65H6.548C6.21533 12.65 5.9354 12.4118 5.88179 12.0831L5.60691 10.4H13.4984C14.4775 10.4 15.3155 9.70127 15.4909 8.73711L15.9 6.48711C16.0077 5.89473 15.8481 5.29003 15.4623 4.82773ZM14.572 6.24628L14.1628 8.4954C14.1044 8.81708 13.8249 9.04999 13.4984 9.04999H5.38641L4.79848 5.44999H13.9075C14.1826 5.44999 14.3505 5.60205 14.4261 5.69257C14.5016 5.78309 14.6212 5.97558 14.572 6.24628ZM13.5002 17.8251C12.8789 17.8251 12.3752 17.3214 12.3752 16.7001C12.3752 16.0788 12.8789 15.5751 13.5002 15.5751C14.1216 15.5751 14.6252 16.0788 14.6252 16.7001C14.6252 17.3214 14.1216 17.8251 13.5002 17.8251ZM6.30121 17.8251C5.67988 17.8251 5.17621 17.3214 5.17621 16.7001C5.17621 16.0788 5.67988 15.5751 6.30121 15.5751C6.92253 15.5751 7.42621 16.0788 7.42621 16.7001C7.42621 17.3214 6.92253 17.8251 6.30121 17.8251Z"
        fill="#292929"
      />
    </svg>
  );
}
