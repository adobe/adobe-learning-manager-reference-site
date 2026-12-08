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
const mockRenderWidget = jest.fn();
const mockWidgets = { w1: { id: 'widget-1' }, w2: { id: 'widget-2' } };

jest.mock('@contextProviders/ALMCustomPageProvider', () => ({
  useCustomPageContextProvider: () => ({
    pageConfig: { widgets: mockWidgets },
    renderWidget: (...args: any[]) => mockRenderWidget(...args),
  }),
}));

import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import ALMLayout from '@components/CustomPages/ALMLayout/ALMLayout';

const leaf = (id: string, colSpan: number, widgetId: string): any => ({ id, colSpan, widgetId });
const row = (id: string, columns: any[], isFullStretchRow = false): any => ({
  id,
  columns,
  isFullStretchRow,
});

describe('ALMLayout', () => {
  beforeEach(() => {
    mockRenderWidget.mockReset();
    mockRenderWidget.mockImplementation((column: any) => (
      <span data-testid={`widget-${column.id}`}>{column.widgetId}</span>
    ));
  });

  it('render_falsyLayout_rendersNothing', () => {
    const { container } = render(<ALMLayout layout={undefined as any} />);

    expect(container.innerHTML).toBe('');
    expect(mockRenderWidget).not.toHaveBeenCalled();
  });

  it('render_emptyLayout_rendersContainerWithNoRows', () => {
    const { container } = render(<ALMLayout layout={[]} />);

    const section = container.querySelector('section') as HTMLElement;
    expect(section.className).toBe('almLayoutContainer');
    expect(section.children).toHaveLength(0);
  });

  it('render_topLevelRows_getIndexedIdsInOrder', () => {
    const { container } = render(
      <ALMLayout
        layout={[
          row('r-a', [leaf('c1', 12, 'w1')]),
          row('r-b', [leaf('c2', 12, 'w2')]),
        ]}
      />
    );

    const rows = Array.from(container.querySelectorAll('section > div'));
    expect(rows.map(r => r.id)).toEqual(['row-0', 'row-1']);
    expect(rows[0].textContent).toBe('w1');
    expect(rows[1].textContent).toBe('w2');
  });

  it('render_fullStretchRow_addsFullWidthClassOnlyToThatRow', () => {
    const { container } = render(
      <ALMLayout
        layout={[
          row('r-a', [leaf('c1', 12, 'w1')], true),
          row('r-b', [leaf('c2', 12, 'w2')], false),
        ]}
      />
    );

    const rows = Array.from(container.querySelectorAll('section > div'));
    expect(rows[0].className).toBe('almLayoutRow almLayoutRowFullWidth');
    expect(rows[1].className.trim()).toBe('almLayoutRow');
  });

  it('render_columns_getColSpanClassAndRenderInOrder', () => {
    const { container } = render(
      <ALMLayout layout={[row('r', [leaf('c1', 4, 'w1'), leaf('c2', 8, 'w2')])]} />
    );

    const cols = Array.from(container.querySelectorAll('section > div > div'));
    expect(cols.map(c => c.className)).toEqual([
      'almLayoutColumn almLayoutColumn4',
      'almLayoutColumn almLayoutColumn8',
    ]);
    expect(cols.map(c => c.textContent)).toEqual(['w1', 'w2']);
  });

  it('render_leafColumn_callsRenderWidgetWithColumnAndPageWidgetsInsideContainer', () => {
    const c1 = leaf('c1', 12, 'w1');
    const { container } = render(<ALMLayout layout={[row('r', [c1])]} />);

    expect(mockRenderWidget).toHaveBeenCalledTimes(1);
    expect(mockRenderWidget).toHaveBeenCalledWith(c1, mockWidgets);
    const wrapper = container.querySelector('.widgetContainer') as HTMLElement;
    expect(wrapper.querySelector('[data-testid="widget-c1"]')).not.toBeNull();
  });

  it('render_columnWithNestedRows_recursesAndRendersInnerLeavesWithoutWrapperOrRowIds', () => {
    const inner = row('inner', [leaf('ci1', 6, 'w1'), leaf('ci2', 6, 'w2')], true);
    const outerCol: any = { id: 'outer', colSpan: 12, rows: [inner] };
    const { container } = render(<ALMLayout layout={[row('r', [outerCol])]} />);

    const outer = container.querySelector('section > div > div') as HTMLElement;
    expect(outer.className).toBe('almLayoutColumn almLayoutColumn12');
    expect(outer.children).toHaveLength(1);
    expect(outer.children[0].className).not.toContain('widgetContainer');
    const innerRow = outer.children[0] as HTMLElement;
    expect(innerRow.className).toBe('almLayoutRow almLayoutRowFullWidth');
    expect(innerRow.hasAttribute('id')).toBe(false);
    expect(innerRow.textContent).toBe('w1w2');
    expect(mockRenderWidget).toHaveBeenCalledTimes(2);
  });

  it('render_columnWithEmptyRowsArray_rendersAsLeafWidget', () => {
    const c: any = { id: 'c1', colSpan: 12, widgetId: 'w1', rows: [] };
    const { container } = render(<ALMLayout layout={[row('r', [c])]} />);

    expect(mockRenderWidget).toHaveBeenCalledWith(c, mockWidgets);
    expect(container.querySelector('.widgetContainer')?.textContent).toBe('w1');
  });

  it('render_renderWidgetThrows_logsErrorAndSiblingColumnsStillRender', () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const boom = new Error('boom');
    mockRenderWidget.mockImplementation((column: any) => {
      if (column.id === 'bad') throw boom;
      return <span>{column.widgetId}</span>;
    });
    const { container } = render(
      <ALMLayout layout={[row('r', [leaf('bad', 6, 'w1'), leaf('good', 6, 'w2')])]} />
    );

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith('Error rendering widget for column bad:', boom);
    const cols = Array.from(container.querySelectorAll('section > div > div'));
    expect(cols[0].innerHTML).toBe('');
    expect(cols[1].textContent).toBe('w2');
    errorSpy.mockRestore();
  });
});
