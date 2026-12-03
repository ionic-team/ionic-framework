import type { ComponentInterface, EventEmitter } from '@stencil/core';
import { Component, Element, Event, Host, Listen, Prop, Watch, forceUpdate, h } from '@stencil/core';
import type { AttributeController } from '@utils/attribute-controller';
import { createTabindexController } from '@utils/attribute-controller';
import { createBadgeManager } from '@utils/badge-position';
import type { AnchorInterface } from '@utils/element-interface';
import type { Attributes } from '@utils/helpers';
import { inheritAttributes } from '@utils/helpers';

import { config } from '../../global/config';
import { getIonMode, getIonTheme } from '../../global/ionic-global';
import type {
  TabBarChangedEventDetail,
  TabButtonClickEventDetail,
  TabButtonLayout,
} from '../tab-bar/tab-bar-interface';

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines the platform behaviors of the component.
 * @virtualProp {"ios" | "md" | "ionic"} theme - The theme determines the visual appearance of the component.
 *
 * @part native - The native HTML anchor element that wraps all child elements.
 */
@Component({
  tag: 'ion-tab-button',
  styleUrls: {
    ios: 'tab-button.ios.scss',
    md: 'tab-button.md.scss',
    ionic: 'tab-button.ionic.scss',
  },
  shadow: true,
})
export class TabButton implements ComponentInterface, AnchorInterface {
  private hasLoaded = false;
  private inheritedAttributes: Attributes = {};
  private tabindexController?: AttributeController;

  @Element() el!: HTMLElement;

  private badgeManager = createBadgeManager(this.el, () => {
    const layout = this.layout || config.get('tabButtonLayout', 'icon-top');

    const hasIcon = this.hasIcon;
    const hasLabel = this.hasLabel;

    const iconEl = hasIcon ? this.el.querySelector(':scope > ion-icon') : null;
    const labelEl = hasLabel ? this.el.querySelector('ion-label') : null;

    let target: Element | null = null;

    if (layout === 'icon-hide') {
      target = labelEl;
    } else if (layout === 'label-hide') {
      target = iconEl;
    } else if (layout === 'icon-start') {
      // Badge anchors to the trailing element
      target = labelEl || iconEl;
    } else {
      // icon-top, icon-bottom, icon-end: badge anchors to the icon
      target = iconEl || labelEl;
    }

    if (!target) {
      return undefined;
    }
    const isLabelTarget = target === labelEl;

    return {
      host: this.el,
      target,
      relativeTo: this.el.shadowRoot!.querySelector('.button-inner')!,
      anchorToEdge: !isLabelTarget,
      clamp: !isLabelTarget && hasLabel,
    };
  });

  /**
   * If `true`, the user cannot interact with the tab button.
   */
  @Prop() disabled = false;

  /**
   * This attribute instructs browsers to download a URL instead of navigating to
   * it, so the user will be prompted to save it as a local file. If the attribute
   * has a value, it is used as the pre-filled file name in the Save prompt
   * (the user can still change the file name if they want).
   */
  @Prop() download: string | undefined;

  /**
   * Contains a URL or a URL fragment that the hyperlink points to.
   * If this property is set, an anchor tag will be rendered.
   */
  @Prop() href: string | undefined;

  /**
   * Specifies the relationship of the target object to the link object.
   * The value is a space-separated list of [link types](https://developer.mozilla.org/en-US/docs/Web/HTML/Link_types).
   */
  @Prop() rel: string | undefined;

  /**
   * Set the layout of the text and icon in the tab bar.
   * It defaults to `"icon-top"`.
   */
  @Prop({ mutable: true }) layout?: TabButtonLayout;

  /**
   * The selected tab component
   */
  @Prop({ mutable: true }) selected = false;

  /**
   * Set to `"soft"` for a tab-button with slightly rounded corners,
   * `"round"` for a tab-button with fully rounded corners, or `"rectangular"`
   * for a tab-button without rounded corners.
   *
   * Defaults to `"round"` for the `ionic` theme, undefined for all other themes.
   */
  @Prop() shape?: 'soft' | 'round' | 'rectangular';

  /**
   * A tab id must be provided for each `ion-tab`. It's used internally to reference
   * the selected tab or by the router to switch between them.
   */
  @Prop() tab?: string;

  /**
   * Specifies where to display the linked URL.
   * Only applies when an `href` is provided.
   * Special keywords: `"_blank"`, `"_self"`, `"_parent"`, `"_top"`.
   */
  @Prop() target: string | undefined;

