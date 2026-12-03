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
import { render, act } from '@testing-library/react';

// Shared state captured from the mocked three.js boundary. The component builds all of its
// scene objects itself; tests drive its real DOM/canvas listeners and read what it produced.
export const env: any = {
  scenes: [] as any[],
  cameras: [] as any[],
  renderers: [] as any[],
  controls: [] as any[],
  meshes: [] as any[],
  sprites: [] as any[],
  tweens: [] as any[],
  raycasters: [] as any[],
  intersects: [] as any[],
  resizeCb: undefined as any,
  observe: undefined as any,
  renderThrows: false,
  frameCb: undefined as any,
  lastObjects: [] as number[],
  disconnect: undefined as any,
};

export const resetEnv = () => {
  env.scenes = [];
  env.cameras = [];
  env.renderers = [];
  env.controls = [];
  env.meshes = [];
  env.sprites = [];
  env.tweens = [];
  env.raycasters = [];
  env.intersects = [];
  env.resizeCb = undefined;
  env.observe = jest.fn();
  env.renderThrows = false;
  env.frameCb = undefined;
  env.lastObjects = [];
  env.disconnect = jest.fn();
};

export const IFRAME_ID = 'external-skill-iframe';

export const threeMockFactory = () => {
  const actual = jest.requireActual('three');
  return {
    ...actual,
    Scene: jest.fn(),
    PerspectiveCamera: jest.fn(),
    WebGLRenderer: jest.fn(),
    Raycaster: jest.fn(),
    Mesh: jest.fn(),
    MeshBasicMaterial: jest.fn(),
  };
};

export const installThreeImplementations = () => {
  const three = require('three');
  const TWEEN = require('@tweenjs/tween.js').default;
  const SpriteText = require('three-spritetext');
  const { OrbitControls } = require('three/examples/jsm/controls/OrbitControls');
  const { Vector3 } = jest.requireActual('three');

  three.Scene.mockImplementation(() => {
    const scene = { add: jest.fn(), remove: jest.fn(), position: { x: 0, y: 0, z: 0 } };
    env.scenes.push(scene);
    return scene;
  });
  three.PerspectiveCamera.mockImplementation((...args: any[]) => {
    const camera = { args, position: new Vector3(), lookAt: jest.fn() };
    env.cameras.push(camera);
    return camera;
  });
  three.WebGLRenderer.mockImplementation(() => {
    const renderer = {
      setSize: jest.fn(),
      render: jest.fn(() => {
        if (env.renderThrows) throw new Error('gl lost');
      }),
      dispose: jest.fn(),
      domElement: document.createElement('canvas'),
    };
    env.renderers.push(renderer);
    return renderer;
  });
  three.Raycaster.mockImplementation(() => {
    const raycaster = { setFromCamera: jest.fn(), intersectObjects: jest.fn((objects: any[]) => {
        env.lastObjects = objects.map(o => o.name);
        return env.intersects;
      }),
    };
    env.raycasters.push(raycaster);
    return raycaster;
  });
  three.MeshBasicMaterial.mockImplementation((opts: any) => ({
    opts,
    color: { setHex: jest.fn() },
  }));
  three.Mesh.mockImplementation((geometry: any, material: any) => {
    const mesh = { geometry, material, name: '', position: { x: 0, y: 0, z: 0 } };
    env.meshes.push(mesh);
    return mesh;
  });
  OrbitControls.mockImplementation(() => {
    const controls = { update: jest.fn(), enabled: true };
    env.controls.push(controls);
    return controls;
  });
  TWEEN.Tween.mockImplementation((subject: any) => {
    const tween: any = { started: false, subject };
    tween.update = jest.fn();
    tween.to = jest.fn((target: any, duration: number) => {
      tween.target = target;
      tween.duration = duration;
      return tween;
    });
    tween.easing = jest.fn((e: any) => {
      tween.easingFn = e;
      return tween;
    });
    tween.onUpdate = jest.fn((fn: any) => {
      tween.onUpdateFn = fn;
      return tween;
    });
    tween.onComplete = jest.fn((fn: any) => {
      tween.onCompleteFn = fn;
      return tween;
    });
    tween.start = jest.fn(() => {
      tween.started = true;
      return tween;
    });
    env.tweens.push(tween);
    return tween;
  });
  SpriteText.mockImplementation((text: string) => {
    const sprite = { text, position: { x: 0, y: 0, z: 0 } } as any;
    env.sprites.push(sprite);
    return sprite;
  });
  (global as any).ResizeObserver = jest.fn((cb: any) => {
    env.resizeCb = cb;
    return { observe: env.observe, disconnect: env.disconnect, unobserve: jest.fn() };
  });
};

// [id, name, cluster, fx, fy, fz, is_main, color, links]
export const NODE_A = [101, 'Alpha', 1, 1, 2, 3, 1, '#db6257', [102]];
export const NODE_B = [102, 'Beta', 2, 4, 5, 6, 1, '#00ff00', [101]];
export const NODE_C = [103, 'Gamma', 1, 7, 8, 9, 0, '#0000ff', []];
export const NODE_D = [104, 'Delta', 3, 10, 11, 12, 0, '#ff00ff', []];
export const NODE_E = [105, 'Epsilon', 4, 13, 14, 15, 0, '#ffff00', []];
export const NODE_FAR = [106, 'Far', 5, 500, 0, 0, 0, '#111111', []];
export const NODE_EDGE = [107, 'Edge', 6, 200, 0, 0, 0, '#222222', []];

