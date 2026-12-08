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
import PrimeInstanceCardMobile from '@components/Instance/PrimeInstanceCardMobile/PrimeInstanceCardMobile';
import { formatSingleTimeWithTimezone } from '@utils/timezoneUtils';
import '@testing-library/jest-dom/extend-expect';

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
jest.mock('@utils/widgets/common', () => ({
  INSTANCE_CARD_WIDTH: '400px',
}));
jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => ({ user: { contentLocale: 'en-US', account: {} } }),
}));

const intlMessages = {
  'alm.instance.instructors': 'Instructors',
  'alm.text.more': 'more',
  'alm.instance.start.date': 'Starts On',
};

const renderCard = (props: any) =>
  render(
    <SpectrumProvider theme={defaultTheme}>
      <IntlProvider locale="en" messages={intlMessages}>
        <PrimeInstanceCardMobile {...props} />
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
  instanceLanguage: 'English',
  instanceName: jest.fn((name: string) => name),
  loFormat: jest.fn((fmt: string) => `Format: ${fmt}`),
  languageText: jest.fn((lang: string) => `Lang: ${lang}`),
  seatsAvailableText: jest.fn(() => ''),
  extensionLocalizedMetadata: jest.fn(() => null),
  ...overrides,
});

const mockTimezone = formatSingleTimeWithTimezone as jest.Mock;

describe('PrimeInstanceCardMobile behaviour', () => {
  beforeEach(() => {
    mockTimezone.mockReturnValue({ time: '10:00 AM', timezoneDisplay: 'PST' });
  });

  describe('showStartDateAndInstructor=false suppresses data that is present', () => {
    it('does not render instructors even when instructorsName is populated', () => {
      renderCard(makeProps({ showStartDateAndInstructor: false, instructorsName: ['Ann', 'Bob'] }));

      expect(screen.queryByText('Instructors', { exact: false })).toBeNull();
      expect(screen.queryByText('Ann')).toBeNull();
    });

    it('renders the instructors when the flag is on (control)', () => {
      renderCard(makeProps({ showStartDateAndInstructor: true, instructorsName: ['Ann', 'Bob'] }));

      expect(screen.getByText('Ann').getAttribute('title')).toBe('Ann');
    });

    it('does not render the start-date row even when startDate is populated', () => {
      renderCard(makeProps({ showStartDateAndInstructor: false, startDate: '2024-12-31T10:00:00Z' }));

      expect(screen.queryByText('Starts On')).toBeNull();
      expect(screen.queryByText('PST')).toBeNull();
    });
  });

  describe('timezone display', () => {
    it('shows the timezone label under the start date when one is returned', () => {
      renderCard(makeProps({ showStartDateAndInstructor: true, startDate: '2024-12-31T10:00:00Z' }));

      expect(screen.getByText('Starts On').tagName).toBe('SPAN');
      expect(screen.getByText('PST').getAttribute('title')).toBe('PST');
    });

    it.each([null, undefined, ''])('omits the timezone row but keeps the start date when timezoneDisplay is %p', tz => {
      mockTimezone.mockReturnValue({ time: '10:00 AM', timezoneDisplay: tz });
      const { container } = renderCard(
        makeProps({ showStartDateAndInstructor: true, startDate: '2024-12-31T10:00:00Z' })
      );

      expect(screen.getByText('Starts On').tagName).toBe('SPAN');
      expect(screen.getByText('12/31/2024 (10:00 AM)').tagName).toBe('SPAN');
      expect(screen.queryByText('PST')).toBeNull();
      expect(container.querySelector('.timezoneDisplay')).toBeNull();
    });
  });

  describe('languageText render prop', () => {
    it('is called with the instance language and the style map, and its result is rendered', () => {
      const languageText = jest.fn((lang: string) => `Lang: ${lang}`);
      renderCard(makeProps({ instanceLanguage: 'French', languageText }));

      expect(languageText).toHaveBeenCalledTimes(1);
      expect(languageText).toHaveBeenCalledWith('French', expect.any(Object));
      expect(screen.getByText('Lang: French').tagName).toBe('SPAN');
    });

    it('is not called without an instance language', () => {
      const languageText = jest.fn();
      renderCard(makeProps({ instanceLanguage: null, languageText }));

      expect(languageText).not.toHaveBeenCalled();
    });
  });
});
