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

export function ADD_BUTTON_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8 0C6.41775 0 4.87103 0.469192 3.55544 1.34824C2.23985 2.22729 1.21447 3.47672 0.608967 4.93853C0.00346625 6.40034 -0.15496 8.00887 0.153721 9.56072C0.462403 11.1126 1.22433 12.538 2.34315 13.6569C3.46197 14.7757 4.88743 15.5376 6.43928 15.8463C7.99113 16.155 9.59966 15.9965 11.0615 15.391C12.5233 14.7855 13.7727 13.7602 14.6518 12.4446C15.5308 11.129 16 9.58225 16 8C16 5.87827 15.1571 3.84344 13.6569 2.34315C12.1566 0.842855 10.1217 0 8 0ZM13 8.5C13 8.63261 12.9473 8.75979 12.8536 8.85355C12.7598 8.94732 12.6326 9 12.5 9H9V12.5C9 12.6326 8.94733 12.7598 8.85356 12.8536C8.75979 12.9473 8.63261 13 8.5 13H7.5C7.3674 13 7.24022 12.9473 7.14645 12.8536C7.05268 12.7598 7 12.6326 7 12.5V9H3.5C3.3674 9 3.24022 8.94732 3.14645 8.85355C3.05268 8.75979 3 8.63261 3 8.5V7.5C3 7.36739 3.05268 7.24021 3.14645 7.14645C3.24022 7.05268 3.3674 7 3.5 7H7V3.5C7 3.36739 7.05268 3.24021 7.14645 3.14645C7.24022 3.05268 7.3674 3 7.5 3H8.5C8.63261 3 8.75979 3.05268 8.85356 3.14645C8.94733 3.24021 9 3.36739 9 3.5V7H12.5C12.6326 7 12.7598 7.05268 12.8536 7.14645C12.9473 7.24021 13 7.36739 13 7.5V8.5Z"
        fill="var(--prime-icon-color)"
      />
    </svg>
  );
}
