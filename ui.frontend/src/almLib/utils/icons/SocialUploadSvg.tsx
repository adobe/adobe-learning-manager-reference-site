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

export function SOCIAL_UPLOAD_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      data-name="Layer 1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      className={className}
      {...rest}
    >
      <path d="M290.653 42.982a9.133 9.133 0 0 1-9.173 9.173H18.52a9.133 9.133 0 0 1-9.173-9.173V12.405a8.846 8.846 0 0 1 2.675-6.5 8.841 8.841 0 0 1 6.5-2.675H281.48a8.841 8.841 0 0 1 6.5 2.675 8.846 8.846 0 0 1 2.675 6.5Zm-42.807 143.711h-55.037V287.6a9.138 9.138 0 0 1-9.174 9.173h-67.27a9.138 9.138 0 0 1-9.174-9.173V186.7H52.154a5.587 5.587 0 0 1-5.607-3.566 5.99 5.99 0 0 1 1.02-6.627l95.554-96.825A8.962 8.962 0 0 1 150 76.616a8.222 8.222 0 0 1 6.626 3.059l95.807 96.825a5.359 5.359 0 0 1 1.145 6.5 5.817 5.817 0 0 1-5.732 3.693Z" />
    </svg>
  );
}
