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
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import ALMCompliance from '../../../almLib/components/Widgets/ALMComplianceWidget/ALMCompliance';
import type { PrimeComplianceDonutStyles } from '../../../almLib/models/custom';

// ─── Mocks ────────────────────────────────────────────────────────────────────

jest.mock('../../../almLib/utils/translationService', () => ({
  GetTranslation: jest.fn((key: string) => key),
  GetTranslationReplaced: (key: string, value: any) => `${key}:${value}`,
  GetTranslationsReplaced: (key: string, params: any) => `${key}:${JSON.stringify(params)}`,
  getPreferredLocalizedMetadata:
    jest.requireActual('../../../almLib/utils/translationService').getPreferredLocalizedMetadata,
}));

jest.mock('../../../almLib/hooks/compliance', () => ({
  useCompliance: jest.fn(),
}));

jest.mock('../../../almLib/hooks/widgets/useWidgetLayout', () => ({
  useWidgetLayout: jest.fn(),
}));

jest.mock('../../../almLib/contextProviders/userContextProvider', () => ({
  useUserContext: jest.fn(),
}));

jest.mock('../../../almLib/hooks/customPages/useALMInspectMode', () => ({
  useWidgetInspectMode: jest.fn(),
}));

jest.mock('../../../almLib/utils/widgets/utils', () => ({
  getIsCustomPage: jest.fn(),
  GetFormattedDateForCompliance: (date: string) => `Formatted:${date}`,
  getDonutDimensions: () => ({
    outerRadius: 50,
    innerRadius: 30,
    svgHeight: 200,
    transformY: 100,
    fullDonutSvgPath: 'M 50 0 A 50 50 0 1 1 -50 0 A 50 50 0 1 1 50 0',
  }),
}));

jest.mock('../../../almLib/utils/global', () => ({
  getALMObject: jest.fn(),
  getALMConfig: () => ({ locale: 'en-US' }),
}));

jest.mock('../../../almLib/utils/widgets/base/EventHandlingBase', () => ({
  SendMessageToParent: jest.fn(),
}));

jest.mock('../../../almLib/utils/themes', () => ({
  GetTileColor: () => '#cccccc',
  GetTileImageFromId: () => 'default-image.png',
}));

jest.mock('../../../almLib/utils/icons/EmptyStateCard', () => ({ EMPTY_STATE_CARD: () => <svg data-testid="empty-state-icon" /> }));
jest.mock('../../../almLib/utils/icons/ComplianceMoreEnrollments', () => ({ COMPLIANCE_MORE_ENROLLMENTS: () => <svg data-testid="more-enrollments-icon" /> }));

jest.mock('../../../almLib/components/Common/ALMErrorBoundary', () => ({
  ALMErrorBoundary: ({ children }: any) => <div data-testid="error-boundary">{children}</div>,
}));

jest.mock('../../../almLib/components/CustomPages/ALMStripWidgetHeader/ALMStripWidgetHeader', () => ({
  __esModule: true,
  default: () => <div data-testid="strip-widget-header" />,
}));

jest.mock('../../../almLib/components/CustomPages/ALMWidgetLoader/ALMWidgetLoader', () => ({
  __esModule: true,
  default: () => <div data-testid="widget-loader" />,
}));

jest.mock('../../../almLib/components/CustomPages/ALMWidgetInspectMode/ALMWidgetInspectMode', () => ({
  __esModule: true,
  default: () => <div data-testid="inspect-mode" />,
}));

jest.mock('@react-spectrum/divider', () => ({
  Divider: ({ orientation }: any) => <hr data-testid="divider" data-orientation={orientation} />,
}));

jest.mock('@react-stately/collections', () => ({
  Item: ({ children, ...props }: any) => <option {...props}>{children}</option>,
}));

jest.mock('@react-spectrum/picker', () => ({
  Picker: ({ children, selectedKey, onSelectionChange, 'aria-label': ariaLabel }: any) => (
    <select
      data-testid="compliance-dropdown"
      aria-label={ariaLabel}
      value={selectedKey || ''}
      onChange={e => onSelectionChange && onSelectionChange(e.target.value)}
    >
      {children}
    </select>
  ),
}));

