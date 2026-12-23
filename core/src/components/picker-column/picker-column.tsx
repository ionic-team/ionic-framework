import type { ComponentInterface, EventEmitter } from '@stencil/core';
import { Component, Element, Event, Host, Method, Prop, State, Watch, h } from '@stencil/core';
import { doc } from '@utils/browser';
import { raf } from '@utils/helpers';
import { hapticSelectionChanged, hapticSelectionEnd, hapticSelectionStart } from '@utils/native/haptic';
import { isPlatform } from '@utils/platform';
import { createColorClasses } from '@utils/theme';

import { getIonMode } from '../../global/ionic-global';
import type { Color } from '../../interface';
import type { PickerCustomEvent } from '../picker/picker-interfaces';

import type { PickerColumnChangeEventDetail, PickerColumnValue } from './picker-column-interfaces';

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines which platform styles to use.
 *
 * @slot prefix - Content to show on the left side of the picker options.
 * @slot suffix - Content to show on the right side of the picker options.
 */
@Component({
  tag: 'ion-picker-column',
  styleUrl: 'picker-column.scss',
  shadow: true,
})
export class PickerColumn implements ComponentInterface {
  private scrollEl?: HTMLDivElement | null;
  private destroyScrollListener?: () => void;
  private isScrolling = false;
  private scrollEndCallback?: () => void;
  private isColumnVisible = false;
  private parentEl?: HTMLIonPickerElement | null;
  private canExitInputMode = true;
  private assistiveFocusable?: HTMLElement;
  private updateValueTextOnScroll = false;
  private scrollEndTimeout?: ReturnType<typeof setTimeout>;
  private centeredOption?: HTMLIonPickerColumnOptionElement;
  private isUserScroll = false;
  /**
   * Where the column halted itself, so the halt's own scroll events are not
   * read as movement.
   */
  private haltedAtScrollTop?: number;
  /**
   * The haptics for the wheel picker are an iOS-only feature. As a result,
   * they should be disabled on Android.
   */
  private enableHaptics = false;

  @State() ariaLabel: string | null = null;

  @Watch('aria-label')
  ariaLabelChanged(newValue: string) {
    this.ariaLabel = newValue;
  }

  @State() isActive = false;

  @Element() el!: HTMLIonPickerColumnElement;

  /**
   * If `true`, the user cannot interact with the picker.
   */
  @Prop() disabled = false;

  /**
   * The selected option in the picker.
   */
  @Prop({ mutable: true }) value?: string | number;

  /**
   * The color to use from your application's color palette.
   * Default options are: `"primary"`, `"secondary"`, `"tertiary"`, `"success"`, `"warning"`, `"danger"`, `"light"`, `"medium"`, and `"dark"`.
   * For more information on colors, see [theming](/docs/theming/basics).
   */
  @Prop({ reflect: true }) color?: Color;

  /**
   * If `true`, tapping the picker will
   * reveal a number input keyboard that lets
   * the user type in values for each picker
   * column. This is useful when working
   * with time pickers.
   *
   * @internal
   */
  @Prop() numericInput = false;

  /**
   * Emitted when the value has changed.
   *
   * This event will not emit when programmatically setting the `value` property.
   */
  @Event() ionChange!: EventEmitter<PickerColumnChangeEventDetail>;

  @Watch('value')
  valueChange() {
    if (this.isColumnVisible) {
      /**
       * Only scroll the active item into view when the picker column
       * is actively visible to the user.
       */
      this.scrollActiveItemIntoView(true);
    }
  }

