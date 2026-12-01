import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(__dirname, '../Carousel.css'), 'utf-8');
const source = readFileSync(resolve(__dirname, '../CarouselContent.tsx'), 'utf-8');

describe('Carousel touch handling (N14-R3)', () => {
  it('leaves horizontal-pan ownership to CSS: React touch listeners are passive', () => {
    expect(css).toMatch(/\.dndev-carousel-track\s*\{[^}]*touch-action: pan-y;/);
    expect(source).toContain('dndev-carousel-track');
    const move = source.slice(source.indexOf('const handleTouchMove'), source.indexOf('const handleTouchEnd'));
    expect(move.length).toBeGreaterThan(0);
    expect(move).not.toContain('preventDefault()');
  });
});
