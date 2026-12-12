import { doc } from '@utils/browser';
import {
  canReceiveFocus,
  expandShadowFormControls,
  focusFirstDescendant,
  focusLastDescendant,
  focusableQueryString,
  getInnerFocusable,
} from '@utils/focus-trap';
import type { BackButtonEvent } from '@utils/hardware-back-button';
import { addCloseWatcherCondition, shouldUseCloseWatcher, updateCloseWatcher } from '@utils/hardware-back-button';
import { printIonError, printIonWarning } from '@utils/logging';

import { config } from '../global/config';
import { getIonMode, getIonTheme } from '../global/ionic-global';
import type {
  ActionSheetOptions,
  AlertOptions,
  Animation,
  AnimationBuilder,
  FrameworkDelegate,
  HTMLIonOverlayElement,
  IonicConfig,
  LoadingOptions,
  ModalOptions,
  OverlayInterface,
  PopoverOptions,
  ToastOptions,
} from '../interface';

import { CoreDelegate } from './framework-delegate';
import { BACKDROP_NO_SCROLL } from './gesture/gesture-controller';
import { OVERLAY_BACK_BUTTON_PRIORITY } from './hardware-back-button';
import {
  addEventListener,
  componentOnReady,
  focusRedirectedElement,
  focusVisibleElement,
  getElementRoot,
  removeEventListener,
} from './helpers';

let lastOverlayIndex = 0;
let lastId = 0;

/**
 * Every overlay except toast, which doesn't trap
 * focus or close on back.
 */
const NON_TOAST_OVERLAYS = 'ion-alert,ion-action-sheet,ion-loading,ion-modal,ion-popover';

export const activeAnimations = new WeakMap<OverlayInterface, Animation[]>();

type OverlayWithFocusTrapProps = HTMLIonOverlayElement & {
  focusTrap?: boolean;
  keyboardClose?: boolean;
  showBackdrop?: boolean;
  backdropBreakpoint?: number;
};

const OVERLAY_FOCUS_TRAP_SELECTOR = 'ion-alert,ion-action-sheet,ion-loading,ion-modal,ion-popover';

/**
 * The focus trap is generic and knows nothing about which components are
 * inside an overlay. Components mark their elements with these `data-*`
 * attributes, which the trap reads, to control how Tab moves through them.
 * This keeps private component class names (e.g. `.modal-handle`,
 * `.action-sheet-button`) out of the trap. The one exception is
 * `canReceiveFocus`, which skips a shadow host with no `tabindex` and
 * nothing focusable in its shadow root, so changing a component's shadow
 * DOM can change whether it is a tab stop.
 *
 * - `data-focus-ignore`: skip this element as a tab stop.
 * - `data-focus-order`: explicit numeric placement in the tab sequence.
 * - `data-roving-focus`: a container whose focusable descendants share a
 *   single tab stop via a roving tabindex.
 * - `data-focus-expand`: a component whose tab stops are inside its shadow
 *   root. The trap replaces it with those tab stops in rendered order.
 */
const FOCUS_IGNORE_SELECTOR = '[data-focus-ignore]';
const FOCUS_ORDER_SELECTOR = '[data-focus-order]';
const ROVING_FOCUS_SELECTOR = '[data-roving-focus]';

/**
 * Used to restore focus to the correct member when Tab would land on
 * a roving group's tabbable slot (e.g. Shift+Tab from the sheet handle
 * back into the option list).
 */
type OverlayWithRovingFocusState = HTMLIonOverlayElement & {
  trapLastRovingFocus?: HTMLElement;
};

/**
 * Returns the roving-focus group an element belongs to, or `null`.
 * A member is a descendant of a `[data-roving-focus]` container. The
 * container itself is not a member. Members share a single tab stop.
 */
const getRovingFocusGroup = (el: HTMLElement): HTMLElement | null => {
  const group = el.closest<HTMLElement>(ROVING_FOCUS_SELECTOR);
  return group !== null && group !== el ? group : null;
};

/**
 * Whether an element participates in a roving-focus group.
 */
const isRovingFocusItem = (el: HTMLElement) => getRovingFocusGroup(el) !== null;

/**
 * Returns the currently focused element for keyboard focus checks.
 *
 * Starts from `document.activeElement` (non-shadow / light DOM focus).
 * If focus is inside one or more open shadow roots
 * (e.g. native control inside `ion-radio`), walks through nested
 * `shadowRoot.activeElement` values until the innermost focused node is reached.
 */
const getActiveElement = (ownerDoc: Document): HTMLElement | null => {
  let active = ownerDoc.activeElement as HTMLElement | null;
  if (!active) {
    return null;
  }
  while (active.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement as HTMLElement;
  }
  return active;
};

/**
 * Returns the tab stops inside a host's shadow root, such as the date and
 * time buttons of `ion-datetime-button`. A host that takes focus itself
 * (`tabindex`) or manages it inside itself (`setFocus`) stays one tab stop.
 */
const getInnerTabStops = (host: HTMLElement): HTMLElement[] => {
  if (!host.shadowRoot || host.hasAttribute('tabindex') || typeof (host as any).setFocus === 'function') {
    return [];
  }
  return Array.from(host.shadowRoot.querySelectorAll<HTMLElement>(focusableQueryString));
};

/**
 * Walks from a focused node (possibly deep inside shadow roots) up to
 * the nearest roving-focus host (e.g. `ion-radio` inside an
 * `ion-radio-group`, or an action sheet `<button role="radio">`).
 */
const getRovingFocusHost = (active: HTMLElement | null): HTMLElement | null => {
  let n: HTMLElement | null = active;
  while (n) {
    if (isRovingFocusItem(n)) {
      return n;
    }
    const root = n.getRootNode();
    if (root instanceof ShadowRoot && root.host instanceof HTMLElement) {
      n = root.host;
    } else {
      return null;
    }
  }
  return null;
};

/**
 * Reorders focusables for components that declare an explicit tab order
 * via `data-focus-order`. Elements without the attribute keep their
 * visual order and are visited first. Elements with it are appended
 * afterwards, sorted by ascending numeric value.
 *
 * Example (sheet modal): the options have no order and are visited
 * first in visual order, then the drag handle (`data-focus-order="1"`),
 * then the header Cancel button (`data-focus-order="2"`).
 */
