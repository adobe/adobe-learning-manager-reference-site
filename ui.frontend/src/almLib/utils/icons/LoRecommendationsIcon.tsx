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

export function LO_RECOMMENDATIONS_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  const primeIconColor = 'var(--prime-icon-color)';
  return (
    <svg
      width="20"
      height="20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        d="M13.627 7.154a2.404 2.404 0 0 0-3.28.242L10 7.754l-.347-.356a2.404 2.404 0 0 0-3.282-.24 2.524 2.524 0 0 0-.173 3.653l3.4 3.512a.552.552 0 0 0 .798 0l3.4-3.51a2.525 2.525 0 0 0-.17-3.656v-.003Z"
        stroke={primeIconColor}
        strokeWidth="1.25"
      />
      <path
        d="M1.617 10.319h-.025A.617.617 0 0 1 1 9.68a9.086 9.086 0 0 1 .887-3.588.618.618 0 1 1 1.113.54c-.184.38-.337.775-.456 1.18a7.762 7.762 0 0 0-.308 1.911.619.619 0 0 1-.617.598l-.002-.002ZM7.358 18.58a.611.611 0 0 1-.195-.032 8.953 8.953 0 0 1-3.72-2.373 9.006 9.006 0 0 1-2.173-3.958.618.618 0 1 1 1.198-.3 7.767 7.767 0 0 0 2.711 4.185c.71.564 1.514.998 2.374 1.283a.617.617 0 0 1-.194 1.196l-.001-.002ZM10.189 19.003a.618.618 0 0 1-.015-1.235 7.751 7.751 0 0 0 4.961-1.943.618.618 0 1 1 .82.924 8.983 8.983 0 0 1-5.752 2.256h-.013l-.001-.002ZM17.265 14.79a.617.617 0 0 1-.535-.927 7.765 7.765 0 0 0-12.528-9.03.617.617 0 1 1-.92-.822 8.997 8.997 0 0 1 14.52 10.469.618.618 0 0 1-.537.31Z"
        fill={primeIconColor}
        stroke={primeIconColor}
        strokeWidth=".4"
      />
    </svg>
  );
}
