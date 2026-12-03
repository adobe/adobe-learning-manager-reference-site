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
let mockAccessToken = 'tok';

jest.mock('@utils/global', () => ({
  getALMConfig: () => ({
    primeApiURL: 'https://prime.test/primeapi/v2/',
    almBaseURL: 'https://alm.test',
  }),
  getALMObject: () => ({ getAccessToken: () => mockAccessToken }),
}));
jest.mock('@utils/translationService', () => ({ GetTranslation: (k: string) => `t:${k}` }));
jest.mock('@utils/mobileAppUtils/appUtils', () => ({
  sendEventsToApp: jest.fn(),
  isLoadedInsideApp: jest.fn(),
}));
jest.mock('@utils/restAdapter', () => ({ RestAdapter: { get: jest.fn() } }));
jest.mock('@utils/jsonAPIAdapter', () => ({ JsonApiParse: jest.fn() }));
jest.mock('../../../store/APIStore', () => ({
  __esModule: true,
  default: { getState: () => mockState, dispatch: jest.fn() },
}));

import {
  getDownloadLinks,
  validateUrls,
  getOfflineSyncUrls,
  generateAllOverviewLinksForLO,
  generatePlayerLinksForCourse,
  generatePlayerLinksForLP,
  fetchLoWithSubLos,
  deleteDownloadedContentForTraining,
} from '@utils/mobileAppUtils/downloadUtils';
import { sendEventsToApp } from '@utils/mobileAppUtils/appUtils';
import { RestAdapter } from '@utils/restAdapter';
import { JsonApiParse } from '@utils/jsonAPIAdapter';
import store from '../../../store/APIStore';

const H = 'https://prime.test/primeapi/v2/';
const T0 = 1781524800;
const INCLUDES =
  'instances.enrollment.loResourceGrades,instances.loResources.resources.room,instances.badge,supplementaryResources,enrollment.loResourceGrades,skills.skillLevel.skill,subLOs.prerequisiteLOs,subLOs.enrollment,subLOs.instances.loResources.resources,subLOs.instances.badge,enrollment.loInstance.loResources.resources.room';
const CMI = '&enforcedFields%5Bresource%5D=inferPassOnComplete,clearStateOnCmiExitNormal';


const asMock = (f: any) => f as jest.Mock;

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-06-15T12:00:00Z'));
  mockState = { user: { id: 'user:9' }, appState: { appMode: 'INSIDEAPP' }, catalog: {} };
  mockAccessToken = 'tok';
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'groupCollapsed').mockImplementation(() => {});
  jest.spyOn(console, 'groupEnd').mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const courseLo = (over: any = {}): any => ({
  id: 'course:1',
  loType: 'course',
  enrollment: { id: 'enr:1' },
  instances: [
    {
      id: 'course:1_2',
      loResources: [
        { id: 'res:1', resources: [{ id: 'r1', contentType: 'PDF', location: 'https://x/a.pdf' }] },
        { id: 'res:2', resources: [] },
      ],
      enrollment: { loResourceGrades: [{ id: 'grade:1', loResource: { id: 'res:1' } }] },
    },
  ],
  ...over,
});

const lpHost = (id: string) => `${H}learningObjects/${id}?include=`;

