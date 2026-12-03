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

export function GOLD_LEVEL_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="130"
      height="149"
      data-automationid="goldSVG"
      aria-labelledby="gold-badge-title"
      role="img"
      viewBox="0 0 130 148"
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      className={className}
      {...rest}
    >
      <defs>
        <radialGradient cx="29.693%" cy="5.113%" fx="29.693%" fy="5.113%" r="90.633%" id="c2">
          <stop stop-color="#FEAF12" offset="0%" />
          <stop stop-color="#F66F16" offset="100%" />
        </radialGradient>
        <radialGradient cx="29.693%" cy="5.113%" fx="29.693%" fy="5.113%" r="90.633%" id="d2">
          <stop stop-color="#FEAF12" offset="0%" />
          <stop stop-color="#FE9E00" offset="100%" />
        </radialGradient>
        <linearGradient x1="68.339%" y1="58.726%" x2="74.008%" y2="83.506%" id="e2">
          <stop stop-color="#D87B24" offset="0%" />
          <stop stop-color="#F8E6D5" offset="100%" />
        </linearGradient>
        <linearGradient x1="50%" y1="-4.212%" x2="50%" y2="104.41%" id="f2">
          <stop stop-color="#FEDFA0" offset="0%" />
          <stop stop-color="#DD7325" offset="100%" />
        </linearGradient>
        <filter
          x="-4.1%"
          y="-5.3%"
          width="108.2%"
          height="121.3%"
          filterUnits="objectBoundingBox"
          id="a2"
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
          x="-11.8%"
          y="-12.3%"
          width="123.5%"
          height="119.5%"
          filterUnits="objectBoundingBox"
          id="g2"
        >
          <feMorphology radius=".5" in="SourceAlpha" result="shadowSpreadOuter1" />
          <feOffset dy="1" in="shadowSpreadOuter1" result="shadowOffsetOuter1" />
          <feGaussianBlur stdDeviation="4.5" in="shadowOffsetOuter1" result="shadowBlurOuter1" />
          <feColorMatrix
            values="0 0 0 0 0.94140625 0 0 0 0 0.44221388 0 0 0 0 0.0530796702 0 0 0 0.7 0"
            in="shadowBlurOuter1"
          />
        </filter>
        <path
          d="M68.48.739l55.637 32.122a2.56 2.56 0 011.28 2.217v64.244a2.56 2.56 0 01-1.28 2.217L68.48 133.661a2.56 2.56 0 01-2.56 0l-55.637-32.122a2.56 2.56 0 01-1.28-2.217V35.078c0-.915.488-1.76 1.28-2.217L65.92.739a2.56 2.56 0 012.56 0z"
          id="b2"
        />
        <path
          id="h2"
          d="M67.5 77.13L48.397 93.793l9.944-23.317-21.75-13.02L61.84 59.71 67.5 35l5.66 24.709 25.25-2.252-21.751 13.019 9.944 23.317z"
        />
      </defs>
      <g fill="none" fillRule="evenodd">
        <g opacity=".9" transform="translate(-2 1)">
          <use fill="#000" filter="url(#a2)" xlinkHref="#b2" />
          <use fill="url(#c2)" xlinkHref="#b2" />
        </g>
        <path
          d="M67.304 5.66l53.14 30.68a.208.208 0 01.103.18v61.36c0 .074-.04.143-.104.18l-53.139 30.68a.208.208 0 01-.208 0l-53.14-30.68a.208.208 0 01-.103-.18V36.52c0-.074.04-.143.104-.18L67.096 5.66a.208.208 0 01.208 0z"
          fill="url(#d2)"
          opacity=".9"
          transform="translate(-2 1)"
        />
        <path
          d="M67.508 5.404L14.383 36.182l.093 61.396 53.216 30.618 53.124-30.778-.092-61.396L67.508 5.404z"
          stroke="url(#e2)"
          strokeWidth="3.2"
          opacity=".9"
          transform="translate(-2 1)"
        />
        <path
          d="M69.5 3.464a4.6 4.6 0 00-4.6 0L13.153 33.34a4.6 4.6 0 00-2.3 3.984v59.752a4.597 4.597 0 002.3 3.984L64.9 130.936a4.597 4.597 0 004.6 0l51.747-29.876a4.597 4.597 0 002.3-3.984V37.324a4.6 4.6 0 00-2.3-3.984L69.5 3.464z"
          stroke="url(#f2)"
          strokeWidth="6"
          transform="translate(-2 1)"
        />
        <g transform="translate(-2 1)">
          <use fill="#000" filter="url(#g2)" xlinkHref="#h2" />
          <use fill="#FFE782" xlinkHref="#h2" />
        </g>
      </g>
    </svg>
  );
}
