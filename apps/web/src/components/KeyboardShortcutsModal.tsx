import { useId } from 'react';
import { Modal } from './Modal';

const SHORTCUTS = [
  { keys: '1', action: 'Open Map' },
  { keys: '2', action: 'Open Port' },
  { keys: '3', action: 'Open Shipyard' },
  { keys: '4', action: 'Open Contracts' },
  { keys: '5', action: 'Open Fleet' },
  { keys: '6', action: 'Open Ledger' },
  { keys: '7', action: 'Open Journal' },
  { keys: '?', action: 'Show this help' },
  { keys: 'Esc', action: 'Close modals' },
];

export function KeyboardShortcutsModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const headingId = useId();
  return (
    <Modal
      labelledBy={headingId}
      onClose={onClose}
      className="fixed inset-x-0 top-0 bottom-0 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[min(100%-2rem,32rem)] overflow-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-700 p-4 text-foam shadow-[inset_0_0_0_2px_var(--color-wood-900),0_6px_0_rgb(0_0_0_/_0.4)] [clip-path:polygon(0_0.375rem,0.375rem_0.375rem,0.375rem_0,calc(100%-0.375rem)_0,calc(100%-0.375rem)_0.375rem,100%_0.375rem,100%_calc(100%-0.375rem),calc(100%-0.375rem)_calc(100%-0.375rem),calc(100%-0.375rem)_100%,0.375rem_100%,0.375rem_calc(100%-0.375rem),0_calc(100%-0.375rem))]"
    >
      <h2 id={headingId} className="text-parchment">
        Keyboard shortcuts
      </h2>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className="border-b-2 border-brass p-2 text-left">Key</th>
            <th className="border-b-2 border-brass p-2 text-left">Action</th>
          </tr>
        </thead>
        <tbody>
          {SHORTCUTS.map(({ keys, action }) => (
            <tr key={keys}>
              <td className="border-b border-wood-300 p-2">
                <kbd className="rounded-frame bg-wood-900 px-2 py-1 font-mono text-brass-bright">
                  {keys}
                </kbd>
              </td>
              <td className="border-b border-wood-300 p-2">{action}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        type="button"
        className="ledger-btn mt-4"
        onClick={onClose}
      >
        <span className="ledger-btn-text">Close</span>
      </button>
    </Modal>
  );
}