  /**
   * Only setup scroll listeners
   * when the picker is visible, otherwise
   * the container will have a scroll
   * height of 0px.
   */
  componentWillLoad() {
    /**
     * We cache parentEl in a local variable
     * so we don't need to keep accessing
     * the class variable (which comes with
     * a small performance hit)
     */
    const parentEl = (this.parentEl = this.el.closest('ion-picker') as HTMLIonPickerElement | null);

    const visibleCallback = (entries: IntersectionObserverEntry[]) => {
      /**
       * Browsers will sometimes group multiple IO events into a single callback.
       * As a result, we want to grab the last/most recent event in case there are multiple events.
       */
      const ev = entries[entries.length - 1];

      if (ev.isIntersecting) {
        const { activeItem, el } = this;

        this.isColumnVisible = true;

        /**
         * Because this initial call to scrollActiveItemIntoView has to fire before
         * the scroll listener is set up, we need to manage the active class manually.
         */
        const oldActive = el.querySelector<HTMLIonPickerColumnOptionElement>(`.${PICKER_ITEM_ACTIVE_CLASS}`);
        if (oldActive) {
          this.setPickerItemActiveState(oldActive, false);
        }
        this.scrollActiveItemIntoView();
        if (activeItem) {
          this.setPickerItemActiveState(activeItem, true);
        }

        this.initializeScrollListener();
      } else {
        this.isColumnVisible = false;

        /**
         * The pending timer still runs so it resets the scroll state, but the
         * option it would have committed is dropped. A column the user cannot
         * see should not change its value.
         */
        this.stopWatchingForOutsidePress();
        this.centeredOption = undefined;
        this.haltedAtScrollTop = undefined;

        if (this.destroyScrollListener) {
          this.destroyScrollListener();
          this.destroyScrollListener = undefined;
        }
      }
    };
    /**
     * Set the root to be the parent picker element
     * This causes the IO callback
     * to be fired in WebKit as soon as the element
     * is visible. If we used the default root value
     * then WebKit would only fire the IO callback
     * after any animations (such as a modal transition)
     * finished, and there would potentially be a flicker.
     */
    new IntersectionObserver(visibleCallback, { threshold: 0.001, root: this.parentEl }).observe(this.el);

    if (parentEl !== null) {
      // TODO(FW-2832): type
      parentEl.addEventListener('ionInputModeChange', (ev: any) => this.inputModeChange(ev));
    }
  }

  componentDidRender() {
    const { el, activeItem, isColumnVisible, value } = this;

    if (isColumnVisible && !activeItem) {
      const firstOption = el.querySelector('ion-picker-column-option');

      /**
       * If the picker column does not have an active item and the current value
       * does not match the first item in the picker column, that means
       * the value is out of bounds. In this case, we assign the value to the
       * first item to match the scroll position of the column.
       *
       */
      if (firstOption !== null && firstOption.value !== value) {
        this.setValue(firstOption.value);
      }
    }
  }

  /** @internal  */
  @Method()
  async scrollActiveItemIntoView(smooth = false) {
    const activeEl = this.activeItem;

    if (activeEl) {
      this.centerPickerItemInView(activeEl, smooth, false);
    }
  }

  /**
   * Sets the value prop and fires the ionChange event.
   * This is used when we need to fire ionChange from
   * user-generated events that cannot be caught with normal
   * input/change event listeners.
   * @internal
   */
  @Method()
  async setValue(value: PickerColumnValue) {
    if (this.disabled === true || this.value === value) {
      return;
    }

    this.value = value;
    this.ionChange.emit({ value });
  }

  /**
   * Sets focus on the scrollable container within the picker column.
   * Use this method instead of the global `pickerColumn.focus()`.
   */
  @Method()
  async setFocus() {
    if (this.assistiveFocusable) {
      this.assistiveFocusable.focus();
    }
  }

  connectedCallback() {
    this.ariaLabel = this.el.getAttribute('aria-label') ?? 'Select a value';
  }

  disconnectedCallback() {
    /**
     * A pending settle would otherwise commit a value on a column that is no
     * longer in the DOM.
     */
    this.discardScroll();
  }

  private centerPickerItemInView = (target: HTMLElement, smooth = true, canExitInputMode = true) => {
    const { isColumnVisible, scrollEl } = this;

    if (isColumnVisible && scrollEl) {
      // (Vertical offset from parent) - (three empty picker rows) + (half the height of the target to ensure the scroll triggers)
      const top = target.offsetTop - 3 * target.clientHeight + target.clientHeight / 2;

      if (scrollEl.scrollTop !== top) {
        /**
         * Setting this flag prevents input
         * mode from exiting in the picker column's
         * scroll callback. This is useful when the user manually
         * taps an item or types on the keyboard as both
         * of these can cause a scroll to occur.
         */
        this.canExitInputMode = canExitInputMode;
        this.updateValueTextOnScroll = false;

        /**
         * This scroll takes over from whatever the user was doing, so an outside
         * press must not commit an option the column is only passing through.
         */
        this.isUserScroll = false;
        this.stopWatchingForOutsidePress();

        scrollEl.scroll({
          top,
          left: 0,
          behavior: smooth ? 'smooth' : undefined,
        });
      }
    }
  };

