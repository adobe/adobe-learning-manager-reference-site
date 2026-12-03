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
import '@testing-library/jest-dom/extend-expect';
import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';

jest.mock('@utils/global', () => ({
  getALMConfig: jest.fn(),
  getALMObject: jest.fn(),
  getALMUser: jest.fn(),
  getALMAccount: jest.fn(),
  isEmptyJson: jest.fn(),
}));

jest.mock('@utils/translationService', () => ({
  GetTranslation: jest.fn((key: string) => key),
  getPreferredLocalizedMetadata: jest.fn(),
}));

jest.mock('@adobe/react-spectrum', () => {
  const React = require('react');
  return {
    __esModule: true,
    Provider: ({ children }: any) => React.createElement(React.Fragment, null, children),
    lightTheme: {},
    defaultTheme: {},
    darkTheme: {},
  };
});

jest.mock('@react-spectrum/tabs', () => {
  const React = require('react');
  return {
    __esModule: true,
    Tabs: ({ children }: any) => React.createElement(React.Fragment, null, children),
    TabList: ({ children }: any) => React.createElement('div', { role: 'tablist' }, children),
    TabPanels: ({ children }: any) => React.createElement(React.Fragment, null, children),
    Item: ({ children }: any) => React.createElement(React.Fragment, null, children),
  };
});

jest.mock('@hooks/profile/useSkills', () => ({ useSkills: jest.fn() }));
jest.mock('@hooks/profile/useUserSkillInterest', () => ({ useUserSkillInterest: jest.fn() }));
jest.mock('@components/Common/ALMLoader', () => ({
  ALMLoader: () => <div data-testid="loader" />,
}));
jest.mock('@components/Common/ALMErrorBoundary', () => ({
  ALMErrorBoundary: ({ children }: any) => <>{children}</>,
}));
jest.mock('@components/PrlPreferenceSection', () => ({
  PrlPreferenceSection: () => <div data-testid="prl-section" />,
}));
jest.mock('@components/ALMSkills/ExternalSkillGraph', () => {
  const React = require('react');
  return {
    ExternalSkillGraphComponent: React.forwardRef(() =>
      React.createElement('div', { 'data-testid': 'external-skill-graph' })
    ),
  };
});
jest.mock('../../../almLib/utils/icons/NoSkillInterestSvg', () => ({
  NO_SKILL_INTEREST_SVG: jest.fn(),
}));
jest.mock('@utils/widgets/base/EventHandlingBase', () => ({
  GetHomePageLink: jest.fn(),
  SendLinkEvent: jest.fn(),
}));
jest.mock('@components/ALMSkills/ALMSkillComponent.utils', () => ({
  addBodyStyles: jest.fn(),
  addExternalFontLink: jest.fn(),
  addExternalSkillFrameCss: jest.fn(),
  copyStyleSheetsToChildFrame: jest.fn(),
  getAttrStyle: jest.fn(() => ''),
  sendSkillsSkipLinks: jest.fn(),
}));
jest.mock('@spectrum-icons/workflow/Search', () => ({
  __esModule: true,
  default: () => <span>Search</span>,
}));
jest.mock('@spectrum-icons/workflow/ChevronDown', () => ({
  __esModule: true,
  default: () => <span>ChevronDown</span>,
}));
jest.mock('@spectrum-icons/workflow/Close', () => ({
  __esModule: true,
  default: () => <span>Close</span>,
}));
jest.mock('@spectrum-icons/workflow/CheckmarkCircle', () => ({
  __esModule: true,
  default: () => <span>CheckmarkCircle</span>,
}));

import { getALMAccount, getALMObject, isEmptyJson } from '@utils/global';
import { GetTranslation } from '@utils/translationService';
import { useSkills } from '@hooks/profile/useSkills';
import { useUserSkillInterest } from '@hooks/profile/useUserSkillInterest';
import { SendLinkEvent, GetHomePageLink } from '@utils/widgets/base/EventHandlingBase';
import { NO_SKILL_INTEREST_SVG } from '@utils/icons/NoSkillInterestSvg';
import ALMSkillComponent from '@components/ALMSkills/ALMSkillComponent';

const DEFAULT_ACCOUNT = {
  prlCriteria: { enabled: false },
  enableExternalSkills: false,
  exploreSkills: true,
};

