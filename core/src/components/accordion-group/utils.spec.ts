import { isValidHeadingLevel } from './utils';

describe('isValidHeadingLevel()', () => {
  it('should return true for whole numbers from 1 to 6', () => {
    [1, 2, 3, 4, 5, 6].forEach((level) => expect(isValidHeadingLevel(level)).toBe(true));
  });

  it('should return false when the heading level is not set', () => {
    expect(isValidHeadingLevel(undefined)).toBe(false);
    expect(isValidHeadingLevel(null)).toBe(false);
  });

  it('should return false for numbers outside of 1 to 6', () => {
    expect(isValidHeadingLevel(0)).toBe(false);
    expect(isValidHeadingLevel(7)).toBe(false);
    expect(isValidHeadingLevel(-1)).toBe(false);
  });

  it('should return false for decimals and NaN', () => {
    expect(isValidHeadingLevel(2.5)).toBe(false);
    /**
     * A non-numeric attribute value, such as `heading-level="foo"`,
     * parses to `NaN`.
     */
    expect(isValidHeadingLevel(NaN)).toBe(false);
  });
});
