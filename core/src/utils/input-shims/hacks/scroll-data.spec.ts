import { getScrollData } from './scroll-data';

const KEYBOARD_HEIGHT = 300;
const PLATFORM_HEIGHT = 800;

/**
 * The content is between 50px and 800px, and the keyboard
 * covers everything below 500px. This means that the safe area
 * is between 65px and 450px.
 */
const getScrollAmount = (inputTop: number, inputHeight: number) => {
  const mockElement = (top: number, bottom: number) => {
    const el = document.createElement('div');
    el.getBoundingClientRect = () => ({ top, bottom } as DOMRect);
    return el;
  };

  return getScrollData(
    mockElement(inputTop, inputTop + inputHeight),
    mockElement(50, PLATFORM_HEIGHT),
    KEYBOARD_HEIGHT,
    PLATFORM_HEIGHT
  ).scrollAmount;
};

describe('getScrollData()', () => {
  it('should not scroll when the input is in the safe area', () => {
    expect(getScrollAmount(100, 50)).toBe(0);
  });

  it('should scroll down when the input is covered by the keyboard', () => {
    expect(getScrollAmount(600, 50)).toBe(200);
  });

  it('should scroll up when the top of the input is above the visible area', () => {
    expect(getScrollAmount(0, 100)).toBe(-65);
  });

  describe('input taller than the safe area', () => {
    it('should scroll down to the top of the input', () => {
      expect(getScrollAmount(200, 2000)).toBe(150);
    });

    // https://github.com/ionic-team/ionic-framework/issues/30568
    it('should not scroll back to the top of the input when it fills the visible area', () => {
      expect(getScrollAmount(-700, 2000)).toBe(0);
    });

    it('should not scroll back to the top of the input when its end is visible', () => {
      expect(getScrollAmount(-1600, 2000)).toBe(0);
    });

    it('should scroll up when the whole input is above the visible area', () => {
      expect(getScrollAmount(-2100, 2000)).toBe(-2165);
    });
  });
});
