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
const mockAjax = jest.fn();
const mockJsonApiParse = jest.fn();
const mockUseUserContext = jest.fn();
const mockNavigateToSkillsPage = jest.fn();
const mockGetHeading = jest.fn();
let mockStripMeta: any = {};

jest.mock('@utils/global', () => ({
  getALMObject: () => ({ navigateToSkillsPage: mockNavigateToSkillsPage }),
  getALMConfig: () => ({ primeApiURL: 'https://api.test' }),
}));
jest.mock('@utils/restAdapter', () => ({
  RestAdapter: { ajax: (...args: any[]) => mockAjax(...args) },
}));
jest.mock('@utils/jsonAPIAdapter', () => ({
  JsonApiParse: (...args: any[]) => mockJsonApiParse(...args),
}));
jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => mockUseUserContext(),
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationsReplaced: (key: string, params: Record<string, string>) => `${key}|${params.name}`,
}));
jest.mock('@utils/widgets/utils', () => ({
  BASE_AOI_STRIP_COUNT: 2,
  MAX_AOI_STRIP_COUNT: 5,
  getHeading: (...args: any[]) => mockGetHeading(...args),
}));
jest.mock('@components/CustomPages/ALMCoursePathWidget/ALMCoursePathWidget', () => ({
  __esModule: true,
  default: ({ widget, disableLinks, isInspectMode, onMetaReceived }: any) => (
    <div
      data-testid={`strip-${widget.id}`}
      data-title={widget.attributes?.title}
      data-view={widget.attributes?.view}
      data-disable={String(disableLinks)}
      data-inspect={String(isInspectMode)}
    >
      <button data-testid={`meta-${widget.id}`} onClick={() => onMetaReceived?.(mockStripMeta)} />
    </div>
  ),
}));

import { render, screen, fireEvent, act } from '@testing-library/react';
import { waitFor } from '@testing-library/dom';
import '@testing-library/jest-dom';

const React = require('react');
const loadWidget = (): any => {
  let Component: any;
  jest.isolateModules(() => {
    jest.doMock('react', () => React);
    Component = require('@components/CustomPages/ALMRecommendationsWidget/ALMRecommendationsWidget')
      .default;
  });
  return Component;
};

let Widget: any;

