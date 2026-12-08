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
/**
 * Render harness for the CalendarWidget behaviour specs. It must be imported AFTER the
 * spec's jest.mock(...) calls (jest.mock is hoisted above imports, so that is automatic).
 */
import React from 'react';
import { render, act } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import CalendarWidget from '@components/CalendarWidget/CalendarWidget';
import * as translationService from '@utils/translationService';
import * as globalUtils from '@utils/global';
import * as useCalendarHook from '@hooks/widgets/calendar/useCalendar';
import * as useWidgetLayoutHook from '@hooks/widgets/useWidgetLayout';
import * as useCardIconHook from '@utils/hooks';
import * as inspectHook from '@hooks/customPages/useALMInspectMode';
import { UserContextProvider } from '@contextProviders/userContextProvider';
import { buildPayload, local, SessionOpts } from './calendarFixtures';

export const FIXED_NOW = local(2024, 6, 15, 12, 0); // Saturday, 15 June 2024

export interface SetupOpts {
  sessions?: SessionOpts[];
  payload?: any;
  noOfCards?: 1 | 2;
  cities?: string[];
  user?: any;
  fetchingData?: boolean;
  widgetConfig?: any;
  now?: Date;
  hover?: boolean;
  translationOverrides?: Record<string, string>;
  widgetAttrs?: any;
  fetchImpl?: () => Promise<any>;
}

export const setupCalendar = (opts: SetupOpts = {}) => {
  jest.setSystemTime(opts.now || FIXED_NOW);
  const overrides = opts.translationOverrides || {};
  (translationService.GetTranslation as jest.Mock).mockImplementation((k: string) =>
    k in overrides ? overrides[k] : k
  );
  (translationService.GetTranslationReplaced as jest.Mock).mockImplementation(
    (k: string, v?: string) => `${k}|${v}`
  );
  (translationService.GetTranslationsReplaced as jest.Mock).mockImplementation(
    (k: string, v: any) => `${k}:${Object.values(v).join('/')}`
  );
  (useCardIconHook.useCardIcon as jest.Mock).mockReturnValue({ listThumbnailBgStyle: {} });
  const user = opts.user || { id: 'user:123', name: 'Test User' };
  (globalUtils.getALMUser as jest.Mock).mockResolvedValue({ user });
  (globalUtils.getWidgetConfig as jest.Mock).mockReturnValue(opts.widgetConfig);

  const payload = opts.payload || buildPayload(opts.sessions || []);
  const getCPrimeCalendarData = jest
    .fn()
    // processCalendarData mutates the response, so hand out a fresh copy per call like a real API
    .mockImplementation(
      opts.fetchImpl || (async () => JSON.parse(JSON.stringify(payload)))
    );
  const getCities = jest.fn().mockResolvedValue(opts.cities || []);
  (useCalendarHook.useCalendar as jest.Mock).mockReturnValue({
    config: {},
    getCPrimeCalendarData,
    getCities,
    fetchingData: !!opts.fetchingData,
  });
  const layout = {
    containerWidth: 800,
    noOfCards: opts.noOfCards || 2,
    singleCardWidth: 400,
    widgetId: 'calendar-widget',
    sectionRef: { current: null as any },
  };
  (useWidgetLayoutHook.useWidgetLayout as jest.Mock).mockReturnValue(layout);
  const changeHoverState = jest.fn();
  (inspectHook.useWidgetInspectMode as jest.Mock).mockReturnValue({
    isHovered: !!opts.hover,
    widgetContainerWidth: 111,
    widgetContainerHeight: 222,
    changeHoverState,
  });
  const widget: any = { id: 'widget:1', attributes: { heading: 'x', title: 'Attr title', description: 'Attr description', ...opts.widgetAttrs } };
  return { getCPrimeCalendarData, getCities, layout, widget, changeHoverState };
};

/** Let the chained mount-time promises (user -> fetch -> parse -> render) settle. */
export const flush = async () => {
  for (let i = 0; i < 8; i++) {
    await act(async () => {
      await Promise.resolve();
    });
  }
};

export const renderCalendar = async (opts: SetupOpts & { props?: any } = {}) => {
  const ctx = setupCalendar(opts);
  const ui = (props: any = {}) => (
    <IntlProvider locale="en">
      <UserContextProvider>
        <CalendarWidget widget={ctx.widget} doRefresh={false} {...opts.props} {...props} />
      </UserContextProvider>
    </IntlProvider>
  );
  const utils = render(ui());
  await flush();
  return { ...ctx, ...utils, ui };
};

export const dayButton = (container: HTMLElement, y: number, m: number, d: number) =>
  container.querySelector(
    `button[data-of-day="${local(y, m, d, 0).toISOString()}"]`
  ) as HTMLButtonElement | null;

export const allDayButtons = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('button[data-of-day]')) as HTMLButtonElement[];

export const monthTitle = (container: HTMLElement) =>
  (container.querySelector('.calendarHeaderTitle') as HTMLElement | null)?.textContent;

export const detailTitle = (container: HTMLElement) =>
  (container.querySelector('.calendarDetailHeaderTitle time') as HTMLElement | null)?.textContent;

export const detailEntries = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.detailBody [role="listitem"]')) as HTMLElement[];
