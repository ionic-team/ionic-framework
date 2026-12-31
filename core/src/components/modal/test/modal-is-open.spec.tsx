import { newSpecPage } from '@stencil/core/testing';

import { Modal } from '../modal';

describe('modal: isOpen', () => {
  it('should not present if isOpen is set to false before the first frame', async () => {
    const frameCallbacks: FrameRequestCallback[] = [];
    const originalRaf = globalThis.requestAnimationFrame;
    globalThis.requestAnimationFrame = (callback: FrameRequestCallback) => {
      frameCallbacks.push(callback);
      return frameCallbacks.length;
    };
    const presentSpy = jest.spyOn(Modal.prototype, 'present').mockResolvedValue(undefined);

    try {
      const page = await newSpecPage({
        components: [Modal],
        html: `<ion-modal is-open="true"></ion-modal>`,
      });
      const modal = page.body.querySelector('ion-modal')!;

      modal.isOpen = false;
      frameCallbacks.forEach((callback) => callback(0));

      expect(presentSpy).not.toHaveBeenCalled();
    } finally {
      presentSpy.mockRestore();
      globalThis.requestAnimationFrame = originalRaf;
    }
  });
});
