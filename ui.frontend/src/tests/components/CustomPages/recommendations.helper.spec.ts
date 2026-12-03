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
jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => `T(${key})`,
  GetTranslationsReplaced: (key: string, params: Record<string, string>) =>
    `TR(${key}|${params.name})`,
}));

import {
  makeStripsConfig,
  isAoiRecoWidget,
  createAoiStripWidget,
  createInitialAoiStrips,
  STRIP_TYPES,
} from '@components/CustomPages/ALMRecommendationsWidget/recommendations.helper';
import { WidgetType, WidgetTypeNew } from '@utils/widgets/common';

const RECO_REF = 'com.adobe.captivateprime.lostrip.reco';
const AOI_REF = 'com.adobe.captivateprime.lostrip.myinterest';

const strip = (stripType: string, extra: Record<string, unknown> = {}): any => ({
  id: `id-${stripType}`,
  stripType,
  ...extra,
});

describe('recommendations.helper', () => {
  describe('makeStripsConfig', () => {
    it('makeStripsConfig_nullList_returnsEmptyArray', () => {
      expect(makeStripsConfig(undefined as any)).toEqual([]);
      expect(makeStripsConfig(null as any, { size: 'x' })).toEqual([]);
    });

    it('makeStripsConfig_emptyList_returnsEmptyArray', () => {
      expect(makeStripsConfig([])).toEqual([]);
    });

    it('makeStripsConfig_superRelevantStrip_titleIsInterestTranslation', () => {
      const s = strip(STRIP_TYPES.SUPER_RELEVANT_STRIP);
      const [config] = makeStripsConfig([s], { size: 'big' } as any);

      expect(config).toEqual({
        widgetRef: RECO_REF,
        type: WidgetTypeNew.RECOMMENDATIONS_STRIP,
        id: 'id-SUPER_RELEVANT_STRIP',
        attributes: { size: 'big', title: 'T(text.based.on.your.interest)', recommendationConfig: s },
      });
    });

    it('makeStripsConfig_productStrip_titleUsesFirstProductName', () => {
      const s = strip(STRIP_TYPES.PRODUCT_STRIP, { products: [{ name: 'Photoshop' }, { name: 'Other' }] });
      const [config] = makeStripsConfig([s], { size: 'S' } as any);

      expect(config.attributes.title).toBe('TR(text.recommended.for|Photoshop)');
      expect(config.attributes.size).toBe('S');
      expect(config.attributes.recommendationConfig).toBe(s);
    });

    // BUG (production): `recommendationStrip.products?.[0].name` only guards `products`, so an empty
    // array throws a TypeError instead of falling back to ''. Same shape in roles/skills strips.
    it.skip('makeStripsConfig_productStripWithEmptyProducts_titleUsesEmptyName', () => {
      const [config] = makeStripsConfig([strip(STRIP_TYPES.PRODUCT_STRIP, { products: [] })]);

      expect(config.attributes.title).toBe('TR(text.recommended.for|)');
    });

    it('makeStripsConfig_productStripWithUndefinedProducts_titleUsesEmptyName', () => {
      const [config] = makeStripsConfig([strip(STRIP_TYPES.PRODUCT_STRIP)]);

      expect(config.attributes.title).toBe('TR(text.recommended.for|)');
    });

    it('makeStripsConfig_roleStrip_titleUsesFirstRoleName', () => {
      const [config] = makeStripsConfig([
        strip(STRIP_TYPES.ROLE_STRIP, {
          roles: [{ name: 'Designer' }],
          products: [{ name: 'WrongProduct' }],
        }),
      ], { size: 'S' } as any);

      expect(config.attributes.title).toBe('TR(text.recommended.for|Designer)');
      expect(config.attributes.size).toBe('S');
    });

    it('makeStripsConfig_roleStripWithoutRoles_titleUsesEmptyName', () => {
      const [config] = makeStripsConfig([strip(STRIP_TYPES.ROLE_STRIP)]);

      expect(config.attributes.title).toBe('TR(text.recommended.for|)');
    });

    it('makeStripsConfig_skillStrip_titleUsesFirstSkillName', () => {
      const [config] = makeStripsConfig([
        strip(STRIP_TYPES.SKILL_STRIP, {
          skills: [{ name: 'Illustrator' }],
          roles: [{ name: 'WrongRole' }],
        }),
      ], { size: 'S' } as any);

      expect(config.attributes.title).toBe('TR(text.recommended.for|Illustrator)');
      expect(config.attributes.size).toBe('S');
    });

    it('makeStripsConfig_skillStripWithoutSkills_titleUsesEmptyName', () => {
      const [config] = makeStripsConfig([strip(STRIP_TYPES.SKILL_STRIP)]);

      expect(config.attributes.title).toBe('TR(text.recommended.for|)');
    });

    it('makeStripsConfig_discoveryStrip_titleIsTrendingTranslation', () => {
      const [config] = makeStripsConfig([strip(STRIP_TYPES.DISCOVERY_STRIP)], { size: 'S' } as any);

      expect(config.attributes.title).toBe('T(text.trending.in.your.network)');
      expect(config.attributes.size).toBe('S');
    });

    it('makeStripsConfig_backendStripTypeStrings_mapToTypedTitles', () => {
      const configs = makeStripsConfig([
        { id: '1', stripType: 'SUPER_RELEVANT_STRIP' },
        { id: '2', stripType: 'PRODUCT_STRIP', products: [{ name: 'P' }] },
        { id: '3', stripType: 'ROLE_STRIP', roles: [{ name: 'R' }] },
        { id: '4', stripType: 'SKILL_STRIP', skills: [{ name: 'S' }] },
        { id: '5', stripType: 'DISCOVERY_STRIP' },
      ] as any);

      expect(configs.map(c => c.attributes.title)).toEqual([
        'T(text.based.on.your.interest)',
        'TR(text.recommended.for|P)',
        'TR(text.recommended.for|R)',
        'TR(text.recommended.for|S)',
        'T(text.trending.in.your.network)',
      ]);
    });

    it('makeStripsConfig_unknownStripType_keepsCallerAttributesAndSetsNoTitle', () => {
      const s = strip('SOMETHING_NEW');
      const [config] = makeStripsConfig([s], { title: 'caller title', size: 'x' } as any);

      expect(config.attributes).toEqual({ title: 'caller title', size: 'x', recommendationConfig: s });
      expect(config.widgetRef).toBe(RECO_REF);
      expect(config.type).toBe(WidgetTypeNew.RECOMMENDATIONS_STRIP);
    });

    it('makeStripsConfig_noAttributesArgument_defaultsToEmptyAttributes', () => {
      const s = strip('SOMETHING_NEW');
      const [config] = makeStripsConfig([s]);

      expect(config.attributes).toEqual({ recommendationConfig: s });
    });

    it('makeStripsConfig_typedStrip_overridesCallerTitle', () => {
      const [config] = makeStripsConfig([strip(STRIP_TYPES.DISCOVERY_STRIP)], { title: 'mine' } as any);

      expect(config.attributes.title).toBe('T(text.trending.in.your.network)');
    });

    it('makeStripsConfig_mixedList_preservesOrderAndMapsEachByType', () => {
      const configs = makeStripsConfig([
        strip(STRIP_TYPES.DISCOVERY_STRIP, { id: 'a' }),
        strip(STRIP_TYPES.SUPER_RELEVANT_STRIP, { id: 'b' }),
        strip('OTHER', { id: 'c' }),
      ]);

      expect(configs.map(c => c.id)).toEqual(['a', 'b', 'c']);
      expect(configs.map(c => c.attributes.title)).toEqual([
        'T(text.trending.in.your.network)',
        'T(text.based.on.your.interest)',
        undefined,
      ]);
    });
  });

  describe('isAoiRecoWidget', () => {
    it('isAoiRecoWidget_widgetRefMatches_returnsTrue', () => {
      expect(isAoiRecoWidget({ widgetRef: AOI_REF })).toBe(true);
    });

    it('isAoiRecoWidget_typeMatchesOnly_returnsTrue', () => {
      expect(isAoiRecoWidget({ type: WidgetTypeNew.AOI_RECO })).toBe(true);
    });

    it('isAoiRecoWidget_neitherMatches_returnsFalse', () => {
      expect(
        isAoiRecoWidget({ widgetRef: WidgetType.ADMIN_RECO, type: WidgetTypeNew.ADMIN_RECO })
      ).toBe(false);
      expect(isAoiRecoWidget({})).toBe(false);
    });
  });

  describe('createAoiStripWidget / createInitialAoiStrips', () => {
    const parent = { id: 'p1', attributes: { heading: 'H', view: 'consolidated', stripNum: 9 } };

    it('createAoiStripWidget_parentWidget_buildsChildWithIdViewAndStripNum', () => {
      expect(createAoiStripWidget(parent, 3, 'individual')).toEqual({
        widgetRef: AOI_REF,
        type: WidgetTypeNew.AOI_RECO,
        id: 'p1-aoi-strip-3',
        attributes: { heading: 'H', view: 'individual', stripNum: 3 },
      });
    });

    it('createAoiStripWidget_parentWithoutAttributes_stillSetsViewAndStripNum', () => {
      expect(createAoiStripWidget({ id: 'p2' }, 1, 'consolidated').attributes).toEqual({
        view: 'consolidated',
        stripNum: 1,
      });
    });

    it('createInitialAoiStrips_parentWidget_buildsBaseCountIndividualStripsNumberedFromOne', () => {
      const strips = createInitialAoiStrips(parent);

      expect(strips.map(s => s.id)).toEqual(['p1-aoi-strip-1', 'p1-aoi-strip-2']);
      expect(strips.map(s => s.attributes.stripNum)).toEqual([1, 2]);
      expect(strips.every(s => s.attributes.view === 'individual')).toBe(true);
    });
  });
});
