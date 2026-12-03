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

export const NOTIFICATION_ICON_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <path d="M89.777 46.089A117.518 117.518 0 0 1 149.991 30 117.426 117.426 0 0 1 210.2 46.089a119.238 119.238 0 0 1 43.706 43.7A117.472 117.472 0 0 1 270 150a117.472 117.472 0 0 1-16.089 60.214 119.173 119.173 0 0 1-43.706 43.7A117.426 117.426 0 0 1 149.991 270a117.518 117.518 0 0 1-60.214-16.089 119.257 119.257 0 0 1-43.689-43.7A117.472 117.472 0 0 1 30 150a117.472 117.472 0 0 1 16.088-60.214 119.322 119.322 0 0 1 43.689-43.697Zm45.872 54.676q5.424 4.887 14.342 4.891t14.359-4.891q5.424-4.9 5.433-13.372 0-8.254-5.223-13.259t-14.342-5q-8.7 0-14.359 5.11a16.958 16.958 0 0 0-5.642 13.154q0 8.471 5.432 13.367Zm29.993 122.28v-93.911a5.2 5.2 0 0 0-5.206-5.223h-20.874a5.2 5.2 0 0 0-5.223 5.223v93.911a5.189 5.189 0 0 0 5.223 5.214h20.875a5.189 5.189 0 0 0 5.206-5.214Z" />
    </svg>
  );
};
