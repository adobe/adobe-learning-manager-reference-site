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
  GetTranslationsReplaced: (key: string, replacements: Record<string, string>) =>
    `TR(${key}|${replacements.name})`,
}));

jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  GetPrlCatalogPageLink: () => '/prl-catalog',
}));

import {
  makeStripsConfig,
  STRIP_TYPES,
} from '@components/Widgets/ALMPrimeRecommendations/recommendations.helper';

const strip = (overrides: Record<string, any>): any => ({
  id: 'strip-1',
  stripType: STRIP_TYPES.PRODUCT_STRIP,
  ...overrides,
});

describe('recommendations.helper makeStripsConfig', () => {
  describe('list handling', () => {
    it('makeStripsConfig_nullList_returnsEmptyArray', () => {
      expect(makeStripsConfig(null as any)).toEqual([]);
    });

    it('makeStripsConfig_emptyList_returnsEmptyArray', () => {
      expect(makeStripsConfig([])).toEqual([]);
    });

    it('makeStripsConfig_unknownStripType_returnsEmptyObject', () => {
      expect(makeStripsConfig([strip({ stripType: 'UNKNOWN_STRIP' })])).toEqual([{}]);
    });

    it('makeStripsConfig_multipleStrips_preservesOrderAndMapsEach', () => {
      const result: any[] = makeStripsConfig([
        strip({ id: 'a', stripType: STRIP_TYPES.DISCOVERY_STRIP }),
        strip({ id: 'zz', stripType: 'NOPE' }),
        strip({ id: 'c', stripType: STRIP_TYPES.SUPER_RELEVANT_STRIP }),
      ]);
      expect(result).toHaveLength(3);
      expect(result[0].layoutAttributes.id).toBe('a');
      expect(result[1]).toEqual({});
      expect(result[2].layoutAttributes.id).toBe('c');
    });
  });

  describe('base config shape', () => {
    it('makeStripsConfig_discoveryStrip_buildsFullBaseConfig', () => {
      const s = strip({ id: 'd1', stripType: STRIP_TYPES.DISCOVERY_STRIP });
      const [cfg]: any[] = makeStripsConfig([s]);
      expect(cfg.widgetRef).toBe('com.adobe.captivateprime.lostrip.reco');
      expect(cfg.type).toBe(
        jest.requireActual('@utils/widgets/common').WIDGET_REF_TO_TYPE[
          'com.adobe.captivateprime.lostrip.reco'
        ]
      );
      expect(cfg.attributes.recommendationConfig).toBe(s);
      expect(cfg.layoutAttributes).toEqual({
        flexibleWidth: false,
        width: 1540,
        isFullRow: true,
        id: 'd1',
      });
    });

    it('makeStripsConfig_customAttributesAndLayout_mergedWithOverridesAndStripId', () => {
      const [cfg]: any[] = makeStripsConfig(
        [strip({ id: 'real-id', stripType: STRIP_TYPES.DISCOVERY_STRIP })],
        { custom: 'attr', heading: 'overridden-by-helper' } as any,
        { width: 900, isFullRow: false, id: 'ignored-id' } as any
      );
      expect(cfg.attributes.custom).toBe('attr');
      expect(cfg.attributes.heading).toBe('T(text.trending.in.your.network)');
      expect(cfg.layoutAttributes).toEqual({
        flexibleWidth: false,
        width: 900,
        isFullRow: false,
        id: 'real-id',
      });
    });
  });

  describe('strip types', () => {
    const products = [{ name: 'Prod 1', levels: ['Beginner'] }];

    it('makeStripsConfig_superRelevant_usesInterestHeadingAndLinkWithoutAriaLabel', () => {
      const [cfg]: any[] = makeStripsConfig([
        strip({ stripType: STRIP_TYPES.SUPER_RELEVANT_STRIP, products }),
      ]);
      expect(cfg.attributes.heading).toBe('T(text.based.on.your.interest)');
      expect(cfg.attributes.headerAriaLabel).toBeUndefined();
      expect(cfg.attributes.link).toBe(
        '/prl-catalog?selectedRecommendationProducts=["Prod%201"]&selectedRecommendationRoles=[]&selectedRecommendationSkills=[]&selectedPrlLevels=["Beginner"]'
      );
    });

    it('makeStripsConfig_productStrip_usesFirstProductNameForHeadingAndAria', () => {
      const [cfg]: any[] = makeStripsConfig([
        strip({
          stripType: STRIP_TYPES.PRODUCT_STRIP,
          products: [{ name: 'First' }, { name: 'Second' }],
          roles: [{ name: 'RoleX' }],
          skills: [{ name: 'SkillX' }],
        }),
      ]);
      expect(cfg.attributes.heading).toBe('TR(text.recommended.for|<span>First</span>)');
      expect(cfg.attributes.headerAriaLabel).toBe('TR(text.recommended.for|First)');
      expect(cfg.attributes.link).toBe(
        '/prl-catalog?selectedRecommendationProducts=["First","Second"]&selectedRecommendationRoles=["RoleX"]&selectedRecommendationSkills=["SkillX"]&selectedPrlLevels=[]'
      );
    });

    it('makeStripsConfig_roleStrip_usesFirstRoleNameForHeadingAndAria', () => {
      const [cfg]: any[] = makeStripsConfig([
        strip({
          stripType: STRIP_TYPES.ROLE_STRIP,
          products: [{ name: 'ProdIgnored' }],
          roles: [{ name: 'Admin' }, { name: 'Other' }],
        }),
      ]);
      expect(cfg.attributes.heading).toBe('TR(text.recommended.for|<span>Admin</span>)');
      expect(cfg.attributes.headerAriaLabel).toBe('TR(text.recommended.for|Admin)');
      expect(cfg.attributes.link).toBe(
        '/prl-catalog?selectedRecommendationProducts=["ProdIgnored"]&selectedRecommendationRoles=["Admin","Other"]&selectedRecommendationSkills=[]&selectedPrlLevels=[]'
      );
    });

    it('makeStripsConfig_skillStrip_usesFirstSkillNameForHeadingAndAria', () => {
      const [cfg]: any[] = makeStripsConfig([
        strip({
          stripType: STRIP_TYPES.SKILL_STRIP,
          skills: [{ name: 'JS' }, { name: 'CSS' }],
        }),
      ]);
      expect(cfg.attributes.heading).toBe('TR(text.recommended.for|<span>JS</span>)');
      expect(cfg.attributes.headerAriaLabel).toBe('TR(text.recommended.for|JS)');
      expect(cfg.attributes.link).toBe(
        '/prl-catalog?selectedRecommendationProducts=[]&selectedRecommendationRoles=[]&selectedRecommendationSkills=["JS","CSS"]&selectedPrlLevels=[]'
      );
    });

    it('makeStripsConfig_discoveryStrip_usesTrendingHeading', () => {
      const [cfg]: any[] = makeStripsConfig([strip({ stripType: STRIP_TYPES.DISCOVERY_STRIP })]);
      expect(cfg.attributes.heading).toBe('T(text.trending.in.your.network)');
      expect(cfg.attributes.headerAriaLabel).toBeUndefined();
    });
  });

  describe('see-all link query building', () => {
    const linkFor = (s: Record<string, any>) =>
      (makeStripsConfig([strip({ stripType: STRIP_TYPES.DISCOVERY_STRIP, ...s })]) as any[])[0]
        .attributes.link;

    it('getSeeAllLink_noCriteria_emitsAllEmptyLists', () => {
      expect(linkFor({})).toBe(
        '/prl-catalog?selectedRecommendationProducts=[]&selectedRecommendationRoles=[]&selectedRecommendationSkills=[]&selectedPrlLevels=[]'
      );
    });

    it('getSeeAllLink_namesWithSpecialChars_areUriEncodedAndQuoted', () => {
      expect(
        linkFor({
          products: [{ name: 'A&B c' }],
          roles: [{ name: 'Dev/Ops' }],
          skills: [{ name: 'C#' }],
        })
      ).toBe(
        '/prl-catalog?selectedRecommendationProducts=["A%26B%20c"]&selectedRecommendationRoles=["Dev%2FOps"]&selectedRecommendationSkills=["C%23"]&selectedPrlLevels=[]'
      );
    });

    it('getSeeAllLink_levelsFromProductsSkillsRoles_areDeduplicatedInInsertionOrder', () => {
      expect(
        linkFor({
          products: [{ name: 'P', levels: ['Beginner', 'Advanced'] }],
          skills: [{ name: 'S', levels: ['Advanced', 'Intermediate'] }],
          roles: [{ name: 'R', levels: ['Expert', 'Beginner'] }],
        })
      ).toBe(
        '/prl-catalog?selectedRecommendationProducts=["P"]&selectedRecommendationRoles=["R"]&selectedRecommendationSkills=["S"]&selectedPrlLevels=["Beginner","Advanced","Intermediate","Expert"]'
      );
    });

    it('getSeeAllLink_levelsOnlyOnRoles_areIncluded', () => {
      expect(linkFor({ roles: [{ name: 'R', levels: ['L1'] }] })).toContain(
        'selectedPrlLevels=["L1"]'
      );
    });

    it('getSeeAllLink_levelsOnlyOnSkills_areIncluded', () => {
      expect(linkFor({ skills: [{ name: 'S', levels: ['L2'] }] })).toContain(
        'selectedPrlLevels=["L2"]'
      );
    });

    it('getSeeAllLink_levelsOnlyOnProducts_areIncluded', () => {
      expect(linkFor({ products: [{ name: 'P', levels: ['L3'] }] })).toContain(
        'selectedPrlLevels=["L3"]'
      );
    });

    it('getSeeAllLink_emptyLevelsArrays_produceNoLevels', () => {
      expect(
        linkFor({
          products: [{ name: 'P', levels: [] }],
          roles: [{ name: 'R', levels: [] }],
          skills: [{ name: 'S', levels: [] }],
        })
      ).toContain('selectedPrlLevels=[]');
    });
  });
});
