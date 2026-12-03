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
jest.mock('@react-spectrum/dialog', () => ({
  __esModule: true,
  DialogContainer: ({ children, onDismiss, isDismissable }: any) => (
    <div data-testid="dialog-container" data-dismissable={String(isDismissable)}>
      <button onClick={onDismiss}>dismiss</button>
      {children}
    </div>
  ),
  Dialog: ({ children, UNSAFE_className }: any) => (
    <div role="dialog" className={UNSAFE_className}>
      {children}
    </div>
  ),
}));
jest.mock('@react-spectrum/view', () => ({
  __esModule: true,
  Content: ({ children, UNSAFE_className }: any) => (
    <div data-testid="content" className={UNSAFE_className}>
      {children}
    </div>
  ),
}));
jest.mock('@react-spectrum/divider', () => ({
  __esModule: true,
  Divider: () => <hr />,
}));
jest.mock('@react-spectrum/text', () => ({
  __esModule: true,
  Heading: ({ children }: any) => <h2>{children}</h2>,
}));
jest.mock('../../../almLib/components/Common/ALMLoader', () => ({
  __esModule: true,
  ALMLoader: ({ classes }: any) => <div data-testid="alm-loader" className={classes} />,
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
}));

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import AttachmentPreviewDialog from '@components/ExternalLearning/AttachmentPreviewDialog';

const ERR = 'alm.text.externalLearning.downloadError';
const IMG_URL = 'https://cdn.example.com/files/pic.png';
const PDF_URL = 'https://cdn.example.com/files/doc.pdf';
const mockOnClose = jest.fn();

const dialog = (over: any = {}) => (
  <AttachmentPreviewDialog
    open={true}
    onClose={mockOnClose}
    url={IMG_URL}
    fileName="pic.png"
    {...over}
  />
);
const renderDialog = (over: any = {}) => render(dialog(over));
const getImg = () => document.querySelector('img') as HTMLImageElement;
const getObject = () => document.querySelector('object') as HTMLObjectElement;