const applyFocusOrder = (elements: HTMLElement[]): HTMLElement[] => {
  const sortByVisualPosition = (els: HTMLElement[]) =>
    [...els].sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const topDiff = ra.top - rb.top;
      if (Math.abs(topDiff) > 1) {
        return topDiff;
      }
      return ra.left - rb.left;
    });

  const unordered = elements.filter((el) => !el.matches(FOCUS_ORDER_SELECTOR));
  const ordered = elements
    .filter((el) => el.matches(FOCUS_ORDER_SELECTOR))
    .sort((a, b) => Number(a.getAttribute('data-focus-order')) - Number(b.getAttribute('data-focus-order')));

  return [...sortByVisualPosition(unordered), ...ordered];
};

/**
 * Roving-focus members use a tabindex pattern where only one member is
 * tabbable (`tabIndex="0"`) while the others are not (`tabIndex="-1"`).
 * This returns the index of the current tabbable member.
 */
const getTabbableRovingFocusIndex = (elements: HTMLElement[], overlay: HTMLElement): number => {
  return elements.findIndex((el) => {
    return overlay.contains(el) && isRovingFocusItem(el) && el.tabIndex >= 0;
  });
};

/**
 * Determines if the overlay's backdrop is always blocking
 * (no background interaction).
 * Returns false if showBackdrop=false or backdropBreakpoint > 0.
 */
const isBackdropAlwaysBlocking = (el: OverlayWithFocusTrapProps): boolean => {
  return el.showBackdrop !== false && !((el.backdropBreakpoint ?? 0) > 0);
};

/**
 * Whether the overlay takes the app root out of the accessibility tree and
 * blocks body scroll while presented. Toasts never do, modal and popover can
 * opt out with `focusTrap={false}`, and a backdrop that does not block
 * (`showBackdrop={false}`, or a `backdropBreakpoint` above 0) is excluded.
 */
const locksAppRoot = (el: OverlayWithFocusTrapProps): boolean => {
  return el.tagName !== 'ION-TOAST' && el.focusTrap !== false && isBackdropAlwaysBlocking(el);
};

const createController = <Opts extends object, HTMLElm>(tagName: string) => {
  return {
    create(options: Opts): Promise<HTMLElm> {
      return createOverlay(tagName, options) as any;
    },
    dismiss(data?: any, role?: string, id?: string) {
      return dismissOverlay(document, data, role, tagName, id);
    },
    async getTop(): Promise<HTMLElm | undefined> {
      return getPresentedOverlay(document, tagName) as any;
    },
  };
};

export const alertController = /*@__PURE__*/ createController<AlertOptions, HTMLIonAlertElement>('ion-alert');
export const actionSheetController = /*@__PURE__*/ createController<ActionSheetOptions, HTMLIonActionSheetElement>(
  'ion-action-sheet'
);
export const loadingController = /*@__PURE__*/ createController<LoadingOptions, HTMLIonLoadingElement>('ion-loading');
export const modalController = /*@__PURE__*/ createController<ModalOptions, HTMLIonModalElement>('ion-modal');
export const popoverController = /*@__PURE__*/ createController<PopoverOptions, HTMLIonPopoverElement>('ion-popover');
export const toastController = /*@__PURE__*/ createController<ToastOptions, HTMLIonToastElement>('ion-toast');

/**
 * Prepares the overlay element to be presented.
 */
export const prepareOverlay = <T extends HTMLIonOverlayElement>(el: T) => {
  if (typeof document !== 'undefined') {
    /**
     * Adds a single instance of event listeners for application behaviors:
     *
     * - Escape Key behavior to dismiss an overlay
     * - Trapping focus within an overlay
     * - Back button behavior to dismiss an overlay
     *
     * This only occurs when the first overlay is created.
     */
    connectListeners(document);
  }
  const overlayIndex = lastOverlayIndex++;
  /**
   * overlayIndex is used in the overlay components to set a zIndex.
   * This ensures that the most recently presented overlay will be
   * on top.
   */
  el.overlayIndex = overlayIndex;
};

/**
 * Assigns an incrementing id to an overlay element, that does not
 * already have an id assigned to it.
 *
 * Used to track unique instances of an overlay element.
 */
export const setOverlayId = <T extends HTMLIonOverlayElement>(el: T) => {
  if (!el.hasAttribute('id')) {
    el.id = `ion-overlay-${++lastId}`;
  }
  return el.id;
};

export const createOverlay = <T extends HTMLIonOverlayElement>(
  tagName: string,
  opts: object | undefined
): Promise<T> => {
  if (typeof window !== 'undefined' && typeof window.customElements !== 'undefined') {
    return window.customElements.whenDefined(tagName).then(() => {
      const element = document.createElement(tagName) as HTMLIonOverlayElement;
      element.classList.add('overlay-hidden');

      /**
       * Convert the passed in overlay options into props
       * that get passed down into the new overlay.
       */
      Object.assign(element, { ...opts, hasController: true });

      // append the overlay element to the document body
      getAppRoot(document).appendChild(element);

      return new Promise((resolve) => componentOnReady(element, resolve));
    });
  }
  return Promise.resolve() as any;
};

const isOverlayHidden = (overlay: Element) => overlay.classList.contains('overlay-hidden');

/**
 * Focuses a particular element in an overlay. If the element
 * doesn't have anything focusable associated with it then
 * the overlay itself will be focused.
 * This should be used instead of the focus() method
 * on most elements because the focusable element
 * may not be the host element.
 *
 * For example, if an ion-button should be focused
 * then we should actually focus the native <button>
 * element inside of ion-button's shadow root, not
 * the host element itself.
 */
const focusElementInOverlay = (hostToFocus: HTMLElement | null | undefined, overlay: HTMLIonOverlayElement) => {
  let elementToFocus = hostToFocus;

  if (hostToFocus?.shadowRoot) {
    // If there are no inner focusable elements, just focus the host element.
    elementToFocus = getInnerFocusable(hostToFocus) || hostToFocus;
  }

  if (elementToFocus) {
    focusRedirectedElement(elementToFocus);
  } else {
    // Focus overlay instead of letting focus escape
    overlay.focus();
  }
};

/**
 * Traps keyboard focus inside of overlay components.
 * Based on https://w3c.github.io/aria-practices/examples/dialog-modal/alertdialog.html
 * This includes the following components: Action Sheet, Alert, Loading, Modal,
 * Picker, and Popover.
 * Should NOT include: Toast
 */
