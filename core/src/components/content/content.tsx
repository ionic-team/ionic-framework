import type { ComponentInterface, EventEmitter } from '@stencil/core';
import {
  Build,
  Component,
  Element,
  Event,
  Host,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  forceUpdate,
  h,
  readTask,
} from '@stencil/core';
import { componentOnReady, hasLazyBuild, inheritAriaAttributes } from '@utils/helpers';
import type { Attributes } from '@utils/helpers';
import { getOverlaySizeType } from '@utils/overlays';
import { isPlatform } from '@utils/platform';
import { isRTL } from '@utils/rtl';
import { createColorClasses, hostContext } from '@utils/theme';

import { config } from '../../global/config';
import { getIonMode, getIonTheme } from '../../global/ionic-global';
import type { Color, Mode } from '../../interface';

import type { ScrollBaseDetail, ScrollDetail } from './content-interface';

/**
 * An overflow of up to this many pixels is taken as rounding, not as
 * content to scroll to.
 */
const OVERFLOW_TOLERANCE_IN_PIXELS = 2;

const isDisabled = (element: HTMLElement): boolean => {
  if (element.matches(':disabled')) {
    return true;
  }

  // Ionic components accept disabled="false" as "enabled".
  const disabledValue = element.getAttribute('disabled');
  return disabledValue !== null && disabledValue !== 'false';
};

/**
 * Whether Tab can stop on the element. `tabIndex` is 0 or more for links,
 * form controls and elements with a non-negative `tabindex`, so no list of
 * element names is needed.
 *
 * Without options `checkVisibility()` only rejects `display: none`, so an
 * element under `visibility: hidden`, which cannot take focus, would still
 * count. `checkVisibilityCSS` is the older name of `visibilityProperty`,
 * still the only one some browsers know, so both are passed. Browsers
 * without `checkVisibility()` keep every element, as the focus trap does;
 * there only the `hidden` check rejects a hidden element.
 */
const isTabbable = (element: HTMLElement): boolean => {
  if (element.tabIndex < 0 || element.hidden !== false || isDisabled(element)) {
    return false;
  }

  return element.checkVisibility?.({ checkVisibilityCSS: true, visibilityProperty: true }) ?? true;
};

/**
 * Whether the element, or anything under it, can take focus. Components
 * such as `ion-select` or `ion-input-otp` keep their focusable control in
 * a shadow root, so open shadow roots are searched too.
 */
const containsTabbableElement = (element: HTMLElement): boolean => {
  if (isTabbable(element)) {
    return true;
  }

  const roots: (HTMLElement | ShadowRoot)[] = [element];
  if (element.shadowRoot !== null) {
    roots.push(element.shadowRoot);
  }

  for (const root of roots) {
    const descendants = Array.from(root.querySelectorAll<HTMLElement>('*'));
    for (const descendant of descendants) {
      if (isTabbable(descendant)) {
        return true;
      }

      if (descendant.shadowRoot !== null && containsTabbableElement(descendant)) {
        return true;
      }
    }
  }

  return false;
};

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines the platform behaviors of the component.
 * @virtualProp {"ios" | "md" | "ionic"} theme - The theme determines the visual appearance of the component.
 *
 * @slot - Content is placed in the scrollable area if provided without a slot.
 * @slot fixed - Should be used for fixed content that should not scroll.
 *
 * @part background - The background of the content.
 * @part scroll - The scrollable container of the content.
 */
@Component({
  tag: 'ion-content',
  styleUrls: {
    ios: 'content.ios.scss',
    md: 'content.md.scss',
    ionic: 'content.ionic.scss',
  },
  shadow: true,
})
export class Content implements ComponentInterface {
  private watchDog: ReturnType<typeof setInterval> | null = null;
  private isScrolling = false;
  private lastScroll = 0;
  private queued = false;
  private cTop = -1;
  private cBottom = -1;
  private scrollEl?: HTMLElement;
  private backgroundContentEl?: HTMLElement;
  private isMainContent = true;
  private resizeTimeout: ReturnType<typeof setTimeout> | null = null;
  private fullscreenResizeObserver?: ResizeObserver;
  private scrollSizeObserver?: ResizeObserver;
  private contentMutationObserver?: MutationObserver;
  private keyboardScrollCheckQueued = false;
  private inheritedAttributes: Attributes = {};

