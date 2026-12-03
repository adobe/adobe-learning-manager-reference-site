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
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { IntlProvider } from 'react-intl';
import ALMCompliance from '@components/Widgets/ALMComplianceWidget/ALMCompliance';
import { useCompliance } from '@hooks/compliance';
import { useWidgetLayout } from '@hooks/widgets/useWidgetLayout';
import { useUserContext } from '@contextProviders/userContextProvider';
import { useWidgetInspectMode } from '@hooks/customPages/useALMInspectMode';

const mockState: { isCustomPage: boolean; labels: Record<string, string> } = {
  isCustomPage: false,
  labels: {},
};

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => mockState.labels[key] ?? key,
  GetTranslationReplaced: (key: string, value: any) => `${key}:${value}`,
  GetTranslationsReplaced: (key: string, params: any) => `${key}:${JSON.stringify(params)}`,
  getPreferredLocalizedMetadata:
    jest.requireActual('@utils/translationService').getPreferredLocalizedMetadata,
}));
jest.mock('@hooks/compliance', () => ({ useCompliance: jest.fn() }));
jest.mock('@hooks/widgets/useWidgetLayout', () => ({ useWidgetLayout: jest.fn() }));
jest.mock('@contextProviders/userContextProvider', () => ({ useUserContext: jest.fn() }));
jest.mock('@hooks/customPages/useALMInspectMode', () => ({ useWidgetInspectMode: jest.fn() }));
jest.mock('@utils/widgets/utils', () => ({
  getIsCustomPage: () => mockState.isCustomPage,
  GetFormattedDateForCompliance: (date: string) => `Formatted:${date}`,
  getDonutDimensions: () => ({
    outerRadius: 50,
    innerRadius: 30,
    svgHeight: 200,
    transformY: 100,
    fullDonutSvgPath: 'M 50 0 A 50 50 0 1 1 -50 0 A 50 50 0 1 1 50 0',
  }),
}));
jest.mock('@utils/global', () => ({
  getALMObject: () => ({}),
  getALMConfig: () => ({ locale: 'en-US' }),
}));
jest.mock('@utils/hooks', () => ({
  getLocalizedData: (m: any[]) => m?.[0] || { name: '' },
}));
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({ SendMessageToParent: jest.fn() }));
jest.mock('@utils/themes', () => ({
  GetTileColor: () => '#cccccc',
  GetTileImageFromId: () => 'default-image.png',
}));
jest.mock('@utils/icons/EmptyStateCard', () => ({ EMPTY_STATE_CARD: () => <svg /> }));
jest.mock('@utils/icons/ComplianceMoreEnrollments', () => ({
  COMPLIANCE_MORE_ENROLLMENTS: () => <svg />,
}));
jest.mock('@components/Common/ALMErrorBoundary', () => ({
  ALMErrorBoundary: ({ children }: any) => <div>{children}</div>,
}));
jest.mock('@components/CustomPages/ALMStripWidgetHeader/ALMStripWidgetHeader', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@components/CustomPages/ALMWidgetLoader/ALMWidgetLoader', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@components/CustomPages/ALMWidgetInspectMode/ALMWidgetInspectMode', () => ({
  __esModule: true,
  default: () => <div />,
}));
jest.mock('@react-spectrum/divider', () => ({ Divider: () => <hr /> }));
jest.mock('@react-stately/collections', () => ({
  Item: ({ children }: any) => <option>{children}</option>,
}));
jest.mock('@react-spectrum/picker', () => ({ Picker: ({ children }: any) => <select>{children}</select> }));
jest.mock('@react-spectrum/statuslight', () => ({
  StatusLight: ({ children }: any) => <span>{children}</span>,
}));

const OUTER = 50;
const INNER = 30;
const DEFAULT_SVG_BOTTOM = 100;
const MIN_LABEL_VERTICAL_SPACE_PX = 60;
const pc = (r: number, angle: number) => {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: Math.cos(rad) * r, y: Math.sin(rad) * r };
};

const COLORS: Record<string, string> = { OVERDUE: '#d00', UPCOMING: '#fa0', ONTRACK: '#0a5' };

const makeEnrollment = (name: string, deadline = '2099-12-31T00:00:00.000Z') => ({
  id: `en-${name}`,
  learningObject: {
    id: `lo-${name}`,
    loType: 'course',
    imageUrl: 'https://example.com/i.png',
    localizedMetadata: [{ name }],
  },
  loInstance: { id: 'i1' },
  completionDeadline: deadline,
  enrollmentSource: 'SELF_ENROLLED',
  progressPercent: 10,
});

const makeSlice = (name: string, count: number): any => ({
  name,
  count,
  enrollmentList: {
    learningObjectInstanceEnrollmentList: count > 0 ? [makeEnrollment(`${name} Course`)] : [],
  },
  donutStyles: {
    color: COLORS[name],
    pathData: '',
    lineStart: { x: 0, y: 0 },
    lineEnd: { x: 0, y: 0 },
    annotationPosition: { x: 0, y: 0 },
    isLeftSlice: false,
    tranformDirection: { x: 0, y: 0 },
    slantingLineStart: { x: 0, y: 0 },
    slantingLineEnd: { x: 0, y: 0 },
  },
});

