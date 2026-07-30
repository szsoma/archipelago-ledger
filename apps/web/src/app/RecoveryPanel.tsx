import { useState } from 'react';
import type { RecoveryRecord } from '../persistence/save-identity';
import { PORTS_BY_ID, SHIP_CLASSES_BY_ID } from '@archipelago/content';

const formatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

function summarize(recovery: RecoveryRecord) {
  const snapshot = recovery.snapshot;
  const location =
    snapshot.location.kind === 'docked'
      ? PORTS_BY_ID[snapshot.location.portId]?.name ?? snapshot.location.portId
      : `Sailing to ${PORTS_BY_ID[snapshot.location.voyage.to]?.name ?? snapshot.location.voyage.to}`;
  const ship =
    SHIP_CLASSES_BY_ID[snapshot.player.ship.classId]?.name ??
    snapshot.player.ship.classId;
  const day = Math.floor(snapshot.nowHour / 24) + 1;
  return { location, ship, day };
}

export function RecoveryPanel({
  recoveries,
  onRestore,
  onDelete,
  onExport,
  onClose,
}: {
  recoveries: RecoveryRecord[];
  onRestore: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onExport: (id: string) => Promise<Blob>;
  onClose: () => void;
}) {
  const [confirming, setConfirming] = useState<string | null>(null);

  if (recoveries.length === 0) {
    return (
      <div className="space-y-3">
        <h2 className="text-lg font-bold dark:text-white text-parchment">
          Recovery archives
        </h2>
        <p className="text-sm text-gray-300">
          No recovery archives yet. Archives are created automatically during
          conflict resolution and when you restore or start a new campaign.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="rounded bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
        >
          Close
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold dark:text-white text-parchment">
        Recovery archives
      </h2>

      <ul className="space-y-2">
        {recoveries.map((recovery) => {
          const summary = summarize(recovery);
          return (
            <li
              key={recovery.id}
              className="rounded border border-gray-600 bg-gray-800 p-3 space-y-1"
            >
              <p className="text-xs text-gray-400">
                {recovery.source} &middot; Revision {recovery.revision} &middot;{' '}
                {summary.location}
              </p>
              <p className="text-xs text-gray-300">
                Ship: {summary.ship} &middot; Day: {summary.day} &middot; Money:{' '}
                {recovery.snapshot.player.money} Réal
              </p>
              <p className="text-xs text-gray-400">
                {formatter.format(recovery.createdAt)}
              </p>
              <div className="flex gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    void onExport(recovery.id).then((blob) => {
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `recovery-${recovery.revision}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    });
                  }}
                  className="rounded border border-gray-600 px-2 py-1 text-xs text-gray-300 hover:bg-gray-700"
                >
                  Export
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void onRestore(recovery.id);
                  }}
                  className="rounded border border-gray-600 px-2 py-1 text-xs text-gray-300 hover:bg-gray-700"
                >
                  Restore
                </button>
                <button
                  type="button"
                  onClick={() => setConfirming(recovery.id)}
                  className="rounded border border-gray-600 px-2 py-1 text-xs text-red-400 hover:bg-gray-700"
                >
                  Delete
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {confirming && (
        <div
          role="alertdialog"
          className="rounded border border-red-600 bg-red-900/30 p-3"
        >
          <p className="text-sm text-red-300">
            Delete recovery archive revision{' '}
            {recoveries.find((r) => r.id === confirming)?.revision}?
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                void onDelete(confirming).then(() => setConfirming(null));
              }}
              className="rounded bg-red-600 px-2 py-1 text-xs text-white"
            >
              Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirming(null)}
              className="rounded border border-gray-600 px-2 py-1 text-xs text-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onClose}
        className="rounded bg-blue-600 px-3 py-2 text-sm font-semibold text-white"
      >
        Close
      </button>
    </div>
  );
}