  private tabsElement: HTMLElement | null = null;
  private tabsLoadCallback?: () => void;

  // Detail is used in a hot loop in the scroll event, by allocating it here
  // V8 will be able to inline any read/write to it since it's a monomorphic class.
  // https://mrale.ph/blog/2015/01/11/whats-up-with-monomorphism.html
  private detail: ScrollDetail = {
    scrollTop: 0,
    scrollLeft: 0,
    type: 'scroll',
    event: undefined!,
    startX: 0,
    startY: 0,
    startTime: 0,
    currentX: 0,
    currentY: 0,
    velocityX: 0,
    velocityY: 0,
    deltaX: 0,
    deltaY: 0,
    currentTime: 0,
    data: undefined,
    isScrolling: true,
  };

  @Element() el!: HTMLIonContentElement;

  /**
   * Whether the host is sized to its content.
   */
  @State() sizeToContent = false;

  /**
   * Whether the scroll element is in the tab order. See
   * `updateKeyboardScrollable` for when it is.
   */
  @State() isKeyboardScrollable = false;

  /**
   * The color to use from your application's color palette.
   * Default options are: `"primary"`, `"secondary"`, `"tertiary"`, `"success"`, `"warning"`, `"danger"`, `"light"`, `"medium"`, and `"dark"`.
   * For more information on colors, see [theming](/docs/theming/basics).
   */
  @Prop({ reflect: true }) color?: Color;

  /**
   * If `true`, the content will scroll behind the headers
   * and footers. This effect can easily be seen by setting the toolbar
   * to transparent.
   */
  @Prop() fullscreen = false;

  @Watch('fullscreen')
  fullscreenChanged() {
    this.setupFullscreenResizeObserver();
  }

  /**
   * Controls where the fixed content is placed relative to the main content
   * in the DOM. This can be used to control the order in which fixed elements
   * receive keyboard focus.
   * For example, if a FAB in the fixed slot should receive keyboard focus before
   * the main page content, set this property to `'before'`.
   */
  @Prop() fixedSlotPlacement: 'after' | 'before' = 'after';

  /**
   * If `true` and the content does not cause an overflow scroll, the scroll interaction will cause a bounce.
   * If the content exceeds the bounds of ionContent, nothing will change.
   * Note, this does not disable the system bounce on iOS. That is an OS level setting.
   */
  @Prop({ mutable: true }) forceOverscroll?: boolean;

  /**
   * If you want to enable the content scrolling in the X axis, set this property to `true`.
   */
  @Prop() scrollX = false;

  /**
   * If you want to disable the content scrolling in the Y axis, set this property to `false`.
   */
  @Prop() scrollY = true;

  @Watch('scrollX')
  @Watch('scrollY')
  scrollDirectionChanged() {
    this.queueKeyboardScrollableCheck();
  }

  /**
   * Because of performance reasons, ionScroll events are disabled by default, in order to enable them
   * and start listening from (ionScroll), set this property to `true`.
   */
  @Prop() scrollEvents = false;

  /**
   * Emitted when the scroll has started. This event is disabled by default.
   * Set `scrollEvents` to `true` to enable.
   */
  @Event() ionScrollStart!: EventEmitter<ScrollBaseDetail>;

  /**
   * Emitted while scrolling. This event is disabled by default.
   * Set `scrollEvents` to `true` to enable.
   */
  @Event() ionScroll!: EventEmitter<ScrollDetail>;

  /**
   * Emitted when the scroll has ended. This event is disabled by default.
   * Set `scrollEvents` to `true` to enable.
   */
  @Event() ionScrollEnd!: EventEmitter<ScrollBaseDetail>;

  componentWillLoad() {
    this.inheritedAttributes = inheritAriaAttributes(this.el);
    this.sizeToContent = this.readSizeToContent();
  }

