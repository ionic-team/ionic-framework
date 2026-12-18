import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { IonContent } from '@ionic/angular';

@Component({
  selector: 'app-rapid-navigation-page',
  template: `
    <ion-content>
      <p class="page-name">{{ name }}</p>
    </ion-content>
  `,
  standalone: true,
  imports: [IonContent]
})
export class RapidNavigationPageComponent {
  name = inject(ActivatedRoute).snapshot.routeConfig?.path;
}