const trapKeyboardFocus = (ev: Event, doc: Document) => {
  const lastOverlay = getPresentedOverlay(doc, OVERLAY_FOCUS_TRAP_SELECTOR);
  const target = ev.target as HTMLElement | null;

  /**
   * If no active overlay, ignore this event.
   *
   * If this component uses the shadow dom,
   * this global listener is pointless
   * since it will not catch the focus
   * traps as they are inside the shadow root.
   * We need to add a listener to the shadow root
   * itself to ensure the focus trap works.
   */
  if (!lastOverlay || !target) {
    return;
  }

  /**
   * If the ion-disable-focus-trap class
   * is present on an overlay, then this component
   * instance has opted out of focus trapping.
   * An example of this is when the sheet modal
   * has a backdrop that is disabled. The content
   * behind the sheet should be focusable until
   * the backdrop is enabled.
   */
  if (lastOverlay.classList.contains(FOCUS_TRAP_DISABLE_CLASS)) {
    return;
  }

  const trapScopedFocus = () => {
    /**
     * If we are focusing the overlay, clear
     * the last focused element so that hitting
     * tab activates the first focusable element
     * in the overlay wrapper.
     */
    if (lastOverlay === target) {
      lastOverlay.lastFocus = undefined;
      /**
       * Toasts can be presented from an overlay.
       * However, focus should still be returned to
       * the overlay when clicking a toast. Normally,
       * focus would be returned to the last focusable
       * descendant in the overlay which may not always be
       * the button that the toast was presented from. In this case,
       * the focus may be returned to an unexpected element.
       * To account for this, we make sure to return focus to the
       * last focused element in the overlay if focus is
       * moved to the toast.
       */
    } else if (target.tagName === 'ION-TOAST') {
      focusElementInOverlay(lastOverlay.lastFocus, lastOverlay);

      /**
       * Otherwise, we must be focusing an element
       * inside of the overlay.
       */
    } else {
      const overlayRoot = getElementRoot(lastOverlay);
      if (!overlayRoot.contains(target)) {
        return;
      }

      const overlayWrapper = overlayRoot.querySelector<HTMLElement>('.ion-overlay-wrapper');
      if (!overlayWrapper) {
        return;
      }

      /**
       * If the target is inside the wrapper, let the browser
       * focus as normal and keep a log of the last focused element.
       * Additionally, if the backdrop was tapped we should not
       * move focus back inside the wrapper as that could cause
       * an interactive elements focus state to activate.
       *
       * The focus boundaries outside of the wrapper move
       * focus back inside on their own.
       */
      if (overlayWrapper.contains(target) || target === overlayRoot.querySelector('ion-backdrop')) {
        lastOverlay.lastFocus = target;
      }
    }
  };
  const trapShadowFocus = () => {
    /**
     * If the target is inside the wrapper, let the browser
     * focus as normal and keep a log of the last focused element.
     */
    if (lastOverlay.contains(target)) {
      lastOverlay.lastFocus = target;
      /**
       * Toasts can be presented from an overlay.
       * However, focus should still be returned to
       * the overlay when clicking a toast. Normally,
       * focus would be returned to the last focusable
       * descendant in the overlay which may not always be
       * the button that the toast was presented from. In this case,
       * the focus may be returned to an unexpected element.
       * To account for this, we make sure to return focus to the
       * last focused element in the overlay if focus is
       * moved to the toast.
       */
    } else if (target.tagName === 'ION-TOAST') {
      focusElementInOverlay(lastOverlay.lastFocus, lastOverlay);
    } else {
      /**
       * Otherwise, we are about to have focus
       * go out of the overlay. We need to wrap
       * the focus to either the first element
       * or the last element.
       */

      /**
       * Once we call `focusFirstDescendant` and focus the first
       * descendant, another focus event will fire which will
       * cause `lastOverlay.lastFocus` to be updated before
       * we can run the code after that. We will cache the value
       * here to avoid that.
       */
      const lastFocus = lastOverlay.lastFocus;

      // Focus the first element in the overlay wrapper
      focusFirstDescendant(lastOverlay);

      /**
       * If the cached last focused element is the
       * same as the active element, then we need
       * to wrap focus to the last descendant. This happens
       * when the first descendant is focused, and the user
       * presses Shift + Tab. The previous line will focus
       * the same descendant again (the first one), causing
       * last focus to equal the active element.
       */
      if (lastFocus === doc.activeElement) {
        focusLastDescendant(lastOverlay);
      }
      lastOverlay.lastFocus = doc.activeElement as HTMLElement;
    }
  };

  if (lastOverlay.shadowRoot) {
    trapShadowFocus();
  } else {
    trapScopedFocus();
  }
};

