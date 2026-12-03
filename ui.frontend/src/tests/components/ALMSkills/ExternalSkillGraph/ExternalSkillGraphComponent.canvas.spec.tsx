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
import '@testing-library/jest-dom/extend-expect';
import { fireEvent } from '@testing-library/react';

jest.mock('three', () => require('./graphHarness').threeMockFactory());
jest.mock('three/examples/jsm/controls/OrbitControls', () => ({ OrbitControls: jest.fn() }));
jest.mock('@tweenjs/tween.js', () => ({
  default: { Tween: jest.fn(), update: jest.fn(), Easing: { Quartic: { InOut: 'quartic-in-out' } } },
}));
jest.mock('three-spritetext', () => jest.fn());
jest.mock('@utils/restAdapter', () => ({ RestAdapter: { ajax: jest.fn() } }));
jest.mock('@utils/translationService', () => ({ GetTranslation: jest.fn() }));
jest.mock('@utils/global', () => ({ getALMConfig: jest.fn(), getALMAccount: jest.fn() }));
jest.mock('../../../../almLib/utils/icons/ResetIconSvg', () => ({
  RESET_ICON_SVG: () => '<svg id="reset-icon"></svg>',
}));
jest.mock('@utils/constants', () => ({ EXTERNAL_SKILL_IFRAME_ID: 'external-skill-iframe' }));
jest.mock('@spectrum-icons/workflow/Close', () => () => null);
jest.mock('react-dom/server', () => ({
  renderToStaticMarkup: jest.fn(() => '<svg class="close-icon"></svg>'),
}));

import {
  env,
  renderGraph,
  canvas,
  scene,
  camera,
  meshNamed,
  sceneAdds,
  sceneRemoves,
  linesInScene,
  linePoints,
  removedMeshNames,
  q,
  qa,
  advance,
  setupGraphTest,
  teardownGraphTest,
  MAIN_GRAPH,
  NODE_A,
  NODE_B,
} from './graphHarness';

const denseNodes = (count: number, nameOf: (i: number) => string = i => `Skill${i}`) =>
  Array.from({ length: count }, (_, i) => [
    200 + i,
    nameOf(i),
    1,
    i + 1,
    i + 2,
    i + 3,
    0,
    '#ababab',
    [200 + ((i + 1) % count)],
  ]);

const click = (id: number, init: any = { clientX: 300, clientY: 0 }) => {
  env.intersects = [{ object: meshNamed(id) }];
  fireEvent.click(canvas(), init);
};

