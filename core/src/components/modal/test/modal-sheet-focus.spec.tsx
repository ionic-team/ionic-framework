import { h } from '@stencil/core';
import { newSpecPage } from '@stencil/core/testing';

import { Modal } from '../modal';

// Regression tests for https://github.com/ionic-team/ionic-framework/issues/31757
describe('modal sheet focus', () => {
  const setup = async () => {
    const page = await newSpecPage({
      components: [Modal],
      template: () => (
        <div>
          <ion-modal breakpoints={[0, 0.5, 1]} initialBreakpoint={0.5} handleBehavior="cycle" overlayIndex={1} />
          <ion-modal breakpoints={[0, 0.5, 1]} initialBreakpoint={0.5} handleBehavior="cycle" overlayIndex={2} />
        </div>
      ),
    });
    const [first, second] = Array.from(page.body.querySelectorAll('ion-modal'));
    // Simulate presentation: present() removes `overlay-hidden`.
    first.classList.remove('overlay-hidden');
    second.classList.remove('overlay-hidden');
    const firstHandle = first.shadowRoot!.querySelector('.modal-handle') as HTMLElement;
    const secondHandle = second.shadowRoot!.querySelector('.modal-handle') as HTMLElement;
    const focusFirstHandle = jest.spyOn(firstHandle, 'focus');
    const focusSecondHandle = jest.spyOn(secondHandle, 'focus');

    return { page, first, second, focusFirstHandle, focusSecondHandle };
  };

  /**
   * mock-doc does not track focus, so stub `document.activeElement` to
   * simulate which element currently holds focus.
   */
  const stubActiveElement = (el: Element | null) => {
    Object.defineProperty(document, 'activeElement', {
      configurable: true,
      get: () => el,
    });
  };

  afterEach(() => {
    stubActiveElement(null);
  });

  it('should not redirect focus to the covered sheet modal handle', async () => {
    const { first, second, focusFirstHandle } = await setup();
    stubActiveElement(second);

    first.dispatchEvent(new FocusEvent('focus'));

    expect(focusFirstHandle).not.toHaveBeenCalled();
  });

  it('should not redirect focus when another overlay holds focus', async () => {
    const { page, second, focusSecondHandle } = await setup();
    const popover = page.doc.createElement('ion-popover');
    page.body.appendChild(popover);
    stubActiveElement(popover);

    second.dispatchEvent(new FocusEvent('focus'));

    expect(focusSecondHandle).not.toHaveBeenCalled();
  });

  it('should still redirect focus to the topmost sheet modal handle', async () => {
    const { second, focusSecondHandle } = await setup();
    stubActiveElement(second);

    second.dispatchEvent(new FocusEvent('focus'));

    expect(focusSecondHandle).toHaveBeenCalled();
  });
});
