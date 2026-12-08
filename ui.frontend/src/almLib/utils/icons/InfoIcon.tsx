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

export function INFO_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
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
        d="M10 18.75C5.1748 18.75 1.25 14.8252 1.25 10C1.25 5.1748 5.1748 1.25 10 1.25C14.8252 1.25 18.75 5.1748 18.75 10C18.75 14.8252 14.8252 18.75 10 18.75ZM10 2.75C6.00195 2.75 2.75 6.00195 2.75 10C2.75 13.998 6.00195 17.25 10 17.25C13.998 17.25 17.25 13.998 17.25 10C17.25 6.00195 13.998 2.75 10 2.75Z"
        fill="#4B75FF"
      />
      <path
        d="M10.0006 5.26033C10.2313 5.2522 10.456 5.3342 10.6273 5.48895C10.9576 5.854 10.9576 6.40997 10.6273 6.77502C10.4579 6.93353 10.2324 7.0181 10.0006 7.01006C9.76426 7.01954 9.53472 6.92971 9.36759 6.76231C9.20552 6.59441 9.11843 6.36799 9.12622 6.13476C9.11384 5.89979 9.19581 5.66961 9.35392 5.49536C9.5275 5.33062 9.76179 5.24548 10.0006 5.26033Z"
        fill="#4B75FF"
      />
      <path
        d="M10 15.0625C9.58594 15.0625 9.25 14.7266 9.25 14.3125V9.47754C9.25 9.06348 9.58594 8.72754 10 8.72754C10.4141 8.72754 10.75 9.06348 10.75 9.47754V14.3125C10.75 14.7266 10.4141 15.0625 10 15.0625Z"
        fill="#4B75FF"
      />
    </svg>
  );
}
