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
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getAccessToken: jest.fn(),
  getCsrfToken: jest.fn(),
}));
jest.mock('@utils/restAdapter', () => ({ RestAdapter: { ajax: jest.fn() } }));
jest.mock('evaporate', () => ({ create: jest.fn() }));
jest.mock('spark-md5', () => ({ ArrayBuffer: { hash: jest.fn() } }));
jest.mock('js-sha256', () => ({ sha256: jest.fn() }));
jest.mock('../../store/APIStore', () => ({
  __esModule: true,
  default: { getState: jest.fn(), dispatch: jest.fn() },
}));

const info = (region: string) =>
  JSON.stringify({
    awsKey: 'my-aws-key',
    bucket: 'my-bucket',
    region,
    key: 'uploads/file.jpg',
    awsUrl: 'ignored',
  });

const evaporate = { add: jest.fn(), cancel: jest.fn() };

function arrange({
  region = 'us-east-1',
  csrf = '',
  uploadProgress = 0,
}: { region?: string; csrf?: string; uploadProgress?: number } = {}) {
  jest.resetModules();
  const g = require('@utils/global');
  const ra = require('@utils/restAdapter');
  const Evaporate = require('evaporate');
  const store = require('../../store/APIStore').default;
  g.getALMConfig.mockReturnValue({ primeApiURL: 'https://api.example.com/', csrfToken: csrf });
  g.getAccessToken.mockReturnValue('tok');
  g.getCsrfToken.mockReturnValue('csrf-value');
  ra.RestAdapter.ajax.mockResolvedValue(info(region));
  Evaporate.create.mockResolvedValue(evaporate);
  store.getState.mockReturnValue({ fileUpload: { uploadProgress } });
  evaporate.add.mockReset();
  evaporate.cancel.mockReset();
  return { g, ra, Evaporate, store, utils: require('@utils/uploadUtils') };
}

const config = (Evaporate: any) => Evaporate.create.mock.calls[0][0];

