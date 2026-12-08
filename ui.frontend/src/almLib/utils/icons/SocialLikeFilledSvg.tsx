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

export function SOCIAL_LIKE_FILLED_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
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
        d="M69.79 287.5H35.42A11.4 11.4 0 0 1 24 276V127a11.4 11.4 0 0 1 11.46-11.45h34.33A11.4 11.4 0 0 1 81.25 127v149a11.4 11.4 0 0 1-11.46 11.5Zm183.34-171.87c.63 0 1.46 0 2.5.11a28.27 28.27 0 0 1 5.49 1.44 25.47 25.47 0 0 1 6.92 3.46 19.82 19.82 0 0 1 5.5 6.8 23.12 23.12 0 0 1 2.5 11.1 88.29 88.29 0 0 1-1.43 13.61q-1.44 8.59-2.87 14.56l-1.43 6.21q-5.73 40.1-5.73 57.29a24.08 24.08 0 0 1-2.38 11.1 17.2 17.2 0 0 1-5.73 6.8 38.08 38.08 0 0 1-6.69 3.46 22.19 22.19 0 0 1-5.73 1.56H104.17V130L135 81.25a21.47 21.47 0 0 0 3.58-12.41V21.09a8.57 8.57 0 0 1 8.6-8.59H150c.48 0 1.11 0 1.91.12s2.39.32 4.77.72a36.2 36.2 0 0 1 6.81 1.79 38 38 0 0 1 7.28 3.87 30.43 30.43 0 0 1 6.92 6 28.56 28.56 0 0 1 4.78 9.19 39.94 39.94 0 0 1 1.91 12.66v68.75Z"
        fill="#4b9bea"
      />
    </svg>
  );
}
