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

export const THREE_DOTS_MENU_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      //   style="fill: rgb(81, 81, 81);"
      className={className}
      {...rest}
    >
      <path
        id="dots_1_"
        d="M201.562,165.937C197.187,161.563,195,156.25,195,150s2.187-11.563,6.562-15.937
	c4.375-4.375,9.687-6.563,15.938-6.563c6.25,0,11.562,2.188,15.937,6.563C237.812,138.437,240,143.75,240,150
	s-2.188,11.563-6.563,15.937c-4.375,4.375-9.687,6.563-15.937,6.563C211.25,172.5,205.938,170.312,201.562,165.937z
	 M134.062,165.937c-4.375-4.374-6.562-9.687-6.562-15.937s2.187-11.563,6.562-15.937c4.375-4.375,9.687-6.563,15.938-6.563
	c6.25,0,11.562,2.188,15.937,6.563c4.375,4.374,6.563,9.687,6.563,15.937s-2.188,11.563-6.563,15.937
	c-4.375,4.375-9.687,6.563-15.937,6.563C143.75,172.5,138.438,170.312,134.062,165.937z M66.562,165.937
	C62.187,161.563,60,156.25,60,150s2.187-11.563,6.562-15.937c4.375-4.375,9.687-6.563,15.938-6.563
	c6.25,0,11.562,2.188,15.937,6.563C102.812,138.437,105,143.75,105,150s-2.188,11.563-6.563,15.937
	c-4.375,4.375-9.687,6.563-15.937,6.563C76.25,172.5,70.938,170.312,66.562,165.937z"
      ></path>
    </svg>
  );
};
