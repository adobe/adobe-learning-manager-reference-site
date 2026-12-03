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

type DefaultUserAvatarSvgProps = { text?: string } & SVGProps<SVGSVGElement>;

export function DEFAULT_USER_AVATAR_SVG({
  text = '',
  className,
  ...rest
}: DefaultUserAvatarSvgProps) {
  return (
    <svg
      aria-labelledby="default-img-title"
      role="img"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      className={className}
      {...rest}
    >
      <title id="default-img-title" data-automationid="default-img-title">
        {text}
      </title>
      <circle fill="#CCC" cx="150" cy="150" r="125" />
      <path
        fill="#787878"
        d="M120.415 207.773c-1.29 3.354-2.644 5.738-4.06 7.155-3.095 3.094-7.995 6.09-14.696 8.99a326.388 326.388 0 01-20.4 8.026 330.495 330.495 0 00-18.755 7.315C85.052 261.363 115.93 275 150 275c34.108 0 65.02-13.667 87.573-35.815a294.429 294.429 0 00-18.83-7.433 307.5 307.5 0 01-20.304-8.025c-6.643-2.9-11.507-5.897-14.6-8.99-1.42-1.418-2.774-3.803-4.062-7.156-1.29-3.35-2.097-7.057-2.417-11.117-.322-4.06.61-7.702 2.805-10.925l2.9-6.188c1.934-3.995 3.867-8.728 5.8-14.143 1.935-5.414 2.9-9.207 2.9-12.207h2.32c2.062 0 3.738-2.938 5.03-8.87 1.286-5.927 1.933-11.46 1.933-16.616 0-3.994-1.43-6.888-3.88-8.695-.645-.388-1.17-1.025-1.17-1.93v-12.954c0-12.89-.7-22.14-2.503-27.748-1.807-5.607-5.7-8.605-11.886-8.992-.774 0-1.37-.45-1.884-1.354-1.42-3.736-5.068-6.768-10.997-9.088-5.932-2.32-12.17-3.48-18.744-3.48-15.083 0-26.38 4.19-34.307 12.568C107.753 74.224 104 84.73 104 97.362v19.528c0 .647-.59 1.228-1.364 1.74-2.32 1.29-3.583 4.255-3.583 8.896 0 5.415.56 10.997 1.787 16.798 1.224 5.8 2.88 8.676 5.073 8.676h2.32c0 6 3.867 17.042 11.602 32.512 2.19 3.223 3.157 6.91 2.9 11.034-.26 4.127-1.033 7.878-2.32 11.227z"
      />
    </svg>
  );
}
