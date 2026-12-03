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
/**
 * Unit tests for showDownloadButton in downloadUtils.ts
 * Covers the QUIZ/LTI/AI Coach content-type gating at both the instance level
 * (all LO types) and the sub-LO level (learning programs / certifications only).
 */
import { showDownloadButton } from '@utils/mobileAppUtils/downloadUtils';

describe('showDownloadButton', () => {
  const account = { enableECommerce: false } as any;

  const makeResource = (contentType: string) => ({ contentType }) as any;

  const makeInstance = (overrides: any = {}) =>
    ({
      enrollmentDeadline: null,
      loResources: [{ loResourceType: 'Content', resources: [makeResource('HTML')] }],
      isFlexible: false,
      ...overrides,
    }) as any;

  const instanceWithContentType = (contentType: string) =>
    makeInstance({
      loResources: [{ loResourceType: 'Content', resources: [makeResource(contentType)] }],
    });

  const makeLo = (overrides: any = {}) =>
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
      instances: [makeInstance()],
      ...overrides,
    }) as any;

  const NON_DOWNLOADABLE = ['QUIZ', 'LTI', 'AI_COACH'];

  it('returns true when no gating content types are present', () => {
    const lo = makeLo();
    expect(showDownloadButton(account, lo, lo.instances[0])).toBe(true);
  });

  describe('instance-level gating (applies to all LO types)', () => {
    it.each(NON_DOWNLOADABLE)('returns false when the instance has a %s resource', contentType => {
      const instance = instanceWithContentType(contentType);
      const lo = makeLo({ instances: [instance] });
      expect(showDownloadButton(account, lo, instance)).toBe(false);
    });
  });

  describe('sub-LO gating (learning programs / certifications)', () => {
    const makeParentWithSubLo = (loType: string, subLoInstance: any) =>
      makeLo({
        loType,
        subLOs: [{ prerequisiteLOs: [], instances: [subLoInstance] }],
      });

    it.each(NON_DOWNLOADABLE)(
      'returns false when a learning program sub-LO has a %s resource',
      contentType => {
        const lo = makeParentWithSubLo('learningProgram', instanceWithContentType(contentType));
        expect(showDownloadButton(account, lo, lo.instances[0])).toBe(false);
      }
    );

    it.each(NON_DOWNLOADABLE)(
      'returns false when a certification sub-LO has a %s resource',
      contentType => {
        const lo = makeParentWithSubLo('certification', instanceWithContentType(contentType));
        expect(showDownloadButton(account, lo, lo.instances[0])).toBe(false);
      }
    );

    it('returns true for a learning program whose sub-LOs have no gated content', () => {
      const lo = makeParentWithSubLo('learningProgram', makeInstance());
      expect(showDownloadButton(account, lo, lo.instances[0])).toBe(true);
    });

    it('returns false when a learning program sub-LO has prerequisites', () => {
      const lo = makeLo({
        loType: 'learningProgram',
        subLOs: [{ prerequisiteLOs: [{ id: 'course:prereq' }], instances: [makeInstance()] }],
      });
      expect(showDownloadButton(account, lo, lo.instances[0])).toBe(false);
    });

    // Regression for the loType branch fix: sub-LO gating is scoped to
    // LP/certification. A standalone course never enters the sub-LO loop, so a
    // (contrived) course carrying a gated sub-LO is not gated by that loop —
    // only the LP/certification branch applies sub-LO gating.
    it('does not apply sub-LO gating to a standalone course', () => {
      const lo = makeParentWithSubLo('course', instanceWithContentType('AI_COACH'));
      expect(showDownloadButton(account, lo, lo.instances[0])).toBe(true);
    });
  });

  describe('CR/VC exclusivity gating', () => {
    const LIVE_SESSION_TYPES = ['Classroom', 'Virtual Classroom', 'Activity'];

    const instanceWithContentTypes = (...contentTypes: string[]) =>
      makeInstance({
        loResources: [{ loResourceType: 'Content', resources: contentTypes.map(makeResource) }],
      });

    it.each(LIVE_SESSION_TYPES)('returns false when the course is exclusively %s', contentType => {
      const instance = instanceWithContentType(contentType);
      const lo = makeLo({ instances: [instance] });
      expect(showDownloadButton(account, lo, instance)).toBe(false);
    });

    it('returns false when the course only has Activity and Classroom/Virtual Classroom resources', () => {
      const instance = instanceWithContentTypes('Activity', 'Classroom', 'Virtual Classroom');
      const lo = makeLo({ instances: [instance] });
      expect(showDownloadButton(account, lo, instance)).toBe(false);
    });

    it.each(LIVE_SESSION_TYPES)(
      'returns true when a %s module is mixed with real downloadable content',
      contentType => {
        const instance = instanceWithContentTypes('HTML', contentType);
        const lo = makeLo({ instances: [instance] });
        expect(showDownloadButton(account, lo, instance)).toBe(true);
      }
    );

    it.each(LIVE_SESSION_TYPES)(
      'hides a learning program when a sub-LO is exclusively %s',
      contentType => {
        const lo = makeLo({
          loType: 'learningProgram',
          subLOs: [
            {
              prerequisiteLOs: [],
              instances: [instanceWithContentType(contentType)],
            },
          ],
        });
        expect(showDownloadButton(account, lo, lo.instances[0])).toBe(false);
      }
    );

    it.each(LIVE_SESSION_TYPES)(
      'does not hide a learning program when a sub-LO mixes %s with downloadable content',
      contentType => {
        const lo = makeLo({
          loType: 'learningProgram',
          subLOs: [
            { prerequisiteLOs: [], instances: [instanceWithContentTypes('HTML', contentType)] },
          ],
        });
        expect(showDownloadButton(account, lo, lo.instances[0])).toBe(true);
      }
    );

    it.each(LIVE_SESSION_TYPES)(
      'returns false when Content is exclusively %s even if a Pre Work module has downloadable content',
      contentType => {
        const instance = makeInstance({
          loResources: [
            { loResourceType: 'Content', resources: [makeResource(contentType)] },
            { loResourceType: 'Pre Work', resources: [makeResource('HTML')] },
          ],
        });
        const lo = makeLo({ instances: [instance] });
        expect(showDownloadButton(account, lo, instance)).toBe(false);
      }
    );

    it.each(LIVE_SESSION_TYPES)(
      'hides a learning program when a sub-LO has Content exclusively %s even if a Pre Work module has downloadable content',
      contentType => {
        const lo = makeLo({
          loType: 'learningProgram',
          subLOs: [
            {
              prerequisiteLOs: [],
              instances: [
                makeInstance({
                  loResources: [
                    { loResourceType: 'Content', resources: [makeResource(contentType)] },
                    { loResourceType: 'Pre Work', resources: [makeResource('HTML')] },
                  ],
                }),
              ],
            },
          ],
        });
        expect(showDownloadButton(account, lo, lo.instances[0])).toBe(false);
      }
    );
  });
});
