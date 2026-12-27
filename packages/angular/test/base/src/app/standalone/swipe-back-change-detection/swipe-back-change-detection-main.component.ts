import { Component, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { IonContent, IonItem, IonLabel, IonRouterLink } from '@ionic/angular';
import { SwipeBackChangeDetectionService } from './swipe-back-change-detection.service';

@Component({
  selector: 'app-swipe-back-change-detection-main',
  template: `
    <ion-content>
      <ion-item routerLink="/standalone/swipe-back-change-detection/details" id="swipe-back-change-detection-details">
        <ion-label>Details</ion-label>
      </ion-item>
      <p>count: <span id="count">{{ count() }}</span></p>
      <p>ionViewWillEnter: <span id="ionViewWillEnter">{{ willEnter() }}</span></p>
    </ion-content>
  `,
  standalone: true,
  imports: [IonContent, IonItem, IonLabel, IonRouterLink, RouterModule]
})
export class SwipeBackChangeDetectionMainComponent {
  count = inject(SwipeBackChangeDetectionService).count;
  willEnter = signal(0);

  ionViewWillEnter() {
    this.willEnter.update((n) => n + 1);
  }
}
