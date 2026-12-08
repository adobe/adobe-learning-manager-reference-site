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
import { fireEvent, act } from '@testing-library/react';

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
jest.mock('react-dom/server', () => ({ renderToStaticMarkup: jest.fn() }));

import {
  env,
  renderGraph,
  meshNamed,
  q,
  qa,
  advance,
  setupGraphTest,
  teardownGraphTest,
  searchResult,
  canvas,
  camera,
  linesInScene,
  linePoints,
  MAIN_GRAPH,
  NODE_A,
} from './graphHarness';

const SEARCH_BASE =
  'https://api.test/search?filter.loTypes=skill&state=active&sort=name&type=skill&filter.skill.type=external&query=';

const input = () => q('#skillInput') as HTMLInputElement;
const typeahead = () => q('#typeahead');
const suggestions = () => qa('#typeahead .suggestion');

const type = async (value: string) => {
  await act(async () => {
    input().value = value;
    fireEvent.input(input());
  });
};

const key = (keyCode: number) => fireEvent.keyDown(input(), { keyCode });

const THREE_RESULTS = searchResult([
  ['external:101', 'Alpha'],
  ['external:102', 'Beta'],
  ['777', 'Plain'],
]);

describe('ExternalSkillGraphComponent search & typeahead', () => {
  beforeEach(setupGraphTest);
  afterEach(teardownGraphTest);

  describe('typing', () => {
    it('singleCharacter_doesNotSearch_andHidesTypeahead', async () => {
      const { ajax } = await renderGraph({ search: THREE_RESULTS });
      await type('py');
      expect(typeahead()).not.toBeNull();
      const calls = ajax.mock.calls.length;
      await type('p');
      expect(ajax.mock.calls.length).toBe(calls);
      expect(typeahead()).toBeNull();
    });

    it('emptyValue_hidesTypeahead', async () => {
      await renderGraph({ search: THREE_RESULTS });
      await type('py');
      await type('');
      expect(typeahead()).toBeNull();
      expect(suggestions().length).toBe(0);
    });

    it('twoCharacters_searchesAllAccountsExternalSkills', async () => {
      const { ajax } = await renderGraph({ search: THREE_RESULTS });
      await type('py');
      expect(ajax).toHaveBeenLastCalledWith({
        url: `${SEARCH_BASE}py&filter.skill.external.all=true`,
        method: 'GET',
      });
    });

    it('results_renderedAsSuggestions_withExternalPrefixStripped', async () => {
      await renderGraph({ search: THREE_RESULTS });
      await type('py');
      expect(suggestions().map(s => [s.id, s.innerHTML])).toEqual([
        ['101', 'Alpha'],
        ['102', 'Beta'],
        ['777', 'Plain'],
      ]);
      expect(q('#searchBox').contains(typeahead())).toBe(true);
      expect(typeahead().className).toBe('typeahead');
      expect(qa('#typeahead').length).toBe(1);
      expect(q('.noSuggestion')).toBeNull();
    });

    it('showsLoaderInsideTypeahead_whileSearching_thenRemovesIt', async () => {
      const { RestAdapter } = require('@utils/restAdapter');
      await renderGraph();
      let release: any;
      RestAdapter.ajax.mockImplementation(
        () => new Promise(resolve => (release = () => resolve(JSON.stringify(THREE_RESULTS))))
      );
      await type('py');
      expect(typeahead().querySelectorAll('img.searchLoader').length).toBe(1);
      expect(suggestions().length).toBe(0);
      await act(async () => {
        release();
      });
      expect(q('img.searchLoader')).toBeNull();
      expect(suggestions().length).toBe(3);
    });

    it('moreThanFiveResults_areCappedAtFive', async () => {
      await renderGraph({
        search: searchResult(
          Array.from({ length: 7 }, (_, i) => [`external:${i + 1}`, `S${i + 1}`] as [string, string])
        ),
      });
      await type('py');
      expect(suggestions().map(s => s.innerHTML)).toEqual(['S1', 'S2', 'S3', 'S4', 'S5']);
    });

    it('exactlyFiveResults_areAllShown', async () => {
      await renderGraph({
        search: searchResult(
          Array.from({ length: 5 }, (_, i) => [`${i + 1}`, `S${i + 1}`] as [string, string])
        ),
      });
      await type('py');
      expect(suggestions().length).toBe(5);
    });

    it('noResults_showsNoResultMessage_andNoSuggestions', async () => {
      await renderGraph({ search: searchResult([]) });
      await type('zz');
      expect(suggestions().length).toBe(0);
      expect(q('.noSuggestion').innerHTML).toBe('alm.noSearchResultsMessage');
      expect(typeahead().contains(q('.noSuggestion'))).toBe(true);
    });

    it('newSearch_replacesPreviousTypeaheadContent_clearingNoResultMessage', async () => {
      const { ajax } = await renderGraph({ search: searchResult([]) });
      await type('zz');
      const { RestAdapter } = require('@utils/restAdapter');
      RestAdapter.ajax.mockImplementation(async () => JSON.stringify(THREE_RESULTS));
      await type('py');
      expect(q('.noSuggestion')).toBeNull();
      expect(suggestions().length).toBe(3);
      expect(qa('#typeahead').length).toBe(1);
      void ajax;
    });

    it('afterAccountSpecificToggle_searchDoesNotRequestAllExternalSkills', async () => {
      const { ajax } = await renderGraph({ search: THREE_RESULTS });
      fireEvent.click(q('#accountSpecificCheckbox'));
      await advance(0);
      await type('py');
      expect(ajax).toHaveBeenLastCalledWith({ url: `${SEARCH_BASE}py`, method: 'GET' });
    });
  });

  describe('keyboard navigation', () => {
    const open = async () => {
      const result = await renderGraph({
        search: THREE_RESULTS,
        meta: { '777': [777, 'Plain', 8, 1, 1, 1, 0, '#555555', []] },
      });
      await type('py');
      return result;
    };
    const activeIds = () => qa('#typeahead .suggestion.active').map(s => s.id);

    it('arrowDown_movesActiveDownTheList_andCopiesNameIntoInput', async () => {
      await open();
      key(40);
      expect(activeIds()).toEqual(['101']);
      expect(suggestions()[0].className).toBe('suggestion active');
      expect(input().value).toBe('Alpha');
      key(40);
      expect(activeIds()).toEqual(['102']);
      expect(suggestions()[0].className).toBe('suggestion');
      expect(input().value).toBe('Beta');
      key(40);
      expect(activeIds()).toEqual(['777']);
      expect(input().value).toBe('Plain');
    });

    it('arrowDown_atLastItem_wrapsToFirst', async () => {
      await open();
      key(40);
      key(40);
      key(40);
      key(40);
      expect(activeIds()).toEqual(['101']);
      expect(suggestions()[2].className).toBe('suggestion');
    });

    it('arrowUp_fromNoSelection_startsAtLastItem', async () => {
      await open();
      key(38);
      expect(activeIds()).toEqual(['777']);
      expect(input().value).toBe('Plain');
    });

    it('arrowUp_movesUp_andWrapsFromFirstToLast', async () => {
      await open();
      key(40);
      key(40);
      key(38);
      expect(activeIds()).toEqual(['101']);
      expect(suggestions()[1].className).toBe('suggestion');
      key(38);
      expect(activeIds()).toEqual(['777']);
      expect(suggestions()[0].className).toBe('suggestion');
    });

    it('enter_withNoActiveSuggestion_doesNothing', async () => {
      const { setSelected, ajax } = await open();
      const calls = ajax.mock.calls.length;
      key(13);
      expect(ajax.mock.calls.length).toBe(calls);
      expect(setSelected).not.toHaveBeenCalled();
      expect(typeahead()).not.toBeNull();
    });

    it('enter_onActiveSuggestion_selectsNode', async () => {
      const { selectedHistory } = await open();
      key(40);
      key(40);
      key(13);
      expect(selectedHistory).toEqual([[102]]);
      expect(qa('span.selectedSkill').map(c => c.id)).toEqual(['102']);
      expect(typeahead()).toBeNull();
      expect(input().value).toBe('');
    });

    it('newSearch_resetsKeyboardFocusToTop', async () => {
      await open();
      key(40);
      key(40);
      await type('pyt');
      key(40);
      expect(activeIds()).toEqual(['101']);
    });

    it('otherKeys_doNotChangeActiveSuggestion', async () => {
      await open();
      key(65);
      expect(activeIds()).toEqual([]);
    });

    it('mouseOverTypeahead_clearsKeyboardFocus', async () => {
      const { setSelected } = await open();
      key(40);
      fireEvent.mouseOver(typeahead());
      expect(activeIds()).toEqual([]);
      key(13);
      expect(setSelected).not.toHaveBeenCalled();
      key(40);
      expect(activeIds()).toEqual(['101']);
    });
  });

  describe('selecting a suggestion', () => {
    it('click_onSuggestionOfLoadedNode_selectsHighlightsAndFocusesIt', async () => {
      const { selectedHistory } = await renderGraph({ search: THREE_RESULTS });
      await type('py');
      fireEvent.click(suggestions()[0]);
      expect(selectedHistory).toEqual([[101]]);
      expect(meshNamed(101).material.color.setHex).toHaveBeenCalledWith('0xFFFFFF');
      expect(q('span.selectedSkill').getAttribute('title')).toBe('Alpha');
      expect(env.tweens.filter((t: any) => t.started).length).toBe(1);
      expect(typeahead()).toBeNull();
      expect(input().value).toBe('');
      expect(env.meshes.length).toBe(7);
      const lines = linesInScene();
      expect(lines.length).toBe(1);
      expect(linePoints(lines[0])).toEqual([10, 20, 30, 40, 50, 60]);
      jest.spyOn(Math, 'random').mockReturnValue(0);
      await advance(3000);
      expect(linesInScene().length).toBe(1);
    });

    it('click_onSuggestionOfLoadedNode_hidesUnrelatedClusters_andShowsResetIcon', async () => {
      await renderGraph({ search: THREE_RESULTS });
      await type('py');
      fireEvent.click(suggestions()[0]);
      const removed = env.scenes[env.scenes.length - 1].remove.mock.calls
        .map((c: any[]) => c[0])
        .filter((o: any) => env.meshes.includes(o))
        .map((o: any) => o.name)
        .sort();
      expect(removed).toEqual([104, 105, 106, 107]);
      expect(qa('button.resetGraph').length).toBe(1);
    });

    it('selectingAlreadySelectedNode_doesNotDuplicateIt', async () => {
      const { selectedHistory } = await renderGraph({ search: THREE_RESULTS });
      await type('py');
      fireEvent.click(suggestions()[0]);
      await type('py');
      fireEvent.click(suggestions()[0]);
      expect(qa('span.selectedSkill').length).toBe(1);
      expect(selectedHistory).toEqual([[101]]);
    });

    it('click_onSuggestionOfUnloadedNode_fetchesMeta_addsNodeToGraph_andSelectsIt', async () => {
      const { selectedHistory, ajax } = await renderGraph({
        search: searchResult([['external:900', 'Zeta']]),
        meta: { '900': [900, 'Zeta', 9, 1, 1, 1, 0, '#abcdef', [101]] },
      });
      await type('ze');
      await act(async () => {
        fireEvent.click(suggestions()[0]);
      });
      expect(ajax).toHaveBeenLastCalledWith({
        url: 'https://api.test/cc/get_node_meta?node_id=900',
        method: 'GET',
      });
      expect(meshNamed(900).position).toEqual({ x: 10, y: 10, z: 10 });
      expect(meshNamed(900).material.color.setHex).toHaveBeenCalledWith('0xFFFFFF');
      expect(selectedHistory).toEqual([[900]]);
      expect(q('span.selectedSkill').id).toBe('900');
      expect(env.tweens.filter((t: any) => t.started).length).toBe(1);
      expect(typeahead()).toBeNull();
      expect(input().value).toBe('');
      const lines = linesInScene();
      expect(lines.length).toBe(1);
      expect(linePoints(lines[0])).toEqual([10, 10, 10, 10, 20, 30]);
      const removed = env.scenes[env.scenes.length - 1].remove.mock.calls
        .map((c: any[]) => c[0])
        .filter((o: any) => env.meshes.includes(o))
        .map((o: any) => o.name)
        .sort();
      expect(removed).toEqual([102, 103, 104, 105, 106, 107]);
    });

    it('selectedSearchNodeBecomesMainNode_soItsClusterIsRequestedWhenPaginating', async () => {
      const { ajax } = await renderGraph({
        graph: { is_paginated: 1, nodes_data: MAIN_GRAPH.nodes_data },
        search: searchResult([['external:104', 'Delta']]),
      });
      await type('de');
      fireEvent.click(suggestions()[0]);
      camera().position.set(0, 0, 0);
      fireEvent.mouseOver(canvas());
      env.tweens.find((t: any) => t.started).onCompleteFn();
      await advance(750);
      const post = ajax.mock.calls.map(c => c[0]).find((r: any) => r.method === 'POST');
      expect(JSON.parse(post.body)).toEqual({ cluster_ids: [1, 2, 3] });
    });
  });

  describe('dismissing the typeahead', () => {
    it('mouseUpOutside_removesTypeahead', async () => {
      await renderGraph({ search: THREE_RESULTS });
      await type('py');
      fireEvent.mouseUp(document.body);
      expect(typeahead()).toBeNull();
    });

    it('mouseUpInside_keepsTypeahead', async () => {
      await renderGraph({ search: THREE_RESULTS });
      await type('py');
      fireEvent.mouseUp(suggestions()[1]);
      expect(typeahead()).not.toBeNull();
    });

    it('windowBlur_removesTypeahead', async () => {
      await renderGraph({ search: THREE_RESULTS });
      await type('py');
      fireEvent.blur(window);
      expect(typeahead()).toBeNull();
    });
  });

  describe('imperative handle', () => {
    it('stopThreeJS_stopsTimer_cancelsFrame_andDisposesRenderer', async () => {
      const { ref } = await renderGraph();
      act(() => {
        ref.current.stopThreeJS();
      });
      expect(global.cancelAnimationFrame).toHaveBeenCalledWith(7);
      expect(env.disconnect).toHaveBeenCalledTimes(1);
      expect(env.renderers[0].dispose).toHaveBeenCalledTimes(1);
      const spritesBefore = env.sprites.length;
      jest.spyOn(Math, 'random').mockReturnValue(0);
      await advance(3000);
      expect(env.sprites.length).toBe(spritesBefore);
    });
  });
});

void NODE_A;