describe('generatePlayerLinksForCourse', () => {
  it('generatePlayerLinksForCourse_courseWithTwoModules_buildsEveryLinkInOrder', () => {
    expect(generatePlayerLinksForCourse(courseLo(), 'course:1_2', 'user:9', 'acc:5')).toEqual([
      `${H}learningObjects/course:1?${CMI}`,
      `${H}learningObjects/course:1?include=instances.loResources.resources.room`,
      `${H}learningObjects/course:1?include=instances.enrollment.loResourceGrades`,
      `${H}enrollments/enr:1?include=loResourceGrades,loInstance.loResources.resources`,
      `${H}learningObjects/course:1?include=enrollment.loResourceGrades`,
      `${H}learningObjects/course:1?include=enrollment.loResourceGrades,enrollment.loInstance.loResources.resources.room`,
      `${H}learningObjects/course:1?include=enrollment.loResourceGrades,enrollment.loInstance.loResources.resources&showLoContentSource=true`,
      `${H}learningObjects/course:1?include=enrollment.loResourceGrades,enrollment.loInstance.loResources.resources.room&showLoContentSource=true${CMI}`,
      `${H}learningObjects/course:1?include=enrollment.loInstance`,
      `${H}learningObjects/course:1/note`,
      `${H}learningObjects/course:1/instances/course:1_2/note`,
      `${H}users/user:9/playerLOState?loId=course:1&loInstanceId=course:1_2`,
      `${H}learningObjects/course:1/playerControlSettings`,
      `${H}learningObjects/course:1/resources/res:1/note`,
      `${H}users/user:9/playerState?loId=course:1&loResourceId=res:1`,
      `${H}users/user:9/playerLOState?loId=course:1&loResourceId=res:1`,
      `${H}users/user:9/playerLOState?loId=course:1&loResourceId=res:1&loInstanceId=course:1_2`,
      `${H}account/acc:5/course/1/canStart?is_player=true&i_qp_root_lp_id=&i_qp_course_instance_id=2&i_qp_lp_id=&i_qp_cert_id=`,
      `${H}users/user:9/moduleReset?loId=course:1&loResourceId=res:1&i_qp_reset=false&i_qp_started_time=${T0}&close=false`,
      `${H}loResourceGrades/grade:1`,
      `${H}externalSessionUrl?loId=course:1&loResourceId=res:1&resourceId=r1`,
      `${H}learningObjects/course:1/resources/res:2/note`,
      `${H}users/user:9/playerState?loId=course:1&loResourceId=res:2`,
      `${H}users/user:9/playerLOState?loId=course:1&loResourceId=res:2`,
      `${H}users/user:9/playerLOState?loId=course:1&loResourceId=res:2&loInstanceId=course:1_2`,
      `${H}users/user:9/moduleReset?loId=course:1&loResourceId=res:2&i_qp_reset=false&i_qp_started_time=${T0}&close=false`,
    ]);
  });

  it('generatePlayerLinksForCourse_explicitEnrollmentId_overridesLoEnrollment', () => {
    const links = generatePlayerLinksForCourse(courseLo(), 'course:1_2', 'user:9', 'acc:5', 'enr:X');
    expect(links).toContain(
      `${H}enrollments/enr:X?include=loResourceGrades,loInstance.loResources.resources`
    );
    expect(links.some(l => l.includes('enrollments/enr:1'))).toBe(false);
  });

  it('generatePlayerLinksForCourse_noEnrollmentAnywhere_usesEmptyEnrollmentId', () => {
    const links = generatePlayerLinksForCourse(
      courseLo({ enrollment: undefined }),
      'course:1_2',
      'user:9',
      'acc:5'
    );
    expect(links).toContain(
      `${H}enrollments/?include=loResourceGrades,loInstance.loResources.resources`
    );
  });

  it('generatePlayerLinksForCourse_unknownInstance_hasNoModuleLinksAndEmptyInstanceId', () => {
    const links = generatePlayerLinksForCourse(courseLo(), undefined, 'user:9', 'acc:5');
    expect(links).toContain(`${H}learningObjects/course:1/instances//note`);
    expect(links).toContain(`${H}users/user:9/playerLOState?loId=course:1&loInstanceId=`);
    expect(links.some(l => l.includes('resources/res:'))).toBe(false);
    expect(links).toHaveLength(13);
  });

  it('generatePlayerLinksForCourse_nonCourseLo_usesEmptyCourseIdForCourseScopedLinks', () => {
    const links = generatePlayerLinksForCourse(
      courseLo({ loType: 'jobAid' }),
      undefined,
      'user:9',
      'acc:5'
    );
    expect(links).toContain(`${H}learningObjects//note`);
    expect(links).toContain(`${H}learningObjects//playerControlSettings`);
    expect(links).toContain(`${H}learningObjects/course:1/playerControlSettings`);
    expect(links).toContain(`${H}learningObjects/course:1?include=instances.enrollment.loResourceGrades`);
    expect(links).toContain(`${H}learningObjects/course:1/instances//note`);
  });

  it('generatePlayerLinksForCourse_instanceWithoutUnderscore_canStartHasEmptyInstanceId', () => {
    const lo = courseLo();
    lo.instances[0].id = 'inst';
    const links = generatePlayerLinksForCourse(lo, 'inst', 'user:9', 'acc:5');
    expect(links).toContain(
      `${H}account/acc:5/course/1/canStart?is_player=true&i_qp_root_lp_id=&i_qp_course_instance_id=&i_qp_lp_id=&i_qp_cert_id=`
    );
  });

  describe('grades', () => {
    const gradeLinks = (lo: any) =>
      generatePlayerLinksForCourse(lo, 'course:1_2', 'user:9', 'acc:5').filter(l =>
        l.includes('loResourceGrades/')
      );

    it('instanceGradesTakePrecedenceOverLoGrades', () => {
      const lo = courseLo({
        enrollment: { id: 'enr:1', loResourceGrades: [{ id: 'grade:lo', loResource: { id: 'res:1' } }] },
      });
      expect(gradeLinks(lo)).toEqual([`${H}loResourceGrades/grade:1`]);
    });

    it('loGradesUsedWhenInstanceHasNoEnrollment', () => {
      const lo = courseLo({
        enrollment: { id: 'enr:1', loResourceGrades: [{ id: 'grade:lo', loResource: { id: 'res:1' } }] },
      });
      lo.instances[0].enrollment = undefined;
      expect(gradeLinks(lo)).toEqual([`${H}loResourceGrades/grade:lo`]);
    });

    it('emptyInstanceGradeListDoesNotFallBackToLoGrades', () => {
      const lo = courseLo({
        enrollment: { id: 'enr:1', loResourceGrades: [{ id: 'grade:lo', loResource: { id: 'res:1' } }] },
      });
      lo.instances[0].enrollment = { loResourceGrades: [] };
      expect(gradeLinks(lo)).toEqual([]);
    });

    it('gradeForOtherModuleOrWithoutId_isSkipped', () => {
      const lo = courseLo();
      lo.instances[0].enrollment.loResourceGrades = [
        { id: 'grade:other', loResource: { id: 'res:99' } },
        { loResource: { id: 'res:2' } },
      ];
      expect(gradeLinks(lo)).toEqual([]);
    });

    it('gradeIsAddedPerMatchingModule', () => {
      const lo = courseLo();
      lo.instances[0].enrollment.loResourceGrades = [
        { id: 'g1', loResource: { id: 'res:1' } },
        { id: 'g2', loResource: { id: 'res:2' } },
      ];
      expect(gradeLinks(lo)).toEqual([`${H}loResourceGrades/g1`, `${H}loResourceGrades/g2`]);
    });
  });

  it('generatePlayerLinksForCourse_duplicateModules_dedupesLinks', () => {
    const lo = courseLo();
    lo.instances[0].loResources = [lo.instances[0].loResources[1], lo.instances[0].loResources[1]];
    const links = generatePlayerLinksForCourse(lo, 'course:1_2', 'user:9', 'acc:5');
    expect(new Set(links).size).toBe(links.length);
    expect(links.filter(l => l.includes('resources/res:2/note'))).toHaveLength(1);
  });

  it('generatePlayerLinksForCourse_externalSessionPerResource', () => {
    const lo = courseLo();
    lo.instances[0].loResources[0].resources = [{ id: 'r1' }, { id: 'r2' }];
    const links = generatePlayerLinksForCourse(lo, 'course:1_2', 'user:9', 'acc:5');
    expect(links.filter(l => l.includes('externalSessionUrl'))).toEqual([
      `${H}externalSessionUrl?loId=course:1&loResourceId=res:1&resourceId=r1`,
      `${H}externalSessionUrl?loId=course:1&loResourceId=res:1&resourceId=r2`,
    ]);
  });
});