  connectedCallback() {
    this.isMainContent = this.el.closest('ion-menu, ion-popover, ion-modal') === null;

    /**
     * The fullscreen content offsets need to be
     * computed after the tab bar has loaded. Since
     * lazy evaluation means components are not hydrated
     * at the same time, we need to wait for the ionTabBarLoaded
     * event to fire. This does not impact dist-custom-elements
     * because there is no hydration there.
     */
    if (hasLazyBuild(this.el)) {
      /**
       * We need to cache the reference to the tabs.
       * If just the content is unmounted then we won't
       * be able to query for the closest tabs on disconnectedCallback
       * since the content has been removed from the DOM tree.
       */
      const closestTabs = (this.tabsElement = this.el.closest('ion-tabs'));
      if (closestTabs !== null) {
        /**
         * When adding and removing the event listener
         * we need to make sure we pass the same function reference
         * otherwise the event listener will not be removed properly.
         * We can't only pass `this.resize` because "this" in the function
         * context becomes a reference to IonTabs instead of IonContent.
         *
         * Additionally, we listen for ionTabBarLoaded on the IonTabs
         * instance rather than the IonTabBar instance. It's possible for
         * a tab bar to be conditionally rendered/mounted. Since ionTabBarLoaded
         * bubbles, we can catch any instances of child tab bars loading by listening
         * on IonTabs.
         */
        this.tabsLoadCallback = () => this.resize();
        closestTabs.addEventListener('ionTabBarLoaded', this.tabsLoadCallback);
      }
    }

    // Re-observe on reattach, since componentDidLoad only fires once.
    this.setupFullscreenResizeObserver();
    this.setupKeyboardScrollObservers();
    this.updateSizeToContent();
  }

  componentDidLoad() {
    // The custom elements build assigns fullscreen after connectedCallback.
    this.setupFullscreenResizeObserver();
    // The scroll element only exists after the first render.
    this.setupKeyboardScrollObservers();
  }

  disconnectedCallback() {
    this.onScrollEnd();

    if (hasLazyBuild(this.el)) {
      /**
       * The event listener and tabs caches need to
       * be cleared otherwise this will create a memory
       * leak where the IonTabs instance can never be
       * garbage collected.
       */
      const { tabsElement, tabsLoadCallback } = this;
      if (tabsElement !== null && tabsLoadCallback !== undefined) {
        tabsElement.removeEventListener('ionTabBarLoaded', tabsLoadCallback);
      }

      this.tabsElement = null;
      this.tabsLoadCallback = undefined;
    }

    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
      this.resizeTimeout = null;
    }

