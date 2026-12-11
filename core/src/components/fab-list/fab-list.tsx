import type { ComponentInterface } from '@stencil/core';
import { Component, Element, Host, Prop, Watch, h } from '@stencil/core';
import { win } from '@utils/browser';

import { config } from '../../global/config';
import { getIonTheme } from '../../global/ionic-global';

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines the platform behaviors of the component.
 * @virtualProp {"ios" | "md" | "ionic"} theme - The theme determines the visual appearance of the component.
 */
@Component({
  tag: 'ion-fab-list',
  styleUrl: 'fab-list.scss',
  shadow: true,
})
export class FabList implements ComponentInterface {
  @Element() el!: HTMLIonFabElement;
  private activateTimeouts: ReturnType<typeof setTimeout>[] = [];

  /**
   * If `true`, the fab list will show all fab buttons in the list.
   */
  @Prop() activated = false;

  @Watch('activated')
  protected activatedChanged(activated: boolean) {
    this.activateTimeouts.forEach(clearTimeout);
    this.activateTimeouts = [];

    const fabs = Array.from(this.el.querySelectorAll('ion-fab-button'));

    const timeout = activated && this.shouldAnimate() ? 30 : 0;
    fabs.forEach((fab, i) => {
      this.activateTimeouts.push(setTimeout(() => (fab.show = activated), i * timeout));
    });
  }

  /**
   * The side the fab list will show on relative to the main fab button.
   */
  @Prop() side: 'start' | 'end' | 'top' | 'bottom' = 'bottom';

  /**
   * If `true`, the fab buttons in the list will show one at a time
   * when the list opens. If not set, it follows the `animated`
   * property of the main fab button in its `ion-fab`, or `true`
   * when the list is not in an `ion-fab`.
   */
  @Prop() animated?: boolean;

  disconnectedCallback() {
    this.activateTimeouts.forEach(clearTimeout);
    this.activateTimeouts = [];
  }

  private shouldAnimate() {
    const fabButton = this.el.closest('ion-fab')?.querySelector<HTMLIonFabButtonElement>(':scope > ion-fab-button');
    const animated = this.animated ?? fabButton?.animated ?? true;

    if (!animated || !config.getBoolean('animated', true)) {
      return false;
    }

    return !win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  render() {
    const theme = getIonTheme(this);
    return (
      <Host
        class={{
          [theme]: true,
          'fab-list-active': this.activated,
          [`fab-list-side-${this.side}`]: true,
        }}
      >
        <slot></slot>
      </Host>
    );
  }
}