describe('generatePlayerLinksForLP', () => {
  const LP_BASE = (id: string) => [
    `${H}learningObjects/${id}?include=enrollment.loInstance,subLOs.enrollment.loInstance.loResources.resources`,
    `${H}learningObjects/${id}?include=enrollment.loInstance,subLOs.enrollment.loInstance.loResources.resources,subLOs.enrollment.loResourceGrades${CMI}`,
    `${H}learningObjects/${id}?include=subLOs,instances.subLoInstances.loResources.resources`,
    `${H}learningObjects/${id}?include=subLOs.instances.loResources`,
    `${H}learningObjects/${id}?include=enrollment.loInstance,subLOs.enrollment`,
  ];

  it('generatePlayerLinksForLP_noSubLos_onlyFiveBaseLinks', () => {
    expect(
      generatePlayerLinksForLP({ id: 'lp:1', loType: 'learningProgram' } as any, 'user:9', 'acc:5')
    ).toEqual(LP_BASE('lp:1'));
  });

  it('generatePlayerLinksForLP_nestedLpAndCertification_recursesWithTheirBaseLinks', () => {
    const lo: any = {
      id: 'lp:1',
      subLOs: [
        { id: 'lp:2', loType: 'learningProgram', subLOs: [] },
        { id: 'cert:3', loType: 'certification', subLOs: [] },
      ],
    };
    expect(generatePlayerLinksForLP(lo, 'user:9', 'acc:5')).toEqual([
      ...LP_BASE('lp:1'),
      ...LP_BASE('lp:2'),
      ...LP_BASE('cert:3'),
    ]);
  });

  it('generatePlayerLinksForLP_courseSubLo_usesItsEnrollmentInstanceAndEnrollmentId', () => {
    const course = courseLo({
      id: 'course:2',
      enrollment: { id: 'enr:sub', loInstance: { id: 'course:2_7' } },
      instances: [
        { id: 'course:2_7', loResources: [{ id: 'res:7', resources: [] }] },
        { id: 'course:2_8', loResources: [{ id: 'res:8', resources: [] }] },
      ],
    });
    const links = generatePlayerLinksForLP(
      { id: 'lp:1', subLOs: [course, { id: 'job:1', loType: 'jobAid' }] } as any,
      'user:9',
      'acc:5'
    );
    expect(links.slice(0, 5)).toEqual(LP_BASE('lp:1'));
    expect(links).toContain(`${H}enrollments/enr:sub?include=loResourceGrades,loInstance.loResources.resources`);
    expect(links).toContain(`${H}users/user:9/playerLOState?loId=course:2&loResourceId=res:7&loInstanceId=course:2_7`);
    expect(links.some(l => l.includes('res:8'))).toBe(false);
    expect(links.some(l => l.includes('job:1'))).toBe(false);
  });

  it('generatePlayerLinksForLP_duplicateSubLos_dedupesLinks', () => {
    const sub = { id: 'lp:2', loType: 'learningProgram', subLOs: [] };
    const links = generatePlayerLinksForLP({ id: 'lp:1', subLOs: [sub, sub] } as any, 'u', 'a');
    expect(links).toHaveLength(10);
    expect(new Set(links).size).toBe(10);
  });
});

