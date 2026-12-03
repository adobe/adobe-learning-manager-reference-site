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
import * as translationService from '@utils/translationService';
import { getModuleFormatLabel, getModuleStatusPill } from '@utils/gradebookUtils';

const classes = {
  statusPillNeutral: 'neutral',
  statusPillSuccess: 'success',
  statusPillDanger: 'danger',
  statusPillInProgress: 'inprogress',
};

let spy: jest.SpyInstance;
beforeEach(() => {
  spy = jest
    .spyOn(translationService, 'GetTranslation')
    .mockImplementation(((key: string, flag?: boolean) => `T[${key}|${flag}]`) as any);
});

describe('getModuleStatusPill', () => {
  it.each([
    ['completedAndPassed', { completed: true, hasPassed: true, dateStarted: 'd' }, 'passed', 'success'],
    ['completedNotPassed', { completed: true, hasPassed: false, dateStarted: 'd' }, 'failed', 'danger'],
    ['completedPassUnset', { completed: true }, 'failed', 'danger'],
    ['startedNotCompleted', { completed: false, dateStarted: 'd', hasPassed: true }, 'inProgress', 'inprogress'],
    ['notStarted', { completed: false }, 'notStarted', 'neutral'],
    ['emptyGrade', {}, 'notStarted', 'neutral'],
  ])('getModuleStatusPill_%s_mapsLabelAndClass', (_n, grade, key, cls) => {
    expect(getModuleStatusPill(grade as any, classes)).toEqual({
      statusLabel: `T[alm.overview.gradebook.${key}|true]`,
      statusPillClass: cls,
    });
  });

  it('getModuleStatusPill_undefinedGrade_isNotStarted', () => {
    expect(getModuleStatusPill(undefined as any, classes)).toEqual({
      statusLabel: 'T[alm.overview.gradebook.notStarted|true]',
      statusPillClass: 'neutral',
    });
  });

  it('getModuleStatusPill_usesGivenClassesNotLiterals', () => {
    const custom = {
      statusPillNeutral: 'n1',
      statusPillSuccess: 's1',
      statusPillDanger: 'd1',
      statusPillInProgress: 'p1',
    };
    expect(getModuleStatusPill({ completed: true, hasPassed: true } as any, custom).statusPillClass).toBe('s1');
    expect(getModuleStatusPill({ completed: true, hasPassed: false } as any, custom).statusPillClass).toBe('d1');
    expect(getModuleStatusPill({ dateStarted: 'x' } as any, custom).statusPillClass).toBe('p1');
    expect(getModuleStatusPill({} as any, custom).statusPillClass).toBe('n1');
  });
});

describe('getModuleFormatLabel', () => {
  const label = (resourceType?: string, resourceSubType?: string) =>
    getModuleFormatLabel({ resourceType, resourceSubType } as any);

  it.each([
    ['Elearning', 'alm.catalog.card.self.paced'],
    ['Activity', 'alm.catalog.card.activity'],
    ['Blended', 'alm.catalog.card.blended'],
    ['Virtual Classroom', 'alm.catalog.card.virtual.classroom'],
    ['Classroom', 'alm.catalog.card.classroom'],
    ['Self Paced', 'alm.catalog.card.self.paced'],
  ])('getModuleFormatLabel_%s_translatesMappedKey', (type, key) => {
    expect(label(type, 'OTHER')).toBe(`T[${key}|true]`);
    expect(label(type)).toBe(`T[${key}|true]`);
  });

  it('getModuleFormatLabel_checklistSubType_usesChecklistKeyRegardlessOfType', () => {
    expect(label('Activity', 'CHECKLIST')).toBe('T[alm.catalog.card.checklistActivity|true]');
    expect(label('Elearning', 'CHECKLIST')).toBe('T[alm.catalog.card.checklistActivity|true]');
  });

  it('getModuleFormatLabel_unknownType_emptyAndNoTranslation', () => {
    expect(label('Mystery', 'OTHER')).toBe('');
    expect(label('Mystery', 'CHECKLIST')).toBe('');
    expect(spy).not.toHaveBeenCalled();
  });

  it('getModuleFormatLabel_missingType_emptyAndNoTranslation', () => {
    expect(label(undefined, 'CHECKLIST')).toBe('');
    expect(label('', 'CHECKLIST')).toBe('');
    expect(spy).not.toHaveBeenCalled();
  });
});
