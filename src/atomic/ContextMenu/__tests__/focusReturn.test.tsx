// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import ContextMenu from '../index';

afterEach(cleanup);

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });

it('REGRESSION: Escape gives the focus back to the element that had it', async () => {
  render(
    <ContextMenu
      trigger={<button type="button">Row</button>}
      items={[{ label: 'One', onClick: () => {} }]}
    />
  );
  const row = document.querySelector('button')!;
  row.focus();
  fireEvent.contextMenu(row);
  await settle();
  expect(document.querySelectorAll('[role=menuitem]')).toHaveLength(1);
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  await settle();
  expect(document.querySelectorAll('[role=menuitem]')).toHaveLength(0);
  expect(document.activeElement).toBe(row);
});