describe('getOfflineSyncUrls', () => {
  it('getOfflineSyncUrls_courseWithTwoModules_buildsStateAndResetLinks', () => {
    expect(getOfflineSyncUrls(courseLo(), 'course:1_2')).toEqual([
      'https://alm.test/users/user:9/playerLOState?loId=course:1&loInstanceId=course:1_2',
      'https://alm.test/users/user:9/playerLOState?loId=course:1&loResourceId=res:1',
      'https://alm.test/users/user:9/playerLOState?loId=course:1&loResourceId=res:1&loInstanceId=course:1_2',
      'https://alm.test/users/user:9/playerState?loId=course:1&loResourceId=res:1',
      `https://alm.test/users/user:9/moduleReset?loId=course:1&loResourceId=res:1&i_qp_reset=false&i_qp_started_time=${T0}&close=false`,
      'https://alm.test/users/user:9/playerLOState?loId=course:1&loResourceId=res:2',
      'https://alm.test/users/user:9/playerLOState?loId=course:1&loResourceId=res:2&loInstanceId=course:1_2',
      'https://alm.test/users/user:9/playerState?loId=course:1&loResourceId=res:2',
      `https://alm.test/users/user:9/moduleReset?loId=course:1&loResourceId=res:2&i_qp_reset=false&i_qp_started_time=${T0}&close=false`,
    ]);
  });

  it('getOfflineSyncUrls_unknownInstance_onlyLoStateLinkWithEmptyInstanceId', () => {
    expect(getOfflineSyncUrls(courseLo(), undefined)).toEqual([
      'https://alm.test/users/user:9/playerLOState?loId=course:1&loInstanceId=',
    ]);
    expect(getOfflineSyncUrls(courseLo(), 'nope')).toEqual([
      'https://alm.test/users/user:9/playerLOState?loId=course:1&loInstanceId=nope',
    ]);
  });

  it('getOfflineSyncUrls_nonCourse_resetLinkHasEmptyCourseId', () => {
    const links = getOfflineSyncUrls(courseLo({ loType: 'jobAid' }), 'course:1_2');
    expect(links[4]).toBe(
      `https://alm.test/users/user:9/moduleReset?loId=&loResourceId=res:1&i_qp_reset=false&i_qp_started_time=${T0}&close=false`
    );
  });

  it('getOfflineSyncUrls_usesUserIdFromStore', () => {
    mockState = { user: { id: 'other:1' } };
    expect(getOfflineSyncUrls(courseLo(), undefined)[0]).toBe(
      'https://alm.test/users/other:1/playerLOState?loId=course:1&loInstanceId='
    );
  });

  it('getOfflineSyncUrls_duplicateModules_dedupesLinks', () => {
    const lo = courseLo();
    lo.instances[0].loResources = [lo.instances[0].loResources[1], lo.instances[0].loResources[1]];
    expect(getOfflineSyncUrls(lo, 'course:1_2')).toHaveLength(5);
  });
});

describe('generateAllOverviewLinksForLO', () => {
  const overview = (id: string) =>
    `https://alm.test/primeapi/v2/learningObjects/${encodeURIComponent(id)}?enforcedFields%5BlearningObject%5D=products%2Croles&include=${encodeURIComponent(INCLUDES)}`;

  it('generateAllOverviewLinksForLO_nullLo_returnsEmpty', () => {
    expect(generateAllOverviewLinksForLO(null as any, 'i')).toEqual([]);
  });

  it('generateAllOverviewLinksForLO_course_singleEncodedOverviewLinkIgnoringSubLos', () => {
    const lo: any = { id: 'course:1', loType: 'course', subLOs: [{ id: 'course:9', loType: 'course' }] };
    expect(generateAllOverviewLinksForLO(lo, 'course:1_2')).toEqual([overview('course:1')]);
  });

  it.each(['learningProgram', 'certification'])('generateAllOverviewLinksForLO_%s_recursesIntoSubLos', type => {
    const lo: any = {
      id: 'lp:1',
      loType: type,
      subLOs: [
        { id: 'course:2', loType: 'course', instances: [{ id: 'course:2_1' }] },
        {
          id: 'cert:3',
          loType: 'certification',
          subLOs: [{ id: 'course:4', loType: 'course' }],
        },
      ],
    };
    expect(generateAllOverviewLinksForLO(lo, 'lp:1_1')).toEqual([
      overview('lp:1'),
      overview('course:2'),
      overview('cert:3'),
      overview('course:4'),
    ]);
  });

  it('generateAllOverviewLinksForLO_lpWithoutSubLos_justItself', () => {
    expect(
      generateAllOverviewLinksForLO({ id: 'lp:1', loType: 'learningProgram' } as any, '')
    ).toEqual([overview('lp:1')]);
  });
});

