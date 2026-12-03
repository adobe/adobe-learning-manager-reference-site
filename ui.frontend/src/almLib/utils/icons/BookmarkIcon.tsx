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

type BookmarkIconProps = { usePrimaryColor?: boolean } & SVGProps<SVGSVGElement>;

export function BOOKMARK_ICON({ usePrimaryColor = true, className, ...rest }: BookmarkIconProps) {
  return (
    <svg
      width="19"
      height="18"
      viewBox="0 0 19 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        d="M14.9499 16.2L9.54972 12.2001L4.1499 16.2V3.39992C4.1499 2.51634 4.84066 1.79999 5.69287 1.79999H13.4069C14.2591 1.79999 14.9499 2.51634 14.9499 3.39992V16.2Z"
        stroke="var(--prime-color-primary)"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
