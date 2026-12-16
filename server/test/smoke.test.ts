import { describe, expect, it } from 'vitest';

describe('server test environment', () => {
  it('runs tests in a Node.js environment', () => {
    expect(process.versions.node.startsWith('24.')).toBe(true);
    expect('window' in globalThis).toBe(false);
  });
});