    this.destroyFullscreenResizeObserver();
    this.destroyKeyboardScrollObservers();
  }

  /**
   * Watches what decides whether the scroll element must be in the tab
   * order: the size of the scroll element, the size of each element in it,
   * and the elements added, removed, enabled or disabled in it. `class` is
   * watched because components become focusable once they hydrate.
   */
  private setupKeyboardScrollObservers() {
    const { scrollEl } = this;
    if (!Build.isBrowser || scrollEl === undefined) {
      return;
    }

    if (typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') {
      return;
    }

    if (this.scrollSizeObserver !== undefined) {
      return;
    }

    this.scrollSizeObserver = new ResizeObserver(() => this.queueKeyboardScrollableCheck());
    this.scrollSizeObserver.observe(scrollEl);
    this.observeContentChildrenSizes();

    this.contentMutationObserver = new MutationObserver(() => {
      this.observeContentChildrenSizes();
      this.queueKeyboardScrollableCheck();
    });
    this.contentMutationObserver.observe(this.el, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['tabindex', 'disabled', 'hidden', 'href', 'slot', 'class'],
    });

    this.queueKeyboardScrollableCheck();
  }

  /**
   * The content scrolls inside the scroll element but is slotted from the
   * light DOM, so the scroll element's own size does not change when the
   * content grows. Watching each child of the host catches that.
   * Observing an element twice has no effect.
   */
  private observeContentChildrenSizes() {
    const { scrollSizeObserver } = this;
    if (scrollSizeObserver === undefined) {
      return;
    }

    for (const child of Array.from(this.el.children)) {
      scrollSizeObserver.observe(child);
    }
  }

  private destroyKeyboardScrollObservers() {
    if (this.scrollSizeObserver !== undefined) {
      this.scrollSizeObserver.disconnect();
      this.scrollSizeObserver = undefined;
    }

    if (this.contentMutationObserver !== undefined) {
      this.contentMutationObserver.disconnect();
      this.contentMutationObserver = undefined;
    }
  }

  /**
   * Many changes can arrive in the same frame, e.g. a list being rendered,
   * so they are checked once, in a `readTask`, because reading the scroll
   * size forces a layout.
   */
  private queueKeyboardScrollableCheck() {
    if (this.keyboardScrollCheckQueued) {
      return;
    }

    this.keyboardScrollCheckQueued = true;
    readTask(() => {
      this.keyboardScrollCheckQueued = false;
      this.updateKeyboardScrollable();
    });
  }

  /**
   * A keyboard user can only scroll an element that can take focus, or that
   * holds something that can. So the scroll element is in the tab order only
   * when its content overflows and has nothing focusable in it, which is
   * when Chrome and Firefox make a scrollable element focusable on their own.
   * Safari never does. In every other case it would only add an extra stop
   * when tabbing through a page, a menu or an overlay.
   */
  private updateKeyboardScrollable() {
    const { scrollEl } = this;
    if (scrollEl === undefined) {
      return;
    }

    const overflows = this.contentOverflows(scrollEl);
    const isKeyboardScrollable = overflows && !this.hasFocusableContent();

    if (this.isKeyboardScrollable !== isKeyboardScrollable) {
      this.isKeyboardScrollable = isKeyboardScrollable;
    }
  }

  private contentOverflows(scrollEl: HTMLElement): boolean {
    const verticalOverflow = scrollEl.scrollHeight - scrollEl.clientHeight;
    const horizontalOverflow = scrollEl.scrollWidth - scrollEl.clientWidth;
    const overflowsVertically = this.scrollY && verticalOverflow > OVERFLOW_TOLERANCE_IN_PIXELS;
    const overflowsHorizontally = this.scrollX && horizontalOverflow > OVERFLOW_TOLERANCE_IN_PIXELS;

    return overflowsVertically || overflowsHorizontally;
  }

  /**
   * Whether the scrolling content has an element that can take focus.
   * Children in the `fixed` slot are skipped, because they are rendered
   * outside the scroll element and do not scroll with it.
   */
  private hasFocusableContent(): boolean {
    const scrollingChildren = Array.from(this.el.children).filter((child) => child.getAttribute('slot') !== 'fixed');

    return scrollingChildren.some((child) => containsTabbableElement(child as HTMLElement));
  }

  /**
   * Header and footer sizes can change after load without a window resize
   * firing, so the `resize` listener alone misses those changes.
   *
   * Popover content is excluded because `contain: none` lets its offsets drive
   * the host's own height, which would feed back into the observer.
   */
  private setupFullscreenResizeObserver() {
    if (!Build.isBrowser || typeof ResizeObserver === 'undefined') {
      return;
    }

    if (!this.fullscreen || hostContext('ion-popover', this.el)) {
      this.destroyFullscreenResizeObserver();
      return;
    }

    if (this.fullscreenResizeObserver !== undefined) {
      return;
    }

    this.fullscreenResizeObserver = new ResizeObserver(() => {
      // A hidden page reports a 0x0 box, which would zero the offsets. Same
      // reasoning as the guard in onResize, minus its debounce so the
      // correction lands in the next frame instead of 100ms later.
      if (this.el.offsetParent === null) {
        return;
      }

      this.resize();
    });
    this.fullscreenResizeObserver.observe(this.el);
  }

  /**
   * Picks up an overlay that is no longer sized the way the last render
   * assumed, re-rendering only when the answer changes. Read in a `readTask`
   * because resolving the custom property forces a style recalculation.
   */
  private updateSizeToContent() {
    readTask(() => {
      this.sizeToContent = this.readSizeToContent();
    });
  }

  private destroyFullscreenResizeObserver() {
    if (this.fullscreenResizeObserver !== undefined) {
      this.fullscreenResizeObserver.disconnect();
      this.fullscreenResizeObserver = undefined;
    }
  }

  /**
   * Rotating certain devices can update
   * the safe area insets. As a result,
   * the fullscreen feature on ion-content
   * needs to be recalculated.
   *
   * We listen for "resize" because we
   * do not care what the orientation of
   * the device is. Other APIs
   * such as ScreenOrientation or
   * the deviceorientation event must have
   * permission from the user first whereas
   * the "resize" event does not.
   *
   * We also throttle the callback to minimize
   * thrashing when quickly resizing a window.
   */
  @Listen('resize', { target: 'window' })
  onResize() {
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
      this.resizeTimeout = null;
    }

    this.resizeTimeout = setTimeout(() => {
      /**
       * Resize should only happen
       * if the content is visible.
       * When the content is hidden
       * then offsetParent will be null.
       */
      if (this.el.offsetParent === null) {
        return;
      }

      this.resize();
    }, 100);
  }

  private shouldForceOverscroll(mode: Mode) {
    const { forceOverscroll } = this;
    return forceOverscroll === undefined ? mode === 'ios' && isPlatform('ios') : forceOverscroll;
  }

  /**
   * Reads whether to size the component to its content height. Forces a style
   * recalculation, so it belongs in a read task or before the first render.
   *
   * This applies inside popovers and modals with a content-based `--height`,
   * where the overlay does not provide the content with a definite height
   * to fill.
   *
   * Only `--height` is consulted. Styling the wrapper directly, such as
   * `ion-modal::part(content) { height: fit-content; }`, does not change
   * `--height` and therefore cannot be observed. `--height` is the only
   * supported way to opt into content-based sizing.
   */
  private readSizeToContent() {
    if (hostContext('ion-popover', this.el)) {
      return true;
    }

    const modal = this.el.closest('ion-modal');
    if (modal === null) {
      return false;
    }

    const height = getComputedStyle(modal).getPropertyValue('--height');

    return getOverlaySizeType(height) === 'content';
  }

  private resize() {
    /**
     * Only force update if the component is rendered in a browser context.
     * Using `forceUpdate` in a server context with pre-rendering can lead to an infinite loop.
     * The `hydrateDocument` function in `@stencil/core` will render the `ion-content`, but
     * `forceUpdate` will trigger another render, locking up the server.
     *
     * TODO: Remove if STENCIL-834 determines Stencil will account for this.
     */
    if (Build.isBrowser) {
      /**
       * A window resize can cross a media query that changes the modal's
       * `--height`. The content's own offsets are unchanged, so neither branch
       * below re-renders and the class from the last render would go stale.
       */
      this.updateSizeToContent();

      if (this.fullscreen) {
        readTask(() => this.readDimensions());
      } else if (this.cTop !== 0 || this.cBottom !== 0) {
        this.cTop = this.cBottom = 0;
        forceUpdate(this);
      }
    }
  }

  /**
   * Recalculates the content dimensions and whether it should size itself to
   * its content. Called by overlays when something they own changes, such as
   * a header finishing its render or `--height` being updated.
   *
   * @internal
   */
  @Method()
  async recalculateDimensions(): Promise<void> {
    readTask(() => this.readDimensions());
    this.updateSizeToContent();
  }

  private readDimensions() {
    const page = getPageElement(this.el);
    const top = Math.max(this.el.offsetTop, 0);
    const bottom = Math.max(page.offsetHeight - top - this.el.offsetHeight, 0);
    const dirty = top !== this.cTop || bottom !== this.cBottom;
    if (dirty) {
      this.cTop = top;
      this.cBottom = bottom;
      forceUpdate(this);
    }
  }

  private onScroll(ev: UIEvent) {
    const timeStamp = Date.now();
    const shouldStart = !this.isScrolling;
    this.lastScroll = timeStamp;
    if (shouldStart) {
      this.onScrollStart();
    }
    if (!this.queued && this.scrollEvents) {
      this.queued = true;
      readTask((ts) => {
        this.queued = false;
        this.detail.event = ev;
        updateScrollDetail(this.detail, this.scrollEl!, ts, shouldStart);
        this.ionScroll.emit(this.detail);
      });
    }
  }

  /**
   * Get the element where the actual scrolling takes place.
   * This element can be used to subscribe to `scroll` events or manually modify
   * `scrollTop`. However, it's recommended to use the API provided by `ion-content`:
   *
   * i.e. Using `ionScroll`, `ionScrollStart`, `ionScrollEnd` for scrolling events
   * and `scrollToPoint()` to scroll the content into a certain point.
   */
  @Method()
  async getScrollElement(): Promise<HTMLElement> {
    /**
     * If this gets called in certain early lifecycle hooks (ex: Vue onMounted),
     * scrollEl won't be defined yet with the custom elements build, so wait for it to load in.
     */
    if (!this.scrollEl) {
      await new Promise((resolve) => componentOnReady(this.el, resolve));
    }

    return Promise.resolve(this.scrollEl!);
  }

  /**
   * Returns the background content element.
   * @internal
   */
  @Method()
  async getBackgroundElement(): Promise<HTMLElement> {
    if (!this.backgroundContentEl) {
      await new Promise((resolve) => componentOnReady(this.el, resolve));
    }
    return Promise.resolve(this.backgroundContentEl!);
  }

  /**
   * Scroll to the top of the component.
   *
   * @param duration The amount of time to take scrolling to the top. Defaults to `0`.
   */
  @Method()
  scrollToTop(duration = 0): Promise<void> {
    return this.scrollToPoint(undefined, 0, duration);
  }

  /**
   * Scroll to the bottom of the component.
   *
   * @param duration The amount of time to take scrolling to the bottom. Defaults to `0`.
   */
  @Method()
  async scrollToBottom(duration = 0): Promise<void> {
    const scrollEl = await this.getScrollElement();
    const y = scrollEl!.scrollHeight - scrollEl!.clientHeight;
    return this.scrollToPoint(undefined, y, duration);
  }

  /**
   * Scroll by a specified X/Y distance in the component.
   *
   * @param x The amount to scroll by on the horizontal axis.
   * @param y The amount to scroll by on the vertical axis.
   * @param duration The amount of time to take scrolling by that amount.
   */
  @Method()
  async scrollByPoint(x: number, y: number, duration: number): Promise<void> {
    const scrollEl = await this.getScrollElement();
    return this.scrollToPoint(x + scrollEl!.scrollLeft, y + scrollEl!.scrollTop, duration);
  }

  /**
   * Scroll to a specified X/Y location in the component.
   *
   * @param x The point to scroll to on the horizontal axis.
   * @param y The point to scroll to on the vertical axis.
   * @param duration The amount of time to take scrolling to that point. Defaults to `0`.
   */
  @Method()
  async scrollToPoint(x: number | undefined | null, y: number | undefined | null, duration = 0): Promise<void> {
    const el = await this.getScrollElement();
    if (duration < 32) {
      if (y != null) {
        el.scrollTop = y;
      }
      if (x != null) {
        el.scrollLeft = x;
      }
      return;
    }

    let resolve!: () => void;
    let startTime = 0;
    const promise = new Promise<void>((r) => (resolve = r));
    const fromY = el.scrollTop;
    const fromX = el.scrollLeft;

    const deltaY = y != null ? y - fromY : 0;
    const deltaX = x != null ? x - fromX : 0;

    // scroll loop
    const step = (timeStamp: number) => {
      const linearTime = Math.min(1, (timeStamp - startTime) / duration) - 1;
      const easedT = Math.pow(linearTime, 3) + 1;

      if (deltaY !== 0) {
        el.scrollTop = Math.floor(easedT * deltaY + fromY);
      }
      if (deltaX !== 0) {
        el.scrollLeft = Math.floor(easedT * deltaX + fromX);
      }

      if (easedT < 1) {
        // do not use DomController here
        // must use nativeRaf in order to fire in the next frame
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    };
    // chill out for a frame first
    requestAnimationFrame((ts) => {
      startTime = ts;
      step(ts);
    });
    return promise;
  }

  private onScrollStart() {
    this.isScrolling = true;
    this.ionScrollStart.emit({
      isScrolling: true,
    });

    if (this.watchDog) {
      clearInterval(this.watchDog);
    }
    // watchdog
    this.watchDog = setInterval(() => {
      if (this.lastScroll < Date.now() - 120) {
        this.onScrollEnd();
      }
    }, 100);
  }

  private onScrollEnd() {
    if (this.watchDog) clearInterval(this.watchDog);
    this.watchDog = null;
    if (this.isScrolling) {
      this.isScrolling = false;
      this.ionScrollEnd.emit({
        isScrolling: false,
      });
    }
  }

  render() {
    const { fixedSlotPlacement, inheritedAttributes, isMainContent, scrollX, scrollY, el } = this;
    const rtl = isRTL(el) ? 'rtl' : 'ltr';
    const theme = getIonTheme(this);
    const mode = getIonMode(this, theme);
    const forceOverscroll = this.shouldForceOverscroll(mode);
    const transitionShadow = theme === 'ios';
    const { isKeyboardScrollable } = this;

    this.resize();

    return (
      <Host
        role={isMainContent ? 'main' : undefined}
        class={createColorClasses(this.color, {
          [theme]: true,
          'content-fullscreen': this.fullscreen,
          'content-sizing': this.sizeToContent,
          overscroll: forceOverscroll,
          [`content-${rtl}`]: true,
        })}
        style={{
          '--offset-top': `${this.cTop}px`,
          '--offset-bottom': `${this.cBottom}px`,
        }}
        {...inheritedAttributes}
      >
        <div ref={(el) => (this.backgroundContentEl = el)} id="background-content" part="background"></div>

        {fixedSlotPlacement === 'before' ? <slot name="fixed"></slot> : null}

        <div
          class={{
            'inner-scroll': true,
            'scroll-x': scrollX,
            'scroll-y': scrollY,
            overscroll: (scrollX || scrollY) && forceOverscroll,
          }}
          tabindex={isKeyboardScrollable ? 0 : undefined}
          ref={(scrollEl) => (this.scrollEl = scrollEl)}
          onScroll={this.scrollEvents ? (ev: UIEvent) => this.onScroll(ev) : undefined}
          part="scroll"
        >
          <slot></slot>
        </div>

        {transitionShadow ? (
          <div class="transition-effect">
            <div class="transition-cover"></div>
            <div class="transition-shadow"></div>
          </div>
        ) : null}

        {fixedSlotPlacement === 'after' ? <slot name="fixed"></slot> : null}
      </Host>
    );
  }
}

