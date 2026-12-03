/*
Copyright 2026 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import { act } from '@testing-library/react';
import { useStripScroll } from '@hooks/customPages/useStripScroll';
import { renderHook } from '../channels/renderHookHelper';

const items = Array.from({ length: 30 }, (_, i) => ({ id: i }));

function setup(overrides: any = {}) {
  const fetchMore = jest.fn();
  const hook = renderHook(
    () =>
      useStripScroll({
        cardWidth: 80,
        items,
        fetchingData: false,
        fetchMore,
        searchString: '',
        ...overrides,
      }),
    { initialProps: undefined }
  );
  return { ...hook, fetchMore };
}

function scrollTo(hook: any, scrollLeft: number) {
  act(() => {
    hook.result.current.onScroll({ target: { scrollLeft, offsetWidth: 400, scrollWidth: 3000 } });
  });
  act(() => {
    jest.advanceTimersByTime(100);
  });
}

describe('useStripScroll gaps', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  describe('onScroll first-visible-item math', () => {
    it.each([
      [250, 4],
      [400, 5],
      [401, 6],
      [1050, 14],
    ])('onScroll_scrollLeft%i_setsFirstVisibleItemPositionTo%i', (scrollLeft, expected) => {
      const hook = setup();

      scrollTo(hook, scrollLeft);

      expect(hook.result.current.firstVisibleItemPosition).toBe(expected);
    });

    it('onScroll_scrollLeftSmallerThanItemsPerPage_countsOneItem', () => {
      const hook = setup({ cardWidth: 1000 });

      scrollTo(hook, 2);

      expect(hook.result.current.firstVisibleItemPosition).toBe(1);
    });

    it('onScroll_scrollLeftZero_resetsPositionToZeroAndDisablesLeftIcon', () => {
      const hook = setup();
      scrollTo(hook, 500);

      scrollTo(hook, 0);

      expect(hook.result.current.firstVisibleItemPosition).toBe(0);
      expect(hook.result.current.disableLeftNavIcon).toBe(true);
    });

    it('onScroll_scrollerAtEnd_disablesRightIconOnlyThen', () => {
      const hook = setup();

      scrollTo(hook, 500);
      expect(hook.result.current.disableRightNavIcon).toBe(false);

      act(() => {
        hook.result.current.onScroll({ target: { scrollLeft: 2600, offsetWidth: 400, scrollWidth: 3000 } });
      });
      act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(hook.result.current.disableRightNavIcon).toBe(true);
    });
  });

  describe('rollAPage scrolling', () => {
    it('rollAPageRight_scrollsContainerByOnePageOfCards', () => {
      const hook = setup();
      const scroller = jest.fn();
      (hook.result.current.rollContainer as any).current = { scrollTo: scroller, scrollLeft: 0 };

      act(() => {
        hook.result.current.rollAPage(true);
      });

      expect(scroller).toHaveBeenCalledWith({ left: 320, behavior: 'smooth' });
      expect(hook.result.current.firstVisibleItemPosition).toBe(4);
    });

    it('rollAPageLeft_scrollsContainerBackByOnePage', () => {
      const hook = setup();
      const scroller = jest.fn();
      (hook.result.current.rollContainer as any).current = { scrollTo: scroller, scrollLeft: 0 };
      act(() => {
        hook.result.current.rollAPage(true);
      });
      act(() => {
        hook.result.current.rollAPage(true);
      });
      scroller.mockClear();

      act(() => {
        hook.result.current.rollAPage(false);
      });

      expect(scroller).toHaveBeenCalledWith({ left: 320, behavior: 'smooth' });
      expect(hook.result.current.firstVisibleItemPosition).toBe(4);
    });

    it('rollAPage_containerAlreadyAtTargetOffset_doesNotScrollButUpdatesPosition', () => {
      const hook = setup();
      const scroller = jest.fn();
      (hook.result.current.rollContainer as any).current = { scrollTo: scroller, scrollLeft: 320 };

      act(() => {
        hook.result.current.rollAPage(true);
      });

      expect(scroller).not.toHaveBeenCalled();
      expect(hook.result.current.firstVisibleItemPosition).toBe(4);
    });

    it('rollAPageRight_usesUpdatedItemsPerPageForOffset', () => {
      const hook = setup();
      const scroller = jest.fn();
      (hook.result.current.rollContainer as any).current = { scrollTo: scroller, scrollLeft: 0 };
      act(() => {
        hook.result.current.updateItemsPerPage({ itemsPerPage: 2 });
      });

      act(() => {
        hook.result.current.rollAPage(true);
      });

      expect(scroller).toHaveBeenCalledWith({ left: 160, behavior: 'smooth' });
      expect(hook.result.current.firstVisibleItemPosition).toBe(2);
    });
  });
});
