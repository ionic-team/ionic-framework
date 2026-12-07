import { DOCUMENT } from '@angular/common';
import { APP_INITIALIZER, NgZone, makeEnvironmentProviders } from '@angular/core';
import type { EnvironmentProviders } from '@angular/core';
import { AngularDelegate, ConfigToken, provideComponentInputBinding } from '@ionic/angular/common';
import { initialize } from '@ionic/core/components';
import type { IonicConfig } from '@ionic/core/components';

import { ModalController } from './modal-controller';
import { PopoverController } from './popover-controller';

type OptInAngularFeatures = {
  useSetInputAPI?: boolean;
};

export const provideIonicAngular = (config: IonicConfig & OptInAngularFeatures = {}): EnvironmentProviders => {
  return makeEnvironmentProviders([
    {
      provide: ConfigToken,
      useValue: config,
    },
    {
      provide: APP_INITIALIZER,
      useFactory: initializeIonicAngular,
      multi: true,
      deps: [ConfigToken, DOCUMENT, NgZone],
    },
    provideComponentInputBinding(),
    AngularDelegate,
    ModalController,
    PopoverController,
  ]);
};

const initializeIonicAngular = (config: IonicConfig, doc: Document, zone: NgZone) => {
  return () => {
    /**
     * By default Ionic Framework hides elements that
     * are not hydrated, but in the CE build there is no
     * hydration.
     * TODO FW-2797: Remove when all integrations have been
     * migrated to CE build.
     */
    doc.documentElement.classList.add('ion-ce');

    initialize({
      ...config,
      /**
       * Run overlay handlers, such as alert button handlers, in the
       * Angular zone. Otherwise they run in whatever zone the overlay
       * added its listeners in, which is outside Angular when Zone.js
       * patches custom element callbacks.
       */
      _zoneGate: (h: () => any) => zone.run(h),
    });
  };
};
