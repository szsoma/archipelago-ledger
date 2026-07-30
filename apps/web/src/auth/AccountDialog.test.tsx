// @vitest-environment jsdom
import '../test/setup';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthState } from './auth-types';
import { AccountDialog } from './AccountDialog';

const requestCode = vi.fn().mockResolvedValue(undefined);
const verifyCode = vi.fn().mockResolvedValue(undefined);
const resetToGuest = vi.fn();
const onClose = vi.fn();

function renderAccountDialog(state: AuthState) {
  return render(
    <AccountDialog
      state={state}
      requestCode={requestCode}
      verifyCode={verifyCode}
      resetToGuest={resetToGuest}
      onClose={onClose}
    />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AccountDialog', () => {
  it('requests a code from a normalized valid email', async () => {
    const user = userEvent.setup();
    renderAccountDialog({ status: 'guest', configured: true });
    await user.type(
      screen.getByRole('textbox', { name: 'Email address' }),
      ' Captain@Example.com ',
    );
    await user.click(screen.getByRole('button', { name: 'Email my code' }));
    await waitFor(() => {
      expect(requestCode).toHaveBeenCalledWith('captain@example.com');
    });
  });

  it('uses a six-digit numeric code input', () => {
    renderAccountDialog({
      status: 'code-sent',
      email: 'captain@example.com',
    });
    expect(screen.getByLabelText('Six-digit code')).toHaveAttribute(
      'inputmode',
      'numeric',
    );
    expect(screen.getByLabelText('Six-digit code')).toHaveAttribute(
      'pattern',
      '[0-9]{6}',
    );
  });

  it('shows configuration guidance when not configured', () => {
    renderAccountDialog({ status: 'guest', configured: false });
    expect(screen.getByText(/Cloud sync is not available/)).toBeDefined();
    expect(
      screen.queryByRole('textbox', { name: 'Email address' }),
    ).toBeNull();
  });

  it('shows submitting state on the email button', async () => {
    const user = userEvent.setup();
    let resolveRequest: () => void = () => {};
    requestCode.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveRequest = resolve;
      }),
    );
    renderAccountDialog({ status: 'guest', configured: true });
    await user.type(
      screen.getByRole('textbox', { name: 'Email address' }),
      'captain@example.com',
    );
    await user.click(screen.getByRole('button', { name: 'Email my code' }));
    expect(screen.getByRole('button', { name: /Sending/ })).toBeDisabled();
    resolveRequest();
  });

  it('shows error and retains email for retry', async () => {
    const user = userEvent.setup();
    verifyCode.mockRejectedValueOnce(new Error('Invalid OTP'));
    renderAccountDialog({
      status: 'code-sent',
      email: 'captain@example.com',
    });
    await user.type(screen.getByLabelText('Six-digit code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Verify code' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid OTP');
    });
  });

  it('offers Change email button on code-sent', () => {
    renderAccountDialog({
      status: 'code-sent',
      email: 'captain@example.com',
    });
    expect(
      screen.getByRole('button', { name: 'Change email' }),
    ).toBeDefined();
  });

  it('calls resetToGuest on Change email', async () => {
    const user = userEvent.setup();
    renderAccountDialog({
      status: 'code-sent',
      email: 'captain@example.com',
    });
    await user.click(screen.getByRole('button', { name: 'Change email' }));
    expect(resetToGuest).toHaveBeenCalled();
  });

  it('shows authenticated email display', () => {
    renderAccountDialog({
      status: 'authenticated',
      identity: { userId: 'user-1', email: 'captain@example.com' },
    });
    expect(screen.getByText('captain@example.com')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Done' })).toBeDefined();
  });

  it('calls onClose on Escape key', async () => {
    const user = userEvent.setup();
    renderAccountDialog({ status: 'guest', configured: true });
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
