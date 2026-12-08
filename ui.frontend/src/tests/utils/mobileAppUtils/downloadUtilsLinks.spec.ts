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
let mockState: any = {};

jest.mock('@utils/global', () => ({
  getALMConfig: () => ({
    primeApiURL: 'https://prime.test/primeapi/v2/',
    almBaseURL: 'https://alm.test',
  }),
  getALMObject: () => ({}),
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => `t:${key}`,
}));
jest.mock('@utils/mobileAppUtils/appUtils', () => ({
  sendEventsToApp: jest.fn(),
  isLoadedInsideApp: jest.fn(),
}));
jest.mock('../../../store/APIStore', () => ({
  __esModule: true,
  default: { getState: () => mockState, dispatch: jest.fn() },
}));

import {
  showDownloadButton,
  populateOtherUrls,
  otherUrls,
  generateImageLinksForCourse,
  generateImageLinksForLP,
  generateResourceLinkForVideo,
  generateResourceLinksForCourse,
  generateResourceLinksForLP,
  generateDownloadLinks,
  generateLinksForPrereqOrSupplementaryLO,
  generateLinksForPrerequisites,
  generateLinksForSupplementaryLO,
  generateDownloadLinksForCourse,
  generateDownloadLinksForLP,
  sendDownloadContentEvent,
  sendDeleteContentEvent,
  sendUpdateContentEvent,
  getDownloadStringsForNativeApp,
  downloadResource,
  LOPrerequisiteUrl,
  SupplementaryLOUrl,
  CourseDownloadurls,
  LPDownloadurls,
} from '@utils/mobileAppUtils/downloadUtils';
import { sendEventsToApp, isLoadedInsideApp } from '@utils/mobileAppUtils/appUtils';
import { NATIVEAPPEVENTS } from '@utils/mobileAppUtils/appConstants';

const NOW = new Date('2026-06-15T12:00:00Z');
const originalOtherUrls = [...otherUrls];

