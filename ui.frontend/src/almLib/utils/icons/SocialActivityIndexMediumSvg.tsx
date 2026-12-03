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

export const SOCIAL_ACTIVITY_INDEX_MEDIUM_SVG = ({
  className,
  ...rest
}: SVGProps<SVGSVGElement>) => {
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
        d="M40.29 185.656a7.23 7.23 0 0 1 3-5.828 11.294 11.294 0 0 1 7.285-2.4H84.86a11.294 11.294 0 0 1 7.285 2.4 7.23 7.23 0 0 1 3 5.828v93.254a7.23 7.23 0 0 1-3 5.828 11.294 11.294 0 0 1-7.285 2.4H50.575a11.294 11.294 0 0 1-7.285-2.4 7.23 7.23 0 0 1-3-5.828ZM122.572 105.43a10.243 10.243 0 0 1 10.286-10.285h34.284a10.243 10.243 0 0 1 10.286 10.285v171.423a10.243 10.243 0 0 1-10.286 10.285h-34.284a10.243 10.243 0 0 1-10.286-10.285Z"
        fill="#e6a000"
      />
      <path
        d="M204.855 23.148a10.243 10.243 0 0 1 10.285-10.286h34.285a10.243 10.243 0 0 1 10.285 10.286v253.705a10.243 10.243 0 0 1-10.285 10.285H215.14a10.243 10.243 0 0 1-10.285-10.285Z"
        fill="#dedede"
      />
    </svg>
  );
};
