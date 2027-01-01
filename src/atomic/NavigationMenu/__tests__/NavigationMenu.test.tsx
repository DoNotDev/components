import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FR_LOCALE, render as renderInLocale } from '../../../utils/__tests__/locale';
import NavigationMenu from '../index';

describe('NavigationMenu accessible names', () => {
  it('names an icon-only link by its label, never its path', () => {
    render(
      <NavigationMenu display="compact" items={[{ label: 'À propos', path: '/about' }]} />
    );
    const link = document.querySelector('a[href="/about"]')!;
    expect(link.getAttribute('aria-label')).toBe('À propos');
  });

  it('names the navigation landmark in the UI language', () => {
    renderInLocale(<NavigationMenu items={[{ label: 'Blog', path: '/blog' }]} />, FR_LOCALE);
    expect(screen.getByRole('navigation', { name: 'Menu principal' })).toBeTruthy();
  });
});

describe('NavigationMenu active item', () => {
  it('renders aria-current and data-active on the active link only', () => {
    render(
      <NavigationMenu
        display="full"
        items={[
          { label: 'Home', path: '/' },
          { label: 'Blog', path: '/blog', active: true },
        ]}
      />
    );
    const blog = screen.getByText('Blog').closest('a')!;
    expect(blog.getAttribute('aria-current')).toBe('page');
    expect(blog.getAttribute('data-active')).toBe('true');
    const home = screen.getByText('Home').closest('a')!;
    expect(home.hasAttribute('aria-current')).toBe(false);
    expect(home.hasAttribute('data-active')).toBe(false);
  });

  it('renders its links as nav links', () => {
    render(<NavigationMenu display="full" items={[{ label: 'Blog', path: '/blog' }]} />);
    expect(screen.getByText('Blog').closest('a')!.getAttribute('data-role')).toBe('nav-link');
  });
});

describe('NavigationMenu sub-menus', () => {
  const items = [{ label: 'Products', children: [{ label: 'Shop', path: '/shop' }] }];

  it('REGRESSION: names a trigger that may show only its icon', () => {
    render(<NavigationMenu display="compact" items={items} />);
    expect(screen.getByRole('button', { name: 'Products' }).getAttribute('aria-label')).toBe('Products');
  });

  it('REGRESSION: shows one panel, and closes it when a link is chosen', async () => {
    render(<NavigationMenu display="compact" items={items} />);
    const trigger = screen.getByRole('button', { name: 'Products' });
    fireEvent.click(trigger);
    expect(document.querySelectorAll('.dndev-nav-menu-viewport')).toHaveLength(1);
    const link = await screen.findByRole('link', { name: 'Shop' });
    link.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(link);
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('false'));
  });
});

describe('NavigationMenu.css', () => {
  const css = readFileSync(
    resolve(__dirname, '../NavigationMenu.css'),
    'utf8'
  );

  it('resets list-style on the sub-menu grid container', () => {
    expect(css).toMatch(
      /\.dndev-nav-menu-grid-container\s*\{[^}]*list-style:\s*none/
    );
  });

  it('leaves the current page to the shared nav-link marker', () => {
    expect(css).not.toContain("[data-active='true']");
    expect(css).not.toContain('--nav-active-background');
  });
});
