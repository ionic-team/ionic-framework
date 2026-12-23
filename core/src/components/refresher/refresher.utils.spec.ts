import { getPullingClipPath, getPullingTickOpacity } from './refresher.utils';

describe('getPullingClipPath', () => {
  it('should hide the part of the refresher that the content still covers', () => {
    expect(getPullingClipPath(60, 20)).toBe('inset(0px 0px 40px 0px)');
  });

  it('should not clip the refresher once the content has moved clear of it', () => {
    expect(getPullingClipPath(60, 80)).toBe('none');
  });
});

describe('getPullingTickOpacity', () => {
  const opacitiesAt = (pullAmount: number, numTicks = 8) =>
    Array.from({ length: numTicks }, (_, i) => getPullingTickOpacity(i, numTicks, pullAmount));

  it('should fade the ticks evenly from darkest to lightest going clockwise', () => {
    const opacities = opacitiesAt(0.7);
    const expected = [0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1];
    opacities.forEach((opacity, i) => expect(opacity).toBeCloseTo(expected[i]));
  });

  it('should spread the fade across the same span for a spinner with more ticks', () => {
    const opacities = opacitiesAt(0.7, 12);
    opacities.forEach((opacity, i) => expect(opacity).toBeCloseTo(0.8 - i / 15));
  });

  it('should show only the first tick early in the pull', () => {
    expect(opacitiesAt(0.175)).toEqual([expect.closeTo(0.2), 0, 0, 0, 0, 0, 0, 0]);
  });

  it('should show every tick fully just before the pull reaches the refresh threshold', () => {
    expect(opacitiesAt(0.875)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
  });
});
