import { describe, expect, it } from 'vitest';
import { componentOnReady, getMode, isRTL, menuController, setNonce } from '@ionic/vue';

describe('core exports', () => {
  it('should export the core utilities', () => {
    expect(getMode).toEqual(expect.any(Function));
    expect(componentOnReady).toEqual(expect.any(Function));
    expect(menuController.open).toEqual(expect.any(Function));
    expect(setNonce).toEqual(expect.any(Function));
    expect(isRTL).toEqual(expect.any(Function));
  });
});
