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
import { render } from '@testing-library/react';
import { ALMDialog, ALMDialogFooter } from '@components/ALMDialog/ALMDialog';

let mockDevice: any = { isDesktop: true, isTablet: false, isMobile: false };

jest.mock('@contextProviders/ALMDialogContextProvider', () => ({
  useOptionalDialog: () => undefined,
}));

jest.mock('@contextProviders/DeviceContextProvider', () => ({
  useDeviceTypeContext: () => mockDevice,
}));

jest.mock('@react-spectrum/view', () => ({
  View: ({ children }: any) => <div>{children}</div>,
  Content: ({ children }: any) => <div>{children}</div>,
}));

jest.mock('@react-spectrum/layout', () => ({
  Flex: ({ children, justifyContent }: any) => <div data-justify={justifyContent}>{children}</div>,
}));

const renderDialog = (props: any = {}) =>
  render(
    <ALMDialog isOpen onClose={jest.fn()} {...props}>
      <div>Body</div>
    </ALMDialog>
  );

const dialogClasses = (container: HTMLElement) =>
  (container.querySelector('[role="dialog"]') as HTMLElement).className.split(/\s+/);

describe('ALMDialog direction / borderRadius / device variants', () => {
  beforeEach(() => {
    mockDevice = { isDesktop: true, isTablet: false, isMobile: false };
  });

  it.each([
    ['top', 'almDialogTop', 'slideInFromTop'],
    ['bottom', 'almDialogBottom', 'slideInFromBottom'],
    ['left', 'almDialogLeft', 'slideInFromLeft'],
    ['right', 'almDialogRight', 'slideInFromRight'],
    ['center', 'almDialogCenter', 'fadeIn'],
  ])('direction_%s_appliesDirectionAndEntranceAnimationClasses', (direction, dirClass, anim) => {
    const { container } = renderDialog({ direction });

    const classes = dialogClasses(container);
    expect(classes).toContain(dirClass);
    expect(classes).toContain(anim);
    expect(classes.filter(c => /^almDialog(Top|Bottom|Left|Right|Center)$/.test(c))).toEqual([
      dirClass,
    ]);
  });

  it.each([
    ['top', 'almDialogBorderRadiusTop'],
    ['bottom', 'almDialogBorderRadiusBottom'],
    ['left', 'almDialogBorderRadiusLeft'],
    ['right', 'almDialogBorderRadiusRight'],
    ['all', 'almDialogBorderRadiusAll'],
  ])('borderRadius_%s_appliesOnlyThatRadiusClass', (borderRadius, expected) => {
    const { container } = renderDialog({ borderRadius });

    const radius = dialogClasses(container).filter(c => c.startsWith('almDialogBorderRadius'));
    expect(radius).toEqual([expected]);
  });

  it('dialogOpen_neverAppliesClosingAnimationClass', () => {
    const { container } = renderDialog({ direction: 'bottom' });

    const classes = dialogClasses(container);
    expect(classes).not.toContain('slideOutToBottom');
    expect(classes).not.toContain('fadeOut');
  });

  it.each([
    ['desktop', { isDesktop: true, isTablet: false, isMobile: false }],
    ['tablet', { isDesktop: false, isTablet: true, isMobile: false }],
  ])('noDirection_%s_centersWithFadeIn', (_n, device) => {
    mockDevice = device;

    const { container } = renderDialog();

    const classes = dialogClasses(container);
    expect(classes).toContain('almDialogCenter');
    expect(classes).toContain('fadeIn');
    expect(classes).not.toContain('almDialogBottom');
  });

  it('noDirection_mobile_anchorsBottomWithSlideIn', () => {
    mockDevice = { isDesktop: false, isTablet: false, isMobile: true };

    const { container } = renderDialog();

    const classes = dialogClasses(container);
    expect(classes).toContain('almDialogBottom');
    expect(classes).toContain('slideInFromBottom');
    expect(classes).not.toContain('almDialogCenter');
    expect(classes).not.toContain('fadeIn');
  });

  it('footer_noAlign_mobile_usesSpaceAround', () => {
    mockDevice = { isDesktop: false, isTablet: false, isMobile: true };

    const { container } = render(
      <ALMDialogFooter>
        <button>OK</button>
      </ALMDialogFooter>
    );

    expect(container.querySelector('[data-justify="space-around"]')).not.toBeNull();
  });

  it('footer_explicitAlign_mobile_overridesDeviceDefault', () => {
    mockDevice = { isDesktop: false, isTablet: false, isMobile: true };

    const { container } = render(
      <ALMDialogFooter align="center">
        <button>OK</button>
      </ALMDialogFooter>
    );

    expect(container.querySelector('[data-justify="center"]')).not.toBeNull();
  });
});
