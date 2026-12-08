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
jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(() => ({})),
  getALMObject: jest.fn(() => ({})),
}));
jest.mock('@utils/restAdapter', () => ({ RestAdapter: { get: jest.fn(), post: jest.fn() } }));
jest.mock('@utils/jsonAPIAdapter', () => ({ JsonApiParse: jest.fn() }));
jest.mock('@utils/translationService', () => ({ getPreferredLocalizedMetadata: jest.fn() }));
jest.mock('@utils/themes', () => ({ GetTileColor: jest.fn(), GetTileImageFromId: jest.fn() }));
jest.mock('@utils/instance', () => ({ checkIfCompletionDeadlineNotPassed: jest.fn() }));
jest.mock('@utils/catalog', () => ({ getActiveInstances: jest.fn() }));
jest.mock('@components/Catalog/PrimeTrainingCardV2/PrimeTrainingCardV2.helper', () => ({
  ratingFormatter: jest.fn(),
}));
jest.mock('@contextProviders/userContextProvider', () => ({ useUserContext: jest.fn() }));

import React from 'react';
import ReactDOM from 'react-dom';
import { useCardIcon } from '@utils/hooks';
import { GetTileColor, GetTileImageFromId } from '@utils/themes';
import { useUserContext } from '@contextProviders/userContextProvider';

function renderHook<T>(cb: () => T) {
  const result: any = { current: null };
  const C = () => {
    result.current = cb();
    return null;
  };
  const container = document.createElement('div');
  ReactDOM.render(React.createElement(C), container);
  return result as { current: T };
}

const arrange = (enableCardIcons: boolean) => {
  (useUserContext as jest.Mock).mockReturnValue({ user: { account: { enableCardIcons } } });
  (GetTileColor as jest.Mock).mockReturnValue('#112233');
  (GetTileImageFromId as jest.Mock).mockReturnValue('https://cdn.example.com/tile.png');
};

describe('useCardIcon background styles', () => {
  it('useCardIcon_noImageTileView_usesIconWithCalc120', () => {
    arrange(true);
    const r = renderHook(() => useCardIcon({ id: 'course:1' } as any));
    expect(r.current.cardBgStyle).toEqual({
      backgroundColor: '#112233',
      backgroundImage: 'url("https://cdn.example.com/tile.png")',
      backgroundPosition: 'center center',
      backgroundRepeat: 'no-repeat',
      backgroundSize: 'calc(120px * 9/16)',
    });
  });

  it('useCardIcon_noImageListView_defaultsTo80pxCalc', () => {
    arrange(true);
    const r = renderHook(() => useCardIcon({ id: 'course:1' } as any));
    expect(r.current.listThumbnailBgStyle.backgroundSize).toBe('calc(80px * 9/16)');
    expect(r.current.listThumbnailBgStyle.backgroundImage).toBe(
      'url("https://cdn.example.com/tile.png")'
    );
  });

  it('useCardIcon_noImageListViewWithBackgroundSize_usesProvidedSize', () => {
    arrange(true);
    const r = renderHook(() => useCardIcon({ id: 'course:1' } as any, '64px'));
    expect(r.current.listThumbnailBgStyle.backgroundSize).toBe('calc(64px * 9/16)');
    expect(r.current.cardBgStyle.backgroundSize).toBe('calc(120px * 9/16)');
  });

  it('useCardIcon_noImageCardIconsDisabled_emptyUrlBackground', () => {
    arrange(false);
    const r = renderHook(() => useCardIcon({ id: 'course:1' } as any));
    expect(r.current.cardIconUrl).toBe('');
    expect(r.current.cardBgStyle.backgroundImage).toBe('url("")');
    expect(r.current.cardBgStyle.backgroundColor).toBe('#112233');
  });

  it('useCardIcon_withImage_coverStyleForBothViews', () => {
    arrange(true);
    const r = renderHook(() =>
      useCardIcon({ id: 'course:1', imageUrl: 'https://img.example.com/c.jpg' } as any, '64px')
    );
    const expected = {
      backgroundImage: 'url("https://img.example.com/c.jpg")',
      backgroundSize: 'cover',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'center',
      backgroundColor: '#112233',
    };
    expect(r.current.cardBgStyle).toEqual(expected);
    expect(r.current.listThumbnailBgStyle).toEqual(expected);
  });
});