  private setPickerItemActiveState = (item: HTMLIonPickerColumnOptionElement, isActive: boolean) => {
    if (isActive) {
      item.classList.add(PICKER_ITEM_ACTIVE_CLASS);
    } else {
      item.classList.remove(PICKER_ITEM_ACTIVE_CLASS);
    }
  };

  /**
   * When ionInputModeChange is emitted, each column
   * needs to check if it is the one being made available
   * for text entry.
   */
  private inputModeChange = (ev: PickerCustomEvent) => {
    if (!this.numericInput) {
      return;
    }

    const { useInputMode, inputModeColumn } = ev.detail;

    /**
     * If inputModeColumn is undefined then this means
     * all numericInput columns are being selected.
     */
    const isColumnActive = inputModeColumn === undefined || inputModeColumn === this.el;

    if (!useInputMode || !isColumnActive) {
      this.setInputModeActive(false);
      return;
    }

    this.setInputModeActive(true);
  };

  /**
   * Setting isActive will cause a re-render.
   * As a result, we do not want to cause the
   * re-render mid scroll as this will cause
   * the picker column to jump back to
   * whatever value was selected at the
   * start of the scroll interaction.
   */
  private setInputModeActive = (state: boolean) => {
    if (this.isScrolling) {
      this.scrollEndCallback = () => {
        this.isActive = state;
      };
      return;
    }

    this.isActive = state;
  };

  private clearScrollEndTimeout = () => {
    if (this.scrollEndTimeout) {
      clearTimeout(this.scrollEndTimeout);
      this.scrollEndTimeout = undefined;
    }
  };

  /**
   * Resets the idle timer that commits the centered option.
   */
  private resetScrollEndTimeout = () => {
    this.clearScrollEndTimeout();
    this.scrollEndTimeout = setTimeout(this.settle, SCROLL_END_DELAY);
  };

  /**
   * Capture so the column still commits if an application's own pointerdown
   * handler stops the event before it reaches the document.
   */
  private watchForOutsidePress = () => {
    doc?.addEventListener('pointerdown', this.onPointerDownOutside, { capture: true });
  };

  private stopWatchingForOutsidePress = () => {
    doc?.removeEventListener('pointerdown', this.onPointerDownOutside, { capture: true });
  };

  /**
   * Resets everything the current scroll interaction is holding, so nothing
   * pending on it can commit later.
   */
  private discardScroll = () => {
    this.stopWatchingForOutsidePress();
    this.clearScrollEndTimeout();
    this.scrollEndCallback = undefined;
    this.centeredOption = undefined;
    this.haltedAtScrollTop = undefined;
    this.isScrolling = false;
    this.isUserScroll = false;
    this.canExitInputMode = true;
  };

  /**
   * Commits the option that is currently centered under the highlight and ends
   * the scroll interaction.
   */
  private settle = () => {
    const { centeredOption } = this;

    this.clearScrollEndTimeout();
    this.stopWatchingForOutsidePress();

    this.isUserScroll = false;
    this.isScrolling = false;
    this.updateValueTextOnScroll = true;

    this.enableHaptics && hapticSelectionEnd(this.el);

    /**
     * Certain tasks (such as those that
     * cause re-renders) should only be done
     * once scrolling has finished, otherwise
     * flickering may occur.
     */
    const { scrollEndCallback } = this;
    if (scrollEndCallback) {
      scrollEndCallback();
      this.scrollEndCallback = undefined;
    }

    /**
     * Reset this flag as the
     * next scroll interaction could
     * be a scroll from the user. In this
     * case, we should exit input mode.
     */
    this.canExitInputMode = true;

    if (centeredOption !== undefined) {
      // Cleared here so a later scroll that centers nothing cannot fall back on it.
      this.centeredOption = undefined;

      if (centeredOption.isConnected) {
        this.setValue(centeredOption.value);
      }
    }

    /**
     * Safari can end a trackpad overscroll in the empty rows past the first or
     * last option without snapping back (https://bugs.webkit.org/show_bug.cgi?id=253078).
     * The value has not changed, so nothing else would re-center the column.
     * This waits a frame so a scroll the user starts right now is not undone.
     */
    const { scrollEl } = this;
    if (scrollEl) {
      const { scrollTop } = scrollEl;

      raf(() => {
        const { activeItem } = this;
        if (!activeItem || this.isScrolling || scrollEl.scrollTop !== scrollTop) return;

        const columnBox = scrollEl.getBoundingClientRect();
        const optionBox = activeItem.getBoundingClientRect();
        const offCenter = optionBox.y + optionBox.height / 2 - (columnBox.y + columnBox.height / 2);

        if (Math.abs(offCenter) > HALT_TOLERANCE) {
          this.centerPickerItemInView(activeItem, true, false);
        }
      });
    }
  };

