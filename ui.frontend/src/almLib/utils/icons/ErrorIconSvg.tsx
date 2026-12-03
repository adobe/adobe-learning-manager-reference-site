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

export function ERROR_ICON_SVG({ className, ...rest }: SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28" className={className} {...rest}>
      <path d="M21.594 19.356a.82.82 0 01.073.34 1.4 1.4 0 01-.053.42.682.682 0 01-.273.367.916.916 0 01-.546.153H7.207c-.293 0-.515-.073-.666-.22-.151-.147-.22-.302-.206-.466.013-.164.037-.308.073-.433l6.634-13.268c.036-.071.084-.16.147-.267.062-.106.177-.249.346-.426.169-.178.324-.267.466-.267.142 0 .293.08.453.24.16.16.284.32.373.48l.133.24c4.316 8.524 6.527 12.894 6.634 13.107zm-8.413-.779c.227.227.5.34.819.34s.593-.113.819-.34c.227-.227.34-.5.34-.819s-.113-.593-.34-.819c-.227-.227-.5-.34-.819-.34s-.593.113-.819.34c-.227.227-.34.5-.34.819s.114.592.34.819zm-.299-8.493v.959c0 .328.024.744.073 1.246.049.501.1.952.154 1.352a115.943 115.943 0 00.253 1.799c.017.053.062.08.133.08h1.013c.089 0 .133-.027.133-.08.071-.347.169-1.01.293-1.991.124-.982.187-1.783.187-2.405v-1.012c0-.062-.044-.111-.133-.147-.258-.08-.591-.12-.999-.12-.409 0-.742.053-.999.16-.073.026-.108.079-.108.159z" />
    </svg>
  );
}
