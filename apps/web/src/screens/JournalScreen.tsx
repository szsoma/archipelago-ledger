import type { GameView } from '@archipelago/simulation';
import type { GameActions } from '../game/game-context';
import { StorageStatus } from '../persistence/StorageStatus';

export function JournalScreen({
  view,
  actions,
}: {
  view: GameView;
  actions: GameActions;
}) {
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
    <section aria-labelledby="journal-heading">
      <h2 id="journal-heading">Journal</h2>
      <ol reversed>
        {[...view.journal].reverse().map((entry) => (
          <li key={entry.id} data-level={entry.level}>
            Hour {entry.hour}: {entry.message}
          </li>
        ))}
      </ol>
      <h3>Backup</h3>
      <button type="button" onClick={() => void downloadBackup()}>
        Export latest save
      </button>
      <label>
        Import a backup
        <input
          type="file"
          accept="application/json,.json"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void actions.importBackup(file);
          }}
        />
      </label>
      <h3>Save safety</h3>
      <StorageStatus />
    </section>
  );
}