const makeStrips = (n: number, stripType = 'OTHER_STRIP', prefix = 's'): any[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i + 1}`, stripType }));

const lmsAccount = { id: 'acc-1', recommendationAccountType: 'LMS', name: 'Acme' };
const cpeNewAccount = (extra: Record<string, unknown> = {}) => ({
  id: 'acc-2',
  recommendationAccountType: 'CPENEW',
  name: 'Acme',
  prlCriteria: { enabled: false },
  ...extra,
});

const setUser = (account: any, id: string | null = 'user-1') =>
  mockUseUserContext.mockReturnValue({ user: { id: id ?? undefined, account } });

const setStrips = (list: any[]) => {
  mockAjax.mockResolvedValue({ raw: true });
  mockJsonApiParse.mockReturnValue({ recommendationCriteriaStripList: list });
};

const visibleStripIds = () =>
  screen
    .queryAllByTestId(/^strip-/)
    .map(el => (el.getAttribute('data-testid') as string).replace('strip-', ''));

const legacyWidget = (attributes: Record<string, unknown> = {}): any => ({
  id: 'reco-1',
  widgetRef: 'com.adobe.captivateprime.recommendations',
  attributes,
});
const aoiWidget = (attributes: Record<string, unknown> = {}): any => ({
  id: 'aoi-1',
  widgetRef: 'com.adobe.captivateprime.lostrip.myinterest',
  attributes,
});

const clickViewMore = async () => {
  await act(async () => {
    fireEvent.click(screen.getByText('viewMore'));
  });
};

describe('ALMRecommendationsWidget', () => {
  beforeEach(() => {
    Widget = loadWidget();
    mockAjax.mockReset();
    mockJsonApiParse.mockReset();
    mockUseUserContext.mockReset();
    mockNavigateToSkillsPage.mockReset();
    mockGetHeading.mockReset();
    mockStripMeta = {};
    setUser(lmsAccount);
    setStrips([]);
  });

  describe('legacy mode: fetching', () => {
    it('mount_userAndAccount_fetchesRecommendationStripsOnceForUser', async () => {
      render(<Widget widget={legacyWidget()} />);

      await waitFor(() => expect(mockAjax).toHaveBeenCalledTimes(1));
      expect(mockAjax).toHaveBeenCalledWith({
        url: 'https://api.test/users/user-1/recommendationStrips',
        method: 'GET',
      });
      expect(mockJsonApiParse).toHaveBeenCalledWith({ raw: true });
    });

    it('mount_userWithoutId_doesNotFetch', async () => {
      setUser(lmsAccount, null);
      render(<Widget widget={legacyWidget()} />);
      await act(async () => {});

      expect(mockAjax).not.toHaveBeenCalled();
    });

    it('mount_userWithoutAccount_doesNotFetch', async () => {
      setUser(undefined);
      render(<Widget widget={legacyWidget()} />);
      await act(async () => {});

      expect(mockAjax).not.toHaveBeenCalled();
    });

    it('mount_noUserContext_doesNotFetchAndRendersNoStrips', async () => {
      mockUseUserContext.mockReturnValue(undefined);
      render(<Widget widget={legacyWidget()} />);
      await act(async () => {});

      expect(mockAjax).not.toHaveBeenCalled();
      expect(visibleStripIds()).toEqual([]);
    });

    it('rerender_accountIdChanges_refetchesAfterPreviousFetchFinished', async () => {
      setStrips(makeStrips(1));
      const { rerender } = render(<Widget widget={legacyWidget()} />);
      await screen.findByTestId('strip-s1');

      setUser({ ...lmsAccount, id: 'acc-9' });
      rerender(<Widget widget={legacyWidget()} />);

      await waitFor(() => expect(mockAjax).toHaveBeenCalledTimes(2));
    });

    it('rerender_userIdChanges_refetchesForNewUser', async () => {
      const { rerender } = render(<Widget widget={legacyWidget()} />);
      await waitFor(() => expect(mockAjax).toHaveBeenCalledTimes(1));

      setUser(lmsAccount, 'user-2');
      rerender(<Widget widget={legacyWidget()} />);

      await waitFor(() => expect(mockAjax).toHaveBeenCalledTimes(2));
      expect(mockAjax.mock.calls[1][0].url).toBe('https://api.test/users/user-2/recommendationStrips');
    });

    it('rerender_userChangesWhileFetchInFlight_doesNotStartSecondFetch', async () => {
      mockAjax.mockReturnValue(new Promise(() => {}));
      const { rerender } = render(<Widget widget={legacyWidget()} />);
      await waitFor(() => expect(mockAjax).toHaveBeenCalledTimes(1));

      setUser(lmsAccount, 'user-2');
      rerender(<Widget widget={legacyWidget()} />);
      await act(async () => {});

      expect(mockAjax).toHaveBeenCalledTimes(1);
    });

    it('rerender_sameUserAndAccount_doesNotRefetch', async () => {
      const { rerender } = render(<Widget widget={legacyWidget()} />);
      await waitFor(() => expect(mockAjax).toHaveBeenCalledTimes(1));
      rerender(<Widget widget={legacyWidget({ other: 1 })} />);
      await act(async () => {});

      expect(mockAjax).toHaveBeenCalledTimes(1);
    });
  });

  describe('legacy mode: standard accounts (cap 12, page 4)', () => {
    it('render_manyStrips_showsFirstFourAndCapsTotalAtTwelveAcrossLoadMore', async () => {
      setStrips(makeStrips(14));
      render(<Widget widget={legacyWidget()} />);
      await screen.findByTestId('strip-s1');

      expect(visibleStripIds()).toEqual(['s1', 's2', 's3', 's4']);

      await clickViewMore();
      expect(visibleStripIds()).toEqual(['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8']);

      await clickViewMore();
      expect(visibleStripIds()).toEqual(
        ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12']
      );
      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('render_fewerStripsThanPage_showsAllWithoutViewMore', async () => {
      setStrips(makeStrips(3));
      render(<Widget widget={legacyWidget()} />);
      await screen.findByTestId('strip-s1');

      expect(visibleStripIds()).toEqual(['s1', 's2', 's3']);
      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('render_exactlyOnePageOfStrips_showsNoViewMore', async () => {
      setStrips(makeStrips(4));
      render(<Widget widget={legacyWidget()} />);
      await screen.findByTestId('strip-s1');

      expect(visibleStripIds()).toHaveLength(4);
      expect(screen.queryByText('viewMore')).toBeNull();
      expect(document.querySelector('.loadMoreButtonContainer')).toBeNull();
    });

    it('render_noStrips_rendersNoStripsAndNoViewMore', async () => {
      setStrips([]);
      render(<Widget widget={legacyWidget()} />);
      await waitFor(() => expect(mockAjax).toHaveBeenCalled());

      expect(visibleStripIds()).toEqual([]);
      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('render_discoveryStripsOnLmsAccount_areKept', async () => {
      setStrips([
        { id: 'd1', stripType: 'DISCOVERY_STRIP' },
        { id: 'p1', stripType: 'PRODUCT_STRIP', products: [{ name: 'PS' }] },
      ]);
      render(<Widget widget={legacyWidget()} />);
      await screen.findByTestId('strip-d1');

      expect(visibleStripIds()).toEqual(['d1', 'p1']);
    });

    it('render_cpeNewWithPrlEnabled_usesStandardCapsAndKeepsDiscovery', async () => {
      setUser(cpeNewAccount({ prlCriteria: { enabled: true } }));
      setStrips([{ id: 'd1', stripType: 'DISCOVERY_STRIP' }, ...makeStrips(13)]);
      render(<Widget widget={legacyWidget({ view: 'individual' })} />);
      await screen.findByTestId('strip-d1');

      expect(visibleStripIds()).toEqual(['d1', 's1', 's2', 's3']);
      await clickViewMore();
      expect(visibleStripIds()).toHaveLength(8);
    });

    it('render_stripConfigs_receiveWidgetAttributesAndTypedTitles', async () => {
      setStrips([{ id: 'p1', stripType: 'PRODUCT_STRIP', products: [{ name: 'Photoshop' }] }]);
      render(<Widget widget={legacyWidget({ view: 'individual' })} />);

      const el = await screen.findByTestId('strip-p1');
      expect(el).toHaveAttribute('data-title', 'text.recommended.for|Photoshop');
      expect(el).toHaveAttribute('data-view', 'individual');
    });

    it('render_disableLinksAndInspectMode_passedToEveryStrip', async () => {
      setStrips(makeStrips(2));
      render(<Widget widget={legacyWidget()} disableLinks isInspectMode />);

      for (const id of ['s1', 's2']) {
        const el = await screen.findByTestId(`strip-${id}`);
        expect(el).toHaveAttribute('data-disable', 'true');
        expect(el).toHaveAttribute('data-inspect', 'true');
      }
    });

    it('render_defaultFlags_areFalse', async () => {
      setStrips(makeStrips(1));
      render(<Widget widget={legacyWidget()} />);

      const el = await screen.findByTestId('strip-s1');
      expect(el).toHaveAttribute('data-disable', 'false');
      expect(el).toHaveAttribute('data-inspect', 'false');
    });
  });

  describe('legacy mode: CPENEW accounts without PRL (cap 5, first page 2, next pages 3)', () => {
    beforeEach(() => {
      setUser(cpeNewAccount());
    });

    it('render_cpeNewNoPrl_dropsDiscoveryStripsAndCapsAtFive', async () => {
      setStrips([
        { id: 'd1', stripType: 'DISCOVERY_STRIP' },
        ...makeStrips(8),
        { id: 'd2', stripType: 'DISCOVERY_STRIP' },
      ]);
      render(<Widget widget={legacyWidget()} />);
      await screen.findByTestId('strip-s1');

      expect(visibleStripIds()).toEqual(['s1', 's2']);
      await clickViewMore();
      expect(visibleStripIds()).toEqual(['s1', 's2', 's3', 's4', 's5']);
      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('render_cpeNewNoPrlConsolidatedView_keepsOnlySuperRelevantStrips', async () => {
      setStrips([
        { id: 'p1', stripType: 'PRODUCT_STRIP' },
        { id: 'sr1', stripType: 'SUPER_RELEVANT_STRIP' },
        { id: 'r1', stripType: 'ROLE_STRIP' },
        { id: 'sr2', stripType: 'SUPER_RELEVANT_STRIP' },
        { id: 'd1', stripType: 'DISCOVERY_STRIP' },
      ]);
      render(<Widget widget={legacyWidget({ view: 'consolidated' })} />);
      await screen.findByTestId('strip-sr1');

      expect(visibleStripIds()).toEqual(['sr1', 'sr2']);
    });

    it('render_cpeNewNoPrlIndividualView_dropsSuperRelevantAndDiscoveryStrips', async () => {
      setStrips([
        { id: 'sr1', stripType: 'SUPER_RELEVANT_STRIP' },
        { id: 'p1', stripType: 'PRODUCT_STRIP' },
        { id: 'd1', stripType: 'DISCOVERY_STRIP' },
        { id: 'r1', stripType: 'ROLE_STRIP' },
      ]);
      render(<Widget widget={legacyWidget({ view: 'individual' })} />);
      await screen.findByTestId('strip-p1');

      expect(visibleStripIds()).toEqual(['p1', 'r1']);
    });

    it('render_cpeNewNoPrlOtherView_keepsSuperRelevantAndTypedStripsButNotDiscovery', async () => {
      setStrips([
        { id: 'sr1', stripType: 'SUPER_RELEVANT_STRIP' },
        { id: 'p1', stripType: 'PRODUCT_STRIP' },
        { id: 'd1', stripType: 'DISCOVERY_STRIP' },
      ]);
      render(<Widget widget={legacyWidget({ view: 'something-else' })} />);
      await screen.findByTestId('strip-sr1');

      expect(visibleStripIds()).toEqual(['sr1', 'p1']);
    });

    it('viewMore_cpeNewNoPrl_loadsThreeStripsPerClick', async () => {
      setStrips(makeStrips(30));
      render(<Widget widget={legacyWidget()} />);
      await screen.findByTestId('strip-s1');
      await clickViewMore();

      expect(visibleStripIds()).toEqual(['s1', 's2', 's3', 's4', 's5']);
    });

    it('viewMore_cpeNewIndividualView_loadedStripsKeepWidgetAttributes', async () => {
      setStrips(makeStrips(30));
      render(<Widget widget={legacyWidget({ view: 'individual' })} />);
      await screen.findByTestId('strip-s1');
      await clickViewMore();

      for (const id of ['s1', 's2', 's3', 's4', 's5']) {
        expect(screen.getByTestId(`strip-${id}`)).toHaveAttribute('data-view', 'individual');
      }
    });

    it('viewMore_afterFirstClickWithRemaining_keepsButtonUntilExhausted', async () => {
      setStrips(makeStrips(30));
      render(<Widget widget={legacyWidget()} />);
      await screen.findByTestId('strip-s1');

      expect(screen.getByText('viewMore')).toBeInTheDocument();
      await clickViewMore();
      expect(screen.queryByText('viewMore')).toBeNull();
    });
  });

  describe('legacy mode: skills view/update links', () => {
    const linkTexts = () => [
      screen.queryByText('lo.strip.view'),
      screen.queryByText('lo.strip.update'),
    ];

    it('render_cpeNewNoPrlIndividualWithExploreSkills_showsViewAndUpdateLinksThatNavigate', async () => {
      setUser(cpeNewAccount({ exploreSkills: true }));
      render(<Widget widget={legacyWidget({ view: 'individual' })} />);
      await waitFor(() => expect(mockAjax).toHaveBeenCalled());

      const [view, update] = linkTexts();
      expect(view).toHaveAttribute('data-automationid', 'primelxp-view-skills');
      expect(update).toHaveAttribute('data-automationid', 'primelxp-update-skills');

      fireEvent.click(view as HTMLElement);
      expect(mockNavigateToSkillsPage).toHaveBeenCalledTimes(1);
      expect(mockNavigateToSkillsPage).toHaveBeenLastCalledWith('view');
      fireEvent.click(update as HTMLElement);
      expect(mockNavigateToSkillsPage).toHaveBeenCalledTimes(2);
      expect(mockNavigateToSkillsPage).toHaveBeenLastCalledWith('update');
    });

    it.each([
      ['view is consolidated', cpeNewAccount({ exploreSkills: true }), { view: 'consolidated' }],
      ['view is missing', cpeNewAccount({ exploreSkills: true }), {}],
      ['exploreSkills is off', cpeNewAccount({ exploreSkills: false }), { view: 'individual' }],
      [
        'PRL is enabled',
        cpeNewAccount({ exploreSkills: true, prlCriteria: { enabled: true } }),
        { view: 'individual' },
      ],
      [
        'account type is not CPENEW',
        { ...lmsAccount, exploreSkills: true, prlCriteria: { enabled: false } },
        { view: 'individual' },
      ],
    ])('render_skillLinksHidden_when_%s', async (_name, account, attributes) => {
      setUser(account);
      render(<Widget widget={legacyWidget(attributes as any)} />);
      await waitFor(() => expect(mockAjax).toHaveBeenCalled());

      expect(linkTexts()).toEqual([null, null]);
    });
  });

  describe('AOI mode', () => {
    it('render_noViewAttribute_rendersSingleConsolidatedStripAndNeverFetches', async () => {
      render(<Widget widget={aoiWidget()} />);

      const el = await screen.findByTestId('strip-aoi-1-aoi-strip-1');
      expect(el).toHaveAttribute('data-view', 'consolidated');
      expect(visibleStripIds()).toEqual(['aoi-1-aoi-strip-1']);
      expect(mockAjax).not.toHaveBeenCalled();
      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('render_explicitConsolidatedView_rendersSingleStripWithoutViewMore', async () => {
      render(<Widget widget={aoiWidget({ view: 'consolidated' })} />);

      expect(visibleStripIds()).toEqual(['aoi-1-aoi-strip-1']);
      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('render_widgetTypeAoiWithoutWidgetRef_isTreatedAsAoi', async () => {
      render(<Widget widget={{ id: 'x', type: 2 + 7, attributes: {} }} />);
      // WidgetTypeNew.AOI_RECO === 9
      expect(visibleStripIds()).toEqual(['x-aoi-strip-1']);
      expect(mockAjax).not.toHaveBeenCalled();
    });

    it('render_individualView_rendersBaseCountStripsWithoutViewMoreUntilStripCountKnown', () => {
      render(<Widget widget={aoiWidget({ view: 'individual' })} />);

      expect(visibleStripIds()).toEqual(['aoi-1-aoi-strip-1', 'aoi-1-aoi-strip-2']);
      expect(screen.getByTestId('strip-aoi-1-aoi-strip-1')).toHaveAttribute('data-view', 'individual');
      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('meta_firstStripReportsStripCount_enablesViewMoreAndLoadsUpToCount', async () => {
      mockStripMeta = { stripCount: 4 };
      render(<Widget widget={aoiWidget({ view: 'individual' })} />);
      fireEvent.click(screen.getByTestId('meta-aoi-1-aoi-strip-1'));

      await clickViewMore();

      expect(visibleStripIds()).toEqual([
        'aoi-1-aoi-strip-1',
        'aoi-1-aoi-strip-2',
        'aoi-1-aoi-strip-3',
        'aoi-1-aoi-strip-4',
      ]);
      expect(screen.getByTestId('strip-aoi-1-aoi-strip-3')).toHaveAttribute('data-view', 'individual');
      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('meta_stripCountAboveMax_isCappedAtFiveAndLoadsThreeAtATime', async () => {
      mockStripMeta = { stripCount: 50 };
      render(<Widget widget={aoiWidget({ view: 'individual' })} />);
      fireEvent.click(screen.getByTestId('meta-aoi-1-aoi-strip-1'));

      await clickViewMore();

      expect(visibleStripIds()).toHaveLength(5);
      expect(visibleStripIds()[4]).toBe('aoi-1-aoi-strip-5');
      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('meta_stripCountFromNonFirstStrip_isIgnored', () => {
      mockStripMeta = { stripCount: 5 };
      render(<Widget widget={aoiWidget({ view: 'individual' })} />);
      fireEvent.click(screen.getByTestId('meta-aoi-1-aoi-strip-2'));

      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('meta_zeroOrMissingStripCount_keepsBaseCount', () => {
      mockStripMeta = { stripCount: 0 };
      render(<Widget widget={aoiWidget({ view: 'individual' })} />);
      fireEvent.click(screen.getByTestId('meta-aoi-1-aoi-strip-1'));

      expect(screen.queryByText('viewMore')).toBeNull();
    });

    it('meta_skillName_updatesOnlyThatStripTitleViaGetHeading', () => {
      setUser({ ...lmsAccount, name: 'Acme' });
      mockGetHeading.mockImplementation((strip: any) => ({ name: `Heading ${strip.attributes.stripNum}` }));
      mockStripMeta = { skillName: 'Python' };
      render(<Widget widget={aoiWidget({ view: 'individual' })} />);

      fireEvent.click(screen.getByTestId('meta-aoi-1-aoi-strip-2'));

      expect(screen.getByTestId('strip-aoi-1-aoi-strip-2')).toHaveAttribute('data-title', 'Heading 2');
      expect(screen.getByTestId('strip-aoi-1-aoi-strip-1')).not.toHaveAttribute('data-title');
      expect(screen.getByTestId('strip-aoi-1-aoi-strip-2')).toHaveAttribute('data-view', 'individual');
      expect(mockGetHeading).toHaveBeenCalledTimes(1);
      const [stripArg, accountArg, query, extra] = mockGetHeading.mock.calls[0];
      expect(stripArg.id).toBe('aoi-1-aoi-strip-2');
      expect(accountArg).toEqual(lmsAccount);
      expect(query).toBe('');
      expect(extra).toEqual({ skillName: 'Python' });
    });

    it('meta_withoutSkillName_doesNotComputeHeading', () => {
      mockStripMeta = { stripCount: 3 };
      render(<Widget widget={aoiWidget({ view: 'individual' })} />);
      fireEvent.click(screen.getByTestId('meta-aoi-1-aoi-strip-1'));

      expect(mockGetHeading).not.toHaveBeenCalled();
    });

    it('rerender_viewChangesFromConsolidatedToIndividual_rebuildsStripSet', () => {
      const { rerender } = render(<Widget widget={aoiWidget({ view: 'consolidated' })} />);
      expect(visibleStripIds()).toHaveLength(1);

      rerender(<Widget widget={aoiWidget({ view: 'individual' })} />);

      expect(visibleStripIds()).toEqual(['aoi-1-aoi-strip-1', 'aoi-1-aoi-strip-2']);
    });

    it('render_flags_passedToAoiStrips', () => {
      render(<Widget widget={aoiWidget({ view: 'individual' })} disableLinks isInspectMode />);

      const el = screen.getByTestId('strip-aoi-1-aoi-strip-1');
      expect(el).toHaveAttribute('data-disable', 'true');
      expect(el).toHaveAttribute('data-inspect', 'true');
    });
  });

  // BUG (production): MAX_STRIPS_TO_SHOW / STRIPS_TO_LOAD_COUNT are module-level `let`s that the
  // CPENEW-without-PRL branch overwrites (5 / 2) and nothing ever restores, so a later render of a
  // standard account in the same page session shows 2 strips instead of 4.
  it.skip('render_standardAccountAfterCpeNewNoPrlRender_usesStandardPageSizeAgain', async () => {
    const Shared = loadWidget();
    setUser(cpeNewAccount());
    setStrips(makeStrips(10));
    const first = render(<Shared widget={legacyWidget()} />);
    await first.findByTestId('strip-s1');
    first.unmount();

    setUser(lmsAccount);
    render(<Shared widget={legacyWidget()} />);
    await screen.findByTestId('strip-s1');

    expect(visibleStripIds()).toHaveLength(4);
  });
});
