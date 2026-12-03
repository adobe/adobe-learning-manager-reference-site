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

export function FILTER_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      className={className}
      {...rest}
    >
      <path
        d="M0.875 3.38574H2.20935C2.37967 4.10083 3.01999 4.63574 3.78638 4.63574C4.55276 4.63574 5.19309 4.10083 5.3634 3.38574H9.125C9.33203 3.38574 9.5 3.21777 9.5 3.01074C9.5 2.80371 9.33203 2.63574 9.125 2.63574H5.3634C5.19308 1.92065 4.55276 1.38574 3.78638 1.38574C3.01999 1.38574 2.37967 1.92065 2.20935 2.63574H0.875C0.66797 2.63574 0.5 2.80371 0.5 3.01074C0.5 3.21777 0.66797 3.38574 0.875 3.38574ZM3.78638 2.13574C4.2688 2.13574 4.66138 2.52832 4.66138 3.01074C4.66138 3.49316 4.2688 3.88574 3.78638 3.88574C3.30396 3.88574 2.91138 3.49316 2.91138 3.01074C2.91138 2.52832 3.30396 2.13574 3.78638 2.13574Z"
        fill="#0265DC"
      />
      <path
        d="M9.125 6.63574H7.86341C7.69309 5.92065 7.05276 5.38574 6.28638 5.38574C5.51999 5.38574 4.87967 5.92065 4.70935 6.63574H0.875C0.66797 6.63574 0.5 6.80371 0.5 7.01074C0.5 7.21777 0.66797 7.38574 0.875 7.38574H4.70935C4.87967 8.10083 5.51999 8.63574 6.28638 8.63574C7.05276 8.63574 7.69309 8.10083 7.8634 7.38574H9.125C9.33203 7.38574 9.5 7.21777 9.5 7.01074C9.5 6.80371 9.33203 6.63574 9.125 6.63574ZM6.28638 7.88574C5.80396 7.88574 5.41138 7.49316 5.41138 7.01074C5.41138 6.52832 5.80396 6.13574 6.28638 6.13574C6.7688 6.13574 7.16138 6.52832 7.16138 7.01074C7.16138 7.49316 6.7688 7.88574 6.28638 7.88574Z"
        fill="#0265DC"
      />
    </svg>
  );
}
