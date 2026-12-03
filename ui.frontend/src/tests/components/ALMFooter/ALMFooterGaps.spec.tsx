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
import { render, screen, fireEvent } from '@testing-library/react';
import ALMFooter from '@components/Footer/ALMFooter';

let mockFooter: any = { isFooterStylingEnabled: false, html: '' };
const mockDialogProps: any[] = [];
const mockOpenNewTab = jest.fn();
const mockOpenSameTab = jest.fn();

jest.mock('react-intl', () => ({
  useIntl: () => ({ locale: 'en-US' }),
}));

jest.mock('@utils/global', () => ({
  isUrl: (str: string) => str.startsWith('http'),
}));

jest.mock('@utils/translationService', () => ({
  getPreferredLocalizedMetadata: (data: any) => data,
}));

jest.mock('@utils/native-extensibility', () => ({
  EXTENSION_LAUNCH_TYPE: { IN_APP: 'IN_APP', SAME_TAB: 'SAME_TAB', NEW_TAB: 'NEW_TAB' },
  InvocationType: { LEARNER_FOOTER: 'LEARNER_FOOTER' },
  openExtensionInNewTab: (url: string) => mockOpenNewTab(url),
  openExtensionInSameTab: (url: string) => mockOpenSameTab(url),
  openLink: () => {},
}));

jest.mock('@components/Common/ALMExtensionIframeDialog', () => ({
  ALMExtensionIframeDialog: (props: any) => {
    mockDialogProps.push(props);
    return <div data-testid="extension-iframe-dialog" />;
  },
}));

jest.mock('@hooks/footer', () => ({
  useFooter: () => mockFooter,
}));

jest.mock('@utils/widgets/utils', () => ({ injectCss: () => {} }));

const links = [
  { localizedHelpLink: { name: 'Help', link: 'https://help.com' } },
  { localizedHelpLink: { name: 'Support', link: 'https://support.com' } },
];

const ext = (overrides: any = {}) => ({
  invocationType: 'LEARNER_FOOTER',
  launchType: 'NEW_TAB',
  url: 'https://ext.com',
  localizedMetadata: { name: 'Ext' },
  width: 800,
  height: 600,
  ...overrides,
});

