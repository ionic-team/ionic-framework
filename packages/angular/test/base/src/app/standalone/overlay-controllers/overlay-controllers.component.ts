import { Component, NgZone } from '@angular/core';
import {
  AlertController,
  LoadingController,
  ModalController,
  PopoverController,
} from '@ionic/angular';

import { isZoneChangeDetection } from '../../zone-assert.util';

@Component({
  selector: 'app-overlay-controllers',
  templateUrl: './overlay-controllers.component.html',
  standalone: true,
})
export class OverlayControllersComponent {
  /**
   * Read during construction, which runs in the Angular zone
   * only when the app uses Zone.js.
   */
  private readonly zoneChangeDetection = isZoneChangeDetection();

  constructor(
    private alertCtrl: AlertController,
    private loadingCtrl: LoadingController,
    private modalCtrl: ModalController,
    private popoverCtrl: PopoverController,
    private ngZone: NgZone
  ) {}

  async openAlert() {
    const alert = await this.alertCtrl.create({
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
        },
      ],
      header: 'Alert!',
    });

    await alert.present();
  }

  /**
   * Creates the alert outside the Angular zone, where an app without
   * `__Zone_disable_customElements` renders it, so the test fails
   * unless the button handler is moved back into the zone.
   */
  openAlertWithHandler() {
    this.ngZone.runOutsideAngular(() => this.presentAlertWithHandler());
  }

  private async presentAlertWithHandler() {
    const alert = await this.alertCtrl.create({
      buttons: [
        {
          text: 'OK',
          handler: () => {
            (window as any).alertHandlerZone = {
              zoneChangeDetection: this.zoneChangeDetection,
              inAngularZone: NgZone.isInAngularZone(),
            };
          },
        },
      ],
      header: 'Alert!',
    });

    await alert.present();
  }

  async openLoading() {
    const loading = await this.loadingCtrl.create({
      message: 'Loading...',
      duration: 2000,
    });

    await loading.present();
  }

  async openModal() {
    const modal = await this.modalCtrl.create({
      component: DialogComponent,
    });

    await modal.present();
  }

  async openPopover(ev: MouseEvent) {
    const popover = await this.popoverCtrl.create({
      component: DialogComponent,
      event: ev,
    });

    await popover.present();
  }
}

@Component({
  selector: 'app-dialog-content',
  template: '<div class="ion-padding">Dialog Content</div>',
  standalone: true,
})
class DialogComponent {}
