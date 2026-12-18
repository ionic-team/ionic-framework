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
