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
 * One `path="*"` route, so `/apple` → `/orange` reuses the same view and
 * animates a clone of the leaving page out. The outlet is unmounted while
 * that animation is still running.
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
          Tap the button. It navigates to another path matched by the same route, then unmounts the outlet before the
          page transition finishes. There should be no errors in the console.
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
