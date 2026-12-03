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
 * Shared JSON:API fixture builders for the CalendarWidget behaviour specs.
 * Dates are built from LOCAL components so month grids / day placement are the same
 * in every machine timezone.
 */

export interface SessionOpts {
  id: string;
  start: Date;
  end: Date;
  sessionName?: string;
  courseName?: string;
  courseType?: string;
  courseInstanceName?: string;
  enrolled?: boolean;
  enrolledToCourseInstance?: boolean;
  city?: string;
  roomName?: string;
  location?: string;
  loType?: string;
  courseId?: string;
  courseImageUrl?: string;
  sessionImageUrl?: string;
  instances?: Array<{ id: string; name: string }>;
  enrollmentState?: string;
}

/** local date/time -> Date (month is 1-based) */
export const local = (y: number, m: number, d: number, h = 12, min = 0) =>
  new Date(y, m - 1, d, h, min, 0, 0);

export interface CalendarPayload {
  data: any[];
  included: any[];
}

export const buildPayload = (sessions: SessionOpts[]): CalendarPayload => {
  const data: any[] = [];
  const included: any[] = [];
  sessions.forEach(s => {
    const courseId = s.courseId || `course:${s.id}`;
    const roomId = `room:${s.id}`;
    const instances = s.instances || [];
    const relationships: any = {
      course: { data: { id: courseId, type: 'learningObject' } },
    };
    if (s.city !== undefined || s.roomName !== undefined) {
      relationships.room = { data: { id: roomId, type: 'room' } };
      included.push({
        id: roomId,
        type: 'room',
        attributes: { roomName: s.roomName ?? 'Room 1', city: s.city },
      });
    }
    const courseRel: any = {
      instances: {
        data: instances.map(i => ({ id: i.id, type: 'learningObjectInstance' })),
      },
    };
    if (s.enrollmentState) {
      courseRel.enrollment = {
        data: { id: `enr:${s.id}`, type: 'learningObjectInstanceEnrollment' },
      };
      included.push({
        id: `enr:${s.id}`,
        type: 'learningObjectInstanceEnrollment',
        attributes: { state: s.enrollmentState },
      });
    }
    included.push({
      id: courseId,
      type: 'learningObject',
      attributes: { loType: s.loType || 'course', imageUrl: s.courseImageUrl },
      relationships: courseRel,
    });
    instances.forEach(i => {
      included.push({
        id: i.id,
        type: 'learningObjectInstance',
        relationships: {
          localizedMetadata: {
            data: [{ id: `lm:${i.id}`, type: 'localizedMetadata' }],
          },
        },
      });
      included.push({
        id: `lm:${i.id}`,
        type: 'localizedMetadata',
        attributes: { name: i.name },
      });
    });
    data.push({
      id: s.id,
      type: 'userCalendar',
      attributes: {
        dateStart: s.start.toISOString(),
        dateEnd: s.end.toISOString(),
        sessionName: s.sessionName ?? `Session ${s.id}`,
        courseName: s.courseName ?? `Course ${s.id}`,
        courseType: s.courseType ?? 'CR',
        courseInstanceName: s.courseInstanceName,
        enrolled: !!s.enrolled,
        enrolledToCourseInstance: !!s.enrolledToCourseInstance,
        location: s.location,
        imageUrl: s.sessionImageUrl,
      },
      relationships,
    });
  });
  return { data, included };
};

/** A 2h session on a single local day. */
export const daySession = (
  id: string,
  y: number,
  m: number,
  d: number,
  extra: Partial<SessionOpts> = {}
): SessionOpts => ({
  id,
  start: local(y, m, d, 10),
  end: local(y, m, d, 12),
  ...extra,
});
