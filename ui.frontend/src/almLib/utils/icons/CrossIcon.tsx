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

export function CROSS_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      version="1.1"
      id="Layer_1"
      xmlns="http://www.w3.org/2000/svg"
      x="0px"
      y="0px"
      viewBox="0 0 300 300"
      enable-background="new 0 0 300 300"
      className={className}
      {...rest}
    >
      <path
        id="cross"
        d="M76.719,199.063L125.625,150l-48.906-49.063C75.571,99.898,75,98.594,75,97.032s0.571-2.863,1.719-3.906
    l16.406-16.563C94.165,75.523,95.469,75,97.032,75c1.562,0,2.914,0.523,4.062,1.563L150,125.625l49.063-49.062
    c1.04-1.04,2.343-1.563,3.906-1.563c1.563,0,2.863,0.523,3.906,1.563l16.563,16.563c1.04,1.042,1.563,2.343,1.563,3.906
    s-0.523,2.866-1.563,3.906L174.375,150l49.062,49.062c1.04,1.042,1.563,2.344,1.563,3.906c0,1.563-0.523,2.866-1.563,3.907
    l-16.563,16.562c-1.042,1.042-2.343,1.563-3.906,1.563c-1.563,0-2.866-0.52-3.906-1.563L150,174.375l-48.906,49.062
    c-1.148,1.042-2.5,1.563-4.062,1.563c-1.563,0-2.866-0.52-3.907-1.563l-16.406-16.562c-1.148-1.041-1.719-2.344-1.719-3.907
    C75,201.407,75.571,200.105,76.719,199.063z"
      />
    </svg>
  );
}
