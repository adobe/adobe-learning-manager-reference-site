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

export const SEATS_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12.3948 1C13.3548 1 14.2548 1.37 14.9348 2.05C15.6148 2.73 15.9848 3.64 15.9848 4.6V9.81C15.9848 10.24 15.6348 10.6 15.1948 10.6H4.78483C4.35483 10.6 3.99483 10.25 3.99483 9.81V4.6C3.99483 3.63 4.36483 2.73 5.04483 2.05C5.72483 1.37 6.63483 1 7.59483 1H12.3948ZM14.4448 9.26C14.5648 9.26 14.6548 9.16 14.6548 9.05V4.6C14.6548 3.99 14.4248 3.43 13.9948 3C13.5648 2.57 12.9948 2.34 12.3948 2.34H7.59483C6.98483 2.34 6.42483 2.57 5.99483 3C5.57483 3.43 5.33483 4 5.33483 4.6V9.05C5.33483 9.17 5.43483 9.26 5.54483 9.26H14.4448ZM4.77483 11.8H15.2148C15.6448 11.8 15.9948 12.15 15.9948 12.58V15.82C15.9948 16.25 15.6448 16.6 15.2148 16.6H4.77483C4.34483 16.6 3.99483 16.25 3.99483 15.82V12.58C3.99483 12.15 4.34483 11.8 4.77483 11.8ZM14.4648 15.26C14.5648 15.26 14.6548 15.18 14.6548 15.07H14.6448V13.34C14.6448 13.24 14.5648 13.15 14.4548 13.15H5.52483C5.42483 13.15 5.33483 13.23 5.33483 13.34V15.07C5.33483 15.17 5.41483 15.26 5.52483 15.26H14.4648ZM18.5448 19H17.2548C17.1148 19 17.0048 18.89 17.0048 18.76V9.74C17.0048 9.61 17.1148 9.5 17.2548 9.5H18.0048C18.4448 9.5 18.8048 9.84 18.8048 10.26V18.76C18.8048 18.89 18.6948 19 18.5548 19H18.5448ZM2.73482 19H1.44482C1.30482 19 1.19482 18.89 1.19482 18.76V10.26C1.19482 9.84 1.55482 9.5 1.98482 9.5H2.73482C2.87482 9.5 2.98482 9.61 2.98482 9.74V18.76C2.98482 18.89 2.87482 19 2.73482 19Z"
      />
    </svg>
  );
};
