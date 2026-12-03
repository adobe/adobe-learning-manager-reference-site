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
import React from 'react';

jest.mock('@utils/global', () => ({
  getALMConfig: () => ({ accountId: 'a', baseUrl: 'https://test.example.com', locale: 'en-US' }),
}));

let mockQuillProps: any = null;

jest.mock('react-quill', () => {
  const React = jest.requireActual('react');
  return React.forwardRef((props: any, ref: any) => {
    mockQuillProps = props;
    React.useImperativeHandle(ref, () => ({ value: props.value || '', getEditor: jest.fn() }));
    return React.createElement(
      'div',
      null,
      React.createElement('button', { onClick: () => props.onChange('typed') }, 'emit-typed'),
      React.createElement('button', { onClick: () => props.onChange('other') }, 'emit-other'),
      React.createElement('button', { onClick: () => props.onChange('') }, 'emit-empty')
    );
  });
});

jest.mock('@components/Community/PrimeCommunityLinkPreview', () => {
  const React = jest.requireActual('react');
  return {
    PrimeCommunityLinkPreview: ({ showLinkPreview }: any) =>
      showLinkPreview ? React.createElement('div', { 'data-testid': 'link-preview' }) : null,
  };
});
jest.mock('@spectrum-icons/workflow/Send', () => ({ __esModule: true, default: () => null }));
jest.mock('@spectrum-icons/workflow/Cancel', () => ({ __esModule: true, default: () => null }));
jest.mock('@utils/social-utils', () => ({ getAlmConfirmationBadwordParams: jest.fn() }));
jest.mock('@common/Alert/useConfirmationAlert', () => ({
  useConfirmationAlert: () => [jest.fn()],
}));

import { act } from 'react-dom/test-utils';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import PrimeCommunityObjectInput from '@components/Community/PrimeCommunityObjectInput/PrimeCommunityObjectInput';

const renderInput = (props: any = {}) =>
  render(
    <IntlProvider locale="en" messages={{ 'alm.community.post.charactersLeft': 'characters left' }}>
      <PrimeCommunityObjectInput defaultValue="" {...props} ref={React.createRef()} />
    </IntlProvider>
  );

const flatten = (toolbar: any[]) => toolbar.flat();

describe('PrimeCommunityObjectInput – toolbar variants', () => {
  it('toolbar_concisedOptions_usesShortToolbarAndAbsoluteTooltip', () => {
    const { container } = renderInput({ concisedToolbarOptions: true });

    const toolbar = mockQuillProps.modules.toolbar;
    expect(toolbar).toHaveLength(6);
    expect(toolbar[2]).toEqual([{ color: [] }]);
    const items = flatten(toolbar);
    expect(items).not.toContainEqual({ background: [] });
    expect(items).not.toContainEqual({ header: 1 });
    expect(items).not.toContainEqual({ indent: '+1' });
    expect(items).not.toContainEqual({ align: [] });
    expect(container.querySelector('style')!.textContent).toContain('position:absolute !important');
    expect(container.querySelector('style')!.textContent).not.toContain('position:fixed');
  });

  it('toolbar_defaultOptions_usesFullToolbarAndFixedTooltip', () => {
    const { container } = renderInput();

    const toolbar = mockQuillProps.modules.toolbar;
    expect(toolbar).toHaveLength(9);
    expect(toolbar[2]).toEqual([{ color: [] }, { background: [] }]);
    const items = flatten(toolbar);
    expect(items).toContainEqual({ header: 1 });
    expect(items).toContainEqual({ header: 2 });
    expect(items).toContainEqual({ indent: '-1' });
    expect(items).toContainEqual({ indent: '+1' });
    expect(items).toContainEqual({ align: [] });
    expect(container.querySelector('style')!.textContent).toContain('position:fixed !important');
    expect(container.querySelector('style')!.textContent).not.toContain('position:absolute');
  });

  it('toolbar_bothVariants_shareSizeBoldLinkAndCleanControls', () => {
    renderInput({ concisedToolbarOptions: true });
    const concise = flatten(mockQuillProps.modules.toolbar);
    renderInput();
    const full = flatten(mockQuillProps.modules.toolbar);

    for (const control of ['bold', 'italic', 'underline', 'link', 'clean']) {
      expect(concise).toContain(control);
      expect(full).toContain(control);
    }
  });
});

describe('PrimeCommunityObjectInput – link preview hiding when input is emptied', () => {
  it('linkPreview_firstTextChange_showsPreview', () => {
    renderInput();
    expect(screen.queryByTestId('link-preview')).toBeNull();

    userEvent.click(screen.getByText('emit-typed'));

    expect(screen.queryByTestId('link-preview')).not.toBeNull();
  });

  it('linkPreview_changeEmitsEmptyTextWhileStateAlreadyEmpty_hidesPreview', () => {
    renderInput();
    userEvent.click(screen.getByText('emit-typed'));
    userEvent.click(screen.getByText('emit-empty'));
    userEvent.click(screen.getByText('emit-empty'));

    expect(screen.queryByTestId('link-preview')).toBeNull();
  });

  it('linkPreview_furtherNonEmptyChangesWhilePreviewShown_keepPreviewVisible', () => {
    renderInput();
    userEvent.click(screen.getByText('emit-typed'));
    userEvent.click(screen.getByText('emit-other'));
    userEvent.click(screen.getByText('emit-typed'));

    expect(screen.queryByTestId('link-preview')).not.toBeNull();
  });
});

describe('PrimeCommunityObjectInput – Quill link tooltip placeholder', () => {
  const addTooltipInput = (placeholder: string) => {
    const tooltip = document.createElement('div');
    tooltip.className = 'ql-tooltip';
    const input = document.createElement('input');
    input.setAttribute('placeholder', placeholder);
    tooltip.appendChild(input);
    document.body.appendChild(tooltip);
    return { tooltip, input };
  };

  afterEach(() => {
    document.querySelectorAll('.ql-tooltip').forEach(el => el.remove());
  });

  it('tooltipClick_quillDefaultPlaceholder_isReplacedWithPleaseEnterALink', () => {
    renderInput();
    const { input } = addTooltipInput('https://quilljs.com');

    userEvent.click(document.body);

    expect(input.getAttribute('placeholder')).toBe('Please enter a link');
  });

  it('tooltipClick_customPlaceholder_isLeftUntouched', () => {
    renderInput();
    const { input } = addTooltipInput('https://example.org');

    userEvent.click(document.body);

    expect(input.getAttribute('placeholder')).toBe('https://example.org');
  });

  it('tooltipClick_inputOutsideTooltip_isLeftUntouched', () => {
    renderInput();
    const outside = document.createElement('input');
    outside.setAttribute('placeholder', 'https://quilljs.com');
    document.body.appendChild(outside);

    userEvent.click(document.body);

    expect(outside.getAttribute('placeholder')).toBe('https://quilljs.com');
    outside.remove();
  });

  it('tooltipClick_afterUnmount_listenerRemovedSoPlaceholderIsUntouched', () => {
    const { unmount } = renderInput();
    act(() => unmount());
    const { input } = addTooltipInput('https://quilljs.com');

    userEvent.click(document.body);

    expect(input.getAttribute('placeholder')).toBe('https://quilljs.com');
  });
});
