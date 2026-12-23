import { canSwipeOnContent } from './utils';

describe('canSwipeOnContent()', () => {
  const createScrollEl = (scrollTop: number) => {
    const el = document.createElement('div');
    Object.defineProperty(el, 'scrollTop', { value: scrollTop });
    return el;
  };

  it('should allow swiping when the content is scrolled to the top', () => {
    expect(canSwipeOnContent(createScrollEl(0))).toBe(true);
  });

  it('should allow swiping while the content bounces past the top', () => {
    /**
     * Issue: https://github.com/ionic-team/ionic-framework/issues/30502
     * iOS reports a negative scrollTop while the content rubber-bands past the top.
     */
    expect(canSwipeOnContent(createScrollEl(-18))).toBe(true);
  });

  it('should not allow swiping when the content is scrolled down', () => {
    expect(canSwipeOnContent(createScrollEl(10))).toBe(false);
  });
});
