import { render, screen, within } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';

import Select, { SELECT_LABEL_VALUE, SELECT_SEPARATOR_VALUE } from '../index';

beforeAll(() => {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
});

describe('Select options', () => {
  it('REGRESSION: a group label opens without error and names its options', () => {
    render(
      <Select
        open
        value="fr"
        options={[
          { value: SELECT_LABEL_VALUE, label: 'Europe' },
          { value: 'fr', label: 'France' },
          { value: SELECT_SEPARATOR_VALUE, label: '' },
          { value: SELECT_SEPARATOR_VALUE, label: '' },
          { value: 'other', label: 'Other' },
        ]}
      />
    );
    const group = screen.getByRole('group', { name: 'Europe' });
    expect(within(group).getAllByRole('option')).toHaveLength(1);
    expect(screen.getAllByRole('option')).toHaveLength(2);
  });

  it('REGRESSION: an option with custom content shows its label once chosen', () => {
    const { container } = render(
      <Select
        open
        value="fr"
        options={[{ value: 'fr', label: 'France', content: <b>FR flag</b> }]}
      />
    );
    expect(
      container.querySelector('.dndev-select-trigger')!.textContent
    ).toContain('France');
    expect(
      screen.getByRole('option', { name: 'France' }).textContent
    ).toContain('FR flag');
  });
});
