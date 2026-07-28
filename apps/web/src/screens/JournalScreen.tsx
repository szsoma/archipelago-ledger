import type { GameView } from '@archipelago/simulation';
import type { GameActions } from '../game/game-context';
import { formatHour } from '../lib/format-hour';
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
      <ol className="max-w-3xl list-disc space-y-1 bg-gradient-to-b from-parchment to-[#e6c88f] p-3 pl-6 text-ink shadow-[inset_0_0_0_2px_var(--color-wood-500),0_4px_0_rgb(0_0_0_/_0.35)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]">
        {[...view.journal].reverse().map((entry) => (
          <li
            key={entry.id}
            data-level={entry.level}
            className="border-b border-parchment-deep py-1 last:border-b-0"
          >
            {formatHour(entry.hour)}: {entry.message}
          </li>
        ))}
      </ol>
      <h3 className="mt-4">Backup</h3>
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
