import { Build } from '@stencil/core';

const collapseWhitespace = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

/**
 * Returns `true` if the element is hidden with `display: none`, the `hidden`
 * attribute or `aria-hidden="true"`. `visibility` is not checked because
 * components hide themselves with it until they load, which their children
 * inherit.
 */
const isHidden = (element: HTMLElement) => {
  if (element.hidden === true || element.getAttribute('aria-hidden') === 'true') {
    return true;
  }

  const style = typeof getComputedStyle === 'function' ? getComputedStyle(element) : undefined;
  return style?.display === 'none';
};

/**
 * Returns the text of an element that is not hidden, with its whitespace
 * collapsed. Hidden elements are left out, matching how the text would name
 * a control.
 */
export const getVisibleText = (el: Element | null): string => {
  if (el === null) {
    return '';
  }

  const parts: string[] = [];

  const collect = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push(node.textContent ?? '');
      return;
    }

    if (node.nodeType !== Node.ELEMENT_NODE || isHidden(node as HTMLElement)) {
      return;
    }

    node.childNodes.forEach(collect);
  };

  collect(el);

  return collapseWhitespace(parts.join(''));
};

/**
 * Returns the text an element contributes when it is referenced by
 * `aria-labelledby` or `aria-describedby`. An element with an `aria-label`
 * contributes that label. A referenced element that is hidden still
 * contributes all of its text, while hidden content inside a visible
 * element is left out.
 */
const getReferencedElementText = (element: HTMLElement) => {
  const ariaLabel = collapseWhitespace(element.getAttribute('aria-label'));
  if (ariaLabel !== '') {
    return ariaLabel;
  }

  return isHidden(element) ? collapseWhitespace(element.textContent) : getVisibleText(element);
};

/**
 * A form control that renders its native control in a shadow root inherits
 * `aria-labelledby` and `aria-describedby` from its host. The IDs in those
 * attributes refer to elements in the host's tree, which an ID reference
 * from inside the shadow root cannot reach. This controller resolves the IDs
 * from the host's tree so the component can render the referenced text
 * inside its shadow root, and re-renders the component when that text
 * changes.
 *
 * @internal
 * @param getHost Returns the host element of the form control.
 * @param onChange Called when the content of a referenced element changes.
 */
export const createAriaReferenceController = (
  getHost: () => HTMLElement,
  onChange: () => void
): AriaReferenceController => {
  let observer: MutationObserver | undefined;
  let observedElements: HTMLElement[] = [];

  const getElements = (ids: string | undefined): HTMLElement[] => {
    if (ids === undefined || ids.trim() === '') {
      return [];
    }

    /**
     * A disconnected host is its own root node, which has no
     * `getElementById`.
     */
    const root = getHost().getRootNode() as Partial<Document | ShadowRoot>;
    if (typeof root.getElementById !== 'function') {
      return [];
    }

    return ids
      .trim()
      .split(/\s+/)
      .map((id) => root.getElementById!(id))
      .filter((element): element is HTMLElement => element !== null);
  };

  const getText = (ids: string | undefined) =>
    getElements(ids)
      .map(getReferencedElementText)
      .filter((text) => text !== '')
      .join(' ');

  const observe = (idLists: (string | undefined)[]) => {
    if (!Build.isBrowser || typeof MutationObserver === 'undefined') {
      return;
    }

    const elements = idLists.flatMap(getElements);
    const isUnchanged =
      elements.length === observedElements.length &&
      elements.every((element, index) => element === observedElements[index]);

    if (isUnchanged) {
      return;
    }

    observer?.disconnect();
    observedElements = elements;

    if (elements.length === 0) {
      return;
    }

    if (observer === undefined) {
      observer = new MutationObserver(onChange);
    }

    for (const element of elements) {
      observer.observe(element, { childList: true, subtree: true, characterData: true, attributes: true });
    }
  };

  const destroy = () => {
    observer?.disconnect();
    observer = undefined;
    observedElements = [];
  };

  return { getText, observe, destroy };
};

export type AriaReferenceController = {
  /**
   * Returns the combined text of the elements referenced by a space
   * separated list of IDs.
   */
  getText: (ids: string | undefined) => string;
  /**
   * Watches the elements referenced by each list of IDs for content changes.
   * Call after every render so newly referenced elements are watched.
   */
  observe: (idLists: (string | undefined)[]) => void;
  destroy: () => void;
};