  /**
   * Commits the option the user can see when they press anything outside of the
   * column during a scroll they started. This runs on pointerdown rather than
   * click so the value is up to date by the time an application's own click
   * handler (a Save button, for example) reads it.
   */
  private onPointerDownOutside = (ev: Event) => {
    const { centeredOption, parentEl, scrollEl } = this;

    if (!this.isScrolling) {
      return;
    }

    /**
     * The column can live in another component's Shadow DOM, where a document
     * listener sees the target retargeted to the outer host. The composed path
     * is the only reliable way to tell a press on the column apart.
     */
    const path = ev.composedPath();

    /**
     * A press anywhere in the parent picker counts as inside, so reaching for a
     * sibling wheel leaves this column coasting.
     */
    if (path.includes(this.el) || (parentEl != null && path.includes(parentEl))) {
      return;
    }

    /**
     * Landing on the centered option halts the in-flight momentum scroll, so the
     * committed value and the option the user is left looking at agree. The
     * option list can be replaced mid-scroll, and a detached option has no
     * offset to center on.
     */
    if (centeredOption !== undefined && centeredOption.isConnected) {
      this.centerPickerItemInView(centeredOption, false, false);
      this.haltedAtScrollTop = scrollEl?.scrollTop;
    }

    this.settle();
  };

