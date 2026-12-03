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

export const QUIZ_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <defs>
        <style>{`
          .cls-1 {
            stroke-width: 0px;
          }
        `}</style>
      </defs>
      <path
        className="cls-1"
        d="m150,40c-60.75,0-110,49.25-110,110s49.25,110,110,110,110-49.25,110-110c-.07-60.72-49.28-109.93-110-110Zm0,209.65c-55.03,0-99.65-44.61-99.65-99.65s44.61-99.65,99.65-99.65,99.65,44.61,99.65,99.65h0c-.06,55.01-44.64,99.59-99.65,99.65Z"
      />
      <g id="QnA">
        <path
          className="cls-1"
          d="m115.58,188.69c-.72,0-1.34-.42-1.65-.62-2.98-2.58-7.91-6.99-13.36-12.14-1.13.11-2.26.21-3.4.21-19.94,0-31.76-14.8-31.76-34.85s12.85-34.74,31.76-34.74c20.15,0,31.66,15.42,31.77,34.44.1,14.07-5.65,24.98-15.01,30.63,4.83,4.43,13.36,12.34,17.79,16.24.31.32.2.83-.21.83h-15.93Zm-17.99-23.55c11.62,0,18.6-9.56,18.6-23.85-.1-14.39-7.19-23.73-19.12-23.73-11,0-18.91,8.53-18.91,23.73,0,13.27,6.78,23.85,19.43,23.85Z"
        />
        <path
          className="cls-1"
          d="m137.23,147.35c0-2.51-.15-6.46-.29-7.94,0-.36.07-.52.51-.52h6.69c.52,0,.74.16.88.52.22.66.37,1.62.52,2.79,3.16-2.64,6.69-4.04,10.65-4.04,5.51,0,12.28,2.79,12.28,14.55v21.74c0,.52-.23.66-.59.66h-7.65c-.44,0-.66-.21-.66-.66v-20.94c0-4.84-2.06-7.64-6.32-7.64-2.94,0-5.36,1.1-7.12,3.01v25.64c0,.37-.22.59-.59.59h-7.71c-.44,0-.59-.21-.59-.59v-27.17h-.01Z"
        />
        <path
          className="cls-1"
          d="m191.22,157.33l-5.65,16.97c-.21.62-.52.82-1.13.82h-10.28c-.62,0-.83-.32-.73-1.03l21.18-60.22c.42-1.03.72-2.06.92-5.56,0-.4.21-.72.62-.72h14.29c.52,0,.62.1.73.62l23.73,65.98c.1.62,0,.93-.62.93h-11.51c-.52,0-.82-.2-1.03-.62l-5.96-17.17h-24.56Zm21.28-11.19c-2.16-6.79-6.99-21.08-9.04-28.28h-.11c-1.63,6.89-5.75,18.92-8.83,28.28h17.99-.01Z"
        />
      </g>
    </svg>
  );
};
