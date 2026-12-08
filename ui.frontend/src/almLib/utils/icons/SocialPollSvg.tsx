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

export function SOCIAL_POLL_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      data-name="Layer 1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      className={className}
      {...rest}
    >
      <path d="M23.58 194.61h56.19a7 7 0 0 1 7 7v70.23a7 7 0 0 1-7 7H23.58a7 7 0 0 1-7-7v-70.21a7 7 0 0 1 7-7Zm98.33-168.56h56.18a7 7 0 0 1 7 7v238.81a7 7 0 0 1-7 7h-56.18a7 7 0 0 1-7-7V33.07a7 7 0 0 1 7-7Zm98.32 112.37h56.19a7 7 0 0 1 7 7v126.44a7 7 0 0 1-7 7h-56.19a7 7 0 0 1-7-7V145.44a7 7 0 0 1 7-7Z" />
    </svg>
  );
}