export const MAIN_GRAPH = {
  is_paginated: 0,
  nodes_data: [NODE_A, NODE_B, NODE_C, NODE_D, NODE_E, NODE_FAR, NODE_EDGE],
};

export const searchResult = (items: Array<[string, string]>) => ({
  data: items.map(([id, name]) => ({ id, attributes: { name } })),
});

export interface GraphOptions {
  graph?: any;
  accountGraph?: any;
  meta?: Record<string, any>;
  search?: any;
  clusterNodes?: any;
  selectedExternalInterest?: any[];
  config?: any;
}

export const renderGraph = async (opts: GraphOptions = {}) => {
  const { RestAdapter } = require('@utils/restAdapter');
  const { getALMConfig, getALMAccount } = require('@utils/global');
  const { GetTranslation } = require('@utils/translationService');
  const ExternalSkillGraphComponent =
    require('@components/ALMSkills/ExternalSkillGraph/ExternalSkillGraphComponent').default;

  getALMConfig.mockReturnValue({ primeApiURL: 'https://api.test', ...(opts.config || {}) });
  getALMAccount.mockResolvedValue({ id: 'account-1' });
  GetTranslation.mockImplementation((key: string) => key);
  const pending: Record<string, () => void> = {};
  RestAdapter.ajax.mockImplementation((req: any) => {
    const respond = () => {
      if (req.url.includes('/cc/init_external_skill_graph')) {
        const graph =
          req.params && req.params.account_id && opts.accountGraph
            ? opts.accountGraph
            : opts.graph || MAIN_GRAPH;
        return JSON.stringify(graph);
      }
      if (req.url.includes('/cc/get_node_meta?node_id=')) {
        const id = req.url.split('node_id=')[1];
        return JSON.stringify({ nodes_data: (opts.meta || {})[id] });
      }
      if (req.url.includes('/search?')) {
        return JSON.stringify(opts.search || { data: [] });
      }
      if (req.url.includes('/cc/get_nodes_by_cluster')) {
        return JSON.stringify(opts.clusterNodes || { nodes_data: [] });
      }
      throw new Error(`unexpected ajax url ${req.url}`);
    };
    return Promise.resolve().then(respond);
  });

  const setSelected = jest.fn();
  const selectedHistory: number[][] = [];
  setSelected.mockImplementation((arr: number[]) => selectedHistory.push([...arr]));
  const ref = React.createRef<any>();
  await act(async () => {
    render(
      <ExternalSkillGraphComponent
        ref={ref}
        setSelectedExternalInterest={setSelected}
        selectedExternalInterest={opts.selectedExternalInterest || []}
      />
    );
  });
  void pending;
  return { setSelected, selectedHistory, ref, ajax: RestAdapter.ajax as jest.Mock };
};

export const canvas = (): HTMLCanvasElement =>
  env.renderers[env.renderers.length - 1].domElement as HTMLCanvasElement;
export const scene = () => env.scenes[env.scenes.length - 1];
export const camera = () => env.cameras[0];

export const meshNamed = (id: number) => {
  const found = env.meshes.filter((m: any) => m.name === id);
  return found[found.length - 1];
};

export const sceneAdds = () => scene().add.mock.calls.map((c: any[]) => c[0]);
export const sceneRemoves = () => scene().remove.mock.calls.map((c: any[]) => c[0]);
export const linesInScene = () => sceneAdds().filter((o: any) => o && o.isLine);
export const linePoints = (line: any) => Array.from(line.geometry.attributes.position.array);
export const removedMeshNames = () =>
  sceneRemoves()
    .filter((o: any) => o && env.meshes.includes(o))
    .map((o: any) => o.name);

export const q = (selector: string) => document.querySelector(selector) as HTMLElement;
export const qa = (selector: string) => Array.from(document.querySelectorAll(selector));

export const advance = async (ms: number) => {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
};

export const setupGraphTest = () => {
  jest.useFakeTimers();
  resetEnv();
  jest.spyOn(document, 'querySelector').mockImplementation(function (selector: string) {
    if (selector === `#${IFRAME_ID}`) {
      return { contentWindow: { document } } as any;
    }
    return Document.prototype.querySelector.call(document, selector);
  });
  installThreeImplementations();
  require('react-dom/server').renderToStaticMarkup.mockReturnValue('<svg class="close-icon"></svg>');
  (global as any).requestAnimationFrame = jest.fn((cb: any) => {
    env.frameCb = cb;
    return 7;
  });
  (global as any).cancelAnimationFrame = jest.fn();
  Object.defineProperty(document.documentElement, 'clientWidth', {
    configurable: true,
    value: 1024,
  });
};

export const teardownGraphTest = () => {
  delete (document.documentElement as any).clientWidth;
  jest.useRealTimers();
  jest.restoreAllMocks();
};
