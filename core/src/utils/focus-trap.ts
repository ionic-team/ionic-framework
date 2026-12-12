import { focusRedirectedElement } from '@utils/helpers';

/**
 * This query string selects elements that
 * are eligible to receive focus. We select
 * interactive elements that meet the following
 * criteria:
 * 1. Element does not have a negative tabindex
 * 2. Element does not have `hidden`
 * 3. Element does not have `disabled` for non-Ionic components.
 * 4. Element does not have `disabled` or `disabled="true"` for Ionic components.
 * Note: We need this distinction because `disabled="false"` is
 * valid usage for the disabled property on ion-button.
 */
export const focusableQueryString =
  '[tabindex]:not([tabindex^="-"]):not([hidden]):not([disabled]), input:not([type=hidden]):not([tabindex^="-"]):not([hidden]):not([disabled]), textarea:not([tabindex^="-"]):not([hidden]):not([disabled]), button:not([tabindex^="-"]):not([hidden]):not([disabled]), select:not([tabindex^="-"]):not([hidden]):not([disabled]), ion-checkbox:not([tabindex^="-"]):not([hidden]):not([disabled]), ion-radio:not([tabindex^="-"]):not([hidden]):not([disabled]), ion-textarea:not([tabindex^="-"]):not([hidden]):not([disabled]), .ion-focusable:not([tabindex^="-"]):not([hidden]):not([disabled]), .ion-focusable[disabled="false"]:not([tabindex^="-"]):not([hidden])';

/**
 * Whether an element matched by `focusableQueryString` can take focus.
 * `.ion-focusable` only marks where the focus indicator is drawn: an
 * `ion-item` wrapping a single control carries it on the control's behalf,
 * but has no `tabindex` and nothing focusable in its shadow root, so it
 * must not become a tab stop. Only shadow hosts without a `tabindex` are
 * checked; every other match is kept.
 */
export const canReceiveFocus = (el: HTMLElement): boolean => {
  const shadowRoot = el.shadowRoot;
  if (!shadowRoot || el.hasAttribute('tabindex')) {
    return true;
  }

  /**
   * `a[href]` is not in `focusableQueryString`, so add it here to keep hosts
   * that render only a link (e.g. `ion-button` with `href`) in the list, so
   * Tab from a focused link finds its place. Moving focus into such a host
   * with Tab is a separate, known gap.
   */
  return shadowRoot.querySelector(`${focusableQueryString}, a[href]:not([tabindex^="-"]):not([hidden])`) !== null;
};

/**
 * Returns the descendants of `ref` that can receive focus, in document order.
 */
const getFocusableDescendants = (ref: Element): HTMLElement[] => {
  return Array.from(ref.querySelectorAll<HTMLElement>(focusableQueryString)).filter(canReceiveFocus);
};

/**
 * Focuses the first descendant in a context
 * that can receive focus. If none exists,
 * a fallback element will be focused.
 * This fallback is typically an ancestor
 * container such as a menu or overlay so focus does not
 * leave the container we are trying to trap focus in.
 *
 * If no fallback is specified then we focus the container itself.
 */
export const focusFirstDescendant = <R extends HTMLElement, T extends HTMLElement>(ref: R, fallbackElement?: T) => {
  const firstInput = getFocusableDescendants(ref)[0] ?? null;

  focusElementInContext(firstInput, fallbackElement ?? ref);
};

/**
 * Focuses the last descendant in a context
 * that can receive focus. If none exists,
 * a fallback element will be focused.
 * This fallback is typically an ancestor
 * container such as a menu or overlay so focus does not
 * leave the container we are trying to trap focus in.
 *
 * If no fallback is specified then we focus the container itself.
 *
 * Returns `false` if focus went to the fallback or the descendant did not
 * take it.
 */
export const focusLastDescendant = <R extends HTMLElement, T extends HTMLElement>(
  ref: R,
  fallbackElement?: T
): boolean => {
  const inputs = getFocusableDescendants(ref);
  const lastInput = inputs.length > 0 ? inputs[inputs.length - 1] : null;

  return focusElementInContext(lastInput, fallbackElement ?? ref);
};

/**
 * Focuses a particular element in a context. If the element
 * doesn't have anything focusable associated with it then
 * a fallback element will be focused.
 *
 * This fallback is typically an ancestor
 * container such as a menu or overlay so focus does not
 * leave the container we are trying to trap focus in.
 * This should be used instead of the focus() method
 * on most elements because the focusable element
 * may not be the host element.
 *
 * For example, if an ion-button should be focused
 * then we should actually focus the native <button>
 * element inside of ion-button's shadow root, not
 * the host element itself.
 *
 * Returns `true` if the element took focus, and `false` if it did
 * not or the fallback was focused instead.
 */
const focusElementInContext = <T extends HTMLElement>(
  hostToFocus: HTMLElement | null | undefined,
  fallbackElement: T
): boolean => {
  let elementToFocus = hostToFocus;

  const shadowRoot = hostToFocus?.shadowRoot;
  if (shadowRoot) {
    // If there are no inner focusable elements, just focus the host element.
    const innerFocusable = shadowRoot.querySelector<HTMLElement>(focusableQueryString);

    // If the host has a setFocus() method, use it to delegate focus properly.
    // This is needed for shadow DOM components like ion-textarea that override
    // focus() to delegate to their inner native elements.
    const hasSetFocus = typeof (hostToFocus as any).setFocus === 'function';
    if (innerFocusable && hasSetFocus) {
      // Keep the host element so we can call setFocus() on it
      elementToFocus = hostToFocus;
    } else {
      elementToFocus = innerFocusable || hostToFocus;
    }
  }

  if (elementToFocus) {
    const radioGroup = elementToFocus.closest('ion-radio-group');

    if (radioGroup) {
      // setFocus() may resolve after this returns, so treat it as focused.
      radioGroup.setFocus();
      return true;
    }

    focusRedirectedElement(elementToFocus);
    return (elementToFocus.getRootNode() as Document | ShadowRoot).activeElement === elementToFocus;
  }

  // Focus fallback element instead of letting focus escape
  fallbackElement.focus();
  return false;
};
