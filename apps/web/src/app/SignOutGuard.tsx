export function SignOutGuard({
  onRetry,
  onExport,
  onCancel,
  busy,
}: {
  onRetry: () => Promise<void>;
  onExport: () => Promise<void>;
  onCancel: () => void;
  busy: boolean;
}) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold dark:text-white text-parchment">
        Unsynchronized changes
      </h2>
      <p className="text-sm text-gray-300">
        Your latest changes have not been saved to the cloud. Signing out now
        will discard them from the cloud but keep them locally.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void onRetry();
          }}
          className="rounded bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Retry Sync
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void onExport();
          }}
          className="rounded border border-gray-600 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 disabled:opacity-50"
        >
          Export Backup
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="rounded border border-gray-600 px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 disabled:opacity-50"
        >
          Cancel Sign-out
        </button>
      </div>
    </div>
  );
}
