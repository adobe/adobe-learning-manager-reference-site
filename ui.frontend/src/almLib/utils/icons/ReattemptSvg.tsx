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

export function ReAttempt_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      width="40"
      height="40"
      className={className}
      {...rest}
    >
      <path d="M71.433 219.817l-18.96 18.958a4.06 4.06 0 0 1-4.738.912 4 4 0 0 1-2.735-4.01v-63.8a4.357 4.357 0 0 1 4.375-4.375h63.8a4 4 0 0 1 4.01 2.734 4.06 4.06 0 0 1-.91 4.74l-19.87 19.87a71.428 71.428 0 0 0 23.795 18.41 69.5 69.5 0 0 0 70-6.017 69.065 69.065 0 0 0 25.43-33 5.736 5.736 0 0 1 3.646-3.738 6.434 6.434 0 0 1 5.287.273l19.688 9.48a6.5 6.5 0 0 1 3.373 3.463 6.12 6.12 0 0 1 .09 4.74 103.448 103.448 0 0 1-38.188 48.124A101.963 101.963 0 0 1 150 255a103.466 103.466 0 0 1-43.386-9.3 104.568 104.568 0 0 1-35.18-25.883zM228.567 80.182l18.96-18.958a4.06 4.06 0 0 1 4.738-.912 4 4 0 0 1 2.735 4.01v63.8a4.357 4.357 0 0 1-4.375 4.375h-63.8a4 4 0 0 1-4.01-2.734 4.056 4.056 0 0 1 .91-4.74l19.87-19.87a71.5 71.5 0 0 0-23.795-18.41 69.5 69.5 0 0 0-70 6.017 69.044 69.044 0 0 0-25.43 33 5.736 5.736 0 0 1-3.646 3.737 6.41 6.41 0 0 1-5.287-.273l-19.687-9.48a6.47 6.47 0 0 1-3.372-3.463 6.1 6.1 0 0 1-.09-4.738 103.458 103.458 0 0 1 38.193-48.13A101.956 101.956 0 0 1 150 45a103.476 103.476 0 0 1 43.386 9.3 104.637 104.637 0 0 1 35.18 25.882z"></path>
    </svg>
  );
}
