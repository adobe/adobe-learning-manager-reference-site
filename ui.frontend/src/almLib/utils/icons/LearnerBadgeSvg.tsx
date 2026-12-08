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

export const LEARNER_BADGE_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <path d="M173.913 193.043h-47.826a4.783 4.783 0 1 1 0-9.565h47.826a4.783 4.783 0 1 1 0 9.565ZM150 164.348a28.7 28.7 0 1 1 28.7-28.7 28.658 28.658 0 0 1-28.7 28.7Z" />
      <path d="M153.811 55.488c1.27.805 68.013 43.453 68.013 43.453a7.068 7.068 0 0 1 3.263 5.956V195.1a7.068 7.068 0 0 1-3.263 5.956l-68.019 43.457a7.068 7.068 0 0 1-7.611 0l-68.018-43.454a7.068 7.068 0 0 1-3.263-5.956V104.9a7.068 7.068 0 0 1 3.263-5.956l68.013-43.453A6.873 6.873 0 0 1 150 54.38a7.26 7.26 0 0 1 3.811 1.108ZM150 41.327a7.142 7.142 0 0 0-3.588.966L67.176 92.916a7.068 7.068 0 0 0-3.263 5.956v102.256a7.068 7.068 0 0 0 3.263 5.956l79.019 50.484a7.068 7.068 0 0 0 7.611 0l79.019-50.484a7.068 7.068 0 0 0 3.263-5.956V98.872a7.068 7.068 0 0 0-3.263-5.956l-79.266-50.642a7.875 7.875 0 0 0-3.559-.947Z" />
    </svg>
  );
};