describe('fetchLoWithSubLos', () => {
  it('fetchLoWithSubLos_success_requestsLoWithSubLoIncludesAndReturnsParsedLo', async () => {
    asMock(RestAdapter.get).mockResolvedValue('raw');
    asMock(JsonApiParse).mockReturnValue({ learningObject: { id: 'lp:1' } });
    await expect(fetchLoWithSubLos('lp:1')).resolves.toEqual({ id: 'lp:1' });
    expect(RestAdapter.get).toHaveBeenCalledWith({
      url: 'https://prime.test/primeapi/v2//learningObjects/lp:1',
      params: { include: INCLUDES },
    });
    expect(JsonApiParse).toHaveBeenCalledWith('raw');
  });

  it('fetchLoWithSubLos_requestFails_swallowsErrorAndParsesUndefined', async () => {
    asMock(RestAdapter.get).mockRejectedValue(new Error('net'));
    asMock(JsonApiParse).mockReturnValue({ learningObject: undefined });
    await expect(fetchLoWithSubLos('lp:1')).resolves.toBeUndefined();
    expect(JsonApiParse).toHaveBeenCalledWith(undefined);
  });
});

describe('validateUrls', () => {
  const respond = (...statuses: number[]) => {
    const f = jest.fn();
    statuses.forEach(s => f.mockResolvedValueOnce({ status: s }));
    (global as any).fetch = f;
    return f;
  };
  const run = async (urls: string[]) => {
    const p = validateUrls(urls);
    await jest.advanceTimersByTimeAsync(urls.length * 100 + 100);
    return p;
  };

  it('validateUrls_allSuccessful_trueAndTokenAppended', async () => {
    const f = respond(200, 204, 299);
    expect(await run(['https://a/x', 'https://a/y?z=1', 'https://a/w'])).toBe(true);
    expect(f.mock.calls.map(c => c[0])).toEqual([
      'https://a/x?access_token=tok',
      'https://a/y?z=1&access_token=tok',
      'https://a/w?access_token=tok',
    ]);
  });

  it('validateUrls_emptyList_true', async () => {
    const f = respond();
    expect(await run([])).toBe(true);
    expect(f).not.toHaveBeenCalled();
  });

  it('validateUrls_usesCurrentAccessToken', async () => {
    mockAccessToken = 'other-token';
    const f = respond(200);
    await run(['https://a/x']);
    expect(f).toHaveBeenCalledWith('https://a/x?access_token=other-token');
  });

  it('validateUrls_rateUrls_areNotFetched', async () => {
    const f = respond(200);
    expect(await run(['https://a/rate/1', 'https://a/ok'])).toBe(true);
    expect(f).toHaveBeenCalledTimes(1);
    expect(f).toHaveBeenCalledWith('https://a/ok?access_token=tok');
  });

  it.each([199, 300, 404, 500])('validateUrls_status%i_falseAndLogsOffendingUrl', async status => {
    respond(200, status);
    expect(await run(['https://a/ok', 'https://a/bad'])).toBe(false);
    expect(console.log).toHaveBeenCalledWith('Invalid URL: ', 'https://a/bad');
  });

  it('validateUrls_boundaryStatuses200And299_valid', async () => {
    respond(200, 299);
    expect(await run(['https://a/1', 'https://a/2'])).toBe(true);
  });

  it('validateUrls_failureIndexIgnoresFilteredRateUrls', async () => {
    respond(200, 500);
    expect(await run(['https://a/rate', 'https://a/ok', 'https://a/bad'])).toBe(false);
    expect(console.log).toHaveBeenCalledWith('Invalid URL: ', 'https://a/bad');
  });

  it('validateUrls_fetchRejects_falseAndLogsError', async () => {
    const err = new Error('offline');
    (global as any).fetch = jest.fn().mockRejectedValue(err);
    expect(await run(['https://a/x'])).toBe(false);
    expect(console.log).toHaveBeenCalledWith('Error while validating urls: ', err);
  });

  it('validateUrls_requestsAreStaggeredByHundredMsPerIndex', async () => {
    const f = respond(200, 200, 200);
    const p = validateUrls(['https://a/1', 'https://a/2', 'https://a/3']);
    await jest.advanceTimersByTimeAsync(0);
    expect(f).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(99);
    expect(f).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(f).toHaveBeenCalledTimes(2);
    await jest.advanceTimersByTimeAsync(100);
    expect(f).toHaveBeenCalledTimes(3);
    expect(await p).toBe(true);
  });
});

