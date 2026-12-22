import { componentOnReady, getMode, isRTL, menuController, setNonce } from '@ionic/react';
import type { OverlayEventDetail, RangeValue, SelectInterface } from '@ionic/react';
import { describe, expect, it } from 'vitest';

describe('core exports', () => {
  it('should export the core utilities', () => {
    expect(getMode).toEqual(expect.any(Function));
    expect(componentOnReady).toEqual(expect.any(Function));
    expect(menuController.open).toEqual(expect.any(Function));
    expect(setNonce).toEqual(expect.any(Function));
    expect(isRTL).toEqual(expect.any(Function));
  });

  it('should export the core types', () => {
    /* The app build type checks this file, so it fails if one of these types is no longer exported. */
    const detail: OverlayEventDetail<string> = { data: 'saved', role: 'confirm' };
    const value: RangeValue = { lower: 10, upper: 50 };
    const selectInterface: SelectInterface = 'popover';

    expect(detail.role).toBe('confirm');
    expect(value).toEqual({ lower: 10, upper: 50 });
    expect(selectInterface).toBe('popover');
  });
});
