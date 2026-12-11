import type { ComponentInterface } from '@stencil/core';
import { Component, Element, Host, Prop, forceUpdate, h } from '@stencil/core';
import { createBadgeManager } from '@utils/badge-position';

import { config } from '../../global/config';

import type { IonAvatarShape, IonAvatarSize } from './avatar.interface';

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines the platform behaviors of the component.
 */
@Component({
  tag: 'ion-avatar',
  styleUrl: 'avatar.scss',
  shadow: true,
})
export class Avatar implements ComponentInterface {
  @Element() el!: HTMLElement;

  private hasLoaded = false;

  /**
   * A badge without a `vertical` position goes at the top, since
   * the avatar has no content for it to sit beside.
   */
  private badgeManager = createBadgeManager(
    this.el,
    () => ({
      target: this.el,
    }),
    'top'
  );

  /**
   * Set to `"xxsmall"` for the smallest size.
   * Set to `"xsmall"` for a very small size.
   * Set to `"small"` for a compact size.
   * Set to `"medium"` for the default height and width.
   * Set to `"large"` for a larger size.
   * Set to `"xlarge"` for the largest dimensions.
   *
   * Defaults to `"medium"` if both the size property and theme config are unset.
   */
  @Prop() size?: IonAvatarSize;

  /**
   * Set to `"soft"` for an avatar with slightly rounded corners,
   * `"round"` for an avatar with fully rounded corners, or `"rectangular"`
   * for an avatar without rounded corners.
   *
   * Defaults to `"round"` if both the shape property and theme config are unset.
   */
  @Prop() shape?: IonAvatarShape;

  /**
   * If `true`, the user cannot interact with the avatar.
   */
  @Prop() disabled = false;

  connectedCallback() {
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
  }

  /**
   * Whether the avatar's own content matches the selector.
   * Content inside a badge or a nested avatar belongs to that
   * element, so an icon inside a badge doesn't make the
   * avatar an icon avatar.
   */
  private hasContent(selector: string) {
    return Array.from(this.el.querySelectorAll(selector)).some((el) => el.closest('ion-avatar, ion-badge') === this.el);
  }

  get hasImage() {
    return this.hasContent('ion-img, img');
  }

  get hasIcon() {
    return this.hasContent('ion-icon');
  }

  get hasSkeleton() {
    return this.hasContent('ion-skeleton-text');
  }

  private onSlotChanged = () => {
    this.badgeManager.onSlotChanged();

    /**
     * Ensures that the content classes, such as `avatar-image`,
     * are updated when the slotted content changes, such as
     * skeleton text replaced by an image once it loads.
     *
     * Without this, they are only checked when `ion-avatar`
     * first renders.
     */
    forceUpdate(this);
  };

  /**
   * Gets the avatar size. Uses the `size` property if set, otherwise
   * checks the theme config and falls back to 'medium' if neither is provided.
   */
  get sizeValue(): IonAvatarSize {
    const sizeConfig = config.getObjectValue('IonAvatar.size', 'medium') as IonAvatarSize;

    return this.size || sizeConfig;
  }

  /**
   * Gets the avatar shape. Uses the `shape` property if set, otherwise
   * checks the theme config and falls back to 'round' if neither is provided.
   */
  get shapeValue(): IonAvatarShape {
    const shapeConfig = config.getObjectValue('IonAvatar.shape', 'round') as IonAvatarShape;

    return this.shape || shapeConfig;
  }

  render() {
    const { hasImage, hasIcon, hasSkeleton, disabled, shapeValue, sizeValue } = this;

    return (
      <Host
        class={{
          [`avatar-size-${sizeValue}`]: true,
          [`avatar-shape-${shapeValue}`]: true,
          [`avatar-image`]: hasImage,
          [`avatar-icon`]: hasIcon,
          [`avatar-skeleton`]: hasSkeleton,
          [`avatar-disabled`]: disabled,
        }}
      >
        <slot onSlotchange={this.onSlotChanged}></slot>
      </Host>
    );
  }
}
