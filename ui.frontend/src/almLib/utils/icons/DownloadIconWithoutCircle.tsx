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

export function DOWNLOAD_ICON_WITHOUT_CIRCLE({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        d="M12.1773 8.48407C11.9145 8.22128 11.4873 8.21952 11.2228 8.48407L9.67764 10.0268V2.47499C9.67764 2.10233 9.3753 1.79999 9.00264 1.79999C8.62999 1.79999 8.32764 2.10233 8.32764 2.47499V10.0345L6.77725 8.48406C6.51358 8.22039 6.08643 8.22039 5.82275 8.48406C5.55908 8.74774 5.55908 9.17488 5.82275 9.43856L8.521 12.1368C8.65283 12.2686 8.8251 12.3346 8.99824 12.3346C9.17051 12.3346 9.34365 12.2686 9.47549 12.1368L12.1772 9.43856C12.4409 9.17577 12.4409 8.74774 12.1773 8.48407Z"
        fill="var(--prime-color-primary)"
      />
      <path
        d="M14.1748 16.2H3.8248C2.7086 16.2 1.7998 15.2912 1.7998 14.175V12.3557C1.7998 11.983 2.10215 11.6807 2.4748 11.6807C2.84746 11.6807 3.1498 11.983 3.1498 12.3557V14.175C3.1498 14.5468 3.45302 14.85 3.8248 14.85H14.1748C14.5466 14.85 14.8498 14.5468 14.8498 14.175V12.3557C14.8498 11.983 15.1522 11.6807 15.5248 11.6807C15.8975 11.6807 16.1998 11.983 16.1998 12.3557V14.175C16.1998 15.2912 15.291 16.2 14.1748 16.2Z"
        fill="var(--prime-color-primary)"
      />
    </svg>
  );
}
