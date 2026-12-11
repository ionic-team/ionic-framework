import { createKeyboardController } from '../keyboard-controller';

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
