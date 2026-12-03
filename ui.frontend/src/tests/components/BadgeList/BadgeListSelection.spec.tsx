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
import '@testing-library/jest-dom/extend-expect';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockTemplates: Record<string, string> = {
  'alm.badge.downloadNumPdf': 'Download {downloadNum} badges as PDF',
  'alm.badge.downloadNumImg': 'Download {downloadNum} badges as images',
  'alm.text.pdfNum': 'PDF ({num})',
  'alm.text.badgeNum': 'Badge ({num})',
};
const mockFill = (key: string, replacements: Record<string, any>) =>
  Object.keys(replacements).reduce(
    (text, k) => text.split(`{${k}}`).join(String(replacements[k])),
    mockTemplates[key] || key
  );

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationReplaced: (key: string, replacements: any) => mockFill(key, replacements),
  GetTranslationsReplaced: (key: string, replacements: any) => mockFill(key, replacements),
}));

jest.mock('@utils/global', () => ({
  getALMConfig: () => ({ almBaseURL: 'https://example.com', learnerMobileApp: false }),
}));

jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => ({ user: { id: 'user-1', account: { id: 'acct-1' } } }),
}));

jest.mock('@components/Badges/BadgeElement', () => ({
  BadgeElement: (props: any) => (
    <div
      data-testid="badge-element"
      data-id={props.id}
      data-badge-name={props.badge?.name}
      data-date={props.dateAchieved}
      data-lo-id={props.loModel?.id}
      data-num={props.num}
    >
      <button data-testid={`select-${props.id}`} onClick={() => props.setNum(props.num + 1)} />
      <button data-testid={`unselect-${props.id}`} onClick={() => props.setNum(props.num - 1)} />
      <button data-testid={`pdf-${props.id}`} onClick={() => props.handleDownloadPdfClick('pdf-arg')} />
      <button data-testid={`img-${props.id}`} onClick={() => props.handleDownloadImgClick('img-arg')} />
    </div>
  ),
}));

import BadgeList from '@components/Badges/BadgeList/BadgeList';

const BADGES = [
  { id: 'b1', badge: { name: 'Gold' }, dateAchieved: '2024-01-01', model: { id: 'lo-1' } },
  { id: 'b2', badge: { name: 'Silver' }, dateAchieved: null, model: { id: 'lo-2' } },
];

const renderList = (props: any = {}) =>
  render(
    <BadgeList badges={BADGES} handleDownloadPdfClick={jest.fn()} handleDownloadImgClick={jest.fn()} {...props} />
  );

describe('BadgeList — selection-driven download links and BadgeElement wiring', () => {
  it('shows the "download all" variants before any selection', () => {
    renderList();
    expect(screen.getByText('alm.text.downloadAll')).toBeInTheDocument();
    expect(screen.getByLabelText('alm.badge.downloadAllPdf')).toHaveTextContent('alm.text.pdf');
    expect(screen.getByLabelText('alm.badge.downloadAllImg')).toHaveTextContent('alm.text.badge');
  });

  it('switches the image link aria-label and text to the count variant after a selection', () => {
    renderList();
    userEvent.click(screen.getByTestId('select-b1'));
    userEvent.click(screen.getByTestId('select-b2'));
    const imgLink = screen.getByLabelText('Download 2 badges as images');
    expect(imgLink).toHaveTextContent('Badge (2)');
    expect(screen.queryByLabelText('alm.badge.downloadAllImg')).toBeNull();
  });

  it('switches the pdf link aria-label and text to the count variant after a selection', () => {
    renderList();
    userEvent.click(screen.getByTestId('select-b1'));
    const pdfLink = screen.getByLabelText('Download 1 badges as PDF');
    expect(pdfLink).toHaveTextContent('PDF (1)');
  });

  it('replaces the "download all" header with the plain download header once something is selected', () => {
    renderList();
    userEvent.click(screen.getByTestId('select-b1'));
    expect(screen.queryByText('alm.text.downloadAll')).toBeNull();
    expect(screen.getByText('alm.text.download')).toBeInTheDocument();
  });

  it('returns to the "download all" variants when the selection count drops back to zero', () => {
    renderList();
    userEvent.click(screen.getByTestId('select-b1'));
    userEvent.click(screen.getByTestId('unselect-b1'));
    expect(screen.getByText('alm.text.downloadAll')).toBeInTheDocument();
    expect(screen.getByLabelText('alm.badge.downloadAllImg')).toBeInTheDocument();
    expect(screen.getByLabelText('alm.badge.downloadAllPdf')).toBeInTheDocument();
  });

  it('passes the shared download count down to every BadgeElement as num', () => {
    renderList();
    userEvent.click(screen.getByTestId('select-b1'));
    screen.getAllByTestId('badge-element').forEach(el => expect(el).toHaveAttribute('data-num', '1'));
  });

  it('maps each list entry to a BadgeElement (model -> loModel, badge, dateAchieved)', () => {
    renderList();
    const [first, second] = screen.getAllByTestId('badge-element');
    expect(first).toHaveAttribute('data-id', 'b1');
    expect(first).toHaveAttribute('data-badge-name', 'Gold');
    expect(first).toHaveAttribute('data-date', '2024-01-01');
    expect(first).toHaveAttribute('data-lo-id', 'lo-1');
    expect(second).toHaveAttribute('data-id', 'b2');
    expect(second).toHaveAttribute('data-lo-id', 'lo-2');
  });

  it('hands the PDF and image download handlers to each BadgeElement unchanged', () => {
    const pdf = jest.fn();
    const img = jest.fn();
    renderList({ handleDownloadPdfClick: pdf, handleDownloadImgClick: img });
    userEvent.click(screen.getByTestId('pdf-b2'));
    userEvent.click(screen.getByTestId('img-b1'));
    expect(pdf).toHaveBeenCalledTimes(1);
    expect(pdf).toHaveBeenCalledWith('pdf-arg');
    expect(img).toHaveBeenCalledTimes(1);
    expect(img).toHaveBeenCalledWith('img-arg');
  });
});
