// @vitest-environment jsdom
import '../test/setup';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SignOutGuard } from './SignOutGuard';

describe('SignOutGuard', () => {
  it('shows the three action buttons', () => {
    render(
      <SignOutGuard
        onRetry={vi.fn()}
        onExport={vi.fn()}
        onCancel={vi.fn()}
        busy={false}
      />,
    );
    expect(screen.getByText('Retry Sync')).toBeDefined();
    expect(screen.getByText('Export Backup')).toBeDefined();
    expect(screen.getByText('Cancel Sign-out')).toBeDefined();
  });

  it('calls onRetry when Retry Sync is clicked', async () => {
    const onRetry = vi.fn().mockResolvedValue(undefined);
    render(
      <SignOutGuard
        onRetry={onRetry}
        onExport={vi.fn()}
        onCancel={vi.fn()}
        busy={false}
      />,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Retry Sync' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('calls onCancel when Cancel Sign-out is clicked', async () => {
    const onCancel = vi.fn();
    render(
      <SignOutGuard
        onRetry={vi.fn()}
        onExport={vi.fn()}
        onCancel={onCancel}
        busy={false}
      />,
    );
    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'Cancel Sign-out' }),
    );
    expect(onCancel).toHaveBeenCalled();
  });

  it('disables buttons when busy', () => {
    render(
      <SignOutGuard
        onRetry={vi.fn()}
        onExport={vi.fn()}
        onCancel={vi.fn()}
        busy={true}
      />,
    );
    expect(screen.getByRole('button', { name: 'Retry Sync' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Export Backup' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Cancel Sign-out' }),
    ).toBeDisabled();
  });
});
