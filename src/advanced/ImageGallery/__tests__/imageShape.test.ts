// packages/components/src/advanced/ImageGallery/__tests__/imageShape.test.ts

import { describe, expect, it } from 'vitest';

import { autoFit, parseRatio } from '../imageShape';

describe('parseRatio', () => {
  it('reads W/H pairs and plain numbers', () => {
    expect(parseRatio('16/9')).toBeCloseTo(16 / 9);
    expect(parseRatio('16 / 9')).toBeCloseTo(16 / 9);
    expect(parseRatio('1.5')).toBe(1.5);
  });

  it('is NaN for a value that is not a ratio', () => {
    expect(parseRatio('auto')).toBeNaN();
  });
});

describe('autoFit', () => {
  it('shows whole what cover would cut by more than a third', () => {
    expect(autoFit(3 / 4, 16 / 9)).toBe('contain'); // 42% visible
    expect(autoFit(1, 16 / 9)).toBe('contain'); // 56%
    expect(autoFit(16 / 9, 1)).toBe('contain'); // 56%
  });

  it('fills the frame when cover keeps two thirds or more', () => {
    expect(autoFit(4 / 3, 16 / 9)).toBe('cover'); // 75%
    expect(autoFit(3 / 2, 16 / 9)).toBe('cover'); // 84%
    expect(autoFit(4 / 5, 1)).toBe('cover'); // 80%
  });

  it('fills the frame when the frame ratio is unknown', () => {
    expect(autoFit(3 / 4, Number.NaN)).toBe('cover');
  });
});
