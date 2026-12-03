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

export const SEND_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <g id="Layer_1">
        <g>
          <path
            d="M266.706,75.382c1.804-0.417,3.193,0.176,4.167,1.771c0.97,1.598,0.902,3.161-0.208,4.688L170.043,223.085
			c-0.974,1.39-2.292,2.188-3.958,2.396c-1.667,0.208-3.196-0.241-4.583-1.354l-22.291-16.458l-20.833,20.833
			c-1.25,1.25-2.708,1.562-4.375,0.938c-1.667-0.625-2.5-1.839-2.5-3.646v-36.665c0-2.5,0.97-4.512,2.917-6.042l72.289-56.248
			c1.11-0.833,1.318-1.875,0.625-3.125c-0.697-1.25-1.738-1.595-3.125-1.042l-98.955,41.249c-2.363,1.113-4.723,0.833-7.083-0.833
			l-45.207-30.624c-1.39-1.11-1.875-2.5-1.458-4.167s1.458-2.637,3.125-2.917L266.706,75.382z"
          ></path>
        </g>
      </g>
      <g id="Layer_2"></g>
    </svg>
  );
};
