import { parseAllowedOrigins } from './parse-allowed-origins';

describe('parseAllowedOrigins', () => {
  it('returns a single origin without a trailing slash', () => {
    expect(parseAllowedOrigins('https://my-app.vercel.app')).toEqual(['https://my-app.vercel.app']);
  });

  it('strips trailing slashes from every origin', () => {
    expect(parseAllowedOrigins('https://my-app.vercel.app/')).toEqual(['https://my-app.vercel.app']);
    expect(parseAllowedOrigins('https://a.com/,https://b.com//')).toEqual([
      'https://a.com',
      'https://b.com',
    ]);
  });

  it('splits a comma-separated list and trims whitespace', () => {
    expect(parseAllowedOrigins(' https://a.com , https://b.com ')).toEqual([
      'https://a.com',
      'https://b.com',
    ]);
  });

  it('drops empty entries and returns an empty list for blank input', () => {
    expect(parseAllowedOrigins('')).toEqual([]);
    expect(parseAllowedOrigins(' , ')).toEqual([]);
  });
});
