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

export const SORT_ORDER_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <path d="M150 59.05l-62.127 62.717c-1.084.982-2.36 1.476-3.837 1.476-1.475 0-2.707-.494-3.69-1.476l-13.723-13.724c-1.08-1.083-1.623-2.36-1.623-3.837 0-1.475.542-2.707 1.623-3.69l79.688-80.13c1.082-1.083 2.362-1.623 3.838-1.623s2.705.54 3.69 1.624l79.687 79.982c.982 1.08 1.476 2.36 1.476 3.836s-.492 2.705-1.475 3.69l-13.87 13.724c-.985 1.082-2.214 1.624-3.69 1.624s-2.707-.542-3.69-1.624L150 59.05zM150 240.95l62.127-62.717c1.084-.982 2.36-1.476 3.837-1.476 1.475 0 2.707.494 3.69 1.476l13.723 13.724c1.082 1.084 1.623 2.362 1.623 3.837s-.542 2.707-1.623 3.69l-79.688 80.13c-1.082 1.083-2.362 1.623-3.838 1.623s-2.705-.54-3.69-1.624L66.477 199.63c-.982-1.082-1.476-2.362-1.476-3.837 0-1.476.493-2.705 1.476-3.69l13.87-13.724c.985-1.083 2.214-1.625 3.69-1.625s2.707.542 3.69 1.624L150 240.95z"></path>
    </svg>
  );
};
