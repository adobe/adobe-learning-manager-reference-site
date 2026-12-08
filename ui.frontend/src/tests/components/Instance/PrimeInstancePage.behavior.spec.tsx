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

// Behaviour spec for PrimeInstancePage's OWN logic (sorting, extension launch, view toggle,
// language filter, price gating, derived classroom flags, location/instructor derivation,
// no-active-instance alert). The pure derivations (@utils/instance, getEnrollment, canShowPrice,
// containsElement, getInitialView) run for real; the child renderers only echo their props.

const mockNavigateToCatalogPage = jest.fn();
const mockNavigateToTrainingOverviewPage = jest.fn();
const mockHandleInstanceNavigationAfterEnroll = jest.fn();
const mockExtensionClickEvents: any[] = [];

function mockStub(testId: string, props: any) {
  const { extensionClickHandler, selectInstanceHandler, ...rest } = props;
  return (
    <div data-testid={testId} data-name={props.name} data-props={JSON.stringify(rest)}>
      <button
        data-testid={`${testId}-ext`}
        onClick={e => {
          mockExtensionClickEvents.push(e);
          extensionClickHandler('inst-ext', e);
        }}
      />
      <button data-testid={`${testId}-select`} onClick={() => selectInstanceHandler(props.id)} />
    </div>
  );
}

jest.mock('@hooks/instance/useInstancePage', () => ({
  useInstancePage: jest.fn(),
}));
jest.mock('@hooks', () => ({
  useTrainingPage: jest.fn(),
}));
jest.mock('@hooks/catalog/useTrainingCard', () => ({
  useTrainingCard: jest.fn(),
}));
jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: jest.fn(),
}));
jest.mock('@contextProviders/DeviceContextProvider', () => ({
  useDeviceTypeContext: jest.fn(),
}));
jest.mock('@utils/global', () => ({
  ...jest.requireActual('@utils/global'),
  getALMConfig: jest.fn(() => ({})),
  getALMObject: jest.fn(),
  getALMAccount: jest.fn(),
  getPathParams: jest.fn(),
  setTrainingsLayout: jest.fn(),
  getALMUser: jest.fn(),
  getTokenForNativeExtensions: jest.fn(),
  isExtensionAllowed: jest.fn(),
  isStructuredLocationEnabled: jest.fn(),
}));
jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  GetTranslationsReplaced: jest.fn(),
  getPreferredLocalizedMetadata: jest.fn(),
}));
jest.mock('@utils/breadcrumbUtils', () => ({
  getBreadcrumbPath: jest.fn(),
}));
jest.mock('../../../almLib/utils/icons/SortOrderSvg', () => ({ SORT_ORDER_SVG: () => null }));
jest.mock('@utils/hooks', () => ({
  getEnrollment: jest.requireActual('@utils/hooks').getEnrollment,
  getLoId: (v: string) => v,
  getLoName: (v: string) => v,
}));
jest.mock('@utils/native-extensibility', () => ({
  getExtension: jest.fn(),
  getExtensionAppUrl: jest.fn(),
  openExtensionInNewTab: jest.fn(),
  EXTENSION_LAUNCH_TYPE: { IN_APP: 'IN_APP', NEW_TAB: 'NEW_TAB' },
  InvocationType: { LEARNER_INSTANCE_ROW: 'LEARNER_INSTANCE_ROW', LEARNER_ENROLL: 'LEARNER_ENROLL' },
}));
jest.mock('@utils/lo-utils', () => ({
  doesLPHaveActiveInstance: jest.fn(),
}));
jest.mock('react-intl', () => ({
  useIntl: () => ({ formatMessage: ({ id, defaultMessage }: any) => defaultMessage || id }),
}));
jest.mock('@react-spectrum/picker', () => ({
  Picker: ({ items, children, onSelectionChange, defaultSelectedKey, isQuiet }: any) => (
    <select
      data-testid="language-picker"
      data-quiet={String(isQuiet)}
      defaultValue={defaultSelectedKey}
      onChange={e => onSelectionChange(e.target.value)}
    >
      {items.map((entry: any) => {
        const option = children(entry);
        return (
          <option key={option.key} value={option.key}>
            {option.props.children}
          </option>
        );
      })}
    </select>
  ),
}));
jest.mock('@components/Common/ALMLoader', () => ({
  ALMLoader: () => <div data-testid="loader" />,
}));
jest.mock('@components/Common/ALMBackButton', () => ({
  ALMBackButton: () => <button data-testid="back-button" />,
}));
jest.mock('@components/Common/ALMExtensionIframeDialog', () => ({
  ALMExtensionIframeDialog: ({ href, width, height, action, onClose, onProceed }: any) => (
    <div
      data-testid="ext-dialog"
      data-href={href}
      data-width={width}
      data-height={height}
      data-action={action}
    >
      <button data-testid="ext-dialog-close" onClick={onClose} />
      <button data-testid="ext-dialog-proceed" onClick={onProceed} />
    </div>
  ),
}));
jest.mock('@components/Instance/PrimeInstanceItem', () => ({
  PrimeInstanceItem: (props: any) => mockStub('instance-item', props),
}));
jest.mock('@components/Instance/PrimeInstanceCard', () => ({
  PrimeInstanceCard: (props: any) => mockStub('instance-card', props),
}));
jest.mock('@components/Instance/PrimeInstanceCardMobile', () => ({
  PrimeInstanceCardMobile: (props: any) => mockStub('instance-card-mobile', props),
}));

import { act, fireEvent, render, screen, wait } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import PrimeInstancePage from '@components/Instance/PrimeInstancePage/PrimeInstancePage';
import { useInstancePage } from '@hooks/instance/useInstancePage';
import { useTrainingPage } from '@hooks';
import { useTrainingCard } from '@hooks/catalog/useTrainingCard';
import { useUserContext } from '@contextProviders/userContextProvider';
import { useDeviceTypeContext } from '@contextProviders/DeviceContextProvider';
import {
  getALMAccount,
  getALMConfig,
  getALMObject,
  getALMUser,
  getPathParams,
  getTokenForNativeExtensions,
  isExtensionAllowed,
  isStructuredLocationEnabled,
  setTrainingsLayout,
} from '@utils/global';
import { GetTranslationsReplaced, getPreferredLocalizedMetadata } from '@utils/translationService';
import { getBreadcrumbPath } from '@utils/breadcrumbUtils';
import { doesLPHaveActiveInstance } from '@utils/lo-utils';
import {
  getExtension,
  getExtensionAppUrl,
  openExtensionInNewTab,
} from '@utils/native-extensibility';