describe('getDownloadLinks', () => {
  const user: any = { id: 'user:9', account: { id: 'acc:5' } };
  const course = (over: any = {}) =>
    courseLo({
      instances: [
        {
          id: 'course:1_2',
          enrollment: { id: 'ienr:2', state: 'ENROLLED' },
          loResources: [
            { id: 'res:1', resources: [{ id: 'r1', contentType: 'PDF', location: 'https://x/a.pdf' }] },
          ],
        },
      ],
      imageUrl: 'https://img/c.png',
      ...over,
    });
  const courseDownloads = (id: string, inst: string) => [
    `https://alm.test/primeapi/v2/learningObjects/${encodeURIComponent(id)}?enforcedFields%5BlearningObject%5D=products%2Croles&include=${encodeURIComponent(INCLUDES)}`,
    `https://alm.test/primeapi/v2/learningObjects/${encodeURIComponent(id)}/instances/${encodeURIComponent(inst)}/summary`,
    `https://alm.test/primeapi/v2/learningObjects/${encodeURIComponent(id)}/note?include=loResource`,
    `https://alm.test/primeapi/v2/learningObjects/${encodeURIComponent(id)}/enrollmentMeta`,
  ];

  it('getDownloadLinks_noInstanceAndNoEnrollment_returnsEmptyPayload', async () => {
    const lo: any = { id: 'course:5', loType: 'course' };
    expect(await getDownloadLinks(lo, '', user)).toEqual([
      { id: 'course:5', overviewLink: '', loLinks: [], playerLinks: [], resources: [], imageLinks: [] },
    ]);
  });

  it('getDownloadLinks_singleEnrolledCourseInstance_buildsPayload', async () => {
    const [payload] = await getDownloadLinks(course(), 'course:1_2', user);
    const downloads = [...courseDownloads('course:1', 'course:1_2'), 'https://img/c.png'];
    expect(payload.id).toBe('course:1');
    expect(payload.loLinks).toEqual(downloads);
    expect(payload.overviewLink).toBe(downloads[0]);
    expect(payload.resources).toEqual([
      { id: 'r1', contentType: 'PDF', resourceLink: 'https://x/a.pdf' },
    ]);
    expect(payload.imageLinks).toEqual(['https://img/c.png']);
    expect(payload.playerLinks).toContain(
      `${H}enrollments/ienr:2?include=loResourceGrades,loInstance.loResources.resources`
    );
    expect(payload.playerLinks).toContain(`${H}users/user:9/playerLOState?loId=course:1&loInstanceId=course:1_2`);
    expect(payload.playerLinks).toContain(`${H}account/acc:5/course/2/canStart?is_player=true&i_qp_root_lp_id=&i_qp_course_instance_id=2&i_qp_lp_id=&i_qp_cert_id=`.replace('/course/2/', '/course/1/'));
  });

  it('getDownloadLinks_instanceEnrollmentMissing_fallsBackToLoEnrollmentId', async () => {
    const lo = course();
    lo.instances[0].enrollment = undefined;
    const [payload] = await getDownloadLinks(lo, 'course:1_2', user);
    expect(payload.playerLinks).toContain(
      `${H}enrollments/enr:1?include=loResourceGrades,loInstance.loResources.resources`
    );
  });

  it('getDownloadLinks_unenrolledInstanceUsesCallerInstanceId', async () => {
    const lo = course({ enrollment: undefined });
    lo.instances[0].enrollment = undefined;
    const [payload] = await getDownloadLinks(lo, 'course:1_2', user);
    expect(payload.loLinks?.[1]).toContain('/instances/course%3A1_2/summary');
  });

  it('getDownloadLinks_learningProgram_usesLpLinkBuilders', async () => {
    const lp: any = {
      id: 'lp:1',
      loType: 'learningProgram',
      subLOs: [],
      instances: [{ id: 'lp:1_3', enrollment: { state: 'STARTED' } }],
    };
    const [payload] = await getDownloadLinks(lp, '', user);
    expect(payload.loLinks).toHaveLength(2);
    expect(payload.loLinks?.[1]).toBe(
      'https://alm.test/primeapi/v2/learningObjects/lp%3A1/instances/lp%3A1_3/summary'
    );
    expect(payload.overviewLink).toBe(payload.loLinks?.[0]);
    expect(payload.playerLinks?.[0]).toBe(
      `${H}learningObjects/lp:1?include=enrollment.loInstance,subLOs.enrollment.loInstance.loResources.resources`
    );
    expect(payload.playerLinks).toHaveLength(5);
    expect(payload.resources).toEqual([]);
  });

  it('getDownloadLinks_learningProgramWithCourseSubLo_collectsSubLoResourcesImagesAndPlayerLinks', async () => {
    const sub = courseLo({
      id: 'course:2',
      imageUrl: 'https://img/sub.png',
      enrollment: { id: 'enr:sub', loInstance: { id: 'course:2_7' } },
      instances: [
        {
          id: 'course:2_7',
          loResources: [{ id: 'res:7', resources: [{ id: 'r7', contentType: 'PDF', location: 'https://x/sub.pdf' }] }],
        },
      ],
    });
    const lp: any = {
      id: 'lp:1',
      loType: 'learningProgram',
      imageUrl: 'https://img/lp.png',
      subLOs: [sub],
      instances: [{ id: 'lp:1_3', enrollment: { state: 'STARTED' } }],
    };
    const [payload] = await getDownloadLinks(lp, '', user);
    expect(payload.resources).toEqual([{ id: 'r7', contentType: 'PDF', resourceLink: 'https://x/sub.pdf' }]);
    expect(payload.imageLinks).toEqual(['https://img/lp.png', 'https://img/sub.png']);
    expect(payload.playerLinks).toContain(`${H}users/user:9/playerLOState?loId=course:2&loInstanceId=course:2_7`);
    expect(payload.playerLinks).not.toContain(`${H}users/acc:5/playerLOState?loId=course:2&loInstanceId=course:2_7`);
  });

  it('getDownloadLinks_certification_usesLpLinkBuilders', async () => {
    const cert: any = {
      id: 'cert:1',
      loType: 'certification',
      subLOs: [],
      instances: [{ id: 'cert:1_3', enrollment: { state: 'COMPLETED' } }],
    };
    const [payload] = await getDownloadLinks(cert, '', user);
    expect(payload.playerLinks).toHaveLength(5);
    expect(payload.loLinks).toHaveLength(2);
  });

  it('getDownloadLinks_otherLoType_hasNoLinks', async () => {
    const job: any = { id: 'job:1', loType: 'jobAid', instances: [{ id: 'job:1_1', enrollment: { state: 'ENROLLED' } }] };
    expect(await getDownloadLinks(job, '', user)).toEqual([
      { id: 'job:1', overviewLink: undefined, loLinks: [], playerLinks: [], resources: [], imageLinks: [] },
    ]);
  });

  describe('multiple enrolled instances are merged', () => {
    const multi = () =>
      course({
        instances: [
          {
            id: 'course:1_2',
            enrollment: { id: 'ienr:2', state: 'ENROLLED' },
            loResources: [
              { id: 'res:1', resources: [{ id: 'r1', contentType: 'PDF', location: 'https://x/a.pdf' }] },
              { id: 'res:s', resources: [{ id: 'rs', contentType: 'PDF', location: 'https://x/shared.pdf' }] },
            ],
          },
          {
            id: 'course:1_3',
            enrollment: { id: 'ienr:3', state: 'STARTED' },
            loResources: [
              { id: 'res:3', resources: [{ id: 'r3', contentType: 'PDF', location: 'https://x/c.pdf' }] },
              { id: 'res:s', resources: [{ id: 'rs', contentType: 'PDF', location: 'https://x/shared.pdf' }] },
            ],
          },
          { id: 'course:1_4', enrollment: { id: 'ienr:4', state: 'PENDING_APPROVAL' }, loResources: [] },
        ],
      });

    it('getDownloadLinks_twoActiveInstances_returnsSingleMergedLink', async () => {
      const result = await getDownloadLinks(multi(), 'ignored', user);
      expect(result).toHaveLength(1);
      const m = result[0];
      expect(m.id).toBe('course:1');
      expect(m.overviewLink).toBe(courseDownloads('course:1', 'course:1_2')[0]);
    });

    it('getDownloadLinks_merged_loLinksUnionWithoutDuplicatesFirstInstanceFirst', async () => {
      const [m] = await getDownloadLinks(multi(), '', user);
      expect(m.loLinks).toEqual([
        ...courseDownloads('course:1', 'course:1_2'),
        'https://img/c.png',
        `https://alm.test/primeapi/v2/learningObjects/course%3A1/instances/course%3A1_3/summary`,
      ]);
    });

    it('getDownloadLinks_merged_resourcesDedupedByIdLinkAndType', async () => {
      const [m] = await getDownloadLinks(multi(), '', user);
      expect(m.resources).toEqual([
        { id: 'r1', contentType: 'PDF', resourceLink: 'https://x/a.pdf' },
        { id: 'rs', contentType: 'PDF', resourceLink: 'https://x/shared.pdf' },
        { id: 'r3', contentType: 'PDF', resourceLink: 'https://x/c.pdf' },
      ]);
    });

    it('getDownloadLinks_merged_sameLinkAndTypeButDifferentIdAreKept', async () => {
      const lo = multi();
      lo.instances[1].loResources[1].resources = [
        { id: 'rs-other', contentType: 'PDF', location: 'https://x/shared.pdf' },
      ];
      const [m] = await getDownloadLinks(lo, '', user);
      expect(m.resources?.filter(r => r.resourceLink === 'https://x/shared.pdf').map(r => r.id)).toEqual(['rs', 'rs-other']);
    });

    it('getDownloadLinks_merged_resourcesWithSameIdButDifferentLinkOrTypeAreKept', async () => {
      const lo = multi();
      lo.instances[1].loResources[1].resources = [
        { id: 'rs', contentType: 'PDF', location: 'https://x/other.pdf' },
        { id: 'rs', contentType: 'DOC', location: 'https://x/shared.pdf' },
      ];
      const [m] = await getDownloadLinks(lo, '', user);
      expect(m.resources).toHaveLength(5);
    });

    it('getDownloadLinks_merged_playerAndImageLinksDeduped', async () => {
      const [m] = await getDownloadLinks(multi(), '', user);
      expect(new Set(m.playerLinks).size).toBe(m.playerLinks?.length);
      expect(m.imageLinks).toEqual(['https://img/c.png']);
      expect(m.playerLinks).toContain(`${H}enrollments/ienr:2?include=loResourceGrades,loInstance.loResources.resources`);
      expect(m.playerLinks).toContain(`${H}enrollments/ienr:3?include=loResourceGrades,loInstance.loResources.resources`);
      expect(m.playerLinks?.some(l => l.includes('ienr:4'))).toBe(false);
    });

    it('getDownloadLinks_merged_instanceWithoutEnrollmentDoesNotCount', async () => {
      const lo = multi();
      lo.instances[1].enrollment = undefined;
      const result = await getDownloadLinks(lo, '', user);
      expect(result[0].loLinks).toHaveLength(5);
    });
  });
});