const connectListeners = (doc: Document) => {
  if (lastOverlayIndex === 0) {
    lastOverlayIndex = 1;
    doc.addEventListener(
      'focus',
      (ev: FocusEvent) => {
        trapKeyboardFocus(ev, doc);
      },
      true
    );

    /**
     * Remember which roving-focus member last received focus
     * (arrows, click, or Tab). A roving group keeps `tabIndex=0` on a
     * single member (e.g. the checked/first radio), so the Tab trap
     * uses this when wrapping back into the group or focusing its slot.
     */
    doc.addEventListener(
      'focusin',
      (ev: FocusEvent) => {
        const lastOverlay = getPresentedOverlay(doc, OVERLAY_FOCUS_TRAP_SELECTOR);
        if (!lastOverlay || lastOverlay.classList.contains(FOCUS_TRAP_DISABLE_CLASS)) {
          return;
        }
        const target = ev.target;
        if (!(target instanceof HTMLElement)) {
          return;
        }
        const rovingHost = getRovingFocusHost(target);
        if (rovingHost && lastOverlay.contains(rovingHost)) {
          (lastOverlay as OverlayWithRovingFocusState).trapLastRovingFocus = rovingHost;
        }
      },
      true
    );

    // Listen for keydown events to intercept Tab navigation.
    // This is needed for Safari and Firefox which may skip focusable
    // elements or allow focus to escape the overlay.
    // It also ensures proper focus delegation for shadow DOM elements
    // like ion-textarea.
    doc.addEventListener(
      'keydown',
      (ev: KeyboardEvent) => {
        if (ev.key !== 'Tab' && ev.key !== 'Alt+Tab') return;

        const lastOverlay = getPresentedOverlay(doc, OVERLAY_FOCUS_TRAP_SELECTOR);

        if (!lastOverlay || lastOverlay.classList.contains(FOCUS_TRAP_DISABLE_CLASS)) return;

        const activeElement = getActiveElement(doc);
        if (activeElement === lastOverlay) {
          ev.preventDefault();
          focusFirstDescendant(lastOverlay);
          return;
        }

        // Check if activeElement is inside the overlay (including shadow DOM)
        const isInsideOverlay = activeElement
          ? lastOverlay.contains(activeElement) ||
            (activeElement.getRootNode() instanceof ShadowRoot &&
              lastOverlay.contains((activeElement.getRootNode() as ShadowRoot).host as HTMLElement)) ||
            (lastOverlay.shadowRoot?.contains(activeElement) ?? false)
          : false;

        if (!isInsideOverlay) return;

        /**
         * Get all focusable elements from both light and shadow DOM.
         * Focus boundaries in a shadow root are skipped: shadow elements
         * are listed after the slotted content, so the boundaries would
         * sit out of order and wrap focus to the wrong end. Boundaries
         * in scoped overlays stay, since they are in document order.
         */
        let allFocusable = [
          ...lastOverlay.querySelectorAll<HTMLElement>(focusableQueryString),
          ...Array.from(lastOverlay.shadowRoot?.querySelectorAll<HTMLElement>(focusableQueryString) ?? []).filter(
            (el) => !el.classList.contains('ion-overlay-focus-boundary')
          ),
        ];

        /**
         * Drop elements that match the query but cannot take focus, such
         * as an `ion-item` that carries `ion-focusable` on behalf of its
         * control. Focusing one would leave focus where it is.
         */
        allFocusable = allFocusable.filter(canReceiveFocus);

        /**
         * Some elements can take focus but are not intended tab stops.
         * Components opt these out with `data-focus-ignore` so Tab can
         * move between the real controls.
         */
        allFocusable = allFocusable.filter((el) => !el.matches(FOCUS_IGNORE_SELECTOR));

        /**
         * Components marked with `data-focus-expand` match as a single
         * element but render several tab stops across their shadow root
         * and slots. They are expanded so Tab reaches each one in rendered
         * order.
         */
        allFocusable = expandShadowFormControls(allFocusable);

        /**
         * A roving-focus group is a single tab stop: only its currently
         * tabbable member (`tabIndex >= 0`) participates. Other
         * matches inside the group are not independent tab stops. Drop
         * them so Tab moves between the group and the surrounding
         * controls (e.g. the handle).
         */
        allFocusable = allFocusable.filter((el) => !isRovingFocusItem(el) || el.tabIndex >= 0);

        /**
         * When a component declares an explicit tab order via
         * `data-focus-order` (e.g. a sheet modal's handle and Cancel
         * button), reorder accordingly. Overlays that declare no order
         * keep their DOM order.
         */
        if (allFocusable.some((el) => el.matches(FOCUS_ORDER_SELECTOR))) {
          allFocusable = applyFocusOrder(allFocusable);
        }

        // A host without `tabindex` or `setFocus()` is replaced by the tab stops in its shadow root
        allFocusable = allFocusable.flatMap((el) => {
          const innerStops = getInnerTabStops(el);
          return innerStops.length > 0 ? innerStops : [el];
        });

        if (allFocusable.length === 0) {
          ev.preventDefault();
          return;
        }

        // Find current element's index (accounting for shadow DOM)
        let currentIndex = activeElement
          ? allFocusable.findIndex((el) => {
              if (el === activeElement) return true;
              if (el.shadowRoot?.contains(activeElement)) return true;
              const rootNode = activeElement.getRootNode();
              return rootNode instanceof ShadowRoot && rootNode.host === el;
            })
          : -1;

        /**
         * A roving-focus group keeps `tabIndex=0` on a single member
         * while the others are `-1`. Arrow keys can move focus onto a
         * `tabIndex=-1` member, which `focusableQueryString` excludes,
         * so `findIndex` yields -1 and Tab would wrap to
         * `allFocusable[0]`. Treat focus on any group member as the
         * group's tabbable slot so Tab goes to the next control (e.g.
         * handle → Cancel), not back to the first member.
         */
        if (currentIndex < 0 && activeElement) {
          const rovingHost = getRovingFocusHost(activeElement);
          if (rovingHost && lastOverlay.contains(rovingHost)) {
            const directIndex = allFocusable.indexOf(rovingHost);
            if (directIndex >= 0) {
              currentIndex = directIndex;
            } else {
              const tabbableIndex = getTabbableRovingFocusIndex(allFocusable, lastOverlay);
              if (tabbableIndex >= 0) {
                currentIndex = tabbableIndex;
              }
            }
          }
        }

        ev.preventDefault();

        // Helper to focus an element, handling shadow DOM properly
        const focusElement = (element: HTMLElement) => {
          if (element.shadowRoot) {
            const innerFocusable = getInnerFocusable(element);
            // A host with `tabindex` (e.g. `ion-toggle`) takes focus itself; its inner input is hidden
            if (
              innerFocusable &&
              typeof (element as any).setFocus !== 'function' &&
              !element.hasAttribute('tabindex')
            ) {
              focusVisibleElement(innerFocusable);
              return;
            }
          }
          focusVisibleElement(element);
        };

        let nextIndex: number;
        if (ev.shiftKey) {
          // Shift+Tab: previous element, wrap to last if at first
          if (currentIndex <= 0) {
            nextIndex = allFocusable.length - 1;
          } else {
            nextIndex = currentIndex - 1;
          }
        } else {
          // Tab: next element, wrap to first if at last
          if (currentIndex < 0 || currentIndex >= allFocusable.length - 1) {
            nextIndex = 0;
          } else {
            nextIndex = currentIndex + 1;
          }
        }

        const nextEl = allFocusable[nextIndex];

        const overlayTrap = lastOverlay as OverlayWithRovingFocusState;
        const tabbableRovingIndex = getTabbableRovingFocusIndex(allFocusable, lastOverlay);

        /**
         * The trap list only includes one tabbable member of a roving
         * group (`tabIndex >= 0`), usually the checked/first radio.
         * `focusin` tracks the real last-focused member. Use it whenever
         * Tab would focus that slot (wrap from Cancel, Shift+Tab from
         * handle, etc.).
         */
        let focusTarget = nextEl;
        if (tabbableRovingIndex >= 0 && nextIndex === tabbableRovingIndex) {
          const saved = overlayTrap.trapLastRovingFocus;
          if (saved?.isConnected && lastOverlay.contains(saved) && saved !== nextEl) {
            focusTarget = saved;
          }
        }

        focusElement(focusTarget);
      },
      true
    );

    /**
     * Whether the overlay actually dismisses is checked at press time,
     * since `backdropDismiss` can change while it's open.
     */
    addCloseWatcherCondition(() => getPresentedOverlay(doc, NON_TOAST_OVERLAYS) !== undefined);

    // handle back-button click
    doc.addEventListener('ionBackButton', (ev) => {
      const lastOverlay = getPresentedOverlay(doc);
      if (lastOverlay?.backdropDismiss) {
        (ev as BackButtonEvent).detail.register(OVERLAY_BACK_BUTTON_PRIORITY, () => {
          /**
           * Do not return this promise otherwise
           * the hardware back button utility will
           * be blocked until the overlay dismisses.
           * This is important for a modal with canDismiss.
           * If the application presents a confirmation alert
           * in the "canDismiss" callback, then it will be impossible
           * to use the hardware back button to dismiss the alert
           * dialog because the hardware back button utility
           * is blocked on waiting for the modal to dismiss.
           */
          lastOverlay.dismiss(undefined, BACKDROP);
        });
      }
    });

    /**
     * Handle ESC to close overlay.
     * CloseWatcher also handles pressing the Esc
     * key, so if a browser supports CloseWatcher then
     * this behavior will be handled via the ionBackButton
     * event.
     */
    if (!shouldUseCloseWatcher()) {
      doc.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') {
          const lastOverlay = getPresentedOverlay(doc);
          if (lastOverlay?.backdropDismiss) {
            lastOverlay.dismiss(undefined, BACKDROP);
          }
        }
      });
    }
  }
};

