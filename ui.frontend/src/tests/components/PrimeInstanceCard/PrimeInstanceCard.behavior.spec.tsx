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
import { render, screen, fireEvent } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import { Provider as SpectrumProvider, defaultTheme } from '@adobe/react-spectrum';
import PrimeInstanceCard from '@components/Instance/PrimeInstanceCard/PrimeInstanceCard';
import '@testing-library/jest-dom/extend-expect';

jest.mock('@utils/translationService', () => ({
  GetTranslation: (key: string) => key,
  getPreferredLocalizedMetadata: (data: any) => data,
  formatMap: { 'Self Paced': 'alm.format.selfPaced' },
}));
jest.mock('@utils/dateTime', () => ({
  GetFormattedDate: (date: string) => (date ? '12/31/2024' : ''),
}));
jest.mock('@utils/price', () => ({
  getFormattedPrice: (price: number) => `$${price}`,
}));
jest.mock('../../../almLib/utils/icons/ThreeDotsMenuSvg', () => ({
  THREE_DOTS_MENU_SVG: () => <i data-testid="three-dots" />,
}));
jest.mock('@contextProviders/userContextProvider', () => ({
  useUserContext: () => ({ user: { contentLocale: 'en-US' } }),
}));
jest.mock('@spectrum-icons/workflow/Calendar', () => () => null);

const intlMessages = {
  'alm.overview.seatsAvailable': '{x} seats available',
  'alm.overview.no.seats.available': 'No seats available',
  'alm.overview.waitlist.position': 'Waitlist position: ',
  'alm.catalog.filter.completed': 'Completed',
  'alm.catalog.card.progress.percent': '{0}% complete',
};

const renderCard = (props: any) =>
  render(
    <SpectrumProvider theme={defaultTheme}>
      <IntlProvider locale="en" messages={intlMessages}>
        <PrimeInstanceCard {...props} />
      </IntlProvider>
    </SpectrumProvider>
  );

const makeProps = (overrides: object = {}) => ({
  id: 'instance-1',
  instanceId: 'instance-1',
  name: 'Test Instance',
  type: 'course',
  format: 'Self Paced',
  completionDate: '2024-12-31',
  selectInstanceHandler: jest.fn(),
  locale: 'en-US',
  enrollment: null,
  showProgressBar: false,
  seatLimit: null,
  seatsAvailable: null,
  cardBgStyle: {},
  extension: null,
  extensionClickHandler: jest.fn(),
  price: null,
  hasCrVcModule: false,
  waitlistPosition: null,
  skill: 'JavaScript',
  ...overrides,
});

const STARTED = { state: 'STARTED', progressPercent: 40 };

