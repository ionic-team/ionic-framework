import type { ComponentInterface, EventEmitter } from '@stencil/core';
import { Component, Element, Event, Host, Prop, Watch, forceUpdate, h } from '@stencil/core';
import type { AttributeController } from '@utils/attribute-controller';
import { createTabindexController } from '@utils/attribute-controller';
import type { Attributes } from '@utils/helpers';
import { inheritAriaAttributes } from '@utils/helpers';
import { createColorClasses, hostContext, openURL } from '@utils/theme';
import { chevronForwardOutline, ellipsisHorizontal } from 'ionicons/icons';

import { config } from '../../global/config';
import { getIonTheme } from '../../global/ionic-global';
import type { AnimationBuilder, Color } from '../../interface';
import type { RouterDirection } from '../router/utils/interface';

import type { BreadcrumbCollapsedClickEventDetail } from './breadcrumb-interface';

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines the platform behaviors of the component.
 * @virtualProp {"ios" | "md" | "ionic"} theme - The theme determines the visual appearance of the component.
 *
 * @part native - The native HTML anchor or div element that wraps all child elements.
 * @part separator - The separator element between each breadcrumb.
 * @part collapsed-indicator - The indicator element that shows the breadcrumbs are collapsed.
 */
@Component({
  tag: 'ion-breadcrumb',
  styleUrls: {
    ios: 'breadcrumb.ios.scss',
    md: 'breadcrumb.md.scss',
    ionic: 'breadcrumb.md.scss',
  },
  shadow: true,
})
export class Breadcrumb implements ComponentInterface {
  private inheritedAttributes: Attributes = {};
  private tabindexController?: AttributeController;
  private collapsedRef?: HTMLElement;

  /** @internal */
  @Prop() collapsed = false;

  /** @internal */
  @Prop() last!: boolean;

  /** @internal */
  @Prop() showCollapsedIndicator!: boolean;

  @Element() el!: HTMLElement;

  /**
   * The color to use from your application's color palette.
   * Default options are: `"primary"`, `"secondary"`, `"tertiary"`, `"success"`, `"warning"`, `"danger"`, `"light"`, `"medium"`, and `"dark"`.
   * For more information on colors, see [theming](/docs/theming/basics).
   */
  @Prop() color?: Color;

  /**
   * If `true`, the breadcrumb will take on a different look to show that
   * it is the currently active breadcrumb. Defaults to `true` for the
   * last breadcrumb if it is not set on any.
   */
  @Prop() active = false;

  /**
   * If `true`, the user cannot interact with the breadcrumb.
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
   * If true, show a separator between this breadcrumb and the next.
   * Defaults to `true` for all breadcrumbs except the last.
   */
  @Prop() separator?: boolean | undefined;

  /**
   * Specifies where to display the linked URL.
   * Only applies when an `href` is provided.
   * Special keywords: `"_blank"`, `"_self"`, `"_parent"`, `"_top"`.
   */
  @Prop() target: string | undefined;

  /**
   * When using a router, it specifies the transition direction when navigating to
   * another page using `href`.
   */
  @Prop() routerDirection: RouterDirection = 'forward';

  /**
   * When using a router, it specifies the transition animation when navigating to
   * another page using `href`.
   */
  @Prop() routerAnimation: AnimationBuilder | undefined;

  /**
   * Emitted when the breadcrumb has focus.
   */
  @Event() ionFocus!: EventEmitter<void>;

  /**
   * Emitted when the breadcrumb loses focus.
   */
  @Event() ionBlur!: EventEmitter<void>;

  /**
   * Emitted when the collapsed indicator is clicked on.
   * `ion-breadcrumbs` will listen for this and emit ionCollapsedClick.
   * Normally we could just emit this as `ionCollapsedClick`
   * and let the event bubble to `ion-breadcrumbs`,
   * but if the event custom event is not set on `ion-breadcrumbs`,
   * TypeScript will throw an error in user applications.
   * @internal
   */
  @Event() collapsedClick!: EventEmitter<BreadcrumbCollapsedClickEventDetail>;

  componentWillLoad() {
    this.inheritedAttributes = inheritAriaAttributes(this.el);

    // A breadcrumb without an `href` has no native link, so `tabindex` stays on the host.
    this.tabindexController = createTabindexController(
      this.el,
      () => forceUpdate(this),
      () => this.isClickable()
    );
  }

  /**
   * Adding or removing `href` adds or removes the native link, so `tabindex` has to move
   * with it.
   */
  @Watch('href')
  hrefChanged() {
    this.tabindexController?.refresh();
  }