export const dismissOverlay = (
  doc: Document,
  data: any,
  role: string | undefined,
  overlayTag: string,
  id?: string
): Promise<boolean> => {
  const overlay = getPresentedOverlay(doc, overlayTag, id);
  if (!overlay) {
    return Promise.reject('overlay does not exist');
  }
  return overlay.dismiss(data, role);
};

/**
 * Returns a list of all overlays in the DOM even if they are not presented.
 */
export const getOverlays = (doc: Document, selector?: string): HTMLIonOverlayElement[] => {
  if (selector === undefined) {
    selector = 'ion-alert,ion-action-sheet,ion-loading,ion-modal,ion-popover,ion-toast';
  }
  return (Array.from(doc.querySelectorAll(selector)) as HTMLIonOverlayElement[]).filter((c) => c.overlayIndex > 0);
};

/**
 * Returns a list of all presented overlays.
 * Inline overlays can exist in the DOM but not be presented,
 * so there are times when we want to exclude those.
 * @param doc The document to find the element within.
 * @param overlayTag The selector for the overlay, defaults to Ionic overlay components.
 */
const getPresentedOverlays = (doc: Document, overlayTag?: string): HTMLIonOverlayElement[] => {
  return getOverlays(doc, overlayTag).filter((o) => !isOverlayHidden(o));
};

/**
 * Returns a presented overlay element.
 * @param doc The document to find the element within.
 * @param overlayTag The selector for the overlay, defaults to Ionic overlay components.
 * @param id The unique identifier for the overlay instance.
 * @returns The overlay element or `undefined` if no overlay element is found.
 */
export const getPresentedOverlay = (
  doc: Document,
  overlayTag?: string,
  id?: string
): HTMLIonOverlayElement | undefined => {
  const overlays = getPresentedOverlays(doc, overlayTag);
  // If no id is provided, return the last presented overlay
  // Otherwise, return the last overlay with the given id
  return (id === undefined ? overlays : overlays.filter((o: HTMLIonOverlayElement) => o.id === id)).slice(-1)[0];
};

/**
 * The element an app nests its views under. Overlays hide this rather than the
 * whole root, so the overlay itself (a sibling) stays reachable.
 */
const getViewContainer = () => {
  return getAppRoot(document).querySelector('ion-router-outlet, #ion-view-container-root');
};

/**
 * When an overlay is presented, the main
 * focus is the overlay not the page content.
 * We need to remove the page content from the
 * accessibility tree otherwise when
 * users use "read screen from top" gestures with
 * TalkBack and VoiceOver, the screen reader will begin
 * to read the content underneath the overlay.
 *
 * We need a container where all page components
 * exist that is separate from where the overlays
 * are added in the DOM. For most apps, this element
 * is the top most ion-router-outlet. In the event
 * that devs are not using a router,
 * they will need to add the "ion-view-container-root"
 * id to the element that contains all of their views.
 *
 * TODO: If Framework supports having multiple top
 * level router outlets we would need to update this.
 * Example: One outlet for side menu and one outlet
 * for main content.
 */
export const setRootAriaHidden = (hidden = false) => {
  const viewContainer = getViewContainer();

  if (!viewContainer) {
    return;
  }

  if (hidden) {
    viewContainer.setAttribute('aria-hidden', 'true');
  } else {
    viewContainer.removeAttribute('aria-hidden');
  }
};

/**
 * Cleans up root `aria-hidden` and `backdrop-no-scroll` when
 * an overlay is removed from the DOM without going through
 * the `dismiss()` flow (e.g., when a framework unmounts the
 * overlay during a route change). Also releases the
 * CloseWatcher if nothing is left to close.
 *
 * Should be called from an overlay's `disconnectedCallback`
 * when the overlay was still presented at the time of removal.
 */
export const cleanupRootFocusTrapAccessibility = () => {
  if (typeof document === 'undefined') {
    return;
  }

  updateCloseWatcher();

  const remainingOverlays = getPresentedOverlays(document);
  const hasRemainingLocking = remainingOverlays.some((o) => locksAppRoot(o as OverlayWithFocusTrapProps));

  if (!hasRemainingLocking) {
    setRootAriaHidden(false);
    document.body.classList.remove(BACKDROP_NO_SCROLL);
  }
};

/**
 * Applies the root lock itself: `aria-hidden` on the view container, and
 * `backdrop-no-scroll` on the body. Shared by `present()` and the restore
 * below, which have to stay in lockstep.
 */
