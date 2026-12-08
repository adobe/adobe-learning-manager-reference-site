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

export function FILE_UPLOADED_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="19"
      height="20"
      fill="none"
      className={className}
      {...rest}
    >
      <path
        fill="#292929"
        d="M11.528 11.491 8.525 8.493a.75.75 0 0 0-1.06 0l-2.997 2.998a.75.75 0 1 0 1.06 1.06L7.25 10.83v8.18a.75.75 0 0 0 1.5 0v-8.173l1.718 1.715a.75.75 0 1 0 1.06-1.06"
      />
      <path
        fill="#292929"
        d="M13.75 18h-2.799a.75.75 0 0 1 0-1.5h2.799c.414 0 .75-.337.75-.75V5.25a.75.75 0 0 0-.75-.75H2.25a.75.75 0 0 0-.75.75v10.5c0 .413.336.75.75.75h2.726a.75.75 0 0 1 0 1.5H2.25C1.01 18 0 16.99 0 15.75V5.25C0 4.01 1.01 3 2.25 3h11.5C14.99 3 16 4.01 16 5.25v10.5c0 1.24-1.01 2.25-2.25 2.25"
      />
      <circle cx="14" cy="5" r="5" fill="#fff" />
      <path
        fill="green"
        fillRule="evenodd"
        d="M14 0a5 5 0 1 0 0 10 5 5 0 0 0 0-10m3.333 2.838-3.952 5.081a.38.38 0 0 1-.274.144h-.022a.38.38 0 0 1-.266-.11l-2.433-2.435a.375.375 0 0 1 0-.53l.415-.415a.375.375 0 0 1 .53 0L13 6.244l3.285-4.221a.376.376 0 0 1 .526-.066l.455.354a.376.376 0 0 1 .066.527"
        clipRule="evenodd"
      />
    </svg>
  );
}
