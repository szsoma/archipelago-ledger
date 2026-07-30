// @vitest-environment jsdom
import '../test/setup';
import { createWorld, toGameView } from '@archipelago/simulation';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FleetScreen } from './FleetScreen';

describe('FleetScreen', () => {
  it('provides a cargo anchor for contextual fleet navigation', () => {
    render(<FleetScreen view={toGameView(createWorld(42))} />);

    expect(
      screen.getByText(/Cargo hold is empty/).parentElement,
    ).toHaveAttribute('id', 'cargo');
  });
});
