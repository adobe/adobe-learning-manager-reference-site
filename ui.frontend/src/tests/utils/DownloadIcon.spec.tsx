/*
Copyright 2021 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { DOWNLOAD_ICON } from '@utils/icons/DownloadIcon';

describe('DOWNLOAD_ICON', () => {
  it('defaultsToGrayWhenFillIsNotProvided', () => {
    const { container } = render(<DOWNLOAD_ICON />);
    expect(container.querySelector('path')).toHaveAttribute('fill', '#777');
  });

  it('appliesCustomFillAndPreservesOtherSvgProps', () => {
    const { container } = render(
      <DOWNLOAD_ICON fill="white" className="download-icon" aria-hidden="true" />
    );
    expect(container.querySelector('path')).toHaveAttribute('fill', 'white');
    expect(container.querySelector('svg')).toHaveAttribute('class', 'download-icon');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
