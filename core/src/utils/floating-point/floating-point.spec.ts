import { getDecimalPlaces, roundToMaxDecimalPlaces } from './index';

describe('floating point utils', () => {
  describe('getDecimalPlaces', () => {
    it('should calculate decimal places for a float', async () => {
      const n = getDecimalPlaces(5.001);
      expect(n).toBe(3);
    });

    it('should return no decimal places for a whole number', async () => {
      const n = getDecimalPlaces(5);
      expect(n).toBe(0);
    });

    it('should calculate decimal places for exponential notation', () => {
      expect(getDecimalPlaces(1e-7)).toBe(7);
      expect(getDecimalPlaces(1.23e-7)).toBe(9);
      expect(getDecimalPlaces(5e-8)).toBe(8);
      expect(getDecimalPlaces(0.000001)).toBe(6);
    });

    it('should handle nullish values', () => {
      expect(getDecimalPlaces(undefined as any)).toBe(0);
      expect(getDecimalPlaces(null as any)).toBe(0);
      expect(getDecimalPlaces(NaN as any)).toBe(0);
    });
  });

  describe('roundToMaxDecimalPlaces', () => {
    it('should round to the highest number of places as references', async () => {
      const n = roundToMaxDecimalPlaces(5.12345, 1.12, 2.123);
      expect(n).toBe(5.123);
    });

    it('should not throw for tiny reference values in exponential notation', () => {
      expect(roundToMaxDecimalPlaces(0.00000030000000004, 1e-7)).toBe(3e-7);
    });

    it('should handle nullish values', () => {
      expect(roundToMaxDecimalPlaces(undefined as any)).toBe(0);
      expect(roundToMaxDecimalPlaces(null as any)).toBe(0);
      expect(roundToMaxDecimalPlaces(NaN as any)).toBe(0);
    });
  });
});
