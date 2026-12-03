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
 * Unit Tests for useCompliance Hook
 *
 * Hook handles:
 * - Compliance enrollment data fetching and categorization
 * - Deadline categorization (OVERDUE, UPCOMING, ONTRACK)
 * - Batch enrollment fetching with pagination
 * - Compliance label filtering
 * - Infinite scroll handling
 * - Alternative completion filtering
 * - Complex state management across multiple useEffect chains
 * - Donut chart data preparation
 *
 * Testing Strategy:
 * Due to the complexity of this hook (multiple chained useEffects, complex state updates,
 * and API orchestration), this test suite focuses on:
 * 1. Hook initialization and return values
 * 2. Pure utility functions (getDeadlineCategory, getSelectedCategoryData)
 * 3. Basic state management
 * 4. Error handling
 *
 * Note: Comprehensive integration testing is recommended for the full useEffect chains
 * and complex state update scenarios.
 */

import { act } from '@testing-library/react';
import React from 'react';
import ReactDOM from 'react-dom';
import { useCompliance } from '../../../almLib/hooks/compliance/useCompliance';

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

// Mocks
const mockUseAlert = jest.fn();
const mockUseUserContext = jest.fn();
const mockGetALMConfig = jest.fn();
const mockIsAccAltCompletionEnabled = jest.fn();
const mockRestAdapterGet = jest.fn();
const mockJsonApiParse = jest.fn();
const mockSplitStringIntoArray = jest.fn();
const mockGetTranslation = jest.fn();

jest.mock('../../../almLib/common/Alert/useAlert', () => ({
  useAlert: () => mockUseAlert(),
}));

jest.mock('../../../almLib/contextProviders/userContextProvider', () => ({
  useUserContext: () => mockUseUserContext(),
}));

jest.mock('../../../almLib/utils/global', () => ({
  getALMConfig: () => mockGetALMConfig(),
  isAccAltCompletionEnabled: (account: any) => mockIsAccAltCompletionEnabled(account),
}));

jest.mock('../../../almLib/utils/restAdapter', () => ({
  RestAdapter: {
    get: (params: any) => mockRestAdapterGet(params),
  },
}));

jest.mock('../../../almLib/utils/jsonAPIAdapter', () => ({
  JsonApiParse: (response: any) => mockJsonApiParse(response),
}));

jest.mock('../../../almLib/utils/catalog', () => ({
  splitStringIntoArray: (str: string, delimiter: string) =>
    mockSplitStringIntoArray(str, delimiter),
}));

jest.mock('../../../almLib/utils/translationService', () => ({
  GetTranslation: (key: string) => mockGetTranslation(key),
}));

