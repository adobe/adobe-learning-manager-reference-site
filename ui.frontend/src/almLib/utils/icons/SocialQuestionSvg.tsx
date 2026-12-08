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

export function SOCIAL_QUESTION_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      data-name="Layer 1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      className={className}
      {...rest}
    >
      <path d="M277.351 39.825a33.072 33.072 0 0 0-24.226-10.138H46.875a33.072 33.072 0 0 0-24.226 10.138A33.078 33.078 0 0 0 12.5 64.062v137.5A33.079 33.079 0 0 0 22.649 225.8a33.071 33.071 0 0 0 24.226 10.137h68.75l26.262 31.041a11.538 11.538 0 0 0 16.226 0l26.262-31.041h68.75a34.634 34.634 0 0 0 34.375-34.375v-137.5a33.078 33.078 0 0 0-10.149-24.237ZM162.215 195.507q-3.957 4.137-11.187 4.129a14.518 14.518 0 0 1-10.839-4.21 14.987 14.987 0 0 1-4.13-10.936 14.447 14.447 0 0 1 4.13-10.663 14.652 14.652 0 0 1 10.839-4.129 14.941 14.941 0 0 1 10.929 4.129 14.3 14.3 0 0 1 4.218 10.663 15.637 15.637 0 0 1-3.96 11.017Zm18.929-85.6a45.545 45.545 0 0 1-6.025 9.646q-2.928 3.339-8.259 8.856-3.786 3.968-5.331 5.678a32.865 32.865 0 0 0-3.274 4.468 9.663 9.663 0 0 0-1.718 5c0 2.855 1.145 6.306 3.444 10.323a1.565 1.565 0 0 1 0 1.71 1.627 1.627 0 0 1-1.379.693h-17.381a3.616 3.616 0 0 1-2.581-1.209 20.385 20.385 0 0 1-5.331-13.937 17.171 17.171 0 0 1 2.234-8 33.575 33.575 0 0 1 4.387-6.613q2.154-2.419 6.453-6.711 3.956-3.967 6.194-6.452a31.766 31.766 0 0 0 4.307-6.452 16.477 16.477 0 0 0 2.065-7.581 12.969 12.969 0 0 0-4.565-9.969q-4.561-4.137-13.163-4.129a57.663 57.663 0 0 0-23.4 4.984 1.575 1.575 0 0 1-.686.177c-.581 0-.919-.113-1.032-.354a2.5 2.5 0 0 1-.344-1.035V73.173c0-1.371.347-2.242 1.032-2.581q12.388-6.192 29.422-6.192t27.527 9.211q10.5 9.194 10.5 24a27.608 27.608 0 0 1-3.096 12.289Z" />
    </svg>
  );
}
