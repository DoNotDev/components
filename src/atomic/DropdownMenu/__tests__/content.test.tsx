/** @fileoverview DropdownMenu: custom content is not an item, checked items say so. */

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import DropdownMenu from '../index';

describe('DropdownMenu content', () => {
  it('REGRESSION: custom children are rendered as they are', () => {
    render(
      <DropdownMenu open trigger={<button>Open</button>}>
        <p>Custom</p>
      </DropdownMenu>
    );
    expect(screen.getByText('Custom').closest('[role="menuitem"]')).toBeNull();
  });

  it('REGRESSION: an item with a checked state announces it', () => {
    render(
      <DropdownMenu
        open
        trigger={<button>Open</button>}
        items={[
          { label: 'French', checked: true },
          { label: 'English', checked: false },
          { label: 'Help' },
        ]}
      />
    );
    expect(
      screen
        .getAllByRole('menuitemcheckbox')
        .map((item) => item.getAttribute('aria-checked'))
    ).toEqual(['true', 'false']);
    expect(screen.getByRole('menuitem').textContent).toBe('Help');
  });
});
