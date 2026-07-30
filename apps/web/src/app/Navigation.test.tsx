// @vitest-environment jsdom
import '../test/setup';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { MobileNavigation, Navigation, NavigationRail } from './Navigation';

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

it('keeps the legacy button navigation available until shell migration', () => {
  const onChange = vi.fn();
  render(<Navigation active="journal" onChange={onChange} />);

  const navigation = screen.getByRole('navigation', { name: 'Primary' });
  expect(
    within(navigation).getByRole('button', { name: 'Journal' }),
  ).toHaveAttribute('aria-current', 'page');

  fireEvent.click(within(navigation).getByRole('button', { name: 'Fleet' }));
  expect(onChange).toHaveBeenCalledWith('fleet');
});
