// @vitest-environment jsdom
import '../test/setup';
import { render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MobileNavigation, NavigationRail } from './Navigation';

it('separates desktop workspaces from mobile More commands', () => {
  render(
    <>
      <NavigationRail active="contracts" />
      <MobileNavigation active="contracts" onOpenMore={vi.fn()} />
    </>,
  );

  const desktop = screen.getByRole('navigation', { name: 'Primary' });
  for (const label of ['Map', 'Port', 'Fleet', 'Contracts', 'Ledger']) {
    expect(within(desktop).getByRole('link', { name: label })).toBeVisible();
  }
  expect(
    within(desktop).queryByRole('link', { name: 'Shipyard' }),
  ).not.toBeInTheDocument();
  expect(
    within(desktop).queryByRole('link', { name: 'Journal' }),
  ).not.toBeInTheDocument();
  expect(
    within(desktop).getByRole('link', { name: 'Contracts' }),
  ).toHaveAttribute('aria-current', 'page');

  const mobile = screen.getByRole('navigation', {
    name: 'Mobile primary',
  });
  for (const label of ['Map', 'Port', 'Fleet']) {
    expect(within(mobile).getByRole('link', { name: label })).toBeVisible();
  }
  expect(within(mobile).getByRole('button', { name: 'More' })).toBeVisible();
  expect(
    within(mobile).queryByRole('link', { name: 'Contracts' }),
  ).not.toBeInTheDocument();
});
