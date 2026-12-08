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
jest.mock('@almLib/utils/global', () => ({
  getALMConfig: jest.fn(() => ({})),
}));

import {
  GetStore,
  JsonApiParse,
  JsonApiRelationshipUpdate,
  ObjectWrapper,
  Store,
  parseCommerceResponse,
  parseESResponse,
} from '@almLib/utils/jsonAPIAdapter';
import { getALMConfig } from '@almLib/utils/global';

const wrap = (type: string, id: string, store: Store, dataObj?: any) =>
  ObjectWrapper.GetWrapper(type, id, store, dataObj) as any;

describe('jsonAPIAdapter core', () => {
  beforeEach(() => {
    (getALMConfig as jest.Mock).mockReturnValue({ locale: 'fr-FR' });
  });

  describe('GetStore', () => {
    it('GetStore_calledTwice_returnsSameSingleton', () => {
      expect(GetStore()).toBe(GetStore());
      expect(GetStore()).toBeInstanceOf(Store);
    });
  });

  describe('Store', () => {
    it('put_sameIdDifferentTypes_keepsTypesSeparate', () => {
      const store = new Store();
      const a = { type: 'course', id: '1' };
      const b = { type: 'user', id: '1' };
      store.put(a);
      store.put(b);
      expect(store.get('course', '1')).toBe(a);
      expect(store.get('user', '1')).toBe(b);
    });

    it('put_sameTypeAndIdTwice_overwritesPrevious', () => {
      const store = new Store();
      const first = { type: 'course', id: '1', v: 1 };
      const second = { type: 'course', id: '1', v: 2 };
      store.put(first);
      store.put(second);
      expect(store.get('course', '1')).toBe(second);
    });

    it('put_twoIdsOfSameType_bothRetrievable', () => {
      const store = new Store();
      const a = { type: 'course', id: '1' };
      const b = { type: 'course', id: '2' };
      store.put(a);
      store.put(b);
      expect(store.get('course', '1')).toBe(a);
      expect(store.get('course', '2')).toBe(b);
    });
  });

  describe('ObjectWrapper.get', () => {
    it('get_idTypeAndStoreObject_returnsWrapperIdentityFields', () => {
      const store = new Store();
      const obj = { type: 'course', id: 'c1', attributes: { name: 'N' } };
      const w = wrap('course', 'c1', store, obj);
      expect(w.id).toBe('c1');
      expect(w.type).toBe('course');
      expect(w.__storedataobj).toBe(obj);
    });

    it('get_attributeValueNull_returnsNullWithoutFallingBackToRelationship', () => {
      const store = new Store();
      const w = wrap('c', '1', store, {
        type: 'c',
        id: '1',
        attributes: { owner: null },
        relationships: { owner: { data: { type: 'user', id: 'u1' } } },
      });
      expect(w.owner).toBeNull();
    });

    it('get_attributeExplicitlyUndefined_fallsBackToRelationship', () => {
      const store = new Store();
      const w = wrap('c', '1', store, {
        type: 'c',
        id: '1',
        attributes: { owner: undefined },
        relationships: { owner: { data: { type: 'user', id: 'u1' } } },
      });
      expect(w.owner.id).toBe('u1');
    });

    it('get_attributeAndRelationshipSameName_attributeWins', () => {
      const store = new Store();
      const w = wrap('c', '1', store, {
        type: 'c',
        id: '1',
        attributes: { owner: 'attr-owner' },
        relationships: { owner: { data: { type: 'user', id: 'u1' } } },
      });
      expect(w.owner).toBe('attr-owner');
    });

    it('get_falsyAttributeValues_returnedAsIs', () => {
      const store = new Store();
      const w = wrap('c', '1', store, {
        type: 'c',
        id: '1',
        attributes: { zero: 0, empty: '', no: false },
      });
      expect(w.zero).toBe(0);
      expect(w.empty).toBe('');
      expect(w.no).toBe(false);
    });

    it('get_unknownAttributeWithAttributesOnly_returnsUndefined', () => {
      const store = new Store();
      const w = wrap('c', '1', store, { type: 'c', id: '1', attributes: { a: 1 } });
      expect(w.missing).toBeUndefined();
      expect(w.toString).toBeUndefined();
    });

    it('get_noAttributesKeyButRelationships_resolvesRelationship', () => {
      const store = new Store();
      const w = wrap('c', '1', store, {
        type: 'c',
        id: '1',
        relationships: { owner: { data: { type: 'user', id: 'u9' } } },
      });
      expect(w.owner.id).toBe('u9');
      expect(w.owner.type).toBe('user');
    });

    it('get_snippetsAtTopLevel_returnsTopLevelSnippetsNotAttribute', () => {
      const store = new Store();
      const w = wrap('c', '1', store, {
        type: 'c',
        id: '1',
        snippets: ['top'],
        attributes: { snippets: ['attr'] },
      });
      expect(w.snippets).toEqual(['top']);
    });

    it('get_noDataObjectInStore_returnsUndefinedForOtherAttributesButKeepsIdAndType', () => {
      const store = new Store();
      const w = wrap('course', 'ghost', store);
      expect(w.id).toBe('ghost');
      expect(w.type).toBe('course');
      expect(w.name).toBeUndefined();
      expect(w.snippets).toBeUndefined();
      expect(w.__storedataobj).toBeUndefined();
    });

    it('get_dataObjAndStoreBothPresent_explicitDataObjWins', () => {
      const store = new Store();
      store.put({ type: 'c', id: '1', attributes: { name: 'stored' } });
      const w = wrap('c', '1', store, { type: 'c', id: '1', attributes: { name: 'explicit' } });
      expect(w.name).toBe('explicit');
    });

    it('get_noDataObjButStoreHasIt_usesStoredObject', () => {
      const store = new Store();
      store.put({ type: 'c', id: '1', attributes: { name: 'stored' } });
      expect(wrap('c', '1', store).name).toBe('stored');
    });

    it('get_transient_createdOnceAndSharedAcrossWrappersOfSameObject', () => {
      const store = new Store();
      const obj: any = { type: 'c', id: '1', attributes: {} };
      const w1 = wrap('c', '1', store, obj);
      expect(w1._transient).toEqual({});
      w1._transient.flag = 'x';
      const w2 = wrap('c', '1', store, obj);
      expect(w2._transient).toEqual({ flag: 'x' });
      expect(obj._transient).toBe(w1._transient);
    });

    it('get_transientAlreadyOnObject_isPreserved', () => {
      const store = new Store();
      const existing = { keep: true };
      const w = wrap('c', '1', store, { type: 'c', id: '1', _transient: existing });
      expect(w._transient).toBe(existing);
    });

    describe('relationship flattening', () => {
      it('get_arrayRelationship_returnsWrappersResolvedFromStoreByTypeAndId', () => {
        const store = new Store();
        store.put({ type: 'course', id: 'c1', attributes: { name: 'One' } });
        store.put({ type: 'course', id: 'c2', attributes: { name: 'Two' } });
        const w = wrap('lp', 'l1', store, {
          type: 'lp',
          id: 'l1',
          relationships: {
            courses: {
              data: [
                { type: 'course', id: 'c1' },
                { type: 'course', id: 'c2' },
              ],
            },
          },
        });
        const courses = w.courses;
        expect(Array.isArray(courses)).toBe(true);
        expect(courses).toHaveLength(2);
        expect(courses.map((c: any) => c.id)).toEqual(['c1', 'c2']);
        expect(courses.map((c: any) => c.name)).toEqual(['One', 'Two']);
      });

      it('get_emptyArrayRelationship_returnsEmptyArray', () => {
        const store = new Store();
        const w = wrap('lp', 'l1', store, {
          type: 'lp',
          id: 'l1',
          relationships: { courses: { data: [] } },
        });
        expect(w.courses).toEqual([]);
      });

      it('get_singleRelationship_returnsSingleWrapperNotArray', () => {
        const store = new Store();
        store.put({ type: 'account', id: 'a1', attributes: { name: 'Acme' } });
        const w = wrap('user', 'u1', store, {
          type: 'user',
          id: 'u1',
          relationships: { account: { data: { type: 'account', id: 'a1' } } },
        });
        expect(Array.isArray(w.account)).toBe(false);
        expect(w.account.id).toBe('a1');
        expect(w.account.type).toBe('account');
        expect(w.account.name).toBe('Acme');
      });

      it('get_relationshipWithNullData_returnsUndefined', () => {
        const store = new Store();
        const w = wrap('user', 'u1', store, {
          type: 'user',
          id: 'u1',
          relationships: { account: { data: null } },
        });
        expect(w.account).toBeUndefined();
      });

      it('get_relationshipWithoutDataKey_returnsUndefined', () => {
        const store = new Store();
        const w = wrap('user', 'u1', store, {
          type: 'user',
          id: 'u1',
          relationships: { account: { links: { self: '/x' } } },
        });
        expect(w.account).toBeUndefined();
      });

      it('get_relationshipNotPresent_returnsUndefined', () => {
        const store = new Store();
        const w = wrap('user', 'u1', store, {
          type: 'user',
          id: 'u1',
          relationships: { other: { data: null } },
        });
        expect(w.account).toBeUndefined();
      });

      it('get_dataObjectWithoutRelationshipsOrAttributes_returnsUndefined', () => {
        const store = new Store();
        const w = wrap('user', 'u1', store, { type: 'user', id: 'u1' });
        expect(w.account).toBeUndefined();
      });

      it('get_relationshipTargetNotInStore_returnsWrapperWithIdButNoAttributes', () => {
        const store = new Store();
        const w = wrap('user', 'u1', store, {
          type: 'user',
          id: 'u1',
          relationships: { account: { data: { type: 'account', id: 'missing' } } },
        });
        expect(w.account.id).toBe('missing');
        expect(w.account.name).toBeUndefined();
      });

      it('get_polymorphicArrayRelationship_resolvesEachEntryByItsOwnTypeEvenWithSameId', () => {
        const store = new Store();
        store.put({ type: 'course', id: '7', attributes: { name: 'A course' } });
        store.put({ type: 'learningProgram', id: '7', attributes: { name: 'A program' } });
        const w = wrap('lo', 'x', store, {
          type: 'lo',
          id: 'x',
          relationships: {
            subLOs: {
              data: [
                { type: 'course', id: '7' },
                { type: 'learningProgram', id: '7' },
              ],
            },
          },
        });
        expect(w.subLOs.map((s: any) => [s.type, s.name])).toEqual([
          ['course', 'A course'],
          ['learningProgram', 'A program'],
        ]);
      });

      it('get_circularRelationships_resolveLazilyWithoutInfiniteRecursion', () => {
        const store = new Store();
        const a = {
          type: 'node',
          id: 'a',
          attributes: { name: 'A' },
          relationships: { peer: { data: { type: 'node', id: 'b' } } },
        };
        const b = {
          type: 'node',
          id: 'b',
          attributes: { name: 'B' },
          relationships: { peer: { data: { type: 'node', id: 'a' } } },
        };
        store.put(a);
        store.put(b);
        const w = wrap('node', 'a', store, a);
        expect(w.peer.name).toBe('B');
        expect(w.peer.peer.name).toBe('A');
        expect(w.peer.peer.peer.name).toBe('B');
      });
    });
  });

  describe('ObjectWrapper.set', () => {
    it('set_existingAttribute_updatesAttributeAndLeavesSameNamedRelationshipUntouched', () => {
      const store = new Store();
      const rel = { data: { type: 'user', id: 'u1' } };
      const obj = {
        type: 'c',
        id: '1',
        attributes: { owner: 'old' },
        relationships: { owner: rel },
      };
      const w = wrap('c', '1', store, obj);
      w.owner = 'new';
      expect(obj.attributes.owner).toBe('new');
      expect(obj.relationships.owner).toBe(rel);
      expect(w.owner).toBe('new');
    });

    it('set_existingRelationship_replacesRelationshipWithGivenValue', () => {
      const store = new Store();
      const obj: any = {
        type: 'c',
        id: '1',
        attributes: { name: 'n' },
        relationships: { owner: { data: { type: 'user', id: 'u1' } } },
      };
      const w = wrap('c', '1', store, obj);
      const replacement = { data: { type: 'user', id: 'u2' } };
      w.owner = replacement;
      expect(obj.relationships.owner).toBe(replacement);
      expect(w.owner.id).toBe('u2');
    });

    it('set_unknownAttribute_doesNotCreateAnything', () => {
      const store = new Store();
      const obj: any = {
        type: 'c',
        id: '1',
        attributes: { name: 'n' },
        relationships: { owner: { data: null } },
      };
      const w = wrap('c', '1', store, obj);
      w.brandNew = 'x';
      expect(obj.attributes).toEqual({ name: 'n' });
      expect(obj.relationships).toEqual({ owner: { data: null } });
    });

    it('set_relationshipsOnlyObjectWithAttributeMissing_updatesRelationship', () => {
      const store = new Store();
      const obj: any = {
        type: 'c',
        id: '1',
        relationships: { owner: { data: null } },
      };
      const w = wrap('c', '1', store, obj);
      w.owner = { data: { type: 'user', id: 'u3' } };
      expect(w.owner.id).toBe('u3');
    });

    it('set_dataObjectMissing_isNoopAndDoesNotThrow', () => {
      const store = new Store();
      const w = wrap('c', 'ghost', store);
      expect(() => {
        w.name = 'x';
      }).not.toThrow();
      expect(w.name).toBeUndefined();
    });
  });

  describe('JsonApiRelationshipUpdate', () => {
    it('JsonApiRelationshipUpdate_existingObject_pointsRelationshipAtNewRef', () => {
      const store = GetStore();
      store.put({
        type: 'rel-base',
        id: 'b1',
        attributes: {},
        relationships: { owner: { data: { type: 'user', id: 'old' } } },
      });
      store.put({ type: 'user', id: 'new-user', attributes: { name: 'New' } });

      JsonApiRelationshipUpdate(
        { type: 'rel-base', id: 'b1' } as any,
        { type: 'user', id: 'new-user' } as any,
        'owner'
      );

      expect(store.get('rel-base', 'b1').relationships.owner).toEqual({
        data: { type: 'user', id: 'new-user' },
      });
      const w = wrap('rel-base', 'b1', store);
      expect(w.owner.id).toBe('new-user');
      expect(w.owner.name).toBe('New');
    });

    it('JsonApiRelationshipUpdate_newRelationshipName_addsRelationship', () => {
      const store = GetStore();
      store.put({ type: 'rel-base', id: 'b2', attributes: {}, relationships: {} });
      JsonApiRelationshipUpdate(
        { type: 'rel-base', id: 'b2' } as any,
        { type: 'badge', id: 'g1' } as any,
        'badge'
      );
      expect(wrap('rel-base', 'b2', store).badge.id).toBe('g1');
    });
  });

  describe('JsonApiParse', () => {
    it('JsonApiParse_singleObject_exposesWrappedAttributesUnderTypeKey', () => {
      const result: any = JsonApiParse({
        data: { type: 'single-t', id: 's1', attributes: { name: 'Test' } },
        included: [],
      });
      expect(result['single-tList']).toBeUndefined();
      expect(result['single-t'].id).toBe('s1');
      expect(result['single-t'].type).toBe('single-t');
      expect(result['single-t'].name).toBe('Test');
    });

    it('JsonApiParse_stringInput_parsedBeforeWrapping', () => {
      const result: any = JsonApiParse(
        JSON.stringify({ data: { type: 'str-t', id: 'x1', attributes: { name: 'FromString' } } })
      );
      expect(result['str-t'].name).toBe('FromString');
      expect(result['str-t'].id).toBe('x1');
    });

    it('JsonApiParse_linksAndMeta_passedThroughUnchanged', () => {
      const links = { next: 'n', prev: 'p' };
      const meta = { count: 3 };
      const single: any = JsonApiParse({ data: { type: 'lm-t', id: '1' }, links, meta });
      expect(single.links).toBe(links);
      expect(single.meta).toBe(meta);
      const list: any = JsonApiParse({ data: [{ type: 'lm-t', id: '1' }], links, meta });
      expect(list.links).toBe(links);
      expect(list.meta).toBe(meta);
    });

    it('JsonApiParse_noData_returnsOnlyLinksAndMeta', () => {
      const result: any = JsonApiParse({ meta: { total: 0 }, links: { self: 's' } });
      expect(result).toEqual({ links: { self: 's' }, meta: { total: 0 } });
      const nullData: any = JsonApiParse({ data: null, meta: { total: 0 } });
      expect(nullData).toEqual({ links: undefined, meta: { total: 0 } });
    });

    it('JsonApiParse_emptyArrayData_returnsNoListKey', () => {
      const result: any = JsonApiParse({ data: [], links: { self: 's' } });
      expect(Object.keys(result).sort()).toEqual(['links', 'meta']);
      expect(result.links).toEqual({ self: 's' });
    });

    it('JsonApiParse_arrayData_keyedByFirstItemTypePlusListAndWrapsEveryItem', () => {
      const result: any = JsonApiParse({
        data: [
          { type: 'arr-t', id: '1', attributes: { name: 'one' } },
          { type: 'arr-t', id: '2', attributes: { name: 'two' } },
          { type: 'arr-t', id: '3', attributes: { name: 'three' } },
        ],
      });
      expect(result['arr-tList'].map((o: any) => [o.id, o.name])).toEqual([
        ['1', 'one'],
        ['2', 'two'],
        ['3', 'three'],
      ]);
      expect(result['arr-t']).toBeUndefined();
    });

    it('JsonApiParse_arrayDataMixedTypes_firstItemTypeNamesTheList', () => {
      const result: any = JsonApiParse({
        data: [
          { type: 'first-t', id: '1' },
          { type: 'second-t', id: '2' },
        ],
      });
      expect(Object.keys(result).sort()).toEqual(['first-tList', 'links', 'meta']);
      expect(result['first-tList'].map((o: any) => o.type)).toEqual(['first-t', 'second-t']);
    });

    it('JsonApiParse_includedObjects_resolvableThroughRelationshipsOfSingleData', () => {
      const result: any = JsonApiParse({
        data: {
          type: 'inc-user',
          id: 'u1',
          attributes: { name: 'Ann' },
          relationships: { account: { data: { type: 'inc-account', id: 'a1' } } },
        },
        included: [{ type: 'inc-account', id: 'a1', attributes: { name: 'Acme' } }],
      });
      expect(result['inc-user'].account.id).toBe('a1');
      expect(result['inc-user'].account.name).toBe('Acme');
    });

    it('JsonApiParse_includedObjects_resolvableThroughRelationshipsOfArrayData', () => {
      const result: any = JsonApiParse({
        data: [
          {
            type: 'inc2-user',
            id: 'u1',
            relationships: { account: { data: { type: 'inc2-account', id: 'a1' } } },
          },
        ],
        included: [{ type: 'inc2-account', id: 'a1', attributes: { name: 'Acme2' } }],
      });
      expect(result['inc2-userList'][0].account.name).toBe('Acme2');
    });

    it('JsonApiParse_dataObjectsAreStored_soLaterResponsesCanResolveThem', () => {
      JsonApiParse({
        data: { type: 'persist-t', id: 'p1', attributes: { name: 'Persisted' } },
      });
      JsonApiParse({
        data: [{ type: 'persist-t', id: 'p2', attributes: { name: 'Persisted2' } }],
      });
      expect(GetStore().get('persist-t', 'p1').attributes.name).toBe('Persisted');
      expect(GetStore().get('persist-t', 'p2').attributes.name).toBe('Persisted2');
    });

    it('JsonApiParse_circularIncludedRelationships_parseAndTraverseLazily', () => {
      const result: any = JsonApiParse({
        data: {
          type: 'circ-t',
          id: 'a',
          attributes: { name: 'A' },
          relationships: { peer: { data: { type: 'circ-t', id: 'b' } } },
        },
        included: [
          {
            type: 'circ-t',
            id: 'b',
            attributes: { name: 'B' },
            relationships: { peer: { data: { type: 'circ-t', id: 'a' } } },
          },
        ],
      });
      expect(result['circ-t'].peer.name).toBe('B');
      expect(result['circ-t'].peer.peer.name).toBe('A');
    });

    describe('learningObject enrollment instance merge', () => {
      const build = (opts: {
        instances?: any;
        enrollment?: any;
        included?: any[];
        type?: string;
      }) => {
        const relationships: any = {};
        if (opts.enrollment !== undefined) relationships.enrollment = opts.enrollment;
        if (opts.instances !== undefined) relationships.instances = opts.instances;
        return {
          data: {
            type: opts.type ?? 'learningObject',
            id: 'course:merge',
            attributes: {},
            relationships,
          },
          included: opts.included ?? [],
        };
      };
      const enrolledInstance = (instId: string) => ({
        type: 'learningObjectInstanceEnrollment',
        id: 'enr-1',
        relationships: { loInstance: { data: { type: 'learningObjectInstance', id: instId } } },
      });

      it('JsonApiParse_enrolledInstanceMissingFromInstances_isAppended', () => {
        const result: any = JsonApiParse(
          build({
            enrollment: { data: { type: 'learningObjectInstanceEnrollment', id: 'enr-1' } },
            instances: { data: [{ type: 'learningObjectInstance', id: 'inst-1' }] },
            included: [enrolledInstance('inst-2')],
          })
        );
        expect(result.learningObject.instances.map((i: any) => i.id)).toEqual([
          'inst-1',
          'inst-2',
        ]);
      });

      it('JsonApiParse_enrolledInstanceAlreadyInInstances_isNotDuplicated', () => {
        const result: any = JsonApiParse(
          build({
            enrollment: { data: { type: 'learningObjectInstanceEnrollment', id: 'enr-1' } },
            instances: {
              data: [
                { type: 'learningObjectInstance', id: 'inst-1' },
                { type: 'learningObjectInstance', id: 'inst-2' },
              ],
            },
            included: [enrolledInstance('inst-2')],
          })
        );
        expect(result.learningObject.instances.map((i: any) => i.id)).toEqual([
          'inst-1',
          'inst-2',
        ]);
      });

      it('JsonApiParse_enrollmentNotFoundInIncluded_instancesUnchanged', () => {
        const result: any = JsonApiParse(
          build({
            enrollment: { data: { type: 'learningObjectInstanceEnrollment', id: 'enr-zzz' } },
            instances: { data: [{ type: 'learningObjectInstance', id: 'inst-1' }] },
            included: [enrolledInstance('inst-2')],
          })
        );
        expect(result.learningObject.instances.map((i: any) => i.id)).toEqual(['inst-1']);
      });

      it('JsonApiParse_includedEnrollmentWithoutLoInstance_instancesUnchanged', () => {
        const result: any = JsonApiParse(
          build({
            enrollment: { data: { type: 'learningObjectInstanceEnrollment', id: 'enr-1' } },
            instances: { data: [{ type: 'learningObjectInstance', id: 'inst-1' }] },
            included: [{ type: 'learningObjectInstanceEnrollment', id: 'enr-1' }],
          })
        );
        expect(result.learningObject.instances.map((i: any) => i.id)).toEqual(['inst-1']);
      });

      it('JsonApiParse_noInstancesRelationship_doesNotThrowAndDoesNotCreateIt', () => {
        let result: any;
        expect(() => {
          result = JsonApiParse(
            build({
              enrollment: { data: { type: 'learningObjectInstanceEnrollment', id: 'enr-1' } },
              included: [enrolledInstance('inst-2')],
            })
          );
        }).not.toThrow();
        expect(result.learningObject.instances).toBeUndefined();
      });

      it('JsonApiParse_noEnrollmentRelationship_instancesUnchangedEvenIfIncludedHasMatch', () => {
        const result: any = JsonApiParse(
          build({
            instances: { data: [{ type: 'learningObjectInstance', id: 'inst-1' }] },
            included: [enrolledInstance('inst-2')],
          })
        );
        expect(result.learningObject.instances.map((i: any) => i.id)).toEqual(['inst-1']);
      });

      it('JsonApiParse_dataWithoutRelationshipsAtAll_doesNotThrow', () => {
        let result: any;
        expect(() => {
          result = JsonApiParse({
            data: { type: 'learningObject', id: 'course:bare', attributes: { name: 'Bare' } },
          });
        }).not.toThrow();
        expect(result.learningObject.name).toBe('Bare');
      });

      it('JsonApiParse_nonLearningObjectTypeWithEnrollment_isNotMerged', () => {
        const result: any = JsonApiParse(
          build({
            type: 'someOtherType',
            enrollment: { data: { type: 'learningObjectInstanceEnrollment', id: 'enr-1' } },
            instances: { data: [{ type: 'learningObjectInstance', id: 'inst-1' }] },
            included: [enrolledInstance('inst-2')],
          })
        );
        expect(result.someOtherType.instances.map((i: any) => i.id)).toEqual(['inst-1']);
      });
    });

    describe('searchResult responses', () => {
      const searchResults = (ids: string[], modelType: string) =>
        ids.map(id => ({ type: 'searchResult', id, attributes: { modelType } }));

      it('JsonApiParse_learningObjectSearch_listsIncludedLearningObjectsWithSnippets', () => {
        const result: any = JsonApiParse({
          data: [
            ...searchResults(['sr-lo:1', 'sr-lo:2'], 'learningObject').map((s, i) => ({
              ...s,
              attributes: { ...s.attributes, snippets: i === 0 ? ['hit one'] : undefined },
            })),
          ],
          included: [
            { type: 'learningObject', id: 'sr-lo:1', attributes: { name: 'LO One' } },
            { type: 'user', id: 'sr-u1', attributes: { name: 'ignored' } },
            { type: 'learningObject', id: 'sr-lo:2', attributes: { name: 'LO Two' } },
          ],
          links: { next: 'nx' },
        });
        expect(result.learningObjectList.map((o: any) => [o.id, o.name, o.snippets])).toEqual([
          ['sr-lo:1', 'LO One', ['hit one']],
          ['sr-lo:2', 'LO Two', []],
        ]);
        expect(result.searchResultList).toBeUndefined();
        expect(result.links).toEqual({ next: 'nx' });
      });

      it('JsonApiParse_learningObjectSearchWithNoLearningObjectsIncluded_fallsBackToPosts', () => {
        const result: any = JsonApiParse({
          data: searchResults(['sr-p:1'], 'learningObject'),
          included: [
            { type: 'user', id: 'sr-u2', attributes: { name: 'ignored' } },
            { type: 'post', id: 'sr-p1', attributes: { text: 'hello' } },
            { type: 'post', id: 'sr-p2', attributes: { text: 'world' } },
          ],
        });
        expect(result.postList.map((p: any) => [p.id, p.text])).toEqual([
          ['sr-p1', 'hello'],
          ['sr-p2', 'world'],
        ]);
        expect(result.learningObjectList).toBeUndefined();
      });

      it('JsonApiParse_learningObjectSearchWithNothingUsableIncluded_returnsNoList', () => {
        const result: any = JsonApiParse({
          data: searchResults(['sr-n:1'], 'learningObject'),
          included: [{ type: 'user', id: 'sr-u3' }],
        });
        expect(Object.keys(result).sort()).toEqual(['links', 'meta']);
      });

      it('JsonApiParse_learningObjectSearchWithoutIncluded_returnsNoListAndKeepsLinks', () => {
        const result: any = JsonApiParse({
          data: searchResults(['sr-x:1'], 'learningObject'),
          links: { next: 'abc' },
        });
        expect(Object.keys(result).sort()).toEqual(['links', 'meta']);
        expect(result.links).toEqual({ next: 'abc' });
      });

      it('JsonApiParse_nonLearningObjectSearchResults_wrapsSearchResultsKeyedByModelTypeList', () => {
        const result: any = JsonApiParse({
          data: searchResults(['sr-q:1', 'sr-q:2'], 'skill'),
          included: [{ type: 'learningObject', id: 'sr-q-lo', attributes: { name: 'x' } }],
        });
        expect(result.skillList.map((o: any) => [o.type, o.id])).toEqual([
          ['searchResult', 'sr-q:1'],
          ['searchResult', 'sr-q:2'],
        ]);
        expect(result.learningObjectList).toBeUndefined();
      });

      it('JsonApiParse_postSearchResultsWithEmptyIncluded_doesNotThrowAndReturnsNoList', () => {
        const result: any = JsonApiParse({
          data: searchResults(['sr-e:1'], 'learningObject'),
          included: [],
        });
        expect(Object.keys(result).sort()).toEqual(['links', 'meta']);
      });

      it('JsonApiParse_singleSearchResultObject_doesNotThrowAndYieldsNoTypedKey', () => {
        const result: any = JsonApiParse({
          data: { type: 'searchResult', id: 'sr-s:1', attributes: { modelType: 'learningObject' } },
          included: [{ type: 'learningObject', id: 'sr-s-lo' }],
          meta: { m: 1 },
        });
        expect(Object.keys(result).sort()).toEqual(['links', 'meta']);
        expect(result.meta).toEqual({ m: 1 });
      });
    });
  });

  describe('parseESResponse', () => {
    const esItem = (overrides: any = {}) => ({
      loId: 'course:1',
      deliveryType: 'Self Paced',
      loType: 'course',
      duration: 3600,
      authors: ['Ann', 'Bob'],
      dateCreated: '2020-01-01',
      publishDate: '2020-02-02',
      tags: ['t1', 't2'],
      thumbnailImageUrl: 'http://img',
      briefDescription: 'brief',
      name: 'ES Course',
      description: 'long desc',
      averageRating: 4.5,
      ratingsCount: 12,
      loSkillNames: ['skillA'],
      loSkillLevels: ['1'],
      loInstances: [],
      ...overrides,
    });

    it('parseESResponse_emptyResponse_returnsEmptyArray', () => {
      expect(parseESResponse([])).toEqual([]);
    });

    it('parseESResponse_fullItem_mapsEveryFieldIncludingLocalizedMetadataAndRating', () => {
      const [lo] = parseESResponse([esItem()] as any);
      expect(lo).toEqual({
        id: 'course:1',
        loFormat: 'Self Paced',
        loType: 'course',
        duration: 3600,
        authorNames: ['Ann', 'Bob'],
        dateCreated: '2020-01-01',
        datePublished: '2020-02-02',
        tags: ['t1', 't2'],
        imageUrl: 'http://img',
        localizedMetadata: [
          {
            _transient: '',
            description: 'brief',
            id: '',
            locale: 'fr-FR',
            name: 'ES Course',
            overview: 'long desc',
            richTextOverview: '',
            type: '',
          },
        ],
        rating: { averageRating: 4.5, ratingsCount: 12, id: '', _transient: '' },
        skills: [],
        skillNames: ['skillA'],
        instances: [],
      });
    });

    it('parseESResponse_noConfiguredLocale_fallsBackToEnglish', () => {
      (getALMConfig as jest.Mock).mockReturnValue({});
      const [lo] = parseESResponse([
        esItem({ loInstances: [{ id: 'i1', name: 'Inst', status: 'ENROLLED' }] }),
      ] as any);
      expect(lo.localizedMetadata[0].locale).toBe('en-US');
      expect(lo.instances[0].localizedMetadata[0].locale).toBe('en-US');
    });

    it('parseESResponse_loInstances_mappedInOrderWithLocalizedNameStateAndDeadline', () => {
      const [lo] = parseESResponse([
        esItem({
          loInstances: [
            { id: 'i1', name: 'Inst One', status: 'ENROLLED', completionDeadline: '2030-01-01' },
            { id: 'i2', name: 'Inst Two', status: 'COMPLETED' },
          ],
        }),
      ] as any);
      expect(lo.instances).toEqual([
        {
          localizedMetadata: [
            {
              _transient: '',
              description: '',
              id: '',
              locale: 'fr-FR',
              name: 'Inst One',
              overview: '',
              richTextOverview: '',
              type: '',
            },
          ],
          state: 'ENROLLED',
          completionDeadline: '2030-01-01',
          id: 'i1',
        },
        {
          localizedMetadata: [
            {
              _transient: '',
              description: '',
              id: '',
              locale: 'fr-FR',
              name: 'Inst Two',
              overview: '',
              richTextOverview: '',
              type: '',
            },
          ],
          state: 'COMPLETED',
          completionDeadline: undefined,
          id: 'i2',
        },
      ]);
    });

    it('parseESResponse_loInstancesMissing_instancesIsEmptyArray', () => {
      const [lo] = parseESResponse([esItem({ loInstances: undefined })] as any);
      expect(lo.instances).toEqual([]);
    });

    it('parseESResponse_multipleItems_preservesOrderAndDoesNotShareInstances', () => {
      const result = parseESResponse([
        esItem({ loId: 'course:1', loInstances: [{ id: 'a', name: 'A', status: 'S' }] }),
        esItem({ loId: 'course:2', loInstances: [{ id: 'b', name: 'B', status: 'S' }] }),
      ] as any);
      expect(result.map(l => l.id)).toEqual(['course:1', 'course:2']);
      expect(result.map(l => l.instances.map(i => i.id))).toEqual([['a'], ['b']]);
    });
  });

  describe('parseCommerceResponse option resolution', () => {
    const item = (overrides: any = {}) => ({
      sku: 'sku1',
      name: 'Commerce LO',
      description: { html: '<p>d</p>' },
      almduration: 120,
      almpublishdate: '2021-05-05',
      almthumbnailurl: 'http://thumb',
      almavgrating: '4',
      almratingscount: '25',
      ...overrides,
    });
    const filters = [
      {
        attribute_code: 'almskill',
        attribute_options: [
          { value: '10', label: 'Skill Ten' },
          { value: '20', label: 'Skill Twenty' },
        ],
      },
      {
        attribute_code: 'almdeliverytype',
        attribute_options: [
          { value: '1', label: 'Classroom' },
          { value: '2', label: 'Self Paced' },
        ],
      },
      {
        attribute_code: 'almlotype',
        attribute_options: [
          { value: '5', label: 'Course' },
          { value: '6', label: 'Learning Program' },
        ],
      },
    ];

    it('parseCommerceResponse_matchingFilters_resolvesLabelsAndScalarFields', () => {
      const [lo] = parseCommerceResponse(
        [
          item({
            almskill: '10,20',
            almdeliverytype: '2',
            almlotype: '6',
            almauthor: 'Ann, Bob',
            almtags: 'tagA',
          }),
        ] as any,
        filters as any
      );
      expect(lo.skillNames).toEqual(['Skill Ten', 'Skill Twenty']);
      expect(lo.loFormat).toBe('Self Paced');
      expect(lo.loType).toBe('Learning Program');
      expect(lo.authorNames).toEqual(['Ann', 'Bob']);
      expect(lo.tags).toEqual(['tagA']);
      expect(lo.id).toBe('sku1');
      expect(lo.duration).toBe(120);
      expect(lo.datePublished).toBe('2021-05-05');
      expect(lo.imageUrl).toBe('http://thumb');
      expect(lo.skills).toEqual([]);
      expect(lo.localizedMetadata).toEqual([
        {
          _transient: '',
          description: '<p>d</p>',
          id: '',
          locale: 'fr-FR',
          name: 'Commerce LO',
          overview: '',
          richTextOverview: '',
          type: '',
        },
      ]);
    });

    it('parseCommerceResponse_skillValueWithoutOption_isDroppedFromSkillNames', () => {
      const [lo] = parseCommerceResponse(
        [item({ almskill: '10,99,20' })] as any,
        filters as any
      );
      expect(lo.skillNames).toEqual(['Skill Ten', 'Skill Twenty']);
    });

    it('parseCommerceResponse_duplicateOptionValues_firstLabelWins', () => {
      const dup = [
        {
          attribute_code: 'almskill',
          attribute_options: [
            { value: '10', label: 'First' },
            { value: '10', label: 'Second' },
          ],
        },
      ];
      const [lo] = parseCommerceResponse([item({ almskill: '10' })] as any, dup as any);
      expect(lo.skillNames).toEqual(['First']);
    });

    it('parseCommerceResponse_duplicateFilterCodes_firstFilterWins', () => {
      const dup = [
        { attribute_code: 'almskill', attribute_options: [{ value: '10', label: 'First' }] },
        { attribute_code: 'almskill', attribute_options: [{ value: '10', label: 'Second' }] },
      ];
      const [lo] = parseCommerceResponse([item({ almskill: '10' })] as any, dup as any);
      expect(lo.skillNames).toEqual(['First']);
    });

    it('parseCommerceResponse_noSkillFilterOrNoSkills_skillNamesEmpty', () => {
      const [noFilter] = parseCommerceResponse([item({ almskill: '10' })] as any, []);
      expect(noFilter.skillNames).toEqual([]);
      const [noSkill] = parseCommerceResponse([item()] as any, filters as any);
      expect(noSkill.skillNames).toEqual([]);
    });

    it('parseCommerceResponse_deliveryTypeOrLoTypeWithoutMatch_leavesFieldsUndefined', () => {
      const [lo] = parseCommerceResponse(
        [item({ almdeliverytype: '9', almlotype: '9' })] as any,
        filters as any
      );
      expect(lo.loFormat).toBeUndefined();
      expect(lo.loType).toBeUndefined();
    });

    it('parseCommerceResponse_deliveryTypeAndLoTypeAbsent_leavesFieldsUndefined', () => {
      const [lo] = parseCommerceResponse([item()] as any, filters as any);
      expect(lo.loFormat).toBeUndefined();
      expect(lo.loType).toBeUndefined();
    });

    it('parseCommerceResponse_numericOptionValueMatchesStringItemValue_looseEquality', () => {
      const numeric = [
        { attribute_code: 'almdeliverytype', attribute_options: [{ value: 2, label: 'Numeric' }] },
        { attribute_code: 'almlotype', attribute_options: [{ value: 5, label: 'NumType' }] },
      ];
      const [lo] = parseCommerceResponse(
        [item({ almdeliverytype: '2', almlotype: '5' })] as any,
        numeric as any
      );
      expect(lo.loFormat).toBe('Numeric');
      expect(lo.loType).toBe('NumType');
    });

    it('parseCommerceResponse_ratings_parsedToIntegersOrZero', () => {
      const [parsed] = parseCommerceResponse([item({ almavgrating: '4', almratingscount: '25' })] as any);
      expect(parsed.rating).toEqual({ averageRating: 4, ratingsCount: 25, id: '', _transient: '' });
      const [truncated] = parseCommerceResponse([item({ almavgrating: '4.9' })] as any);
      expect(truncated.rating.averageRating).toBe(4);
      const [empty] = parseCommerceResponse([item({ almavgrating: '', almratingscount: undefined })] as any);
      expect(empty.rating.averageRating).toBe(0);
      expect(empty.rating.ratingsCount).toBe(0);
    });

    it('parseCommerceResponse_priceRange_usesFinalPriceValueElseUndefined', () => {
      const [priced] = parseCommerceResponse([
        item({ price_range: { maximum_price: { final_price: { value: 49.5 } } } }),
      ] as any);
      expect(priced.price).toBe(49.5);
      const [free] = parseCommerceResponse([
        item({ price_range: { maximum_price: { final_price: { value: 0 } } } }),
      ] as any);
      expect(free.price).toBeUndefined();
      const [none] = parseCommerceResponse([item()] as any);
      expect(none.price).toBeUndefined();
    });

    it('parseCommerceResponse_noConfiguredLocale_fallsBackToEnglish', () => {
      (getALMConfig as jest.Mock).mockReturnValue({});
      const [lo] = parseCommerceResponse([item()] as any);
      expect(lo.localizedMetadata[0].locale).toBe('en-US');
    });
  });
});
