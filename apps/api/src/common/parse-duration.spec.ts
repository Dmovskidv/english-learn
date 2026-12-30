import { parseDurationToMs } from './parse-duration';

describe('parseDurationToMs', () => {
  it.each([
    ['45s', 45_000],
    ['15m', 900_000],
    ['12h', 43_200_000],
    ['30d', 2_592_000_000],
  ])('parses %s to %d ms', (input, expected) => {
    expect(parseDurationToMs(input)).toBe(expected);
  });

  it('rejects invalid formats', () => {
    expect(() => parseDurationToMs('15')).toThrow();
    expect(() => parseDurationToMs('15x')).toThrow();
    expect(() => parseDurationToMs('abc')).toThrow();
    expect(() => parseDurationToMs('')).toThrow();
  });
});
