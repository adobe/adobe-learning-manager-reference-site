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

export function SILVER_LEVEL_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="130"
      height="148"
      data-automationid="silverSVG"
      aria-labelledby="silver-badge-title"
      role="img"
      viewBox="0 0 130 148"
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      className={className}
      {...rest}
    >
      <defs>
        <radialGradient cx="29.693%" cy="5.113%" fx="29.693%" fy="5.113%" r="90.633%" id="c3">
          <stop stop-color="#C2C5C6" offset="0%" />
          <stop stop-color="gray" offset="100%" />
        </radialGradient>
        <radialGradient cx="29.693%" cy="5.113%" fx="29.693%" fy="5.113%" r="90.633%" id="d3">
          <stop stop-color="#CDCDCD" offset="0%" />
          <stop stop-color="#787878" offset="100%" />
        </radialGradient>
        <linearGradient x1="68.339%" y1="58.726%" x2="74.008%" y2="83.506%" id="e3">
          <stop stop-color="#828282" offset="0%" />
          <stop stop-color="#DBE2E5" offset="100%" />
        </linearGradient>
        <linearGradient x1="50%" y1="-4.212%" x2="50%" y2="104.41%" id="f3">
          <stop stop-color="#D0D4D5" offset="0%" />
          <stop stop-color="#767676" offset="100%" />
        </linearGradient>
        <filter
          x="-4.1%"
          y="-5.3%"
          width="108.2%"
          height="121.3%"
          filterUnits="objectBoundingBox"
          id="a3"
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
          x="-4.9%"
          y="-5.5%"
          width="109.9%"
          height="105.9%"
          filterUnits="objectBoundingBox"
          id="g3"
        >
          <feMorphology radius=".5" in="SourceAlpha" result="shadowSpreadOuter1" />
          <feOffset dy="1" in="shadowSpreadOuter1" result="shadowOffsetOuter1" />
          <feGaussianBlur stdDeviation="3" in="shadowOffsetOuter1" result="shadowBlurOuter1" />
          <feColorMatrix
            values="0 0 0 0 0.117527174 0 0 0 0 0.115050523 0 0 0 0 0.113119905 0 0 0 0.7 0"
            in="shadowBlurOuter1"
          />
        </filter>
        <path
          d="M68.48.739l55.637 32.122a2.56 2.56 0 011.28 2.217v64.244a2.56 2.56 0 01-1.28 2.217L68.48 133.661a2.56 2.56 0 01-2.56 0l-55.637-32.122a2.56 2.56 0 01-1.28-2.217V35.078c0-.915.488-1.76 1.28-2.217L65.92.739a2.56 2.56 0 012.56 0z"
          id="b3"
        />
        <path
          id="h3"
          d="M67.5 77.25L48.397 93.793l9.83-23.28-21.636-13.056 25.178 2.155L67.5 35l5.73 24.612 25.18-2.155-21.637 13.056 9.83 23.28z"
        />
      </defs>
      <g fill="none" fillRule="evenodd">
        <g transform="translate(-2)">
          <use fill="#000" filter="url(#a3)" xlinkHref="#b3" />
          <use fill="url(#c3)" xlinkHref="#b3" />
        </g>
        <path
          d="M67.704 6.06l53.14 30.68a.208.208 0 01.103.18v61.36c0 .074-.04.143-.104.18l-53.139 30.68a.208.208 0 01-.208 0l-53.14-30.68a.208.208 0 01-.103-.18V36.92c0-.074.04-.143.104-.18L67.496 6.06a.208.208 0 01.208 0z"
          fill="url(#d3)"
          transform="translate(-2)"
        />
        <path
          d="M67.508 6.32L14.484 37.04l.092 61.28 53.116 30.56 53.024-30.72-.092-61.28L67.508 6.32z"
          stroke="url(#e3)"
          strokeWidth="3"
          transform="translate(-2)"
        />
        <path
          d="M69.9 3.864a4.6 4.6 0 00-4.6 0L13.553 33.74a4.6 4.6 0 00-2.3 3.984v59.752a4.597 4.597 0 002.3 3.984L65.3 131.336a4.597 4.597 0 004.6 0l51.747-29.876a4.597 4.597 0 002.3-3.984V37.724a4.6 4.6 0 00-2.3-3.984L69.9 3.864z"
          stroke="url(#f3)"
          strokeWidth="6"
          transform="translate(-2)"
        />
        <g transform="translate(-2)">
          <use fill="#000" filter="url(#g3)" xlinkHref="#h3" />
          <use fill="#DADBDD" xlinkHref="#h3" />
        </g>
      </g>
    </svg>
  );
}