describe('ExternalSkillGraphComponent canvas interaction', () => {
  beforeEach(setupGraphTest);
  afterEach(teardownGraphTest);

  describe('mount', () => {
    it('sizesRendererAndCamera_fromIframeWidth_andShowsEmptyMessage', async () => {
      await renderGraph();
      expect(env.renderers[0].setSize).toHaveBeenCalledWith(1024, 450);
      expect(env.cameras[0].args).toEqual([75, 1024 / 450, 0.1, 10000000000000]);
      expect(canvas().id).toBe('3dgraph');
      expect(q('#graph-area').contains(canvas())).toBe(true);
      expect(q('.emptyMessage').innerHTML).toBe('alm.noExternalInterestSelectedMessage');
      expect(q('.emptyMessage').getAttribute('automationid')).toBe('primelxpSkillsEmptyMessage');
    });

    it('drawsOneScaledMeshPerNode_atScaleFactorTen', async () => {
      await renderGraph();
      expect(env.meshes.map((m: any) => m.name)).toEqual([101, 102, 103, 104, 105, 106, 107]);
      expect(env.meshes[0].position).toEqual({ x: 10, y: 20, z: 30 });
      expect(env.meshes[0].material.opts).toEqual({
        color: '#db6257',
        wireframe: false,
        transparent: true,
        depthWrite: false,
      });
      expect(meshNamed(106).position.x).toBe(5000);
      expect(sceneAdds().filter((o: any) => env.meshes.includes(o)).length).toBe(7);
    });

    it('placesCameraAtAllAccountsHeight', async () => {
      await renderGraph();
      expect(camera().position.y).toBeCloseTo(30000);
      expect(env.cameras[1].position.y).toBe(30000);
      expect(env.cameras[1].position.x).toBe(0);
    });

    it('resizeObserver_resizesRendererToCurrentWidth', async () => {
      await renderGraph();
      Object.defineProperty(document.documentElement, 'clientWidth', {
        configurable: true,
        value: 640,
      });
      env.resizeCb();
      expect(env.renderers[0].setSize).toHaveBeenLastCalledWith(640, 450);
    });

    it('resizeObserver_watchesIframeRoot', async () => {
      await renderGraph();
      expect(env.observe).toHaveBeenCalledWith(document.documentElement);
    });

    it('renderFailure_stopsFrameLoopTimerObserverAndRenderer', async () => {
      env.renderThrows = true;
      await renderGraph();
      expect(global.cancelAnimationFrame).toHaveBeenCalledWith(7);
      expect(env.disconnect).toHaveBeenCalledTimes(1);
      expect(env.renderers[0].dispose).toHaveBeenCalledTimes(1);
    });

    it('showsLoaderWhileFetching_thenHidesIt', async () => {
      let release: any;
      const { RestAdapter } = require('@utils/restAdapter');
      await renderGraph();
      expect(q('#loader').className).toBe('loader');
      RestAdapter.ajax.mockImplementation(
        () => new Promise(resolve => (release = () => resolve(JSON.stringify(MAIN_GRAPH))))
      );
      const { act } = require('@testing-library/react');
      fireEvent.click(q('#accountSpecificCheckbox'));
      await act(async () => {});
      expect(q('#loader').className).toBe('loader visible');
      await act(async () => {
        release();
      });
      expect(q('#loader').className).toBe('loader');
    });

    it('learnerMobileApp_neverShowsLoader', async () => {
      const { RestAdapter } = require('@utils/restAdapter');
      let release: any;
      await renderGraph({ config: { learnerMobileApp: true } });
      RestAdapter.ajax.mockImplementation(
        () => new Promise(resolve => (release = () => resolve(JSON.stringify(MAIN_GRAPH))))
      );
      const { act } = require('@testing-library/react');
      fireEvent.click(q('#accountSpecificCheckbox'));
      await act(async () => {});
      expect(q('#loader').className).toBe('loader');
      await act(async () => {
        release();
      });
    });
  });

  describe('click selects a node', () => {
    it('convertsPointerToNormalisedDeviceCoordinates', async () => {
      await renderGraph();
      env.intersects = [];
      fireEvent.click(canvas(), { clientX: 300, clientY: 0 });
      fireEvent.click(canvas(), { clientX: 0, clientY: 150 });
      fireEvent.click(canvas(), { clientX: 150, clientY: 75 });
      const calls = env.raycasters[0].setFromCamera.mock.calls;
      expect(calls.map((c: any[]) => [c[0].x, c[0].y])).toEqual([
        [1, 1],
        [-1, -1],
        [0, 0],
      ]);
      expect(calls[0][1]).toBe(camera());
      expect(env.raycasters[0].intersectObjects).toHaveBeenCalledWith(env.meshes, true);
    });

    it('pointerCoordinatesAreRelativeToCanvasOffset', async () => {
      await renderGraph();
      Object.defineProperty(canvas(), 'offsetLeft', { value: 100 });
      Object.defineProperty(canvas(), 'offsetTop', { value: 50 });
      env.intersects = [];
      fireEvent.click(canvas(), { clientX: 400, clientY: 200 });
      fireEvent.mouseMove(canvas(), { clientX: 400, clientY: 200 });
      const calls = env.raycasters[0].setFromCamera.mock.calls;
      expect(calls.map((c: any[]) => [c[0].x, c[0].y])).toEqual([
        [1, -1],
        [1, -1],
      ]);
    });

    it('click_onMiss_changesNothing', async () => {
      const { setSelected } = await renderGraph();
      env.intersects = [];
      const updatesBefore = env.controls[0].update.mock.calls.length;
      fireEvent.click(canvas(), { clientX: 10, clientY: 10 });
      expect(setSelected).not.toHaveBeenCalled();
      expect(qa('span.selectedSkill').length).toBe(0);
      expect(env.tweens.filter((t: any) => t.started).length).toBe(0);
      expect(env.controls[0].update.mock.calls.length).toBe(updatesBefore + 1);
    });

    it('click_onNode_coloursItSelected_andReportsSelectionToParent', async () => {
      const { selectedHistory } = await renderGraph();
      click(101);
      expect(meshNamed(101).material.color.setHex).toHaveBeenCalledWith('0xFFFFFF');
      expect(selectedHistory).toEqual([[101]]);
    });

    it('click_onNode_addsChipWithTitle_countAndRemoveButton_andHidesEmptyMessage', async () => {
      await renderGraph();
      click(101);
      const chip = q('span.selectedSkill');
      expect(chip.id).toBe('101');
      expect(chip.getAttribute('title')).toBe('Alpha');
      expect(chip.getAttribute('automationid')).toBe('Alpha');
      expect(chip.getAttribute('tabindex')).toBe('0');
      expect(chip.firstChild!.textContent).toBe('Alpha');
      const button = chip.querySelector('button') as HTMLElement;
      expect(button.id).toBe('remove-101');
      expect(button.getAttribute('automationid')).toBe('remove-Alpha');
      expect(button.className).toBe('closeButton');
      expect(button.innerHTML).toBe('<svg class="close-icon"></svg>');
      expect(q('.selectedCount').innerHTML).toBe(' - 1');
      expect(q('.selectedSkillsHeading').contains(q('.selectedCount'))).toBe(true);
      expect(q('.emptyMessage')).toBeNull();
    });

    it('tweenUpdateAndComplete_moveCameraAndLookAtNode', async () => {
      await renderGraph();
      click(101);
      const tween = env.tweens.find((t: any) => t.started);
      tween.subject.set(5, 6, 7);
      tween.onUpdateFn();
      expect([camera().position.x, camera().position.y, camera().position.z]).toEqual([5, 6, 7]);
      expect(camera().lookAt).toHaveBeenLastCalledWith(expect.objectContaining({ id: 101 }));
      camera().lookAt.mockClear();
      tween.onCompleteFn();
      expect(camera().lookAt).toHaveBeenCalledWith(expect.objectContaining({ id: 101 }));
    });

    it('click_onNode_flyCameraToNode_andDisablesControlsUntilTweenCompletes', async () => {
      await renderGraph();
      camera().position.set(1, 2, 3);
      click(101);
      const tween = env.tweens.find((t: any) => t.started);
      const ratio = 1 + 500 / Math.hypot(10, 20, 30);
      expect(tween.duration).toBe(2000);
      expect(tween.easingFn).toBe('quartic-in-out');
      expect(tween.target.x).toBeCloseTo(10 * ratio);
      expect(tween.target.y).toBeCloseTo(20 * ratio);
      expect(tween.target.z).toBeCloseTo(30 * ratio);
      expect(env.controls[0].enabled).toBe(false);
      tween.onCompleteFn();
      expect(env.controls[0].enabled).toBe(true);
      expect(camera().position.x).toBeCloseTo(10 * ratio);
      expect(camera().position.y).toBeCloseTo(20 * ratio);
      expect(camera().position.z).toBeCloseTo(30 * ratio);
    });

    it('click_onNode_drawsLinkLinesToLinkedNodesOnly', async () => {
      await renderGraph();
      click(101);
      const lines = linesInScene();
      expect(lines.length).toBe(1);
      expect(linePoints(lines[0])).toEqual([10, 20, 30, 40, 50, 60]);
      expect(lines[0].material.opacity).toBe(0.5);
      expect(lines[0].material.transparent).toBe(true);
      expect(lines[0].material.color.getHexString()).toBe('ffffff');
    });

    it('click_onNode_hidesUnrelatedClusters_keepsSameClusterAndLinked', async () => {
      await renderGraph();
      click(101);
      expect(removedMeshNames().sort()).toEqual([104, 105, 106, 107]);
      env.intersects = [];
      fireEvent.click(canvas(), { clientX: 1, clientY: 1 });
      expect(env.lastObjects).toEqual([101, 102, 103]);
    });

    it('click_onNodeLinkedToMissingNode_skipsThatLink', async () => {
      await renderGraph({
        graph: {
          is_paginated: 0,
          nodes_data: [
            [101, 'Alpha', 1, 1, 2, 3, 1, '#db6257', [999, 102]],
            NODE_B,
          ],
        },
      });
      click(101);
      const lines = linesInScene();
      expect(lines.length).toBe(1);
      expect(linePoints(lines[0])).toEqual([10, 20, 30, 40, 50, 60]);
    });

    it('click_onNode_showsResetIconOnce_evenAfterSecondSelection', async () => {
      await renderGraph();
      click(101);
      expect(qa('button.resetGraph').length).toBe(1);
      expect(q('button.resetGraph').getAttribute('title')).toBe('alm.showAllSkillsMessage');
      expect(q('button.resetGraph').innerHTML).toBe('<svg id="reset-icon"></svg>');
      expect(q('#graph-area').contains(q('button.resetGraph'))).toBe(true);
      click(102);
      expect(qa('button.resetGraph').length).toBe(1);
    });

    it('click_onTwoNodes_countsBoth_andReportsBoth', async () => {
      const { selectedHistory } = await renderGraph();
      click(101);
      click(102);
      expect(qa('.selectedCount').length).toBe(1);
      expect(q('.selectedCount').innerHTML).toBe(' - 2');
      expect(selectedHistory).toEqual([[101], [101, 102]]);
    });

    it('resetButton_restoresHiddenNodes_andRemovesItself', async () => {
      await renderGraph();
      click(101);
      const before = env.meshes.length;
      fireEvent.click(q('button.resetGraph'));
      expect(env.meshes.length).toBe(before + 4);
      expect(env.meshes.slice(before).map((m: any) => m.name)).toEqual([104, 105, 106, 107]);
      expect(q('button.resetGraph')).toBeNull();
      click(102);
      expect(qa('button.resetGraph').length).toBe(1);
    });
  });

  describe('click deselects a node', () => {
    it('secondClick_restoresColour_removesChipCountAndLine_andReportsEmptySelection', async () => {
      const { selectedHistory } = await renderGraph();
      click(101);
      const line = linesInScene()[0];
      click(101);
      expect(meshNamed(101).material.color.setHex).toHaveBeenLastCalledWith('0xdb6257');
      expect(qa('span.selectedSkill').length).toBe(0);
      expect(q('.selectedCount')).toBeNull();
      expect(sceneRemoves()).toContain(line);
      expect(selectedHistory).toEqual([[101], []]);
      expect(env.tweens.filter((t: any) => t.started).length).toBe(1);
    });

    it('deselectingOneOfTwo_keepsTheOtherAndUpdatesCount', async () => {
      const { selectedHistory } = await renderGraph();
      click(101);
      click(102);
      click(101);
      expect(qa('span.selectedSkill').map(e => e.id)).toEqual(['102']);
      expect(q('.selectedCount').innerHTML).toBe(' - 1');
      expect(selectedHistory[selectedHistory.length - 1]).toEqual([102]);
    });
  });

  describe('selected skills scroll area', () => {
    const selectMany = async (n: number) => {
      await renderGraph({ graph: { is_paginated: 0, nodes_data: denseNodes(8) } });
      for (let i = 0; i < n; i++) click(200 + i);
    };

    it('sixSelected_noScrollbarClass', async () => {
      await selectMany(6);
      expect(q('.selectedSkillsArea').className).toBe('selectedSkillsArea');
    });

    it('sevenSelected_addsScrollbarClass', async () => {
      await selectMany(7);
      expect(q('.selectedSkillsArea').className).toBe('selectedSkillsArea showScrollbar');
    });

    it('removingDownToSix_keepsScrollbar_downToFive_removesIt', async () => {
      await selectMany(7);
      click(206);
      expect(q('.selectedSkillsArea').className).toBe('selectedSkillsArea showScrollbar');
      click(205);
      expect(q('.selectedSkillsArea').className).toBe('selectedSkillsArea');
    });
  });

  describe('selected chip text', () => {
    it('namesLongerThanTwentyChars_areTruncatedWithEllipsis_keepFullTitle', async () => {
      const long = 'Machine learning engineering basics';
      await renderGraph({
        graph: { is_paginated: 0, nodes_data: denseNodes(3, i => (i === 0 ? long : 'x'.repeat(21))) },
      });
      click(200);
      click(201);
      const chips = qa('span.selectedSkill');
      expect(chips[0].firstChild!.textContent).toBe('Machine learning eng...');
      expect(chips[0].getAttribute('title')).toBe(long);
      expect(chips[1].firstChild!.textContent).toBe('x'.repeat(20) + '...');
    });

    it('nameOfExactlyTwentyChars_isNotTruncated', async () => {
      await renderGraph({
        graph: { is_paginated: 0, nodes_data: denseNodes(2, () => 'y'.repeat(20)) },
      });
      click(200);
      expect(q('span.selectedSkill').firstChild!.textContent).toBe('y'.repeat(20));
    });
  });

  describe('selected chip area', () => {
    it('removeButton_deselectsNode_restoresColour_andShowsEmptyMessage', async () => {
      const { selectedHistory } = await renderGraph();
      click(101);
      fireEvent.click(q('#remove-101'));
      expect(qa('span.selectedSkill').length).toBe(0);
      expect(meshNamed(101).material.color.setHex).toHaveBeenLastCalledWith('0xdb6257');
      expect(selectedHistory).toEqual([[101], []]);
      expect(q('.emptyMessage').innerHTML).toBe('alm.noExternalInterestSelectedMessage');
    });

    it('removeOneOfTwo_keepsEmptyMessageHidden', async () => {
      await renderGraph();
      click(101);
      click(102);
      fireEvent.click(q('#remove-101'));
      expect(qa('span.selectedSkill').map(e => e.id)).toEqual(['102']);
      expect(q('.emptyMessage')).toBeNull();
    });

    it('clickOnChip_focusesCameraOnNode_andRedrawsItsLinks', async () => {
      await renderGraph();
      click(101);
      const tweensBefore = env.tweens.filter((t: any) => t.started).length;
      const linesBefore = linesInScene().length;
      const removesBefore = sceneRemoves().length;
      fireEvent.click(q('span.selectedSkill'));
      const started = env.tweens.filter((t: any) => t.started);
      expect(started.length).toBe(tweensBefore + 1);
      expect(started[started.length - 1].target.x).toBeCloseTo(10 * (1 + 500 / Math.hypot(10, 20, 30)));
      expect(sceneRemoves().length).toBe(removesBefore + 1);
      expect(linesInScene().length).toBe(linesBefore + 1);
    });

    it('clickOnEmptyAreaWithoutButtonOrId_isIgnored', async () => {
      const { setSelected } = await renderGraph();
      click(101);
      const tweensBefore = env.tweens.filter((t: any) => t.started).length;
      setSelected.mockClear();
      fireEvent.click(q('.selectedSkillsArea'));
      expect(env.tweens.filter((t: any) => t.started).length).toBe(tweensBefore);
      expect(setSelected).not.toHaveBeenCalled();
      expect(qa('span.selectedSkill').length).toBe(1);
    });

    it('mouseDownInArea_isDefaultPrevented', async () => {
      await renderGraph();
      const notPrevented = fireEvent.mouseDown(q('.selectedSkillsArea'));
      expect(notPrevented).toBe(false);
    });
  });

  describe('hover labels', () => {
    const hover = (id: number | null, init: any = { clientX: 300, clientY: 0 }) => {
      env.intersects = id === null ? [] : [{ object: meshNamed(id) }];
      fireEvent.mouseMove(canvas(), init);
    };

    it('hoverOverNode_addsLabelAtNodePosition_belowIt', async () => {
      await renderGraph();
      camera().position.set(0, 0, 0);
      hover(101);
      expect(env.sprites.length).toBe(1);
      const label = env.sprites[0];
      expect(label.text).toBe('Alpha');
      expect(label.color).toBe('lightgray');
      expect(label.position).toEqual({ x: 10, y: 20 - 200, z: 30 });
      expect(label.textHeight).toBe(60);
      expect(sceneAdds()).toContain(label);
    });

    it('hoverFarFromCamera_scalesLabelHeightByDistance', async () => {
      await renderGraph();
      camera().position.set(0, 3000, 0);
      hover(101);
      expect(env.sprites[0].textHeight).toBeCloseTo(Math.hypot(10, 3000 - 20, 30) / 25);
    });

    it('hoverTwiceOverSameNode_createsOneLabel', async () => {
      await renderGraph();
      hover(101);
      hover(101);
      expect(env.sprites.length).toBe(1);
    });

    it('hoverAway_removesLabel_andHoverAgainRecreatesIt', async () => {
      await renderGraph();
      hover(101);
      hover(null);
      expect(sceneRemoves()).toContain(env.sprites[0]);
      const removes = sceneRemoves().length;
      hover(null);
      expect(sceneRemoves().length).toBe(removes);
      expect(sceneRemoves().filter((o: any) => o === env.sprites[0]).length).toBe(1);
      hover(101);
      expect(env.sprites.length).toBe(2);
    });

    it('hoverOnEmptySpace_withNothingHovered_removesNothing', async () => {
      await renderGraph();
      const before = sceneRemoves().length;
      hover(null);
      expect(sceneRemoves().length).toBe(before);
    });

    it('convertsPointerToNormalisedDeviceCoordinates', async () => {
      await renderGraph();
      hover(null, { clientX: 300, clientY: 0 });
      hover(null, { clientX: 0, clientY: 150 });
      const calls = env.raycasters[0].setFromCamera.mock.calls;
      expect(calls.map((c: any[]) => [c[0].x, c[0].y])).toEqual([
        [1, 1],
        [-1, -1],
      ]);
    });
  });

  describe('rotation, timers and labels', () => {
    beforeEach(() => {
      jest.spyOn(Math, 'random').mockReturnValue(0);
    });

    it('thunderEffect_drawsLinksFromRandomNodes_onThreeOfEveryFourTicks', async () => {
      await renderGraph();
      await advance(750);
      expect(linesInScene().length).toBe(0);
      await advance(750);
      expect(linesInScene().length).toBe(7);
      linesInScene().forEach(l => expect(linePoints(l)).toEqual([10, 20, 30, 40, 50, 60]));
      await advance(1500);
      expect(linesInScene().length).toBe(21);
      await advance(750);
      expect(linesInScene().length).toBe(21);
    });

    it('thunderEffect_labelsRandomNodeAtLargeHeight_andReplacesPreviousLabelAndLinks', async () => {
      await renderGraph();
      await advance(1500);
      expect(env.sprites.length).toBe(1);
      expect(env.sprites[0].text).toBe('Alpha');
      expect(env.sprites[0].textHeight).toBe(2000);
      const firstLines = linesInScene();
      await advance(750);
      expect(sceneRemoves()).toEqual(expect.arrayContaining([...firstLines, env.sprites[0]]));
      expect(env.sprites.length).toBe(2);
    });

    it('rotationRunning_doesNotLabelVicinityNodes', async () => {
      await renderGraph();
      camera().position.set(0, 0, 0);
      await advance(750);
      expect(env.sprites.length).toBe(0);
    });

    it('clickingNode_stopsRotation_soThunderEffectStops', async () => {
      await renderGraph();
      click(101);
      const lines = linesInScene().length;
      await advance(3000);
      expect(linesInScene().length).toBe(lines);
    });

    it('hoveringNode_stopsRotation_soThunderEffectStops', async () => {
      await renderGraph();
      env.intersects = [{ object: meshNamed(101) }];
      fireEvent.mouseMove(canvas(), { clientX: 1, clientY: 1 });
      await advance(3000);
      expect(linesInScene().length).toBe(0);
    });

    it('thunderAfterHidingNodes_usesRemainingNodeCount', async () => {
      await renderGraph();
      click(101);
      fireEvent.contextMenu(canvas());
      const lines = linesInScene().length;
      await advance(1500);
      expect(linesInScene().length - lines).toBe(3);
    });

    it('touchStart_togglesRotation_andSelectsTouchedNode', async () => {
      await renderGraph();
      env.intersects = [{ object: meshNamed(101) }];
      fireEvent.touchStart(canvas());
      expect(qa('span.selectedSkill').map(c => c.id)).toEqual(['101']);
      const lines = linesInScene().length;
      await advance(3000);
      expect(linesInScene().length).toBe(lines);
      env.intersects = [];
      fireEvent.touchStart(canvas());
      await advance(1500);
      expect(linesInScene().length).toBeGreaterThan(lines);
    });

    it('focusedNodeLabel_isFixedHeightAndHighlighted_previousFocusIsCleared', async () => {
      await renderGraph({ graph: { is_paginated: 0, nodes_data: denseNodes(3) } });
      click(200);
      env.tweens.find((t: any) => t.started).onCompleteFn();
      camera().position.set(0, 1900, 0);
      await advance(750);
      const byText = (t: string) => env.sprites.filter((s: any) => s.text === t).pop();
      expect(byText('Skill0').textHeight).toBe(60);
      expect(byText('Skill0').backgroundColor).toBe('blue');
      expect(byText('Skill1').textHeight).toBeCloseTo(Math.hypot(20, 1900 - 30, 40) / 25);
      expect(byText('Skill1').backgroundColor).toBeUndefined();
      click(201);
      expect(byText('Skill0').backgroundColor).toBe('');
    });

    it('thunderEffect_capsActivatedNodesAtTen', async () => {
      await renderGraph({ graph: { is_paginated: 0, nodes_data: denseNodes(12) } });
      await advance(1500);
      expect(linesInScene().length).toBe(10);
    });

    it('thunderEffect_doesNotRun_afterRotationStopped', async () => {
      await renderGraph();
      camera().position.set(0, 0, 0);
      fireEvent.mouseOver(canvas());
      await advance(3000);
      expect(linesInScene().length).toBe(0);
    });

    it('contextMenu_togglesRotation_andClearsLinksWhenStopped', async () => {
      await renderGraph();
      await advance(1500);
      const lines = linesInScene();
      expect(lines.length).toBe(7);
      fireEvent.contextMenu(canvas());
      expect(sceneRemoves()).toEqual(expect.arrayContaining(lines));
      fireEvent.contextMenu(canvas());
      const before = linesInScene().length;
      await advance(750);
      expect(linesInScene().length).toBeGreaterThan(before);
    });

    it('rotationStopped_labelsNodesWithinVicinityOnly', async () => {
      await renderGraph();
      camera().position.set(0, 0, 0);
      fireEvent.mouseOver(canvas());
      await advance(750);
      expect(env.sprites.map((s: any) => s.text).sort()).toEqual([
        'Alpha',
        'Beta',
        'Delta',
        'Epsilon',
        'Gamma',
      ]);
    });

    it('rotationStopped_labelsAreRefreshedEachTick', async () => {
      await renderGraph();
      camera().position.set(0, 0, 0);
      fireEvent.mouseOver(canvas());
      await advance(750);
      const first = [...env.sprites];
      await advance(750);
      expect(env.sprites.length).toBe(10);
      expect(sceneRemoves()).toEqual(expect.arrayContaining(first));
    });

    it('cameraMovingAway_removesLabelsOutOfRange', async () => {
      await renderGraph();
      camera().position.set(0, 0, 0);
      fireEvent.mouseOver(canvas());
      await advance(750);
      const first = [...env.sprites];
      camera().position.set(100000, 0, 0);
      await advance(750);
      expect(sceneRemoves()).toEqual(expect.arrayContaining(first));
      expect(env.sprites.length).toBe(5);
    });

    it('labelsWaitWhileCameraIsFlyingToNode', async () => {
      await renderGraph({ graph: { is_paginated: 0, nodes_data: denseNodes(3) } });
      camera().position.set(0, 0, 0);
      click(200);
      await advance(750);
      expect(env.sprites.length).toBe(0);
      env.tweens.find((t: any) => t.started).onCompleteFn();
      await advance(750);
      expect(env.sprites.length).toBe(3);
    });

    it('stationaryFrame_rendersWithoutMovingCamera_andLooksAtScene', async () => {
      await renderGraph();
      fireEvent.mouseOver(canvas());
      const { x, z } = camera().position;
      camera().lookAt.mockClear();
      env.renderers[0].render.mockClear();
      env.frameCb();
      expect(camera().position.x).toBe(x);
      expect(camera().position.z).toBe(z);
      expect(camera().lookAt).toHaveBeenCalledTimes(1);
      expect(camera().lookAt).toHaveBeenCalledWith(scene().position);
      expect(env.renderers[0].render).toHaveBeenCalledWith(scene(), camera());
      expect(env.controls[0].update).toHaveBeenCalled();
    });

    it('rotationFrame_orbitsCameraAroundScene_andRenders', async () => {
      await renderGraph();
      expect(camera().position.x).toBeCloseTo(17000 * Math.sin(0.001));
      expect(camera().position.z).toBeCloseTo(17000 * Math.cos(0.001));
      expect(env.renderers[0].render).toHaveBeenCalledWith(scene(), camera());
      expect(camera().lookAt).toHaveBeenCalledWith(scene().position);
    });
  });

  describe('paginated clusters', () => {
    const paginated = { is_paginated: 1, nodes_data: MAIN_GRAPH.nodes_data };
    const newNode = [108, 'Newcomer', 7, 1, 1, 1, 1, '#222222', []];

    it('cameraMovedFar_postsNearbyMainNodeClusters_andAddsOnlyNewNodes', async () => {
      const { ajax } = await renderGraph({
        graph: paginated,
        clusterNodes: { nodes_data: [newNode, NODE_A] },
      });
      camera().position.set(0, 0, 0);
      fireEvent.mouseOver(canvas());
      await advance(750);
      const post = ajax.mock.calls.map(c => c[0]).find((r: any) => r.method === 'POST');
      expect(post.url).toBe('https://api.test/cc/get_nodes_by_cluster');
      expect(JSON.parse(post.body)).toEqual({ cluster_ids: [1, 2] });
      expect(post.headers).toEqual({ 'content-type': 'application/json' });
      expect(meshNamed(108).position).toEqual({ x: 10, y: 10, z: 10 });
      expect(env.meshes.filter((m: any) => m.name === 101).length).toBe(1);
      expect(env.meshes.filter((m: any) => m.name === 108).length).toBe(1);
    });

    it('newMainNodesLoadedByPagination_areRequestedWhenCameraReachesThem', async () => {
      const farMain = [108, 'FarMain', 7, 500, 0, 0, 1, '#222222', []];
      const { ajax } = await renderGraph({
        graph: paginated,
        clusterNodes: { nodes_data: [farMain] },
      });
      camera().position.set(0, 0, 0);
      fireEvent.mouseOver(canvas());
      await advance(750);
      camera().position.set(5000, 0, 0);
      await advance(750);
      const posts = ajax.mock.calls.map(c => c[0]).filter((r: any) => r.method === 'POST');
      expect(posts.length).toBe(2);
      expect(JSON.parse(posts[1].body)).toEqual({ cluster_ids: [7] });
    });

    it('afterLoading_previousCameraPositionIsUpdated_soNoRepeatRequest', async () => {
      const { ajax } = await renderGraph({ graph: paginated, clusterNodes: { nodes_data: [] } });
      camera().position.set(0, 0, 0);
      fireEvent.mouseOver(canvas());
      await advance(750);
      await advance(750);
      const posts = ajax.mock.calls.filter(c => c[0].method === 'POST');
      expect(posts.length).toBe(1);
      expect(env.cameras[1].position.y).toBe(0);
    });

    it('cameraStillNearPreviousPosition_doesNotRequest', async () => {
      const { ajax } = await renderGraph({ graph: paginated });
      camera().position.set(0, 0, 0);
      env.cameras[1].position.set(0, 1000, 0);
      fireEvent.mouseOver(canvas());
      await advance(750);
      expect(ajax.mock.calls.filter(c => c[0].method === 'POST').length).toBe(0);
    });

    it('nonPaginatedGraph_neverRequestsClusters', async () => {
      const { ajax } = await renderGraph();
      camera().position.set(0, 0, 0);
      fireEvent.mouseOver(canvas());
      await advance(750);
      expect(ajax.mock.calls.filter(c => c[0].method === 'POST').length).toBe(0);
    });

    it('noMainNodeNearCamera_doesNotRequest', async () => {
      const { ajax } = await renderGraph({ graph: paginated });
      camera().position.set(-100000, 0, 0);
      fireEvent.mouseOver(canvas());
      await advance(750);
      expect(ajax.mock.calls.filter(c => c[0].method === 'POST').length).toBe(0);
    });
  });

  describe('account specific checkbox', () => {
    const accountGraph = {
      is_paginated: 0,
      nodes_data: [[301, 'Acct', 1, 2, 3, 4, 1, '#123456', []]],
    };

    it('check_withNothingSelected_keepsSingleEmptyMessage', async () => {
      await renderGraph({ accountGraph });
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      expect(qa('.emptyMessage').length).toBe(1);
    });

    it('check_discardsOldMeshesFromPicking_andOldMainNodesFromPagination', async () => {
      const paged = {
        is_paginated: 1,
        nodes_data: [[301, 'Acct', 7, 1, 1, 1, 1, '#123456', []]],
      };
      const { ajax } = await renderGraph({ accountGraph: paged });
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      env.intersects = [];
      fireEvent.click(canvas(), { clientX: 1, clientY: 1 });
      expect(env.lastObjects).toEqual([301]);
      env.cameras[2].position.set(0, 0, 0);
      env.cameras[1].position.set(0, 30000, 0);
      fireEvent.mouseOver(canvas());
      await advance(750);
      const post = ajax.mock.calls.map(c => c[0]).find((r: any) => r.method === 'POST');
      expect(JSON.parse(post.body)).toEqual({ cluster_ids: [7] });
    });

    it('check_clearsSelection_andRefetchesWithAccountId', async () => {
      const { ajax, selectedHistory } = await renderGraph({ accountGraph });
      click(101);
      const oldCanvas = canvas();
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      expect(ajax).toHaveBeenLastCalledWith({
        url: 'https://api.test/cc/init_external_skill_graph',
        method: 'GET',
        params: { account_id: 'account-1' },
      });
      expect(qa('span.selectedSkill').length).toBe(0);
      expect(selectedHistory[selectedHistory.length - 1]).toEqual([]);
      expect(global.cancelAnimationFrame).toHaveBeenCalledWith(7);
      expect(document.body.contains(oldCanvas)).toBe(false);
      expect(qa('canvas').length).toBe(1);
      expect(q('.emptyMessage').innerHTML).toBe('alm.noExternalInterestSelectedMessage');
    });

    it('check_rebuildsGraphAtAccountScale_andCameraHeight', async () => {
      await renderGraph({ accountGraph });
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      expect(meshNamed(301).position).toEqual({ x: 10, y: 15, z: 20 });
      expect(env.cameras.length).toBe(3);
      expect(env.cameras[2].position.y).toBe(10000);
      expect(env.cameras[1].position.y).toBe(10000);
      expect(env.cameras[2].args).toEqual([75, 1024 / 450, 0.1, 10000000000000]);
    });

    it('check_thenUncheck_refetchesWithoutAccountId_andDoesNotReloadPreselected', async () => {
      const { ajax } = await renderGraph();
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      const last = ajax.mock.calls[ajax.mock.calls.length - 1][0];
      expect(last).toEqual({
        url: 'https://api.test/cc/init_external_skill_graph',
        method: 'GET',
        params: {},
      });
      expect(ajax.mock.calls.filter(c => c[0].url.includes('get_node_meta')).length).toBe(0);
    });

    it('check_stopsOldTimer_andUsesSmallerThunderLabelHeight', async () => {
      jest.spyOn(Math, 'random').mockReturnValue(0);
      await renderGraph({ accountGraph });
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      const before = env.sprites.length;
      await advance(1500);
      expect(env.sprites.slice(before).map((s: any) => s.textHeight)).toEqual([1000]);
    });

    it('check_withPreselectedInterest_doesNotReselectItInRefetchedGraph', async () => {
      const graph = {
        is_paginated: 0,
        nodes_data: [[101, 'Alpha', 1, 2, 3, 4, 1, '#123456', []]],
      };
      const { selectedHistory } = await renderGraph({
        accountGraph: graph,
        selectedExternalInterest: [101],
      });
      expect(qa('span.selectedSkill').length).toBe(1);
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      expect(qa('span.selectedSkill').length).toBe(0);
      expect(selectedHistory[selectedHistory.length - 1]).toEqual([]);
    });

    it('check_createsFreshRenderer_withSizeAndId', async () => {
      await renderGraph({ accountGraph });
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      expect(env.renderers.length).toBe(2);
      expect(env.renderers[1].setSize).toHaveBeenCalledWith(1024, 450);
      expect(env.renderers[1].domElement.id).toBe('3dgraph');
      expect(q('#graph-area').contains(env.renderers[1].domElement)).toBe(true);
    });

    it('check_afterRotationStopped_restartsRotation', async () => {
      jest.spyOn(Math, 'random').mockReturnValue(0);
      await renderGraph({ accountGraph });
      click(101);
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      const before = env.sprites.length;
      await advance(1500);
      expect(env.sprites.length).toBe(before + 1);
    });

    it('check_discardsHiddenNodes_andAllowsResetIconAgain', async () => {
      const graph = {
        is_paginated: 0,
        nodes_data: [
          [301, 'P', 1, 1, 1, 1, 1, '#123456', []],
          [302, 'Q', 2, 2, 2, 2, 1, '#123456', []],
        ],
      };
      await renderGraph({ accountGraph: graph });
      click(101);
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      expect(env.meshes.filter((m: any) => m.name === 301).length).toBe(1);
      click(301);
      expect(qa('button.resetGraph').length).toBe(1);
      const before = env.meshes.length;
      fireEvent.click(q('button.resetGraph'));
      expect(env.meshes.slice(before).map((m: any) => m.name)).toEqual([302]);
    });

    it('check_resetsGraphState_resetIconRemoved_andHiddenNodesForgotten', async () => {
      await renderGraph({ accountGraph });
      click(101);
      expect(q('button.resetGraph')).not.toBeNull();
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      expect(q('button.resetGraph')).toBeNull();
    });
  });

  describe('preselected interests', () => {
    it('preselectedNodeInGraph_isHighlightedAndListed_withoutNotifyingParent', async () => {
      const { setSelected } = await renderGraph({ selectedExternalInterest: [101] });
      expect(q('span.selectedSkill').id).toBe('101');
      expect(q('.selectedCount').innerHTML).toBe(' - 1');
      expect(q('.emptyMessage')).toBeNull();
      expect(meshNamed(101).material.color.setHex).toHaveBeenCalledWith('0xFFFFFF');
      expect(setSelected).not.toHaveBeenCalled();
    });

    it('preselectedMissingNode_isFetched_addedToGraphAndListed', async () => {
      await renderGraph({
        selectedExternalInterest: [900],
        meta: { '900': [900, 'Zeta', 9, 1, 1, 1, 0, '#abcdef', []] },
      });
      expect(meshNamed(900).position).toEqual({ x: 10, y: 10, z: 10 });
      expect(q('span.selectedSkill').getAttribute('title')).toBe('Zeta');
      expect(meshNamed(900).material.color.setHex).toHaveBeenCalledWith('0xFFFFFF');
    });
  });
});

void NODE_B;
void NODE_A;