const DEFAULT_SKILLS = [
  { id: '1', name: 'JavaScript', state: 'ACTIVE' },
  { id: '2', name: 'React', state: 'ACTIVE' },
];

const levelSkill = (id: string, pointsEarned: number, maxCredits: number) => ({
  id,
  pointsEarned,
  skillLevel: { maxCredits },
});

describe('ALMSkillComponent behavior', () => {
  let mockFetchSkills: jest.Mock;
  let mockFetchUserSkillInterest: jest.Mock;
  let mockSaveUserSkillInterest: jest.Mock;
  let mockNavigateToCustomPage: jest.Mock;
  let skillsHook: any;
  let interestHook: any;

  beforeEach(() => {
    delete (window as any).location;
    (window as any).location = { hash: '' };
    HTMLElement.prototype.scrollIntoView = jest.fn();

    mockFetchSkills = jest.fn().mockResolvedValue(undefined);
    mockFetchUserSkillInterest = jest.fn().mockResolvedValue(undefined);
    mockSaveUserSkillInterest = jest.fn().mockResolvedValue(undefined);
    mockNavigateToCustomPage = jest.fn();

    (getALMAccount as jest.Mock).mockResolvedValue({ ...DEFAULT_ACCOUNT });
    (getALMObject as jest.Mock).mockReturnValue({
      getLandingPageFromMenu: null,
      navigateToCustomPage: mockNavigateToCustomPage,
    });
    (isEmptyJson as jest.Mock).mockImplementation(
      (obj: any) => !obj || Object.keys(obj).length === 0
    );
    (GetTranslation as jest.Mock).mockImplementation((key: string) => key);
    (GetHomePageLink as jest.Mock).mockReturnValue('/home');
    (NO_SKILL_INTEREST_SVG as jest.Mock).mockReturnValue(
      React.createElement('svg', { 'data-testid': 'no-skill-icon' })
    );

    skillsHook = {
      skills: DEFAULT_SKILLS,
      fetchSkills: mockFetchSkills,
      searchSkill: jest.fn().mockResolvedValue(undefined),
      hasMoreSkills: false,
      loadMoreSkills: jest.fn().mockResolvedValue(undefined),
    };
    interestHook = {
      items: [],
      fetchUserSkillInterest: mockFetchUserSkillInterest,
      saveUserSkillInterest: mockSaveUserSkillInterest,
      removeUserSkillInterest: jest.fn().mockResolvedValue(undefined),
      loadMoreUserSkillInterest: jest.fn().mockResolvedValue(undefined),
      hasMoreItems: false,
    };
    (useSkills as jest.Mock).mockImplementation(() => skillsHook);
    (useUserSkillInterest as jest.Mock).mockImplementation(() => interestHook);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function renderSkillComponent() {
    let result: any;
    await act(async () => {
      result = render(
        <IntlProvider locale="en" messages={{}}>
          <ALMSkillComponent />
        </IntlProvider>
      );
    });
    return result!;
  }

  const tooltipOf = (container: HTMLElement, id: string) =>
    container.querySelector(`#skill-${id} .skillDataTooltip`) as HTMLElement;

  const interestWith = (source: string, userSkills: any[]) => [
    { skill: { id: 'i1', name: 'Python' }, source, userSkills },
  ];

  describe('skill tooltip formatting', () => {
    it('tooltip_adminAssignSource_showsAddedByAdmin', async () => {
      interestHook.items = interestWith('ADMIN_ASSIGN', []);
      const { container } = await renderSkillComponent();
      expect(tooltipOf(container, 'i1').textContent).toBe('PythonAdded by Admin');
    });

    it('tooltip_loEnrollSource_showsAddedBasedOnLearnings', async () => {
      interestHook.items = interestWith('LO_ENROLL', []);
      const { container } = await renderSkillComponent();
      expect(tooltipOf(container, 'i1').textContent).toBe('PythonAdded based on your learnings');
    });

    it('tooltip_userSelectedSource_showsNoSourceLine', async () => {
      interestHook.items = interestWith('USER_SELECTED', []);
      const { container } = await renderSkillComponent();
      expect(tooltipOf(container, 'i1').textContent).toBe('Python');
    });

    it('tooltip_unknownSource_rendersEmptySourceLine', async () => {
      interestHook.items = interestWith('SOMETHING_ELSE', []);
      const { container } = await renderSkillComponent();
      const tooltip = tooltipOf(container, 'i1');
      expect(tooltip.textContent).toBe('Python');
      expect(tooltip.querySelectorAll('div').length).toBe(1);
    });

    it('tooltip_levels_showLevelNameAndPercentAchieved', async () => {
      interestHook.items = interestWith('USER_SELECTED', [
        levelSkill('a_b_1', 30, 60),
        levelSkill('a_b_2', 1, 3),
        levelSkill('a_b_3', 90, 60),
      ]);
      const { container } = await renderSkillComponent();
      expect(tooltipOf(container, 'i1').textContent).toBe(
        'PythonBeginner: 50% AchievedIntermediate: 33.33% AchievedAdvanced: 100% Achieved'
      );
    });

    it('tooltip_percentBelowCap_isNotClampedTo100', async () => {
      interestHook.items = interestWith('USER_SELECTED', [levelSkill('a_b_1', 45, 60)]);
      const { container } = await renderSkillComponent();
      expect(tooltipOf(container, 'i1').textContent).toBe('PythonBeginner: 75% Achieved');
    });

    it('tooltip_unknownLevelId_rendersEmptyLevelName', async () => {
      interestHook.items = interestWith('USER_SELECTED', [levelSkill('a_b_9', 15, 60)]);
      const { container } = await renderSkillComponent();
      expect(tooltipOf(container, 'i1').textContent).toBe('Python: 25% Achieved');
    });

    it('tooltip_userSkillWithoutLevelSegment_isSkipped', async () => {
      interestHook.items = interestWith('USER_SELECTED', [
        levelSkill('a_b', 30, 60),
        levelSkill('a_b_1', 30, 60),
      ]);
      const { container } = await renderSkillComponent();
      expect(tooltipOf(container, 'i1').textContent).toBe('PythonBeginner: 50% Achieved');
    });

    it('tooltip_missingUserSkills_rendersNoLevels', async () => {
      interestHook.items = [{ skill: { id: 'i1', name: 'Python' }, source: 'ADMIN_ASSIGN' }];
      const { container } = await renderSkillComponent();
      expect(tooltipOf(container, 'i1').textContent).toBe('PythonAdded by Admin');
    });
  });

  describe('view mode filtering', () => {
    it('viewMode_generalSkill_isNotRendered', async () => {
      interestHook.items = [
        { skill: { id: 'g', name: 'General' }, source: 'USER_SELECTED', userSkills: [] },
        { skill: { id: 'i1', name: 'Python' }, source: 'USER_SELECTED', userSkills: [] },
      ];
      const { container } = await renderSkillComponent();
      expect(container.querySelector('#skill-g')).toBeNull();
      expect(container.querySelector('#skill-i1')).not.toBeNull();
      expect(container.querySelector('[data-testid="no-skill-icon"]')).toBeNull();
    });

    it('viewMode_onlyGeneralSkill_showsEmptyState', async () => {
      interestHook.items = [
        { skill: { id: 'g', name: 'General' }, source: 'USER_SELECTED', userSkills: [] },
      ];
      const { container } = await renderSkillComponent();
      await waitFor(() =>
        expect(container.querySelector('[data-testid="no-skill-icon"]')).not.toBeNull()
      );
      expect(screen.getByText('alm.profile.skills.noSkillInterest')).toBeInTheDocument();
    });

    it('viewMode_twoItemsFirstGeneral_doesNotShowEmptyState', async () => {
      interestHook.items = [
        { skill: { id: 'g', name: 'General' }, source: 'USER_SELECTED', userSkills: [] },
        { skill: { id: 'i1', name: 'Python' }, source: 'USER_SELECTED', userSkills: [] },
      ];
      const { container } = await renderSkillComponent();
      expect(container.querySelector('[data-testid="no-skill-icon"]')).toBeNull();
    });
  });

  describe('skill selection toggling (update mode)', () => {
    async function goToUpdateMode() {
      interestHook.items = interestWith('USER_SELECTED', []);
      const view = await renderSkillComponent();
      await waitFor(() => screen.getByText('Add Interest'));
      await act(async () => {
        userEvent.click(screen.getByText('Add Interest'));
      });
      return view;
    }

    it('clickSkill_marksSelectedAndShowsTick_clickAgainDeselects', async () => {
      await goToUpdateMode();
      const box = document.querySelector('#skill-1') as HTMLElement;
      const tick = document.querySelector('#skill-1-tick') as HTMLElement;
      expect(box.className).toBe('skillBoxSelectable');

      await act(async () => {
        userEvent.click(box);
      });
      expect(box.className).toBe('skillBoxSelectable selectedSkillBox');
      expect(tick.style.display).toBe('flex');

      await act(async () => {
        userEvent.click(box);
      });
      expect(box.className).toBe('skillBoxSelectable');
      expect(tick.style.display).toBe('none');
    });

    it('selectThenDeselect_thenAdd_showsErrorAndDoesNotSave', async () => {
      await goToUpdateMode();
      const box = document.querySelector('#skill-1') as HTMLElement;
      await act(async () => {
        userEvent.click(box);
      });
      await act(async () => {
        userEvent.click(box);
      });
      await act(async () => {
        userEvent.click(screen.getByText('Add'));
      });
      expect(screen.getByText('alm.profile.skills.selectMinimumSkillMessage')).toBeInTheDocument();
      expect(mockSaveUserSkillInterest).not.toHaveBeenCalled();
    });

    it('deselectOneOfTwo_thenAdd_savesOnlyTheRemainingSkill', async () => {
      await goToUpdateMode();
      await act(async () => {
        userEvent.click(document.querySelector('#skill-1') as HTMLElement);
      });
      await act(async () => {
        userEvent.click(document.querySelector('#skill-2') as HTMLElement);
      });
      await act(async () => {
        userEvent.click(document.querySelector('#skill-1') as HTMLElement);
      });
      await act(async () => {
        userEvent.click(screen.getByText('Add'));
      });
      expect(mockSaveUserSkillInterest).toHaveBeenCalledTimes(1);
      expect(mockSaveUserSkillInterest).toHaveBeenCalledWith(['2']);
    });

    it('saveInUpdateMode_returnsToViewMode_andDoesNotNavigateHome', async () => {
      await goToUpdateMode();
      await act(async () => {
        userEvent.click(document.querySelector('#skill-1') as HTMLElement);
      });
      await act(async () => {
        userEvent.click(screen.getByText('Add'));
      });
      expect(mockFetchUserSkillInterest).toHaveBeenCalledWith('internal');
      expect(SendLinkEvent).not.toHaveBeenCalled();
      expect(screen.getByText('My Areas of Interest')).toBeInTheDocument();
    });

    it('skillsAlreadyInInterests_areNotOfferedForSelection_afterSkillsRefetch', async () => {
      mockFetchSkills.mockImplementation(async () => {
        skillsHook.skills = [...DEFAULT_SKILLS];
      });
      interestHook.items = [
        { skill: { id: '1', name: 'JavaScript' }, source: 'USER_SELECTED', userSkills: [] },
      ];
      await renderSkillComponent();
      await waitFor(() => screen.getByText('Add Interest'));
      await act(async () => {
        userEvent.click(screen.getByText('Add Interest'));
      });
      expect(document.querySelector('button#skill-1')).toBeNull();
      expect(document.querySelector('button#skill-2')).not.toBeNull();
    });

    it('inactiveAndGeneralSkills_areNotOffered_andEmptyStateShown', async () => {
      skillsHook.skills = [
        { id: '5', name: 'General', state: 'ACTIVE' },
        { id: '6', name: 'Retired', state: 'INACTIVE' },
      ];
      await goToUpdateMode();
      expect(document.querySelector('#skill-5')).toBeNull();
      expect(document.querySelector('#skill-6')).toBeNull();
      expect(screen.getByText('alm.profile.skills.noSkill')).toBeInTheDocument();
    });

    it('hasMoreSkills_showsExploreMore_andClickCallsLoadMoreSkills', async () => {
      skillsHook.hasMoreSkills = true;
      await goToUpdateMode();
      await act(async () => {
        userEvent.click(screen.getByText('Explore more'));
      });
      expect(skillsHook.loadMoreSkills).toHaveBeenCalledTimes(1);
    });
  });

  describe('ADD mode (from URL)', () => {
    beforeEach(() => {
      (window as any).location = { hash: '#/skills?mode=add' };
    });

    async function selectSkillOneAndSave() {
      await renderSkillComponent();
      await waitFor(() => expect(document.querySelector('#skill-1')).not.toBeNull());
      await act(async () => {
        userEvent.click(document.querySelector('#skill-1') as HTMLElement);
      });
      await act(async () => {
        userEvent.click(screen.getByText('Add'));
      });
    }

    it('loadsSkillsOnMount_andShowsAddSubHeading', async () => {
      await renderSkillComponent();
      expect(mockFetchSkills).toHaveBeenCalled();
      expect(
        screen.getByText(/Select at least one interest to begin with\./)
      ).toBeInTheDocument();
    });

    it('save_navigatesHome_insteadOfReturningToViewMode', async () => {
      await selectSkillOneAndSave();
      expect(mockSaveUserSkillInterest).toHaveBeenCalledWith(['1']);
      expect(SendLinkEvent).toHaveBeenCalledWith('/home');
      expect(mockFetchUserSkillInterest).not.toHaveBeenCalled();
      expect(screen.getByText('Tell us a bit about your interests')).toBeInTheDocument();
    });

    it('save_withCustomLandingPage_navigatesToCustomPage', async () => {
      (getALMObject as jest.Mock).mockReturnValue({
        getLandingPageFromMenu: () => ({ id: 'page-9', isDefault: false, pageType: 'HOME' }),
        navigateToCustomPage: mockNavigateToCustomPage,
      });
      await selectSkillOneAndSave();
      expect(mockNavigateToCustomPage).toHaveBeenCalledWith('page-9');
      expect(SendLinkEvent).not.toHaveBeenCalled();
    });
  });

  describe('PRL enabled', () => {
    const prlAccount = { ...DEFAULT_ACCOUNT, prlCriteria: { enabled: true } };

    it('withNoSkillInterests_showsPageHeadingOnly_noSectionNoButtons', async () => {
      (getALMAccount as jest.Mock).mockResolvedValue(prlAccount);
      interestHook.items = [];
      const { container } = await renderSkillComponent();
      await waitFor(() =>
        expect(screen.getByText('Your areas of interest')).toBeInTheDocument()
      );
      expect(screen.queryByText('Go to Home')).toBeNull();
      expect(screen.queryByText('Add Interest')).toBeNull();
      expect(container.querySelector('[data-testid="no-skill-icon"]')).toBeNull();
      expect(screen.queryByText('alm.community.board.skills')).toBeNull();
      expect(screen.getByTestId('prl-section')).toBeInTheDocument();
    });

    it('withSkillInterests_showsInterestHeaderAndSkillsAndGoToHome', async () => {
      (getALMAccount as jest.Mock).mockResolvedValue(prlAccount);
      interestHook.items = interestWith('USER_SELECTED', []);
      const { container } = await renderSkillComponent();
      await waitFor(() =>
        expect(screen.getByText('alm.community.board.skills')).toBeInTheDocument()
      );
      expect(container.querySelector('#skill-i1')).not.toBeNull();
      expect(screen.getByText('Go to Home')).toBeInTheDocument();
      expect(screen.queryByText('Add Interest')).toBeNull();
    });
  });

  describe('tab visibility by account type', () => {
    const cases: Array<[string, any, boolean]> = [
      ['externalEnabled', { enableExternalSkills: true }, true],
      ['prlEnabled', { enableExternalSkills: true, prlCriteria: { enabled: true } }, false],
      ['cpeNewRecommendation', { enableExternalSkills: true, recommendationAccountType: 'CPENEW' }, false],
      ['cpeRecommendation', { enableExternalSkills: true, recommendationAccountType: 'CPE' }, false],
      ['otherRecommendation', { enableExternalSkills: true, recommendationAccountType: 'OTHER' }, true],
      ['externalDisabled', { enableExternalSkills: false }, false],
    ];
    it.each(cases)('tabMenuVisibility_%s', async (_name, override, shown) => {
      (getALMAccount as jest.Mock).mockResolvedValue({ ...DEFAULT_ACCOUNT, ...override });
      interestHook.items = interestWith('USER_SELECTED', []);
      const { container } = await renderSkillComponent();
      await act(async () => {});
      expect(container.querySelector('[role="tablist"]') !== null).toBe(shown);
    });
  });
});
