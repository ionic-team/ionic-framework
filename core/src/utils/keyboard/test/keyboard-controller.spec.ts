import { createKeyboardController, isEditableElementFocused } from '../keyboard-controller';

/**
 * Stencil's mock-doc doesn't track focus, so stub the
 * active element instead.
 */
const setActiveElement = (el: Element | null) => {
  Object.defineProperty(document, 'activeElement', { value: el, configurable: true });
};

describe('Keyboard Controller', () => {
  afterEach(() => {
    delete (document as any).activeElement;
  });

  it('should update isKeyboardVisible', async () => {
    const keyboardCtrl = await createKeyboardController();
    setActiveElement(document.createElement('input'));

    window.dispatchEvent(new Event('keyboardWillShow'));
    expect(keyboardCtrl.isKeyboardVisible()).toBe(true);

    window.dispatchEvent(new Event('keyboardWillHide'));
    expect(keyboardCtrl.isKeyboardVisible()).toBe(false);
  });

  it('should run the callback', async () => {
    const callbackMock = jest.fn();
    await createKeyboardController(callbackMock);
    setActiveElement(document.createElement('input'));

    window.dispatchEvent(new Event('keyboardWillShow'));
    expect(callbackMock).toHaveBeenCalledWith(true, undefined);

    window.dispatchEvent(new Event('keyboardWillHide'));
    expect(callbackMock).toHaveBeenCalledWith(false, undefined);
  });

  describe('when the window size changes', () => {
    let size: { width: number; height: number };
    let resizeCallbacks: (() => void)[];

    const setSize = (width: number, height: number) => {
      size = { width, height };
      resizeCallbacks.forEach((callback) => callback());
    };

    const flush = () => new Promise((resolve) => setTimeout(resolve));

    beforeEach(() => {
      size = { width: 400, height: 800 };
      resizeCallbacks = [];

      (window as any).Capacitor = {
        isPluginAvailable: () => true,
        Plugins: { Keyboard: { getResizeMode: () => Promise.resolve({ mode: 'ionic' }) } },
      };
      (global as any).ResizeObserver = class {
        constructor(private callback: () => void) {}
        observe() {
          resizeCallbacks.push(this.callback);
          this.callback();
        }
        disconnect() {
          resizeCallbacks = resizeCallbacks.filter((callback) => callback !== this.callback);
        }
      };

      // Without ion-app the controller measures body.
      Object.defineProperty(document.body, 'clientWidth', { configurable: true, get: () => size.width });
      Object.defineProperty(document.body, 'clientHeight', { configurable: true, get: () => size.height });
      setActiveElement(document.createElement('input'));
    });

    afterEach(() => {
      delete (document.body as any).clientWidth;
      delete (document.body as any).clientHeight;
      delete (window as any).Capacitor;
      delete (global as any).ResizeObserver;
    });

    it('should wait for the new height when the size changed while the keyboard was closed', async () => {
      const callbackMock = jest.fn();
      const keyboardCtrl = await createKeyboardController(callbackMock);

      window.dispatchEvent(new Event('keyboardWillShow'));
      setSize(400, 500);
      window.dispatchEvent(new Event('keyboardWillHide'));
      setSize(400, 800);

      // Rotate to landscape, then open and close the keyboard again.
      setSize(800, 400);
      window.dispatchEvent(new Event('keyboardWillShow'));
      setSize(800, 100);
      window.dispatchEvent(new Event('keyboardWillHide'));

      const resizePromise = callbackMock.mock.calls[callbackMock.mock.calls.length - 1][1];
      let resized = false;
      resizePromise.then(() => (resized = true));

      setSize(800, 400);
      await flush();
      expect(resized).toBe(true);

      keyboardCtrl.destroy();
    });

    it('should not wait for a resize when the width changed while the keyboard was open', async () => {
      const callbackMock = jest.fn();
      const keyboardCtrl = await createKeyboardController(callbackMock);

      window.dispatchEvent(new Event('keyboardWillShow'));
      setSize(400, 500);

      // Rotate to landscape with the keyboard open.
      setSize(800, 100);
      window.dispatchEvent(new Event('keyboardWillHide'));

      expect(callbackMock).toHaveBeenLastCalledWith(false, undefined);

      keyboardCtrl.destroy();
    });
  });

  it('should ignore keyboardWillShow when nothing editable is focused', async () => {
    const callbackMock = jest.fn();
    const keyboardCtrl = await createKeyboardController(callbackMock);
    setActiveElement(document.body);

    window.dispatchEvent(new Event('keyboardWillShow'));
    expect(keyboardCtrl.isKeyboardVisible()).toBeFalsy();
    expect(callbackMock).not.toHaveBeenCalled();
  });
});

describe('isEditableElementFocused', () => {
  /**
   * Stencil's mock-doc doesn't track focus, so stub the
   * active element instead.
   */
  const setActiveElement = (target: Document | ShadowRoot, el: Element | null) => {
    Object.defineProperty(target, 'activeElement', { value: el, configurable: true });
  };

  const createInput = (type: string) => {
    const input = document.createElement('input');
    input.setAttribute('type', type);
    return input;
  };

  afterEach(() => {
    delete (document as any).activeElement;
  });

  it('should return false when nothing has focus', () => {
    setActiveElement(document, null);
    expect(isEditableElementFocused()).toBe(false);
  });

  it('should return false when the body has focus', () => {
    setActiveElement(document, document.body);
    expect(isEditableElementFocused()).toBe(false);
  });

  it.each(['text', 'email', 'number', 'password', 'search', 'tel', 'url', 'date', 'time', 'datetime-local'])(
    'should return true for an input with type "%s"',
    (type) => {
      setActiveElement(document, createInput(type));
      expect(isEditableElementFocused()).toBe(true);
    }
  );

  it.each(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit'])(
    'should return false for an input with type "%s"',
    (type) => {
      setActiveElement(document, createInput(type));
      expect(isEditableElementFocused()).toBe(false);
    }
  );

  it.each(['textarea', 'select', 'iframe'])('should return true for the %s element', (tagName) => {
    setActiveElement(document, document.createElement(tagName));
    expect(isEditableElementFocused()).toBe(true);
  });

  it('should return true for a contenteditable element', () => {
    const div = document.createElement('div');
    Object.defineProperty(div, 'isContentEditable', { value: true });
    setActiveElement(document, div);
    expect(isEditableElementFocused()).toBe(true);
  });

  it('should return false for a button', () => {
    setActiveElement(document, document.createElement('button'));
    expect(isEditableElementFocused()).toBe(false);
  });

  it('should walk into shadow roots to find the focused element', () => {
    const outerHost = document.createElement('div');
    const outerRoot = outerHost.attachShadow({ mode: 'open' });
    const innerHost = document.createElement('div');
    const innerRoot = innerHost.attachShadow({ mode: 'open' });
    const input = createInput('text');

    setActiveElement(document, outerHost);
    setActiveElement(outerRoot, innerHost);
    setActiveElement(innerRoot, input);
    expect(isEditableElementFocused()).toBe(true);

    setActiveElement(innerRoot, createInput('checkbox'));
    expect(isEditableElementFocused()).toBe(false);
  });
});
