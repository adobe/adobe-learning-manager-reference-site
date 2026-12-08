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

export function NOTICE_ICON({ className, ...rest }: SVGProps<SVGSVGElement>) {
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
        d="M10.0002 18.7949C9.39911 18.7949 8.83368 18.5605 8.40887 18.1357L1.86444 11.5908C0.987978 10.7139 0.987978 9.28613 1.86395 8.40918L8.40936 1.86426C9.25799 1.01465 10.7419 1.01465 11.5915 1.86426L18.1359 8.40918C19.0124 9.28613 19.0124 10.7139 18.1364 11.5908L11.591 18.1357C11.1667 18.5605 10.6012 18.7949 10.0002 18.7949ZM10.0002 2.70508C9.79998 2.70508 9.61151 2.7832 9.47039 2.92481L2.92498 9.46973C2.63299 9.76172 2.63299 10.2383 2.92547 10.5303L9.4699 17.0752C9.7531 17.3584 10.2477 17.3584 10.53 17.0752L17.0749 10.5303C17.3674 10.2383 17.3674 9.76173 17.0749 9.46973L10.5304 2.92481C10.3888 2.78321 10.2004 2.70508 10.0002 2.70508Z"
        fill="#F03823"
      />
      <path
        d="M9.99936 14.9983C9.76871 15.0065 9.54398 14.9246 9.37275 14.77C9.04242 14.4054 9.04242 13.8501 9.37275 13.4854C9.5421 13.3271 9.76758 13.2427 9.99939 13.2507C10.2357 13.2412 10.4653 13.3309 10.6324 13.4981C10.7945 13.6658 10.8816 13.892 10.8738 14.1249C10.8862 14.3596 10.8042 14.5895 10.6461 14.7636C10.4725 14.9281 10.2382 15.0132 9.99936 14.9983Z"
        fill="#F03823"
      />
      <path
        d="M10 11.625C9.58594 11.625 9.25 11.2891 9.25 10.875V5.875C9.25 5.46094 9.58594 5.125 10 5.125C10.4141 5.125 10.75 5.46094 10.75 5.875V10.875C10.75 11.2891 10.4141 11.625 10 11.625Z"
        fill="#F03823"
      />
    </svg>
  );
}
