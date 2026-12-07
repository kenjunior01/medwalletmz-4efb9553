import { describe, expect, it } from 'vitest';
import { getTheme } from './index';

describe('global theme defaults', () => {
  it('uses the UK launch palette for GB and unknown markets', () => {
    expect(getTheme('GB').id).toBe('GB');
    expect(getTheme('unknown').id).toBe('GB');
  });
});
