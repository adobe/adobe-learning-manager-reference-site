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

type AvgRatingStarProps = { fill?: string } & SVGProps<SVGSVGElement>;

export function AVG_RATING_STAR({ fill = '#ffb900', className, ...rest }: AvgRatingStarProps) {
  return (
    <svg
      width="12"
      height="13"
      viewBox="0 0 12 13"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...rest}
    >
      <g clipPath="url(#clip0_919_2442)">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M6.1591 0.700087L7.59976 4.51009L11.6711 4.70275C11.7055 4.70454 11.7385 4.71671 11.7657 4.73766C11.793 4.7586 11.8133 4.78733 11.824 4.82005C11.8346 4.85277 11.835 4.88795 11.8252 4.92093C11.8154 4.9539 11.7959 4.98313 11.7691 5.00475L8.5891 7.55342L9.66376 11.4868C9.67299 11.5201 9.67183 11.5555 9.66043 11.5881C9.64903 11.6208 9.62794 11.6492 9.59998 11.6695C9.57201 11.6899 9.5385 11.7012 9.50391 11.7021C9.46933 11.7029 9.43532 11.6931 9.40643 11.6741L5.99976 9.43342L2.5931 11.6721C2.5642 11.6911 2.5302 11.7009 2.49561 11.7001C2.46103 11.6992 2.42752 11.6879 2.39955 11.6675C2.37158 11.6472 2.35049 11.6188 2.33909 11.5861C2.3277 11.5535 2.32653 11.5181 2.33576 11.4848L3.41043 7.55142L0.23043 5.00475C0.202666 4.9834 0.182174 4.954 0.171757 4.92056C0.161339 4.88712 0.161504 4.85128 0.172229 4.81794C0.182953 4.7846 0.203715 4.75538 0.231674 4.73429C0.259633 4.71319 0.293425 4.70125 0.32843 4.70009L4.39976 4.51009L5.84043 0.700087C5.8528 0.667862 5.87465 0.640145 5.90309 0.620594C5.93154 0.601042 5.96525 0.590576 5.99976 0.590576C6.03428 0.590576 6.06799 0.601042 6.09643 0.620594C6.12488 0.640145 6.14673 0.667862 6.1591 0.700087Z"
          fill="#FFB901"
        />
      </g>
      <defs>
        <clipPath id="clip0_919_2442">
          <rect width="12" height="12" fill="white" transform="translate(0 0.5)" />
        </clipPath>
      </defs>
    </svg>
  );
}
