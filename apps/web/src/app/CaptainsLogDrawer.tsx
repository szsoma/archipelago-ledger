import { useId } from 'react';
import { Modal } from '../components/Modal';
import { IntelligencePanel } from './IntelligencePanel';
import type { CommandIntelligence } from './intelligence';

export function CaptainsLogDrawer({
  intelligence,
  onClose,
  onOpenPrices,
}: {
  intelligence: CommandIntelligence;
  onClose: () => void;
  onOpenPrices: () => void;
}) {
  const headingId = useId();

  function closeThenOpenPrices(): void {
    onClose();
    onOpenPrices();
  }

  return (
    <Modal
      labelledBy={headingId}
      onClose={onClose}
      className="fixed inset-x-0 bottom-0 m-0 ml-auto max-h-[calc(100dvh-1rem)] w-[min(100%,32rem)] overflow-auto border-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-500 to-wood-800 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-foam shadow-[inset_0_0_0_2px_var(--color-wood-900),-6px_0_0_rgb(0_0_0_/_0.4)]"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id={headingId} className="text-parchment">
          Captain&apos;s Log
        </h2>
        <button type="button" className="ledger-btn" onClick={onClose}>
          <span className="ledger-btn-text">Close</span>
        </button>
      </div>

      <IntelligencePanel
        intelligence={intelligence}
        onOpenPrices={closeThenOpenPrices}
        presentation="drawer"
      />
    </Modal>
  );
}
