import { canSwipeOnContent, isScrolledToTop } from './utils';

describe('modal gestures: isScrolledToTop', () => {
  let computedStyle: { display: string; flexDirection: string };

  beforeEach(() => {
    computedStyle = { display: 'block', flexDirection: 'row' };
    jest.spyOn(window, 'getComputedStyle').mockImplementation(() => computedStyle as CSSStyleDeclaration);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const createScrollEl = (scrollTop: number, scrollHeight = 2400, clientHeight = 600) => {
    const el = document.createElement('div');
    Object.defineProperty(el, 'scrollTop', { value: scrollTop });
    Object.defineProperty(el, 'scrollHeight', { value: scrollHeight });
    Object.defineProperty(el, 'clientHeight', { value: clientHeight });
    return el;
  };

  it('should treat scrollTop 0 as the top of a regular scroller', () => {
    expect(isScrolledToTop(createScrollEl(0))).toBe(true);
    expect(isScrolledToTop(createScrollEl(200))).toBe(false);
  });

  it('should treat the most negative scrollTop as the top of a column-reverse scroller', () => {
    computedStyle = { display: 'flex', flexDirection: 'column-reverse' };

    // column-reverse scrollers open at the bottom, where scrollTop is 0
    expect(isScrolledToTop(createScrollEl(0))).toBe(false);
    expect(isScrolledToTop(createScrollEl(-900))).toBe(false);
    expect(isScrolledToTop(createScrollEl(-1800))).toBe(true);
    // sub-pixel scroll positions
    expect(isScrolledToTop(createScrollEl(-1799.5))).toBe(true);
  });

  it('should treat a column-reverse scroller without overflow as scrolled to the top', () => {
    computedStyle = { display: 'flex', flexDirection: 'column-reverse' };

    expect(isScrolledToTop(createScrollEl(0, 600, 600))).toBe(true);
  });

  it('should ignore flex-direction when the scroller is not a flex container', () => {
    computedStyle = { display: 'block', flexDirection: 'column-reverse' };

    expect(isScrolledToTop(createScrollEl(0))).toBe(true);
  });

  it('should not allow swiping on column-reverse content that is scrolled to the bottom', () => {
    computedStyle = { display: 'flex', flexDirection: 'column-reverse' };

    expect(canSwipeOnContent(createScrollEl(0))).toBe(false);
    expect(canSwipeOnContent(createScrollEl(-1800))).toBe(true);
  });
});
