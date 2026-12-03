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

type FullStarSvgProps = { fill?: string } & SVGProps<SVGSVGElement>;

export function FULL_STAR_SVG({ fill = '#ffb900', className, ...rest }: FullStarSvgProps) {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="18"
      viewBox="0 0 22 22"
      className={className}
      {...rest}
    >
      <path
        d="M11.361 1.68l2.259 5.975a.257.257 0 00.228.166l6.381.3a.386.386 0 01.223.686l-4.985 4a.256.256 0 00-.087.268l1.684 6.162a.385.385 0 01-.583.424l-5.34-3.506a.258.258 0 00-.282 0l-5.34 3.506a.385.385 0 01-.583-.424l1.684-6.165a.256.256 0 00-.087-.268l-4.985-4a.386.386 0 01.223-.686l6.381-.3a.257.257 0 00.228-.166l2.259-5.972a.386.386 0 01.722 0z"
        fill={fill}
      />
    </svg>
  );
}
