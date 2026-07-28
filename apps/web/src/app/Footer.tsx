export function Footer({ onShowShortcuts }: { onShowShortcuts: () => void }) {
  return (
    <footer className="col-span-full border-t-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-700 to-wood-900 px-4 py-2 text-foam shadow-[inset_0_2px_0_rgb(247_227_161_/_0.25)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs">
        <p className="m-0">
          <kbd className="rounded-frame bg-wood-900 px-1.5 py-0.5 font-mono text-brass-bright">
            1-6
          </kbd>{' '}
          navigate ·{' '}
          <kbd className="rounded-frame bg-wood-900 px-1.5 py-0.5 font-mono text-brass-bright">
            ?
          </kbd>{' '}
          shortcuts
        </p>
        <button
          type="button"
          onClick={onShowShortcuts}
          className="ledger-btn px-3 py-1.5 text-xs"
        >
          <span className="ledger-btn-text text-xs">Shortcuts</span>
        </button>
      </div>
    </footer>
  );
}