const getParentElement = (el: any) => {
  if (el.parentElement) {
    // normal element with a parent element
    return el.parentElement;
  }
  if (el.parentNode?.host) {
    // shadow dom's document fragment
    return el.parentNode.host;
  }
  return null;
};

const getPageElement = (el: HTMLElement) => {
  const tabs = el.closest('ion-tabs');
  if (tabs) {
    return tabs;
  }

  /**
   * If we're in a popover, we need to use its wrapper so we can account for space
   * between the popover and the edges of the screen. But if the popover contains
   * its own page element, we should use that instead.
   */
  const appRootSelector = config.get('appRootSelector', 'ion-app');
  const page = el.closest(`${appRootSelector}, ion-page, .ion-page, page-inner, .popover-content`);
  if (page) {
    return page;
  }

  return getParentElement(el);
};

// ******** DOM READ ****************
const updateScrollDetail = (detail: ScrollDetail, el: Element, timestamp: number, shouldStart: boolean) => {
  const prevX = detail.currentX;
  const prevY = detail.currentY;
  const prevT = detail.currentTime;
  const currentX = el.scrollLeft;
  const currentY = el.scrollTop;
  const timeDelta = timestamp - prevT;

  if (shouldStart) {
    // remember the start positions
    detail.startTime = timestamp;
    detail.startX = currentX;
    detail.startY = currentY;
    detail.velocityX = detail.velocityY = 0;
  }
  detail.currentTime = timestamp;
  detail.currentX = detail.scrollLeft = currentX;
  detail.currentY = detail.scrollTop = currentY;
  detail.deltaX = currentX - detail.startX;
  detail.deltaY = currentY - detail.startY;

  if (timeDelta > 0 && timeDelta < 100) {
    const velocityX = (currentX - prevX) / timeDelta;
    const velocityY = (currentY - prevY) / timeDelta;
    detail.velocityX = velocityX * 0.7 + detail.velocityX * 0.3;
    detail.velocityY = velocityY * 0.7 + detail.velocityY * 0.3;
  }
};