describe('PrimeInstanceCard behaviour', () => {
  describe('Enrolled select button', () => {
    it('click on the enrolled Select span selects the instance (own handler + card click)', () => {
      const selectInstanceHandler = jest.fn();
      renderCard(makeProps({ selectInstanceHandler, enrollment: STARTED }));

      fireEvent.click(screen.getByText('alm.instance.select'));

      expect(selectInstanceHandler).toHaveBeenCalledTimes(2);
      expect(selectInstanceHandler).toHaveBeenNthCalledWith(1, 'instance-1');
      expect(selectInstanceHandler).toHaveBeenNthCalledWith(2, 'instance-1');
    });

    it('pressing Enter on the enrolled Select span selects the instance exactly once', () => {
      const selectInstanceHandler = jest.fn();
      renderCard(makeProps({ selectInstanceHandler, enrollment: STARTED }));

      fireEvent.keyDown(screen.getByText('alm.instance.select'), { key: 'Enter' });

      expect(selectInstanceHandler).toHaveBeenCalledTimes(1);
      expect(selectInstanceHandler).toHaveBeenCalledWith('instance-1');
    });

    it('pressing a non-Enter key on the enrolled Select span does nothing', () => {
      const selectInstanceHandler = jest.fn();
      renderCard(makeProps({ selectInstanceHandler, enrollment: STARTED }));

      fireEvent.keyDown(screen.getByText('alm.instance.select'), { key: 'Tab' });

      expect(selectInstanceHandler).not.toHaveBeenCalled();
    });

    it('an enrolled card has no unenrolled Select block', () => {
      const { container } = renderCard(makeProps({ enrollment: STARTED }));

      expect(container.querySelector('.unenrolledSelectButton')).toBeNull();
      expect(container.querySelector('.enrolledSelectButton')).not.toBeNull();
    });

    it('an unenrolled card shows only the unenrolled Select block', () => {
      const { container } = renderCard(makeProps());

      expect(container.querySelector('.enrolledSelectButton')).toBeNull();
      expect(container.querySelector('.unenrolledSelectButton')?.textContent).toBe('alm.instance.select');
    });
  });

  describe('Seat info gate (enrolled non-waiting hides it)', () => {
    const seatProps = { seatLimit: 10, seatsAvailable: 5 };

    it('unenrolled card shows the seat info in the instanceLoFormat block', () => {
      const { container } = renderCard(makeProps(seatProps));

      expect(container.querySelector('.instanceLoFormat')?.textContent).toBe('5 seats available');
    });

    it('enrolled (non-waiting) card renders no instanceLoFormat block at all', () => {
      const { container } = renderCard(makeProps({ ...seatProps, enrollment: STARTED }));

      expect(container.querySelector('.instanceLoFormat')).toBeNull();
      expect(screen.queryByText('5 seats available')).toBeNull();
    });

    it('waitlisted card still renders the instanceLoFormat block', () => {
      const { container } = renderCard(
        makeProps({ seatLimit: 10, seatsAvailable: 0, enrollment: { state: 'WAITING' }, waitlistPosition: 3 })
      );

      expect(container.querySelector('.instanceLoFormat')?.textContent).toBe('Waitlist position: 3');
    });
  });

  describe('hover-block progress (independent of showProgressBar)', () => {
    it('enrolled with showProgressBar=false still shows the hover progress bar and percent once', () => {
      const { container } = renderCard(makeProps({ enrollment: STARTED, showProgressBar: false }));

      expect(container.querySelector('.progressContainer')).toBeNull();
      expect(screen.getAllByText('40% complete')).toHaveLength(1);
      const bars = screen.getAllByRole('progressbar');
      expect(bars).toHaveLength(1);
      expect(bars[0].getAttribute('aria-valuenow')).toBe('40');
    });

    it('enrolled with showProgressBar=true shows both the extra-block and hover progress bars', () => {
      renderCard(makeProps({ enrollment: STARTED, showProgressBar: true }));

      const bars = screen.getAllByRole('progressbar');
      expect(bars).toHaveLength(2);
      expect(bars.map(b => b.getAttribute('aria-valuenow'))).toEqual(['40', '40']);
    });

    it('unenrolled card has no progress bar', () => {
      renderCard(makeProps());

      expect(screen.queryByRole('progressbar')).toBeNull();
    });
  });

  describe('three-dots icon placement (extraIconHtml / extraWrapper)', () => {
    it('unenrolled: icon sits in the extraWrapper', () => {
      renderCard(makeProps());

      const icons = screen.getAllByTestId('three-dots');
      expect(icons).toHaveLength(1);
      expect(icons[0].closest('.extraWrapper')).not.toBeNull();
    });

    it('enrolled + showProgressBar=false: icon sits in the extraWrapper, no progress container', () => {
      const { container } = renderCard(makeProps({ enrollment: STARTED, showProgressBar: false }));

      const icons = screen.getAllByTestId('three-dots');
      expect(icons).toHaveLength(1);
      expect(icons[0].closest('.extraWrapper')).not.toBeNull();
      expect(container.querySelector('.progressContainer')).toBeNull();
    });

    it('enrolled in progress + showProgressBar=true: icon sits inside the progress container, no extraWrapper', () => {
      const { container } = renderCard(makeProps({ enrollment: STARTED, showProgressBar: true }));

      const icons = screen.getAllByTestId('three-dots');
      expect(icons).toHaveLength(1);
      expect(icons[0].closest('.progressContainer')).not.toBeNull();
      expect(container.querySelector('.extraWrapper')).toBeNull();
    });

    it('completed + showProgressBar=true: shows Completed and no icon', () => {
      const { container } = renderCard(
        makeProps({ enrollment: { state: 'COMPLETED', progressPercent: 100 }, showProgressBar: true })
      );

      expect(container.querySelector('.progressContainer .completed')?.textContent).toBe('Completed');
      expect(screen.queryByTestId('three-dots')).toBeNull();
    });

    it('waitlisted + showProgressBar=true: not counted as enrolled, icon falls back to the extraWrapper', () => {
      const { container } = renderCard(
        makeProps({ enrollment: { state: 'WAITING', progressPercent: 0 }, showProgressBar: true })
      );

      expect(container.querySelector('.progressContainer')).toBeNull();
      const icons = screen.getAllByTestId('three-dots');
      expect(icons).toHaveLength(1);
      expect(icons[0].closest('.extraWrapper')).not.toBeNull();
    });
  });
});