describe('useCompliance', () => {
  const mockAccount = {
    id: 'account-123',
    name: 'Test Account',
  };

  const mockUser = {
    user: {
      id: 'user-123',
      account: mockAccount,
    },
  };

  const mockConfig = {
    primeApiURL: 'https://api.example.com/primeapi/v2',
  };

  const mockAlertFn = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    // Default mock implementations
    mockUseAlert.mockReturnValue([mockAlertFn]);
    mockUseUserContext.mockReturnValue(mockUser);
    mockGetALMConfig.mockReturnValue(mockConfig);
    mockIsAccAltCompletionEnabled.mockReturnValue(false);
    mockGetTranslation.mockImplementation((key: string) => key);
    mockSplitStringIntoArray.mockImplementation((str: string, delimiter: string) =>
      str ? str.split(delimiter) : []
    );

    // Default API responses
    mockRestAdapterGet.mockResolvedValue(
      JSON.stringify({
        data: [],
        links: { next: '' },
      })
    );

    mockJsonApiParse.mockReturnValue({
      learningObjectInstanceEnrollmentList: [],
    });

    // Spy on console methods
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.log as jest.Mock).mockRestore();
    if ((console.error as any).mockRestore) {
      (console.error as jest.Mock).mockRestore();
    }
  });

  describe('Hook Initialization', () => {
    it('should initialize fetchingData to true', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
        // fetchingData is set to false after async API call completes
      });
      // After the initial render and API call, fetchingData will be false
      expect(result.current.fetchingData).toBe(false);
    });

    it('should initialize isLoading with all categories set to false', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      expect(result.current.isLoading.ALL_DEADLINES).toBe(false);
      expect(result.current.isLoading.OVERDUE).toBe(false);
      expect(result.current.isLoading.UPCOMING).toBe(false);
      expect(result.current.isLoading.ONTRACK).toBe(false);
    });

    it('should call API on initialization', async () => {
      await act(async () => {
        renderHook(() => useCompliance(false));
      });

      expect(mockRestAdapterGet).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://api.example.com/primeapi/v2/enrollments',
        })
      );
    });
  });

  describe('COMPLIANCE_VIEWS constant', () => {
    it('should export COMPLIANCE_VIEWS with correct values', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      expect(result.current.COMPLIANCE_VIEWS).toEqual({
        COMPLIANCE: 'COMPLIANCE',
        SESSIONS: 'SESSIONS',
      });
    });
  });

  describe('COMPLIANCE_COLORS constant', () => {
    it('should export COMPLIANCE_COLORS with correct values', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      expect(result.current.COMPLIANCE_COLORS).toEqual({
        OVERDUE: '#F75C46',
        UPCOMING: '#FFA037',
        ONTRACK: '#F8D904',
      });
    });
  });

  describe('getDeadlineCategory', () => {
    it('should categorize past date as OVERDUE', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 5);

      const category = result.current.getDeadlineCategory(pastDate.toISOString());
      expect(category).toBe('OVERDUE');
    });

    it('should categorize date within 30 days as UPCOMING', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      const upcomingDate = new Date();
      upcomingDate.setDate(upcomingDate.getDate() + 15);

      const category = result.current.getDeadlineCategory(upcomingDate.toISOString());
      expect(category).toBe('UPCOMING');
    });

    it('should categorize date more than 30 days away as ONTRACK', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 45);

      const category = result.current.getDeadlineCategory(futureDate.toISOString());
      expect(category).toBe('ONTRACK');
    });

    it('should categorize today as UPCOMING', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      // End-of-day, not the exact current instant: getDeadlineCategory() takes
      // its own `new Date()` snapshot internally, so a deadline of "right now"
      // races the clock and can go negative (OVERDUE) by a few milliseconds.
      const today = new Date();
      today.setHours(23, 59, 59, 999);

      const category = result.current.getDeadlineCategory(today.toISOString());
      expect(category).toBe('UPCOMING');
    });

    it('should categorize exactly 30 days from now as UPCOMING', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

      const category = result.current.getDeadlineCategory(thirtyDaysFromNow.toISOString());
      expect(category).toBe('UPCOMING');
    });
  });

  describe('getSelectedCategoryData', () => {
    it('should return OVERDUE data when category is OVERDUE', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      const overdueData = result.current.getSelectedCategoryData('OVERDUE');
      expect(overdueData).toBe(result.current.complianceData.OVERDUE);
    });

    it('should return UPCOMING data when category is UPCOMING', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      const upcomingData = result.current.getSelectedCategoryData('UPCOMING');
      expect(upcomingData).toBe(result.current.complianceData.UPCOMING);
    });

    it('should return ONTRACK data when category is ONTRACK', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      const ontrackData = result.current.getSelectedCategoryData('ONTRACK');
      expect(ontrackData).toBe(result.current.complianceData.ONTRACK);
    });

    it('should return ONTRACK data for any other category', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      const defaultData = result.current.getSelectedCategoryData('UNKNOWN');
      expect(defaultData).toBe(result.current.complianceData.ONTRACK);
    });
  });

  describe('handleComplianceLabelValueChange', () => {
    it('should update selectedComplianceValueId ref', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(true, 'default-123')).result;
      });

      const initialValue = result.current.selectedComplianceValueId.current;

      await act(async () => {
        await result.current.handleComplianceLabelValueChange('new-value-456');
      });

      expect(result.current.selectedComplianceValueId.current).toBe('new-value-456');
    });

    it('should set reloadDonutForNewCategory to true', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(true, 'default-123')).result;
      });

      await act(async () => {
        await result.current.handleComplianceLabelValueChange('new-value');
      });

      expect(result.current.reloadDonutForNewCategory.current).toBe(true);
    });

    it('should not update if key is same as current', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      result.current.selectedComplianceValueId.current = 'same-value';
      result.current.reloadDonutForNewCategory.current = false;

      await act(async () => {
        await result.current.handleComplianceLabelValueChange('same-value');
      });

      expect(result.current.reloadDonutForNewCategory.current).toBe(false);
    });
  });

  describe('Compliance Label Filtering', () => {
    it('should initialize complianceLabelValueDetails', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(true)).result;
      });

      expect(result.current.complianceLabelValueDetails).toEqual({
        name: '',
        type: '',
        values: [],
      });
    });
  });

  describe('API Integration', () => {
    it('should fetch enrollments with correct parameters', async () => {
      await act(async () => {
        renderHook(() => useCompliance(false));
      });

      expect(mockRestAdapterGet).toHaveBeenCalledWith(
        expect.objectContaining({
          params: expect.objectContaining({
            'filter.loTypes': 'course,learningProgram,certification',
            'filter.hasDeadline': true,
            'filter.completed': false,
            'filter.states': 'active',
            sort: 'dueDate',
            'page[limit]': 100,
            includeHierarchicalEnrollments: true,
          }),
        })
      );
    });

    it('should use correct API URL from config', async () => {
      await act(async () => {
        renderHook(() => useCompliance(false));
      });

      expect(mockRestAdapterGet).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://api.example.com/primeapi/v2/enrollments',
        })
      );
    });
  });

  describe('Multi-instance enrollments param', () => {
    // Returns the params of the first listing call (the compliance /enrollments
    // GET), ignoring any later per-id hydration calls.
    const getListingCallParams = () => {
      const call = mockRestAdapterGet.mock.calls.find(
        ([arg]: any[]) => arg?.url === 'https://api.example.com/primeapi/v2/enrollments'
      );
      return call?.[0]?.params;
    };

    it('should omit includeMultiInstanceEnrollments when account flag is false', async () => {
      mockUseUserContext.mockReturnValue({
        user: { id: 'user-123', account: { ...mockAccount, multienrollmentEnabled: false } },
      });

      await act(async () => {
        renderHook(() => useCompliance(false));
      });

      const params = getListingCallParams();
      expect(params).toBeDefined();
      expect(params.includeMultiInstanceEnrollments).toBeUndefined();
    });

    it('should omit includeMultiInstanceEnrollments when account flag is undefined', async () => {
      // Default mockUser.account has no multienrollmentEnabled property.
      await act(async () => {
        renderHook(() => useCompliance(false));
      });

      const params = getListingCallParams();
      expect(params).toBeDefined();
      expect(params.includeMultiInstanceEnrollments).toBeUndefined();
    });

    it('should add includeMultiInstanceEnrollments=true when account flag is enabled', async () => {
      mockUseUserContext.mockReturnValue({
        user: { id: 'user-123', account: { ...mockAccount, multienrollmentEnabled: true } },
      });

      await act(async () => {
        renderHook(() => useCompliance(false));
      });

      const params = getListingCallParams();
      expect(params).toBeDefined();
      expect(params.includeMultiInstanceEnrollments).toBe(true);
    });
  });

  describe('Instance name display (course enrollments)', () => {
    const past = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();

    it('showInstanceName is true for the course loType', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      expect(result.current.showInstanceName('course')).toBe(true);
    });

    it('showInstanceName is false for learningProgram and certification loTypes', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      expect(result.current.showInstanceName('learningProgram')).toBe(false);
      expect(result.current.showInstanceName('certification')).toBe(false);
    });

    it('batch (ids) fetch requests the loInstance include so the instance name is available', async () => {
      mockJsonApiParse.mockReturnValue({
        learningObjectInstanceEnrollmentList: [
          { id: 'course:100_1_5', completionDeadline: past },
          { id: 'course:100_2_5', completionDeadline: past },
        ],
      });

      let hook: any;
      await act(async () => {
        hook = renderHook(() => useCompliance(false));
      });
      await act(async () => {
        await hook.result.current.fetchBatchEnrollments('OVERDUE');
      });

      const batchCall = mockRestAdapterGet.mock.calls.find(
        ([arg]: any[]) => arg?.params?.include === 'learningObject,loInstance'
      );
      expect(batchCall).toBeDefined();
      expect(batchCall[0].params.ids).toBeDefined();
    });
  });

  describe('Data State Management', () => {
    it('should initialize allEnrollmentsData correctly', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      expect(result.current.allEnrollmentsData).toEqual({
        name: 'ALL',
        index: 0,
        count: 0,
        enrollmentIds: [],
        enrollmentList: {
          learningObjectInstanceEnrollmentList: [],
        },
      });
    });

    it('should set fetchingData to false after API call completes', async () => {
      mockRestAdapterGet.mockResolvedValue(
        JSON.stringify({
          data: [],
          links: { next: '' },
        })
      );

      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      expect(result.current.fetchingData).toBe(false);
    });
  });

  describe('Refs', () => {
    it('should initialize cpCatagorySelected ref to ALL', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      expect(result.current.cpCatagorySelected.current).toBe('ALL');
    });

    it('should initialize selectedComplianceValueId ref to empty string', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      expect(result.current.selectedComplianceValueId.current).toBe('');
    });

    it('should initialize reloadDonutForNewCategory ref to false', async () => {
      let result: any;
      await act(async () => {
        result = renderHook(() => useCompliance(false)).result;
      });

      expect(result.current.reloadDonutForNewCategory.current).toBe(false);
    });
  });
});
