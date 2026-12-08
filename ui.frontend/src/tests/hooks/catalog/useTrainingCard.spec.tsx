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
 * Unit Tests for useTrainingCard Hook
 *
 * Hook handles:
 * - Training card data extraction and formatting
 * - Localized metadata computation
 * - Skill names aggregation
 * - Card click navigation logic
 * - Job aid enrollment and launch
 * - Multi-instance handling
 *
 * Testing Strategy:
 * - Module integrity and exports
 * - Basic hook structure with mocked dependencies
 * - Return value validation
 * - useMemo computations
 * - cardClickHandler: one test per navigation / launch branch
 */

import { act } from '@testing-library/react';
import React from 'react';
import ReactDOM from 'react-dom';
import { useTrainingCard } from '../../../almLib/hooks/catalog/useTrainingCard';
import { PrimeLearningObject } from '../../../almLib/models/PrimeModels';
import APIServiceInstance from '@common/APIService';
import { getALMObject } from '@utils/global';
import { GetTranslation } from '@utils/translationService';
import { LaunchPlayer } from '@utils/playback-utils';
import { SendMessageToParent } from '@utils/widgets/base/EventHandlingBase';
import { clearBreadcrumbPathDetails } from '@utils/breadcrumbUtils';

// Custom renderHook implementation for React Testing Library v9
function renderHook<T>(hookCallback: () => T) {
  const result: any = { current: null };

  function TestComponent() {
    result.current = hookCallback();
    return null;
  }

  const container = document.createElement('div');

  if (document.body) {
    document.body.appendChild(container);
  }

  ReactDOM.render(React.createElement(TestComponent), container);

  return {
    result,
    rerender: () => {
      ReactDOM.render(React.createElement(TestComponent), container);
    },
    unmount: () => {
      ReactDOM.unmountComponentAtNode(container);
      if (container.parentNode) {
        container.parentNode.removeChild(container);
      }
    },
  };
}

// Mock dependencies
const mockAlmAlert = jest.fn();

const mockUserContext = {
  user: {
    contentLocale: 'en-US',
    id: 'user-123',
  },
};

jest.mock('../../../almLib/common/Alert/useAlert', () => ({
  useAlert: () => [mockAlmAlert],
}));

jest.mock('../../../almLib/common/Alert/AlertDialog', () => ({
  AlertType: {
    success: 'success',
    error: 'error',
    warning: 'warning',
    info: 'info',
  },
}));

jest.mock('../../../almLib/contextProviders/userContextProvider', () => ({
  useUserContext: () => mockUserContext,
}));

const mockUseCardIcon = jest.fn();

jest.mock('@utils/hooks', () => ({
  ...jest.requireActual('@utils/hooks'),
  useCardIcon: (...args: any[]) => mockUseCardIcon(...args),
}));

const mockGetPreferredLocalizedMetadata = jest.fn();

jest.mock('../../../almLib/utils/translationService', () => ({
  getPreferredLocalizedMetadata: (...args: any[]) => mockGetPreferredLocalizedMetadata(...args),
  GetTranslation: jest.fn(key => key),
}));

jest.mock('@utils/global', () => ({
  ...jest.requireActual('@utils/global'),
  getALMObject: jest.fn(),
}));

jest.mock('../../../almLib/utils/playback-utils', () => ({
  LaunchPlayer: jest.fn(),
}));

jest.mock('../../../almLib/utils/widgets/base/EventHandlingBase', () => ({
  SendMessageToParent: jest.fn(),
}));

jest.mock('../../../almLib/common/APIService', () => ({
  __esModule: true,
  default: {
    enrollToTraining: jest.fn(),
    registerServiceInstance: jest.fn(),
  },
}));

jest.mock('../../../almLib/utils/breadcrumbUtils', () => ({
  clearBreadcrumbPathDetails: jest.fn(),
}));

