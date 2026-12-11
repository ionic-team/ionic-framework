import type { ComponentInterface } from '@stencil/core';
import { Component, Element, Host, Listen, Prop, State, forceUpdate, h } from '@stencil/core';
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

  /**
   * Whether the avatar's image failed to load, so its
   * background shows in its place.
   */
  @State() imageFailed = false;

  /**
   * Marks a slotted `img` as failed. Its `error` event
   * doesn't bubble, so it's caught on its way down.
   */
  @Listen('error', { capture: true })
  onError(ev: Event) {
    this.onImageResult(ev, true);
  }

  /**
   * Clears the failed state when a slotted `img` loads, such
   * as after its `src` changes. Its `load` event doesn't
   * bubble, so it's caught on its way down.
   */
  @Listen('load', { capture: true })
  onLoad(ev: Event) {
    this.onImageResult(ev, false);
  }

  /**
   * Marks a slotted `ion-img` as failed. Its native image is
   * in its shadow root, so the avatar listens for the event
   * `ion-img` emits instead.
   */
  @Listen('ionError')
  onIonImgError(ev: Event) {
    this.onImageResult(ev, true);
  }

  /**
   * Clears the failed state when a slotted `ion-img` loads,
   * such as after its `src` changes.
   */
  @Listen('ionImgDidLoad')
  onIonImgDidLoad(ev: Event) {
    this.onImageResult(ev, false);
  }

  private onImageResult(ev: Event, failed: boolean) {
    const target = ev.target as Element | null;

    if (target?.matches?.('img, ion-img') && this.isOwn(target)) {
      this.imageFailed = failed;
    }
  }

  /**
   * An image can fail before the avatar listens for its
   * `error` event. Decoding an image that already finished
   * loading rejects when it failed.
   */
  private checkImages() {
    Array.from(this.el.querySelectorAll('img'))
      .filter((img) => this.isOwn(img) && img.complete && !!img.getAttribute('src'))
      .forEach((img) => {
        img.decode?.().catch(() => {
          this.imageFailed = true;
        });
      });
  }

  connectedCallback() {
    if (this.hasLoaded) {
      this.badgeManager.init();
    }
  }

  componentDidLoad() {
    this.hasLoaded = true;
    this.badgeManager.init();
    this.checkImages();
  }

  disconnectedCallback() {
    this.badgeManager.destroy();
  }

  /**
   * Whether the element is the avatar's own content. Content
   * inside a badge or a nested avatar belongs to that element,
   * so an icon inside a badge doesn't make the avatar an icon
   * avatar.
   */
  private isOwn(el: Element) {
    return el.closest('ion-avatar, ion-badge') === this.el;
  }

  private hasContent(selector: string) {
    return Array.from(this.el.querySelectorAll(selector)).some((el) => this.isOwn(el));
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

    this.imageFailed = false;
    this.checkImages();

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
    const { hasImage, hasIcon, hasSkeleton, imageFailed, disabled, shapeValue, sizeValue } = this;

    return (
      <Host
        class={{
          [`avatar-size-${sizeValue}`]: true,
          [`avatar-shape-${shapeValue}`]: true,
          [`avatar-image`]: hasImage,
          [`avatar-image-failed`]: hasImage && imageFailed,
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