const widget: any = { id: 'compliance-widget-1', attributes: { heading: 'Compliance' } };

interface SetupOpts {
  counts?: [number, number, number];
  noOfCards?: number;
  isCustomPage?: boolean;
  reload?: boolean;
  allEnrollments?: any[];
  labels?: Record<string, string>;
  complianceData?: any;
}

const setup = (opts: SetupOpts = {}) => {
  const [o, u, t] = opts.counts || [36, 72, 252];
  const complianceData = opts.complianceData || {
    OVERDUE: makeSlice('OVERDUE', o),
    UPCOMING: makeSlice('UPCOMING', u),
    ONTRACK: makeSlice('ONTRACK', t),
  };
  const noOfCards = opts.noOfCards || 1;
  mockState.isCustomPage = !!opts.isCustomPage;
  mockState.labels = {
    'cpw.donut.overdue': 'Overdue',
    'cpw.donut.upcoming': 'Upcoming',
    'cpw.donut.ontrack': 'On Track',
    ...(opts.labels || {}),
  };
  const cpCatagorySelected = { current: 'ALL' };
  const reloadDonutForNewCategory = { current: !!opts.reload };
  (useCompliance as jest.Mock).mockReturnValue({
    isEnrollmentsOverLimit: 'false',
    getDeadlineCategory: () => 'UPCOMING',
    complianceData,
    COMPLIANCE_VIEWS: { COMPLIANCE: 'COMPLIANCE', SESSIONS: 'SESSIONS' },
    COMPLIANCE_COLORS: COLORS,
    allEnrollmentsData: {
      count: 1,
      enrollmentList: {
        learningObjectInstanceEnrollmentList: opts.allEnrollments || [makeEnrollment('All Course')],
      },
    },
    complianceLabelValueDetails: { values: [] },
    isLoading: false,
    fetchingData: false,
    getSelectedCategoryData: (name: string) => complianceData[name],
    cpCatagorySelected,
    handleScroll: jest.fn(),
    handleComplianceLabelValueChange: jest.fn(),
    selectedComplianceValueId: { current: '' },
    reloadDonutForNewCategory,
    totalEnrollmentCount: 360,
    showInstanceName: () => false,
  });
  (useWidgetLayout as jest.Mock).mockReturnValue({
    containerWidth: 600,
    noOfCards,
    sectionRef: { current: null },
    singleCardWidth: 400,
    widgetId: 'widget-123',
  });
  (useUserContext as jest.Mock).mockReturnValue({
    user: { account: { showComplianceLabel: false, complianceLabelDefaultValueId: '' } },
  });
  (useWidgetInspectMode as jest.Mock).mockReturnValue({
    isHovered: false,
    widgetContainerWidth: 1,
    widgetContainerHeight: 1,
    changeHoverState: jest.fn(),
  });
  const view = render(
    <IntlProvider locale="en" messages={{}}>
      <ALMCompliance widget={widget} />
    </IntlProvider>
  );
  act(() => {
    jest.advanceTimersByTime(300);
  });
  return { ...view, complianceData, cpCatagorySelected, reloadDonutForNewCategory };
};

const n = (el: Element | null, attr: string) => Number(el!.getAttribute(attr));

const readSlice = (container: HTMLElement, name: string) => {
  const g = container.querySelector(`[data-automationid="prime-compliance-${name}"]`);
  if (!g) return null;
  const lines = g.querySelectorAll('line');
  const circle = g.querySelector('circle');
  const countTspan = g.querySelector('text tspan');
  const labelBox = g.querySelector('foreignObject');
  const path = g.querySelector('path');
  return {
    slant: {
      x1: n(lines[0], 'x1'),
      y1: n(lines[0], 'y1'),
      x2: n(lines[0], 'x2'),
      y2: n(lines[0], 'y2'),
    },
    line: {
      x1: n(lines[1], 'x1'),
      y1: n(lines[1], 'y1'),
      x2: n(lines[1], 'x2'),
      y2: n(lines[1], 'y2'),
    },
    circle: { cx: n(circle, 'cx'), cy: n(circle, 'cy'), fill: circle!.getAttribute('fill') },
    anchor: g.querySelector('text')!.getAttribute('text-anchor'),
    countText: countTspan!.textContent,
    labelText: labelBox!.querySelector('span')!.textContent,
    textPos: { x: n(countTspan, 'x'), y: n(countTspan, 'y') },
    labelPos: {
      x: n(labelBox, 'x'),
      y: n(labelBox, 'y'),
      width: n(labelBox, 'width'),
      height: n(labelBox, 'height'),
    },
    pathD: path!.getAttribute('d'),
    pathFill: path!.getAttribute('fill'),
    pathName: path!.getAttribute('data-name'),
  };
};

const expectedPath = (start: number, end: number) => {
  const so = pc(OUTER, start);
  const eo = pc(OUTER, end);
  const si = pc(INNER, start);
  const ei = pc(INNER, end);
  const large = end - start <= 180 ? '0' : '1';
  return (
    `M ${so.x} ${so.y}` +
    `A ${OUTER} ${OUTER} 0 ${large} 1 ${eo.x} ${eo.y}` +
    `L ${ei.x} ${ei.y}` +
    `A ${INNER} ${INNER} 0 ${large} 0 ${si.x} ${si.y}` +
    'Z'
  );
};

