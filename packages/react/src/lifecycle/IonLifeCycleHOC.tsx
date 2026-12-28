import React from 'react';

import { IonLifeCycleContext } from '../contexts/IonLifeCycleContext';

// TODO(FW-2959): types

export const withIonLifeCycle = (WrappedComponent: React.ComponentType<any>) => {
  return class IonLifeCycle extends React.Component<any, any> {
    declare context: React.ContextType<typeof IonLifeCycleContext>;
    componentRef = React.createRef<any>();

    constructor(props: any) {
      super(props);
    }

    ionViewWillEnter = () => this.componentRef.current?.ionViewWillEnter?.();
    ionViewDidEnter = () => this.componentRef.current?.ionViewDidEnter?.();
    ionViewWillLeave = () => this.componentRef.current?.ionViewWillLeave?.();
    ionViewDidLeave = () => this.componentRef.current?.ionViewDidLeave?.();
    /** The context the callbacks were registered with, so unmount cleans up the same one. */
    registeredContext?: React.ContextType<typeof IonLifeCycleContext>;

    componentDidMount() {
      const context = this.context;
      this.registeredContext = context;
      context.onIonViewWillEnter(this.ionViewWillEnter);
      context.onIonViewDidEnter(this.ionViewDidEnter);
      context.onIonViewWillLeave(this.ionViewWillLeave);
      context.onIonViewDidLeave(this.ionViewDidLeave);
    }

    componentWillUnmount() {
      const context = this.registeredContext;
      if (!context) {
        return;
      }
      context.cleanupIonViewWillEnter(this.ionViewWillEnter);
      context.cleanupIonViewDidEnter(this.ionViewDidEnter);
      context.cleanupIonViewWillLeave(this.ionViewWillLeave);
      context.cleanupIonViewDidLeave(this.ionViewDidLeave);
    }

    render() {
      return (
        <IonLifeCycleContext.Consumer>
          {(context) => {
            this.context = context;
            return <WrappedComponent ref={this.componentRef} {...this.props} />;
          }}
        </IonLifeCycleContext.Consumer>
      );
    }
  };
};