describe('uploadUtils details', () => {
  describe('aws url / region', () => {
    it.each([
      ['us-east-1', 'https://my-bucket.s3.amazonaws.com/uploads/file.jpg'],
      ['us-west-2', 'https://my-bucket.s3.amazonaws.com/uploads/file.jpg'],
      ['eu-west-1', 'https://my-bucket.s3.eu-west-1.amazonaws.com/uploads/file.jpg'],
      ['ap-us-1', 'https://my-bucket.s3.ap-us-1.amazonaws.com/uploads/file.jpg'],
    ])('getUploadInfo_region%s_buildsAwsUrl', async (region, expectedUrl) => {
      const { utils, Evaporate } = arrange({ region });
      await utils.getUploadInfo();
      expect(config(Evaporate).aws_url).toBe(expectedUrl);
    });
  });

  describe('evaporate config', () => {
    it('getUploadInfo_config_mapsUploadInfoAndApiUrl', async () => {
      const { utils, Evaporate, g } = arrange({ region: 'eu-west-1' });
      const spark = require('spark-md5');
      const sha = require('js-sha256');
      spark.ArrayBuffer.hash.mockReturnValue('raw');
      await utils.getUploadInfo();
      const c = config(Evaporate);
      expect(c).toMatchObject({
        aws_key: 'my-aws-key',
        bucket: 'my-bucket',
        awsRegion: 'eu-west-1',
        cloudfront: true,
        xhrWithCredentials: true,
        signerUrl: 'https://api.example.com/uploadSigner',
        awsSignatureVersion: '4',
        computeContentMd5: true,
        logging: false,
        signHeaders: { 'Content-Type': 'application/json', authorization: 'oauth tok' },
      });
      expect(c.signHeaders['X-CSRF-TOKEN']).toBeUndefined();
      expect(c.cryptoHexEncodedHash256).toBe(sha.sha256);
      const data = new ArrayBuffer(2);
      expect(c.cryptoMd5Method(data)).toBe(btoa('raw'));
      expect(spark.ArrayBuffer.hash).toHaveBeenCalledWith(data, true);
      expect(g.getCsrfToken).not.toHaveBeenCalled();
    });

    it('getUploadInfo_csrfConfigured_usesCsrfHeaderAndNoAuthorization', async () => {
      const { utils, Evaporate, g } = arrange({ csrf: 'on' });
      await utils.getUploadInfo();
      const h = config(Evaporate).signHeaders;
      expect(h).toEqual({ 'Content-Type': 'application/json', 'X-CSRF-TOKEN': 'csrf-value' });
      expect(g.getAccessToken).not.toHaveBeenCalled();
    });
  });

  describe('getUploadInfo lifecycle', () => {
    it('getUploadInfo_calledTwice_fetchesAndCreatesOnlyOnce', async () => {
      const { utils, Evaporate, ra } = arrange();
      await utils.getUploadInfo();
      await utils.getUploadInfo();
      expect(ra.RestAdapter.ajax).toHaveBeenCalledTimes(1);
      expect(Evaporate.create).toHaveBeenCalledTimes(1);
    });

    it('getUploadInfo_evaporateCreateFails_logsAndRetriesNextCall', async () => {
      const { utils, Evaporate } = arrange();
      const log = jest.spyOn(console, 'log').mockImplementation(() => {});
      const err = new Error('boom');
      Evaporate.create.mockRejectedValueOnce(err);
      await expect(utils.getUploadInfo()).resolves.toBeUndefined();
      expect(log).toHaveBeenCalledWith(err);
      await utils.getUploadInfo();
      expect(Evaporate.create).toHaveBeenCalledTimes(2);
      log.mockRestore();
    });

    it('getUploadInfo_nonStringResponse_rejectsWithoutCreatingEvaporate', async () => {
      const { utils, ra, Evaporate } = arrange();
      ra.RestAdapter.ajax.mockResolvedValue({
        awsKey: 'k',
        bucket: 'b',
        region: 'us-east-1',
        key: 'x',
        awsUrl: 'u',
      });
      await expect(utils.getUploadInfo()).rejects.toThrow(SyntaxError);
      expect(Evaporate.create).not.toHaveBeenCalled();
    });

    it('getUploadInfo_requestsUploadInfoEndpointWithGet', async () => {
      const { utils, ra } = arrange();
      await utils.getUploadInfo();
      expect(ra.RestAdapter.ajax).toHaveBeenCalledWith({
        url: 'https://api.example.com//uploadInfo',
        method: 'GET',
      });
    });
  });

  describe('uploadFile', () => {
    const file = () => new File(['c'], 'a.jpg');

    it('uploadFile_success_dispatchesSanitizedNameAndReturnsUrlSlashResult', async () => {
      const { utils, store } = arrange();
      const f = file();
      evaporate.add.mockResolvedValue('res.jpg');
      await utils.getUploadInfo();
      const result = await utils.uploadFile('my file (1).jpg', f);
      expect(store.dispatch).toHaveBeenCalledWith({ value: 'myfile1.jpg', type: 'SET_UPLOAD_NAME' });
      expect(evaporate.add).toHaveBeenCalledTimes(1);
      expect(evaporate.add.mock.calls[0][0].name).toBe('myfile1.jpg');
      expect(evaporate.add.mock.calls[0][0].file).toBe(f);
      expect(result).toBe('https://my-bucket.s3.amazonaws.com/uploads/file.jpg/res.jpg');
    });

    it('uploadFile_progressChanged_dispatchesCeilPercent', async () => {
      const { utils, store } = arrange({ uploadProgress: 0 });
      evaporate.add.mockImplementation(async (o: any) => {
        o.progress(0.456);
        return 'r';
      });
      await utils.getUploadInfo();
      await utils.uploadFile('a.jpg', file());
      expect(store.dispatch).toHaveBeenCalledWith({ value: 46, type: 'SET_UPLOAD_PROGRESS' });
    });

    it('uploadFile_progressEqualsStoredProgress_doesNotDispatch', async () => {
      const { utils, store } = arrange({ uploadProgress: 0.5 });
      evaporate.add.mockImplementation(async (o: any) => {
        o.progress(0.5);
        return 'r';
      });
      await utils.getUploadInfo();
      await utils.uploadFile('a.jpg', file());
      const types = store.dispatch.mock.calls.map((c: any[]) => c[0].type);
      expect(types).toEqual(['SET_UPLOAD_NAME']);
    });

    it('uploadFile_failure_resetsUploadAndReturnsEmpty', async () => {
      const { utils, store } = arrange();
      const err = jest.spyOn(console, 'error').mockImplementation(() => {});
      evaporate.add.mockRejectedValue(new Error('x'));
      await utils.getUploadInfo();
      expect(await utils.uploadFile('a.jpg', file())).toBe('');
      expect(store.dispatch).toHaveBeenLastCalledWith({ type: 'RESET_UPLOAD' });
      err.mockRestore();
    });
  });

  describe('cancelUploadFile', () => {
    it('cancelUploadFile_success_cancelsBucketSlashNameAndLogs', async () => {
      const { utils } = arrange();
      const log = jest.spyOn(console, 'log').mockImplementation(() => {});
      evaporate.cancel.mockResolvedValue(undefined);
      await utils.getUploadInfo();
      const r = await utils.cancelUploadFile('test.jpg');
      expect(evaporate.cancel).toHaveBeenCalledWith('my-bucket/test.jpg');
      expect(log).toHaveBeenCalledWith('Canceled file upload');
      expect(r).toEqual({ type: 'RESET_UPLOAD' });
      log.mockRestore();
    });
  });
});