describe('deleteDownloadedContentForTraining', () => {
  const user: any = { id: 'user:9', account: { id: 'acc:5' } };
  const lo = () => courseLo({ instances: [{ id: 'course:1_2', enrollment: { state: 'ENROLLED' }, loResources: [] }] });

  it('noUser_resolvesWithoutAnyEffect', async () => {
    await deleteDownloadedContentForTraining(lo(), 'course:1_2', undefined);
    expect(sendEventsToApp).not.toHaveBeenCalled();
    expect(store.dispatch).not.toHaveBeenCalled();
  });

  it('webMode_resolvesWithoutAnyEffect', async () => {
    mockState.appState.appMode = 'WEB';
    await deleteDownloadedContentForTraining(lo(), 'course:1_2', user);
    expect(sendEventsToApp).not.toHaveBeenCalled();
    expect(store.dispatch).not.toHaveBeenCalled();
  });

  it('insideApp_sendsDeleteEventWithLinksThenDispatchesDeleteDownload', async () => {
    await deleteDownloadedContentForTraining(lo(), 'course:1_2', user);
    expect(sendEventsToApp).toHaveBeenCalledTimes(1);
    const [eventName, payload] = asMock(sendEventsToApp).mock.calls[0];
    expect(eventName).toBe('DeleteContent');
    expect(payload.offlineLinks).toHaveLength(1);
    expect(payload.offlineLinks[0].id).toBe('course:1');
    expect(payload.offlineLinks[0].playerLinks).toContain(
      `${H}users/user:9/playerLOState?loId=course:1&loInstanceId=course:1_2`
    );
    expect(store.dispatch).toHaveBeenCalledWith({
      type: 'DELETE_DOWNLOAD',
      value: { loId: 'course:1' },
    });
  });

  it('insideApp_unenrolledInstanceGivenByCaller_isUsedForLinks', async () => {
    const t = lo();
    t.instances[0].enrollment = undefined;
    t.enrollment = undefined;
    await deleteDownloadedContentForTraining(t, 'course:1_2', user);
    const links = asMock(sendEventsToApp).mock.calls[0][1].offlineLinks[0].loLinks;
    expect(links[1]).toContain('/instances/course%3A1_2/summary');
  });

  it('insideApp_emptyInstanceId_usesEnrollmentInstanceFallback', async () => {
    const t = lo();
    t.instances = [];
    t.enrollment = { id: 'enr:1', loInstance: { id: 'course:1_9' } };
    await deleteDownloadedContentForTraining(t, '', user);
    const links = asMock(sendEventsToApp).mock.calls[0][1].offlineLinks[0].loLinks;
    expect(links[1]).toContain('/instances/course%3A1_9/summary');
  });

  describe('requireInOfflineCatalog', () => {
    it('trainingNotInOfflineList_skips', async () => {
      mockState.catalog = { offlineTrainings: [{ id: 'course:other' }] };
      await deleteDownloadedContentForTraining(lo(), 'course:1_2', user, true);
      expect(sendEventsToApp).not.toHaveBeenCalled();
      expect(store.dispatch).not.toHaveBeenCalled();
    });

    it('noOfflineListAtAll_skips', async () => {
      mockState.catalog = {};
      await deleteDownloadedContentForTraining(lo(), 'course:1_2', user, true);
      expect(sendEventsToApp).not.toHaveBeenCalled();
    });

    it('trainingInOfflineList_deletes', async () => {
      mockState.catalog = { offlineTrainings: [{ id: 'course:other' }, { id: 'course:1' }] };
      await deleteDownloadedContentForTraining(lo(), 'course:1_2', user, true);
      expect(sendEventsToApp).toHaveBeenCalledTimes(1);
      expect(store.dispatch).toHaveBeenCalledTimes(1);
    });

    it('notRequired_ignoresOfflineList', async () => {
      mockState.catalog = { offlineTrainings: [] };
      await deleteDownloadedContentForTraining(lo(), 'course:1_2', user, false);
      expect(sendEventsToApp).toHaveBeenCalledTimes(1);
    });
  });
});
