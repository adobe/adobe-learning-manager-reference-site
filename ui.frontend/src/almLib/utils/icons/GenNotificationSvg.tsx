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

export const GEN_NOTIFICATION_SVG = ({ className, ...rest }: SVGProps<SVGSVGElement>) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" className={className} {...rest}>
      <path d="M203.329 141.2a73.13 73.13 0 0 0 8.153 33.241q8.135 16.209 15.918 19.535a4.162 4.162 0 0 1 2.6 3.888v10a4.429 4.429 0 0 1-4.447 4.447H74.447A4.429 4.429 0 0 1 70 207.868v-9.812a3.9 3.9 0 0 1 2.965-4.076q8.524-2.956 16.106-16.941 7.606-13.976 7.6-35.835v-8.888q0-43.332 26.659-56.106V70.1a25.606 25.606 0 0 1 8.341-19.353 25.925 25.925 0 0 1 19.812-7.312 24.648 24.648 0 0 1 17.965 8.888 28.543 28.543 0 0 1 7.224 19.259v4.629q26.665 12.776 26.659 56.106Zm-34.164 108.615q-7.5 6.944-19.165 6.941t-19.165-6.941q-7.5-6.944-7.506-19.724h53.341q.001 12.777-7.505 19.724ZM142.129 77.968a11.131 11.131 0 0 0 15.741-15.741 11.131 11.131 0 0 0-15.741 15.741Z" />
    </svg>
  );
};
