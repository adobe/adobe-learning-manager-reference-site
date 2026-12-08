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

export function DOWNLOAD_ICON({ className, fill = '#777', ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" className={className} {...rest}>
      <path
        fill={fill}
        d="M19.375 17.091c.042 1.667-.791 2.5-2.041 2.5h-6.667c-1.25 0-2.083-.833-2.041-2.5H4v5.417h20v-5.417h-4.625zM17.814 12.948c.15 0 .251.069.302.207a.319.319 0 0 1-.078.363l-3.745 3.452c-.082.08-.179.121-.294.121s-.214-.04-.294-.121L9.96 13.518a.32.32 0 0 1-.078-.363.297.297 0 0 1 .302-.207h2.157V5.907c0-.115.04-.214.121-.294a.402.402 0 0 1 .294-.121h2.485c.115 0 .212.04.294.121.08.08.121.179.121.294v7.041h2.158z"
      ></path>
    </svg>
  );
}
