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

export function CERTIFICATION_TYPE_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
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
        d="M12.5001 6.0625C11.8932 6.0625 11.2956 6.14954 10.7151 6.31836L8.14954 1.875C7.88196 1.41113 7.11829 1.41113 6.85071 1.875L1.07727 11.875C0.942993 12.1069 0.942993 12.3931 1.07727 12.625C1.21106 12.8569 1.45862 13 1.72668 13H6.08795C6.34466 16.3162 9.11908 18.9375 12.5001 18.9375C16.0499 18.9375 18.9376 16.0498 18.9376 12.5C18.9376 8.9502 16.0499 6.0625 12.5001 6.0625ZM7.50012 3.75L11.9747 11.5H3.02551L7.50012 3.75ZM12.5001 17.4375C9.94867 17.4375 7.86786 15.4854 7.61316 13H13.2741C13.5421 13 13.7897 12.8569 13.9235 12.625C14.0577 12.3931 14.0577 12.1069 13.9235 11.875L11.497 7.67236C11.8266 7.60327 12.1611 7.5625 12.5001 7.5625C15.2228 7.5625 17.4376 9.77734 17.4376 12.5C17.4376 15.2227 15.2228 17.4375 12.5001 17.4375Z"
        fill="var(--prime-icon-color)"
      />
    </svg>
  );
}