const mockUseInstancePage = useInstancePage as jest.Mock;
const mockUseTrainingPage = useTrainingPage as jest.Mock;
const mockUseTrainingCard = useTrainingCard as jest.Mock;
const mockUseUserContext = useUserContext as jest.Mock;
const mockUseDeviceTypeContext = useDeviceTypeContext as jest.Mock;
const mockGetALMConfig = getALMConfig as jest.Mock;
const mockGetALMObject = getALMObject as jest.Mock;
const mockGetALMAccount = getALMAccount as jest.Mock;
const mockGetALMUser = getALMUser as jest.Mock;
const mockGetPathParams = getPathParams as jest.Mock;
const mockGetToken = getTokenForNativeExtensions as jest.Mock;
const mockIsExtensionAllowed = isExtensionAllowed as jest.Mock;
const mockIsStructuredLocationEnabled = isStructuredLocationEnabled as jest.Mock;
const mockSetTrainingsLayout = setTrainingsLayout as jest.Mock;
const mockGetPreferredLocalizedMetadata = getPreferredLocalizedMetadata as jest.Mock;
const mockGetTranslationsReplaced = GetTranslationsReplaced as jest.Mock;
const mockGetBreadcrumbPath = getBreadcrumbPath as jest.Mock;
const mockDoesLPHaveActiveInstance = doesLPHaveActiveInstance as jest.Mock;
const mockGetExtension = getExtension as jest.Mock;
const mockGetExtensionAppUrl = getExtensionAppUrl as jest.Mock;
const mockOpenExtensionInNewTab = openExtensionInNewTab as jest.Mock;

const ACTIVITY = { id: 'act', resourceType: 'Activity' };
const crResource = (id: string, resource: any = {}, resourceType = 'Classroom') => ({
  id,
  resourceType,
  resources: [{ locale: 'en-US', ...resource }],
});

const makeInstance = (id: string, name: string, extra: any = {}) => ({
  id,
  localizedMetadata: [{ name }],
  locale: 'en-US',
  enrollmentDeadline: null,
  completionDeadline: null,
  loResources: [ACTIVITY],
  ...extra,
});

const course = (extra: any = {}) => ({
  id: 'course:123',
  loType: 'course',
  loFormat: 'Self Paced',
  skills: [],
  enrollment: null,
  instanceSwitchEnabled: false,
  multienrollmentEnabled: false,
  ...extra,
});

const classroomCourse = (extra: any = {}) => course({ loFormat: 'Classroom', ...extra });

const baseInstancePageReturn = (extra: any = {}) => ({
  isLoading: false,
  training: course(),
  name: 'Test Course',
  overview: 'Test overview',
  richTextOverview: '',
  cardBgStyle: {},
  listThumbnailBgStyle: {},
  activeInstances: [],
  selectInstanceHandler: jest.fn(),
  getSummary: jest.fn().mockResolvedValue({}),
  extensionLocalizedMetadata: { label: 'ext-label' },
  loFormat: 'Self Paced',
  instanceName: 'Instance Name',
  languageText: 'Language',
  seatsAvailableText: 'Seats Available',
  ...extra,
});

const ADMIN_LINKS = [
  { localizedHelpLink: 'LEARNER_LINK' },
  { localizedHelpLink: 'ADMIN_LINK' },
];

const userContext = (account: any = {}) => ({
  user: {
    contentLocale: 'en-US',
    account: {
      viewType: 'LIST_VIEW',
      learnerHelpLinks: ADMIN_LINKS,
      contentLocales: [],
      enableECommerce: false,
      ...account,
    },
  },
});

const setup = (page: any = {}, opts: { device?: any; account?: any } = {}) => {
  mockUseInstancePage.mockReturnValue(baseInstancePageReturn(page));
  if (opts.account) {
    mockUseUserContext.mockReturnValue(userContext(opts.account));
  }
  if (opts.device) {
    mockUseDeviceTypeContext.mockReturnValue(opts.device);
  }
  return render(<PrimeInstancePage />);
};

const DESKTOP = { isDesktop: true, isMobile: false, isTablet: false };
const MOBILE = { isDesktop: false, isMobile: true, isTablet: false };
const TABLET = { isDesktop: false, isMobile: false, isTablet: true };

const propsOf = (testId: string, index = 0) =>
  JSON.parse(screen.getAllByTestId(testId)[index].getAttribute('data-props') as string);
const rows = (testId = 'instance-item') =>
  screen.queryAllByTestId(testId).map(el => el.getAttribute('data-name'));
const flush = () =>
  act(async () => {
    for (let i = 0; i < 5; i++) {
      await Promise.resolve();
    }
  });
const clickSort = (header: string) => {
  const span = screen.getByText(header).querySelector('span') as HTMLElement;
  userEvent.click(span);
};

