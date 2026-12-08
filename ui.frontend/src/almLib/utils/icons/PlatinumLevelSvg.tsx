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

export function PLATINUM_LEVEL_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="130"
      height="148"
      data-automationid="platinumSVG"
      aria-labelledby="platinum-badge-title"
      role="img"
      viewBox="0 0 130 148"
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      className={className}
      {...rest}
    >
      <defs>
        <radialGradient cx="29.693%" cy="5.113%" fx="29.693%" fy="5.113%" r="90.633%" id="c1">
          <stop stop-color="#FEAF12" offset="0%" />
          <stop stop-color="#F66F16" offset="100%" />
        </radialGradient>
        <radialGradient cx="29.693%" cy="5.113%" fx="29.693%" fy="5.113%" r="90.633%" id="d1">
          <stop stop-color="#C2D5D9" offset="0%" />
          <stop stop-color="#77898D" offset="100%" />
        </radialGradient>
        <linearGradient x1="68.339%" y1="58.726%" x2="74.008%" y2="83.506%" id="e1">
          <stop stop-color="#5A666A" offset="0%" />
          <stop stop-color="#DBE2E5" offset="100%" />
        </linearGradient>
        <linearGradient x1="50%" y1="-4.212%" x2="50%" y2="104.41%" id="f1">
          <stop stop-color="#CED8DC" offset="0%" />
          <stop stop-color="#5F7176" offset="100%" />
        </linearGradient>
        <filter
          x="-4.1%"
          y="-5.3%"
          width="108.2%"
          height="121.3%"
          filterUnits="objectBoundingBox"
          id="a1"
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
          x="-7.6%"
          y="-8.5%"
          width="115.1%"
          height="110.5%"
          filterUnits="objectBoundingBox"
          id="g1"
        >
          <feOffset dy="1" in="SourceAlpha" result="shadowOffsetOuter1" />
          <feGaussianBlur stdDeviation="2" in="shadowOffsetOuter1" result="shadowBlurOuter1" />
          <feColorMatrix
            values="0 0 0 0 0.184538468 0 0 0 0 0.26125563 0 0 0 0 0.283174819 0 0 0 0.3 0"
            in="shadowBlurOuter1"
          />
        </filter>
        <path
          d="M68.48.739l55.637 32.122a2.56 2.56 0 011.28 2.217v64.244a2.56 2.56 0 01-1.28 2.217L68.48 133.661a2.56 2.56 0 01-2.56 0l-55.637-32.122a2.56 2.56 0 01-1.28-2.217V35.078c0-.915.488-1.76 1.28-2.217L65.92.739a2.56 2.56 0 012.56 0z"
          id="b1"
        />
        <path
          id="h1"
          d="M66.5 77.13L47.397 93.793l9.944-23.317-21.75-13.02L60.84 59.71 66.5 35l5.66 24.709 25.25-2.252-21.751 13.019 9.944 23.317z"
        />
      </defs>
      <g fill="none" fillRule="evenodd">
        <g opacity=".9" transform="translate(-2)">
          <use fill="#000" filter="url(#a1)" xlinkHref="#b1" />
          <use fill="url(#c1)" xlinkHref="#b1" />
          <use fill="url(#d1)" xlinkHref="#b1" />
        </g>
        <path
          d="M66.704 6.06l53.14 30.68a.208.208 0 01.103.18v61.36c0 .074-.04.143-.104.18l-53.139 30.68a.208.208 0 01-.208 0l-53.14-30.68a.208.208 0 01-.103-.18V36.92c0-.074.04-.143.104-.18L66.496 6.06a.208.208 0 01.208 0z"
          fill="url(#d1)"
          transform="translate(-2)"
        />
        <path
          d="M66.508 6.32L13.484 37.04l.092 61.28 53.116 30.56 53.024-30.72-.092-61.28L66.508 6.32z"
          stroke="url(#e1)"
          strokeWidth="3"
          opacity=".737"
          transform="translate(-2)"
        />
        <path
          d="M68.9 3.864a4.6 4.6 0 00-4.6 0L12.553 33.74a4.6 4.6 0 00-2.3 3.984v59.752a4.597 4.597 0 002.3 3.984L64.3 131.336a4.597 4.597 0 004.6 0l51.747-29.876a4.597 4.597 0 002.3-3.984V37.724a4.6 4.6 0 00-2.3-3.984L68.9 3.864z"
          stroke="url(#f1)"
          strokeWidth="6"
          transform="translate(-2)"
        />
        <g transform="translate(-2)">
          <use fill="#000" filter="url(#g1)" xlinkHref="#h1" />
          <use fill="#2F484E" xlinkHref="#h1" />
        </g>
      </g>
    </svg>
  );
}
