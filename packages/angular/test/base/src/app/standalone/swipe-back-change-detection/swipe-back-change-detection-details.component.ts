import { Component, inject } from '@angular/core';
import { IonButton, IonContent } from '@ionic/angular';
import { SwipeBackChangeDetectionService } from './swipe-back-change-detection.service';

@Component({
  selector: 'app-swipe-back-change-detection-details',
  template: `
    <ion-content>
      <div>Details</div>
      <ion-button id="increment" (click)="increment()">Increment</ion-button>
    </ion-content>
  `,
  standalone: true,
  imports: [IonButton, IonContent]
})
export class SwipeBackChangeDetectionDetailsComponent {
  private service = inject(SwipeBackChangeDetectionService);

  increment() {
    this.service.count.update((n) => n + 1);
  }
}
