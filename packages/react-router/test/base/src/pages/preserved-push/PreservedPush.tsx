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
import { Route } from 'react-router-dom';

import TestDescription from '../../components/TestDescription';

/**
 * A page left by going back stays mounted so the browser's forward button can
 * restore it with its state. Pushing the same route again is a new navigation,
 * so it must mount a fresh page instead of reusing the preserved one.
 */
const PageA: React.FC = () => {
  const router = useIonRouter();
  return (
    <IonPage data-pageid="preserved-push-a">
      <IonHeader>
        <IonToolbar>
          <IonTitle>Page A</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <TestDescription>
          Go to Page B, increment the counter, go back, then go to Page B again. The counter should start at 0. With
          the browser&apos;s forward button instead, it should keep its value.
        </TestDescription>
        <IonButton id="go-to-b" onClick={() => router.push('/preserved-push/b', 'forward', 'push')}>
          Go to Page B
        </IonButton>
      </IonContent>
    </IonPage>
  );
};

const PageB: React.FC = () => {
  const router = useIonRouter();
  const [count, setCount] = useState(0);
  return (
    <IonPage data-pageid="preserved-push-b">
      <IonHeader>
        <IonToolbar>
          <IonTitle>Page B</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <p id="count">count: {count}</p>
        <IonButton id="increment" onClick={() => setCount((current) => current + 1)}>
          Increment
        </IonButton>
        <IonButton id="go-back" onClick={() => router.goBack()}>
          Back
        </IonButton>
      </IonContent>
    </IonPage>
  );
};

const PreservedPush: React.FC = () => {
  return (
    <IonRouterOutlet>
      <Route path="a" element={<PageA />} />
      <Route path="b" element={<PageB />} />
    </IonRouterOutlet>
  );
};

export default PreservedPush;
