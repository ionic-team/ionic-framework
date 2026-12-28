import {
  IonApp,
  IonButton,
  IonContent,
  IonHeader,
  IonLabel,
  IonPage,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { IonReactHashRouter } from '@ionic/react-router';
import React from 'react';
import { Navigate, Route } from 'react-router-dom';

/* Ionic CSS and setupIonicReact */
import '../ionic-setup';
import TestDescription from '../components/TestDescription';

/** Tabs under IonReactHashRouter, mounted instead of App because a page can't switch router types. */

/** "?basename=/base" runs the same app with a basename. */
const basename = new URLSearchParams(window.location.search).get('basename') ?? undefined;

const HashRouterPage: React.FC<{ name: string }> = ({ name }) => (
  <IonPage data-pageid={`hash-router-${name}`}>
    <IonHeader>
      <IonToolbar>
        <IonTitle>Hash Router: {name}</IonTitle>
      </IonToolbar>
    </IonHeader>
    <IonContent>
      <IonButton data-testid={`${name}-to-two`} routerLink="/two">
        Go to two
      </IonButton>
      <TestDescription>
        Ctrl/Cmd-click the button. Page two should open in a new tab, with its path after the # in the URL.
      </TestDescription>
    </IonContent>
  </IonPage>
);

const HashRouterApp: React.FC = () => (
  <IonApp>
    <IonReactHashRouter basename={basename}>
      <IonTabs>
        <IonRouterOutlet id="hash-router-outlet">
          <Route path="/one" element={<HashRouterPage name="one" />} />
          <Route path="/two" element={<HashRouterPage name="two" />} />
          <Route path="/" element={<Navigate to="/one" replace />} />
        </IonRouterOutlet>
        <IonTabBar slot="bottom">
          <IonTabButton tab="one" href="/one" data-testid="tab-one">
            <IonLabel>One</IonLabel>
          </IonTabButton>
          <IonTabButton tab="two" href="/two" data-testid="tab-two">
            <IonLabel>Two</IonLabel>
          </IonTabButton>
        </IonTabBar>
      </IonTabs>
    </IonReactHashRouter>
  </IonApp>
);

export default HashRouterApp;
