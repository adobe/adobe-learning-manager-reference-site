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

export function PURCHASE_DETAILS_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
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
        d="M16.75 12H3.25C2.56055 12 2 11.4395 2 10.75V3.25C2 2.56055 2.56055 2 3.25 2H16.75C17.4395 2 18 2.56055 18 3.25V10.75C18 11.4395 17.4395 12 16.75 12ZM3.5 10.5H16.5V3.5H3.5V10.5Z"
        fill="var(--prime-icon-color)"
      />
      <path
        d="M17.25 15H2.75C2.33594 15 2 14.6641 2 14.25C2 13.8359 2.33594 13.5 2.75 13.5H17.25C17.6641 13.5 18 13.8359 18 14.25C18 14.6641 17.6641 15 17.25 15Z"
        fill="var(--prime-icon-color)"
      />
      <path
        d="M17.25 18H2.75C2.33594 18 2 17.6641 2 17.25C2 16.8359 2.33594 16.5 2.75 16.5H17.25C17.6641 16.5 18 16.8359 18 17.25C18 17.6641 17.6641 18 17.25 18Z"
        fill="var(--prime-icon-color)"
      />
      <path
        d="M10 9.75C8.4834 9.75 7.25 8.5166 7.25 7C7.25 5.4834 8.4834 4.25 10 4.25C11.5166 4.25 12.75 5.4834 12.75 7C12.75 8.5166 11.5166 9.75 10 9.75ZM10 5.75C9.31055 5.75 8.75 6.31055 8.75 7C8.75 7.68945 9.31055 8.25 10 8.25C10.6895 8.25 11.25 7.68945 11.25 7C11.25 6.31055 10.6895 5.75 10 5.75Z"
        fill="var(--prime-icon-color)"
      />
      <path
        d="M14.5176 8C13.9658 8 13.5176 7.55176 13.5176 7C13.5176 6.44824 13.9658 6 14.5176 6C15.0693 6 15.5176 6.44824 15.5176 7C15.5176 7.55176 15.0693 8 14.5176 8Z"
        fill="var(--prime-icon-color)"
      />
      <path
        d="M5.51758 8C4.96582 8 4.51758 7.55176 4.51758 7C4.51758 6.44824 4.96582 6 5.51758 6C6.06934 6 6.51758 6.44824 6.51758 7C6.51758 7.55176 6.06934 8 5.51758 8Z"
        fill="var(--prime-icon-color)"
      />
    </svg>
  );
}