const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);
const closePt = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  close(a.x, b.x);
  close(a.y, b.y);
};

const expectAnnotation = (
  s: NonNullable<ReturnType<typeof readSlice>>,
  mid: number,
  lineLength: number,
  left: boolean
) => {
  const start = pc(OUTER, mid);
  const endX = left ? start.x - lineLength : start.x + lineLength;
  const textX = left ? endX - 6 : endX + 6;
  closePt({ x: s.line.x1, y: s.line.y1 }, start);
  closePt({ x: s.line.x2, y: s.line.y2 }, { x: endX, y: start.y });
  closePt({ x: s.circle.cx, y: s.circle.cy }, { x: endX, y: start.y });
  closePt(s.textPos, { x: textX, y: start.y + 3.5 });
  close(left ? s.labelPos.x + s.labelPos.width : s.labelPos.x, textX);
  if (s.textPos.y + 1 > DEFAULT_SVG_BOTTOM - MIN_LABEL_VERTICAL_SPACE_PX) {
    close(s.labelPos.y, -100);
    close(s.labelPos.y + s.labelPos.height, s.textPos.y - 10);
  } else {
    close(s.labelPos.y, s.textPos.y + 1);
  }
  expect(s.anchor).toBe(left ? 'end' : 'start');
};

// Fake timers loop forever on setInterval(fn, 0) (showDetailView) while time advances; use 1ms instead.
const useFakeTimersWithSafeZeroIntervals = () => {
  jest.useFakeTimers();
  const fakeSetInterval = global.setInterval;
  jest
    .spyOn(global, 'setInterval')
    .mockImplementation(((fn: any, ms?: number, ...args: any[]) =>
      (fakeSetInterval as any)(fn, ms === 0 ? 1 : ms, ...args)) as any);
};

const unmountAndFlushEffects = () => {
  cleanup();
  act(() => {
    jest.advanceTimersByTime(50);
  });
  (global.setInterval as any).mockRestore?.();
  jest.useRealTimers();
};

