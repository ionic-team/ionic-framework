import { render } from '@testing-library/react';

import { DefaultIonLifeCycleContext, IonLifeCycleContext } from '../../contexts/IonLifeCycleContext';
import { useIonViewDidEnter, useIonViewDidLeave, useIonViewWillEnter, useIonViewWillLeave } from '../hooks';

const hooks = [
  { name: 'useIonViewWillEnter', useHook: useIonViewWillEnter, fire: 'ionViewWillEnter' },
  { name: 'useIonViewDidEnter', useHook: useIonViewDidEnter, fire: 'ionViewDidEnter' },
  { name: 'useIonViewWillLeave', useHook: useIonViewWillLeave, fire: 'ionViewWillLeave' },
  { name: 'useIonViewDidLeave', useHook: useIonViewDidLeave, fire: 'ionViewDidLeave' },
] as const;

describe.each(hooks)('$name', ({ useHook, fire }) => {
  const Listener = ({ callback, deps }: { callback: () => void; deps?: unknown[] }) => {
    useHook(callback, deps);
    return null;
  };

  it('should call the callback while the component is mounted', () => {
    const context = new DefaultIonLifeCycleContext();
    const callback = jest.fn();
    render(
      <IonLifeCycleContext.Provider value={context}>
        <Listener callback={callback} />
      </IonLifeCycleContext.Provider>
    );

    context[fire]();

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('should not call the callback after the component unmounts', () => {
    const context = new DefaultIonLifeCycleContext();
    const callback = jest.fn();
    const { rerender } = render(
      <IonLifeCycleContext.Provider value={context}>
        <Listener callback={callback} />
      </IonLifeCycleContext.Provider>
    );

    rerender(<IonLifeCycleContext.Provider value={context}>{null}</IonLifeCycleContext.Provider>);
    context[fire]();

    expect(callback).not.toHaveBeenCalled();
  });

  it('should run the destructor once when the deps change and the component then unmounts', () => {
    const context = new DefaultIonLifeCycleContext();
    const destructor = jest.fn();
    const renderListener = (deps: unknown[]) => (
      <IonLifeCycleContext.Provider value={context}>
        <Listener callback={() => destructor} deps={deps} />
      </IonLifeCycleContext.Provider>
    );
    const { rerender } = render(renderListener([1]));

    context[fire]();
    rerender(renderListener([2]));
    rerender(<IonLifeCycleContext.Provider value={context}>{null}</IonLifeCycleContext.Provider>);

    expect(destructor).toHaveBeenCalledTimes(1);
  });
});
