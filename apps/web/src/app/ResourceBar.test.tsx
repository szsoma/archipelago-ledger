// @vitest-environment jsdom
import '../test/setup';
import { PORTS_BY_ID, SHIP_CLASSES_BY_ID } from '@archipelago/content';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ResourceBar } from './ResourceBar';

it('shows the command deck resources and captain profile control', () => {
  const view = toGameView(createWorld(42));
  view.player.cargo.grain.quantity = 12;

  render(<ResourceBar view={view} onOpenProfile={vi.fn()} />);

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
  expect(
    screen.getByRole('button', { name: 'Captain profile: Guest' }),
  ).toBeVisible();
});