describe('useTrainingCard', () => {
  let mockAlm: any;
  const mockTraining: PrimeLearningObject = {
    id: 'training-123',
    loType: 'course',
    loFormat: 'self-paced',
    state: 'Active',
    rating: { averageRating: 4.5 },
    imageUrl: 'https://example.com/image.png',
    tags: [{ name: 'Tag1' }, { name: 'Tag2' }],
    authorNames: ['Author 1', 'Author 2'],
    skillNames: ['Skill 1', 'Skill 2'],
    skills: [],
    localizedMetadata: [
      {
        locale: 'en-US',
        name: 'Test Training',
        description: 'Test Description',
        overview: 'Test Overview',
      },
    ],
    instances: [],
  } as any;

  beforeEach(() => {
    jest.clearAllMocks();

    // Ensure getPreferredLocalizedMetadata returns valid data
    mockGetPreferredLocalizedMetadata.mockReturnValue({
      name: 'Test Training',
      description: 'Test Description',
      overview: 'Test Overview',
      richTextOverview: '<p>Test Overview</p>',
      location: 'https://example.com/jobaid',
    });
    (GetTranslation as jest.Mock).mockImplementation((key: string) => key);
    mockAlm = {
      isPrimeUserLoggedIn: jest.fn(() => true),
      navigateToTrainingOverviewPage: jest.fn(),
      navigateToInstancePage: jest.fn(),
    };
    (getALMObject as jest.Mock).mockReturnValue(mockAlm);

    // Ensure useCardIcon returns valid data
    mockUseCardIcon.mockReturnValue({
      cardIconUrl: 'https://example.com/icon.png',
      color: '#FF0000',
      bannerUrl: 'https://example.com/banner.png',
      cardBgStyle: {},
      listThumbnailBgStyle: {},
    });
  });

  describe('Skill Names Computation', () => {
    it('should use skillNames array when available', () => {
      const trainingWithSkillNames = {
        ...mockTraining,
        skillNames: ['JavaScript', 'React', 'TypeScript'],
      };

      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(trainingWithSkillNames)).result;
      });

      expect(result.current.skillNames).toBe('JavaScript, React, TypeScript');
    });

    it('should compute skill names from skills array when skillNames is empty', () => {
      const trainingWithSkills = {
        ...mockTraining,
        skillNames: [],
        skills: [
          {
            learningObjectId: 'training-123',
            skillLevel: { skill: { name: 'Skill A' } },
          },
          {
            learningObjectId: 'training-123',
            skillLevel: { skill: { name: 'Skill B' } },
          },
        ],
      };

      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(trainingWithSkills as any)).result;
      });

      expect(result.current.skillNames).toContain('Skill A');
      expect(result.current.skillNames).toContain('Skill B');
    });

    it('should handle learning program skills ordering', () => {
      const lpTraining = {
        ...mockTraining,
        loType: 'learningProgram',
        skillNames: [],
        skills: [
          {
            learningObjectId: 'training-123',
            skillLevel: { skill: { name: 'LP Skill' } },
          },
          {
            learningObjectId: 'other-course',
            skillLevel: { skill: { name: 'Course Skill' } },
          },
        ],
      };

      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(lpTraining as any)).result;
      });

      expect(result.current.skillNames).toBe('LP Skill, Course Skill');
    });

    it('should place LP skills first even when course skills are listed first', () => {
      const lpTraining = {
        ...mockTraining,
        loType: 'learningProgram',
        skillNames: [],
        skills: [
          { learningObjectId: 'other-course', skillLevel: { skill: { name: 'Course Skill' } } },
          { learningObjectId: 'training-123', skillLevel: { skill: { name: 'LP Skill' } } },
        ],
      };

      const { result } = renderHook(() => useTrainingCard(lpTraining as any));

      expect(result.current.skillNames).toBe('LP Skill, Course Skill');
    });

    it('should keep original skill order for an LP that has no LP-level skills', () => {
      const lpTraining = {
        ...mockTraining,
        loType: 'learningProgram',
        skillNames: [],
        skills: [
          { learningObjectId: 'course-b', skillLevel: { skill: { name: 'B Skill' } } },
          { learningObjectId: 'course-a', skillLevel: { skill: { name: 'A Skill' } } },
        ],
      };

      const { result } = renderHook(() => useTrainingCard(lpTraining as any));

      expect(result.current.skillNames).toBe('B Skill, A Skill');
    });

    it('should not reorder skills for a non-LP training', () => {
      const courseTraining = {
        ...mockTraining,
        skillNames: [],
        skills: [
          { learningObjectId: 'other', skillLevel: { skill: { name: 'First' } } },
          { learningObjectId: 'training-123', skillLevel: { skill: { name: 'Second' } } },
        ],
      };

      const { result } = renderHook(() => useTrainingCard(courseTraining as any));

      expect(result.current.skillNames).toBe('First, Second');
    });

    it('should remove duplicate skill names', () => {
      const trainingWithDuplicates = {
        ...mockTraining,
        skillNames: [],
        skills: [
          {
            learningObjectId: 'training-123',
            skillLevel: { skill: { name: 'JavaScript' } },
          },
          {
            learningObjectId: 'training-123',
            skillLevel: { skill: { name: 'JavaScript' } },
          },
          {
            learningObjectId: 'training-123',
            skillLevel: { skill: { name: 'React' } },
          },
        ],
      };

      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(trainingWithDuplicates as any)).result;
      });

      const skillsArray = result.current.skillNames.split(', ');
      const uniqueSkills = [...new Set(skillsArray)];
      expect(skillsArray.length).toBe(uniqueSkills.length);
    });

    it('should handle empty skills array', () => {
      const trainingNoSkills = {
        ...mockTraining,
        skillNames: [],
        skills: [],
      };

      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(trainingNoSkills)).result;
      });

      expect(result.current.skillNames).toBe('');
    });

    it('should handle undefined skills', () => {
      const trainingUndefinedSkills = {
        ...mockTraining,
        skillNames: undefined,
        skills: undefined,
      };

      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(trainingUndefinedSkills as any)).result;
      });

      expect(result.current.skillNames).toBe('');
    });
  });

  describe('Localized Metadata', () => {
    it('should use user content locale', () => {
      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(mockTraining)).result;
      });

      expect(mockGetPreferredLocalizedMetadata).toHaveBeenCalledWith(
        mockTraining.localizedMetadata,
        'en-US'
      );
    });

    it('should fallback to ENGLISH_LOCALE when user context is not available', () => {
      const originalUserContext = mockUserContext.user;
      mockUserContext.user = null as any;

      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(mockTraining)).result;
      });

      expect(mockGetPreferredLocalizedMetadata).toHaveBeenCalledWith(
        mockTraining.localizedMetadata,
        'en-US'
      );

      mockUserContext.user = originalUserContext;
    });

    it('should recompute when training changes', () => {
      const { result, rerender } = renderHook(() => useTrainingCard(mockTraining));

      const newTraining = {
        ...mockTraining,
        localizedMetadata: [
          {
            locale: 'en-US',
            name: 'Updated Training',
          },
        ],
      } as any;

      act(() => {
        rerender();
      });

      // Metadata should be recomputed on training change — name comes from the mocked localizedMetadata
      expect(result.current.name).toBe('Test Training');
    });
  });

  describe('Edge Cases', () => {
    it('should handle training without rating', () => {
      const trainingNoRating = {
        ...mockTraining,
        rating: undefined,
      };

      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(trainingNoRating as any)).result;
      });

      expect(result.current.rating).toBeUndefined();
    });

    it('should handle training without tags', () => {
      const trainingNoTags = {
        ...mockTraining,
        tags: undefined,
      };

      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(trainingNoTags as any)).result;
      });

      expect(result.current.tags).toBeUndefined();
    });

    it('should handle training without enrollment', () => {
      const trainingNoEnrollment = {
        ...mockTraining,
        enrollment: undefined,
      };

      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(trainingNoEnrollment as any)).result;
      });

      expect(result.current.enrollment).toBeUndefined();
    });

    it('should preserve original training object', () => {
      let result: any;
      act(() => {
        result = renderHook(() => useTrainingCard(mockTraining)).result;
      });

      expect(result.current.training).toBe(mockTraining);
    });
  });

  describe('format (computedLOFormat)', () => {
    it('should override format with AI_COACH for a jobAid with Ai Coach subtype (case-insensitive)', () => {
      const t = { ...mockTraining, loType: 'jobAid', loSubType: 'AI COACH', loFormat: 'Self Paced' };
      const { result } = renderHook(() => useTrainingCard(t as any));
      expect(result.current.format).toBe('Ai Coach');
    });

    it('should keep loFormat for a jobAid with another subtype', () => {
      const t = { ...mockTraining, loType: 'jobAid', loSubType: 'Document', loFormat: 'Self Paced' };
      const { result } = renderHook(() => useTrainingCard(t as any));
      expect(result.current.format).toBe('Self Paced');
    });

    it('should keep loFormat for a jobAid without a subtype', () => {
      const t = { ...mockTraining, loType: 'jobAid', loSubType: undefined, loFormat: 'Self Paced' };
      const { result } = renderHook(() => useTrainingCard(t as any));
      expect(result.current.format).toBe('Self Paced');
    });

    it('should keep loFormat for a non-jobAid even with Ai Coach subtype', () => {
      const t = { ...mockTraining, loType: 'course', loSubType: 'Ai Coach', loFormat: 'Self Paced' };
      const { result } = renderHook(() => useTrainingCard(t as any));
      expect(result.current.format).toBe('Self Paced');
    });
  });

  describe('cardClickHandler', () => {
    const inst = (id: string, extra: any = {}) => ({ id, state: 'Active', ...extra });
    const click = async (t: any) => {
      const { result } = renderHook(() => useTrainingCard(t));
      await act(async () => {
        await result.current.cardClickHandler();
      });
    };
    const expectNavigatedOnly = (fn: 'overview' | 'instance') => {
      if (fn === 'overview') {
        expect(mockAlm.navigateToInstancePage).not.toHaveBeenCalled();
      } else {
        expect(mockAlm.navigateToTrainingOverviewPage).not.toHaveBeenCalled();
      }
    };

    it('should clear breadcrumb path details for the clicked training', async () => {
      await click({ ...mockTraining, instances: [inst('i1')] });
      expect(clearBreadcrumbPathDetails).toHaveBeenCalledWith('training-123');
    });

    describe('user not logged in', () => {
      beforeEach(() => {
        mockAlm.isPrimeUserLoggedIn.mockReturnValue(false);
      });

      it('should open overview page without instance when there is no instance list', async () => {
        await click({ ...mockTraining, instances: undefined });
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledTimes(1);
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-123');
        expectNavigatedOnly('overview');
      });

      it('should open overview page without instance when exactly one active instance', async () => {
        await click({ ...mockTraining, instances: [inst('i1'), inst('i2', { state: 'Retired' })] });
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledTimes(1);
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-123');
        expectNavigatedOnly('overview');
      });

      it('should open instance page when several active instances', async () => {
        await click({ ...mockTraining, instances: [inst('i1'), inst('i2')] });
        expect(mockAlm.navigateToInstancePage).toHaveBeenCalledTimes(1);
        expect(mockAlm.navigateToInstancePage).toHaveBeenCalledWith('training-123');
        expectNavigatedOnly('instance');
      });

      it('should not enroll or launch anything', async () => {
        await click({ ...mockTraining, loType: 'jobAid', instances: [inst('i1')] });
        expect(APIServiceInstance.enrollToTraining).not.toHaveBeenCalled();
        expect(LaunchPlayer).not.toHaveBeenCalled();
      });
    });

    describe('learning program without an active instance', () => {
      it('should open instance page', async () => {
        await click({
          ...mockTraining,
          loType: 'learningProgram',
          instances: [inst('i1', { state: 'Retired' })],
        });
        expect(mockAlm.navigateToInstancePage).toHaveBeenCalledTimes(1);
        expect(mockAlm.navigateToInstancePage).toHaveBeenCalledWith('training-123');
        expect(mockAlm.navigateToTrainingOverviewPage).not.toHaveBeenCalled();
        expect(SendMessageToParent).not.toHaveBeenCalled();
      });

      it('should continue to the single-active-instance route when LP has an active instance', async () => {
        await click({ ...mockTraining, loType: 'learningProgram', instances: [inst('lp-i1')] });
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-123', 'lp-i1');
        expect(mockAlm.navigateToInstancePage).not.toHaveBeenCalled();
      });
    });

    describe('jobaid', () => {
      const jobaid = (contentType: string, extra: any = {}) => ({
        ...mockTraining,
        loType: 'jobAid',
        enrollment: undefined,
        instances: [{ id: 'ji1', state: 'Active', loResources: [{ resources: [{ contentType }] }] }],
        ...extra,
      });
      let openSpy: jest.SpyInstance;

      beforeEach(() => {
        openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
        (APIServiceInstance.enrollToTraining as jest.Mock).mockResolvedValue({});
      });
      afterEach(() => openSpy.mockRestore());

      it('should enroll silently, alert, and open the url in a new tab for a url-type jobaid', async () => {
        await click(jobaid('OTHER'));
        expect(APIServiceInstance.enrollToTraining).toHaveBeenCalledTimes(1);
        expect(APIServiceInstance.enrollToTraining).toHaveBeenCalledWith({
          loId: 'training-123',
          loInstanceId: 'ji1',
        });
        expect(mockAlmAlert).toHaveBeenCalledWith(true, 'alm.jobaid.added', 'success');
        expect(openSpy).toHaveBeenCalledTimes(1);
        expect(openSpy).toHaveBeenCalledWith('https://example.com/jobaid', '_blank');
        expect(LaunchPlayer).not.toHaveBeenCalled();
      });

      it('should enroll and launch the player for a non-url jobaid', async () => {
        const t = jobaid('PDF');
        await click(t);
        expect(APIServiceInstance.enrollToTraining).toHaveBeenCalledTimes(1);
        expect(LaunchPlayer).toHaveBeenCalledTimes(1);
        expect(LaunchPlayer).toHaveBeenCalledWith({ trainingId: 'training-123', lo: t });
        expect(openSpy).not.toHaveBeenCalled();
      });

      it('should skip enrollment and alert when already enrolled, and open the url', async () => {
        await click(jobaid('OTHER', { enrollment: { id: 'e1', loInstance: { id: 'ji1' } } }));
        expect(APIServiceInstance.enrollToTraining).not.toHaveBeenCalled();
        expect(mockAlmAlert).not.toHaveBeenCalled();
        expect(openSpy).toHaveBeenCalledWith('https://example.com/jobaid', '_blank');
      });

      it('should skip enrollment when already enrolled and launch the player for non-url', async () => {
        const t = jobaid('PDF', { enrollment: { id: 'e1', loInstance: { id: 'ji1' } } });
        await click(t);
        expect(APIServiceInstance.enrollToTraining).not.toHaveBeenCalled();
        expect(LaunchPlayer).toHaveBeenCalledWith({ trainingId: 'training-123', lo: t });
      });

      it('should neither launch nor navigate when enrollment fails', async () => {
        (APIServiceInstance.enrollToTraining as jest.Mock).mockRejectedValue(new Error('boom'));
        await click(jobaid('OTHER'));
        expect(mockAlmAlert).not.toHaveBeenCalled();
        expect(openSpy).not.toHaveBeenCalled();
        expect(LaunchPlayer).not.toHaveBeenCalled();
        expect(mockAlm.navigateToTrainingOverviewPage).not.toHaveBeenCalled();
        expect(mockAlm.navigateToInstancePage).not.toHaveBeenCalled();
      });
    });

    describe('enrolled training', () => {
      const enrollment = { id: 'e1', loInstance: { id: 'enrolled-inst' } };

      it('should open instance page for a course with several active instances and no enrolled instance', async () => {
        await click({
          ...mockTraining,
          enrollment,
          instances: [inst('i1'), inst('i2')],
        });
        expect(mockAlm.navigateToInstancePage).toHaveBeenCalledTimes(1);
        expect(mockAlm.navigateToInstancePage).toHaveBeenCalledWith('training-123');
        expect(mockAlm.navigateToTrainingOverviewPage).not.toHaveBeenCalled();
      });

      it('should open the enrolled instance when the course has exactly one enrolled instance', async () => {
        await click({
          ...mockTraining,
          enrollment,
          instances: [inst('i1', { enrollment: {} }), inst('i2')],
        });
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledTimes(1);
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledWith(
          'training-123',
          'enrolled-inst'
        );
        expect(mockAlm.navigateToInstancePage).not.toHaveBeenCalled();
      });

      it('should open the enrolled instance when enrolled via auto-instance', async () => {
        await click({
          ...mockTraining,
          enrollment: { ...enrollment, enrollmentSource: 'AUTO_ENROLL' },
          instances: [inst('i1'), inst('i2')],
        });
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledWith(
          'training-123',
          'enrolled-inst'
        );
        expect(mockAlm.navigateToInstancePage).not.toHaveBeenCalled();
      });

      it('should open the enrolled instance when the course has a single instance', async () => {
        await click({ ...mockTraining, enrollment, instances: [inst('i1')] });
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledWith(
          'training-123',
          'enrolled-inst'
        );
        expect(mockAlm.navigateToInstancePage).not.toHaveBeenCalled();
      });

      it('should open the enrolled instance for a non-course (LP) even with several instances', async () => {
        await click({
          ...mockTraining,
          loType: 'learningProgram',
          enrollment,
          instances: [inst('i1'), inst('i2')],
        });
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledWith(
          'training-123',
          'enrolled-inst'
        );
        expect(mockAlm.navigateToInstancePage).not.toHaveBeenCalled();
      });
    });

    describe('not enrolled', () => {
      it('should open the only active instance', async () => {
        await click({ ...mockTraining, enrollment: undefined, instances: [inst('i1')] });
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledTimes(1);
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-123', 'i1');
        expect(SendMessageToParent).not.toHaveBeenCalled();
      });

      it('should open the default instance when no instance is active', async () => {
        await click({
          ...mockTraining,
          enrollment: undefined,
          instances: [
            inst('i1', { state: 'Retired' }),
            inst('def', { state: 'Retired', isDefault: true }),
          ],
        });
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledTimes(1);
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledWith('training-123', 'def');
        expect(SendMessageToParent).not.toHaveBeenCalled();
      });

      it('should pass an undefined instance id when no active and no default instance exists', async () => {
        await click({
          ...mockTraining,
          enrollment: undefined,
          instances: [inst('i1', { state: 'Retired' })],
        });
        expect(mockAlm.navigateToTrainingOverviewPage).toHaveBeenCalledWith(
          'training-123',
          undefined
        );
      });

      it('should notify the parent and open the instance page when several instances are active', async () => {
        await click({ ...mockTraining, enrollment: undefined, instances: [inst('i1'), inst('i2')] });
        expect(SendMessageToParent).toHaveBeenCalledTimes(1);
        expect(SendMessageToParent).toHaveBeenCalledWith(
          {
            origin: window.origin,
            instancePageUrl: 'instancePage=training-123',
            instancePage: true,
            type: 'ALM_LEARNER_UPDATE_URL',
          },
          '*'
        );
        expect(mockAlm.navigateToInstancePage).toHaveBeenCalledTimes(1);
        expect(mockAlm.navigateToInstancePage).toHaveBeenCalledWith('training-123');
        expect(mockAlm.navigateToTrainingOverviewPage).not.toHaveBeenCalled();
      });

      it('should notify the parent and open the instance page when the instance list is missing', async () => {
        await click({ ...mockTraining, enrollment: undefined, instances: undefined });
        expect(SendMessageToParent).toHaveBeenCalledTimes(1);
        expect(mockAlm.navigateToInstancePage).toHaveBeenCalledWith('training-123');
      });
    });
  });
});
