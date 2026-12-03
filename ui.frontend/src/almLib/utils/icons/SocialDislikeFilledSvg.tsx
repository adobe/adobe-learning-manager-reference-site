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

export function SOCIAL_DISLIKE_FILLED_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      data-name="Layer 1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      style={{ width: '18px' }}
      className={className}
      {...rest}
    >
      <path
        d="M222.07 198.2a11 11 0 0 1-3.34-8.11V29.73h45.82A11.4 11.4 0 0 1 276 41.18v148.91a11.42 11.42 0 0 1-11.45 11.46h-34.37a11 11 0 0 1-8.11-3.35ZM29.73 109.91l1.43-10.5q1.43-10.5 2.84-24.82t1.43-22A23.09 23.09 0 0 1 38 41.54a19.69 19.69 0 0 1 5.49-6.8 25.76 25.76 0 0 1 6.92-3.46 28 28 0 0 1 5.49-1.43c1-.08 1.87-.12 2.5-.12h137.42v123.13L165 201.55a21.51 21.51 0 0 0-3.58 12.4v47.73a8.54 8.54 0 0 1-8.59 8.59H150l-3.58-.24a32.89 32.89 0 0 1-8.59-2 49.41 49.41 0 0 1-10-5q-5-3.21-8.59-10.38a36.84 36.84 0 0 1-3.58-16.7v-68.77H44.52a21.67 21.67 0 0 1-5.72-1.55 38.08 38.08 0 0 1-6.69-3.46 17.11 17.11 0 0 1-5.72-6.8 24.05 24.05 0 0 1-2.39-11.1q0-11.45 5.73-34.36Z"
        fill="#4b9bea"
      />
    </svg>
  );
}
