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

export function WHO_SHOULD_ATTEND_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M4.278 5.5a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0Zm3.5-2.205a2.205 2.205 0 1 0 0 4.41 2.205 2.205 0 0 0 0-4.41ZM6.889 11h1.779c.854 0 1.534 0 2.082.047.561.047 1.04.147 1.477.379a3.836 3.836 0 0 1 1.642 1.708c.223.455.319.952.364 1.536.045.57.045 1.276.045 2.165v.518a.635.635 0 0 1-.622.647H1.901a.635.635 0 0 1-.623-.647v-.518c0-.889 0-1.595.045-2.165.046-.584.142-1.081.365-1.536a3.835 3.835 0 0 1 1.642-1.708c.437-.232.915-.332 1.477-.38C5.355 11 6.034 11 6.889 11Zm-2.994 1.58c-.473.25-.857.65-1.098 1.141-.119.242-.194.55-.233 1.054-.038.482-.04 1.09-.041 1.93h10.51c0-.84-.002-1.448-.04-1.93-.04-.504-.114-.812-.233-1.054a2.565 2.565 0 0 0-1.098-1.142m-7.767 0c.233-.123.529-.201 1.013-.242.492-.042 1.12-.043 2.008-.043H8.64c.888 0 1.517.001 2.009.043.484.04.78.119 1.013.242M14.885 5.056a.75.75 0 0 1 .75.75v2.083h2.083a.75.75 0 0 1 0 1.5h-2.083v2.083a.75.75 0 0 1-1.5 0V9.39h-2.083a.75.75 0 1 1 0-1.5h2.083V5.806a.75.75 0 0 1 .75-.75Z"
        fill="var(--prime-icon-color)"
      />
    </svg>
  );
}
