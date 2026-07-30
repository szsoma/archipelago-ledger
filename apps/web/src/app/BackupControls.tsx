import type { GameView } from '@archipelago/simulation';
import { useId, useState, type ReactNode } from 'react';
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
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  async function downloadBackup(): Promise<void> {
    setIsExporting(true);
    setExportError(null);
    let url: string | undefined;

    try {
      const blob = await actions.exportBackup();
      url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `archipelago-ledger-r${view.revision}.json`;
      anchor.click();
    } catch (reason) {
      setExportError(
        reason instanceof Error ? reason.message : 'Could not export backup.',
      );
    } finally {
      if (url) URL.revokeObjectURL(url);
      setIsExporting(false);
    }
  }

  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="mt-4">
        Save recovery
      </h3>
      <button
        type="button"
        className="ledger-btn"
        disabled={isExporting}
        onClick={() => void downloadBackup()}
      >
        <span className="ledger-btn-text">Export latest save</span>
      </button>
      {exportError ? <p role="alert">{exportError}</p> : null}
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
      <h4 className="mt-4">Save safety</h4>
      <StorageStatus />
    </section>
  );
}
