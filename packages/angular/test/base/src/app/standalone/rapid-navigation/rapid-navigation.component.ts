import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonButtons, IonContent, IonHeader, IonRouterOutlet, IonTitle, IonToolbar } from '@ionic/angular';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

@Component({
  selector: 'app-rapid-navigation',
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="end">
          <ion-button id="navigate-rapidly" (click)="navigateRapidly()">Navigate Rapidly</ion-button>
        </ion-buttons>
        <ion-title>Transitions finished: <span id="transitions-finished">{{ transitionsFinished() }}</span></ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-router-outlet (stackDidChange)="onStackDidChange()"></ion-router-outlet>
    </ion-content>
  `,
  standalone: true,
  imports: [IonButton, IonButtons, IonContent, IonHeader, IonRouterOutlet, IonTitle, IonToolbar]
})
export class RapidNavigationComponent {
  private router = inject(Router);

  transitionsFinished = signal(0);

  onStackDidChange() {
    this.transitionsFinished.update((n) => n + 1);
  }

  /**
   * Navigates while earlier page transitions are still running. With the
   * iOS transition, the second and third navigations wait for the first
   * transition, the fourth is queued while those two run, and the fifth
   * comes after the second finished, while the fourth is still waiting.
   */
  async navigateRapidly() {
    this.transitionsFinished.set(0);

    const base = '/standalone/rapid-navigation';
    this.router.navigateByUrl(`${base}/b`);
    await wait(100);
    this.router.navigateByUrl(`${base}/c`);
    await wait(100);
    this.router.navigateByUrl(`${base}/a`);
    await wait(500);
    this.router.navigateByUrl(`${base}/b`);
    await wait(600);
    this.router.navigateByUrl(`${base}/c`);
  }
}
