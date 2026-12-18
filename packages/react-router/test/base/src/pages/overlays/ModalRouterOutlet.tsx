import { IonButton, IonContent, IonModal, IonPage, IonRouterOutlet } from '@ionic/react';
import { useState } from 'react';
import { Route } from 'react-router-dom';

import TestDescription from '../../components/TestDescription';

const ModalPageOne: React.FC = () => (
  <IonPage data-pageid="modal-outlet-one">
    <IonContent>
      <IonButton id="goToTwo" routerLink="/overlays/modal-outlet/two">
        Go to Page Two
      </IonButton>
    </IonContent>
  </IonPage>
);

const ModalPageTwo: React.FC = () => (
  <IonPage data-pageid="modal-outlet-two">
    <IonContent>
      <IonButton id="goBackToOne" routerLink="/overlays/modal-outlet" routerDirection="back">
        Back to Page One
      </IonButton>
    </IonContent>
  </IonPage>
);

const ModalRouterOutlet: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isIonPageOpen, setIsIonPageOpen] = useState(false);

  return (
    <IonPage data-pageid="modal-outlet">
      <IonContent>
        <IonButton id="openModal" onClick={() => setIsOpen(true)}>
          Open Modal
        </IonButton>
        <IonButton id="openIonPageModal" onClick={() => setIsIonPageOpen(true)}>
          Open Modal (ionPage outlet)
        </IonButton>
        <TestDescription>
          Tap "Open Modal", then "Go to Page Two" and "Back to Page One" inside the modal. The modal should switch
          between its two pages, and this page should still be showing behind it. "Open Modal (ionPage outlet)" should
          do the same with an outlet that has the ionPage prop.
        </TestDescription>
        <IonModal isOpen={isOpen} onDidDismiss={() => setIsOpen(false)}>
          <IonRouterOutlet>
            <Route path="/overlays/modal-outlet" element={<ModalPageOne />} />
            <Route path="/overlays/modal-outlet/two" element={<ModalPageTwo />} />
          </IonRouterOutlet>
        </IonModal>
        <IonModal isOpen={isIonPageOpen} onDidDismiss={() => setIsIonPageOpen(false)}>
          <IonRouterOutlet ionPage>
            <Route path="/overlays/modal-outlet" element={<ModalPageOne />} />
            <Route path="/overlays/modal-outlet/two" element={<ModalPageTwo />} />
          </IonRouterOutlet>
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default ModalRouterOutlet;
