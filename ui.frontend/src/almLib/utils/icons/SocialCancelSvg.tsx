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

export function SOCIAL_CANCEL_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <path d="M76.719 199.063 125.625 150l-48.906-49.063a5.3 5.3 0 0 1 0-7.812l16.406-16.562A5.307 5.307 0 0 1 97.031 75a5.853 5.853 0 0 1 4.062 1.563L150 125.625l49.063-49.062a5.663 5.663 0 0 1 7.812 0l16.563 16.563a5.663 5.663 0 0 1 0 7.812L174.375 150l49.062 49.062a5.664 5.664 0 0 1 0 7.813l-16.563 16.562a5.663 5.663 0 0 1-7.812 0L150 174.375l-48.906 49.062A5.841 5.841 0 0 1 97.031 225a5.3 5.3 0 0 1-3.907-1.563l-16.405-16.562a5.3 5.3 0 0 1 0-7.813Z" />
    </svg>
  );
}
