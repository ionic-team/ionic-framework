import { createPointerEvents } from '../pointer-events';

describe('createPointerEvents', () => {
  let el: HTMLElement;
  let pointerDown: jest.Mock;
  let pointerMove: jest.Mock;
  let pointerUp: jest.Mock;

  /**
   * The gesture checks `instanceof Document` to find the element's
   * document, but mock-doc does not define the `Document` global.
   */
  beforeAll(() => {
    (globalThis as any).Document = document.constructor;
  });
  afterAll(() => {
    delete (globalThis as any).Document;
  });

  beforeEach(() => {
    el = document.createElement('div');
    document.body.appendChild(el);

    pointerDown = jest.fn(() => true);
    pointerMove = jest.fn();
    pointerUp = jest.fn();

    const pointerEvents = createPointerEvents(el, pointerDown, pointerMove, pointerUp, {});
    pointerEvents.enable();
  });

  afterEach(() => {
    el.remove();
  });

  const dispatch = (target: EventTarget, type: string, button = 0) => {
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, button }));
  };

  it('should start a gesture on a primary button mousedown', () => {
    dispatch(el, 'mousedown');
    dispatch(document, 'mousemove');
    dispatch(document, 'mouseup');

    expect(pointerDown).toHaveBeenCalledTimes(1);
    expect(pointerMove).toHaveBeenCalledTimes(1);
    expect(pointerUp).toHaveBeenCalledTimes(1);
  });

  it('should not start a gesture on a secondary button mousedown', () => {
    // https://github.com/ionic-team/ionic-framework/issues/29872
    dispatch(el, 'mousedown', 2);
    dispatch(document, 'mousemove', 2);

    expect(pointerDown).not.toHaveBeenCalled();
    expect(pointerMove).not.toHaveBeenCalled();
  });

  it('should not start a gesture on an auxiliary button mousedown', () => {
    dispatch(el, 'mousedown', 1);
    dispatch(document, 'mousemove', 1);

    expect(pointerDown).not.toHaveBeenCalled();
    expect(pointerMove).not.toHaveBeenCalled();
  });

  it('should end the gesture when the context menu opens', () => {
    // https://github.com/ionic-team/ionic-framework/issues/29872
    dispatch(el, 'mousedown');
    dispatch(el, 'contextmenu');

    expect(pointerUp).toHaveBeenCalledTimes(1);

    dispatch(document, 'mousemove');
    dispatch(document, 'mouseup');

    expect(pointerMove).not.toHaveBeenCalled();
    expect(pointerUp).toHaveBeenCalledTimes(1);
  });

  it('should not add listeners when enabled after being destroyed', () => {
    const target = document.createElement('div');
    const pointerEvents = createPointerEvents(target, () => true, undefined, undefined, { passive: true });

    pointerEvents.enable(true);
    pointerEvents.destroy();

    const addEventListenerSpy = jest.spyOn(target, 'addEventListener');
    pointerEvents.enable(true);

    expect(addEventListenerSpy).not.toHaveBeenCalled();
  });
});
