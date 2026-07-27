// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('names the game and its local-first state', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: 'Archipelago Ledger' }),
    ).toBeVisible();
    expect(screen.getByText('Local-first trading sandbox')).toBeVisible();
  });
});
