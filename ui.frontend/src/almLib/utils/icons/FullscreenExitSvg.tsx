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

export function FULLSCREEN_EXIT_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <path
        fillRule="evenodd"
        d="M217.5 202.5V255h18.75v-33.75H270V202.5h-52.5zM217.5 97.5V45h18.75v33.75H270V97.5h-52.5zM82.5 202.5V255H63.75v-33.75H30V202.5h52.5zM82.5 97.5V45H63.75v33.75H30V97.5h52.5z"
      ></path>
      <path d="M90 105h120v90H90z"></path>
    </svg>
  );
}
