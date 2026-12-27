import { Component } from '@angular/core';
import { Config, componentOnReady, setNonce } from '@ionic/angular';
import type { OverlayEventDetail, RangeValue, SelectInterface } from '@ionic/angular';

@Component({
  selector: 'app-providers',
  templateUrl: './providers.component.html',
  standalone: true,
})
export class ProvidersComponent {
  keyboardHeight?: number;
  coreExportsLoaded = false;

  constructor(private config: Config) {
    this.keyboardHeight = config.get('keyboardHeight');

    /**
     * The app fails to compile if any of these core APIs is no longer exported
     * from `@ionic/angular`. `setNonce` is only checked, not called, so the
     * test app does not get a nonce applied to its styles.
     */
    const detail: OverlayEventDetail<string> = { data: 'saved', role: 'confirm' };
    const rangeValue: RangeValue = { lower: 10, upper: 50 };
    const selectInterface: SelectInterface = 'popover';
    this.coreExportsLoaded =
      typeof componentOnReady === 'function' &&
      typeof setNonce === 'function' &&
      detail.role === 'confirm' &&
      typeof rangeValue === 'object' &&
      selectInterface === 'popover';
  }
}
