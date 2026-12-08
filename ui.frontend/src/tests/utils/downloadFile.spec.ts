/**
Copyright 2026 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import { downloadFile } from '@utils/downloadFile';

describe('downloadFile', () => {
  const url = 'https://bucket.s3.amazonaws.com/analysis.pdf?X-Amz-Signature=abc';
  const blob = new Blob(['analysis'], { type: 'application/pdf' });
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  let fetchSpy: jest.SpyInstance;
  let clickSpy: jest.SpyInstance;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
    fetchSpy.mockResolvedValue({ ok: true, blob: async () => blob });
    clickSpy = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    URL.createObjectURL = jest.fn(() => 'blob:analysis');
    URL.revokeObjectURL = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it('downloadFile_validSignedUrl_downloadsNamedPdfAndCleansUp', async () => {
    let clickedLink: HTMLAnchorElement | undefined;
    clickSpy.mockImplementation(function (this: HTMLAnchorElement) {
      clickedLink = this;
      expect(this.parentElement).toBe(document.body);
      expect(this.href).toBe('blob:analysis');
      expect(this.download).toBe('Session - Analysis.pdf');
    });

    await downloadFile(url, 'Session - Analysis.pdf');

    expect(fetchSpy).toHaveBeenCalledWith(url);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(clickedLink?.isConnected).toBe(false);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:analysis');
  });

  it.each(['http://example.com/file.pdf', 's3://bucket/file.pdf', 'not-a-url'])(
    'downloadFile_invalidUrl_rejectsWithoutFetching (%s)',
    async invalidUrl => {
      await expect(downloadFile(invalidUrl, 'Analysis.pdf')).rejects.toThrow();
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(clickSpy).not.toHaveBeenCalled();
      expect(URL.createObjectURL).not.toHaveBeenCalled();
    }
  );

  it('downloadFile_httpError_rejectsWithoutSavingErrorResponse', async () => {
    fetchSpy.mockResolvedValueOnce({ ok: false, status: 403 });

    await expect(downloadFile(url, 'Analysis.pdf')).rejects.toThrow('Download failed: 403');

    expect(clickSpy).not.toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('downloadFile_networkError_propagatesFailureWithoutDownload', async () => {
    fetchSpy.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(downloadFile(url, 'Analysis.pdf')).rejects.toThrow('Failed to fetch');

    expect(clickSpy).not.toHaveBeenCalled();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('downloadFile_clickError_cleansUpLinkAndObjectUrl', async () => {
    clickSpy.mockImplementationOnce(() => {
      throw new Error('Click failed');
    });

    await expect(downloadFile(url, 'Analysis.pdf')).rejects.toThrow('Click failed');

    expect(document.querySelector('a[href="blob:analysis"]')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:analysis');
  });
});