  connectedCallback() {
    this.tabindexController?.init();
  }

  disconnectedCallback() {
    this.tabindexController?.destroy();
  }

  /**
   * Get the icon to use for the collapsed icon.
   * Use the icon set in the config.
   * If no icon is set in the config, use the default icon.
   */
  get breadcrumbCollapsedIcon(): string {
    return config.get('breadcrumbCollapsedIcon', ellipsisHorizontal);
  }

  /**
   * Get the icon to use for the separator icon.
   * Use the icon set in the config.
   * If no icon is set in the config, use the default icon.
   */
  get breadcrumbSeparatorIcon(): string {
    return config.get('breadcrumbSeparatorIcon', chevronForwardOutline);
  }

  private isClickable(): boolean {
    return this.href !== undefined;
  }

  private onFocus = () => {
    this.ionFocus.emit();
  };

  private onBlur = () => {
    this.ionBlur.emit();
  };

  private collapsedIndicatorClick = () => {
    this.collapsedClick.emit({ ionShadowTarget: this.collapsedRef });
  };

  render() {
    const {
      color,
      active,
      breadcrumbCollapsedIcon,
      breadcrumbSeparatorIcon,
      collapsed,
      disabled,
      download,
      el,
      inheritedAttributes,
      last,
      rel,
      routerAnimation,
      routerDirection,
      separator,
      showCollapsedIndicator,
      target,
    } = this;
    const clickable = this.isClickable();
    /**
     * A collapsed breadcrumb hides its native element, so it is also taken
     * out of the tab order. Otherwise code that looks for a focusable element
     * in the shadow root, such as the overlay focus trap, picks the hidden link.
     */
    const tabindexAttributes = collapsed ? { tabindex: '-1' } : this.tabindexController?.attributes ?? {};
    const TagType = this.href === undefined ? 'span' : ('a' as any);

    // Links can still be tabbed to when set to disabled if they have an href
    // in order to truly disable them we can keep it as an anchor but remove the href
    const href = disabled ? undefined : this.href;
    const theme = getIonTheme(this);
    const attrs =
      TagType === 'span'
        ? {}
        : {
            download,
            href,
            rel,
            target,
          };

    // If the breadcrumb is collapsed, check if it contains the collapsed indicator
    // to show the separator as long as it isn't also the last breadcrumb
    // otherwise if not collapsed use the value in separator
    const showSeparator = last ? false : collapsed ? (showCollapsedIndicator && !last ? true : false) : separator;

    return (
      <Host
        onClick={(ev: Event) => openURL(href, ev, routerDirection, routerAnimation)}
        aria-disabled={disabled ? 'true' : null}
        class={createColorClasses(color, {
          [theme]: true,
          'breadcrumb-active': active,
          'breadcrumb-collapsed': collapsed,
          'breadcrumb-disabled': disabled,
          'in-breadcrumbs-color': hostContext('ion-breadcrumbs[color]', el),
          'in-toolbar': hostContext('ion-toolbar', this.el),
          'in-toolbar-color': hostContext('ion-toolbar[color]', this.el),
          'ion-activatable': clickable,
          'ion-focusable': clickable,
        })}
      >
        <TagType
          {...attrs}
          class="breadcrumb-native"
          part="native"
          disabled={disabled}
          onFocus={this.onFocus}
          onBlur={this.onBlur}
          {...inheritedAttributes}
          {...tabindexAttributes}
        >
          <slot name="start"></slot>
          <slot></slot>
          <slot name="end"></slot>
        </TagType>
        {showCollapsedIndicator && (
          <button
            part="collapsed-indicator"
            aria-label="Show more breadcrumbs"
            onClick={() => this.collapsedIndicatorClick()}
            ref={(collapsedEl) => (this.collapsedRef = collapsedEl)}
            class={{
              'breadcrumbs-collapsed-indicator': true,
            }}
          >
            <ion-icon aria-hidden="true" icon={breadcrumbCollapsedIcon} lazy={false}></ion-icon>
          </button>
        )}
        {showSeparator && (
          /**
           * Separators should not be announced by narrators.
           * We add aria-hidden on the span so that this applies
           * to any custom separators too.
           */
          <span class="breadcrumb-separator" part="separator" aria-hidden="true">
            <slot name="separator">
              {theme === 'ios' || theme === 'ionic' ? (
                <ion-icon icon={breadcrumbSeparatorIcon} lazy={false} flip-rtl></ion-icon>
              ) : (
                <span>/</span>
              )}
            </slot>
          </span>
        )}
      </Host>
    );
  }
}