describe('ALMCompliance donut rendering and geometry', () => {
  beforeEach(() => {
    useFakeTimersWithSafeZeroIntervals();
  });
  afterEach(() => {
    unmountAndFlushEffects();
  });

  describe('renderComplianceDonut svg shell', () => {
    it('renderComplianceDonut_noncustomPage_rendersSvgWithTotalAndCenteredOnHalfCardWidth', () => {
      const { container } = setup();
      const svg = container.querySelector('svg#by-due')!;
      expect(svg.getAttribute('height')).toBe('200');
      expect(svg.getAttribute('width')).toBe('100%');
      expect(svg.getAttribute('aria-label')).toBe('cpw.donut.aria.label');
      expect(container.querySelector('svg#by-due > g')!.getAttribute('transform')).toBe('translate(200,100)');
      const totals = svg.querySelectorAll('text[class*="donutText"] tspan');
      expect(totals[0].textContent).toBe('cpw.donut.total');
      expect(totals[1].textContent).toBe('360');
    });

    it('renderComplianceDonut_customPageSingleCard_centersOnHalfContainerWidth', () => {
      const { container } = setup({ isCustomPage: true, noOfCards: 1 });
      expect(container.querySelector('svg#by-due > g')!.getAttribute('transform')).toBe(
        'translate(300,100)'
      );
    });

    it('renderComplianceDonut_customPageDoubleCard_centersOnHalfSingleCardWidth', () => {
      const { container } = setup({ isCustomPage: true, noOfCards: 2 });
      expect(container.querySelector('svg#by-due > g')!.getAttribute('transform')).toBe(
        'translate(200,100)'
      );
    });

    it('renderComplianceDonut_allCountsZero_rendersEmptyDonutRingAndNoSlices', () => {
      const { container } = setup({ counts: [0, 0, 0] });
      const ring = container.querySelector('svg#by-due path')!;
      expect(ring.getAttribute('class')).toBe('emptyDonut');
      expect(ring.getAttribute('d')).toBe('M 50 0 A 50 50 0 1 1 -50 0 A 50 50 0 1 1 50 0');
      expect(container.querySelectorAll('[data-automationid^="prime-compliance-"]')).toHaveLength(0);
    });

    it('renderComplianceDonut_sliceHasCountButNoEnrollments_donutNotRendered', () => {
      const complianceData = {
        OVERDUE: makeSlice('OVERDUE', 5),
        UPCOMING: makeSlice('UPCOMING', 5),
        ONTRACK: makeSlice('ONTRACK', 5),
      };
      complianceData.UPCOMING.enrollmentList.learningObjectInstanceEnrollmentList = [];
      const { container } = setup({ complianceData });
      expect(container.querySelector('svg#by-due')).toBeNull();
    });

    it('renderComplianceDonut_zeroCountSlice_notRenderedButOthersAre', () => {
      const { container } = setup({ counts: [120, 0, 240] });
      expect(readSlice(container, 'UPCOMING')).toBeNull();
      expect(readSlice(container, 'OVERDUE')!.pathName).toBe('OVERDUE');
      expect(readSlice(container, 'ONTRACK')!.pathName).toBe('ONTRACK');
    });
  });

  describe('addDonutSvgPath slice paths', () => {
    it('addDonutSvgPath_threeSlices_buildsExactArcPathsWithLargeArcFlagOnlyForBigSlice', () => {
      const { container } = setup({ counts: [36, 72, 252] });
      const overdue = readSlice(container, 'OVERDUE')!;
      const upcoming = readSlice(container, 'UPCOMING')!;
      const ontrack = readSlice(container, 'ONTRACK')!;
      expect(overdue.pathD).toBe(expectedPath(0, 36));
      expect(upcoming.pathD).toBe(expectedPath(36, 108));
      expect(ontrack.pathD).toBe(expectedPath(108, 360));
      expect(overdue.pathD).toContain('A 50 50 0 0 1 ');
      expect(overdue.pathD).toContain('A 30 30 0 0 0 ');
      expect(ontrack.pathD).toContain('A 50 50 0 1 1 ');
      expect(ontrack.pathD).toContain('A 30 30 0 1 0 ');
      expect(overdue.pathD).toMatch(/^M 3\.06\d*e-15 -50A 50 50 0 0 1 29\.38\d* -40\.45\d*L 17\.63\d* -24\.27\d*A 30 30 0 0 0 1\.83\d*e-15 -30Z$/);
      expect(overdue.pathFill).toBe('#d00');
      expect(upcoming.pathFill).toBe('#fa0');
      expect(ontrack.pathFill).toBe('#0a5');
    });

    it('addDonutSvgPath_sliceSpanningExactly180_usesSmallArcFlag', () => {
      const { container } = setup({ counts: [180, 180, 0] });
      expect(readSlice(container, 'OVERDUE')!.pathD).toBe(expectedPath(0, 180));
      expect(readSlice(container, 'OVERDUE')!.pathD).toContain('A 50 50 0 0 1 ');
      expect(readSlice(container, 'UPCOMING')!.pathD).toBe(expectedPath(180, 360));
    });

    it('addDonutSvgPath_singleSliceOwnsEverything_usesFullDonutPathWithMidAngle90', () => {
      const { container, complianceData } = setup({ counts: [0, 0, 10] });
      const ontrack = readSlice(container, 'ONTRACK')!;
      expect(ontrack.pathD).toBe('M 50 0 A 50 50 0 1 1 -50 0 A 50 50 0 1 1 50 0');
      expectAnnotation(ontrack, 90, 20, false);
      closePt(complianceData.ONTRACK.donutStyles.tranformDirection, pc(5, 90));
    });

    it('addDonutSvgPath_zeroCountSlice_getsEmptyPathDataAndAnglesSkipIt', () => {
      const { container, complianceData } = setup({ counts: [120, 0, 240] });
      expect(complianceData.UPCOMING.donutStyles.pathData).toBe('');
      expect(readSlice(container, 'ONTRACK')!.pathD).toBe(expectedPath(120, 360));
    });

    it('addDonutSvgPath_slices_storeTransformDirectionAsFivePxAtMidAngle', () => {
      const { complianceData } = setup({ counts: [36, 72, 252] });
      closePt(complianceData.OVERDUE.donutStyles.tranformDirection, pc(5, 18));
      closePt(complianceData.UPCOMING.donutStyles.tranformDirection, pc(5, 72));
      closePt(complianceData.ONTRACK.donutStyles.tranformDirection, pc(5, 234));
    });
  });

  describe('addDonutSvgPath annotations', () => {
    it('addDonutSvgPath_nonOverlappingSlices_placeLegendLinesCirclesAndTextByAngle', () => {
      const { container, complianceData } = setup({ counts: [36, 72, 252] });
      const overdue = readSlice(container, 'OVERDUE')!;
      const upcoming = readSlice(container, 'UPCOMING')!;
      const ontrack = readSlice(container, 'ONTRACK')!;
      expectAnnotation(overdue, 18, 40, false);
      expectAnnotation(upcoming, 72, 20, false);
      expectAnnotation(ontrack, 234, 20, true);
      expect(overdue.countText).toBe('36');
      expect(overdue.labelText).toBe('Overdue');
      expect(ontrack.labelText).toBe('On Track');
      expect(overdue.circle.fill).toBe('#d00');
      expect(complianceData.OVERDUE.donutStyles.isLeftSlice).toBe(false);
      expect(complianceData.ONTRACK.donutStyles.isLeftSlice).toBe(true);
      expect(overdue.slant).toEqual({ x1: 0, y1: 0, x2: 0, y2: 0 });
    });

    it('addDonutSvgPath_upcomingOverlapsOverdue_movesOverdueAnnotationLeftAboveSlantingLine', () => {
      const { container, complianceData } = setup({ counts: [18, 36, 306] });
      const overdue = readSlice(container, 'OVERDUE')!;
      const upcoming = readSlice(container, 'UPCOMING')!;
      const ontrack = readSlice(container, 'ONTRACK')!;

      const l0 = pc(OUTER, 9);
      const slantEnd = { x: l0.x, y: l0.y - 8 };
      closePt({ x: overdue.slant.x1, y: overdue.slant.y1 }, l0);
      closePt({ x: overdue.slant.x2, y: overdue.slant.y2 }, slantEnd);
      closePt({ x: overdue.line.x1, y: overdue.line.y1 }, slantEnd);
      closePt({ x: overdue.line.x2, y: overdue.line.y2 }, { x: slantEnd.x - 50, y: slantEnd.y });
      closePt(
        { x: overdue.circle.cx, y: overdue.circle.cy },
        { x: slantEnd.x - 50, y: slantEnd.y }
      );
      closePt(overdue.textPos, { x: slantEnd.x - 50 - 6, y: slantEnd.y + 3.5 });
      expect(overdue.anchor).toBe('end');
      expect(complianceData.OVERDUE.donutStyles.isLeftSlice).toBe(true);

      expectAnnotation(upcoming, 36, 20, false);
      expect(upcoming.slant).toEqual({ x1: 0, y1: 0, x2: 0, y2: 0 });
      expectAnnotation(ontrack, 207, 40, true);
    });

    it('addDonutSvgPath_ontrackOverlapsPrevious_drawsSlantingLineAboveOuterEdgeAndPlacesTextRight', () => {
      const { container, complianceData } = setup({ counts: [306, 18, 36] });
      const overdue = readSlice(container, 'OVERDUE')!;
      const upcoming = readSlice(container, 'UPCOMING')!;
      const ontrack = readSlice(container, 'ONTRACK')!;
      expectAnnotation(overdue, 153, 40, false);
      expectAnnotation(upcoming, 315, 20, true);

      const edge = pc(OUTER, 342);
      const slantEnd = { x: edge.x, y: edge.y - 8 };
      closePt({ x: ontrack.slant.x1, y: ontrack.slant.y1 }, edge);
      closePt({ x: ontrack.slant.x2, y: ontrack.slant.y2 }, slantEnd);
      closePt({ x: ontrack.line.x1, y: ontrack.line.y1 }, slantEnd);
      closePt({ x: ontrack.line.x2, y: ontrack.line.y2 }, { x: slantEnd.x + 40, y: slantEnd.y });
      closePt(ontrack.textPos, { x: slantEnd.x + 40 + 6, y: slantEnd.y + 3.5 });
      expect(ontrack.anchor).toBe('start');
      expect(complianceData.ONTRACK.donutStyles.isLeftSlice).toBe(false);
    });

    it('addDonutSvgPath_midAnglesFarApart_noOverlapAdjustment', () => {
      const { container } = setup({ counts: [60, 60, 240] });
      expect(readSlice(container, 'OVERDUE')!.slant).toEqual({ x1: 0, y1: 0, x2: 0, y2: 0 });
    });

    it('addDonutSvgPath_midAngleExactly30AndExactly210_useDefaultLineLength', () => {
      const { container } = setup({ counts: [60, 0, 300] });
      expectAnnotation(readSlice(container, 'OVERDUE')!, 30, 20, false);
      expectAnnotation(readSlice(container, 'ONTRACK')!, 210, 20, true);
    });

    it('addDonutSvgPath_midAngleExactly150AndExactly330_useDefaultLineLength', () => {
      const { container } = setup({ counts: [300, 0, 60] });
      expectAnnotation(readSlice(container, 'OVERDUE')!, 150, 20, false);
      expectAnnotation(readSlice(container, 'ONTRACK')!, 330, 20, true);
    });

    it('addDonutSvgPath_midAngleExactly180_isRightSideWithLongLine', () => {
      const { container } = setup({ counts: [120, 120, 120] });
      expectAnnotation(readSlice(container, 'OVERDUE')!, 60, 20, false);
      expectAnnotation(readSlice(container, 'UPCOMING')!, 180, 40, false);
      expectAnnotation(readSlice(container, 'ONTRACK')!, 300, 20, true);
    });

    it('addDonutSvgPath_midAngleGapExactly30_countsAsOverlapping', () => {
      const { container } = setup({ counts: [20, 40, 300] });
      const overdue = readSlice(container, 'OVERDUE')!;
      const l0 = pc(OUTER, 10);
      closePt({ x: overdue.slant.x2, y: overdue.slant.y2 }, { x: l0.x, y: l0.y - 8 });
      expect(overdue.anchor).toBe('end');
    });

    it('addDonutSvgPath_midAngleGapOf31_isNotOverlapping', () => {
      const { container } = setup({ counts: [20, 42, 298] });
      const overdue = readSlice(container, 'OVERDUE')!;
      expect(overdue.slant).toEqual({ x1: 0, y1: 0, x2: 0, y2: 0 });
      expect(overdue.anchor).toBe('start');
      expectAnnotation(readSlice(container, 'UPCOMING')!, 41, 20, false);
    });

    it('addDonutSvgPath_longAnnotationLabel_keepsConstantLineLength', () => {
      // Long translations must not shrink the connector — shrinking pulled
      // German/Russian annotations onto the donut circle (PAPI-34323).
      const { container } = setup({
        counts: [100, 0, 260],
        labels: { 'cpw.donut.overdue': 'Overdue!!', 'cpw.donut.ontrack': 'On Track items' },
      });
      expectAnnotation(readSlice(container, 'OVERDUE')!, 50, 20, false);
      expectAnnotation(readSlice(container, 'ONTRACK')!, 230, 20, true);
    });
  });

  describe('donut recompute policy', () => {
    it('renderComplianceView_pathsAlreadyComputedAndNoReload_doesNotRecompute', () => {
      const { container, complianceData } = setup({ counts: [36, 72, 252], noOfCards: 2 });
      const before = readSlice(container, 'OVERDUE')!.pathD;
      complianceData.OVERDUE.count = 72;
      fireEvent.click(container.querySelector('[data-automationid="ALL-button"]')!);
      expect(readSlice(container, 'OVERDUE')!.pathD).toBe(before);
    });

    it('renderComplianceView_reloadDonutForNewCategory_recomputesPathsFromCurrentCounts', () => {
      const { container, complianceData, reloadDonutForNewCategory } = setup({
        counts: [36, 72, 252],
        noOfCards: 2,
      });
      complianceData.OVERDUE.count = 72;
      complianceData.UPCOMING.count = 72;
      complianceData.ONTRACK.count = 216;
      reloadDonutForNewCategory.current = true;
      fireEvent.click(container.querySelector('[data-automationid="ALL-button"]')!);
      expect(complianceData.OVERDUE.donutStyles.pathData).toBe(expectedPath(0, 72));
      fireEvent.click(container.querySelector('[data-automationid="ALL-button"]')!);
      expect(readSlice(container, 'OVERDUE')!.pathD).toBe(expectedPath(0, 72));
      expect(readSlice(container, 'UPCOMING')!.pathD).toBe(expectedPath(72, 144));
      expect(readSlice(container, 'ONTRACK')!.pathD).toBe(expectedPath(144, 360));
    });

    it('renderComplianceView_reloadWhenSliceCountDropsToZero_clearsThatSlicePath', () => {
      const { container, complianceData, reloadDonutForNewCategory } = setup({
        counts: [36, 72, 252],
        noOfCards: 2,
      });
      expect(complianceData.UPCOMING.donutStyles.pathData).not.toBe('');
      complianceData.UPCOMING.count = 0;
      reloadDonutForNewCategory.current = true;
      fireEvent.click(container.querySelector('[data-automationid="ALL-button"]')!);
      expect(complianceData.UPCOMING.donutStyles.pathData).toBe('');
    });

    it('renderComplianceView_someSlicePathEmpty_computesPathsOnFirstRender', () => {
      const { complianceData } = setup({ counts: [36, 72, 252] });
      expect(complianceData.OVERDUE.donutStyles.pathData).toBe(expectedPath(0, 36));
    });
  });

  describe('slice click', () => {
    it('sliceClick_singleView_switchesToSessionsListForThatCategory', () => {
      const { container, cpCatagorySelected } = setup({ noOfCards: 1 });
      fireEvent.click(container.querySelector('[data-automationid="prime-compliance-UPCOMING"]')!);
      expect(cpCatagorySelected.current).toBe('UPCOMING');
      expect(container.querySelector('[data-automationid="compliance-donut-container"]')).toBeNull();
      expect(container.querySelector('[data-automationid="category-count"]')!.textContent).toBe(
        'cpw.upcoming.message:{"count":72}'
      );
      expect(screen.getByText('UPCOMING Course')).toBeInTheDocument();
      expect(screen.queryByText('OVERDUE Course')).toBeNull();
    });

    it('sliceClick_doubleView_keepsDonutAndShowsCategoryListBeside', () => {
      const { container, cpCatagorySelected } = setup({ noOfCards: 2 });
      fireEvent.click(container.querySelector('[data-automationid="prime-compliance-OVERDUE"]')!);
      expect(cpCatagorySelected.current).toBe('OVERDUE');
      expect(container.querySelector('[data-automationid="compliance-donut-container"]')).not.toBeNull();
      expect(container.querySelector('[data-automationid="category-count"]')!.textContent).toBe(
        'cpw.overdue.message:{"count":36}'
      );
      expect(screen.getByText('OVERDUE Course')).toBeInTheDocument();
    });
  });

  describe('overdue ordering of the detail list', () => {
    const mixed = () => [
      makeEnrollment('Future A', '2098-01-01T00:00:00.000Z'),
      makeEnrollment('Past Old', '2001-01-01T00:00:00.000Z'),
      makeEnrollment('Past Recent', '2020-01-01T00:00:00.000Z'),
      makeEnrollment('Future B', '2097-01-01T00:00:00.000Z'),
    ];
    const titles = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('li button')).map(b => b.getAttribute('title'));

    it('overdueCategory_listIsSortedLikeAllDeadlines', () => {
      const complianceData = {
        OVERDUE: makeSlice('OVERDUE', 36),
        UPCOMING: makeSlice('UPCOMING', 72),
        ONTRACK: makeSlice('ONTRACK', 252),
      };
      complianceData.OVERDUE.enrollmentList.learningObjectInstanceEnrollmentList = mixed();
      const { container } = setup({ noOfCards: 2, complianceData });
      fireEvent.click(container.querySelector('[data-automationid="OVERDUE-button"]')!);
      expect(titles(container)).toEqual(['Past Recent', 'Past Old', 'Future A', 'Future B']);
    });

    it('upcomingCategory_listKeepsOriginalOrder', () => {
      const complianceData = {
        OVERDUE: makeSlice('OVERDUE', 36),
        UPCOMING: makeSlice('UPCOMING', 72),
        ONTRACK: makeSlice('ONTRACK', 252),
      };
      complianceData.UPCOMING.enrollmentList.learningObjectInstanceEnrollmentList = mixed();
      const { container } = setup({ noOfCards: 2, complianceData });
      fireEvent.click(container.querySelector('[data-automationid="UPCOMING-button"]')!);
      expect(titles(container)).toEqual(['Future A', 'Past Old', 'Past Recent', 'Future B']);
    });

    it('allDeadlinesWithNoEnrollments_showsEmptyDetailMessage', () => {
      const { container } = setup({ noOfCards: 2, allEnrollments: [] });
      expect(
        container.querySelector('[data-automationid="compliance-empty-state"]')!.textContent
      ).toBe('cpw.empty.detail.message');
      expect(container.querySelectorAll('li')).toHaveLength(0);
    });

    it('allDeadlines_listSortsPastDueMostRecentFirstThenFutureInOriginalOrder', () => {
      const { container } = setup({
        noOfCards: 2,
        allEnrollments: [
          makeEnrollment('Future A', '2098-01-01T00:00:00.000Z'),
          makeEnrollment('Past Old', '2001-01-01T00:00:00.000Z'),
          makeEnrollment('Past Recent', '2020-01-01T00:00:00.000Z'),
          makeEnrollment('Future B', '2097-01-01T00:00:00.000Z'),
        ],
      });
      const names = Array.from(container.querySelectorAll('li button')).map(b =>
        b.getAttribute('title')
      );
      expect(names).toEqual(['Past Recent', 'Past Old', 'Future A', 'Future B']);
    });
  });
});