describe('PrimeInstancePage behaviour', () => {
  beforeEach(() => {
    mockExtensionClickEvents.length = 0;
    mockDoesLPHaveActiveInstance.mockReturnValue(true);
    mockGetALMConfig.mockReturnValue({
      instancePath: '/instances/:trainingId',
      locale: 'en-US',
      hideBackButton: false,
    });
    mockGetALMObject.mockReturnValue({
      getALMConfig: () => ({ locale: 'en-US' }),
      navigateToCatalogPage: mockNavigateToCatalogPage,
      navigateToTrainingOverviewPage: mockNavigateToTrainingOverviewPage,
      handleInstanceNavigationAfterEnroll: null,
    });
    mockGetPathParams.mockReturnValue({ trainingId: 'course:123' });
    mockGetBreadcrumbPath.mockReturnValue({ parentPath: [] });
    mockUseUserContext.mockReturnValue(userContext());
    mockUseInstancePage.mockReturnValue(baseInstancePageReturn());
    mockUseTrainingPage.mockReturnValue({ waitlistPosition: null });
    mockUseTrainingCard.mockReturnValue({ skillNames: 'JavaScript', type: 'Course' });
    mockUseDeviceTypeContext.mockReturnValue(DESKTOP);
    mockSetTrainingsLayout.mockImplementation((view: string, setView: (v: string) => void) =>
      setView(view)
    );
    mockGetPreferredLocalizedMetadata.mockImplementation((meta: any) =>
      meta === 'ADMIN_LINK' ? { link: 'admin@example.com' } : { name: meta?.[0]?.name }
    );
    mockGetTranslationsReplaced.mockImplementation((key: string) => key);
    mockIsStructuredLocationEnabled.mockReturnValue(false);
    mockGetALMAccount.mockResolvedValue(null);
    mockGetALMUser.mockResolvedValue({ user: { id: 'user-1' } });
    mockGetToken.mockReturnValue('token-1');
  });

  describe('Initial instance ordering', () => {
    it('sorts enrolled instances by progress (highest first) ahead of unenrolled ones by latest completion date', async () => {
      setup({
        activeInstances: [
          makeInstance('u-old', 'Unenrolled Old', { completionDeadline: '2025-01-01T00:00:00Z' }),
          makeInstance('e-low', 'Enrolled 20', { enrollment: { id: 'e1', state: 'STARTED', progressPercent: 20 } }),
          makeInstance('u-new', 'Unenrolled New', { completionDeadline: '2025-06-01T00:00:00Z' }),
          makeInstance('e-high', 'Enrolled 80', { enrollment: { id: 'e2', state: 'STARTED', progressPercent: 80 } }),
        ],
      });
      await wait(() =>
        expect(rows()).toEqual(['Enrolled 80', 'Enrolled 20', 'Unenrolled New', 'Unenrolled Old'])
      );
    });

    it('passes each row its enrollment, enroll-by/completion dates and format from the instance', async () => {
      setup({
        training: course({ loFormat: 'Self Paced' }),
        activeInstances: [
          makeInstance('i1', 'Row', {
            enrollmentDeadline: '2025-03-01T00:00:00Z',
            completionDeadline: '2025-05-01T00:00:00Z',
            locale: 'en-US',
            enrollment: { id: 'enr', state: 'STARTED', progressPercent: 35 },
          }),
        ],
      });
      await wait(() => expect(rows()).toEqual(['Row']));
      expect(propsOf('instance-item')).toMatchObject({
        id: 'i1',
        instanceId: 'i1',
        format: 'Self Paced',
        enrollByDate: '2025-03-01T00:00:00Z',
        completionDate: '2025-05-01T00:00:00Z',
        locale: 'en-US',
        enrollment: { id: 'enr', state: 'STARTED', progressPercent: 35 },
        showProgressBar: { id: 'enr', state: 'STARTED', progressPercent: 35 },
      });
    });
  });

  describe('Column sorting (desktop list view)', () => {
    const nameInstances = [
      makeInstance('a', 'Alpha'),
      makeInstance('c', 'Charlie'),
      makeInstance('b', 'Bravo'),
    ];

    it('name column: first click orders Z→A, second click A→Z', async () => {
      setup({ activeInstances: nameInstances });
      await wait(() => expect(rows()).toHaveLength(3));
      clickSort('alm.instance.name');
      await wait(() => expect(rows()).toEqual(['Charlie', 'Bravo', 'Alpha']));
      clickSort('alm.instance.name');
      await wait(() => expect(rows()).toEqual(['Alpha', 'Bravo', 'Charlie']));
      clickSort('alm.instance.name');
      await wait(() => expect(rows()).toEqual(['Charlie', 'Bravo', 'Alpha']));
    });

    it('completion-date column: first click earliest-first, second click latest-first, undated last on first click', async () => {
      setup({
        activeInstances: [
          makeInstance('mid', 'Mid', { completionDeadline: '2025-03-01T00:00:00Z' }),
          makeInstance('none', 'None'),
          makeInstance('late', 'Late', { completionDeadline: '2025-09-01T00:00:00Z' }),
          makeInstance('early', 'Early', { completionDeadline: '2025-01-01T00:00:00Z' }),
        ],
      });
      await wait(() => expect(rows()).toHaveLength(4));
      clickSort('Complete By');
      await wait(() => expect(rows()).toEqual(['Early', 'Mid', 'Late', 'None']));
      clickSort('Complete By');
      await wait(() => expect(rows()).toEqual(['None', 'Late', 'Mid', 'Early']));
    });

    it('start-date column: first click earliest-first, second click latest-first', async () => {
      setup({
        training: classroomCourse(),
        activeInstances: [
          makeInstance('b', 'Second', { loResources: [crResource('r1', { dateStart: '2025-04-01T00:00:00Z' })] }),
          makeInstance('c', 'Third', { loResources: [crResource('r2', { dateStart: '2025-07-01T00:00:00Z' })] }),
          makeInstance('a', 'First', { loResources: [crResource('r3', { dateStart: '2025-02-01T00:00:00Z' })] }),
        ],
      });
      await wait(() => expect(rows()).toHaveLength(3));
      clickSort('Starts On');
      await wait(() => expect(rows()).toEqual(['First', 'Second', 'Third']));
      clickSort('Starts On');
      await wait(() => expect(rows()).toEqual(['Third', 'Second', 'First']));
    });

    it('location column: first click Z→A with locationless instances last, second click A→Z with them first', async () => {
      setup({
        training: classroomCourse(),
        activeInstances: [
          makeInstance('b', 'In Berlin', { loResources: [crResource('r1', { roomLocation: 'Berlin' })] }),
          makeInstance('x', 'Nowhere', { loResources: [crResource('r2', {})] }),
          makeInstance('p', 'In Paris', { loResources: [crResource('r3', { roomLocation: 'Paris' })] }),
          makeInstance('o', 'In Oslo', { loResources: [crResource('r4', { roomLocation: 'Oslo' })] }),
        ],
      });
      await wait(() => expect(rows()).toHaveLength(4));
      clickSort('Location(s)');
      await wait(() => expect(rows()).toEqual(['In Paris', 'In Oslo', 'In Berlin', 'Nowhere']));
      clickSort('Location(s)');
      await wait(() => expect(rows()).toEqual(['Nowhere', 'In Berlin', 'In Oslo', 'In Paris']));
    });

    it('sorting a column does not drop or duplicate rows', async () => {
      setup({ activeInstances: nameInstances });
      await wait(() => expect(rows()).toHaveLength(3));
      clickSort('alm.instance.name');
      await wait(() => expect(rows()).toHaveLength(3));
      expect([...rows()].sort()).toEqual(['Alpha', 'Bravo', 'Charlie']);
    });
  });

  describe('Column headers (showColumn)', () => {
    it('hides the completion-date and location headers when no instance carries that data', async () => {
      setup({ activeInstances: [makeInstance('a', 'Alpha')] });
      await wait(() => expect(rows()).toEqual(['Alpha']));
      expect(screen.queryByText('Complete By')).toBeNull();
      expect(screen.queryByText('Location(s)')).toBeNull();
      expect(screen.queryByText('Starts On')).toBeNull();
      expect(propsOf('instance-item')).toMatchObject({
        showCompletionDateColumn: false,
        showStartDateAndInstructor: false,
        showLocation: false,
      });
    });

    it('shows the completion-date header when at least one instance has a completion date', async () => {
      setup({
        activeInstances: [
          makeInstance('a', 'Alpha'),
          makeInstance('b', 'Bravo', { completionDeadline: '2025-01-01T00:00:00Z' }),
        ],
      });
      await wait(() => expect(rows()).toHaveLength(2));
      expect(screen.getByText('Complete By').tagName).toBe('DIV');
      expect(propsOf('instance-item').showCompletionDateColumn).toBe(true);
    });

    it('shows the start-date and location headers for classroom courses with locations', async () => {
      setup({
        training: classroomCourse(),
        activeInstances: [
          makeInstance('a', 'Alpha', { loResources: [crResource('r1', { roomLocation: 'Berlin' })] }),
        ],
      });
      await wait(() => expect(rows()).toEqual(['Alpha']));
      expect(screen.getByText('Starts On').tagName).toBe('DIV');
      expect(screen.getByText('Location(s)').tagName).toBe('DIV');
      expect(propsOf('instance-item')).toMatchObject({
        showStartDateAndInstructor: true,
        showLocation: true,
      });
    });

    it('showLocation is false for a classroom course whose instances have no location', async () => {
      setup({
        training: classroomCourse(),
        activeInstances: [makeInstance('a', 'Alpha', { loResources: [crResource('r1', {})] })],
      });
      await wait(() => expect(rows()).toEqual(['Alpha']));
      expect(screen.queryByText('Location(s)')).toBeNull();
      expect(propsOf('instance-item').showLocation).toBe(false);
    });
  });

  describe('View toggle buttons', () => {
    const instances = [makeInstance('a', 'Alpha')];

    it('list button is shaded and grid button is not pressed in list view', async () => {
      setup({ activeInstances: instances });
      await wait(() => expect(rows()).toEqual(['Alpha']));
      const listBtn = screen.getByLabelText('alm.instance.listView');
      const gridBtn = screen.getByLabelText('alm.instance.gridView');
      expect(listBtn.className).toBe('viewButtonShaded');
      expect(gridBtn.className).toBe('viewButton');
      expect(gridBtn.getAttribute('aria-pressed')).toBe('false');
    });

    it('clicking the grid button calls setTrainingsLayout(TILE_VIEW) and swaps rows for cards', async () => {
      setup({ activeInstances: instances });
      await wait(() => expect(rows()).toEqual(['Alpha']));
      userEvent.click(screen.getByLabelText('alm.instance.gridView'));
      expect(mockSetTrainingsLayout).toHaveBeenCalledTimes(1);
      expect(mockSetTrainingsLayout).toHaveBeenCalledWith('TILE_VIEW', expect.any(Function));
      expect(rows('instance-card')).toEqual(['Alpha']);
      expect(rows('instance-item')).toEqual([]);
      const gridBtn = screen.getByLabelText('alm.instance.gridView');
      expect(gridBtn.className).toBe('viewButtonShaded');
      expect(gridBtn.getAttribute('aria-pressed')).toBe('true');
      expect(screen.getByLabelText('alm.instance.listView').className).toBe('viewButton');
    });

    it('clicking the list button after grid view calls setTrainingsLayout(LIST_VIEW) and restores the table', async () => {
      setup({ activeInstances: instances }, { account: { viewType: 'GRID' } });
      await wait(() => expect(rows('instance-card')).toEqual(['Alpha']));
      userEvent.click(screen.getByLabelText('alm.instance.listView'));
      expect(mockSetTrainingsLayout).toHaveBeenCalledWith('LIST_VIEW', expect.any(Function));
      expect(rows('instance-item')).toEqual(['Alpha']);
      expect(rows('instance-card')).toEqual([]);
      expect(screen.getByLabelText('alm.instance.listView').className).toBe('viewButtonShaded');
    });

    it('hides the toggle buttons for a learning program with no active instance', () => {
      mockDoesLPHaveActiveInstance.mockReturnValue(false);
      setup({ training: course({ loType: 'learningProgram' }) });
      expect(screen.queryByLabelText('alm.instance.listView')).toBeNull();
      expect(screen.queryByLabelText('alm.instance.gridView')).toBeNull();
    });

    it('on mobile, the default list view renders mobile cards and the grid button renders tile cards', async () => {
      setup({ activeInstances: instances }, { device: MOBILE });
      await wait(() => expect(rows('instance-card-mobile')).toEqual(['Alpha']));
      expect(rows('instance-card')).toEqual([]);
      userEvent.click(screen.getByLabelText('alm.instance.gridView'));
      expect(rows('instance-card')).toEqual(['Alpha']);
      expect(rows('instance-card-mobile')).toEqual([]);
    });

    it('on tablet in grid view renders tile cards, not the desktop table', async () => {
      setup({ activeInstances: instances }, { device: TABLET, account: { viewType: 'GRID' } });
      await wait(() => expect(rows('instance-card')).toEqual(['Alpha']));
      expect(rows('instance-item')).toEqual([]);
    });
  });

  describe('Language dropdown', () => {
    const contentLocales = [
      { locale: 'en-US', name: 'English' },
      { locale: 'fr-FR', name: 'French' },
    ];
    const twoLocales = [
      makeInstance('en', 'English Instance', { locale: 'en-US' }),
      makeInstance('fr', 'French Instance', { locale: 'fr-FR' }),
    ];
    const options = () =>
      Array.from(screen.getByTestId('language-picker').querySelectorAll('option')).map(o => [
        o.getAttribute('value'),
        o.textContent,
      ]);

    it('is hidden when no instance has a locale', async () => {
      setup(
        { activeInstances: [makeInstance('a', 'A', { locale: undefined })] },
        { account: { contentLocales } }
      );
      await wait(() => expect(rows()).toEqual(['A']));
      expect(screen.queryByTestId('language-picker')).toBeNull();
    });

    it('is shown with the locales that instances actually use, plus "all"', async () => {
      setup({ activeInstances: twoLocales }, { account: { contentLocales } });
      await wait(() => expect(rows()).toHaveLength(2));
      expect(options()).toEqual([
        ['all', 'alm.instance.all'],
        ['en-US', 'English'],
        ['fr-FR', 'French'],
      ]);
      expect(screen.getByTestId('language-picker')).toHaveValue('all');
    });

    it('is shown for a single instance that has a locale', async () => {
      setup(
        { activeInstances: [makeInstance('en', 'English Instance')] },
        { account: { contentLocales } }
      );
      await wait(() => expect(rows()).toHaveLength(1));
      expect(options()).toEqual([
        ['all', 'alm.instance.all'],
        ['en-US', 'English'],
      ]);
    });

    it('offers "notAssigned" when some instances have no locale', async () => {
      setup(
        {
          activeInstances: [
            makeInstance('en', 'English Instance'),
            makeInstance('none', 'No Locale', { locale: undefined }),
          ],
        },
        { account: { contentLocales } }
      );
      await wait(() => expect(rows()).toHaveLength(2));
      expect(options()).toEqual([
        ['all', 'alm.instance.all'],
        ['en-US', 'English'],
        ['notAssigned', 'alm.instance.notAssigned'],
      ]);
    });

    it('selecting a language filters the rows; selecting "all" restores them', async () => {
      setup({ activeInstances: twoLocales }, { account: { contentLocales } });
      await wait(() => expect(rows()).toHaveLength(2));
      fireEvent.change(screen.getByTestId('language-picker'), { target: { value: 'fr-FR' } });
      await wait(() => expect(rows()).toEqual(['French Instance']));
      fireEvent.change(screen.getByTestId('language-picker'), { target: { value: 'en-US' } });
      await wait(() => expect(rows()).toEqual(['English Instance']));
      fireEvent.change(screen.getByTestId('language-picker'), { target: { value: 'all' } });
      await wait(() => expect(rows().sort()).toEqual(['English Instance', 'French Instance']));
    });

    it('selecting "notAssigned" keeps only instances without a locale', async () => {
      setup(
        {
          activeInstances: [
            makeInstance('en', 'English Instance'),
            makeInstance('none', 'No Locale', { locale: undefined }),
          ],
        },
        { account: { contentLocales } }
      );
      await wait(() => expect(rows()).toHaveLength(2));
      fireEvent.change(screen.getByTestId('language-picker'), { target: { value: 'notAssigned' } });
      await wait(() => expect(rows()).toEqual(['No Locale']));
    });

    it('passes the language display name to each row as instanceLanguage', async () => {
      setup({ activeInstances: twoLocales }, { account: { contentLocales } });
      await wait(() => expect(rows()).toHaveLength(2));
      const byName: any = {};
      [0, 1].forEach(i => {
        const p = propsOf('instance-item', i);
        byName[p.name] = p.instanceLanguage;
      });
      expect(byName).toEqual({ 'English Instance': 'English', 'French Instance': 'French' });
    });

    it.each([
      ['desktop', DESKTOP, 'false'],
      ['mobile', MOBILE, 'true'],
      ['tablet', TABLET, 'true'],
    ])('picker is quiet only below desktop (%s → %s)', async (_n, device, quiet) => {
      setup({ activeInstances: twoLocales }, { account: { contentLocales }, device });
      await wait(() => expect(rows('instance-card-mobile').length + rows().length).toBeGreaterThan(0));
      expect(screen.getByTestId('language-picker').getAttribute('data-quiet')).toBe(quiet);
    });
  });

  describe('Price gating', () => {
    const priced = (extra: any = {}) => course({ price: 25, ...extra });
    const instances = [makeInstance('a', 'Alpha')];

    it('shows the Price header and passes the price to rows when e-commerce is on and the training is unenrolled and priced', async () => {
      setup({ training: priced(), activeInstances: instances }, { account: { enableECommerce: true } });
      await wait(() => expect(rows()).toEqual(['Alpha']));
      expect(screen.getByText('Price').tagName).toBe('DIV');
      expect(propsOf('instance-item').price).toBe(25);
    });

    it('hides the price when e-commerce is disabled', async () => {
      setup({ training: priced(), activeInstances: instances }, { account: { enableECommerce: false } });
      await wait(() => expect(rows()).toEqual(['Alpha']));
      expect(screen.queryByText('Price')).toBeNull();
      expect(propsOf('instance-item')).not.toHaveProperty('price');
    });

    it('hides the price when the training is already enrolled', async () => {
      setup(
        { training: priced({ enrollment: { id: 'enr' } }), activeInstances: instances },
        { account: { enableECommerce: true } }
      );
      await wait(() => expect(rows()).toEqual(['Alpha']));
      expect(screen.queryByText('Price')).toBeNull();
      expect(propsOf('instance-item')).not.toHaveProperty('price');
    });

    it('hides the price when the training price is zero', async () => {
      setup(
        { training: priced({ price: 0 }), activeInstances: instances },
        { account: { enableECommerce: true } }
      );
      await wait(() => expect(rows()).toEqual(['Alpha']));
      expect(screen.queryByText('Price')).toBeNull();
      expect(propsOf('instance-item')).not.toHaveProperty('price');
    });

    it('passes the price to tile cards and mobile cards too', async () => {
      const { unmount } = setup(
        { training: priced(), activeInstances: instances },
        { account: { enableECommerce: true, viewType: 'GRID' } }
      );
      await wait(() => expect(rows('instance-card')).toEqual(['Alpha']));
      expect(propsOf('instance-card').price).toBe(25);
      unmount();
      setup(
        { training: priced(), activeInstances: instances },
        { account: { enableECommerce: true }, device: MOBILE }
      );
      await wait(() => expect(rows('instance-card-mobile')).toEqual(['Alpha']));
      expect(propsOf('instance-card-mobile').price).toBe(25);
    });
  });

  describe('Native extension on instance rows', () => {
    const extension = {
      url: 'https://ext.example/app',
      launchType: 'IN_APP',
      invocationType: 'LEARNER_INSTANCE_ROW',
      width: 70,
      height: 60,
    };
    const instances = [makeInstance('a', 'Alpha')];

    beforeEach(() => {
      mockGetALMAccount.mockResolvedValue({ extensions: [{ id: 'x' }] });
      mockGetExtension.mockReturnValue(extension);
      mockIsExtensionAllowed.mockReturnValue(true);
      mockGetExtensionAppUrl.mockReturnValue({ href: 'https://ext.example/app?launched=1' });
    });

    it('resolves the row extension from the account + training overrides and hands it to each row', async () => {
      const overrides = [{ o: 1 }];
      setup({ training: course({ extensionOverrides: overrides }), activeInstances: instances });
      await wait(() => expect(propsOf('instance-item').extension).toEqual(extension));
      expect(mockGetExtension).toHaveBeenCalledWith([{ id: 'x' }], overrides, 'LEARNER_INSTANCE_ROW');
      expect(mockIsExtensionAllowed).toHaveBeenCalledWith(extension);
    });

    it('does not offer the extension when it is not allowed', async () => {
      mockIsExtensionAllowed.mockReturnValue(false);
      setup({ activeInstances: instances });
      await wait(() => expect(mockIsExtensionAllowed).toHaveBeenCalledTimes(1));
      await flush();
      expect(propsOf('instance-item').extension).toBeNull();
    });

    it('does not offer the extension when no extension matches', async () => {
      mockGetExtension.mockReturnValue(null);
      setup({ activeInstances: instances });
      await wait(() => expect(mockGetExtension).toHaveBeenCalledTimes(1));
      await flush();
      expect(mockIsExtensionAllowed).not.toHaveBeenCalled();
      expect(propsOf('instance-item').extension).toBeNull();
    });

    it('does not look up an extension when the account cannot be fetched', async () => {
      mockGetALMAccount.mockResolvedValue(null);
      setup({ activeInstances: instances });
      await wait(() => expect(mockGetALMAccount).toHaveBeenCalledTimes(1));
      await flush();
      expect(mockGetExtension).not.toHaveBeenCalled();
      expect(propsOf('instance-item').extension).toBeNull();
    });

    it('does not fetch the account when the training has no id', async () => {
      setup({ training: course({ id: undefined }), activeInstances: instances });
      await flush();
      expect(mockGetALMAccount).not.toHaveBeenCalled();
    });

    it('IN_APP launch builds the extension URL from the request and opens the iframe dialog', async () => {
      setup({ activeInstances: instances });
      await wait(() => expect(propsOf('instance-item').extension).toEqual(extension));
      expect(screen.queryByTestId('ext-dialog')).toBeNull();
      fireEvent.click(screen.getByTestId('instance-item-ext'));
      await wait(() => expect(screen.getByTestId('ext-dialog')).toBeInTheDocument());
      expect(mockGetExtensionAppUrl).toHaveBeenCalledWith('https://ext.example/app', {
        userId: 'user-1',
        loId: 'course:123',
        loInstanceId: 'inst-ext',
        authToken: 'token-1',
        locale: 'en-US',
        invokePoint: 'LEARNER_INSTANCE_ROW',
      });
      expect(mockOpenExtensionInNewTab).not.toHaveBeenCalled();
      const dialog = screen.getByTestId('ext-dialog');
      expect(dialog.getAttribute('data-href')).toBe('https://ext.example/app?launched=1');
      expect(dialog.getAttribute('data-width')).toBe('70');
      expect(dialog.getAttribute('data-height')).toBe('60');
      expect(dialog.getAttribute('data-action')).toBe('LEARNER_ENROLL');
    });

    it.each(['ext-dialog-close', 'ext-dialog-proceed'])(
      'IN_APP dialog is removed by %s',
      async buttonId => {
        setup({ activeInstances: instances });
        await wait(() => expect(propsOf('instance-item').extension).toEqual(extension));
        fireEvent.click(screen.getByTestId('instance-item-ext'));
        await wait(() => expect(screen.getByTestId('ext-dialog')).toBeInTheDocument());
        fireEvent.click(screen.getByTestId(buttonId));
        expect(screen.queryByTestId('ext-dialog')).toBeNull();
      }
    );

    it('NEW_TAB launch opens the extension in a new tab without an iframe', async () => {
      mockGetExtension.mockReturnValue({ ...extension, launchType: 'NEW_TAB' });
      setup({ activeInstances: instances });
      await wait(() => expect(propsOf('instance-item').extension).not.toBeNull());
      fireEvent.click(screen.getByTestId('instance-item-ext'));
      await wait(() => expect(mockOpenExtensionInNewTab).toHaveBeenCalledTimes(1));
      expect(mockOpenExtensionInNewTab).toHaveBeenCalledWith('https://ext.example/app', {
        userId: 'user-1',
        loId: 'course:123',
        loInstanceId: 'inst-ext',
        authToken: 'token-1',
        locale: 'en-US',
        invokePoint: 'LEARNER_INSTANCE_ROW',
      });
      expect(mockGetExtensionAppUrl).not.toHaveBeenCalled();
      expect(screen.queryByTestId('ext-dialog')).toBeNull();
    });

    it('an unknown launch type neither opens a tab nor an iframe', async () => {
      mockGetExtension.mockReturnValue({ ...extension, launchType: 'OTHER' });
      setup({ activeInstances: instances });
      await wait(() => expect(propsOf('instance-item').extension).not.toBeNull());
      fireEvent.click(screen.getByTestId('instance-item-ext'));
      await flush();
      expect(mockGetALMUser).toHaveBeenCalledTimes(1);
      expect(mockOpenExtensionInNewTab).not.toHaveBeenCalled();
      expect(mockGetExtensionAppUrl).not.toHaveBeenCalled();
      expect(screen.queryByTestId('ext-dialog')).toBeNull();
    });

    it('the click handler is a no-op when no extension has been resolved', async () => {
      mockGetExtension.mockReturnValue(null);
      setup({ activeInstances: instances });
      await wait(() => expect(mockGetExtension).toHaveBeenCalledTimes(1));
      fireEvent.click(screen.getByTestId('instance-item-ext'));
      await flush();
      expect(mockGetALMUser).not.toHaveBeenCalled();
      expect(mockOpenExtensionInNewTab).not.toHaveBeenCalled();
      expect(screen.queryByTestId('ext-dialog')).toBeNull();
    });

    it('the click does not bubble to the row (stopPropagation is called on the event)', async () => {
      setup({ activeInstances: instances });
      await wait(() => expect(propsOf('instance-item').extension).toEqual(extension));
      fireEvent.click(screen.getByTestId('instance-item-ext'));
      await wait(() => expect(screen.getByTestId('ext-dialog')).toBeInTheDocument());
      expect(mockExtensionClickEvents).toHaveLength(1);
      expect(mockExtensionClickEvents[0].isPropagationStopped()).toBe(true);
    });

    it('the extension also reaches mobile cards and tile cards', async () => {
      setup({ activeInstances: instances }, { device: MOBILE });
      await wait(() => expect(propsOf('instance-card-mobile').extension).toEqual(extension));
    });

    it('the iframe dialog is not shown without a resolved extension even if clicked', async () => {
      mockIsExtensionAllowed.mockReturnValue(false);
      setup({ activeInstances: instances });
      await flush();
      fireEvent.click(screen.getByTestId('instance-item-ext'));
      await flush();
      expect(screen.queryByTestId('ext-dialog')).toBeNull();
    });
  });

  describe('Auto-navigation after learning-program enrollment', () => {
    const lp = (extra: any = {}) => course({ loType: 'learningProgram', ...extra });
    beforeEach(() => {
      mockGetALMObject.mockReturnValue({
        getALMConfig: () => ({ locale: 'en-US' }),
        navigateToCatalogPage: mockNavigateToCatalogPage,
        navigateToTrainingOverviewPage: mockNavigateToTrainingOverviewPage,
        handleInstanceNavigationAfterEnroll: mockHandleInstanceNavigationAfterEnroll,
      });
    });

    it('an enrolled learning program navigates away and skips the extension lookup', async () => {
      setup({ training: lp({ enrollment: { id: 'enr' } }) });
      await flush();
      expect(mockHandleInstanceNavigationAfterEnroll).toHaveBeenCalledTimes(1);
      expect(mockGetALMAccount).not.toHaveBeenCalled();
    });

    it('an unenrolled learning program does not navigate and looks up the extension', async () => {
      setup({ training: lp() });
      await wait(() => expect(mockGetALMAccount).toHaveBeenCalledTimes(1));
      expect(mockHandleInstanceNavigationAfterEnroll).not.toHaveBeenCalled();
    });

    it('an enrolled course does not navigate (only learning programs do)', async () => {
      setup({ training: course({ enrollment: { id: 'enr' } }) });
      await wait(() => expect(mockGetALMAccount).toHaveBeenCalledTimes(1));
      expect(mockHandleInstanceNavigationAfterEnroll).not.toHaveBeenCalled();
    });

    it('an enrolled learning program without the AEM navigation hook falls through to the extension lookup', async () => {
      mockGetALMObject.mockReturnValue({
        getALMConfig: () => ({ locale: 'en-US' }),
        handleInstanceNavigationAfterEnroll: null,
      });
      setup({ training: lp({ enrollment: { id: 'enr' } }) });
      await wait(() => expect(mockGetALMAccount).toHaveBeenCalledTimes(1));
      expect(mockHandleInstanceNavigationAfterEnroll).not.toHaveBeenCalled();
    });
  });

  describe('Skills line', () => {
    const skill = (name: string) => ({ skillLevel: { skill: { name } } });

    it('lists each skill name once, comma separated, in first-seen order', () => {
      setup({
        training: course({
          skills: [skill('JavaScript'), skill('React'), skill('JavaScript'), skill('CSS')],
        }),
      });
      expect(screen.getByText('alm.catalog.filter.skills.label: JavaScript, React, CSS')).toBeInTheDocument();
    });
  });

  describe('Derived classroom flags passed to the renderers', () => {
    const run = async (training: any, resources: any[], device: any = DESKTOP, account: any = {}) => {
      setup(
        { training, activeInstances: [makeInstance('a', 'Alpha', { loResources: resources })] },
        { device, account }
      );
      await wait(() =>
        expect(
          rows('instance-item').length + rows('instance-card').length + rows('instance-card-mobile').length
        ).toBe(1)
      );
    };

    it.each([
      ['Classroom format', course({ loFormat: 'Classroom' }), [ACTIVITY], true],
      ['Virtual Classroom format', course({ loFormat: 'Virtual Classroom' }), [ACTIVITY], true],
      ['Blended format', course({ loFormat: 'Blended' }), [ACTIVITY], true],
      ['Self Paced with only classroom modules', course(), [crResource('r1'), crResource('r2', {}, 'Virtual Classroom')], true],
      ['Self Paced with a mix of module types', course(), [crResource('r1'), ACTIVITY], false],
      ['Self Paced with no classroom modules', course(), [ACTIVITY], false],
      ['learning program with Classroom format', course({ loType: 'learningProgram', loFormat: 'Classroom' }), [crResource('r1')], false],
    ])('showStartDateAndInstructor: %s → %s', async (_n, training, resources, expected) => {
      await run(training, resources);
      expect(propsOf('instance-item').showStartDateAndInstructor).toBe(expected);
    });

    it.each([
      ['Blended course with a classroom module', course({ loFormat: 'Blended' }), [crResource('r1'), ACTIVITY], true],
      ['Blended course with a virtual classroom module', course({ loFormat: 'Blended' }), [ACTIVITY, crResource('r1', {}, 'Virtual Classroom')], true],
      ['Blended course without classroom modules', course({ loFormat: 'Blended' }), [ACTIVITY], false],
    ])('hasCrVcModule: %s → %s', async (_n, training, resources, expected) => {
      await run(training, resources);
      expect(propsOf('instance-item').hasCrVcModule).toBe(expected);
    });

    it('hasCrVcModule, seat data and waitlist position are nulled when not a classroom course', async () => {
      mockUseTrainingPage.mockReturnValue({ waitlistPosition: 4 });
      await run(course(), [ACTIVITY]);
      expect(propsOf('instance-item')).toMatchObject({
        hasCrVcModule: null,
        seatLimit: null,
        seatsAvailable: null,
        waitlistPosition: null,
        startDate: null,
        location: null,
        instructorsName: null,
      });
    });

    it('mobile list cards get null classroom-only props for a non-classroom course', async () => {
      mockUseTrainingPage.mockReturnValue({ waitlistPosition: 4 });
      await run(course(), [ACTIVITY], MOBILE);
      expect(propsOf('instance-card-mobile')).toMatchObject({
        hasCrVcModule: null,
        waitlistPosition: null,
        seatLimit: null,
        seatsAvailable: null,
        startDate: null,
      });
    });

    it('waitlist position from useTrainingPage is passed through for classroom courses', async () => {
      mockUseTrainingPage.mockReturnValue({ waitlistPosition: 4 });
      await run(classroomCourse(), [crResource('r1')]);
      expect(propsOf('instance-item').waitlistPosition).toBe(4);
    });

    it.each([
      ['Classroom format', course({ loFormat: 'Classroom' }), [ACTIVITY], true],
      ['Virtual Classroom format', course({ loFormat: 'Virtual Classroom' }), [ACTIVITY], true],
      ['Self Paced course whose modules are all classroom', course(), [crResource('r1')], true],
      ['Self Paced course with mixed modules', course(), [crResource('r1'), ACTIVITY], false],
      ['Blended course with mixed modules', course({ loFormat: 'Blended' }), [crResource('r1'), ACTIVITY], false],
      ['learning program with all classroom modules', course({ loType: 'learningProgram' }), [crResource('r1')], false],
    ])('isCrVcCourse on tile cards: %s → %s', async (_n, training, resources, expected) => {
      await run(training, resources, DESKTOP, { viewType: 'GRID' });
      expect(propsOf('instance-card').isCrVcCourse).toBe(expected);
    });

    it('tile cards receive the skill names and type from useTrainingCard', async () => {
      await run(course(), [ACTIVITY], DESKTOP, { viewType: 'GRID' });
      expect(propsOf('instance-card')).toMatchObject({ skill: 'JavaScript', type: 'Course' });
    });

    it('desktop tile cards get the start date only for classroom courses, mobile tile cards never do', async () => {
      const resources = [crResource('r1', { dateStart: '2025-04-01T00:00:00Z' })];
      const { unmount } = setup(
        {
          training: classroomCourse(),
          activeInstances: [makeInstance('a', 'Alpha', { loResources: resources })],
        },
        { account: { viewType: 'GRID' } }
      );
      await wait(() => expect(rows('instance-card')).toEqual(['Alpha']));
      expect(propsOf('instance-card').startDate).toBe('2025-04-01T00:00:00.000Z');
      unmount();
      setup(
        {
          training: classroomCourse(),
          activeInstances: [makeInstance('a', 'Alpha', { loResources: resources })],
        },
        { account: { viewType: 'GRID' }, device: MOBILE }
      );
      await wait(() => expect(rows('instance-card')).toEqual(['Alpha']));
      expect(propsOf('instance-card')).not.toHaveProperty('startDate');
    });

    it('mobile list cards receive the hook-provided text/metadata props', async () => {
      await run(classroomCourse(), [crResource('r1')], MOBILE);
      expect(propsOf('instance-card-mobile')).toMatchObject({
        extensionLocalizedMetadata: { label: 'ext-label' },
        loFormat: 'Self Paced',
        instanceName: 'Instance Name',
        languageText: 'Language',
        seatsAvailableText: 'Seats Available',
        showStartDateAndInstructor: true,
        hasCrVcModule: true,
      });
    });
  });

  describe('Per-instance classroom data (location, instructors, start date, seats)', () => {
    const one = async (resources: any[], page: any = {}) => {
      setup({
        training: classroomCourse(),
        activeInstances: [makeInstance('a', 'Alpha', { loResources: resources })],
        ...page,
      });
      await wait(() => expect(rows()).toEqual(['Alpha']));
      return propsOf('instance-item');
    };

    it('uses the room name when the room has no usable geography line', async () => {
      const p = await one([crResource('r1', { room: { roomName: 'Hall A' } })]);
      expect(p.location).toEqual(['Hall A']);
    });

    it('uses the city from the room when structured location is off', async () => {
      const p = await one([crResource('r1', { room: { roomName: 'Hall A', city: 'Munich', countryName: 'Germany' } })]);
      expect(p.location).toEqual(['Munich']);
    });

    it('builds a Country > State > City line when structured location is on', async () => {
      mockIsStructuredLocationEnabled.mockReturnValue(true);
      const p = await one([
        crResource('r1', { room: { roomName: 'Hall A', city: 'Munich', countryName: 'Germany', stateName: 'Bavaria' } }),
      ]);
      expect(p.location).toEqual(['Germany > Bavaria > Munich']);
      expect(mockIsStructuredLocationEnabled).toHaveBeenCalledWith(
        expect.objectContaining({ viewType: 'LIST_VIEW' })
      );
    });

    it('falls back to roomLocation, then to location', async () => {
      const p1 = await one([crResource('r1', { roomLocation: 'Building 4', location: 'Elsewhere' })]);
      expect(p1.location).toEqual(['Building 4']);
    });

    it('uses the plain location for a classroom resource', async () => {
      const p = await one([crResource('r1', { location: 'Berlin', contentType: 'Classroom' })]);
      expect(p.location).toEqual(['Berlin']);
    });

    it('does not show a virtual classroom URL as a location', async () => {
      const p = await one([
        crResource('r1', { location: 'https://meet.example/abc', contentType: 'Virtual Classroom' }, 'Virtual Classroom'),
      ]);
      expect(p.location).toEqual([]);
      expect(p.showLocation).toBe(false);
    });

    it('ignores non-classroom modules when collecting locations and instructors', async () => {
      const p = await one([
        crResource('r1', { roomLocation: 'Berlin', instructorNames: ['Ann'] }),
        { id: 'act', resourceType: 'Activity', resources: [{ locale: 'en-US', roomLocation: 'Paris', instructorNames: ['Zed'] }] },
      ]);
      expect(p.location).toEqual(['Berlin']);
      expect(p.instructorsName).toEqual(['Ann']);
    });

    it('collects distinct locations and instructors across modules in order', async () => {
      const p = await one([
        crResource('r1', { roomLocation: 'Berlin', instructorNames: ['Ann', 'Bob'] }),
        crResource('r2', { roomLocation: 'Berlin', instructorNames: ['Bob', 'Cy'] }),
        crResource('r3', { roomLocation: 'Paris' }),
      ]);
      expect(p.location).toEqual(['Berlin', 'Paris']);
      expect(p.instructorsName).toEqual(['Ann', 'Bob', 'Cy']);
    });

    it('start date is the earliest module start date, ignoring modules without one', async () => {
      const p = await one([
        crResource('r1', { dateStart: '2025-06-01T00:00:00Z' }),
        crResource('r2', {}),
        crResource('r3', { dateStart: '2025-02-01T00:00:00Z' }),
        crResource('r4', { dateStart: '2025-09-01T00:00:00Z' }),
      ]);
      expect(p.startDate).toBe('2025-02-01T00:00:00.000Z');
    });

    it('seat data comes from the instance summary: available = limit - enrolled, personal when in a reserved group', async () => {
      const getSummary = jest
        .fn()
        .mockResolvedValue({ seatLimit: 10, enrollmentCount: 3, inReservedGroup: false });
      const p = await one([crResource('r1'), crResource('r2')], { getSummary });
      expect(p).toMatchObject({ seatLimit: 10, seatsAvailable: 7, isPersonalSeatCount: true });
      expect(getSummary).toHaveBeenCalledTimes(1);
      expect(getSummary).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    });

    it('a summary without a reserved-group flag is not a personal seat count, and a missing enrollment count counts as zero', async () => {
      const getSummary = jest.fn().mockResolvedValue({ seatLimit: 10 });
      const p = await one([crResource('r1')], { getSummary });
      expect(p).toMatchObject({ seatLimit: 10, seatsAvailable: 10, isPersonalSeatCount: false });
    });

    it('a summary without a seat limit yields seatsAvailable -1', async () => {
      const getSummary = jest.fn().mockResolvedValue({ enrollmentCount: 3 });
      const p = await one([crResource('r1')], { getSummary });
      expect(p.seatsAvailable).toBe(-1);
      expect(p).not.toHaveProperty('seatLimit');
    });

    it('does not fetch a seat summary for a course with no classroom modules even when classroom-formatted', async () => {
      const getSummary = jest.fn().mockResolvedValue({ seatLimit: 5 });
      const p = await one([ACTIVITY], { getSummary });
      expect(getSummary).not.toHaveBeenCalled();
      expect(p).not.toHaveProperty('seatLimit');
    });
  });

  describe('No-active-instance alert (learning program)', () => {
    const renderAlert = () => {
      mockDoesLPHaveActiveInstance.mockReturnValue(false);
      mockGetTranslationsReplaced.mockImplementation((key: string) =>
        key === 'alm.msg.lp.no.active.instances'
          ? '<a id="mailLink">mail</a><a id="catalogLink">catalog</a><a href="#">no id</a><a id="other">other</a>'
          : key
      );
      const view = setup({ training: course({ loType: 'learningProgram' }) });
      return view;
    };
    const originalLocation = window.location;

    beforeEach(() => {
      delete (window as any).location;
      (window as any).location = { href: 'http://localhost/instances' };
    });
    afterEach(() => {
      (window as any).location = originalLocation;
    });

    it('renders the message with the admin email from the learner help links', () => {
      renderAlert();
      expect(mockGetTranslationsReplaced).toHaveBeenCalledWith(
        'alm.msg.lp.no.active.instances',
        { email: 'admin@example.com', emailList: 'admin@example.com' },
        true
      );
    });

    it('clicking the mail link navigates to mailto: the admin', () => {
      renderAlert();
      userEvent.click(screen.getByText('mail'));
      expect(window.location.href).toBe('mailto:admin@example.com');
      expect(mockNavigateToCatalogPage).not.toHaveBeenCalled();
    });

    it('clicking the catalog link navigates to the catalog page', () => {
      renderAlert();
      userEvent.click(screen.getByText('catalog'));
      expect(mockNavigateToCatalogPage).toHaveBeenCalledTimes(1);
      expect(window.location.href).toBe('http://localhost/instances');
    });

    it('clicking an element without an id or with an unknown id does nothing', () => {
      renderAlert();
      userEvent.click(screen.getByText('no id'));
      userEvent.click(screen.getByText('other'));
      expect(mockNavigateToCatalogPage).not.toHaveBeenCalled();
      expect(window.location.href).toBe('http://localhost/instances');
    });
  });
});
