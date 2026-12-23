import { render } from '@testing-library/react';
import React from 'react';

import { DefaultIonLifeCycleContext, IonLifeCycleContext } from '../../contexts/IonLifeCycleContext';
import { withIonLifeCycle } from '../IonLifeCycleHOC';

const methods = ['ionViewWillEnter', 'ionViewDidEnter', 'ionViewWillLeave', 'ionViewDidLeave'] as const;

describe.each(methods)('withIonLifeCycle %s', (method) => {
  const setup = () => {
    const context = new DefaultIonLifeCycleContext();
    const spy = jest.fn();
    const Page = withIonLifeCycle(
      class extends React.Component {
        [method]() {
          spy();
        }
        render() {
          return null;
        }
      }
    );
    const withContext = (children: React.ReactNode) => (
      <IonLifeCycleContext.Provider value={context}>{children}</IonLifeCycleContext.Provider>
    );
    const { rerender } = render(withContext(<Page />));
    const unmount = () => rerender(withContext(null));

    return { context, spy, unmount };
  };

  it('should call the method while the component is mounted', () => {
    const { context, spy } = setup();

    context[method]();

    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('should not call the method after the component unmounts', () => {
    const { context, spy, unmount } = setup();

    unmount();
    context[method]();

    expect(spy).not.toHaveBeenCalled();
  });
});
