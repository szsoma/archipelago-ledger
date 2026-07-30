import { useState } from 'react';
import type { SaveConflict } from '../persistence/save-sync-coordinator';
import { type SaveSummary, summarizeSave } from '../persistence/save-identity';

const formatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function ConflictResolver({
  conflict,
  onResolve,
  onExport,
}: {
  conflict: SaveConflict;
  onResolve: (choice: 'local' | 'cloud') => Promise<void>;
  onExport: (branch: 'local' | 'cloud') => Promise<void>;
}) {
  const [resolving, setResolving] = useState(false);

  async function handleResolve(choice: 'local' | 'cloud') {
    setResolving(true);
    try {
      await onResolve(choice);
    } finally {
      setResolving(false);
    }
  }

  const local = summarizeSave(conflict.local);
  const remote = summarizeSave(conflict.remote);

  function renderCard(label: string, summary: SaveSummary) {
    return (
      <div className="rounded border border-gray-600 bg-gray-800 p-3 space-y-1">
        <h3 className="text-sm font-bold text-white">{label}</h3>
        <p className="text-xs text-gray-300">
          Location: {summary.location}
        </p>
        <p className="text-xs text-gray-300">Ship: {summary.ship}</p>
        <p className="text-xs text-gray-300">Day: {summary.day}</p>
        <p className="text-xs text-gray-300">
          Money: {summary.money} Réal
        </p>
        <p className="text-xs text-gray-400">
          Revision: {summary.revision}
        </p>
        <p className="text-xs text-gray-400">
          Modified: {formatter.format(summary.modifiedAt)}
        </p>
      </div>
    );
  }

  return (
    <dialog
      open
      aria-modal="true"
      onCancel={(e) => e.preventDefault()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
    >
      <div className="max-w-md rounded border border-gray-600 bg-gray-900 p-6 text-white">
        <h2 className="text-lg font-bold">Save conflict</h2>
        <p className="text-sm text-gray-300 mt-2">
          Your local save and the cloud save have diverged. Choose which to
          keep. The other will be stored as a recovery archive.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {renderCard('This device', local)}
          {renderCard('Cloud save', remote)}
        </div>

        <div className="mt-4 flex gap-2 flex-wrap">
          <button
            type="button"
            disabled={resolving}
            onClick={() => void handleResolve('local')}
            className="rounded bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {resolving ? 'Resolving…' : 'Keep this device'}
          </button>
          <button
            type="button"
            disabled={resolving}
            onClick={() => void handleResolve('cloud')}
            className="rounded bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {resolving ? 'Resolving…' : 'Use cloud save'}
          </button>
          <button
            type="button"
            disabled={resolving}
            onClick={() => void onExport('local')}
            className="rounded border border-gray-600 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 disabled:opacity-50"
          >
            Export this device
          </button>
          <button
            type="button"
            disabled={resolving}
            onClick={() => void onExport('cloud')}
            className="rounded border border-gray-600 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 disabled:opacity-50"
          >
            Export cloud save
          </button>
        </div>

        {resolving && (
          <p className="mt-2 text-sm text-blue-400" aria-live="polite">
            Resolving conflict…
          </p>
        )}
      </div>
    </dialog>
  );
}
