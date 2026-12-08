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

type AddedTickSvgProps = { fill?: string } & SVGProps<SVGSVGElement>;

export function ADDED_TICK_SVG({ fill = '#337ab7', className, ...rest }: AddedTickSvgProps) {
  return (
    <svg
      width="40"
      height="40"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 300 300"
      className={className}
      {...rest}
    >
      <path
        d="M103.443 39.484C118.225 33.164 133.744 30 150 30s31.775 3.164 46.557 9.484c14.799 6.32 27.573 14.858 38.337 25.622s19.302 23.546 25.631 38.337C266.836 118.234 270 133.753 270 150c0 16.256-3.164 31.775-9.475 46.565-6.328 14.791-14.866 27.573-25.631 38.337s-23.538 19.302-38.337 25.622C181.775 266.844 166.256 270 150 270s-31.775-3.156-46.557-9.475c-14.799-6.32-27.573-14.858-38.337-25.622s-19.302-23.546-25.631-38.337C33.164 181.775 30 166.256 30 150c0-16.247 3.164-31.766 9.475-46.557 6.328-14.791 14.866-27.573 25.631-38.337s23.538-19.302 38.337-25.622zm18.013 181.975c.971.971 2.16 1.456 3.549 1.456s2.561-.485 3.532-1.456l102.924-102.916c.971-.971 1.456-2.151 1.456-3.541 0-1.39-.485-2.57-1.456-3.541L213.548 93.54c-.988-.963-2.16-1.456-3.549-1.456s-2.578.494-3.549 1.456l-81.445 81.462-26.468-26.459c-.971-.971-2.143-1.456-3.532-1.456s-2.578.486-3.549 1.456l-17.913 17.921c-.971.971-1.456 2.151-1.456 3.541s.485 2.57 1.456 3.541l47.913 47.913z"
        fill={fill}
      />
    </svg>
  );
}
