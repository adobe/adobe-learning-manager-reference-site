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

export function CERTIFICATION_VALIDITY_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M15.6512 14.8643L18.2614 12.2541C18.5795 11.9363 18.5795 11.4207 18.2614 11.1029C17.9432 10.7847 17.4283 10.7847 17.1102 11.1029L14.5 13.713L11.8898 11.1029C11.5717 10.7847 11.0568 10.7847 10.7386 11.1029C10.4205 11.4207 10.4205 11.9363 10.7386 12.2541L13.3488 14.8643L10.7386 17.4744C10.4205 17.7922 10.4205 18.3078 10.7386 18.6256C10.8977 18.7847 11.106 18.8643 11.3142 18.8643C11.5225 18.8643 11.7308 18.7847 11.8898 18.6256L14.5 16.0155L17.1101 18.6256C17.2692 18.7847 17.4771 18.8643 17.6858 18.8643C17.8944 18.8643 18.1023 18.7847 18.2614 18.6256C18.5795 18.3078 18.5795 17.7922 18.2614 17.4744L15.6512 14.8643Z"
        fill="var(--prime-icon-color)"
      />
      <path
        d="M7.39355 16.3856H3.75C3.33643 16.3856 3 16.0487 3 15.6356V8.38562H16.75C17.1641 8.38562 17.5 8.04968 17.5 7.63562V5.13562C17.5 3.89539 16.4907 2.88562 15.25 2.88562H13.25V1.88562C13.25 1.47156 12.9141 1.13562 12.5 1.13562C12.0859 1.13562 11.75 1.47156 11.75 1.88562V2.88562H7.25V1.88562C7.25 1.47156 6.91406 1.13562 6.5 1.13562C6.08594 1.13562 5.75 1.47156 5.75 1.88562V2.88562H3.75C2.50928 2.88562 1.5 3.89539 1.5 5.13562V15.6356C1.5 16.8758 2.50928 17.8856 3.75 17.8856H7.39355C7.80761 17.8856 8.14355 17.5497 8.14355 17.1356C8.14355 16.7216 7.80761 16.3856 7.39355 16.3856ZM3.75 4.38562H5.75V4.88562C5.75 5.29968 6.08594 5.63562 6.5 5.63562C6.91406 5.63562 7.25 5.29968 7.25 4.88562V4.38562H11.75V4.88562C11.75 5.29968 12.0859 5.63562 12.5 5.63562C12.9141 5.63562 13.25 5.29968 13.25 4.88562V4.38562H15.25C15.6636 4.38562 16 4.72253 16 5.13562V6.88562H3V5.13562C3 4.72253 3.33643 4.38562 3.75 4.38562Z"
        fill="var(--prime-icon-color)"
      />
    </svg>
  );
}