const applyRootLock = (el: OverlayWithFocusTrapProps) => {
  const viewContainer = getViewContainer();
  // Hiding the container the overlay now sits in would hide the overlay too.
  const containsOverlay = !!viewContainer?.contains(el);
  // With keyboardClose false, focus stays in the page, so the page stays visible.
  const keepsPageFocus = el.keyboardClose === false && !!viewContainer?.contains(document.activeElement);

  if (!containsOverlay && !keepsPageFocus) {
    setRootAriaHidden(true);
  }

  document.body.classList.add(BACKDROP_NO_SCROLL);
};

/**
 * Re-applies the root lock that `cleanupRootFocusTrapAccessibility()` released.
 * Call from `connectedCallback` when the overlay is still presented. Also
 * re-arms the CloseWatcher, which every overlay needs, so that happens
 * before the `locksAppRoot` check.
 *
 * A synchronous move keeps the overlay connected, so the lock survives. A
 * detach with a re-insert in a later task releases it, which is the shape a
 * framework produces when it takes a subtree out and puts it back.
 */
export const restoreRootFocusTrapAccessibility = (overlayEl: HTMLIonOverlayElement) => {
  if (typeof document === 'undefined') {
    return;
  }

  updateCloseWatcher();

  const el = overlayEl as OverlayWithFocusTrapProps;
  if (!locksAppRoot(el)) {
    return;
  }

  applyRootLock(el);
};

export const present = async <OverlayPresentOptions>(
  overlay: OverlayInterface,
  name: keyof IonicConfig,
  iosEnterAnimation: AnimationBuilder,
  mdEnterAnimation: AnimationBuilder,
  ionicEnterAnimation?: AnimationBuilder,
  opts?: OverlayPresentOptions
) => {
  if (overlay.presented) {
    return;
  }

  /**
   * When an overlay that steals focus
   * is dismissed, focus should be returned
   * to the element that was focused
   * prior to the overlay opening. Toast
   * does not steal focus and is excluded
   * from returning focus as a result.
   */
  if (overlay.el.tagName !== 'ION-TOAST') {
    restoreElementFocus(overlay.el, overlay.keyboardClose);
  }

  /**
   * Some apps move inline overlays to a specific container
   * during the willPresent lifecycle (e.g., React portals via
   * onWillPresent). Defer applying aria-hidden/inert to the app
   * root until after willPresent so we can detect where the
   * overlay is finally inserted. If the overlay is inside the
   * view container subtree, skip adding aria-hidden/inert there
   * to avoid disabling the overlay.
   */
  const overlayEl = overlay.el as OverlayWithFocusTrapProps;
  const shouldLockRoot = locksAppRoot(overlayEl);

  overlay.presented = true;
  overlay.willPresent.emit();

  if (shouldLockRoot) {
    applyRootLock(overlayEl);
  }
  overlay.willPresentShorthand?.emit();

  const theme = getIonTheme(overlay);
  const mode = getIonMode(overlay);

  const selectedAnimation =
    mode === 'ios'
      ? iosEnterAnimation
      : theme === 'ionic' && ionicEnterAnimation
      ? ionicEnterAnimation
      : mdEnterAnimation;
  // get the user's animation fn if one was provided
  const animationBuilder = overlay.enterAnimation ? overlay.enterAnimation : config.get(name, selectedAnimation);

  const completed = await overlayAnimation(overlay, animationBuilder, overlay.el, opts);
  if (completed) {
    overlay.didPresent.emit();
    overlay.didPresentShorthand?.emit();
  }

  /**
   * If the focused element is already
   * inside the overlay component then
   * focus should not be moved from that
   * to the overlay container.
   */
  if (overlay.keyboardClose && (document.activeElement === null || !overlay.el.contains(document.activeElement))) {
    /**
     * Some overlays (e.g. modal) put the dialog role and accessible label
     * on the `.ion-overlay-wrapper` instead of the host. Screen readers
     * need focus on the element with `role="dialog"` to properly announce
     * and navigate the dialog.
     *
     * We only target wrappers with `tabindex`, since `role="dialog"` alone
     * does not make an element focusable. If no focusable dialog wrapper
     * exists (e.g. picker-legacy), we fall back to the host.
     */
    const overlayWrapper = getElementRoot(overlay.el).querySelector<HTMLElement>('[role="dialog"][tabindex]');
    const focusTarget = overlayWrapper ?? overlay.el;
    /**
     * `preventScroll` keeps this a pure focus move so the viewport does not
     * jump when the wrapper is partially off-screen (e.g. a sheet modal).
     * Guard the options call so an older engine that mishandles it can never
     * reject present(); we fall back to a plain focus() in that case.
     */
    try {
      focusTarget.focus({ preventScroll: true });
    } catch {
      focusTarget.focus();
    }
  }

  /**
   * If this overlay was previously dismissed without being
   * the topmost one (such as by manually calling dismiss()),
   * it would still have aria-hidden on being presented again.
   * Removing it here ensures the overlay is visible to screen
   * readers.
   *
   * If this overlay was being presented, then it was hidden
   * from screen readers during the animation. Now that the
   * animation is complete, we can reveal the overlay to
   * screen readers.
   */
  overlay.el.removeAttribute('aria-hidden');
  overlay.el.removeAttribute('inert');
};

/**
 * When an overlay component is dismissed,
 * focus should be returned to the element
 * that presented the overlay. Otherwise
 * focus will be set on the body which
 * means that people using screen readers
 * or tabbing will need to re-navigate
 * to where they were before they
 * opened the overlay.
 */
const restoreElementFocus = async (overlayEl: any, keyboardClose?: boolean) => {
  let previousElement = document.activeElement as HTMLElement | null;
  if (!previousElement) {
    return;
  }

  /**
   * Blur the active element to prevent a11y warnings, unless the overlay
   * opted out of closing the keyboard, since blurring would close it.
   */
  if (keyboardClose !== false) {
    previousElement.blur();
  }

  if (previousElement.shadowRoot) {
    // If there are no inner focusable elements, just focus the host element.
    previousElement = getInnerFocusable(previousElement) || previousElement;
  }

  await overlayEl.onDidDismiss();

  /**
   * After onDidDismiss, the overlay loses focus
   * because it is removed from the document
   *
   * > An element will also lose focus [...]
   * > if the element is removed from the document)
   *
   * https://developer.mozilla.org/en-US/docs/Web/API/Element/blur_event
   *
   * Additionally, `document.activeElement` returns:
   *
   * > The Element which currently has focus,
   * > `<body>` or null if there is
   * > no focused element.
   *
   * https://developer.mozilla.org/en-US/docs/Web/API/Document/activeElement#value
   *
   * However, if the user has already focused
   * an element sometime between onWillDismiss
   * and onDidDismiss (for example, focusing a
   * text box after tapping a button in an
   * action sheet) then don't restore focus to
   * previous element
   */
  if (document.activeElement === null || document.activeElement === document.body) {
    previousElement.focus();
  }
};

