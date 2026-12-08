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

export function FULLSCREEN_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <path
        fillRule="evenodd"
        d="M45 59.483v50.689h18.103V77.586H95.69V59.483H45zM45 240.517v-50.689h18.103v32.586H95.69v18.103H45zM255 59.483v50.689h-18.103V77.586H204.31V59.483H255zM255 240.517v-50.689h-18.103v32.586H204.31v18.103H255z"
      ></path>
      <path d="M88.809 102.931h122.382v94.138H88.809z"></path>
    </svg>
  );
}