  /**
   * Emitted when the tab bar is clicked
   * @internal
   */
  @Event() ionTabButtonClick!: EventEmitter<TabButtonClickEventDetail>;

  @Listen('ionTabBarChanged', { target: 'window' })
  onTabBarChanged(ev: CustomEvent<TabBarChangedEventDetail>) {
    const dispatchedFrom = ev.target as HTMLElement;
    const parent = this.el.parentElement as EventTarget;

    if (ev.composedPath().includes(parent) || dispatchedFrom?.contains(this.el)) {
      this.selected = this.tab === ev.detail.tab;
    }
  }

  componentWillLoad() {
    this.inheritedAttributes = {
      ...inheritAttributes(this.el, ['aria-label']),
    };
    this.tabindexController = createTabindexController(this.el, () => forceUpdate(this));

    if (this.layout === undefined) {
      this.layout = config.get('tabButtonLayout', 'icon-top');
    }
  }

  @Watch('layout')
  onLayoutChanged() {
    this.badgeManager.init();
  }

  connectedCallback() {
    this.tabindexController?.init();

    if (this.hasLoaded) {
      this.badgeManager.init();
    }
  }

  componentDidLoad() {
    this.hasLoaded = true;
    this.badgeManager.init();
  }

  disconnectedCallback() {
    this.badgeManager.destroy();
    this.tabindexController?.destroy();
  }

  private getShape(): string | undefined {
    const theme = getIonTheme(this);
    const { shape } = this;

    // TODO(ROU-11436): Remove theme check when shapes are defined for all themes.
    if (theme !== 'ionic') {
      return undefined;
    }

    if (shape === undefined) {
      return 'round';
    }

    return shape;
  }

  private selectTab(ev: Event | KeyboardEvent) {
    if (this.tab !== undefined) {
      if (!this.disabled) {
        this.ionTabButtonClick.emit({
          tab: this.tab,
          href: this.href,
          selected: this.selected,
        });
      }
      ev.preventDefault();
    }
  }

  private get hasLabel() {
    return !!this.el.querySelector('ion-label');
  }

  private get hasIcon() {
    return !!this.el.querySelector(':scope > ion-icon');
  }

  private onKeyUp = (ev: KeyboardEvent) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      this.selectTab(ev);
    }
  };

  private onClick = (ev: Event) => {
    this.selectTab(ev);
  };

  private canActivate(): boolean {
    const theme = getIonTheme(this);
    const mode = getIonMode(this);
    if (theme !== 'ionic') {
      return true;
    }
    return mode === 'md';
  }

  private onSlotChanged = () => {
    this.badgeManager.onSlotChanged();
  };

  render() {
    const { disabled, hasIcon, hasLabel, href, rel, target, layout, selected, tab, inheritedAttributes } = this;
    const theme = getIonTheme(this);
    const shape = this.getShape();
    const canActivate = this.canActivate();
    const tabindex = this.tabindexController?.attributes.tabindex;
    const attrs = {
      download: this.download,
      href,
      rel,
      target,
    };

    return (
      <Host
        onClick={this.onClick}
        onKeyup={this.onKeyUp}
        id={tab !== undefined ? `tab-button-${tab}` : null}
        class={{
          [theme]: true,
          'tab-selected': selected,
          'tab-disabled': disabled,
          'tab-has-label': hasLabel,
          'tab-has-icon': hasIcon,
          'tab-has-label-only': hasLabel && !hasIcon,
          'tab-has-icon-only': hasIcon && !hasLabel,
          [`tab-layout-${layout}`]: true,
          'ion-activatable': canActivate,
          'ion-selectable': true,
          [`tab-button-shape-${shape}`]: shape !== undefined,
          'ion-focusable': true,
        }}
      >
        <a
          {...attrs}
          class="button-native"
          part="native"
          role="tab"
          aria-selected={selected ? 'true' : null}
          aria-disabled={disabled ? 'true' : null}
          tabindex={disabled ? '-1' : tabindex ?? '0'}
          {...inheritedAttributes}
        >
          <span class="button-inner">
            <slot onSlotchange={this.onSlotChanged}></slot>
          </span>
          {theme === 'md' && <ion-ripple-effect type="unbounded"></ion-ripple-effect>}
        </a>
      </Host>
    );
  }
}
