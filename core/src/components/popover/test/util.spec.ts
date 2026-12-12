import {
  isTriggerElement,
  getIndexOfItem,
  getNextItem,
  getPrevItem,
  getElementCSSZoom,
  getPopoverDimensions,
  getArrowDimensions,
  calculateWindowAdjustment,
} from '../utils';

describe('getElementCSSZoom', () => {
  it('should return 1 when no element is provided', () => {
    expect(getElementCSSZoom(null)).toEqual(1);
  });

  it('should use currentCSSZoom when available', () => {
    const el = document.createElement('div');
    Object.defineProperty(el, 'currentCSSZoom', { value: 1.5, configurable: true });

    expect(getElementCSSZoom(el)).toEqual(1.5);
  });

  it('should fall back to the ratio between the client rect and offsetWidth', () => {
    const el = document.createElement('div');
    // No currentCSSZoom support in this environment.
    el.getBoundingClientRect = () => ({ width: 300, height: 0, top: 0, left: 0, bottom: 0, right: 0 } as DOMRect);
    Object.defineProperty(el, 'offsetWidth', { value: 200, configurable: true });

    expect(getElementCSSZoom(el)).toEqual(1.5);
  });

  it('should treat sub-pixel rounding in the fallback as no zoom', () => {
    const el = document.createElement('div');
    // offsetWidth is rounded to an integer, the bounding rect is not.
    el.getBoundingClientRect = () => ({ width: 250.4, height: 0, top: 0, left: 0, bottom: 0, right: 0 } as DOMRect);
    Object.defineProperty(el, 'offsetWidth', { value: 250, configurable: true });

    expect(getElementCSSZoom(el)).toEqual(1);
  });

  it('should return 1 when the fallback measurements are unavailable', () => {
    const el = document.createElement('div');
    el.getBoundingClientRect = () => ({ width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0 } as DOMRect);
    Object.defineProperty(el, 'offsetWidth', { value: 0, configurable: true });

    expect(getElementCSSZoom(el)).toEqual(1);
  });
});

describe('getPopoverDimensions', () => {
  it('should normalize the content dimensions by the zoom factor', () => {
    const contentEl = document.createElement('div');
    contentEl.getBoundingClientRect = () =>
      ({ width: 300, height: 450, top: 0, left: 0, bottom: 0, right: 0 } as DOMRect);

    const { contentWidth, contentHeight } = getPopoverDimensions('auto', contentEl, undefined, 1.5);

    expect(contentWidth).toEqual(200);
    expect(contentHeight).toEqual(300);
  });

  it('should normalize the trigger width by the zoom factor when size is cover', () => {
    const contentEl = document.createElement('div');
    contentEl.getBoundingClientRect = () =>
      ({ width: 300, height: 450, top: 0, left: 0, bottom: 0, right: 0 } as DOMRect);
    const triggerEl = document.createElement('div');
    triggerEl.getBoundingClientRect = () =>
      ({ width: 150, height: 60, top: 0, left: 0, bottom: 0, right: 0 } as DOMRect);

    const { contentWidth } = getPopoverDimensions('cover', contentEl, triggerEl, 1.5);

    expect(contentWidth).toEqual(100);
  });
});

describe('getArrowDimensions', () => {
  it('should normalize the arrow dimensions by the zoom factor', () => {
    const arrowEl = document.createElement('div');
    arrowEl.getBoundingClientRect = () => ({ width: 15, height: 15, top: 0, left: 0, bottom: 0, right: 0 } as DOMRect);

    const { arrowWidth, arrowHeight } = getArrowDimensions(arrowEl, 1.5);

    expect(arrowWidth).toEqual(10);
    expect(arrowHeight).toEqual(10);
  });
});

describe('isTriggerElement', () => {
  it('should return true is element is a trigger', () => {
    const el = document.createElement('div');
    el.setAttribute('data-ion-popover-trigger', 'true');

    expect(isTriggerElement(el)).toEqual(true);
  });

  it('should return false is element is not a trigger', () => {
    const el = document.createElement('div');

    expect(isTriggerElement(el)).toEqual(false);
  });
});

