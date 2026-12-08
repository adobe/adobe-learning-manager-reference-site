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

export function SESSION_ANALYSIS_ARROW_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="6"
      height="6"
      viewBox="0 0 6 6"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <path
        fill-rule="evenodd"
        clip-rule="evenodd"
        d="M1.98489 5.96141C1.79641 5.96141 1.61966 5.88768 1.48684 5.7534C1.35549 5.6201 1.28372 5.44383 1.28518 5.25682C1.28664 5.06981 1.36038 4.89452 1.49319 4.76366L3.27883 2.99999L1.50783 1.25097C1.37502 1.11962 1.3008 0.944334 1.29982 0.757324C1.29836 0.570314 1.37013 0.394044 1.50148 0.261234C1.63429 0.126954 1.81105 0.0527344 2.00002 0.0527344C2.18508 0.0527344 2.35988 0.124514 2.49172 0.254884L4.76662 2.50195C4.90432 2.6416 4.97609 2.81787 4.97463 3.00488C4.97317 3.19189 4.89943 3.36718 4.76662 3.49804L2.47707 5.75976C2.34523 5.88964 2.17044 5.96141 1.98489 5.96141Z"
        fill="#0265DC"
      />
    </svg>
  );
}