  /**
   * When the column scrolls, the component
   * needs to determine which item is centered
   * in the view and will emit an ionChange with
   * the item object.
   */
  private initializeScrollListener = () => {
    this.enableHaptics = isPlatform('ios');
    const { el, scrollEl } = this;

    let activeEl: HTMLIonPickerColumnOptionElement | undefined = this.activeItem;

    const scrollCallback = () => {
      raf(() => {
        /**
         * This frame cannot be cancelled, and moving the column disconnects it
         * without the observer reporting a change, so this checks live state.
         */
        if (!this.el.isConnected || !this.isColumnVisible || !scrollEl) return;

        const { haltedAtScrollTop } = this;

        if (haltedAtScrollTop !== undefined) {
          /**
           * Still at the halted position, so this frame is the halt landing
           * rather than the wheel moving, and re-arming would start a second
           * commit cycle.
           */
          if (Math.abs(scrollEl.scrollTop - haltedAtScrollTop) <= HALT_TOLERANCE) return;

          this.haltedAtScrollTop = undefined;
        }

        // Armed before the early returns below, so a scroll never ends uncommitted.
        this.resetScrollEndTimeout();

        if (!this.isScrolling) {
          this.enableHaptics && hapticSelectionStart(this.el);
          this.isScrolling = true;
        }

        /**
         * Only a user-driven scroll holds an uncommitted selection. Checked every
         * frame because the user can take hold of the wheel mid-scroll, and
         * re-adding the same listener is a no-op.
         */
        if (this.isUserScroll) {
          this.watchForOutsidePress();
        }

        /**
         * Select item in the center of the column
         * which is the month/year that we want to select
         */
        const bbox = scrollEl.getBoundingClientRect();
        const centerX = bbox.x + bbox.width / 2;
        const centerY = bbox.y + bbox.height / 2;

        /**
         * elementFromPoint returns the top-most element.
         * This means that if an ion-backdrop is overlaying the
         * picker then the appropriate picker column option will
         * not be selected. To account for this, we use elementsFromPoint
         * and use an Array.find to find the appropriate column option
         * at that point.
         *
         * Additionally, the picker column could be used in the
         * Shadow DOM (i.e. in ion-datetime) so we need to make
         * sure we are choosing the correct host otherwise
         * the elements returns by elementsFromPoint will be
         * retargeted. To account for this, we check to see
         * if the picker column has a parent shadow root. If
         * so, we use that shadow root when doing elementsFromPoint.
         * Otherwise, we just use the document.
         */
        const rootNode = el.getRootNode();
        const hasParentShadow = rootNode instanceof ShadowRoot;
        const referenceNode = hasParentShadow ? (rootNode as ShadowRoot) : doc;

        /**
         * If the reference node is undefined
         * then it's likely that doc is undefined
         * due to being in an SSR environment.
         */
        if (referenceNode === undefined) {
          return;
        }

        const elementsAtPoint = referenceNode.elementsFromPoint(centerX, centerY) as HTMLIonPickerColumnOptionElement[];

        /**
         * elementsFromPoint can returns multiple elements
         * so find the relevant picker column option if one exists.
         */
        let newActiveElement = elementsAtPoint.find((el) => el.tagName === 'ION-PICKER-COLUMN-OPTION');

        /**
         * TODO(FW-6594): Remove this workaround when iOS 16 is no longer
         * supported.
         *
         * If `elementsFromPoint` failed to find the active element (a known
         * issue on iOS 16 when elements are in a Shadow DOM and the
         * referenceNode is the document), a fallback to `elementFromPoint`
         * is used. While `elementsFromPoint` returns all elements,
         * `elementFromPoint` returns only the top-most, which is sufficient
         * for this use case and appears to handle Shadow DOM retargeting
         * more reliably in this specific iOS bug.
         */
        if (newActiveElement === undefined) {
          const fallbackActiveElement = referenceNode.elementFromPoint(centerX, centerY);

          if (fallbackActiveElement?.tagName === 'ION-PICKER-COLUMN-OPTION') {
            newActiveElement = fallbackActiveElement as HTMLIonPickerColumnOptionElement;
          }
        }

        /**
         * A scroll can land with no selectable option centered, such as an
         * overscroll bounce briefly centering the empty padding rows. Keep the
         * current selection until an option is centered again.
         */
        if (newActiveElement === undefined || newActiveElement.disabled) {
          return;
        }

        if (activeEl !== undefined) {
          this.setPickerItemActiveState(activeEl, false);
        }

        /**
         * If we are selecting a new value,
         * we need to run haptics again.
         */
        if (newActiveElement !== activeEl) {
          this.enableHaptics && hapticSelectionChanged(this.el);

          if (this.canExitInputMode) {
            /**
             * The native iOS wheel picker
             * only dismisses the keyboard
             * once the selected item has changed
             * as a result of a swipe
             * from the user. If `canExitInputMode` is
             * `false` then this means that the
             * scroll is happening as a result of
             * the `value` property programmatically changing
             * either by an application or by the user via the keyboard.
             */
            this.exitInputMode();
          }
        }

        activeEl = newActiveElement;
        this.setPickerItemActiveState(newActiveElement, true);

        /**
         * Set the aria-valuetext even though the value prop has not been updated yet.
         * This enables some screen readers to announce the value as the users drag
         * as opposed to when their release their pointer from the screen.
         *
         * When the value is programmatically updated, we will smoothly scroll
         * to the new option. However, we do not want to update aria-valuetext mid-scroll
         * as that can cause the old value to be briefly set before being set to the
         * correct option. This will cause some screen readers to announce the old value
         * again before announcing the new value. The correct valuetext will be set on render.
         */
        if (this.updateValueTextOnScroll) {
          this.assistiveFocusable?.setAttribute('aria-valuetext', this.getOptionValueText(newActiveElement));
        }

        this.centeredOption = newActiveElement;
      });
    };

    const userScrollCallback = () => {
      this.isUserScroll = true;

      // Taking hold of the wheel ends the halt even if it has not moved yet.
      this.haltedAtScrollTop = undefined;
    };

    /**
     * Wrap this in an raf so that the scroll callback
     * does not fire when component is initially shown.
     */
    raf(() => {
      if (!scrollEl) return;

      scrollEl.addEventListener('scroll', scrollCallback);
      scrollEl.addEventListener('pointerdown', userScrollCallback);
      scrollEl.addEventListener('wheel', userScrollCallback, { passive: true });
      /**
       * A `pointerdown` fires once per touch, so a drag that pauses long enough
       * to commit would look like a scroll the column started. A `touchmove`
       * keeps arriving while the finger moves.
       */
      scrollEl.addEventListener('touchmove', userScrollCallback, { passive: true });

      this.destroyScrollListener = () => {
        scrollEl.removeEventListener('scroll', scrollCallback);
        scrollEl.removeEventListener('pointerdown', userScrollCallback);
        scrollEl.removeEventListener('wheel', userScrollCallback);
        scrollEl.removeEventListener('touchmove', userScrollCallback);
      };
    });
  };

