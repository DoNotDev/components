// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import Button from '../../Button';
import DropdownMenu from '../index';

afterEach(cleanup);

const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 50)); });

describe('DropdownMenu focus return (WCAG 2.4.3)', () => {
  for (const [name, trigger] of [
    ['native button', <button key="n" type="button">Options</button>],
    ['plain Button', <Button key="a" variant="ghost" display="full">Options</Button>],
    ['icon Button (tooltip)', <Button key="b" variant="ghost" display="compact" intent="edit" aria-label="Options" />],
  ] as const) {
    it(`Escape gives focus back to the trigger: ${name}`, async () => {
      render(<DropdownMenu trigger={trigger} items={[{ label: 'One', onClick: () => {} }]} />);
      const button = document.querySelector<HTMLButtonElement>('button[aria-haspopup=menu]')!;
      button.focus();
      fireEvent.keyDown(button, { key: 'Enter' });
      await settle();
      expect(document.querySelectorAll('[role=menuitem]').length).toBe(1);
      fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
      await settle();
      expect(document.querySelectorAll('[role=menuitem]').length).toBe(0);
      expect(document.activeElement).toBe(button);
    });
  }
});