describe('ALMCompliance keyboard navigation', () => {
  beforeEach(() => {
    useFakeTimersWithSafeZeroIntervals();
    widget.attributes.heading = 'Compliance';
  });
  afterEach(() => {
    unmountAndFlushEffects();
    document.body.innerHTML = '';
  });

  const key = (k: string, init: KeyboardEventInit = {}) => {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    act(() => {
      document.dispatchEvent(ev);
    });
    act(() => {
      jest.advanceTimersByTime(50);
    });
    return ev;
  };
  const links = (container: HTMLElement) =>
    Array.from(container.querySelectorAll('#widget-123 .detailContainer .trainingLink'));

  it('mount_overridesWidgetHeadingWithSkipToComplianceLabel', () => {
    setup();
    expect(widget.attributes.heading).toBe('text.skipToCompliance');
  });

  it('unmount_removesTheDocumentKeydownListenerItAdded', () => {
    const add = jest.spyOn(document, 'addEventListener');
    const remove = jest.spyOn(document, 'removeEventListener');
    const { unmount } = setup();
    const added = add.mock.calls.filter(c => c[0] === 'keydown').map(c => c[1]);
    expect(added).toHaveLength(1);
    unmount();
    act(() => {
      jest.advanceTimersByTime(50);
    });
    expect(remove.mock.calls.filter(c => c[0] === 'keydown').map(c => c[1])).toEqual(added);
    add.mockRestore();
    remove.mockRestore();
  });

  it('showDetailView_afterCategoryClick_focusesFirstDetailLinkAndMakesLinksTabbable', () => {
    const { container } = setup({ noOfCards: 2 });
    const all = container.querySelector('[data-automationid="ALL-button"]') as HTMLElement;
    fireEvent.click(all);
    act(() => {
      jest.advanceTimersByTime(50);
    });
    expect(all.getAttribute('aria-pressed')).toBe('true');
    expect(all.getAttribute('tabindex')).toBe('0');
    const ls = links(container);
    expect(ls.length).toBeGreaterThan(1);
    ls.forEach(l => expect(l.getAttribute('tabindex')).toBe('0'));
    expect(document.activeElement).toBe(ls[0]);
  });

  it('escape_doubleView_makesDetailLinksUntabbableAndRefocusesLastCategoryButton', () => {
    const { container } = setup({ noOfCards: 2 });
    const all = container.querySelector('[data-automationid="ALL-button"]') as HTMLElement;
    fireEvent.click(all);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    expect(document.activeElement).not.toBe(all);
    key('Escape');
    links(container).forEach(l => expect(l.getAttribute('tabindex')).toBe('-1'));
    expect(document.activeElement).toBe(all);
    expect(all.getAttribute('aria-pressed')).toBe('false');
    expect(container.querySelector('[data-automationid="enrollments-detail-card"]')).not.toBeNull();
  });

  it('escape_singleView_returnsFromSessionsListToDonutAndDoesNotTouchTabIndex', () => {
    const { container } = setup({ noOfCards: 1 });
    const overdueBtn = container.querySelector('[data-automationid="OVERDUE-button"]');
    fireEvent.click(overdueBtn!);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    expect(container.querySelector('[data-automationid="enrollments-detail-card"]')).not.toBeNull();
    const tabIndexesBefore = links(container).map(l => l.getAttribute('tabindex'));
    key('Escape');
    expect(container.querySelector('[data-automationid="enrollments-detail-card"]')).toBeNull();
    expect(container.querySelector('[data-automationid="compliance-donut-container"]')).not.toBeNull();
    expect(tabIndexesBefore).toEqual(tabIndexesBefore.map(() => '0'));
  });

  it('backButton_singleView_returnsToDonutAndRefocusesOriginatingCategoryButton', () => {
    const { container } = setup({ noOfCards: 1 });
    fireEvent.click(container.querySelector('[data-automationid="OVERDUE-button"]')!);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    fireEvent.click(container.querySelector('[data-automationid="detail-card-backButton"]')!);
    act(() => {
      jest.advanceTimersByTime(50);
    });
    const overdueBtn = container.querySelector('[data-automationid="OVERDUE-button"]')!;
    expect(container.querySelector('[data-automationid="enrollments-detail-card"]')).toBeNull();
    expect(document.activeElement).toBe(overdueBtn);
    expect(overdueBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('enterOnBackLink_refocusesLastCategoryButton', () => {
    const { container } = setup({ noOfCards: 2 });
    const all = container.querySelector('[data-automationid="ALL-button"]') as HTMLElement;
    fireEvent.click(all);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    const loLink = document.createElement('button');
    loLink.className = 'loLink';
    document.body.appendChild(loLink);
    loLink.focus();
    key('Enter');
    expect(document.activeElement).toBe(all);
    expect(all.getAttribute('aria-pressed')).toBe('false');
  });

  it('enterOnOtherElement_doesNotMoveFocus', () => {
    const { container } = setup({ noOfCards: 2 });
    const all = container.querySelector('[data-automationid="ALL-button"]') as HTMLElement;
    fireEvent.click(all);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    const other = document.createElement('button');
    other.className = 'somethingElse';
    document.body.appendChild(other);
    other.focus();
    key('Enter');
    expect(document.activeElement).toBe(other);
  });

  it('shiftTab_onFirstDetailLink_wrapsFocusToLastLinkAndStopsEvent', () => {
    const { container } = setup({ noOfCards: 2 });
    fireEvent.click(container.querySelector('[data-automationid="ALL-button"]')!);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    const ls = links(container);
    (ls[0] as HTMLElement).focus();
    expect(document.activeElement).toBe(ls[0]);
    const windowSpy = jest.fn();
    window.addEventListener('keydown', windowSpy);
    const ev = key('Tab', { shiftKey: true });
    window.removeEventListener('keydown', windowSpy);
    expect(ev.defaultPrevented).toBe(true);
    expect(windowSpy).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(ls[ls.length - 1]);
    expect(ls[ls.length - 1]).not.toBe(ls[0]);
  });

  it('shiftTab_onNonFirstLink_isLeftAlone', () => {
    const { container } = setup({ noOfCards: 2 });
    fireEvent.click(container.querySelector('[data-automationid="ALL-button"]')!);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    const ls = links(container);
    (ls[1] as HTMLElement).focus();
    const windowSpy = jest.fn();
    window.addEventListener('keydown', windowSpy);
    const ev = key('Tab', { shiftKey: true });
    window.removeEventListener('keydown', windowSpy);
    expect(ev.defaultPrevented).toBe(false);
    expect(windowSpy).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(ls[1]);
  });

  it('tabWithoutShift_onFirstLink_isLeftAlone', () => {
    const { container } = setup({ noOfCards: 2 });
    fireEvent.click(container.querySelector('[data-automationid="ALL-button"]')!);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    const ls = links(container);
    (ls[0] as HTMLElement).focus();
    const ev = key('Tab');
    expect(ev.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(ls[0]);
  });

  it('shiftWithNonTabKey_onFirstLink_isLeftAlone', () => {
    const { container } = setup({ noOfCards: 2 });
    fireEvent.click(container.querySelector('[data-automationid="ALL-button"]')!);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    const ls = links(container);
    (ls[0] as HTMLElement).focus();
    const ev = key('a', { shiftKey: true });
    expect(ev.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(ls[0]);
  });

  it('escapeAndEnter_beforeAnyCategoryWasChosen_doNotThrow', () => {
    setup({ noOfCards: 2 });
    const loLink = document.createElement('button');
    loLink.className = 'loLink';
    document.body.appendChild(loLink);
    loLink.focus();
    expect(() => {
      key('Escape');
      key('Enter');
    }).not.toThrow();
  });

  it('enterOnBackLink_whenLastCategoryButtonIsGone_doesNotThrowAndKeepsSessionsView', () => {
    const { container } = setup({ noOfCards: 1 });
    fireEvent.click(container.querySelector('[data-automationid="OVERDUE-button"]')!);
    act(() => {
      jest.advanceTimersByTime(150);
    });
    (container.querySelector('[data-automationid="detail-card-backButton"]') as HTMLElement).focus();
    expect(() => key('Enter')).not.toThrow();
    expect(container.querySelector('[data-automationid="enrollments-detail-card"]')).not.toBeNull();
  });

  it('shiftTab_noFocusedElementMatchingFirstLink_isLeftAlone', () => {
    const { container } = setup({ noOfCards: 2 });
    (document.activeElement as HTMLElement)?.blur();
    const ev = key('Tab', { shiftKey: true });
    expect(ev.defaultPrevented).toBe(false);
    expect(links(container).length).toBeGreaterThan(0);
  });
});
