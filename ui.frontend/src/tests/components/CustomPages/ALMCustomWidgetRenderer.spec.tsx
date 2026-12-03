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
const mockGetWidget = jest.fn();
const mockUseCustomPageContext = jest.fn();

jest.mock('@components/CustomPages/ALMCustomWidgetRenderer/widgetRegistry', () => ({
  widgetRegistry: { getWidget: (...args: any[]) => mockGetWidget(...args) },
}));

jest.mock('@contextProviders/ALMCustomPageProvider', () => ({
  useCustomPageContextProvider: () => mockUseCustomPageContext(),
}));

import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ALMCustomWidgetRenderer from '@components/CustomPages/ALMCustomWidgetRenderer/ALMCustomWidgetRenderer';

const receivedProps: any[] = [];
const StubWidget = (props: any) => {
  receivedProps.push(props);
  return (
    <div data-testid="stub-widget" data-widget-id={props.widget.id}>
      {`${props.disableLinks}|${props.isInspectMode}|${JSON.stringify(props.assets)}`}
    </div>
  );
};

const widgets: any = {
  w1: { id: 'widget-1', widgetRef: 'COURSES_AND_PATHS' },
};
const column: any = { id: 'col-1', widgetId: 'w1' };

describe('ALMCustomWidgetRenderer', () => {
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    receivedProps.length = 0;
    mockGetWidget.mockReset();
    mockGetWidget.mockReturnValue(StubWidget);
    mockUseCustomPageContext.mockReset();
    mockUseCustomPageContext.mockReturnValue({
      pageConfig: { assets: { 'widget-1': { logo: 'a.png' } } },
      disableLinks: true,
      isInspectMode: false,
    });
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('render_registeredWidget_passesWidgetAssetsAndContextFlagsToComponent', () => {
    render(<ALMCustomWidgetRenderer column={column} widgets={widgets} />);

    expect(screen.getByTestId('stub-widget')).toHaveTextContent('true|false|{"logo":"a.png"}');
    expect(receivedProps[0].widget).toBe(widgets.w1);
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('render_registeredWidget_looksUpComponentByWidgetRef', () => {
    render(<ALMCustomWidgetRenderer column={column} widgets={widgets} />);

    expect(mockGetWidget).toHaveBeenCalledTimes(1);
    expect(mockGetWidget).toHaveBeenCalledWith('COURSES_AND_PATHS');
  });

  it('render_inspectModeOn_passesInspectModeAndDisableLinksFalse', () => {
    mockUseCustomPageContext.mockReturnValue({
      pageConfig: { assets: {} },
      disableLinks: false,
      isInspectMode: true,
    });
    render(<ALMCustomWidgetRenderer column={column} widgets={widgets} />);

    expect(screen.getByTestId('stub-widget')).toHaveTextContent('false|true|{}');
  });

  it('render_noAssetsForWidget_passesEmptyObject', () => {
    mockUseCustomPageContext.mockReturnValue({
      pageConfig: { assets: { other: { x: 1 } } },
      disableLinks: false,
      isInspectMode: false,
    });
    render(<ALMCustomWidgetRenderer column={column} widgets={widgets} />);

    expect(receivedProps[0].assets).toEqual({});
  });

  it('render_pageConfigWithoutAssets_passesEmptyObject', () => {
    mockUseCustomPageContext.mockReturnValue({
      pageConfig: {},
      disableLinks: false,
      isInspectMode: false,
    });
    render(<ALMCustomWidgetRenderer column={column} widgets={widgets} />);

    expect(receivedProps[0].assets).toEqual({});
    expect(screen.getByTestId('stub-widget')).toBeInTheDocument();
  });

  it('render_columnWithoutWidgetId_logsMissingWidgetIdAndRendersNothing', () => {
    const { container } = render(
      <ALMCustomWidgetRenderer column={{ id: 'col-9' } as any} widgets={widgets} />
    );

    expect(errorSpy).toHaveBeenCalledWith('Missing widgetId or widgets for column: col-9', undefined);
    expect(mockGetWidget).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe('');
  });

  it('render_widgetsMapUndefined_logsMissingWidgetIdAndRendersNothing', () => {
    const { container } = render(
      <ALMCustomWidgetRenderer column={column} widgets={undefined as any} />
    );

    expect(errorSpy).toHaveBeenCalledWith('Missing widgetId or widgets for column: col-1', undefined);
    expect(mockGetWidget).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe('');
  });

  it('render_widgetIdNotInWidgets_logsNoComponentPropsAndRendersNothing', () => {
    const { container } = render(
      <ALMCustomWidgetRenderer column={{ id: 'col-2', widgetId: 'missing' } as any} widgets={widgets} />
    );

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith('No component props found for column: col-2', undefined);
    expect(errorSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('Unsupported component type'),
      expect.anything()
    );
    expect(mockGetWidget).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe('');
  });

  it('render_unsupportedWidgetRef_logsUnsupportedTypeAndRendersNothing', () => {
    mockGetWidget.mockReturnValue(undefined);
    const { container } = render(
      <ALMCustomWidgetRenderer
        column={column}
        widgets={{ w1: { id: 'widget-1', widgetRef: 'NOPE' } } as any}
      />
    );

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith('Unsupported component type: NOPE', undefined);
    expect(container.innerHTML).toBe('');
  });

  it('render_componentWrappingThrows_logsRenderErrorAndRendersNothing', () => {
    const boom = new Error('boom');
    const BadComponent: any = () => null;
    Object.defineProperty(BadComponent, 'displayName', {
      get() {
        throw boom;
      },
    });
    mockGetWidget.mockReturnValue(BadComponent);
    const { container } = render(<ALMCustomWidgetRenderer column={column} widgets={widgets} />);

    expect(errorSpy).toHaveBeenCalledWith('Error rendering component w1:', boom);
    expect(container.innerHTML).toBe('');
  });
});