describe('downloadUtils — showDownloadButton gates', () => {
  const account = { enableECommerce: false } as any;
  const resource = (contentType: string) => ({ contentType }) as any;
  const instance = (overrides: any = {}) =>
    ({
      id: 'inst1',
      enrollmentDeadline: null,
      isFlexible: false,
      loResources: [{ loResourceType: 'Content', resources: [resource('HTML')] }],
      ...overrides,
    }) as any;
  const lo = (overrides: any = {}) =>
    ({
      loType: 'course',
      prerequisiteLOs: [],
      price: 0,
      state: 'Active',
      isMqaEnabled: false,
      isEnhancedLP: false,
      isExternal: false,
      authorNames: [],
      subLOs: [],
      instances: [instance()],
      ...overrides,
    }) as any;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('showDownloadButton_plainCourse_true', () => {
    const l = lo();
    expect(showDownloadButton(account, l, l.instances[0])).toBe(true);
  });

  it('showDownloadButton_noInstanceArgument_fallsBackToFirstInstance', () => {
    const blocked = lo({ instances: [instance({ isFlexible: false, loResources: [{ loResourceType: 'Content', resources: [resource('QUIZ')] }] })] });
    expect(showDownloadButton(account, blocked)).toBe(false);
    expect(showDownloadButton(account, lo())).toBe(true);
  });

  it('showDownloadButton_explicitInstance_usedInsteadOfFirstInstance', () => {
    const l = lo({
      instances: [
        instance({ loResources: [{ loResourceType: 'Content', resources: [resource('QUIZ')] }] }),
        instance({ id: 'inst2' }),
      ],
    });
    expect(showDownloadButton(account, l, l.instances[1])).toBe(true);
    expect(showDownloadButton(account, l)).toBe(false);
  });

  it('showDownloadButton_topLevelPrerequisites_false', () => {
    const l = lo({ prerequisiteLOs: [{ id: 'p1' }] });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
  });

  it('showDownloadButton_eCommerceEnabledWithPrice_false', () => {
    const l = lo({ price: 10 });
    expect(showDownloadButton({ enableECommerce: true } as any, l, l.instances[0])).toBe(false);
  });

  it('showDownloadButton_eCommerceEnabledWithoutPrice_true', () => {
    const l = lo({ price: 0 });
    expect(showDownloadButton({ enableECommerce: true } as any, l, l.instances[0])).toBe(true);
  });

  it('showDownloadButton_priceButECommerceDisabled_true', () => {
    const l = lo({ price: 10 });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(true);
  });

  it.each(['Retired', 'Expired'])('showDownloadButton_state_%s_false', state => {
    const l = lo({ state });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
  });

  it('showDownloadButton_mqaEnabled_false', () => {
    const l = lo({ isMqaEnabled: true });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
  });

  it.each([['LinkedIn Learning'], ['GetAbstract.com'], ['HMM'], ['Jane Doe', 'linkedin learning']])(
    'showDownloadButton_thirdPartyAuthor_%s_false',
    (...authorNames) => {
      const l = lo({ authorNames });
      expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
    }
  );

  it('showDownloadButton_ordinaryAuthors_true', () => {
    const l = lo({ authorNames: ['Jane Doe', 'John Roe'] });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(true);
  });

  it('showDownloadButton_enrollmentDeadlinePassed_false', () => {
    const l = lo({ instances: [instance({ enrollmentDeadline: '2026-06-14T12:00:00Z' })] });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
  });

  it('showDownloadButton_enrollmentDeadlineInFuture_true', () => {
    const l = lo({ instances: [instance({ enrollmentDeadline: '2026-06-16T12:00:00Z' })] });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(true);
  });

  it('showDownloadButton_moduleWithoutResources_false', () => {
    const l = lo({
      instances: [
        instance({
          loResources: [
            { loResourceType: 'Content', resources: [resource('HTML')] },
            { loResourceType: 'Content' },
          ],
        }),
      ],
    });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
  });

  it('showDownloadButton_courseWithOnlyLiveSessions_false', () => {
    const l = lo({
      instances: [
        instance({
          loResources: [
            {
              loResourceType: 'Content',
              resources: [resource('Classroom'), resource('Virtual Classroom'), resource('Activity')],
            },
          ],
        }),
      ],
    });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
  });

  it.each(['Classroom', 'Virtual Classroom', 'Activity'])(
    'showDownloadButton_courseWithLiveSession_%s_plusHtml_true',
    live => {
      const l = lo({
        instances: [
          instance({
            loResources: [
              { loResourceType: 'Content', resources: [resource(live), resource('HTML')] },
            ],
          }),
        ],
      });
      expect(showDownloadButton(account, l, l.instances[0])).toBe(true);
    }
  );

  it('showDownloadButton_courseWithNoContentModules_false', () => {
    const l = lo({
      instances: [
        instance({ loResources: [{ loResourceType: 'Prework', resources: [resource('HTML')] }] }),
      ],
    });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
  });

  it('showDownloadButton_courseWithoutLoResources_false', () => {
    const l = lo({ instances: [instance({ loResources: undefined })] });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
  });

  it('showDownloadButton_courseContentOnlyInNonContentModule_false', () => {
    const l = lo({
      instances: [
        instance({
          loResources: [
            { loResourceType: 'Content', resources: [resource('Classroom')] },
            { loResourceType: 'Prework', resources: [resource('HTML')] },
          ],
        }),
      ],
    });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
  });

  it('showDownloadButton_jobAid_ignoresCourseContentRequirement', () => {
    const l = lo({ loType: 'jobAid', instances: [instance({ loResources: [] })] });
    expect(showDownloadButton(account, l, l.instances[0])).toBe(true);
  });

  describe.each(['learningProgram', 'certification'])('%s', loType => {
    const subLo = (overrides: any = {}) => ({
      prerequisiteLOs: [],
      instances: [instance()],
      ...overrides,
    });

    it('showDownloadButton_enhancedLP_false', () => {
      const l = lo({ loType, isEnhancedLP: true });
      expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
    });

    it('showDownloadButton_flexibleInstance_false', () => {
      const l = lo({ loType, instances: [instance({ isFlexible: true })] });
      expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
    });

    it('showDownloadButton_externalLo_false', () => {
      const l = lo({ loType, isExternal: true });
      expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
    });

    it('showDownloadButton_noSubLOs_true', () => {
      const l = lo({ loType, subLOs: [], instances: [instance({ loResources: [] })] });
      expect(showDownloadButton(account, l, l.instances[0])).toBe(true);
    });

    it('showDownloadButton_allSubLOsDownloadable_true', () => {
      const l = lo({ loType, subLOs: [subLo(), subLo()] });
      expect(showDownloadButton(account, l, l.instances[0])).toBe(true);
    });

    it('showDownloadButton_secondSubLoHasPrerequisites_false', () => {
      const l = lo({ loType, subLOs: [subLo(), subLo({ prerequisiteLOs: [{ id: 'p' }] })] });
      expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
    });

    it('showDownloadButton_secondSubLoOnlyLiveSessions_false', () => {
      const live = instance({
        loResources: [{ loResourceType: 'Content', resources: [resource('Classroom')] }],
      });
      const l = lo({ loType, subLOs: [subLo(), subLo({ instances: [live] })] });
      expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
    });

    it('showDownloadButton_secondSubLoHasQuiz_false', () => {
      const quiz = instance({
        loResources: [{ loResourceType: 'Content', resources: [resource('QUIZ')] }],
      });
      const l = lo({ loType, subLOs: [subLo(), subLo({ instances: [quiz] })] });
      expect(showDownloadButton(account, l, l.instances[0])).toBe(false);
    });
  });
});

