import { IonButton, IonContent, IonHeader, IonModal, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import TestDescription from '../../components/TestDescription';

const ModalIonPage: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <IonPage data-pageid="modal-ionpage">
      <IonContent>
        <IonButton id="openModal" onClick={() => setIsOpen(true)}>
          Open Modal
        </IonButton>
        <IonButton id="push" onClick={() => navigate('/')}>
          Push
        </IonButton>
        <TestDescription>
          Tap "Open Modal", then "Close" inside the modal, then "Push". This page should hide and the home page should
          show.
        </TestDescription>
        <IonModal isOpen={isOpen} onDidDismiss={() => setIsOpen(false)}>
          <IonPage data-pageid="modal-ionpage-content">
            <IonHeader>
              <IonToolbar>
                <IonTitle>Modal</IonTitle>
              </IonToolbar>
            </IonHeader>
            <IonContent>
              <IonButton id="closeModal" onClick={() => setIsOpen(false)}>
                Close
              </IonButton>
            </IonContent>
          </IonPage>
        </IonModal>
      </IonContent>
    </IonPage>
  );
};

export default ModalIonPage;
