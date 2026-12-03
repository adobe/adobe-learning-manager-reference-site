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

export const VIDEO_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <path d="M150 40a110 110 0 1 0 110 110A110.128 110.128 0 0 0 150 40Zm0 209.647A99.647 99.647 0 1 1 249.647 150 99.755 99.755 0 0 1 150 249.647Z" />
      <path d="M138.316 103.54a3.608 3.608 0 0 0-3.921-.718 3.3 3.3 0 0 0-2.395 2.963v88.435a3.7 3.7 0 0 0 6.13 2.244l45.028-43.4a4.212 4.212 0 0 0 1.305-3.064 4.142 4.142 0 0 0-1.235-3.053Z" />
    </svg>
  );
};