describe('downloadUtils — link builders', () => {
  beforeEach(() => {
    mockState = {};
    otherUrls.length = 0;
    originalOtherUrls.forEach(u => otherUrls.push(u));
  });

  describe('populateOtherUrls', () => {
    const PRODUCT = '{hostName}/primeapi/v2/data?filter.recommendationCriteria=product&filter.showAllRecommendationCriteria=true';
    const ROLE = '{hostName}/primeapi/v2/data?filter.recommendationCriteria=role&filter.showAllRecommendationCriteria=true';
    const LEVEL = '{hostName}/primeapi/v2/data?filter.recommendationCriteria=level&filter.showAllRecommendationCriteria=true';

    it('populateOtherUrls_noPrlCriteria_leavesDefaults', () => {
      populateOtherUrls();
      expect(otherUrls).toEqual(originalOtherUrls);
    });

    it('populateOtherUrls_productsEnabled_appendsProductUrlOnly', () => {
      mockState = { account: { prlCriteria: { products: { enabled: true } } } };
      populateOtherUrls();
      expect(otherUrls).toEqual([...originalOtherUrls, PRODUCT]);
    });

    it('populateOtherUrls_rolesEnabled_appendsRoleUrlOnly', () => {
      mockState = { account: { prlCriteria: { roles: { enabled: true } } } };
      populateOtherUrls();
      expect(otherUrls).toEqual([...originalOtherUrls, ROLE]);
    });

    it.each([
      ['roles', { roles: { levelsEnabled: true } }],
      ['products', { products: { levelsEnabled: true } }],
    ])('populateOtherUrls_%sLevelsEnabled_appendsLevelUrlOnly', (_n, prlCriteria) => {
      mockState = { account: { prlCriteria } };
      populateOtherUrls();
      expect(otherUrls).toEqual([...originalOtherUrls, LEVEL]);
    });

    it('populateOtherUrls_allEnabled_appendsProductRoleLevelInOrder', () => {
      mockState = {
        account: {
          prlCriteria: {
            products: { enabled: true, levelsEnabled: true },
            roles: { enabled: true, levelsEnabled: true },
          },
        },
      };
      populateOtherUrls();
      expect(otherUrls).toEqual([...originalOtherUrls, PRODUCT, ROLE, LEVEL]);
    });
  });

  describe('generateImageLinksForCourse', () => {
    const course = (overrides: any = {}) =>
      ({
        bannerUrl: 'banner.png',
        imageUrl: 'card.png',
        instances: [
          { id: 'i1', badge: { imageUrl: 'badge1.png' } },
          { id: 'i2', badge: { imageUrl: 'badge2.png' } },
        ],
        ...overrides,
      }) as any;

    it('generateImageLinksForCourse_allImages_returnsBannerCardBadgeOfRequestedInstance', () => {
      expect(generateImageLinksForCourse(course(), 'i2')).toEqual([
        'banner.png',
        'card.png',
        'badge2.png',
      ]);
    });

    it('generateImageLinksForCourse_noImages_returnsEmpty', () => {
      expect(
        generateImageLinksForCourse(
          course({ bannerUrl: undefined, imageUrl: undefined, instances: [] }),
          'i1'
        )
      ).toEqual([]);
    });

    it('generateImageLinksForCourse_onlyCardImage_returnsOnlyCard', () => {
      expect(
        generateImageLinksForCourse(course({ bannerUrl: '', instances: [{ id: 'i1' }] }), 'i1')
      ).toEqual(['card.png']);
    });

    it('generateImageLinksForCourse_unknownInstance_skipsBadge', () => {
      expect(generateImageLinksForCourse(course(), 'zzz')).toEqual(['banner.png', 'card.png']);
    });
  });

  describe('generateImageLinksForLP', () => {
    const lp = (overrides: any = {}) =>
      ({
        loType: 'learningProgram',
        bannerUrl: 'lp-banner.png',
        imageUrl: 'lp-card.png',
        instances: [{ id: 'lpi', badge: { imageUrl: 'lp-badge.png' } }],
        subLOs: [],
        ...overrides,
      }) as any;

    it('generateImageLinksForLP_noSubLOs_returnsOwnImages', () => {
      expect(generateImageLinksForLP(lp(), 'lpi')).toEqual([
        'lp-banner.png',
        'lp-card.png',
        'lp-badge.png',
      ]);
    });

    it('generateImageLinksForLP_subLOs_appendsNestedImagesUsingEnrolledInstance', () => {
      const course = {
        loType: 'course',
        bannerUrl: 'c-banner.png',
        imageUrl: 'c-card.png',
        instances: [
          { id: 'c1', badge: { imageUrl: 'c1-badge.png' } },
          { id: 'c2', badge: { imageUrl: 'c2-badge.png' } },
        ],
        enrollment: { loInstance: { id: 'c2' } },
      };
      const nestedLp = lp({
        bannerUrl: undefined,
        imageUrl: 'nested-card.png',
        instances: [{ id: 'nx', badge: { imageUrl: 'nested-badge.png' } }],
        enrollment: { loInstance: { id: 'nx' } },
      });
      const jobAid = { loType: 'jobAid', imageUrl: 'ja.png', instances: [] };
      expect(generateImageLinksForLP(lp({ subLOs: [course, nestedLp, jobAid] }), 'lpi')).toEqual([
        'lp-banner.png',
        'lp-card.png',
        'lp-badge.png',
        'c-banner.png',
        'c-card.png',
        'c2-badge.png',
        'nested-card.png',
        'nested-badge.png',
      ]);
    });
  });

  describe('generateResourceLinkForVideo', () => {
    it('generateResourceLinkForVideo_course_usesInternalResourceIdAndResourceType', () => {
      expect(
        generateResourceLinkForVideo({ loType: 'course', id: 'course:1' } as any, {
          location: 'vid-9',
          internalResourceId: 42,
        } as any)
      ).toBe(
        'https://prime.test/primeapi/v2/bcproxy/formal/video/vid-9/metadata?asset_id=42&asset_type=resource'
      );
    });

    it('generateResourceLinkForVideo_jobAid_usesLoIdAndJobaidType', () => {
      expect(
        generateResourceLinkForVideo({ loType: 'jobAid', id: 'jobAid:7' } as any, {
          location: 'vid-9',
          internalResourceId: 42,
        } as any)
      ).toBe(
        'https://prime.test/primeapi/v2/bcproxy/formal/video/vid-9/metadata?asset_id=jobAid:7&asset_type=jobaid'
      );
    });

    it('generateResourceLinkForVideo_courseWithoutInternalId_usesEmptyAssetId', () => {
      expect(
        generateResourceLinkForVideo({ loType: 'course', id: 'c' } as any, {
          location: 'v',
        } as any)
      ).toBe('https://prime.test/primeapi/v2/bcproxy/formal/video/v/metadata?asset_id=&asset_type=resource');
    });
  });

  describe('generateResourceLinksForCourse', () => {
    const buildLo = (resources: any[], extra: any = {}) =>
      ({
        loType: 'course',
        id: 'course:1',
        instances: [
          { id: 'i1', loResources: [{ resources }] },
          { id: 'i2', loResources: [{ resources: [{ id: 'other', contentType: 'HTML', location: 'o' }] }] },
        ],
        ...extra,
      }) as any;

    it.each(['VIDEO', 'AUDIO'])('generateResourceLinksForCourse_%s_buildsBcProxyLink', type => {
      const lo = buildLo([{ id: 'r1', contentType: type, location: 'vid', internalResourceId: 5 }]);
      expect(generateResourceLinksForCourse(lo, 'i1')).toEqual([
        {
          id: 'r1',
          contentType: type,
          resourceLink:
            'https://prime.test/primeapi/v2/bcproxy/formal/video/vid/metadata?asset_id=5&asset_type=resource',
        },
      ]);
    });

    it.each(['CP', 'PR'])('generateResourceLinksForCourse_%s_pushesLocationZipAndStructure', type => {
      const lo = buildLo([
        {
          id: 'r1',
          contentType: type,
          location: 'loc',
          contentZipUrl: 'zip',
          contentStructureInfoUrl: 'struct',
        },
      ]);
      expect(generateResourceLinksForCourse(lo, 'i1')).toEqual([
        { id: 'r1', contentType: type, resourceLink: 'loc' },
        { id: 'r1', contentType: type, resourceLink: 'zip' },
        { id: 'r1', contentType: type, resourceLink: 'struct' },
      ]);
    });

    it('generateResourceLinksForCourse_CpMissingUrls_usesEmptyStrings', () => {
      const lo = buildLo([{ id: 'r1', contentType: 'CP' }]);
      expect(generateResourceLinksForCourse(lo, 'i1').map(r => r.resourceLink)).toEqual(['', '', '']);
    });

    it.each(['AICC', 'QUIZ', 'SCORM', 'SCORM1.2', 'SCORM2004'])(
      'generateResourceLinksForCourse_%s_pushesLocationAndZipOnly',
      type => {
        const lo = buildLo([
          { id: 'r1', contentType: type, location: 'loc', contentZipUrl: 'zip', contentStructureInfoUrl: 'struct' },
        ]);
        expect(generateResourceLinksForCourse(lo, 'i1')).toEqual([
          { id: 'r1', contentType: type, resourceLink: 'loc' },
          { id: 'r1', contentType: type, resourceLink: 'zip' },
        ]);
      }
    );

    it('generateResourceLinksForCourse_ScormMissingUrls_usesEmptyStrings', () => {
      const lo = buildLo([{ id: 'r1', contentType: 'AICC' }]);
      expect(generateResourceLinksForCourse(lo, 'i1').map(r => r.resourceLink)).toEqual(['', '']);
    });

    it.each(['Activity', 'Classroom', 'Virtual Classroom'])(
      'generateResourceLinksForCourse_liveSession_%s_skipped',
      type => {
        const lo = buildLo([{ id: 'r1', contentType: type, location: 'loc' }]);
        expect(generateResourceLinksForCourse(lo, 'i1')).toEqual([]);
      }
    );

    it('generateResourceLinksForCourse_otherType_pushesLocationOnly', () => {
      const lo = buildLo([{ id: 'r1', contentType: 'HTML', location: 'page.html', contentZipUrl: 'zip' }]);
      expect(generateResourceLinksForCourse(lo, 'i1')).toEqual([
        { id: 'r1', contentType: 'HTML', resourceLink: 'page.html' },
      ]);
    });

    it('generateResourceLinksForCourse_unknownInstance_returnsEmpty', () => {
      expect(generateResourceLinksForCourse(buildLo([{ id: 'r', contentType: 'HTML', location: 'x' }]), 'nope')).toEqual([]);
    });

    it('generateResourceLinksForCourse_onlyRequestedInstanceResources', () => {
      const lo = buildLo([{ id: 'r1', contentType: 'HTML', location: 'mine' }]);
      expect(generateResourceLinksForCourse(lo, 'i2').map(r => r.resourceLink)).toEqual(['o']);
    });
  });

  describe('generateResourceLinksForLP', () => {
    const courseSub = (id: string, instanceId: string) => ({
      loType: 'course',
      id,
      instances: [
        { id: instanceId, loResources: [{ resources: [{ id: `${id}-r`, contentType: 'HTML', location: `${id}-loc` }] }] },
        { id: 'unenrolled', loResources: [{ resources: [{ id: 'bad', contentType: 'HTML', location: 'bad' }] }] },
      ],
      enrollment: { loInstance: { id: instanceId } },
    });

    it('generateResourceLinksForLP_noSubLOs_returnsEmpty', () => {
      expect(generateResourceLinksForLP({ subLOs: undefined } as any, 'x')).toEqual([]);
    });

    it('generateResourceLinksForLP_courseSubLOs_collectsEnrolledInstanceLinks', () => {
      const lp = { subLOs: [courseSub('c1', 'ci1'), courseSub('c2', 'ci2')] } as any;
      expect(generateResourceLinksForLP(lp, 'lpi').map(r => r.resourceLink)).toEqual([
        'c1-loc',
        'c2-loc',
      ]);
    });

    it.each(['learningProgram', 'certification'])(
      'generateResourceLinksForLP_nested_%s_recurses',
      nestedType => {
        const lp = {
          subLOs: [{ loType: nestedType, subLOs: [courseSub('c1', 'ci1')] }, courseSub('c2', 'ci2')],
        } as any;
        expect(generateResourceLinksForLP(lp, 'lpi').map(r => r.resourceLink)).toEqual([
          'c1-loc',
          'c2-loc',
        ]);
      }
    );

    it('generateResourceLinksForLP_nonCourseSubLO_ignored', () => {
      const lp = { subLOs: [{ loType: 'jobAid', instances: [] }, courseSub('c1', 'ci1')] } as any;
      expect(generateResourceLinksForLP(lp, 'lpi').map(r => r.resourceLink)).toEqual(['c1-loc']);
    });
  });

  describe('generateDownloadLinks / generateLinksForPrereqOrSupplementaryLO', () => {
    it('generateDownloadLinks_templates_substitutesEncodedIdsAndHost', () => {
      expect(
        generateDownloadLinks('course:1/x', 'instance 2', [
          '{hostName}/a/{loId}/i/{instanceId}',
          '{hostName}/b/{loId}',
        ])
      ).toEqual([
        'https://alm.test/a/course%3A1%2Fx/i/instance%202',
        'https://alm.test/b/course%3A1%2Fx',
      ]);
    });

    it('generateDownloadLinks_noInstanceId_substitutesEmptyString', () => {
      expect(generateDownloadLinks('c1', undefined, ['{hostName}/i/{instanceId}/s'])).toEqual([
        'https://alm.test/i/s'.replace('/i/s', '/i//s'),
      ]);
    });

    it('generateDownloadLinks_courseUrls_returnsOneLinkPerTemplateWithNoPlaceholdersLeft', () => {
      const links = generateDownloadLinks('course:1', 'courseInstance:1', CourseDownloadurls);
      expect(links).toHaveLength(CourseDownloadurls.length);
      links.forEach(l => expect(l).not.toMatch(/\{(hostName|loId|instanceId)\}/));
      expect(links[1]).toBe(
        'https://alm.test/primeapi/v2/learningObjects/course%3A1/instances/courseInstance%3A1/summary'
      );
      expect(generateDownloadLinks('lp:1', 'i', LPDownloadurls)).toHaveLength(LPDownloadurls.length);
    });

    it('generateLinksForPrereqOrSupplementaryLO_substitutesEncodedIdsAndHost', () => {
      expect(
        generateLinksForPrereqOrSupplementaryLO('{hostName}/x?ids={loIds}', 'course:1,course:2')
      ).toBe('https://alm.test/x?ids=course%3A1%2Ccourse%3A2');
    });

    it('generateLinksForPrereqOrSupplementaryLO_noIds_substitutesEmpty', () => {
      expect(generateLinksForPrereqOrSupplementaryLO('{hostName}/x?ids={loIds}')).toBe(
        'https://alm.test/x?ids='
      );
    });
  });

  describe('generateLinksForPrerequisites / generateLinksForSupplementaryLO', () => {
    const ids = (n: number, loType = 'jobAid') =>
      Array.from({ length: n }, (_, i) => ({ id: `lo:${i + 1}`, loType }));

    it('generateLinksForPrerequisites_noPrerequisites_returnsEmpty', async () => {
      expect(await generateLinksForPrerequisites({ prerequisiteLOs: [] } as any)).toEqual([]);
    });

    it('generateLinksForPrerequisites_underTen_singleChunkLink', async () => {
      const links = await generateLinksForPrerequisites({ prerequisiteLOs: ids(3) } as any);
      expect(links).toEqual([generateLinksForPrereqOrSupplementaryLO(LOPrerequisiteUrl, 'lo:1,lo:2,lo:3')]);
    });

    it('generateLinksForPrerequisites_elevenPrerequisites_chunksOfTen', async () => {
      const links = await generateLinksForPrerequisites({ prerequisiteLOs: ids(11) } as any);
      expect(links).toEqual([
        generateLinksForPrereqOrSupplementaryLO(
          LOPrerequisiteUrl,
          'lo:1,lo:2,lo:3,lo:4,lo:5,lo:6,lo:7,lo:8,lo:9,lo:10'
        ),
        generateLinksForPrereqOrSupplementaryLO(LOPrerequisiteUrl, 'lo:11'),
      ]);
    });

    it('generateLinksForPrerequisites_coursePrerequisite_appendsItsDownloadLinksDeduped', async () => {
      const course = {
        id: 'course:9',
        loType: 'course',
        imageUrl: 'p.png',
        prerequisiteLOs: [],
        supplementaryLOs: [],
        enrollment: { loInstance: { id: 'ci9' } },
      };
      const links = await generateLinksForPrerequisites({ prerequisiteLOs: [course] } as any);
      expect(links).toEqual([
        generateLinksForPrereqOrSupplementaryLO(LOPrerequisiteUrl, 'course:9'),
        ...generateDownloadLinks('course:9', 'ci9', CourseDownloadurls),
        'p.png',
      ]);
    });

    it('generateLinksForPrerequisites_learningProgramPrerequisite_appendsItsLpDownloadLinks', async () => {
      const lpPrereq = {
        id: 'lp:5',
        loType: 'learningProgram',
        subLOs: [],
        prerequisiteLOs: [],
        supplementaryLOs: [],
        enrollment: { loInstance: { id: 'lpi5' } },
      };
      const links = await generateLinksForPrerequisites({ prerequisiteLOs: [lpPrereq] } as any);
      expect(links).toEqual([
        generateLinksForPrereqOrSupplementaryLO(LOPrerequisiteUrl, 'lp:5'),
        ...generateDownloadLinks('lp:5', 'lpi5', LPDownloadurls),
      ]);
    });

    it('generateLinksForPrerequisites_samePrerequisiteTwice_dedupesLinks', async () => {
      const course = {
        id: 'course:9',
        loType: 'course',
        prerequisiteLOs: [],
        supplementaryLOs: [],
        enrollment: { loInstance: { id: 'ci9' } },
      };
      const links = await generateLinksForPrerequisites({
        prerequisiteLOs: [course, course],
      } as any);
      expect(links).toEqual([
        generateLinksForPrereqOrSupplementaryLO(LOPrerequisiteUrl, 'course:9,course:9'),
        ...generateDownloadLinks('course:9', 'ci9', CourseDownloadurls),
      ]);
    });

    it('generateDownloadLinksForCourse_prerequisiteAndSupplementaryShareLink_dedupes', async () => {
      const shared = [{ id: 'lo:1', loType: 'jobAid' }];
      const links = await generateDownloadLinksForCourse(
        { id: 'course:1', prerequisiteLOs: shared, supplementaryLOs: shared } as any,
        'ci1'
      );
      expect(links).toEqual([
        ...generateDownloadLinks('course:1', 'ci1', CourseDownloadurls),
        generateLinksForPrereqOrSupplementaryLO(LOPrerequisiteUrl, 'lo:1'),
      ]);
    });

    it('generateDownloadLinksForCourse_distinctPrerequisiteAndSupplementary_includesBothInOrder', async () => {
      const links = await generateDownloadLinksForCourse(
        {
          id: 'course:1',
          prerequisiteLOs: [{ id: 'pre:1', loType: 'jobAid' }],
          supplementaryLOs: [{ id: 'sup:1', loType: 'jobAid' }],
        } as any,
        'ci1'
      );
      expect(links).toEqual([
        ...generateDownloadLinks('course:1', 'ci1', CourseDownloadurls),
        generateLinksForPrereqOrSupplementaryLO(LOPrerequisiteUrl, 'pre:1'),
        generateLinksForPrereqOrSupplementaryLO(SupplementaryLOUrl, 'sup:1'),
      ]);
    });

    it('generateDownloadLinksForLP_distinctPrerequisiteAndSupplementary_includesBothInOrder', async () => {
      const links = await generateDownloadLinksForLP(
        {
          id: 'lp:1',
          loType: 'learningProgram',
          subLOs: [],
          prerequisiteLOs: [{ id: 'pre:1', loType: 'jobAid' }],
          supplementaryLOs: [{ id: 'sup:1', loType: 'jobAid' }],
        } as any,
        'lpi1'
      );
      expect(links).toEqual([
        ...generateDownloadLinks('lp:1', 'lpi1', LPDownloadurls),
        generateLinksForPrereqOrSupplementaryLO(LOPrerequisiteUrl, 'pre:1'),
        generateLinksForPrereqOrSupplementaryLO(SupplementaryLOUrl, 'sup:1'),
      ]);
    });

    it('generateDownloadLinksForCourse_withImage_appendsImageLast', async () => {
      const links = await generateDownloadLinksForCourse(
        { id: 'course:1', imageUrl: 'card.png' } as any,
        'ci1'
      );
      expect(links).toEqual([
        ...generateDownloadLinks('course:1', 'ci1', CourseDownloadurls),
        'card.png',
      ]);
    });

    it('generateDownloadLinksForLP_noSubLOs_returnsLpTemplates', async () => {
      const links = await generateDownloadLinksForLP(
        { id: 'lp:1', loType: 'learningProgram', subLOs: [] } as any,
        'lpi1'
      );
      expect(links).toEqual(generateDownloadLinks('lp:1', 'lpi1', LPDownloadurls));
    });

    it('generateDownloadLinksForLP_courseAndNestedLpSubLOs_appendsEnrolledInstanceLinks', async () => {
      const course = {
        id: 'course:2',
        loType: 'course',
        enrollment: { loInstance: { id: 'ci2' } },
      };
      const nested = {
        id: 'lp:3',
        loType: 'learningProgram',
        subLOs: [],
        enrollment: { loInstance: { id: 'lpi3' } },
      };
      const jobAid = { id: 'ja:4', loType: 'jobAid' };
      const links = await generateDownloadLinksForLP(
        { id: 'lp:1', loType: 'learningProgram', subLOs: [course, nested, jobAid] } as any,
        'lpi1'
      );
      expect(links).toEqual([
        ...generateDownloadLinks('lp:1', 'lpi1', LPDownloadurls),
        ...generateDownloadLinks('course:2', 'ci2', CourseDownloadurls),
        ...generateDownloadLinks('lp:3', 'lpi3', LPDownloadurls),
      ]);
    });

    it('generateDownloadLinksForLP_duplicateSubLO_dedupesLinks', async () => {
      const course = {
        id: 'course:2',
        loType: 'course',
        enrollment: { loInstance: { id: 'ci2' } },
      };
      const links = await generateDownloadLinksForLP(
        { id: 'lp:1', loType: 'learningProgram', subLOs: [course, course] } as any,
        'lpi1'
      );
      expect(links).toEqual([
        ...generateDownloadLinks('lp:1', 'lpi1', LPDownloadurls),
        ...generateDownloadLinks('course:2', 'ci2', CourseDownloadurls),
      ]);
    });

    it('generateLinksForSupplementaryLO_none_returnsEmpty', async () => {
      expect(await generateLinksForSupplementaryLO({ supplementaryLOs: [] } as any)).toEqual([]);
      expect(await generateLinksForSupplementaryLO({} as any)).toEqual([]);
    });

    it('generateLinksForSupplementaryLO_twentyFive_chunksOfTen', async () => {
      const links = await generateLinksForSupplementaryLO({ supplementaryLOs: ids(25) } as any);
      expect(links).toHaveLength(3);
      expect(links[0]).toBe(
        generateLinksForPrereqOrSupplementaryLO(
          SupplementaryLOUrl,
          ids(10).map(i => i.id).join(',')
        )
      );
      expect(links[2]).toBe(
        generateLinksForPrereqOrSupplementaryLO(
          SupplementaryLOUrl,
          'lo:21,lo:22,lo:23,lo:24,lo:25'
        )
      );
    });
  });

  describe('native app events', () => {
    it('sendDownloadContentEvent_forwardsOfflineLinksUnderDownloadEvent', () => {
      const links = [{ loId: 'a' }] as any;
      sendDownloadContentEvent(links);
      expect(sendEventsToApp).toHaveBeenCalledTimes(1);
      expect(sendEventsToApp).toHaveBeenCalledWith(NATIVEAPPEVENTS.DOWNLOAD_CONTENT, {
        offlineLinks: links,
      });
    });

    it('sendDeleteContentEvent_forwardsOfflineLinksUnderDeleteEvent', () => {
      const links = [{ loId: 'a' }] as any;
      sendDeleteContentEvent(links);
      expect(sendEventsToApp).toHaveBeenCalledTimes(1);
      expect(sendEventsToApp).toHaveBeenCalledWith(NATIVEAPPEVENTS.DELETE_CONTENT, {
        offlineLinks: links,
      });
    });

    it('sendUpdateContentEvent_clearsResourcesOnEachLinkAndSendsUpdateEvent', () => {
      const links = [
        { loId: 'a', resources: [{ id: 'r' }] },
        { loId: 'b', resources: [{ id: 's' }] },
      ] as any;
      sendUpdateContentEvent(links);
      expect(sendEventsToApp).toHaveBeenCalledTimes(1);
      expect(sendEventsToApp).toHaveBeenCalledWith(NATIVEAPPEVENTS.UPDATE_CONTENT, {
        offlineLinks: [
          { loId: 'a', resources: [] },
          { loId: 'b', resources: [] },
        ],
      });
    });

    it('getDownloadStringsForNativeApp_returnsTranslatedStringsByKey', () => {
      expect(getDownloadStringsForNativeApp()).toEqual({
        completedText: 't:app.download.completedText',
        extraText: 't:app.download.openFileText',
        progressText: 't:app.download.progressText',
        downloadFailedText: 't:app.download.failedText',
        cancelText: 't:app.download.cancelledText',
        cancel: 't:text.cancel',
      });
    });

    it('downloadResource_insideApp_sendsJobAidDownloadWithUrlAndStrings', async () => {
      (isLoadedInsideApp as jest.Mock).mockReturnValue(true);
      await downloadResource({ location: 'https://x/y.pdf' } as any);
      expect(sendEventsToApp).toHaveBeenCalledTimes(1);
      expect(sendEventsToApp).toHaveBeenCalledWith(NATIVEAPPEVENTS.DOWNLOAD_JOB_AID, {
        url: 'https://x/y.pdf',
        ...getDownloadStringsForNativeApp(),
      });
    });

    it('downloadResource_outsideApp_sendsNothing', async () => {
      (isLoadedInsideApp as jest.Mock).mockReturnValue(false);
      await downloadResource({ location: 'https://x/y.pdf' } as any);
      expect(sendEventsToApp).not.toHaveBeenCalled();
    });
  });
});
