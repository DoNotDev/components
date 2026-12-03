import { cleanup, render } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import Button from '../index';

afterEach(cleanup);

describe('Button render prop', () => {
  it('passes the forwarded ref to the rendered element', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Button ref={ref} render={({ children, ...props }) => <a href="/panier" {...(props as object)}>{children}</a>}>
        Panier
      </Button>
    );
    expect(ref.current).toBeInstanceOf(HTMLAnchorElement);
    expect((ref.current as unknown as HTMLAnchorElement).getAttribute('href')).toBe('/panier');
  });
});
