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

export function LO_RESOURCE_LINK_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        fill-rule="evenodd"
        clip-rule="evenodd"
        d="M4.0327 2C2.6609 2 1.54883 3.11207 1.54883 4.48387V13.5161C1.54883 14.8879 2.6609 16 4.0327 16H13.9682C15.34 16 16.4521 14.8879 16.4521 13.5161V9C16.4521 8.62587 16.1488 8.32258 15.7746 8.32258C15.4005 8.32258 15.0972 8.62587 15.0972 9V13.5161C15.0972 14.1397 14.5917 14.6452 13.9682 14.6452H4.0327C3.40915 14.6452 2.90367 14.1397 2.90367 13.5161V4.48387C2.90367 3.86032 3.40915 3.35484 4.0327 3.35484H9.00044C9.37457 3.35484 9.67786 3.05155 9.67786 2.67742C9.67786 2.30329 9.37457 2 9.00044 2H4.0327ZM13.1518 3.91619L11.6213 2.38523C11.5898 2.35365 11.5684 2.31346 11.5598 2.26972C11.5511 2.22599 11.5556 2.18066 11.5726 2.13946C11.5897 2.09826 11.6185 2.06303 11.6556 2.03821C11.6926 2.0134 11.7362 2.0001 11.7807 2H16.3452V6.56445C16.3456 6.60951 16.3324 6.65364 16.3075 6.69117C16.2826 6.72871 16.247 6.75792 16.2053 6.77507C16.1636 6.79221 16.1178 6.79649 16.0737 6.78737C16.0296 6.77825 15.9892 6.75613 15.9577 6.72387L14.4272 5.19335L10.1161 9.50445C10.0738 9.54678 10.0163 9.57056 9.95646 9.57056C9.89658 9.57056 9.83916 9.54678 9.79681 9.50445L8.84075 8.54658C8.79842 8.50424 8.77463 8.44681 8.77463 8.38694C8.77463 8.32706 8.79842 8.26963 8.84075 8.22729L13.1518 3.91619Z"
        fill="var(--prime-color-primary)"
      />
    </svg>
  );
}
