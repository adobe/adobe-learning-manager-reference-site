/**
Copyright 2021 Adobe. All rights reserved.
This file is licensed to you under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License. You may obtain a copy
of the License at http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under
the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
OF ANY KIND, either express or implied. See the License for the specific language
governing permissions and limitations under the License.
*/
import { render, screen } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { Provider as SpectrumProvider, defaultTheme } from '@adobe/react-spectrum';
import PrimeInstanceItem from '@components/Instance/PrimeInstanceItem/PrimeInstanceItem';
import { formatSingleTimeWithTimezone } from '@utils/timezoneUtils';
import '@testing-library/jest-dom/extend-expect';

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  getPreferredLocalizedMetadata: (data: any) => data,
  formatMap: { 'Self Paced': 'alm.format.selfPaced' },
}));
jest.mock('@utils/dateTime', () => ({
  formatTime: (date: string) => (date ? '10:00 AM' : ''),
  GetFormattedDate: (date: string) => (date ? '12/31/2024' : ''),
}));
jest.mock('@utils/timezoneUtils', () => ({
  formatSingleTimeWithTimezone: jest.fn(),
  formatDateWithTimezone: (date: string) => (date ? '12/31/2024' : ''),
}));
jest.mock('@utils/overview', () => ({
  checkIsEnrolled: (enrollment: any) => enrollment?.state !== 'WAITING',
}));
jest.mock('@utils/price', () => ({
  getFormattedPrice: (price: number) => `$${price}`,
}));
jest.mock('@utils/global', () => ({
  getFormattedDataFromIndex: (arr: string[], index: number) => arr.slice(index).join(', '),
}));
jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => ({ user: { contentLocale: 'en-US', account: {} } }),
}));
jest.mock('@spectrum-icons/workflow/Calendar', () => () => null);
jest.mock('@spectrum-icons/workflow/Location', () => () => null);
jest.mock('@spectrum-icons/workflow/Money', () => () => null);
jest.mock('@spectrum-icons/workflow/User', () => () => null);
jest.mock('@spectrum-icons/workflow/CheckmarkCircle', () => () => null);

const intlMessages = {
  'alm.overviewseatsAvailableMsg': 'Seats Available',
  'alm.overview.no.seats.available': 'No seats available',
  'alm.text.language': 'Language',
  'alm.instance.instructors': 'Instructors',
  'alm.text.more': 'more',
};

const renderItem = (props: any) =>
  render(
    <SpectrumProvider theme={defaultTheme}>
      <IntlProvider locale="en" messages={intlMessages}>
        <PrimeInstanceItem {...props} />
      </IntlProvider>
    </SpectrumProvider>
  );

const makeProps = (overrides: object = {}) => ({
  id: 'instance-1',
  instanceId: 'instance-1',
  name: 'Test Instance',
  format: 'Self Paced',
  showStartDateAndInstructor: false,
  showLocation: false,
  showCompletionDateColumn: false,
  startDate: null,
  completionDate: null,
  enrollByDate: null,
  location: [],
  instructorsName: [],
  selectInstanceHandler: jest.fn(),
  locale: 'en-US',
  price: null,
  enrollment: null,
  showProgressBar: false,
  seatLimit: null,
  seatsAvailable: null,
  extension: null,
  extensionClickHandler: jest.fn(),
  hasCrVcModule: false,
  waitlistPosition: null,
  instanceLanguage: null,
  ...overrides,
});

const mockTimezone = formatSingleTimeWithTimezone as jest.Mock;

describe('PrimeInstanceItem behaviour', () => {
  beforeEach(() => {
    mockTimezone.mockReturnValue({ time: '10:00 AM', timezoneDisplay: 'PST' });
  });

  describe('showStartDateAndInstructor=false suppresses data that is present', () => {
    it('does not render instructors even when instructorsName is populated', () => {
      const { container } = renderItem(
        makeProps({ showStartDateAndInstructor: false, instructorsName: ['Ann', 'Bob'] })
      );

      expect(container.querySelector('.instructorsName')).toBeNull();
      expect(screen.queryByText('Ann')).toBeNull();
    });

    it('renders the instructors when the flag is on (control)', () => {
      const { container } = renderItem(
        makeProps({ showStartDateAndInstructor: true, instructorsName: ['Ann', 'Bob'] })
      );

      expect(container.querySelector('.instructorsName .instructorName')?.textContent).toBe('Ann');
    });

    it('does not render the start-date cell even when startDate is populated', () => {
      const { container } = renderItem(
        makeProps({ showStartDateAndInstructor: false, startDate: '2024-12-31T10:00:00Z' })
      );

      expect(container.querySelector('.dateWrapper')).toBeNull();
      expect(container.querySelector('.startDate')).toBeNull();
    });
  });

  describe('timezone display', () => {
    it('shows the timezone label next to the start time when one is returned', () => {
      const { container } = renderItem(
        makeProps({ showStartDateAndInstructor: true, startDate: '2024-12-31T10:00:00Z' })
      );

      expect(container.querySelector('.dateWrapper .startDate')?.textContent).toBe('12/31/2024 (10:00 AM)PST');
      expect(container.querySelector('.timezoneText')?.getAttribute('title')).toBe('PST');
    });

    it.each([null, undefined, ''])('renders the start time without a timezone span when timezoneDisplay is %p', tz => {
      mockTimezone.mockReturnValue({ time: '10:00 AM', timezoneDisplay: tz });
      const { container } = renderItem(
        makeProps({ showStartDateAndInstructor: true, startDate: '2024-12-31T10:00:00Z' })
      );

      expect(container.querySelector('.dateWrapper .startDate')?.textContent).toBe('12/31/2024 (10:00 AM)');
      expect(container.querySelector('.timezoneText')).toBeNull();
    });
  });

  describe('seat info with no limit and no CR/VC module', () => {
    it('renders an empty seats row', () => {
      const { container } = renderItem(makeProps({ seatLimit: null, hasCrVcModule: false }));

      expect(container.querySelector('.seatsInfo')?.textContent).toBe('');
    });

    it('renders the generic seats message when there is no limit but a CR/VC module', () => {
      const { container } = renderItem(makeProps({ seatLimit: null, hasCrVcModule: true }));

      expect(container.querySelector('.seatsInfo')?.textContent).toBe('Seats Available');
    });

    it('treats a zero limit that is not a personal count as no limit (empty row)', () => {
      const { container } = renderItem(makeProps({ seatLimit: 0, seatsAvailable: 0 }));

      expect(container.querySelector('.seatsInfo')?.textContent).toBe('');
    });
  });
});
