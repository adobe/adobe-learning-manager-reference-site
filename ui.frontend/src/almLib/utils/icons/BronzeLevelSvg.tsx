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

export function BRONZE_LEVEL_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="130"
      data-automationid="bronzeSVG"
      height="148"
      aria-labelledby="bronze-badge-title"
      role="img"
      viewBox="0 0 130 148"
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      className={className}
      {...rest}
    >
      <defs>
        <linearGradient x1="68.339%" y1="58.726%" x2="74.008%" y2="83.506%" id="dd">
          <stop stop-color="#88644F" offset="0%" />
          <stop stop-color="#CBBEB6" offset="100%" />
        </linearGradient>
        <linearGradient x1="50%" y1="-4.212%" x2="50%" y2="104.41%" id="ee">
          <stop stop-color="#F0E3DB" offset="0%" />
          <stop stop-color="#8D796B" offset="100%" />
        </linearGradient>
        <filter
          x="-4.1%"
          y="-5.3%"
          width="108.2%"
          height="121.3%"
          filterUnits="objectBoundingBox"
          id="aa"
        >
          <feMorphology radius="3" in="SourceAlpha" result="shadowSpreadOuter1" />
          <feOffset dy="8" in="shadowSpreadOuter1" result="shadowOffsetOuter1" />
          <feGaussianBlur stdDeviation="6.5" in="shadowOffsetOuter1" result="shadowBlurOuter1" />
          <feColorMatrix
            values="0 0 0 0 0.0987544675 0 0 0 0 0.094217502 0 0 0 0 0.198567708 0 0 0 0.4 0"
            in="shadowBlurOuter1"
          />
        </filter>
        <filter
          x="-7.3%"
          y="-7.8%"
          width="114.5%"
          height="110.5%"
          filterUnits="objectBoundingBox"
          id="ff"
        >
          <feMorphology radius=".5" in="SourceAlpha" result="shadowSpreadOuter1" />
          <feOffset dy="1" in="shadowSpreadOuter1" result="shadowOffsetOuter1" />
          <feGaussianBlur stdDeviation="3.5" in="shadowOffsetOuter1" result="shadowBlurOuter1" />
          <feColorMatrix
            values="0 0 0 0 0.485592165 0 0 0 0 0.465303177 0 0 0 0 0.449487351 0 0 0 0.6 0"
            in="shadowBlurOuter1"
          />
        </filter>
        <path
          d="M68.48.739l55.637 32.122a2.56 2.56 0 011.28 2.217v64.244a2.56 2.56 0 01-1.28 2.217L68.48 133.661a2.56 2.56 0 01-2.56 0l-55.637-32.122a2.56 2.56 0 01-1.28-2.217V35.078c0-.915.488-1.76 1.28-2.217L65.92.739a2.56 2.56 0 012.56 0z"
          id="bb"
        />
        <path
          id="gg"
          d="M67.5 77.25L48.397 93.793l9.83-23.28-21.636-13.056 25.178 2.155L67.5 35l5.73 24.612 25.18-2.155-21.637 13.056 9.83 23.28z"
        />
        <radialGradient cx="29.693%" cy="5.113%" fx="29.693%" fy="5.113%" r="90.633%" id="cc">
          <stop stop-color="#DFC7BB" offset="0%" />
          <stop stop-color="#A58F83" offset="100%" />
        </radialGradient>
      </defs>
      <g fill="none" fillRule="evenodd">
        <use filter="url(#aa)" xlinkHref="#bb" fill="#000" transform="translate(-2)" />
        <path
          d="M67.704 6.06l53.14 30.68a.208.208 0 01.103.18v61.36c0 .074-.04.143-.104.18l-53.139 30.68a.208.208 0 01-.208 0l-53.14-30.68a.208.208 0 01-.103-.18V36.92c0-.074.04-.143.104-.18L67.496 6.06a.208.208 0 01.208 0z"
          fill="url(#cc)"
          transform="translate(-2)"
        />
        <path
          d="M67.508 6.32L14.484 37.04l.092 61.28 53.116 30.56 53.024-30.72-.092-61.28L67.508 6.32z"
          stroke="url(#dd)"
          strokeWidth="3"
          transform="translate(-2)"
        />
        <path
          d="M69.9 3.864a4.6 4.6 0 00-4.6 0L13.553 33.74a4.6 4.6 0 00-2.3 3.984v59.752a4.597 4.597 0 002.3 3.984L65.3 131.336a4.597 4.597 0 004.6 0l51.747-29.876a4.597 4.597 0 002.3-3.984V37.724a4.6 4.6 0 00-2.3-3.984L69.9 3.864z"
          stroke="url(#ee)"
          strokeWidth="6"
          transform="translate(-2)"
        />
        <g transform="translate(-2)">
          <use fill="#000" filter="url(#ff)" xlinkHref="#gg" />
          <use fill="#6F503E" xlinkHref="#gg" />
        </g>
      </g>
    </svg>
  );
}
