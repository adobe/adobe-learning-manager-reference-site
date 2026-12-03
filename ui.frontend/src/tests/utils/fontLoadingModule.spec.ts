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
describe('fontLoading (real module)', () => {
  const loadModule = () => {
    jest.isolateModules(() => {
      jest.requireActual('@utils/fontLoading');
    });
  };
  const getTypekitScript = () => document.getElementById('primetypekit') as HTMLScriptElement | null;

  beforeEach(() => {
    jest.useFakeTimers();
    document.head.innerHTML = '<script id="first-script"></script>';
    document.documentElement.className = '';
    (window as any).Typekit = { load: jest.fn() };
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    document.head.innerHTML = '';
    document.documentElement.className = '';
    delete (window as any).Typekit;
  });

  it('fontLoading_firstImport_injectsTypekitScriptBeforeFirstScript', () => {
    loadModule();
    const tk = getTypekitScript() as HTMLScriptElement;
    expect(tk.getAttribute('src')).toBe('//use.typekit.net/mfr7zpj.js');
    expect(tk.async).toBe(true);
    expect(tk.id).toBe('primetypekit');
    expect(document.head.firstElementChild).toBe(tk);
    expect(document.head.children[1].id).toBe('first-script');
  });

  it('fontLoading_firstImport_addsWfLoadingClass', () => {
    document.documentElement.className = 'existing';
    loadModule();
    expect(document.documentElement.className).toBe('existing wf-loading');
  });

  it('fontLoading_scriptAlreadyPresent_doesNothing', () => {
    const existing = document.createElement('script');
    existing.id = 'primetypekit';
    document.head.appendChild(existing);
    loadModule();
    expect(document.querySelectorAll('#primetypekit')).toHaveLength(1);
    expect(document.documentElement.className).toBe('');
    jest.advanceTimersByTime(5000);
    expect(document.documentElement.className).toBe('');
  });

  it('fontLoading_timeoutNotYetElapsed_staysLoading', () => {
    loadModule();
    jest.advanceTimersByTime(2999);
    expect(document.documentElement.className).toBe(' wf-loading');
  });

  it('fontLoading_timeoutElapsed_swapsWfLoadingForWfInactive', () => {
    document.documentElement.className = 'a';
    loadModule();
    jest.advanceTimersByTime(3000);
    expect(Array.from(document.documentElement.classList)).toEqual(['a', 'wf-inactive']);
  });

  it('fontLoading_onloadComplete_loadsTypekitWithConfigAndCancelsTimeout', () => {
    loadModule();
    const tk = getTypekitScript() as any;
    tk.readyState = 'complete';
    tk.onload();
    expect((window as any).Typekit.load).toHaveBeenCalledTimes(1);
    expect((window as any).Typekit.load).toHaveBeenCalledWith({ kitId: 'mfr7zpj', scriptTimeout: 3000 });
    jest.advanceTimersByTime(5000);
    expect(document.documentElement.className).toBe(' wf-loading');
  });

  it('fontLoading_onloadWithoutReadyState_loadsTypekit', () => {
    loadModule();
    const tk = getTypekitScript() as any;
    tk.onload();
    expect((window as any).Typekit.load).toHaveBeenCalledTimes(1);
  });

  it('fontLoading_onreadystatechangeLoaded_loadsTypekit', () => {
    loadModule();
    const tk = getTypekitScript() as any;
    tk.readyState = 'loaded';
    tk.onreadystatechange();
    expect((window as any).Typekit.load).toHaveBeenCalledTimes(1);
  });

  it('fontLoading_onreadystatechangeInteractive_doesNotLoadAndKeepsTimeout', () => {
    loadModule();
    const tk = getTypekitScript() as any;
    tk.readyState = 'loading';
    tk.onreadystatechange();
    expect((window as any).Typekit.load).not.toHaveBeenCalled();
    jest.advanceTimersByTime(3000);
    expect(Array.from(document.documentElement.classList)).toEqual(['wf-inactive']);
  });

  it('fontLoading_onloadFiredTwice_loadsTypekitOnlyOnce', () => {
    loadModule();
    const tk = getTypekitScript() as any;
    tk.readyState = 'complete';
    tk.onload();
    tk.onload();
    expect((window as any).Typekit.load).toHaveBeenCalledTimes(1);
  });

  it('fontLoading_typekitMissing_onloadDoesNotThrow', () => {
    delete (window as any).Typekit;
    loadModule();
    const tk = getTypekitScript() as any;
    tk.readyState = 'complete';
    expect(() => tk.onload()).not.toThrow();
    jest.advanceTimersByTime(5000);
    expect(document.documentElement.className).toBe(' wf-loading');
  });

  it('fontLoading_typekitLoadThrows_onloadDoesNotThrow', () => {
    (window as any).Typekit.load.mockImplementation(() => {
      throw new Error('boom');
    });
    loadModule();
    const tk = getTypekitScript() as any;
    tk.readyState = 'complete';
    expect(() => tk.onload()).not.toThrow();
    expect((window as any).Typekit.load).toHaveBeenCalledTimes(1);
  });
});
