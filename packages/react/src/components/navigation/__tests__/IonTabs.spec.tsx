jest.mock('../../IonRouterOutlet', () => ({
  IonRouterOutlet: () => <div data-testid="outlet" />,
}));
jest.mock('../../components', () => ({
  IonTab: () => null,
}));
jest.mock('../../inner-proxies', () => ({
  IonTabsInner: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock('../../../routing/PageManager', () => ({
  __esModule: true,
  default: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

import { render, screen } from '@testing-library/react';
import type React from 'react';
import { Fragment } from 'react';

import { IonRouterOutlet } from '../../IonRouterOutlet';
import { IonTabs } from '../IonTabs';

const Banner = () => <div data-testid="banner" />;
const TabBar = () => <div data-testid="tab-bar" />;

describe('IonTabs', () => {
  it('should render a router outlet that is the only child of a fragment', () => {
    render(
      <IonTabs>
        <Fragment>
          <IonRouterOutlet />
        </Fragment>
      </IonTabs>
    );

    expect(screen.getByTestId('outlet')).toBeTruthy();
  });

  it('should render a tab bar that is the only child of a fragment', () => {
    render(
      <IonTabs>
        <IonRouterOutlet />
        <Fragment>
          <TabBar />
        </Fragment>
      </IonTabs>
    );

    expect(screen.getByTestId('outlet')).toBeTruthy();
    expect(screen.getByTestId('tab-bar')).toBeTruthy();
  });

  it.each([false, true])('should render the outlet after a conditional child in a fragment (shown: %s)', (show) => {
    render(
      <IonTabs>
        <Fragment>
          {show ? <Banner /> : null}
          <IonRouterOutlet />
        </Fragment>
      </IonTabs>
    );

    expect(screen.getByTestId('outlet')).toBeTruthy();
    expect(screen.queryByTestId('banner') !== null).toBe(show);
  });

  it('should not remount the outlet when a conditional child before it appears', () => {
    const Tabs = ({ show }: { show: boolean }) => (
      <IonTabs>
        <Fragment>
          {show ? <Banner /> : null}
          <IonRouterOutlet />
        </Fragment>
      </IonTabs>
    );

    const { rerender } = render(<Tabs show={false} />);
    const outlet = screen.getByTestId('outlet');
    rerender(<Tabs show={true} />);

    expect(screen.getByTestId('outlet')).toBe(outlet);
    expect(screen.getByTestId('banner')).toBeTruthy();
  });

  it('should keep siblings of the outlet inside a fragment', () => {
    render(
      <IonTabs>
        <Fragment>
          <IonRouterOutlet />
          <Banner />
        </Fragment>
      </IonTabs>
    );

    expect(screen.getByTestId('outlet')).toBeTruthy();
    expect(screen.getByTestId('banner')).toBeTruthy();
  });
});
