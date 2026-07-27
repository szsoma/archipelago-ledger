// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { StorageStatus } from './StorageStatus';

describe('StorageStatus', () => {
  it('explains browser risk and requests persistence only on user action', async () => {
    const user = userEvent.setup();
    const persisted = vi.fn().mockResolvedValue(false);
    const persist = vi.fn().mockResolvedValue(true);
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { persisted, persist },
    });

    render(<StorageStatus />);

    expect(
      await screen.findByText(/browser may clear local saves/i),
    ).toBeVisible();
    expect(persist).not.toHaveBeenCalled();
    await user.click(
      screen.getByRole('button', { name: 'Protect local saves' }),
    );
    expect(persist).toHaveBeenCalledOnce();
    expect(
      await screen.findByText('Local storage is protected.'),
    ).toBeVisible();
  });
});
