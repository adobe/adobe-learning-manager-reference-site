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

export function INSTANCE_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      focusable="false"
      width="29"
      height="22"
      viewBox="0 0 29 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        d="M27.7 1H8.132c-.16 0-.316.064-.43.178-.114.114-.178.27-.178.43 0 .16.064.316.178.43.114.114.27.178.43.178h18.96V13.84c-.002.082.01.164.04.24.03.077.073.147.13.206.057.06.125.106.2.138.076.032.157.05.24.05.08 0 .16-.018.237-.05.074-.032.142-.08.2-.138.056-.06.1-.13.13-.206.028-.076.04-.158.038-.24V1.608c0-.16-.064-.316-.178-.43-.114-.114-.27-.178-.43-.178zm-3.26 3.262H4.87v.002c-.157.006-.305.073-.414.186-.11.114-.17.265-.17.421 0 .158.06.31.17.423.11.113.257.18.414.186h18.963V17.1c0 .16.064.316.178.43.115.114.27.178.43.178.162 0 .317-.064.43-.178.115-.114.18-.27.18-.43V4.87c0-.16-.065-.316-.18-.43-.113-.114-.268-.178-.43-.178zm-3.26 3.262H1.607c-.16 0-.316.064-.43.178-.114.114-.178.27-.178.43v12.232c0 .16.064.316.178.43.114.114.27.178.43.178h19.57c.162 0 .317-.064.43-.178.115-.114.18-.27.18-.43V8.132c0-.16-.065-.316-.18-.43-.113-.114-.268-.178-.43-.178zM2.214 8.74H20.57v11.016H2.216V8.74z"
        fill="inherit"
      ></path>
    </svg>
  );
}
