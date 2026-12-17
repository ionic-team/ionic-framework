import { Build, h } from '@stencil/core';
import type { Attributes } from '@utils/helpers';
import { raf } from '@utils/helpers';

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
 * collapsed. Hidden elements are left out and an element with an
 * `aria-label` contributes that label in place of its content, matching how
 * the text would name a control.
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

    const ariaLabel = collapseWhitespace((node as HTMLElement).getAttribute('aria-label'));
    if (ariaLabel !== '') {
      parts.push(ariaLabel);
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
 * from the host's tree, renders the referenced text in hidden elements
 * inside the shadow root, and gives the native control the attributes that
 * point at them. The component re-renders when the referenced text changes.
 *
 * @internal
 * @param getHost Returns the host element of the form control.
 * @param idPrefix A prefix that is unique to the component, used for the IDs
 * of the rendered elements.
 * @param onChange Re-renders the component.
 */
export const createAriaReferenceController = (
  getHost: () => HTMLElement,
  idPrefix: string,
  onChange: () => void
): AriaReferenceController => {
  const labelId = `${idPrefix}-labelledby`;
  const descriptionId = `${idPrefix}-describedby`;
  let labelledByIds: string | undefined;
  let describedByIds: string | undefined;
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

  const inheritAttributes = (attributes: Attributes) => {
    const { 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, ...rest } = attributes;
    labelledByIds = labelledBy;
    describedByIds = describedBy;
    return rest;
  };

  const loaded = () => {
    /**
     * Elements referenced by `aria-labelledby` or `aria-describedby` may be
     * added to the page after the component loads. The component renders
     * again on the next frame so it picks them up.
     */
    if (labelledByIds !== undefined || describedByIds !== undefined) {
      raf(onChange);
    }
  };

  const getAttributes = (fallbackDescribedBy?: string) => ({
    'aria-labelledby': getText(labelledByIds) !== '' ? labelId : undefined,
    'aria-describedby': getText(describedByIds) !== '' ? descriptionId : fallbackDescribedBy,
  });

  const render = () => {
    const labelText = getText(labelledByIds);
    const descriptionText = getText(describedByIds);

    /**
     * The elements are hidden, since hidden elements still provide their
     * text when referenced by ID.
     */
    return [
      labelText !== '' && (
        <span id={labelId} hidden>
          {labelText}
        </span>
      ),
      descriptionText !== '' && (
        <span id={descriptionId} hidden>
          {descriptionText}
        </span>
      ),
    ];
  };

  const observe = () => {
    if (!Build.isBrowser || typeof MutationObserver === 'undefined') {
      return;
    }

    const elements = [...getElements(labelledByIds), ...getElements(describedByIds)];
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

  return { inheritAttributes, loaded, getAttributes, render, observe, destroy };
};

export type AriaReferenceController = {
  /**
   * Takes the attributes inherited from the host and returns them without
   * `aria-labelledby` and `aria-describedby`, which the controller keeps.
   * Call in `componentWillLoad`.
   */
  inheritAttributes: (attributes: Attributes) => Attributes;
  /**
   * Re-renders the component on the next frame when the host references
   * other elements. Call in `componentDidLoad`.
   */
  loaded: () => void;
  /**
   * Returns the `aria-labelledby` and `aria-describedby` for the native
   * control. They point at the rendered text when the referenced elements
   * have any. Otherwise `aria-labelledby` is left unset and
   * `aria-describedby` falls back to the given ID.
   */
  getAttributes: (fallbackDescribedBy?: string) => {
    'aria-labelledby'?: string;
    'aria-describedby'?: string;
  };
  /**
   * Renders the referenced text in hidden elements for the native control
   * to reference. Render it inside the shadow root.
   */
  render: () => any;
  /**
   * Watches the referenced elements for content changes. Call in
   * `componentDidRender` so newly referenced elements are watched.
   */
  observe: () => void;
  destroy: () => void;
};