  /**
   * Tells the parent picker to
   * exit text entry mode. This is only called
   * when the selected item changes during scroll, so
   * we know that the user likely wants to scroll
   * instead of type.
   */
  private exitInputMode = () => {
    const { parentEl } = this;

    if (parentEl == null) return;

    parentEl.exitInputMode();

    /**
     * setInputModeActive only takes
     * effect once scrolling stops to avoid
     * a component re-render while scrolling.
     * However, we want the visual active
     * indicator to go away immediately, so
     * we call classList.remove here.
     */
    this.el.classList.remove('picker-column-active');
  };

  get activeItem() {
    const { value } = this;
    const options = Array.from(this.el.querySelectorAll<HTMLIonPickerColumnOptionElement>('ion-picker-column-option'));
    return options.find((option) => {
      /**
       * If the whole picker column is disabled, the current value should appear active
       * If the current value item is specifically disabled, it should not appear active
       */
      if (!this.disabled && option.disabled) {
        return false;
      }

      return option.value === value;
    });
  }

  /**
   * Find the next enabled option after the active option.
   * @param stride - How many options to "jump" over in order to select the next option.
   * This can be used to implement PageUp/PageDown behaviors where pressing these keys
   * scrolls the picker by more than 1 option. For example, a stride of 5 means select
   * the enabled option 5 options after the active one. Note that the actual option selected
   * may be past the stride if the option at the stride is disabled.
   */
  private findNextOption = (stride = 1) => {
    const { activeItem } = this;
    if (!activeItem) return null;

    let prevNode = activeItem;
    let node = activeItem.nextElementSibling as HTMLIonPickerColumnOptionElement | null;
    while (node != null) {
      if (stride > 0) {
        stride--;
      }

      if (node.tagName === 'ION-PICKER-COLUMN-OPTION' && !node.disabled && stride === 0) {
        return node;
      }
      prevNode = node;

      // Use nextElementSibling instead of nextSibling to avoid text/comment nodes
      node = node.nextElementSibling as HTMLIonPickerColumnOptionElement | null;
    }

    return prevNode;
  };

  /**
   * Find the next enabled option after the active option.
   * @param stride - How many options to "jump" over in order to select the next option.
   * This can be used to implement PageUp/PageDown behaviors where pressing these keys
   * scrolls the picker by more than 1 option. For example, a stride of 5 means select
   * the enabled option 5 options before the active one. Note that the actual option selected
   *  may be past the stride if the option at the stride is disabled.
   */
  private findPreviousOption = (stride: number = 1) => {
    const { activeItem } = this;
    if (!activeItem) return null;

    let nextNode = activeItem;
    let node = activeItem.previousElementSibling as HTMLIonPickerColumnOptionElement | null;
    while (node != null) {
      if (stride > 0) {
        stride--;
      }

      if (node.tagName === 'ION-PICKER-COLUMN-OPTION' && !node.disabled && stride === 0) {
        return node;
      }

      nextNode = node;

      // Use previousElementSibling instead of previousSibling to avoid text/comment nodes
      node = node.previousElementSibling as HTMLIonPickerColumnOptionElement | null;
    }

    return nextNode;
  };

