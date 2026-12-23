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
 * Controls matched by `focusableQueryString` are preferred; a link is
 * only the fallback.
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
 * Returns the element that takes focus for `el`, or `null` if it has none.
 * A host in the tab order is the tab stop itself, e.g. `ion-checkbox`,
 * whose native input is hidden. Any other shadow host, including an
 * overlay host with `tabindex="-1"`, is focused through the element in
 * its shadow root.
 */
const getFocusTarget = (el: HTMLElement): HTMLElement | null => {
  if (!el.shadowRoot || el.matches('[tabindex]:not([tabindex^="-"])')) {
    return el;
  }

  return getInnerFocusable(el);
};

/**
 * Returns the element to focus for `host`, or `host` itself when
 * nothing in its shadow root can take focus.
 */
export const getElementToFocus = (host: HTMLElement): HTMLElement => {
  return getFocusTarget(host) ?? host;
};

/**
 * Whether an element matched by `focusableQueryString` can take focus.
 * `.ion-focusable` only marks where the focus indicator is drawn: an
 * `ion-item` wrapping a single control carries it on the control's behalf,
 * but has no `tabindex` and nothing focusable in its shadow root, so it
 * must not become a tab stop.
 */
export const canReceiveFocus = (el: HTMLElement): boolean => {
  return getFocusTarget(el) !== null;
};

/**
 * Whether an element matched by `focusableQueryString` can take focus and
 * is rendered. The contents of a closed inline modal or a collapsed
 * accordion are skipped because they cannot take focus.
 * Browsers without `checkVisibility()` keep every match.
 */
const isFocusableAndRendered = (el: HTMLElement): boolean => canReceiveFocus(el) && (el.checkVisibility?.() ?? true);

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
  const inputs = Array.from(ref.querySelectorAll<HTMLElement>(focusableQueryString));
  const firstInput = inputs.find(isFocusableAndRendered) ?? null;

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
  const inputs = Array.from(ref.querySelectorAll<HTMLElement>(focusableQueryString));
  const lastInput = inputs.reverse().find(isFocusableAndRendered) ?? null;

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
  const elementToFocus = hostToFocus ? getElementToFocus(hostToFocus) : null;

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
