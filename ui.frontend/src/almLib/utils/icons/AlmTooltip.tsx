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

export function ALM_TOOLTIP({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        d="M9 16.875C4.65732 16.875 1.125 13.3427 1.125 9C1.125 4.65732 4.65732 1.125 9 1.125C13.3427 1.125 16.875 4.65732 16.875 9C16.875 13.3427 13.3427 16.875 9 16.875ZM9 2.475C5.40175 2.475 2.475 5.40175 2.475 9C2.475 12.5982 5.40175 15.525 9 15.525C12.5982 15.525 15.525 12.5982 15.525 9C15.525 5.40175 12.5982 2.475 9 2.475Z"
        fill="#6D6D6D"
      />
      <path
        d="M9.00097 4.73428C9.20855 4.72697 9.41081 4.80077 9.56492 4.94004C9.86222 5.26859 9.86222 5.76896 9.56492 6.09751C9.4125 6.24016 9.20957 6.31628 9.00094 6.30904C8.78823 6.31757 8.58164 6.23673 8.43122 6.08607C8.28536 5.93496 8.20698 5.73118 8.21399 5.52127C8.20285 5.3098 8.27662 5.10264 8.41892 4.94581C8.57514 4.79755 8.786 4.72092 9.00097 4.73428Z"
        fill="#6D6D6D"
      />
      <path
        d="M9.0002 13.5562C8.62754 13.5562 8.3252 13.2539 8.3252 12.8812V8.52974C8.3252 8.15708 8.62754 7.85474 9.0002 7.85474C9.37285 7.85474 9.6752 8.15708 9.6752 8.52974V12.8812C9.6752 13.2539 9.37285 13.5562 9.0002 13.5562Z"
        fill="#6D6D6D"
      />
    </svg>
  );
}
