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

export function CHEVRON_RIGHT_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="6"
      height="6"
      viewBox="0 0 6 6"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        fill-rule="evenodd"
        clip-rule="evenodd"
        d="M1.98538 5.96144C1.7969 5.96144 1.62015 5.88771 1.48733 5.75343C1.35598 5.62013 1.28421 5.44386 1.28567 5.25686C1.28713 5.06985 1.36087 4.89455 1.49368 4.76369L3.27932 3.00002L1.50832 1.251C1.37551 1.11965 1.30129 0.944365 1.30031 0.757355C1.29885 0.570345 1.37062 0.394075 1.50197 0.261265C1.63478 0.126985 1.81154 0.0527649 2.00051 0.0527649C2.18557 0.0527649 2.36037 0.124545 2.49221 0.254915L4.76711 2.50198C4.90481 2.64163 4.97658 2.8179 4.97512 3.00491C4.97366 3.19192 4.89992 3.36721 4.76711 3.49807L2.47756 5.75979C2.34572 5.88967 2.17093 5.96144 1.98538 5.96144Z"
        fill="#323232"
      />
    </svg>
  );
}
