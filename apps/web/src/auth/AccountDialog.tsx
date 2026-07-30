import { useState } from 'react';
import { Modal } from '../components/Modal';
import type { AuthState } from './auth-types';

export function AccountDialog({
  state,
  requestCode,
  verifyCode,
  resetToGuest,
  onClose,
}: {
  state: AuthState;
  requestCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  resetToGuest: () => void;
  onClose: () => void;
}) {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  function getHeading(): string {
    switch (state.status) {
      case 'guest':
      case 'initializing':
        return 'Sync this game';
      case 'code-sent':
      case 'verifying':
        return 'Enter your sign-in code';
      case 'authenticated':
        return 'Captain account';
      case 'error':
        return state.email ? 'Enter your sign-in code' : 'Sync this game';
    }
  }

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setLocalError(null);
    try {
      await requestCode(email.trim().toLowerCase());
      setSent(true);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Failed to send code',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setLocalError(null);
    try {
      await verifyCode(state.status === 'code-sent' || state.status === 'verifying' || state.status === 'error'
        ? (state.email ?? email)
        : email, code);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Verification failed',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleChangeEmail() {
    setCode('');
    setSent(false);
    resetToGuest();
  }

  const configured =
    state.status === 'guest'
      ? state.configured
      : state.status === 'error'
        ? state.configured
        : state.status !== 'initializing';

  return (
    <Modal labelledBy="account-heading" onClose={onClose}>
      <h2 id="account-heading" className="text-lg font-bold">
        {getHeading()}
      </h2>

      {!configured && (
        <p className="text-sm text-gray-400 mt-2">
          Cloud sync is not available. Add{' '}
          <code className="text-xs">VITE_SUPABASE_URL</code> and{' '}
          <code className="text-xs">VITE_SUPABASE_PUBLISHABLE_KEY</code> to your
          environment to enable cross-device saves.
        </p>
      )}

      {state.status === 'guest' && configured && (
        <form onSubmit={handleRequestCode} className="mt-4 space-y-3">
          <p className="text-sm text-gray-300">
            Sign in with a one-time code to back up and sync your game across
            devices.
          </p>
          <input
            type="email"
            aria-label="Email address"
            placeholder="captain@example.com"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border border-gray-600 bg-gray-800 px-3 py-2 text-sm text-white"
          />
          {sent && (
            <p className="text-sm text-green-400" aria-live="polite">
              Code sent &mdash; check your inbox
            </p>
          )}
          {localError && (
            <p className="text-sm text-red-400" role="alert">
              {localError}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Sending\u2026' : 'Email my code'}
          </button>
        </form>
      )}

      {(state.status === 'code-sent' ||
        state.status === 'verifying' ||
        (state.status === 'error' && state.email)) && (
        <form onSubmit={handleVerifyCode} className="mt-4 space-y-3">
          <p className="text-sm text-gray-300">
            We emailed a six-digit code to{' '}
            <span className="text-white">{state.email ?? email}</span>.
          </p>
          <input
            aria-label="Six-digit code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            minLength={6}
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded border border-gray-600 bg-gray-800 px-3 py-2 text-sm text-white"
          />
          {state.status === 'verifying' && (
            <p className="text-sm text-blue-400" aria-live="polite">
              Verifying your code&hellip;
            </p>
          )}
          {(state.status === 'error' || localError) && (
            <p className="text-sm text-red-400" role="alert">
              {state.status === 'error' ? state.message : localError}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Verifying\u2026' : 'Verify code'}
            </button>
            <button
              type="button"
              onClick={handleChangeEmail}
              disabled={submitting}
              className="rounded border border-gray-600 px-4 py-2 text-sm text-gray-300 hover:bg-gray-700 disabled:opacity-50"
            >
              Change email
            </button>
          </div>
        </form>
      )}

      {state.status === 'authenticated' && (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-gray-300">
            Signed in as{' '}
            <span className="text-white">{state.identity.email}</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Done
          </button>
        </div>
      )}
    </Modal>
  );
}
