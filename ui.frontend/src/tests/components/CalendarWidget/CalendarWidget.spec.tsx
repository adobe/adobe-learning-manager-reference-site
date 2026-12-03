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
 * Unit tests for CalendarWidget component
 * Focus on critical functionality: calendar generation, filtering, navigation
 */

// Import jest-dom matchers
import '@testing-library/jest-dom/extend-expect';

// Mock dependencies BEFORE imports to prevent circular dependency issues
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(() => ({
    primeApiURL: 'https://test.api.com/primeapi/v2',
    locale: 'en-US',
  })),
  getALMObject: jest.fn(() => ({
    storage: { getItem: jest.fn(), setItem: jest.fn() },
  })),
  getALMUser: jest.fn(),
  getWidgetConfig: jest.fn(),
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn(key => key),
  GetTranslationReplaced: jest.fn(key => key),
  GetTranslationsReplaced: jest.fn(key => [key]),
  getPreferredLocalizedMetadata: jest.fn(metadata => metadata?.[0] || {}),
}));

jest.mock('../../../almLib/utils/icons/FilterIcon', () => ({ FILTER_ICON: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/EmptyStateCard', () => ({ EMPTY_STATE_CARD: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/ClassroomSvg', () => ({ CLASSROOM_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/VirtualClassroomSvg', () => ({ VIRTUAL_CLASSROOM_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/ActivitySvg', () => ({ ACTIVITY_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/ScormSvg', () => ({ SCORM_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/CaptivateSvg', () => ({ CAPTIVATE_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/DocSvg', () => ({ DOC_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/HtmlSvg', () => ({ HTML_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/PdfSvg', () => ({ PDF_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/PptSvg', () => ({ PPT_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/QuizSvg', () => ({ QUIZ_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/LtiIcon', () => ({ LTI_ICON: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/PresenterSvg', () => ({ PRESENTER_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/AudioSvg', () => ({ AUDIO_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/UrlSvg', () => ({ URL_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/VideoSvg', () => ({ VIDEO_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/XlsSvg', () => ({ XLS_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/RejectSvg', () => ({ REJECT_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/CalendarSvg', () => ({ CALENDAR_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/ClockSvg', () => ({ CLOCK_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/LinkSvg', () => ({ LINK_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/SeatsSvg', () => ({ SEATS_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/VenueSvg', () => ({ VENUE_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/SkillsSvg', () => ({ SKILLS_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/MultilingualSvg', () => ({ MULTILINGUAL_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/DefaultUserSvg', () => ({ DEFAULT_USER_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/SocialMoreOptionsSvg', () => ({ SOCIAL_MORE_OPTIONS_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/SocialActivityIndexHighSvg', () => ({ SOCIAL_ACTIVITY_INDEX_HIGH_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/SocialActivityIndexMediumSvg', () => ({ SOCIAL_ACTIVITY_INDEX_MEDIUM_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/SocialActivityIndexLowSvg', () => ({ SOCIAL_ACTIVITY_INDEX_LOW_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/GenNotificationSvg', () => ({ GEN_NOTIFICATION_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/NotificationIconSvg', () => ({ NOTIFICATION_ICON_SVG: () => '<svg>Mock SVG</svg>' }));
jest.mock('../../../almLib/utils/icons/NoSkillInterestSvg', () => ({ NO_SKILL_INTEREST_SVG: () => '<svg>Mock SVG</svg>' }));

// Mock hooks
jest.mock('@hooks/widgets/calendar/useCalendar', () => ({
  useCalendar: jest.fn(),
}));

jest.mock('@hooks/widgets/useWidgetLayout', () => ({
  useWidgetLayout: jest.fn(),
}));

jest.mock('@utils/hooks', () => ({
  useCardIcon: jest.fn(),
}));

jest.mock('@utils/timezoneUtils', () => ({
  formatTimeRangeWithTimezone: jest.fn(),
  getDatePartsInTimezone: jest.fn(),
}));

jest.mock('@hooks/customPages/useALMInspectMode', () => ({
  useWidgetInspectMode: () => ({
    isInspectMode: false,
    isHovered: false,
    widgetContainerWidth: 0,
    widgetContainerHeight: 0,
    changeHoverState: jest.fn(),
  }),
}));

jest.mock('@components/CustomPages/ALMWidgetLoader/ALMWidgetLoader', () => ({
  __esModule: true,
  default: () => <div data-testid="widget-loader">Loading...</div>,
}));

jest.mock('@components/CustomPages/ALMStripWidgetHeader/ALMStripWidgetHeader', () => ({
  __esModule: true,
  default: () => <div data-testid="strip-header">Header</div>,
}));

jest.mock('@components/CustomPages/ALMWidgetInspectMode/ALMWidgetInspectMode', () => ({
  __esModule: true,
  default: () => <div data-testid="inspect-mode">Inspect</div>,
}));

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { waitFor } from '@testing-library/dom';
import { IntlProvider } from 'react-intl';
import CalendarWidget from '@components/CalendarWidget/CalendarWidget';
import * as translationService from '@utils/translationService';
import * as globalUtils from '@utils/global';
import * as useCalendarHook from '@hooks/widgets/calendar/useCalendar';
import * as useWidgetLayoutHook from '@hooks/widgets/useWidgetLayout';
import * as useCardIconHook from '@utils/hooks';
import { UserContextProvider } from '@contextProviders/userContextProvider';
import * as timezoneUtils from '@utils/timezoneUtils';

const mockGetTranslation = translationService.GetTranslation as jest.MockedFunction<
  typeof translationService.GetTranslation
>;
const mockGetTranslationReplaced = translationService.GetTranslationReplaced as jest.MockedFunction<
  typeof translationService.GetTranslationReplaced
>;
const mockGetTranslationsReplaced =
  translationService.GetTranslationsReplaced as jest.MockedFunction<
    typeof translationService.GetTranslationsReplaced
  >;
const mockGetALMUser = globalUtils.getALMUser as jest.MockedFunction<typeof globalUtils.getALMUser>;
const mockGetWidgetConfig = globalUtils.getWidgetConfig as jest.MockedFunction<
  typeof globalUtils.getWidgetConfig
>;
const mockUseCalendar = useCalendarHook.useCalendar as jest.MockedFunction<
  typeof useCalendarHook.useCalendar
>;
const mockUseWidgetLayout = useWidgetLayoutHook.useWidgetLayout as jest.MockedFunction<
  typeof useWidgetLayoutHook.useWidgetLayout
>;
const mockUseCardIcon = useCardIconHook.useCardIcon as jest.MockedFunction<
  typeof useCardIconHook.useCardIcon
>;
const mockFormatTimeRangeWithTimezone =
  timezoneUtils.formatTimeRangeWithTimezone as jest.MockedFunction<
    typeof timezoneUtils.formatTimeRangeWithTimezone
  >;
const mockGetDatePartsInTimezone = timezoneUtils.getDatePartsInTimezone as jest.MockedFunction<
  typeof timezoneUtils.getDatePartsInTimezone
>;

// Test wrapper
const TestWrapper = ({ children }: { children: React.ReactNode }) => (
  <IntlProvider locale="en">
    <UserContextProvider>{children}</UserContextProvider>
  </IntlProvider>
);

describe('CalendarWidget', () => {
  let mockWidget: any;
  let mockUseCalendarReturn: any;
  let mockUseWidgetLayoutReturn: any;

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock widget
    mockWidget = {
      id: 'widget:123',
      attributes: {
        heading: 'Calendar',
        catalogIds: ['catalog:1'],
      },
    };

    // Mock useCalendar hook with calendar data
    mockUseCalendarReturn = {
      config: {
        catalogIds: ['catalog:1'],
      },
      getCPrimeCalendarData: jest.fn().mockResolvedValue({
        data: [
          {
            id: 'session:1',
            type: 'learningObjectInstance',
            attributes: {
              dateStart: '2024-01-15T10:00:00Z',
              dateEnd: '2024-01-15T11:00:00Z',
              loId: 'course:1',
              loType: 'course',
              state: 'Active',
              city: 'San Francisco',
            },
            relationships: {
              learningObject: {
                data: {
                  id: 'course:1',
                  type: 'learningObject',
                },
              },
            },
          },
        ],
      }),
      getCities: jest.fn().mockResolvedValue(['San Francisco', 'New York']),
      fetchingData: false,
      calendarData: [
        {
          id: 'session:1',
          dateStart: '2024-01-15T10:00:00Z',
          dateEnd: '2024-01-15T11:00:00Z',
          city: 'San Francisco',
        },
      ],
    };
    mockUseCalendar.mockReturnValue(mockUseCalendarReturn);

    // Mock useWidgetLayout hook
    mockUseWidgetLayoutReturn = {
      containerWidth: 800,
      noOfCards: 2,
      singleCardWidth: 400,
      widgetId: 'calendar-widget',
      sectionRef: { current: null },
    };
    mockUseWidgetLayout.mockReturnValue(mockUseWidgetLayoutReturn);

    // Mock useCardIcon
    mockUseCardIcon.mockReturnValue({
      listThumbnailBgStyle: {},
      cardIconUrl: '',
      cardBgStyle: {},
    } as any);

    // Mock translations
    mockGetTranslation.mockImplementation((key: string) => key);
    mockGetTranslationReplaced.mockImplementation(
      (key: string, value?: string) => `${key}_${value}`
    );
    mockGetTranslationsReplaced.mockImplementation((key: string, values?: any) =>
      JSON.stringify(values)
    );

    // Mock global utils
    mockGetALMUser.mockResolvedValue({
      user: {
        id: 'user:123',
        name: 'Test User',
      },
    } as any);

    mockGetWidgetConfig.mockReturnValue({
      disableLinks: false,
    } as any);

    // Mock timezone utils
    mockFormatTimeRangeWithTimezone.mockReturnValue({
      timeRange: '10:00 AM - 11:00 AM',
      timezoneDisplay: 'UTC',
    });

    mockGetDatePartsInTimezone.mockImplementation((dateStr: string) => {
      const date = new Date(dateStr);
      return {
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        day: date.getDate(),
        hours: date.getHours(),
        minutes: date.getMinutes(),
      };
    });
  });

  // ==========================================
  // Rendering Tests
  // ==========================================

  describe('Component Rendering', () => {
    it('should render calendar header with month and year', async () => {
      const { container } = render(
        <TestWrapper>
          <CalendarWidget widget={mockWidget} doRefresh={false} />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(mockGetTranslationsReplaced).toHaveBeenCalledWith(
          'cw.calendar.view.title',
          expect.objectContaining({
            month: expect.any(String),
            year: expect.any(Number),
          })
        );
      });
    });

    it('should render filter button', async () => {
      const { container } = render(
        <TestWrapper>
          <CalendarWidget widget={mockWidget} doRefresh={false} />
        </TestWrapper>
      );

      await waitFor(() => {
        const filterButton = container.querySelector('#calendar-filter-sessions');
        expect(filterButton).not.toBeNull();
      });
    });

    it('should render single calendar view when noOfCards is 1', async () => {
      mockUseWidgetLayoutReturn.noOfCards = 1;
      mockUseWidgetLayout.mockReturnValue(mockUseWidgetLayoutReturn);

      const { container } = render(
        <TestWrapper>
          <CalendarWidget widget={mockWidget} doRefresh={false} />
        </TestWrapper>
      );

      // Single-card layout: the calendar grid is rendered
      await waitFor(() => {
        expect(container.querySelector('[role="grid"]')).not.toBeNull();
      });
    });

    it('should render double calendar view when noOfCards is 2', async () => {
      mockUseWidgetLayoutReturn.noOfCards = 2;
      mockUseWidgetLayout.mockReturnValue(mockUseWidgetLayoutReturn);

      const { container } = render(
        <TestWrapper>
          <CalendarWidget widget={mockWidget} doRefresh={false} />
        </TestWrapper>
      );

      // Double-card layout: at least one calendar grid is present
      await waitFor(() => {
        expect(container.querySelector('[role="grid"]')).not.toBeNull();
      });
    });

    // Runs for both the single-card (<td>) and double-card (fragment-wrapped <td>)
    // rendering paths, since day cells are built differently in each.
    it.each([1, 2])(
      'exposes a valid ARIA grid (equal 7 gridcells per row) when noOfCards is %i',
      async noOfCards => {
        mockUseWidgetLayoutReturn.noOfCards = noOfCards;
        mockUseWidgetLayout.mockReturnValue(mockUseWidgetLayoutReturn);

        const { container } = render(
          <TestWrapper>
            <CalendarWidget widget={mockWidget} doRefresh={false} />
          </TestWrapper>
        );

        await waitFor(() => {
          const grid = container.querySelector('[role="grid"]');
          expect(grid?.querySelectorAll('[role="rowgroup"]').length).toBeGreaterThanOrEqual(2);
          expect(grid?.querySelectorAll('[role="columnheader"]').length).toBe(7);

          // Every body row must carry exactly 7 gridcells - role="grid" requires
          // equal children per row; short/last weeks are padded with empty cells.
          const bodyRows = grid?.querySelectorAll('tbody[role="rowgroup"] [role="row"]');
          expect(bodyRows?.length).toBeGreaterThan(0);
          bodyRows?.forEach(row => {
            expect(row.querySelectorAll('[role="gridcell"]').length).toBe(7);
          });

          // Day buttons must have unique ids (no duplicate-id a11y violation).
          const dayIds = Array.from(
            grid?.querySelectorAll('button[id^="primelxp-calendar-date-"]') ?? []
          ).map(b => b.id);
          expect(dayIds.length).toBeGreaterThan(0);
          expect(new Set(dayIds).size).toBe(dayIds.length);
        });
      }
    );
  });
});
