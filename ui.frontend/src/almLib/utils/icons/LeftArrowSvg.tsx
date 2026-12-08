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

type LeftArrowSvgProps = { cssVariable?: string } & SVGProps<SVGSVGElement>;

export function LEFT_ARROW_SVG({ cssVariable, className, ...rest }: LeftArrowSvgProps) {
  return (
    <svg
      width="12"
      height="15"
      viewBox="0 0 12 15"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <g clipPath="url(#clip0_3826_34831)">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4.01 12.5C3.81269 12.4994 3.61997 12.4404 3.45611 12.3305C3.29225 12.2205 3.16457 12.0646 3.08915 11.8823C3.01373 11.6999 2.99393 11.4994 3.03225 11.3058C3.07057 11.1122 3.1653 10.9343 3.3045 10.7945L6.5905 7.5055L3.3045 4.2165C3.13092 4.02905 3.03566 3.78227 3.03827 3.5268C3.04089 3.27133 3.14119 3.02655 3.31858 2.8427C3.49598 2.65885 3.73701 2.54986 3.99222 2.53811C4.24744 2.52636 4.49747 2.61273 4.691 2.7795L4.7155 2.804L8.7075 6.8C8.89452 6.98747 8.99954 7.24146 8.99954 7.50625C8.99954 7.77105 8.89452 8.02504 8.7075 8.2125L4.716 12.207C4.62347 12.3 4.51345 12.3738 4.39228 12.424C4.27111 12.4743 4.14119 12.5001 4.01 12.5Z"
          fill={cssVariable ? `var(${cssVariable})` : '#323232'}
        />
      </g>
      <defs>
        <clipPath id="clip0_3826_34831">
          <rect width="12" height="14" fill="white" transform="translate(0 0.5)" />
        </clipPath>
      </defs>
    </svg>
  );
}
