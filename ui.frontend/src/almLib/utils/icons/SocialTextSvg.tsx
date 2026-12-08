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

export function SOCIAL_TEXT_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      data-name="Layer 1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      className={className}
      {...rest}
    >
      <path d="m90.364 258.191-72.823 34.242a5.489 5.489 0 0 1-6.39-1.327 5.49 5.49 0 0 1-1.326-6.39l34.241-72.822ZM246.62 101.935 107.726 240.829l-46.3-46.3L200.321 55.637Zm37.617-54.979q2.893 2.893 2.894 8.681a15.181 15.181 0 0 1-.724 4.823 7.852 7.852 0 0 1-1.447 2.894l-.723.964-20.256 20.256-46.3-46.3 20.258-20.254q2.893-2.893 8.681-2.893a15.171 15.171 0 0 1 4.823.723 7.869 7.869 0 0 1 2.894 1.446l.964.724Z" />
    </svg>
  );
}
