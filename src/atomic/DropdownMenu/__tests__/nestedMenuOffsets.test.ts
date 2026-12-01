// @vitest-environment happy-dom
// packages/components/src/atomic/DropdownMenu/__tests__/nestedMenuOffsets.test.ts

import { afterEach, describe, expect, it } from 'vitest';

import { MENU_SIDE_OFFSET, nestedMenuOffsets } from '../nestedMenuOffsets';

const rect = (left: number, top: number, right: number, bottom: number) =>
  ({ left, top, right, bottom, width: right - left, height: bottom - top, x: left, y: top }) as DOMRect;

/** A burger panel 1239–1381 x 60–260 (8px padding + border) holding `rows` 48px rows. */
function panelWith(rows: number, dir: 'ltr' | 'rtl' = 'ltr') {
  const panel = document.createElement('div');
  panel.className = 'dndev-floating dndev-menu-content';
  panel.dir = dir;
  panel.getBoundingClientRect = () => rect(1239, 60, 1381, 60 + 13 + rows * 48 + 13);
  const triggers = Array.from({ length: rows }, (_, index) => {
    const button = document.createElement('button');
    button.getBoundingClientRect = () => rect(1252, 73 + index * 48, 1368, 73 + (index + 1) * 48);
    panel.append(button);
    return button;
  });
  document.body.append(panel);
  return triggers;
}

afterEach(() => {
  document.body.innerHTML = '';
});

// Regression (UAT 2026-12-01 S43): the language menu opened from the burger panel ended 13px
// short of the panel's end edge and overlapped its bottom by 9px.
describe('nestedMenuOffsets', () => {
  it('last row, end-aligned: end edges line up, the menu opens below the panel', () => {
    const [language] = panelWith(1);
    expect(nestedMenuOffsets(language!, 'end')).toEqual({
      alignOffset: -13,
      sideOffset: 13 + MENU_SIDE_OFFSET,
    });
  });

  it('a row with rows below: aligned on the panel edge, default side offset', () => {
    const [first] = panelWith(3);
    expect(nestedMenuOffsets(first!, 'end')).toEqual({
      alignOffset: -13,
      sideOffset: MENU_SIDE_OFFSET,
    });
  });

  it('start-aligned in right-to-left lines up on the right (start) edge', () => {
    const [row] = panelWith(1, 'rtl');
    expect(nestedMenuOffsets(row!, 'start')?.alignOffset).toBe(-13);
  });

  it('not inside a menu panel, or centred: default positioning', () => {
    const button = document.createElement('button');
    document.body.append(button);
    expect(nestedMenuOffsets(button, 'end')).toBeNull();
    const [row] = panelWith(1);
    expect(nestedMenuOffsets(row!, 'center')).toBeNull();
  });
});
