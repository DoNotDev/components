// packages/components/src/atomic/FileButton/__tests__/FileButton.test.tsx

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import FileButton from '../index';

describe('FileButton', () => {
  it('disabled: its button says so, and its input is off', () => {
    const { container, rerender } = render(<FileButton label="Attach" disabled />);
    expect(screen.getByRole('button', { name: 'Attach' }).getAttribute('aria-disabled')).toBe('true');
    expect(container.querySelector('input')?.disabled).toBe(true);
    rerender(<FileButton label="Attach" />);
    expect(screen.getByRole('button', { name: 'Attach' }).hasAttribute('aria-disabled')).toBe(false);
  });
});