describe('ALMFooter gaps', () => {
  beforeEach(() => {
    mockFooter = { isFooterStylingEnabled: false, html: '' };
    mockDialogProps.length = 0;
  });

  describe('separator', () => {
    it('learnerHelpLinksPassedAsProp_usesMarginOnlySeparatorAfterEachLink', () => {
      const { container } = render(<ALMFooter learnerHelpLinks={links} />);

      expect(container.querySelectorAll('.marginOnly')).toHaveLength(2);
      expect(container.querySelectorAll('.footerSeparator')).toHaveLength(0);
    });

    it('linksFromAccountJson_usesFooterSeparatorAfterEachLink', () => {
      const accountJson = {
        accountData: JSON.stringify({ data: { attributes: { learnerHelpLinks: links } } }),
      };
      const { container } = render(<ALMFooter accountJson={accountJson} />);

      expect(container.querySelectorAll('.footerSeparator')).toHaveLength(2);
      expect(container.querySelectorAll('.marginOnly')).toHaveLength(0);
    });
  });

  describe('extension button disabled state', () => {
    it('disableLinksTrue_extensionButtonDisabledWithDisabledClass', () => {
      render(<ALMFooter nativeExtensions={[ext()]} disableLinks={true} />);

      const button = screen.getByText('Ext') as HTMLButtonElement;
      expect(button.disabled).toBe(true);
      expect(button.className).toBe('helpButtonDisabled');
    });

    it('disableLinksFalse_extensionButtonEnabledWithEnabledClass', () => {
      render(<ALMFooter nativeExtensions={[ext()]} disableLinks={false} />);

      const button = screen.getByText('Ext') as HTMLButtonElement;
      expect(button.disabled).toBe(false);
      expect(button.className).toBe('helpButton');
    });

    it('disableLinksTrue_clickingExtensionButtonLaunchesNothing', () => {
      render(<ALMFooter nativeExtensions={[ext()]} disableLinks={true} />);

      fireEvent.click(screen.getByText('Ext'));

      expect(mockOpenNewTab).not.toHaveBeenCalled();
    });
  });

  describe('extension launch dispatch', () => {
    it('unrecognizedLaunchType_clickLaunchesNothingAndOpensNoDialog', () => {
      render(<ALMFooter nativeExtensions={[ext({ launchType: 'BOGUS' })]} />);

      fireEvent.click(screen.getByText('Ext'));

      expect(mockOpenNewTab).not.toHaveBeenCalled();
      expect(mockOpenSameTab).not.toHaveBeenCalled();
      expect(screen.queryByTestId('extension-iframe-dialog')).toBeNull();
      expect(screen.getByText('Ext')).not.toBeNull();
    });

    it('newTab_click_opensOnlyNewTabWithUrl', () => {
      render(<ALMFooter nativeExtensions={[ext({ launchType: 'NEW_TAB', url: 'https://n.com' })]} />);

      fireEvent.click(screen.getByText('Ext'));

      expect(mockOpenNewTab).toHaveBeenCalledTimes(1);
      expect(mockOpenNewTab).toHaveBeenCalledWith('https://n.com');
      expect(mockOpenSameTab).not.toHaveBeenCalled();
      expect(screen.queryByTestId('extension-iframe-dialog')).toBeNull();
    });

    it('sameTab_click_opensOnlySameTabWithUrl', () => {
      render(<ALMFooter nativeExtensions={[ext({ launchType: 'SAME_TAB', url: 'https://s.com' })]} />);

      fireEvent.click(screen.getByText('Ext'));

      expect(mockOpenSameTab).toHaveBeenCalledTimes(1);
      expect(mockOpenSameTab).toHaveBeenCalledWith('https://s.com');
      expect(mockOpenNewTab).not.toHaveBeenCalled();
      expect(screen.queryByTestId('extension-iframe-dialog')).toBeNull();
    });

    it('inApp_click_opensDialogWithUrlSizeAndFooterActionOnly', () => {
      render(
        <ALMFooter
          nativeExtensions={[ext({ launchType: 'IN_APP', url: 'https://a.com', width: 640, height: 480 })]}
        />
      );
      expect(screen.queryByTestId('extension-iframe-dialog')).toBeNull();

      fireEvent.click(screen.getByText('Ext'));

      const props = mockDialogProps[mockDialogProps.length - 1];
      expect(props.href).toBe('https://a.com');
      expect(props.width).toBe('640');
      expect(props.height).toBe('480');
      expect(props.action).toBe('LEARNER_FOOTER');
      expect(mockOpenNewTab).not.toHaveBeenCalled();
      expect(mockOpenSameTab).not.toHaveBeenCalled();
    });

    it('inApp_dialogCloseAndProceed_bothHideDialogAndKeepExtensionButton', () => {
      render(<ALMFooter nativeExtensions={[ext({ launchType: 'IN_APP' })]} />);

      fireEvent.click(screen.getByText('Ext'));
      const { onClose, onProceed } = mockDialogProps[mockDialogProps.length - 1];
      expect(screen.getByTestId('extension-iframe-dialog')).not.toBeNull();

      const { act } = require('@testing-library/react');
      act(() => onProceed());

      expect(screen.queryByTestId('extension-iframe-dialog')).toBeNull();
      expect(screen.getByText('Ext')).not.toBeNull();

      fireEvent.click(screen.getByText('Ext'));
      expect(screen.getByTestId('extension-iframe-dialog')).not.toBeNull();
      act(() => onClose());
      expect(screen.queryByTestId('extension-iframe-dialog')).toBeNull();
    });
  });

  describe('extension selection', () => {
    it('severalExtensions_firstLearnerFooterOneIsChosen', () => {
      render(
        <ALMFooter
          nativeExtensions={[
            ext({ invocationType: 'OTHER', localizedMetadata: { name: 'Skip' } }),
            ext({ localizedMetadata: { name: 'First' } }),
            ext({ localizedMetadata: { name: 'Second' } }),
          ]}
        />
      );

      expect(screen.getByText('First')).not.toBeNull();
      expect(screen.queryByText('Second')).toBeNull();
      expect(screen.queryByText('Skip')).toBeNull();
    });
  });

  describe('custom styled footer', () => {
    it('stylingEnabled_injectsHookHtmlVerbatimAndHidesDefaultFooter', () => {
      mockFooter = { isFooterStylingEnabled: true, html: '<p id="inj">Hello</p>' };

      const { container } = render(<ALMFooter learnerHelpLinks={links} />);

      expect(container.querySelector('#custom-footer-injections #inj')?.textContent).toBe('Hello');
      expect(screen.queryByText('Help')).toBeNull();
    });
  });
});