jest.mock('@react-spectrum/statuslight', () => ({
  StatusLight: ({ children }: any) => <span data-testid="status-light">{children}</span>,
}));

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const mockWidget = {
  id: 'compliance-widget-1',
  attributes: { heading: 'Compliance', disableLinks: false },
} as any;

const mockEnrollment = {
  id: 'enrollment-1',
  learningObject: {
    id: 'lo-1',
    loType: 'course',
    imageUrl: 'https://example.com/image.png',
    localizedMetadata: [
      { locale: 'en_US', name: 'Test Course' },
      { locale: 'hi_IN', name: 'हिन्दी पाठ्यक्रम' },
    ],
  },
  loInstance: { id: 'instance-1' },
  completionDeadline: '2099-12-31T00:00:00.000Z',
  enrollmentSource: 'SELF_ENROLLED',
  progressPercent: 50,
};

const makeDonutStyles = (): PrimeComplianceDonutStyles => ({
  color: '#aabbcc',
  pathData: '',
  lineStart: { x: 0, y: 0 },
  lineEnd: { x: 0, y: 0 },
  annotationPosition: { x: 0, y: 0 },
  isLeftSlice: false,
  tranformDirection: { x: 0, y: 0 },
  slantingLineStart: { x: 0, y: 0 },
  slantingLineEnd: { x: 0, y: 0 },
});

const mockComplianceData = {
  OVERDUE: { name: 'OVERDUE', count: 5, enrollmentList: { learningObjectInstanceEnrollmentList: [] }, donutStyles: makeDonutStyles() },
  UPCOMING: { name: 'UPCOMING', count: 10, enrollmentList: { learningObjectInstanceEnrollmentList: [] }, donutStyles: makeDonutStyles() },
  ONTRACK: { name: 'ONTRACK', count: 15, enrollmentList: { learningObjectInstanceEnrollmentList: [] }, donutStyles: makeDonutStyles() },
};

// ALL_DEADLINES constant = 'ALL' in widgets/common
const makeComplianceReturn = (overrides: any = {}) => ({
  isEnrollmentsOverLimit: 'false',
  getDeadlineCategory: jest.fn(() => 'UPCOMING'),
  complianceData: mockComplianceData,
  COMPLIANCE_VIEWS: { COMPLIANCE: 'COMPLIANCE', SESSIONS: 'SESSIONS' },
  COMPLIANCE_COLORS: { OVERDUE: '#D7373F', UPCOMING: '#F5A700', ONTRACK: '#18A957' },
  allEnrollmentsData: {
    count: 1,
    enrollmentList: { learningObjectInstanceEnrollmentList: [mockEnrollment] },
  },
  complianceLabelValueDetails: { values: [] },
  isLoading: false,
  fetchingData: false,
  getSelectedCategoryData: jest.fn(() => ({
    count: 0,
    enrollmentList: { learningObjectInstanceEnrollmentList: [] },
  })),
  cpCatagorySelected: { current: 'ALL' }, // ALL_DEADLINES = 'ALL'
  handleScroll: jest.fn(),
  handleComplianceLabelValueChange: jest.fn(),
  selectedComplianceValueId: { current: '' },
  reloadDonutForNewCategory: { current: false },
  totalEnrollmentCount: 30,
  showInstanceName: jest.fn(() => false),
  ...overrides,
});

const makeWidgetLayoutReturn = (noOfCards = 1) => ({
  containerWidth: noOfCards === 2 ? 800 : 400,
  noOfCards,
  sectionRef: { current: null },
  singleCardWidth: 400,
  widgetId: 'widget-123',
});

