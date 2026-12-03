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
import { render } from '@testing-library/react';
import ALMWidgetInspectMode from '@components/CustomPages/ALMWidgetInspectMode/ALMWidgetInspectMode';
import { NOT_APPLICABLE, PIXEL_SYMBOL } from '@utils/constants';
import { WidgetType } from '@utils/widgets/common';

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => `t:${key}`,
}));

describe('ALMWidgetInspectMode', () => {
  describe('widget type label', () => {
    it.each([
      [WidgetType.CATEGORY, 'alm.widget.inspect.mode.categoriesWidget'],
      [WidgetType.COURSES_AND_PATHS, 'alm.widget.inspect.mode.coursesAndPathsWidget'],
      [WidgetType.MYLEARNING, 'alm.widget.inspect.mode.myLearningWidget'],
      [WidgetType.SOCIAL, 'alm.widget.inspect.mode.socialLearningWidget'],
      [WidgetType.COMPLIANCE, 'alm.widget.inspect.mode.complianceWidget'],
      [WidgetType.GAMIFICATION, 'alm.widget.inspect.mode.gamificationWidget'],
      [WidgetType.HTML_WIDGET, 'alm.widget.inspect.mode.htmlWidget'],
      [WidgetType.CUSTOM_CONTENT_BOX, 'alm.widget.inspect.mode.customContentBoxWidget'],
      [WidgetType.IFRAME, 'alm.widget.inspect.mode.iframeWidget'],
      [WidgetType.CALENDAR, 'alm.widget.inspect.mode.calendarWidget'],
    ])('widgetRef_%s_showsItsOwnTranslatedLabel', (widgetRef, key) => {
      const { container } = render(
        <ALMWidgetInspectMode widget={{ widgetRef }} widgetWidth={100} widgetHeight={50} />
      );

      const label = container.querySelector('[data-automationid^="widget-type-"]');
      expect(label?.textContent).toBe(`t:${key}`);
      expect(label?.getAttribute('data-automationid')).toBe(`widget-type-t:${key}`);
    });

    it('widgetRef_unmapped_rendersNoLabelText', () => {
      const { container } = render(
        <ALMWidgetInspectMode widget={{ widgetRef: 'UNKNOWN' }} widgetWidth={1} widgetHeight={1} />
      );

      const label = container.querySelector('[data-automationid^="widget-type-"]');
      expect(label?.textContent).toBe('');
      expect(label?.getAttribute('data-automationid')).toBe('widget-type-undefined');
    });
  });

  describe('dimensions', () => {
    const renderWith = (width: number | undefined, height: number | undefined) =>
      render(
        <ALMWidgetInspectMode
          widget={{ widgetRef: WidgetType.IFRAME }}
          widgetWidth={width}
          widgetHeight={height}
        />
      );
    const iframeKey = 't:alm.widget.inspect.mode.iframeWidget';

    it('bothProvided_showsEachValueWithPixelSymbolUnderItsOwnLabel', () => {
      const { container } = renderWith(320, 180);

      expect(container.querySelector(`[data-automationid="height-${iframeKey}"]`)?.textContent).toBe(
        `t:alm.widget.inspect.mode.widgetHeight180${PIXEL_SYMBOL}`
      );
      expect(container.querySelector(`[data-automationid="width-${iframeKey}"]`)?.textContent).toBe(
        `t:alm.widget.inspect.mode.widgetWidth320${PIXEL_SYMBOL}`
      );
    });

    it('undefinedDimensions_showNotApplicable', () => {
      const { container } = renderWith(undefined, undefined);

      expect(container.querySelector(`[data-automationid="height-${iframeKey}"]`)?.textContent).toBe(
        `t:alm.widget.inspect.mode.widgetHeight${NOT_APPLICABLE}`
      );
      expect(container.querySelector(`[data-automationid="width-${iframeKey}"]`)?.textContent).toBe(
        `t:alm.widget.inspect.mode.widgetWidth${NOT_APPLICABLE}`
      );
    });

    it('zeroDimension_treatedAsNotApplicable', () => {
      const { container } = renderWith(0, 200);

      expect(container.querySelector(`[data-automationid="width-${iframeKey}"]`)?.textContent).toBe(
        `t:alm.widget.inspect.mode.widgetWidth${NOT_APPLICABLE}`
      );
      expect(container.querySelector(`[data-automationid="height-${iframeKey}"]`)?.textContent).toBe(
        `t:alm.widget.inspect.mode.widgetHeight200${PIXEL_SYMBOL}`
      );
    });
  });

  it('render_always_includesOverlay', () => {
    const { container } = render(
      <ALMWidgetInspectMode widget={{ widgetRef: WidgetType.IFRAME }} widgetWidth={1} widgetHeight={1} />
    );

    expect(container.querySelector('.widgetOverlay')).not.toBeNull();
  });
});
