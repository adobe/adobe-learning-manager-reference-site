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
import {
  getBorderRadiusClass,
  getDirectionClass,
  getAnimationClass,
} from '@components/ALMDialog/ALMDialogHelper';

const desktop = { isDesktop: true, isTablet: false, isMobile: false } as any;
const tablet = { isDesktop: false, isTablet: true, isMobile: false } as any;
const mobile = { isDesktop: false, isTablet: false, isMobile: true } as any;

describe('getBorderRadiusClass', () => {
  it.each([
    ['top', 'almDialogBorderRadiusTop'],
    ['bottom', 'almDialogBorderRadiusBottom'],
    ['left', 'almDialogBorderRadiusLeft'],
    ['right', 'almDialogBorderRadiusRight'],
    ['all', 'almDialogBorderRadiusAll'],
  ])('borderRadius_%s_returnsMatchingClass', (value, expected) => {
    expect(getBorderRadiusClass(value)).toBe(expected);
  });

  it('borderRadius_unknownValue_returnsEmptyString', () => {
    expect(getBorderRadiusClass('diagonal')).toBe('');
  });
});

describe('getDirectionClass', () => {
  it.each([
    ['top', 'almDialogTop'],
    ['bottom', 'almDialogBottom'],
    ['left', 'almDialogLeft'],
    ['right', 'almDialogRight'],
    ['center', 'almDialogCenter'],
  ])('direction_%s_returnsMatchingClassIgnoringDevice', (value, expected) => {
    expect(getDirectionClass(value as any, mobile)).toBe(expected);
  });

  it('direction_unknownValue_returnsEmptyString', () => {
    expect(getDirectionClass('diagonal' as any, desktop)).toBe('');
  });

  it('noDirection_desktop_returnsCenter', () => {
    expect(getDirectionClass(undefined, desktop)).toBe('almDialogCenter');
  });

  it('noDirection_tablet_returnsCenter', () => {
    expect(getDirectionClass(undefined, tablet)).toBe('almDialogCenter');
  });

  it('noDirection_mobile_returnsBottom', () => {
    expect(getDirectionClass(undefined, mobile)).toBe('almDialogBottom');
  });

  it('noDirection_noDeviceContext_returnsBottom', () => {
    expect(getDirectionClass(undefined, undefined)).toBe('almDialogBottom');
  });
});

describe('getAnimationClass', () => {
  it.each([
    ['top', 'slideInFromTop', 'slideOutToTop'],
    ['bottom', 'slideInFromBottom', 'slideOutToBottom'],
    ['left', 'slideInFromLeft', 'slideOutToLeft'],
    ['right', 'slideInFromRight', 'slideOutToRight'],
    ['center', 'fadeIn', 'fadeOut'],
  ])('direction_%s_openingVsClosingClass', (value, opening, closing) => {
    expect(getAnimationClass(value as any, desktop, false)).toBe(opening);
    expect(getAnimationClass(value as any, desktop, undefined)).toBe(opening);
    expect(getAnimationClass(value as any, desktop, true)).toBe(closing);
  });

  it('direction_unknownValue_returnsEmptyString', () => {
    expect(getAnimationClass('diagonal' as any, desktop, false)).toBe('');
  });

  it.each([
    ['desktop', desktop],
    ['tablet', tablet],
  ])('noDirection_%s_fadesInAndOut', (_n, ctx) => {
    expect(getAnimationClass(undefined, ctx, false)).toBe('fadeIn');
    expect(getAnimationClass(undefined, ctx, true)).toBe('fadeOut');
  });

  it('noDirection_mobile_slidesInAndOutOfBottom', () => {
    expect(getAnimationClass(undefined, mobile, false)).toBe('slideInFromBottom');
    expect(getAnimationClass(undefined, mobile, true)).toBe('slideOutToBottom');
  });

  it('noDirection_noDeviceContext_slidesFromBottom', () => {
    expect(getAnimationClass(undefined, undefined, false)).toBe('slideInFromBottom');
  });
});
