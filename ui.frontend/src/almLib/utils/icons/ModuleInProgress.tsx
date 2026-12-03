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

export function MODULE_IN_PROGRESS({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="10"
      height="8"
      fill="none"
      className={className}
      {...rest}
    >
      <path
        fill="#E46F00"
        d="M5 0a4 4 0 1 0 0 8 4 4 0 0 0 0-8m0 7.429A3.429 3.429 0 0 1 5 .57V4l2.424 2.423A3.42 3.42 0 0 1 5 7.43"
      />
      <path
        fill="#fff"
        d="M5 6.642a.42.42 0 0 1-.295-.108.45.45 0 0 1 0-.606.41.41 0 0 1 .296-.11.4.4 0 0 1 .298.116c.077.08.118.186.114.296a.42.42 0 0 1-.107.301.4.4 0 0 1-.305.111"
      />
    </svg>
  );
}