const renderComponent = (props: any = {}) =>
  render(
    <IntlProvider locale="en" messages={{}}>
      <ALMCompliance widget={mockWidget} {...props} />
    </IntlProvider>
  );

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('ALMCompliance', () => {
  let mockNavigate: jest.Mock;
  let mockNavigateToMyLearning: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    // jest.config sets resetMocks:true, which wipes jest.fn implementations
    // before every test — restore the identity implementation each time.
    const { GetTranslation } = require('../../../almLib/utils/translationService');
    GetTranslation.mockImplementation((key: string) => key);
    mockNavigate = jest.fn();
    mockNavigateToMyLearning = jest.fn();

    const { useCompliance } = require('../../../almLib/hooks/compliance');
    useCompliance.mockReturnValue(makeComplianceReturn());

    const { useWidgetLayout } = require('../../../almLib/hooks/widgets/useWidgetLayout');
    useWidgetLayout.mockReturnValue(makeWidgetLayoutReturn(1));

    const { useUserContext } = require('../../../almLib/contextProviders/userContextProvider');
    useUserContext.mockReturnValue({
      user: {
        contentLocale: 'en_US',
        account: { showComplianceLabel: false, complianceLabelDefaultValueId: '' },
      },
    });

    const { useWidgetInspectMode } = require('../../../almLib/hooks/customPages/useALMInspectMode');
    useWidgetInspectMode.mockReturnValue({
      isHovered: false,
      widgetContainerWidth: 800,
      widgetContainerHeight: 400,
      changeHoverState: jest.fn(),
    });

    const { getIsCustomPage } = require('../../../almLib/utils/widgets/utils');
    getIsCustomPage.mockReturnValue(false);

    const { getALMObject } = require('../../../almLib/utils/global');
    getALMObject.mockReturnValue({
      navigateFromComplianceWidget: mockNavigate,
      navigateToMyLearningPage: mockNavigateToMyLearning,
    });
  });

  describe('Loading', () => {
    it('fetchingData_true_loaderShown_complianceCardHidden', () => {
      const { useCompliance } = require('../../../almLib/hooks/compliance');
      useCompliance.mockReturnValue(makeComplianceReturn({ fetchingData: true }));
      const { container } = renderComponent();
      expect(screen.getByTestId('widget-loader')).toBeInTheDocument();
      expect(container.querySelector('[data-automationid="compliance-card"]')).toBeNull();
    });

    it('fetchingData_false_complianceCardShown_loaderHidden', () => {
      const { container } = renderComponent();
      expect(container.querySelector('[data-automationid="compliance-card"]')).not.toBeNull();
      expect(screen.queryByTestId('widget-loader')).toBeNull();
    });
  });

  describe('Layout', () => {
    it('noOfCards_1_singleView_applicationRole', () => {
      renderComponent();
      expect(screen.getByRole('application')).toBeInTheDocument();
      expect(screen.queryByRole('complementary')).toBeNull();
    });

    it('noOfCards_2_doubleView_complementaryRole_withVerticalDivider', () => {
      const { useWidgetLayout } = require('../../../almLib/hooks/widgets/useWidgetLayout');
      useWidgetLayout.mockReturnValue(makeWidgetLayoutReturn(2));
      renderComponent();
      expect(screen.getByRole('complementary')).toBeInTheDocument();
      expect(screen.queryByRole('application')).toBeNull();
      const dividers = screen.getAllByTestId('divider');
      expect(dividers.some(d => d.getAttribute('data-orientation') === 'vertical')).toBe(true);
    });
  });

  describe('Header', () => {
    it('nonCustomPage_h2HeaderRendered_stripHeaderHidden', () => {
      renderComponent();
      expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
      expect(screen.queryByTestId('strip-widget-header')).toBeNull();
    });

    it('customPage_stripWidgetHeaderRendered_h2Hidden', () => {
      const { getIsCustomPage } = require('../../../almLib/utils/widgets/utils');
      getIsCustomPage.mockReturnValue(true);
      renderComponent();
      expect(screen.getByTestId('strip-widget-header')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    });
  });

  describe('Inspect Mode', () => {
    it('customPage_inspectMode_hovered_showsOverlay', () => {
      const { getIsCustomPage } = require('../../../almLib/utils/widgets/utils');
      getIsCustomPage.mockReturnValue(true);
      const { useWidgetInspectMode } = require('../../../almLib/hooks/customPages/useALMInspectMode');
      useWidgetInspectMode.mockReturnValue({ isHovered: true, widgetContainerWidth: 800, widgetContainerHeight: 400, changeHoverState: jest.fn() });
      renderComponent({ isInspectMode: true });
      expect(screen.getByTestId('inspect-mode')).toBeInTheDocument();
    });

    it('customPage_inspectMode_notHovered_hidesOverlay', () => {
      const { getIsCustomPage } = require('../../../almLib/utils/widgets/utils');
      getIsCustomPage.mockReturnValue(true);
      // isHovered = false (default in beforeEach)
      renderComponent({ isInspectMode: true });
      expect(screen.queryByTestId('inspect-mode')).toBeNull();
    });

    it('nonCustomPage_inspectMode_hovered_hidesOverlay', () => {
      const { useWidgetInspectMode } = require('../../../almLib/hooks/customPages/useALMInspectMode');
      useWidgetInspectMode.mockReturnValue({ isHovered: true, widgetContainerWidth: 800, widgetContainerHeight: 400, changeHoverState: jest.fn() });
      // isCustomPage = false (default)
      renderComponent({ isInspectMode: true });
      expect(screen.queryByTestId('inspect-mode')).toBeNull();
    });
  });

  describe('Donut Content State', () => {
    it('isEnrollmentsOverLimit_false_donutContainerAndButtonsShown', () => {
      const { container } = renderComponent();
      expect(container.querySelector('[data-automationid="compliance-donut-container"]')).not.toBeNull();
      expect(container.querySelector('[data-automationid="compliance-buttons"]')).not.toBeNull();
      expect(screen.queryByTestId('more-enrollments-icon')).toBeNull();
    });

    it('isEnrollmentsOverLimit_true_moreEnrollmentsStateShown_buttonsHidden', () => {
      const { useCompliance } = require('../../../almLib/hooks/compliance');
      useCompliance.mockReturnValue(makeComplianceReturn({ isEnrollmentsOverLimit: 'true' }));
      const { container } = renderComponent();
      expect(screen.getByTestId('more-enrollments-icon')).toBeInTheDocument();
      expect(container.querySelector('[data-automationid="compliance-buttons"]')).toBeNull();
    });

    it('isEnrollmentsOverLimit_empty_donutContainerEmpty', () => {
      const { useCompliance } = require('../../../almLib/hooks/compliance');
      useCompliance.mockReturnValue(makeComplianceReturn({ isEnrollmentsOverLimit: '' }));
      const { container } = renderComponent();
      expect(container.querySelector('[data-automationid="compliance-donut-container"]')).not.toBeNull();
      expect(container.querySelector('[data-automationid="compliance-buttons"]')).toBeNull();
      expect(screen.queryByTestId('more-enrollments-icon')).toBeNull();
    });
  });

  describe('Compliance Label Dropdown', () => {
    it('labelEnabled_dropdownShown', () => {
      const { useUserContext } = require('../../../almLib/contextProviders/userContextProvider');
      useUserContext.mockReturnValue({ user: { account: { showComplianceLabel: true, complianceLabelDefaultValueId: 'label-1' } } });
      renderComponent();
      expect(screen.getByTestId('compliance-dropdown')).toBeInTheDocument();
    });

    it('labelDisabled_dropdownHidden', () => {
      renderComponent();
      expect(screen.queryByTestId('compliance-dropdown')).toBeNull();
    });
  });

  describe('Hook Wiring', () => {
    it('useCompliance_calledWithAccountComplianceLabelParams', () => {
      const { useUserContext } = require('../../../almLib/contextProviders/userContextProvider');
      useUserContext.mockReturnValue({ user: { account: { showComplianceLabel: true, complianceLabelDefaultValueId: 'label-abc' } } });
      const { useCompliance } = require('../../../almLib/hooks/compliance');
      renderComponent();
      expect(useCompliance).toHaveBeenCalledWith(true, 'label-abc');
    });

    it('useWidgetLayout_calledWith_widgetAndMultiCardConfig', () => {
      const { useWidgetLayout } = require('../../../almLib/hooks/widgets/useWidgetLayout');
      renderComponent({ doRefresh: jest.fn() });
      expect(useWidgetLayout).toHaveBeenCalledWith(
        expect.objectContaining({ widget: mockWidget, defaultCardsToShow: 1, isMultiCard: true })
      );
    });
  });

  describe('Category Filter Navigation', () => {
    it('allButtonClick_singleView_switchesToSessionsList', () => {
      const { container } = renderComponent();
      // Initially COMPLIANCE view: donut shown, sessions card absent
      expect(container.querySelector('[data-automationid="compliance-donut-container"]')).not.toBeNull();
      expect(container.querySelector('[data-automationid="enrollments-detail-card"]')).toBeNull();

      fireEvent.click(container.querySelector('[data-automationid="ALL-button"]')!);

      expect(container.querySelector('[data-automationid="enrollments-detail-card"]')).not.toBeNull();
    });
  });

  describe('Enrollment Click', () => {
    const renderCourseDetail = (localizedMetadata: any, contentLocale = 'en_US') => {
      const { useCompliance } = require('../../../almLib/hooks/compliance');
      useCompliance.mockReturnValue(
        makeComplianceReturn({
          allEnrollmentsData: {
            count: 1,
            enrollmentList: {
              learningObjectInstanceEnrollmentList: [
                {
                  ...mockEnrollment,
                  learningObject: { ...mockEnrollment.learningObject, localizedMetadata },
                },
              ],
            },
          },
        })
      );
      const { useUserContext } = require('../../../almLib/contextProviders/userContextProvider');
      useUserContext.mockReturnValue({
        user: {
          contentLocale,
          account: { showComplianceLabel: false, complianceLabelDefaultValueId: '' },
        },
      });
      const { useWidgetLayout } = require('../../../almLib/hooks/widgets/useWidgetLayout');
      useWidgetLayout.mockReturnValue(makeWidgetLayoutReturn(2));
      return renderComponent();
    };

    it('renders the English course name for English content locale even when Hindi is first', () => {
      renderCourseDetail([
        { locale: 'hi_IN', name: 'हिन्दी पाठ्यक्रम' },
        { locale: 'en_US', name: 'Test Course' },
      ]);
      expect(screen.queryByText('Test Course')).not.toBeNull();
      expect(screen.queryByText('हिन्दी पाठ्यक्रम')).toBeNull();
    });

    it('falls back to the English course name when the content locale has no entry', () => {
      // Hindi first: if the helper's English fallback is broken it falls through
      // to the first entry (Hindi) — so this order makes the test discriminating.
      renderCourseDetail(
        [
          { locale: 'hi_IN', name: 'हिन्दी पाठ्यक्रम' },
          { locale: 'en_US', name: 'Test Course' },
        ],
        'fr_FR'
      );
      expect(screen.queryByText('Test Course')).not.toBeNull();
      expect(screen.queryByText('हिन्दी पाठ्यक्रम')).toBeNull();
    });

    it('renders without crashing when the course has no localized metadata', () => {
      const { container } = renderCourseDetail(undefined);
      expect(container.querySelector('.trainingLink')).not.toBeNull();
    });

    it('renders the course name for the user content locale', () => {
      renderCourseDetail(mockEnrollment.learningObject.localizedMetadata, 'hi_IN');
      const courseName = screen.getByRole('button', { name: 'हिन्दी पाठ्यक्रम' });
      expect(courseName).toHaveAttribute('title', 'हिन्दी पाठ्यक्रम');
      expect(screen.queryByText('Test Course')).not.toBeInTheDocument();
    });

    it('enrollmentClick_linksEnabled_callsNavigateFromComplianceWidget', () => {
      // Double view always shows sessions list alongside donut
      const { useWidgetLayout } = require('../../../almLib/hooks/widgets/useWidgetLayout');
      useWidgetLayout.mockReturnValue(makeWidgetLayoutReturn(2));
      renderComponent();
      fireEvent.click(screen.getByText('Test Course'));
      expect(mockNavigate).toHaveBeenCalledWith(mockEnrollment);
    });

    it('enrollmentClick_disableLinks_noNavigation', () => {
      const { useWidgetLayout } = require('../../../almLib/hooks/widgets/useWidgetLayout');
      useWidgetLayout.mockReturnValue(makeWidgetLayoutReturn(2));
      renderComponent({ disableLinks: true });
      fireEvent.click(screen.getByText('Test Course'));
      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe('Donut annotation positioning', () => {
    const mockGermanDonutLabels = () => {
      const { GetTranslation } = require('../../../almLib/utils/translationService');
      GetTranslation.mockImplementation((key: string) => {
        if (key === 'cpw.donut.upcoming') return 'Bevorstehend';
        if (key === 'cpw.donut.overdue') return 'Überfällig';
        if (key === 'cpw.donut.ontrack') return 'Auf dem Weg';
        return key;
      });
    };

    const restoreTranslations = () => {
      const { GetTranslation } = require('../../../almLib/utils/translationService');
      GetTranslation.mockImplementation((key: string) => key);
    };

    const makeSlice = (name: string, count: number) => ({
      ...mockComplianceData[name as keyof typeof mockComplianceData],
      count,
      enrollmentList: {
        learningObjectInstanceEnrollmentList: count > 0 ? [mockEnrollment] : [],
      },
      // Fresh geometry per test — addDonutSvgPath mutates donutStyles, and a
      // shared fixture object would leak computed positions across tests.
      donutStyles: makeDonutStyles(),
    });

    const getConnector = (container: HTMLElement, sliceName: string) => {
      const group = container.querySelector(`[data-automationid="prime-compliance-${sliceName}"]`);
      expect(group).not.toBeNull();
      // Second line in the slice group is the horizontal connector between the
      // slant line and the annotation dot.
      const connector = group!.querySelectorAll('line')[1];
      return {
        x1: parseFloat(connector.getAttribute('x1')!),
        x2: parseFloat(connector.getAttribute('x2')!),
      };
    };

    const renderDonut = (complianceData: any) => {
      const { useCompliance } = require('../../../almLib/hooks/compliance');
      useCompliance.mockReturnValue(makeComplianceReturn({ complianceData }));
      const { useWidgetLayout } = require('../../../almLib/hooks/widgets/useWidgetLayout');
      useWidgetLayout.mockReturnValue(makeWidgetLayoutReturn(2));
      return renderComponent();
    };

    afterEach(() => {
      restoreTranslations();
    });

    it('keeps the connector line length constant for long translated labels', () => {
      const { GetTranslation } = require('../../../almLib/utils/translationService');
      GetTranslation.mockImplementation((key: string) =>
        key === 'cpw.donut.upcoming' ? 'Bevorstehend' : key
      );

      const { container } = renderDonut({
        OVERDUE: makeSlice('OVERDUE', 0),
        UPCOMING: makeSlice('UPCOMING', 1),
        ONTRACK: makeSlice('ONTRACK', 0),
      });

      const upcoming = getConnector(container, 'UPCOMING');
      expect(Math.abs(upcoming.x2 - upcoming.x1)).toBe(20);
    });

    it('positions right, left, and near-top slice annotations clear of the ring for long labels', () => {
      mockGermanDonutLabels();

      // OVERDUE mid-angle ~26° (near-top special case), UPCOMING mid-angle ~103°
      // (right slice), ONTRACK mid-angle ~257° (left slice); no two annotations
      // fall within the crowding threshold.
      const { container } = renderDonut({
        OVERDUE: makeSlice('OVERDUE', 1),
        UPCOMING: makeSlice('UPCOMING', 2),
        ONTRACK: makeSlice('ONTRACK', 4),
      });

      const overdue = getConnector(container, 'OVERDUE');
      expect(overdue.x2 - overdue.x1).toBeCloseTo(40);

      const upcoming = getConnector(container, 'UPCOMING');
      expect(upcoming.x2 - upcoming.x1).toBeCloseTo(20);

      const ontrack = getConnector(container, 'ONTRACK');
      expect(ontrack.x1 - ontrack.x2).toBeCloseTo(20);

      const ontrackGroup = container.querySelector(
        '[data-automationid="prime-compliance-ONTRACK"]'
      );
      expect(ontrackGroup!.querySelector('text')).toHaveAttribute('text-anchor', 'end');
    });

    it('keeps the connector constant when crowded annotations are adjusted apart', () => {
      mockGermanDonutLabels();

      // OVERDUE mid-angle 15° and UPCOMING mid-angle 45° are within the crowding
      // threshold, so the OVERDUE annotation is shifted left with a slant line.
      const { container } = renderDonut({
        OVERDUE: makeSlice('OVERDUE', 1),
        UPCOMING: makeSlice('UPCOMING', 1),
        ONTRACK: makeSlice('ONTRACK', 10),
      });

      const upcoming = getConnector(container, 'UPCOMING');
      expect(upcoming.x2 - upcoming.x1).toBeCloseTo(20);

      // OVERDUE connector is lengthened to 50 and drawn leftward by the
      // crowding adjustment, with a slant line dropping 8px from the ring.
      const overdue = getConnector(container, 'OVERDUE');
      expect(overdue.x1 - overdue.x2).toBeCloseTo(50);

      const overdueGroup = container.querySelector(
        '[data-automationid="prime-compliance-OVERDUE"]'
      );
      const slantLine = overdueGroup!.querySelectorAll('line')[0];
      const slantX1 = parseFloat(slantLine.getAttribute('x1')!);
      const slantX2 = parseFloat(slantLine.getAttribute('x2')!);
      const slantY1 = parseFloat(slantLine.getAttribute('y1')!);
      const slantY2 = parseFloat(slantLine.getAttribute('y2')!);
      expect(slantX1).toBeCloseTo(slantX2);
      expect(slantY1 - slantY2).toBeCloseTo(8);
    });

    it('sizes each rendered label box so it ends 4px before the card edge', () => {
      // singleCardWidth 400 → halfCardWidth 200. Geometric invariant (not the
      // implementation formula): |anchor x| + rendered box width + 4px = 200.
      const complianceData = {
        OVERDUE: makeSlice('OVERDUE', 1),
        UPCOMING: makeSlice('UPCOMING', 2),
        ONTRACK: makeSlice('ONTRACK', 4),
      };
      const { container } = renderDonut(complianceData);

      for (const name of ['OVERDUE', 'UPCOMING', 'ONTRACK']) {
        const group = container.querySelector(`[data-automationid="prime-compliance-${name}"]`)!;
        const styles = complianceData[name as keyof typeof complianceData].donutStyles;
        const width = Number(group.querySelector('foreignObject')!.getAttribute('width'));
        expect(width).toBeGreaterThan(0);
        expect(Math.abs(styles.annotationPosition.x) + width + 4).toBeCloseTo(200);
      }
    });

    it('renders a long single-word label in a bounded foreignObject with wrap CSS', () => {
      const { GetTranslation } = require('../../../almLib/utils/translationService');
      GetTranslation.mockImplementation((key: string) =>
        key === 'cpw.donut.upcoming' ? 'Vervaldatum verstreken' : key
      );

      const complianceData = {
        OVERDUE: makeSlice('OVERDUE', 0),
        UPCOMING: makeSlice('UPCOMING', 1),
        ONTRACK: makeSlice('ONTRACK', 0),
      };
      const { container } = renderDonut(complianceData);

      const group = container.querySelector('[data-automationid="prime-compliance-UPCOMING"]');
      const label = group!.querySelector('foreignObject span');
      expect(label).toHaveTextContent('Vervaldatum verstreken');
      expect(label).toHaveAttribute('lang', 'en-US');
      expect(label).toHaveAttribute('dir', 'auto');
      expect(label).toHaveClass('donutLabel');
      expect(group).toHaveAttribute('aria-label', '1 Vervaldatum verstreken');
      expect(group!.querySelector('foreignObject')).toHaveAttribute('aria-hidden', 'true');
      // rendered box ends 4px before the card edge (singleCardWidth 400 → half 200)
      const width = Number(group!.querySelector('foreignObject')!.getAttribute('width'));
      expect(width).toBeGreaterThan(0);
      expect(
        Math.abs(complianceData.UPCOMING.donutStyles.annotationPosition.x) + width + 4
      ).toBeCloseTo(200);
    });

    it('positions lower-slice labels above the count to keep them inside the SVG', () => {
      const { GetTranslation } = require('../../../almLib/utils/translationService');
      GetTranslation.mockImplementation((key: string) =>
        key === 'cpw.donut.upcoming' ? 'Upcoming within next 30 days' : key
      );
      // Lower-half label boxes use the room above the count instead of clipping
      // wrapped HTML against the compact SVG's bottom edge.
      const utils = require('../../../almLib/utils/widgets/utils');
      const dimsSpy = jest.spyOn(utils, 'getDonutDimensions').mockReturnValue({
        outerRadius: 48,
        innerRadius: 32,
        svgHeight: 130,
        transformY: 65,
        fullDonutSvgPath: '',
      });
      try {
        const { container } = renderDonut({
          OVERDUE: makeSlice('OVERDUE', 2),
          UPCOMING: makeSlice('UPCOMING', 1),
          ONTRACK: makeSlice('ONTRACK', 3),
        });
        const group = container.querySelector('[data-automationid="prime-compliance-UPCOMING"]');
        const labelBox = group!.querySelector('foreignObject')!;
        const countY = Number(group!.querySelector('text tspan')!.getAttribute('y'));
        const labelY = Number(labelBox.getAttribute('y'));
        const labelHeight = Number(labelBox.getAttribute('height'));

        expect(labelY).toBe(-65);
        expect(labelY + labelHeight).toBeCloseTo(countY - 10);
        expect(labelBox.querySelector('div')).toHaveClass('donutLabelBoxAbove');
        expect(group).toHaveAttribute('role', 'img');
        expect(group).toHaveAttribute('aria-label', '1 Upcoming within next 30 days');
      } finally {
        dimsSpy.mockRestore();
      }
    });
  });

  describe('Instance name line', () => {
    const enrollmentWithInstance = {
      ...mockEnrollment,
      id: 'course:100_1_5',
      loInstance: { id: 'instance-1', localizedMetadata: [{ name: 'India Main Session' }] },
    };

    const setup = (showInstance: boolean) => {
      const { useCompliance } = require('../../../almLib/hooks/compliance');
      useCompliance.mockReturnValue(
        makeComplianceReturn({
          allEnrollmentsData: {
            count: 1,
            enrollmentList: { learningObjectInstanceEnrollmentList: [enrollmentWithInstance] },
          },
          showInstanceName: jest.fn(() => showInstance),
        })
      );
      const { useWidgetLayout } = require('../../../almLib/hooks/widgets/useWidgetLayout');
      useWidgetLayout.mockReturnValue(makeWidgetLayoutReturn(2)); // double view renders the list
    };

    it('renders the instance name when showInstanceName is true (multi-instance course)', () => {
      setup(true);
      renderComponent();
      expect(screen.queryByText('India Main Session')).not.toBeNull();
    });

    it('does not render the instance name when showInstanceName is false', () => {
      setup(false);
      renderComponent();
      expect(screen.queryByText('India Main Session')).toBeNull();
      // the card itself still renders (course title present)
      expect(screen.queryByText('Test Course')).not.toBeNull();
    });
  });

});
