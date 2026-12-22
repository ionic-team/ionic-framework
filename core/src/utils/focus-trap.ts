import { focusVisibleElement } from '@utils/helpers';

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
  '[tabindex]:not([tabindex^="-"]):not([hidden]):not([disabled]), input:not([type=hidden]):not([tabindex^="-"]):not([hidden]):not([disabled]), textarea:not([tabindex^="-"]):not([hidden]):not([disabled]), button:not([tabindex^="-"]):not([hidden]):not([disabled]), select:not([tabindex^="-"]):not([hidden]):not([disabled]), ion-checkbox:not([tabindex^="-"]):not([hidden]):not([disabled]), ion-radio:not([tabindex^="-"]):not([hidden]):not([disabled]), .ion-focusable:not([tabindex^="-"]):not([hidden]):not([disabled]), .ion-focusable[disabled="false"]:not([tabindex^="-"]):not([hidden])';

/**
 * Selects a link inside a shadow root. A host that renders only a link
 * (e.g. `ion-button` or `ion-item` with `href`) is focused through it.
 */
const innerLinkQueryString = 'a[href]:not([tabindex^="-"]):not([hidden])';

/**
 * Returns the element in a host's shadow root that takes focus for the
 * host, or `null` if the host has no shadow root or nothing focusable in it.
 * A link is only used when nothing matches `focusableQueryString`, since a
 * host can render a hidden link before its real focus target (e.g. a
 * collapsed `ion-breadcrumb` with `href` and its collapsed indicator).
 */
export const getInnerFocusable = (host: HTMLElement): HTMLElement | null => {
  const shadowRoot = host.shadowRoot;
  if (!shadowRoot) {
    return null;
  }

  return (
    shadowRoot.querySelector<HTMLElement>(focusableQueryString) ??
    shadowRoot.querySelector<HTMLElement>(innerLinkQueryString)
  );
};

/**
 * Whether an element matched by `focusableQueryString` can take focus.
 * `.ion-focusable` only marks where the focus indicator is drawn: an
 * `ion-item` wrapping a single control carries it on the control's behalf,
 * but has no `tabindex` and nothing focusable in its shadow root, so it
 * must not become a tab stop. Only shadow hosts without a `tabindex` are
 * checked; every other match is kept.
 */
export const canReceiveFocus = (el: HTMLElement): boolean => {
  if (!el.shadowRoot || el.hasAttribute('tabindex')) {
    return true;
  }

  return getInnerFocusable(el) !== null;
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
 */
export const focusLastDescendant = <R extends HTMLElement, T extends HTMLElement>(ref: R, fallbackElement?: T) => {
  const inputs = getFocusableDescendants(ref);
  const lastInput = inputs.length > 0 ? inputs[inputs.length - 1] : null;

  focusElementInContext(lastInput, fallbackElement ?? ref);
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
 */
const focusElementInContext = <T extends HTMLElement>(
  hostToFocus: HTMLElement | null | undefined,
  fallbackElement: T
) => {
  let elementToFocus = hostToFocus;

  /**
   * A host with its own `tabindex` is the tab stop itself, e.g. `ion-checkbox`,
   * whose native input is hidden. Otherwise focus the element in its shadow
   * root, or the host if it has none.
   */
  if (hostToFocus?.shadowRoot && !hostToFocus.hasAttribute('tabindex')) {
    elementToFocus = getInnerFocusable(hostToFocus) || hostToFocus;
  }

  if (elementToFocus) {
    const radioGroup = elementToFocus.closest('ion-radio-group');

    if (radioGroup) {
      radioGroup.setFocus();
    } else {
      focusVisibleElement(elementToFocus);
    }
  } else {
    // Focus fallback element instead of letting focus escape
    fallbackElement.focus();
  }
};
