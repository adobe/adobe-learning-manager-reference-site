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

export function BACK_BUTTON_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <path d="M128.046,150l62.717,62.127a5.526,5.526,0,0,1,1.476,3.837,5.011,5.011,0,0,1-1.476,3.689L177.04,233.377A5.252,5.252,0,0,1,173.2,235a4.778,4.778,0,0,1-3.689-1.623l-80.13-79.687a5.237,5.237,0,0,1-1.624-3.837,4.773,4.773,0,0,1,1.624-3.689l79.982-79.687A5.521,5.521,0,0,1,173.2,65a5.013,5.013,0,0,1,3.69,1.476l13.724,13.871a5,5,0,0,1,0,7.379Z" />
    </svg>
  );
}