  private onKeyDown = (ev: KeyboardEvent) => {
    /**
     * The below operations should be inverted when running on a mobile device.
     * For example, swiping up will dispatch an "ArrowUp" event. On desktop,
     * this should cause the previous option to be selected. On mobile, swiping
     * up causes a view to scroll down. As a result, swiping up on mobile should
     * cause the next option to be selected. The Home/End operations remain
     * unchanged because those always represent the first/last options, respectively.
     */
    const mobile = isPlatform('mobile');
    let newOption: HTMLIonPickerColumnOptionElement | null = null;
    switch (ev.key) {
      case 'ArrowDown':
        newOption = mobile ? this.findPreviousOption() : this.findNextOption();
        break;
      case 'ArrowUp':
        newOption = mobile ? this.findNextOption() : this.findPreviousOption();
        break;
      case 'PageUp':
        newOption = mobile ? this.findNextOption(5) : this.findPreviousOption(5);
        break;
      case 'PageDown':
        newOption = mobile ? this.findPreviousOption(5) : this.findNextOption(5);
        break;
      case 'Home':
        /**
         * There is no guarantee that the first child will be an ion-picker-column-option,
         * so we do not use firstElementChild.
         */
        newOption = this.el.querySelector<HTMLIonPickerColumnOptionElement>('ion-picker-column-option:first-of-type');
        break;
      case 'End':
        /**
         * There is no guarantee that the last child will be an ion-picker-column-option,
         * so we do not use lastElementChild.
         */
        newOption = this.el.querySelector<HTMLIonPickerColumnOptionElement>('ion-picker-column-option:last-of-type');
        break;
      default:
        break;
    }

    if (newOption !== null) {
      this.setValue(newOption.value);

      // This stops any default browser behavior such as scrolling
      ev.preventDefault();
    }
  };

  /**
   * Utility to generate the correct text for aria-valuetext.
   */
  private getOptionValueText = (el?: HTMLIonPickerColumnOptionElement) => {
    return el ? el.getAttribute('aria-label') ?? el.innerText : '';
  };

  render() {
    const { color, disabled, isActive, numericInput } = this;
    const mode = getIonMode(this);

    return (
      <Host
        class={createColorClasses(color, {
          [mode]: true,
          ['picker-column-active']: isActive,
          ['picker-column-numeric-input']: numericInput,
          ['picker-column-disabled']: disabled,
        })}
      >
        <slot name="prefix"></slot>
        <div
          class="picker-opts"
          ref={(el) => {
            this.scrollEl = el;
          }}
          role="slider"
          tabindex={this.disabled ? undefined : 0}
          aria-label={this.ariaLabel}
          aria-valuemin={0}
          aria-valuemax={0}
          aria-valuenow={0}
          aria-valuetext={this.getOptionValueText(this.activeItem)}
          aria-orientation="vertical"
          onKeyDown={(ev) => this.onKeyDown(ev)}
        >
          <div class="picker-item-empty" aria-hidden="true">
            &nbsp;
          </div>
          <div class="picker-item-empty" aria-hidden="true">
            &nbsp;
          </div>
          <div class="picker-item-empty" aria-hidden="true">
            &nbsp;
          </div>
          <slot></slot>
          <div class="picker-item-empty" aria-hidden="true">
            &nbsp;
          </div>
          <div class="picker-item-empty" aria-hidden="true">
            &nbsp;
          </div>
          <div class="picker-item-empty" aria-hidden="true">
            &nbsp;
          </div>
        </div>
        <slot name="suffix"></slot>
      </Host>
    );
  }
}

const PICKER_ITEM_ACTIVE_CLASS = 'option-active';

/**
 * How long the column must be idle before the centered option is treated as
 * the user's selection. Replaceable by the `scrollend` event once that is
 * supported everywhere (https://caniuse.com/?search=scrollend).
 */
const SCROLL_END_DELAY = 250;

/**
 * How far, in pixels, the column may report from where it was halted and still
 * count as having stayed there. Centering targets a position between two snap
 * points, so mandatory snapping corrects it by half the column height less
 * three option heights: 2px at the default sizes.
 */
const HALT_TOLERANCE = 2;
