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

export const SOCIAL_MORE_OPTIONS_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg
      data-name="Layer 1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      style={{ width: '28px' }}
      className={className ?? 'primeBoardOptionsIcon'}
      {...rest}
    >
      <circle
        className="primeBoardOptionsIconCircle"
        cx="150"
        cy="150"
        r="126.29"
        style={{
          fill: 'none',
          stroke: '#306EB5',
          strokeMiterlimit: 10,
          strokeWidth: '10px',
        }}
      />
      <path
        className="primeBoardOptionsIconPath"
        d="M196.58 164.4a20.46 20.46 0 1 1 14.42 5.92 19.58 19.58 0 0 1-14.42-5.92Zm-61 0a20.47 20.47 0 1 1 14.4 5.92 19.61 19.61 0 0 1-14.38-5.92Zm-61 0A20.32 20.32 0 0 1 89 129.68a20.32 20.32 0 1 1-14.4 34.72Z"
      />
    </svg>
  );
};