export const dismiss = async <OverlayDismissOptions>(
  overlay: OverlayInterface,
  data: any | undefined,
  role: string | undefined,
  name: keyof IonicConfig,
  iosLeaveAnimation: AnimationBuilder,
  mdLeaveAnimation: AnimationBuilder,
  opts?: OverlayDismissOptions
): Promise<boolean> => {
  if (!overlay.presented) {
    return false;
  }

  const presentedOverlays = doc !== undefined ? getPresentedOverlays(doc) : [];

  /**
   * For accessibility, toasts lack focus traps and don't receive
   * `aria-hidden` on the root element when presented.
   *
   * Overlays that opt into focus trapping set `aria-hidden`
   * on the root element to keep keyboard focus and pointer
   * events inside the overlay. We must remove `aria-hidden`
   * from the root element when the last focus-trapping overlay
   * is dismissed.
   */
  const overlaysLockingRoot = presentedOverlays.filter((o) => locksAppRoot(o as OverlayWithFocusTrapProps));
  const overlayEl = overlay.el as OverlayWithFocusTrapProps;
  const locksRoot = locksAppRoot(overlayEl);

  /**
   * If this is the last visible overlay that is trapping focus
   * then we want to re-add the root to the accessibility tree.
   */
  const lastOverlayTrappingFocus =
    locksRoot && overlaysLockingRoot.length === 1 && overlaysLockingRoot[0].id === overlayEl.id;

  if (lastOverlayTrappingFocus) {
    setRootAriaHidden(false);
    document.body.classList.remove(BACKDROP_NO_SCROLL);
  }

  overlay.presented = false;

  try {
    // Overlay contents should not be clickable during dismiss
    overlay.el.style.setProperty('pointer-events', 'none');
    overlay.willDismiss.emit({ data, role });
    overlay.willDismissShorthand?.emit({ data, role });

    const mode = getIonMode(overlay);
    const animationBuilder = overlay.leaveAnimation
      ? overlay.leaveAnimation
      : config.get(name, mode === 'ios' ? iosLeaveAnimation : mdLeaveAnimation);

    // If dismissed via gesture, no need to play leaving animation again
    if (role !== GESTURE) {
      await overlayAnimation(overlay, animationBuilder, overlay.el, opts);
    }

    overlay.didDismiss.emit({ data, role });
    overlay.didDismissShorthand?.emit({ data, role });

    // Get a reference to all animations currently assigned to this overlay
    // Then tear them down to return the overlay to its initial visual state
    const animations = activeAnimations.get(overlay) || [];

    animations.forEach((ani) => ani.destroy());

    activeAnimations.delete(overlay);

    /**
     * Make overlay hidden again in case it is being reused.
     * We can safely remove pointer-events: none as
     * overlay-hidden will set display: none.
     */
    overlay.el.classList.add('overlay-hidden');
    overlay.el.style.removeProperty('pointer-events');

    /**
     * Clear any focus trapping references
     * when the overlay is dismissed.
     */
    if (overlay.el.lastFocus !== undefined) {
      overlay.el.lastFocus = undefined;
    }
  } catch (err) {
    printIonError(`[${overlay.el.tagName.toLowerCase()}] - `, err);
  }

  overlay.el.remove();

  /**
   * Release the back button if nothing
   * else is left to close.
   */
  updateCloseWatcher();

  return true;
};

const getAppRoot = (doc: Document) => {
  const appRootSelector = config.get('appRootSelector', 'ion-app');
  return doc.querySelector(appRootSelector) || doc.body;
};

const overlayAnimation = async (
  overlay: OverlayInterface,
  animationBuilder: AnimationBuilder,
  baseEl: any,
  opts: any
): Promise<boolean> => {
  // Make overlay visible in case it's hidden
  baseEl.classList.remove('overlay-hidden');

  /**
   * Removing `overlay-hidden` makes the overlay count
   * as presented, so back can dismiss it while it
   * animates in.
   */
  updateCloseWatcher();

  const aniRoot = overlay.el;
  const animation = animationBuilder(aniRoot, opts);

  if (!overlay.animated || !config.getBoolean('animated', true)) {
    animation.duration(0);
  }

  if (overlay.keyboardClose) {
    animation.beforeAddWrite(() => {
      const activeElement = baseEl.ownerDocument!.activeElement as HTMLElement;
      if (activeElement?.matches('input,ion-input, ion-textarea')) {
        activeElement.blur();
      }
    });
  }

  const activeAni = activeAnimations.get(overlay) || [];
  activeAnimations.set(overlay, [...activeAni, animation]);

  await animation.play();

  return true;
};

