// @vitest-environment jsdom
import '../test/setup';
import { PORTS_BY_ID, SHIP_CLASSES_BY_ID } from '@archipelago/content';
import { createWorld, depart, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { ResourceBar } from './ResourceBar';

it('shows the command deck resources and opens the captain profile', async () => {
  const user = userEvent.setup();
  const onOpenProfile = vi.fn();
  const view = toGameView(createWorld(42));
  view.player.cargo.grain.quantity = 12;

  render(
    <ResourceBar
      view={view}
      authState={{ status: 'guest', configured: false }}
      syncState={{ status: 'saved-local' }}
      onOpenProfile={onOpenProfile}
    />,
  );

  if (view.location.kind !== 'docked') {
    throw new Error('Test expects a docked starting location');
  }
  const shipClass = SHIP_CLASSES_BY_ID[view.player.ship.classId];

  expect(
    screen.getByText(PORTS_BY_ID[view.location.portId].name),
  ).toBeVisible();
  expect(screen.getByText('Day 1')).toBeVisible();
  expect(screen.getByText(`${view.player.money} Réal`)).toBeVisible();
  expect(
    screen.getByLabelText(`Cargo 12 of ${shipClass.cargoCapacity}`),
  ).toBeVisible();
  expect(
    screen.getByText(`Cargo 12 of ${shipClass.cargoCapacity}`),
  ).toBeVisible();
  expect(screen.getByText('Saved locally')).toBeVisible();
  const profileButton = screen.getByRole('button', {
    name: 'Captain profile: Guest',
  });
  expect(profileButton).toBeVisible();

  await user.click(profileButton);

  expect(onOpenProfile).toHaveBeenCalledTimes(1);
});

it('shows an at-sea destination', () => {
  const destination = 'coral-reach';
  const view = toGameView(depart(createWorld(42), destination));

  render(
    <ResourceBar
      view={view}
      authState={{ status: 'guest', configured: false }}
      syncState={{ status: 'saved-local' }}
      onOpenProfile={vi.fn()}
    />,
  );

  expect(screen.getByText(`To ${PORTS_BY_ID[destination].name}`)).toBeVisible();
});
