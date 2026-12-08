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
import { widgetRegistry } from '@components/CustomPages/ALMCustomWidgetRenderer/widgetRegistry';
import ALMCoursePathWidget from '@components/CustomPages/ALMCoursePathWidget/ALMCoursePathWidget';
import ALMPersonalizedPathWidget from '@components/CustomPages/ALMPersonalizedPathWidget';
import { widgetRegistry as containerRegistry } from '@components/ALMWidgetContainer/widgetRegistry';
import { WidgetType } from '@utils/widgets/common';

describe('widgetRegistry', () => {
  it('registers ALMCoursePathWidget for the BOOKMARKS widget type', () => {
    expect(widgetRegistry.getWidget(WidgetType.BOOKMARKS)).toBe(ALMCoursePathWidget);
  });

  it('registers personalized paths for custom pages and widget containers', () => {
    expect(widgetRegistry.getWidget(WidgetType.PERSONALIZED_PATH_STRIP)).toBe(
      ALMPersonalizedPathWidget
    );
    expect(containerRegistry.getWidget(WidgetType.PERSONALIZED_PATH_STRIP)).toBe(
      ALMPersonalizedPathWidget
    );
  });
});
