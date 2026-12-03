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

export function Warning_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      focusable="false"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 28 28"
      className={className}
      {...rest}
    >
      <path
        fill="#F9D171"
        d="M21.423 20.25c-.156-.313-6.484-12.813-6.484-12.813S14.47 6.5 14 6.5c-.468 0-.937.938-.937.938L6.577 20.406c-.156.313-.156 1.094.782 1.094H20.64c.937 0 .937-.937.78-1.25zm-8.516-9.063c0-.05.013-.122.107-.16.225-.09.686-.153.967-.153.376 0 .78.05.986.114.094.038.128.102.128.14v.996c0 1.406-.394 3.918-.47 4.3 0 .037-.02.075-.13.075h-.99c-.073 0-.11-.027-.13-.077-.038-.356-.47-2.892-.47-4.3v-.936zM14 19.82c-.625 0-1.132-.507-1.132-1.133s.507-1.133 1.133-1.133 1.134.507 1.134 1.133S14.626 19.82 14 19.82z"
      ></path>
    </svg>
  );
}
