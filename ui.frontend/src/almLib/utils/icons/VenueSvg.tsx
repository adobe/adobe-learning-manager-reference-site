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

export const VENUE_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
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
        d="M17.137 8.28884C17.137 4.18323 13.6969 0.877324 9.54749 1.13509C6.1129 1.34845 3.29133 4.0465 2.90822 7.4763C2.78674 8.56384 2.91362 9.60898 3.23255 10.5655C4.23031 13.7954 7.07222 16.8619 8.52381 18.2822C9.34041 19.0812 10.6385 19.0756 11.4517 18.2797C12.8144 16.946 15.3718 14.19 16.5155 11.2135C16.9137 10.3201 17.137 9.33039 17.137 8.28884ZM9.64049 2.6322C12.9139 2.42886 15.637 5.03549 15.637 8.28884C15.637 9.12016 15.4577 9.90777 15.1383 10.6186C15.1325 10.6317 15.127 10.645 15.1218 10.6584C14.1065 13.3164 11.75 15.8889 10.4025 17.2077L10.8682 17.6836L10.4025 17.2077C10.169 17.4362 9.803 17.4353 9.57285 17.2101C8.12502 15.7935 5.53699 12.9528 4.66346 10.1154L4.65785 10.0979C4.40376 9.33912 4.30207 8.51006 4.39894 7.64282C4.70169 4.93255 6.93777 2.8001 9.64049 2.6322ZM8.13698 7.82261C8.13698 6.79376 8.97102 5.95972 9.99987 5.95972C11.0287 5.95972 11.8628 6.79376 11.8628 7.82261C11.8628 8.85146 11.0287 9.68551 9.99987 9.68551C8.97102 9.68551 8.13698 8.85146 8.13698 7.82261ZM9.99987 4.45972C8.1426 4.45972 6.63698 5.96534 6.63698 7.82261C6.63698 9.67989 8.1426 11.1855 9.99987 11.1855C11.8571 11.1855 13.3628 9.67989 13.3628 7.82261C13.3628 5.96534 11.8571 4.45972 9.99987 4.45972Z"
      />
    </svg>
  );
};
