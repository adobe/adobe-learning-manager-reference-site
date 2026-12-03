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

type EmptyStarSvgProps = { fill?: string } & SVGProps<SVGSVGElement>;

export function EMPTY_STAR_SVG({ fill = '#ffb900', className, ...rest }: EmptyStarSvgProps) {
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
        d="M11 4.9l1.231 3.255A1.778 1.778 0 0013.809 9.3l3.476.164-2.715 2.181a1.777 1.777 0 00-.6 1.856l.917 3.356-2.908-1.909a1.778 1.778 0 00-1.951 0l-2.909 1.91.914-3.358a1.777 1.777 0 00-.6-1.856L4.715 9.469l3.476-.164a1.778 1.778 0 001.578-1.147zm0-3.458a.448.448 0 00-.426.294L8.35 7.621a.259.259 0 01-.231.168l-6.281.3a.456.456 0 00-.264.81l4.908 3.933a.263.263 0 01.088.272l-1.658 6.063a.456.456 0 00.44.577.448.448 0 00.248-.077l5.257-3.451a.259.259 0 01.286 0l5.257 3.451a.448.448 0 00.248.077.456.456 0 00.44-.577L15.43 13.1a.263.263 0 01.088-.272L20.426 8.9a.456.456 0 00-.264-.81l-6.281-.3a.259.259 0 01-.231-.168l-2.224-5.883A.448.448 0 0011 1.445z"
        fill={fill}
      />
    </svg>
  );
}
