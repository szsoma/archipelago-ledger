import type { GameView } from '@archipelago/simulation';
import { useId, type ReactNode } from 'react';
import type { GameActions } from '../game/game-context';
import { StorageStatus } from '../persistence/StorageStatus';

export function BackupControls({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}): ReactNode {
  const headingId = useId();

  async function downloadBackup(): Promise<void> {
    const blob = await actions.exportBackup();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `archipelago-ledger-r${view.revision}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="mt-4">
        Save recovery
      </h3>
      <button
        type="button"
        className="ledger-btn"
        onClick={() => void downloadBackup()}
      >
        <span className="ledger-btn-text">Export latest save</span>
      </button>
      <label className="mt-4 grid gap-2 justify-items-start">
        Import a backup
        <input
          type="file"
          accept="application/json,.json"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void actions.importBackup(file);
          }}
          className="border-0 bg-transparent px-0"
        />
      </label>
      <h3 className="mt-4">Save safety</h3>
      <StorageStatus />
    </section>
  );
}
