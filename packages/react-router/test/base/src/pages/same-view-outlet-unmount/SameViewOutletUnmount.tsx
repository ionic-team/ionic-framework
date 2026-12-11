import {
  IonButton,
  IonContent,
  IonHeader,
  IonPage,
  IonRouterOutlet,
  IonTitle,
  IonToolbar,
  useIonRouter,
} from '@ionic/react';
import React, { useState } from 'react';
import { Route, useLocation } from 'react-router-dom';

import TestDescription from '../../components/TestDescription';

const FruitPage: React.FC = () => {
  const { pathname } = useLocation();

  return (
    <IonPage data-pageid="same-view-outlet-unmount-fruit">
      <IonContent>
        <p id="fruit">{pathname.split('/').pop()}</p>
      </IonContent>
    </IonPage>
  );
};

/**
 * The single `path="*"` route makes `/apple` and `/orange` the same view, so
 * navigating between them animates a clone of the leaving page. The button
 * unmounts the outlet mid-animation.
 */
const SameViewOutletUnmount: React.FC = () => {
  const router = useIonRouter();
  const [showOutlet, setShowOutlet] = useState(true);

  return (
    <IonPage data-pageid="same-view-outlet-unmount">
      <IonHeader>
        <IonToolbar>
          <IonTitle>Same View Outlet Unmount</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <TestDescription>
          Tap the button. It navigates to another path on the same route and unmounts the outlet mid-transition. There
          should be no errors in the console.
        </TestDescription>
        <IonButton
          id="push-then-unmount"
          onClick={() => {
            router.push('/same-view-outlet-unmount/orange', 'forward', 'push');
            setTimeout(() => setShowOutlet(false), 50);
          }}
        >
          Push /orange, then unmount the outlet
        </IonButton>
        <p id="outlet-state">{showOutlet ? 'mounted' : 'unmounted'}</p>
        {showOutlet && (
          <div style={{ position: 'relative', height: '200px' }}>
            <IonRouterOutlet>
              <Route path="*" element={<FruitPage />} />
            </IonRouterOutlet>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default SameViewOutletUnmount;
