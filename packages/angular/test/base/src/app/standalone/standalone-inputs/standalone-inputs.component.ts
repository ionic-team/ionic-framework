import { Component } from '@angular/core';
import { addIcons } from 'ionicons';
import { closeCircle } from 'ionicons/icons';
import {
  IonCheckbox,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';

addIcons({ closeCircle });

@Component({
  selector: 'app-standalone-inputs',
  templateUrl: './standalone-inputs.component.html',
  standalone: true,
  imports: [
    IonCheckbox,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonList,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToggle,
    IonToolbar,
  ],
})
export class StandaloneInputsComponent {
  clearIcon = 'close-circle';
  checkboxAlignment = 'start';
  checkboxRequired = true;
  toggleAlignment = 'start';
  toggleRequired = true;
  selectRequired = true;
  searchbarAutocapitalize = 'words';
  searchbarMaxlength = 5;
  searchbarMinlength = 2;
}
