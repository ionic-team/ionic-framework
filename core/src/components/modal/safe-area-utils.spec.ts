import { getModalCoveredAxes, getSheetOrCardCoveredAxes } from './safe-area-utils';

/**
 * Tests `getModalCoveredAxes()` and `getSheetOrCardCoveredAxes()` across
 * fullscreen, fixed-size, and content-sized modals. `getModalCoveredAxes()`
 * uses computed CSS sizes when both dimensions are fullscreen and measures
 * the rendered wrapper otherwise, so the tests mock both sources of size
 * information as needed.
 */
describe('modal: covered axes', () => {
  const VIEWPORT_WIDTH = window.innerWidth;
  const VIEWPORT_HEIGHT = window.innerHeight;

  let host: HTMLElement;
  let wrapper: HTMLElement;
  let hiddenDuringMeasurement: boolean;
  let originalGetComputedStyle: PropertyDescriptor | undefined;
  let sizes: Record<string, string>;

  const setSize = (width: string, height: string) => {
    sizes = { '--width': width, '--height': height };
  };

  /**
   * Stubs the wrapper's layout size and its transformed box, which is
   * `scale` times the layout size.
   */
  const setWrapperBox = (width: number, height: number, scale = 1) => {
    const measure = <T>(value: T) => {
      hiddenDuringMeasurement = host.classList.contains('overlay-hidden');
      return value;
    };
    Object.defineProperty(wrapper, 'offsetWidth', { get: () => measure(width), configurable: true });
    Object.defineProperty(wrapper, 'offsetHeight', { get: () => measure(height), configurable: true });
    wrapper.getBoundingClientRect = () => measure({ width: width * scale, height: height * scale } as DOMRect);
  };

  beforeEach(() => {
    host = document.createElement('ion-modal');
    host.classList.add('overlay-hidden');
    document.body.appendChild(host);

    wrapper = document.createElement('div');
    wrapper.classList.add('modal-wrapper');
    host.attachShadow({ mode: 'open' }).appendChild(wrapper);

    hiddenDuringMeasurement = true;
    setWrapperBox(0, 0);

    /**
     * Replace the mocked `getComputedStyle` getter so tests can control
     * the modal's `--width` and `--height` values.
     */
    sizes = {};
    originalGetComputedStyle = Object.getOwnPropertyDescriptor(globalThis, 'getComputedStyle');
    Object.defineProperty(globalThis, 'getComputedStyle', {
      value: () => ({ getPropertyValue: (property: string) => sizes[property] ?? '' }),
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    if (originalGetComputedStyle) {
      Object.defineProperty(globalThis, 'getComputedStyle', originalGetComputedStyle);
    }
    host.remove();
  });

  it('should cover both axes when the sizes span the viewport', () => {
    setSize('100%', '100%');

    expect(getModalCoveredAxes(host)).toEqual({ vertical: true, horizontal: true });
  });

  it('should cover neither axis for a dialog that stays clear of the viewport edges', () => {
    setSize('300px', '200px');
    setWrapperBox(300, 200);

    expect(getModalCoveredAxes(host)).toEqual({ vertical: false, horizontal: false });
  });

  it('should cover only the horizontal axis for a full-width dialog that fits its content', () => {
    setSize('100%', 'fit-content');
    setWrapperBox(VIEWPORT_WIDTH, 244);

    expect(getModalCoveredAxes(host)).toEqual({ vertical: false, horizontal: true });
  });

  it('should cover only the vertical axis for a narrow modal that fills the viewport', () => {
    setSize('300px', 'fit-content');
    setWrapperBox(300, VIEWPORT_HEIGHT);

    expect(getModalCoveredAxes(host)).toEqual({ vertical: true, horizontal: false });
  });

  it('should cover an axis whose definite size reaches the viewport', () => {
    setSize('300px', `${VIEWPORT_HEIGHT}px`);
    setWrapperBox(300, VIEWPORT_HEIGHT);

    expect(getModalCoveredAxes(host)).toEqual({ vertical: true, horizontal: false });
  });

  it('should allow a few pixels of tolerance when comparing to the viewport', () => {
    setSize('300px', 'fit-content');
    setWrapperBox(300, VIEWPORT_HEIGHT - 4);

    expect(getModalCoveredAxes(host)).toEqual({ vertical: true, horizontal: false });
  });

  it('should temporarily show a hidden modal while measuring and hide it again', () => {
    setSize('300px', 'fit-content');
    setWrapperBox(300, VIEWPORT_HEIGHT);

    getModalCoveredAxes(host);

    expect(hiddenDuringMeasurement).toBe(false);
    expect(host.classList.contains('overlay-hidden')).toBe(true);
  });

  it('should not change visibility when measuring an already visible modal', () => {
    host.classList.remove('overlay-hidden');
    setSize('300px', 'fit-content');
    setWrapperBox(300, 244);

    getModalCoveredAxes(host);

    expect(host.classList.contains('overlay-hidden')).toBe(false);
  });

  it('should not measure when both sizes span the viewport', () => {
    setSize('100%', '100vh');
    setWrapperBox(0, 0);

    expect(getModalCoveredAxes(host)).toEqual({ vertical: true, horizontal: true });
    expect(hiddenDuringMeasurement).toBe(true);
  });

  it('should measure the transformed box', () => {
    setSize('100%', 'fit-content');
    setWrapperBox(VIEWPORT_WIDTH, 244, 0.9);

    expect(getModalCoveredAxes(host)).toEqual({ vertical: false, horizontal: false });
  });

  it('should measure a sheet or card by its layout size, ignoring a scaled ancestor', () => {
    setSize('100%', 'fit-content');
    setWrapperBox(VIEWPORT_WIDTH, 244, 0.9);

    expect(getSheetOrCardCoveredAxes(host).horizontal).toBe(true);
  });

  it('should measure a sheet or card even when the sizes span the viewport', () => {
    setSize('100%', '100%');
    setWrapperBox(480, 244);

    expect(getSheetOrCardCoveredAxes(host).horizontal).toBe(false);
  });
});
