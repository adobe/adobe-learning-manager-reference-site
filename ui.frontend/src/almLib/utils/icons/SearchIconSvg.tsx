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

export const SEARCH_ICON_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" className={className} {...rest}>
      <g id="Smock_Search_18_N" transform="translate(0.076 -0.001)">
        <rect id="Canvas" transform="translate(-0.076 0.001)" opacity="0" />
        <path
          id="Path_6814"
          data-name="Path 6814"
          d="M14.434,13.16,11.087,9.814a5.523,5.523,0,1,0-1.273,1.273l3.347,3.347a.9.9,0,0,0,1.274-1.274ZM2.733,6.608a3.876,3.876,0,1,1,3.876,3.876A3.876,3.876,0,0,1,2.733,6.608Z"
          transform="translate(0.38 0.172)"
        />
      </g>
    </svg>
  );
};