describe('getIndexOfItem', () => {
  it('should return the correct index in an array of ion-items', () => {
    const array = createArrayOfElements(['ion-item', 'ion-item', 'ion-item']) as HTMLIonItemElement[];

    expect(getIndexOfItem(array, array[1])).toEqual(1);
  });

  it('should return -1 when ion-item not found', () => {
    const el = document.createElement('ion-item');
    const array = createArrayOfElements(['ion-item', 'ion-item']) as HTMLIonItemElement[];

    expect(getIndexOfItem(array, el)).toEqual(-1);
  });

  it('should return -1 if a non-ion-item is passed in', () => {
    const array = createArrayOfElements(['ion-item', 'div', 'ion-item']) as HTMLIonItemElement[];

    expect(getIndexOfItem(array, array[1])).toEqual(-1);
  });
});

describe('getNextItem', () => {
  it('should get the next item in an array of ion-items', () => {
    const array = createArrayOfElements(['ion-item', 'ion-item', 'ion-item']) as HTMLIonItemElement[];
    expect(getNextItem(array, array[1])).toEqual(array[2]);
  });

  it('should return undefined if there is no next item', () => {
    const array = createArrayOfElements(['ion-item', 'ion-item', 'ion-item']) as HTMLIonItemElement[];
    expect(getNextItem(array, array[2])).toEqual(undefined);
  });
});

describe('getPrevItem', () => {
  it('should get the previous item in an array of ion-items', () => {
    const array = createArrayOfElements(['ion-item', 'ion-item', 'ion-item']) as HTMLIonItemElement[];
    expect(getPrevItem(array, array[1])).toEqual(array[0]);
  });

  it('should return undefined if there is no previous item', () => {
    const array = createArrayOfElements(['ion-item', 'ion-item', 'ion-item']) as HTMLIonItemElement[];
    expect(getPrevItem(array, array[0])).toEqual(undefined);
  });
});

describe('calculateWindowAdjustment', () => {
  /**
   * The trigger sits near the bottom of the screen: its bottom edge is at
   * top 700 + height 40 = 740, so a 200px popover would need 740 + 40 + 200 = 980px
   * to fit below it in an 800px viewport. These are the values that used to
   * make the block below enter for side "top" as well.
   */
  const bodyHeight = 800;
  const contentHeight = 200;
  const contentWidth = 200;
  const bodyWidth = 500;
  const bodyPadding = 5;
  const arrowHeight = 10;
  const safeArea = { top: 0, bottom: 0, left: 0, right: 0 };
  const triggerCoordinates = { top: 700, left: 150, width: 100, height: 40 };

  /**
   * The top getPopoverPosition hands in for each side:
   * side "top" places the content above the trigger,
   * side "bottom" places it below the trigger's bottom edge.
   */
  const coordTopForSide = (side: 'top' | 'bottom') =>
    side === 'top'
      ? triggerCoordinates.top - contentHeight - arrowHeight
      : triggerCoordinates.top + triggerCoordinates.height + arrowHeight;

  /**
   * Runs the adjustment for the given side with the arrow position
   * getPopoverPosition would have calculated for it.
   */
  const adjust = (side: 'top' | 'bottom') =>
    calculateWindowAdjustment(
      side,
      coordTopForSide(side),
      triggerCoordinates.left,
      bodyPadding,
      bodyWidth,
      bodyHeight,
      contentWidth,
      contentHeight,
      safeArea,
      'center',
      side === 'top' ? 'bottom' : 'top',
      triggerCoordinates,
      // side "top" puts the arrow at the bottom edge of the content,
      // side "bottom" puts it above the content.
      coordTopForSide(side) + (side === 'top' ? contentHeight : -arrowHeight),
      0,
      arrowHeight
    );

  it('should not flip or add the popover-bottom class when side is top and the trigger is near the bottom', () => {
    const adjustment = adjust('top');

    // The popover already sits above the trigger, so nothing below the
    // trigger should move it or turn the arrow a second time.
    expect(adjustment.addPopoverBottomClass).toBe(false);
    expect(adjustment.top).toEqual(coordTopForSide('top'));
    expect(adjustment.arrowTop).toEqual(coordTopForSide('top') + contentHeight);
  });

  it('should flip and add the popover-bottom class when side is bottom and the trigger is near the bottom', () => {
    const adjustment = adjust('bottom');

    // The popover flips above the trigger's bottom edge: 740 - 200 - 40 - 9 = 491.
    expect(adjustment.addPopoverBottomClass).toBe(true);
    expect(adjustment.top).toEqual(491);
    expect(adjustment.arrowTop).toEqual(491 + contentHeight);
  });
});

const createArrayOfElements = (tags: string[]) => {
  return tags.map((tag) => document.createElement(tag));
};