export const eventMethod = <T>(element: HTMLElement, eventName: string): Promise<T> => {
  let resolve: (detail: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  onceEvent(element, eventName, (event: any) => {
    resolve(event.detail);
  });
  return promise;
};

export const onceEvent = (element: HTMLElement, eventName: string, callback: (ev: Event) => void) => {
  const handler = (ev: Event) => {
    removeEventListener(element, eventName, handler);
    callback(ev);
  };
  addEventListener(element, eventName, handler);
};

export const isCancel = (role: string | undefined): boolean => {
  return role === 'cancel' || role === BACKDROP;
};

const defaultGate = (h: any) => h();

/**
 * Calls a developer provided method while avoiding
 * Angular Zones. Since the handler is provided by
 * the developer, we should throw any errors
 * received so that developer-provided bug
 * tracking software can log it.
 */
export const safeCall = (handler: any, arg?: any) => {
  if (typeof handler === 'function') {
    const jmp = config.get('_zoneGate', defaultGate);
    return jmp(() => {
      try {
        return handler(arg);
      } catch (e) {
        throw e;
      }
    });
  }
  return undefined;
};

/**
 * `--width` and `--height` values that leave an overlay spanning the viewport
 * on that axis, so it reaches both edges. An empty value means the property
 * was never overridden.
 */
const FULLSCREEN_SIZES = ['', '100%', '100vw', '100vh', '100dvw', '100dvh', '100svw', '100svh'];

/**
 * `--width` and `--height` values that size an overlay to its content, leaving
 * the rendered size dependent on the content and on `--max-width` or
 * `--max-height`.
 */
const CONTENT_SIZES = ['auto', 'fit-content', 'min-content', 'max-content'];

type OverlaySizeType = 'fullscreen' | 'content' | 'definite';

/**
 * How an overlay's `--width` or `--height` determines its used size:
 *
 * `fullscreen` spans the viewport on that axis. `content` depends on the
 * overlay's content, so its used size is not known until layout. `definite`
 * resolves independently of the overlay's content size.
 *
 * Values are lowercased because CSS keywords are case-insensitive, while a
 * custom property preserves the case in which it was authored. Content values
 * are matched as a suffix so vendor-prefixed values such as `-moz-fit-content`
 * are recognized.
 */
export const getOverlaySizeType = (size: string): OverlaySizeType => {
  const value = size.trim().toLowerCase();

  if (FULLSCREEN_SIZES.includes(value)) {
    return 'fullscreen';
  }

  if (CONTENT_SIZES.some((keyword) => value.endsWith(keyword))) {
    return 'content';
  }

  return 'definite';
};

export const BACKDROP = 'backdrop';
export const GESTURE = 'gesture';
export const OVERLAY_GESTURE_PRIORITY = 39;

/**
 * Creates a delegate controller.
 *
 * Requires that the component has the following properties:
 * - `el: HTMLElement`
 * - `hasController: boolean`
 * - `delegate?: FrameworkDelegate`
 *
 * @param ref The component class instance.
 */
export const createDelegateController = (ref: {
  el: HTMLElement;
  hasController: boolean;
  delegate?: FrameworkDelegate;
}) => {
  let inline = false;
  let workingDelegate: FrameworkDelegate | undefined;

  const coreDelegate: FrameworkDelegate = CoreDelegate();

  /**
   * Determines whether or not an overlay is being used
   * inline or via a controller/JS and returns the correct delegate.
   * By default, subsequent calls to getDelegate will use
   * a cached version of the delegate.
   * This is useful for calling dismiss after present,
   * so that the correct delegate is given.
   * @param force `true` to force the non-cached version of the delegate.
   * @returns The delegate to use and whether or not the overlay is inline.
   */
  const getDelegate = (force = false) => {
    if (workingDelegate && !force) {
      return {
        delegate: workingDelegate,
        inline,
      };
    }
    const { el, hasController, delegate } = ref;
    /**
     * If using overlay inline
     * we potentially need to use the coreDelegate
     * so that this works in vanilla JS apps.
     * If a developer has presented this component
     * via a controller, then we can assume
     * the component is already in the
     * correct place.
     */
    const parentEl = el.parentNode as HTMLElement | null;
    inline = parentEl !== null && !hasController;
    workingDelegate = inline ? delegate || coreDelegate : delegate;

    return { inline, delegate: workingDelegate };
  };

  /**
   * Attaches a component in the DOM. Teleports the component
   * to the root of the app.
   * @param component The component to optionally construct and append to the element.
   */
  const attachViewToDom = async (component?: any) => {
    const { delegate } = getDelegate(true);
    if (delegate) {
      return await delegate.attachViewToDom(ref.el, component);
    }
    const { hasController } = ref;
    if (hasController && component !== undefined) {
      throw new Error('framework delegate is missing');
    }
    return null;
  };

  /**
   * Moves a component back to its original location in the DOM.
   */
  const removeViewFromDom = () => {
    const { delegate } = getDelegate();
    if (delegate && ref.el !== undefined) {
      delegate.removeViewFromDom(ref.el.parentElement, ref.el);
    }
  };

  return {
    attachViewToDom,
    removeViewFromDom,
  };
};

/**
 * Constructs a trigger interaction for an overlay.
 * Presents an overlay when the trigger is clicked.
 *
 * Usage:
 * ```ts
 * triggerController = createTriggerController();
 * triggerController.addClickListener(el, trigger);
 * ```
 */
export const createTriggerController = () => {
  let destroyTriggerInteraction: (() => void) | undefined;

  /**
   * Removes the click listener from the trigger element.
   */
  const removeClickListener = (): void => {
    if (destroyTriggerInteraction) {
      destroyTriggerInteraction();
      destroyTriggerInteraction = undefined;
    }
  };

  /**
   * Adds a click listener to the trigger element.
   * Presents the overlay when the trigger is clicked.
   * @param el The overlay element.
   * @param trigger The ID of the element to add a click listener to.
   */
  const addClickListener = (el: HTMLIonOverlayElement, trigger: string): void => {
    removeClickListener();

    const triggerEl = trigger !== undefined ? document.getElementById(trigger) : null;
    if (!triggerEl) {
      printIonWarning(
        `[${el.tagName.toLowerCase()}] - A trigger element with the ID "${trigger}" was not found in the DOM. The trigger element must be in the DOM when the "trigger" property is set on an overlay component.`,
        el
      );
      return;
    }

    const configureTriggerInteraction = (targetEl: HTMLElement, overlayEl: HTMLIonOverlayElement) => {
      const openOverlay = () => {
        overlayEl.present();
      };
      targetEl.addEventListener('click', openOverlay);

      return () => {
        targetEl.removeEventListener('click', openOverlay);
      };
    };

    destroyTriggerInteraction = configureTriggerInteraction(triggerEl, el);
  };

  return {
    addClickListener,
    removeClickListener,
  };
};

/**
 * Tracks which cancel button was pressed. Alert and toast render every
 * cancel button they are given, and the cancel handler runs after the
 * dismiss starts, so the pressed button must be stored to run its handler
 * instead of the first cancel button's.
 */
export const createCancelButtonController = <T extends { role?: string }>() => {
  let pressedButton: T | undefined;

  /**
   * Stores the pressed cancel button. Call it before dismissing the overlay.
   */
  const setPressedButton = (button: T): void => {
    pressedButton = button;
  };

  /**
   * Returns the pressed cancel button and clears it. When no button was
   * pressed, such as on a backdrop tap or a dismiss() call with the cancel
   * role, it returns the first cancel button.
   */
  const getCancelButton = (buttons: T[]): T | undefined => {
    const button = pressedButton ?? buttons.find((b) => b.role === 'cancel');
    pressedButton = undefined;
    return button;
  };

  return {
    setPressedButton,
    getCancelButton,
  };
};

export const FOCUS_TRAP_DISABLE_CLASS = 'ion-disable-focus-trap';
