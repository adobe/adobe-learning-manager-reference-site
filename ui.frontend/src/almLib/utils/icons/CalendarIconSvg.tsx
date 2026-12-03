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

export function CALENDAR_ICON_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      id="calenderEmptySession"
      // automationid="calenderEmptySession"
      className={className}
      {...rest}
    >
      <path d="M204.464 173.279a2.22 2.22 0 00-1.259-.323h-11.824a1.742 1.742 0 00-1.971 1.971v11.823a2.846 2.846 0 00.087.706 49.3 49.3 0 0114.967-14.177z" />
      <rect x="189.411" y="141.428" width="15.765" height="15.765" rx="1.971" ry="1.971" />
      <path d="M180.9 215.193a49.173 49.173 0 011.186-10.707H81.03a1.742 1.742 0 01-1.971-1.971v-90.646a1.742 1.742 0 011.971-1.97h137.939a1.742 1.742 0 011.971 1.97v55.118a49.078 49.078 0 0123.646 1.386V94.134a15.7 15.7 0 00-15.764-15.764h-7.882v-7.882a15.7 15.7 0 00-15.765-15.765h-15.764a15.7 15.7 0 00-15.765 15.765v7.882h-47.293v-7.882a15.7 15.7 0 00-15.765-15.765H94.824a15.7 15.7 0 00-15.765 15.765v7.882h-7.882a15.7 15.7 0 00-15.764 15.764v118.234a15.7 15.7 0 0015.765 15.765h111.458a49.066 49.066 0 01-1.736-12.94zm8.512-142.734a1.742 1.742 0 011.971-1.97H203.2a1.742 1.742 0 011.971 1.97v19.705a1.742 1.742 0 01-1.971 1.971h-11.819a1.742 1.742 0 01-1.971-1.971zm-94.587 0a1.742 1.742 0 011.971-1.97h11.823a1.742 1.742 0 011.971 1.97v19.705a1.742 1.742 0 01-1.971 1.971H96.795a1.742 1.742 0 01-1.971-1.971z" />
      <path d="M128.324 141.428h11.822a1.971 1.971 0 011.971 1.971v11.823a1.971 1.971 0 01-1.971 1.971h-11.823a1.97 1.97 0 01-1.97-1.97V143.4a1.971 1.971 0 011.971-1.972z" />
      <rect x="157.881" y="141.428" width="15.765" height="15.765" rx="1.971" ry="1.971" />
      <rect x="94.824" y="172.957" width="15.765" height="15.765" rx="1.971" ry="1.971" />
      <rect x="94.824" y="141.428" width="15.765" height="15.765" rx="1.971" ry="1.971" />
      <path d="M128.324 172.957h11.822a1.971 1.971 0 011.971 1.971v11.822a1.971 1.971 0 01-1.971 1.971h-11.823a1.97 1.97 0 01-1.97-1.97v-11.824a1.971 1.971 0 011.971-1.97z" />
      <rect x="157.881" y="172.957" width="15.765" height="15.765" rx="1.971" ry="1.971" />
      <path d="M215.261 179.117a37.55 37.55 0 0129.361 0 37.3 37.3 0 0120.165 20.166 37.544 37.544 0 010 29.361 37.3 37.3 0 01-20.165 20.165 37.55 37.55 0 01-29.361 0 37.3 37.3 0 01-20.161-20.165 37.555 37.555 0 010-29.361 37.3 37.3 0 0120.166-20.166zm11.593 6.6a28.7 28.7 0 00-25.154 25.158 27.909 27.909 0 004.4 18.458.877.877 0 00.591.329.711.711 0 00.657-.2l38.1-38.1a.76.76 0 00-.132-1.248 27.687 27.687 0 00-18.462-4.396zm6.175 56.489a28.353 28.353 0 0020.757-43.615.891.891 0 00-.592-.328.712.712 0 00-.656.2l-38.1 38.1a.758.758 0 00.132 1.248 27.913 27.913 0 0018.459 4.397z" />
    </svg>
  );
}
