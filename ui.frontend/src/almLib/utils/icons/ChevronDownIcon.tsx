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

export function CHEVRON_DOWN_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="10"
      height="6"
      viewBox="0 0 10 6"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        fill-rule="evenodd"
        clip-rule="evenodd"
        d="M-6.48499e-05 0.996791C0.000567436 0.799476 0.0595589 0.606758 0.169483 0.442898C0.279408 0.279037 0.43535 0.151359 0.617682 0.0759354C0.800013 0.000511646 1.00058 -0.0192847 1.19414 0.0190363C1.3877 0.0573573 1.5656 0.152083 1.70543 0.29129L4.99444 3.57729L8.28344 0.29129C8.47089 0.117702 8.71767 0.0224423 8.97314 0.0250607C9.22861 0.027679 9.47338 0.127976 9.65724 0.305369C9.84109 0.482763 9.95008 0.723798 9.96183 0.97901C9.97358 1.23422 9.88721 1.48425 9.72044 1.67779L9.69594 1.70229L5.69993 5.69429C5.51247 5.8813 5.25848 5.98633 4.99368 5.98633C4.72889 5.98633 4.4749 5.8813 4.28744 5.69429L0.292935 1.70279C0.199945 1.61025 0.126183 1.50023 0.0758963 1.37907C0.02561 1.2579 -0.000205994 1.12798 -6.48499e-05 0.996791Z"
        fill="#B1B1B1"
      />
    </svg>
  );
}
