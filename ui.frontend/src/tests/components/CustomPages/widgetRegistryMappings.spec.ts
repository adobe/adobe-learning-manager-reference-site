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
jest.mock('@components/Widgets/ALMCustomContentBox', () => ({
  ALMCustomContentBox: function MockCustomContentBox() {
    return null;
  },
}));
jest.mock('@components/CustomPages/ALMCategoryWidget', () => ({
  ALMCategoryWidget: function MockCategoryWidget() {
    return null;
  },
}));
jest.mock('@components/CustomPages/ALMHtmlWidget/ALMHtmlWidget', () => ({
  __esModule: true,
  default: function MockHtmlWidget() {
    return null;
  },
}));
jest.mock('@components/CustomPages/ALMCoursePathWidget/ALMCoursePathWidget', () => ({
  __esModule: true,
  default: function MockCoursePathWidget() {
    return null;
  },
}));
jest.mock('@components/CustomPages/ALMIframeWidget/ALMIframeWidget', () => ({
  __esModule: true,
  default: function MockIframeWidget() {
    return null;
  },
}));
jest.mock('@components/Widgets/ALMSocialLearningWidget', () => ({
  ALMSocialLearning: function MockSocialLearning() {
    return null;
  },
}));
jest.mock('@components/CalendarWidget/CalendarWidget', () => ({
  __esModule: true,
  default: function MockCalendarWidget() {
    return null;
  },
}));
jest.mock('@components/Widgets/ALMLeaderboard', () => ({
  ALMLeaderboard: function MockLeaderboard() {
    return null;
  },
}));
jest.mock('@components/Widgets/ALMComplianceWidget', () => ({
  ALMCompliance: function MockCompliance() {
    return null;
  },
}));
jest.mock('@components/CustomPages/ALMPersonalizedPathWidget', () => ({
  __esModule: true,
  default: function MockPersonalizedPathWidget() {
    return null;
  },
}));

import { widgetRegistry } from '@components/CustomPages/ALMCustomWidgetRenderer/widgetRegistry';
import { ALMCustomContentBox } from '@components/Widgets/ALMCustomContentBox';
import { ALMCategoryWidget } from '@components/CustomPages/ALMCategoryWidget';
import ALMHtmlWidget from '@components/CustomPages/ALMHtmlWidget/ALMHtmlWidget';
import ALMCoursePathWidget from '@components/CustomPages/ALMCoursePathWidget/ALMCoursePathWidget';
import ALMIframeWidget from '@components/CustomPages/ALMIframeWidget/ALMIframeWidget';
import { ALMSocialLearning } from '@components/Widgets/ALMSocialLearningWidget';
import CalendarWidget from '@components/CalendarWidget/CalendarWidget';
import { ALMLeaderboard } from '@components/Widgets/ALMLeaderboard';
import { ALMCompliance } from '@components/Widgets/ALMComplianceWidget';
import ALMPersonalizedPathWidget from '@components/CustomPages/ALMPersonalizedPathWidget';
import { WidgetType } from '@utils/widgets/common';

describe('widgetRegistry default registrations', () => {
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warnSpy.mockRestore();
  });

  it.each([
    ['HTML_WIDGET', WidgetType.HTML_WIDGET, ALMHtmlWidget],
    ['CUSTOM_CONTENT_BOX', WidgetType.CUSTOM_CONTENT_BOX, ALMCustomContentBox],
    ['CATEGORY', WidgetType.CATEGORY, ALMCategoryWidget],
    ['COURSES_AND_PATHS', WidgetType.COURSES_AND_PATHS, ALMCoursePathWidget],
    ['IFRAME', WidgetType.IFRAME, ALMIframeWidget],
    ['CALENDAR', WidgetType.CALENDAR, CalendarWidget],
    ['COMPLIANCE', WidgetType.COMPLIANCE, ALMCompliance],
    ['SOCIAL', WidgetType.SOCIAL, ALMSocialLearning],
    ['LEADERBOARD', WidgetType.LEADERBOARD, ALMLeaderboard],
    ['MYLEARNING', WidgetType.MYLEARNING, ALMCoursePathWidget],
    ['BOOKMARKS', WidgetType.BOOKMARKS, ALMCoursePathWidget],
    ['PERSONALIZED_PATH_STRIP', WidgetType.PERSONALIZED_PATH_STRIP, ALMPersonalizedPathWidget],
  ])('getWidget_%s_returnsRegisteredComponentWithoutWarning', (_name, type, component) => {
    expect(widgetRegistry.getWidget(type)).toBe(component);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('getWidget_registeredComponents_areDistinctPerWidgetFamily', () => {
    const distinct = new Set(
      [
        WidgetType.HTML_WIDGET,
        WidgetType.CUSTOM_CONTENT_BOX,
        WidgetType.CATEGORY,
        WidgetType.COURSES_AND_PATHS,
        WidgetType.IFRAME,
        WidgetType.CALENDAR,
        WidgetType.COMPLIANCE,
        WidgetType.SOCIAL,
        WidgetType.LEADERBOARD,
        WidgetType.PERSONALIZED_PATH_STRIP,
      ].map(type => widgetRegistry.getWidget(type))
    );

    expect(distinct.size).toBe(10);
  });

  it('getWidget_unregisteredType_warnsWithTypeAndReturnsUndefined', () => {
    const result = widgetRegistry.getWidget('NOT_A_REAL_TYPE' as unknown as WidgetType);

    expect(result).toBeUndefined();
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith('Widget type NOT_A_REAL_TYPE not found, using default widget');
  });

  it('getWidget_typeRegisteredNowhere_doesNotFallBackToAnotherWidget', () => {
    expect(widgetRegistry.getWidget(WidgetType.PRIME_SKILLS)).toBeUndefined();
    expect(warnSpy).toHaveBeenCalledWith(
      `Widget type ${WidgetType.PRIME_SKILLS} not found, using default widget`
    );
  });

  it('registerWidget_sameTypeTwice_lastRegistrationWins', () => {
    const original = widgetRegistry.getWidget(WidgetType.IFRAME)!;
    const replacement = (() => null) as any;
    try {
      widgetRegistry.registerWidget(WidgetType.IFRAME, replacement);

      expect(widgetRegistry.getWidget(WidgetType.IFRAME)).toBe(replacement);
    } finally {
      widgetRegistry.registerWidget(WidgetType.IFRAME, original);
    }
    expect(widgetRegistry.getWidget(WidgetType.IFRAME)).toBe(original);
  });

  it('registerWidget_newType_becomesResolvableAndDoesNotAffectOthers', () => {
    const extraType = 'EXTRA_TEST_TYPE' as unknown as WidgetType;
    const extra = (() => null) as any;
    widgetRegistry.registerWidget(extraType, extra);

    expect(widgetRegistry.getWidget(extraType)).toBe(extra);
    expect(widgetRegistry.getWidget(WidgetType.HTML_WIDGET)).toBe(ALMHtmlWidget);
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