describe('AttachmentPreviewDialog – container', () => {
  it('closed_rendersNoDialogContent', () => {
    renderDialog({ open: false });
    expect(screen.getByTestId('dialog-container')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(getImg()).toBeNull();
  });

  it('dismiss_callsOnCloseAndIsDismissable', () => {
    renderDialog();
    expect(screen.getByTestId('dialog-container').getAttribute('data-dismissable')).toBe('true');
    fireEvent.click(screen.getByText('dismiss'));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('open_showsFileNameHeadingAndPreviewStyledDialog', () => {
    renderDialog({ fileName: 'pic.png' });
    expect(screen.getByRole('heading', { name: 'pic.png' })).toBeInTheDocument();
    expect(screen.getByRole('dialog').className).toBe('previewDialog');
    expect(screen.getByTestId('content').className).toBe('previewContent');
  });
});

describe('AttachmentPreviewDialog – image preview', () => {
  it('safeImage_rendersImgWithSrcAltAndHiddenWhileLoading', () => {
    renderDialog();
    const img = getImg();
    expect(img.getAttribute('src')).toBe(IMG_URL);
    expect(img.getAttribute('alt')).toBe('pic.png');
    expect(img.className).toBe('previewImage hidden');
    expect(screen.getByTestId('alm-loader').className).toBe('previewLoader');
    expect(screen.queryByText(ERR)).toBeNull();
    expect(getObject()).toBeNull();
  });

  it('imageLoad_showsImageAndRemovesLoader', () => {
    renderDialog();
    fireEvent.load(getImg());
    expect(getImg().className).toBe('previewImage');
    expect(screen.queryByTestId('alm-loader')).toBeNull();
    expect(screen.queryByText(ERR)).toBeNull();
  });

  it('imageError_showsSingleErrorAndRemovesImageAndLoader', () => {
    renderDialog();
    fireEvent.error(getImg());
    expect(screen.getAllByText(ERR)).toHaveLength(1);
    expect(getImg()).toBeNull();
    expect(screen.queryByTestId('alm-loader')).toBeNull();
  });

  it.each(['pic.PNG', 'pic.jpg', 'pic.jpeg', 'pic.gif', 'pic.webp', 'pic.svg', 'pic.bmp'])(
    'imageExtension_%s_rendersImg',
    (name) => {
      renderDialog({ fileName: name });
      expect(getImg()).not.toBeNull();
      expect(getObject()).toBeNull();
    }
  );
});

describe('AttachmentPreviewDialog – pdf preview', () => {
  it('safePdf_rendersObjectWithPdfTypeAndNoLoader', () => {
    renderDialog({ url: PDF_URL, fileName: 'doc.pdf' });
    const obj = getObject();
    expect(obj.getAttribute('data')).toBe(PDF_URL);
    expect(obj.getAttribute('type')).toBe('application/pdf');
    expect(obj.getAttribute('aria-label')).toBe('doc.pdf');
    expect(obj.className).toBe('previewIframe');
    expect(getImg()).toBeNull();
    expect(screen.queryByTestId('alm-loader')).toBeNull();
  });

  it('safePdf_objectFallbackShowsDownloadErrorInsideObjectOnly', () => {
    renderDialog({ url: PDF_URL, fileName: 'DOC.PDF' });
    const errs = screen.getAllByText(ERR);
    expect(errs).toHaveLength(1);
    expect(getObject().contains(errs[0])).toBe(true);
  });
});

describe('AttachmentPreviewDialog – error states', () => {
  it.each([
    ['http', 'http://cdn.example.com/pic.png'],
    ['javascript', 'javascript:alert(1)'],
    ['relative', '/files/pic.png'],
    ['empty', ''],
  ])('unsafeUrl_%s_showsSingleErrorAndNoMedia', (_n, url) => {
    renderDialog({ url });
    expect(screen.getAllByText(ERR)).toHaveLength(1);
    expect(getImg()).toBeNull();
    expect(getObject()).toBeNull();
    expect(screen.queryByTestId('alm-loader')).toBeNull();
  });

  it.each(['notes.docx', 'notes.doc', 'archive.zip', 'noextension'])(
    'unsupportedType_%s_showsSingleErrorAndNoMedia',
    (name) => {
      renderDialog({ url: 'https://cdn.example.com/x', fileName: name });
      expect(screen.getAllByText(ERR)).toHaveLength(1);
      expect(getImg()).toBeNull();
      expect(getObject()).toBeNull();
      expect(screen.queryByTestId('alm-loader')).toBeNull();
    }
  );

  it('unsafeUrlAndUnsupportedType_showsSingleError', () => {
    renderDialog({ url: 'http://x/y.docx', fileName: 'y.docx' });
    expect(screen.getAllByText(ERR)).toHaveLength(1);
  });
});

describe('AttachmentPreviewDialog – state reset', () => {
  it('reopenAfterLoadError_resetsErrorAndLoading', () => {
    const { rerender } = renderDialog();
    fireEvent.error(getImg());
    expect(getImg()).toBeNull();
    rerender(dialog({ open: false }));
    rerender(dialog({ open: true }));
    expect(getImg().className).toBe('previewImage hidden');
    expect(screen.getByTestId('alm-loader')).toBeInTheDocument();
    expect(screen.queryByText(ERR)).toBeNull();
  });

  it('urlChangeWhileOpen_resetsLoadedState', () => {
    const { rerender } = renderDialog();
    fireEvent.load(getImg());
    expect(getImg().className).toBe('previewImage');
    rerender(dialog({ url: 'https://cdn.example.com/files/other.png', fileName: 'other.png' }));
    expect(getImg().getAttribute('src')).toBe('https://cdn.example.com/files/other.png');
    expect(getImg().className).toBe('previewImage hidden');
    expect(screen.getByTestId('alm-loader')).toBeInTheDocument();
  });

  it('urlChangeWhileOpen_clearsPreviousErrorOnSameFileType', () => {
    const { rerender } = renderDialog();
    fireEvent.error(getImg());
    rerender(dialog({ url: 'https://cdn.example.com/files/other.png', fileName: 'other.png' }));
    expect(getImg().getAttribute('src')).toBe('https://cdn.example.com/files/other.png');
    expect(screen.queryByText(ERR)).toBeNull();
  });
});
