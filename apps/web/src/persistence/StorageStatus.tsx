import { useEffect, useState } from 'react';

type PersistenceState = 'checking' | 'unsupported' | 'temporary' | 'protected';

export function StorageStatus() {
  const [state, setState] = useState<PersistenceState>('checking');

  useEffect(() => {
    let active = true;
    if (!navigator.storage?.persisted) {
      setState('unsupported');
      return;
    }
    void navigator.storage.persisted().then((persisted) => {
      if (active) setState(persisted ? 'protected' : 'temporary');
    });
    return () => {
      active = false;
    };
  }, []);

  async function requestPersistence(): Promise<void> {
    if (!navigator.storage?.persist) {
      setState('unsupported');
      return;
    }
    setState((await navigator.storage.persist()) ? 'protected' : 'temporary');
  }

  if (state === 'checking') {
    return <p aria-live="polite">Checking local save protection…</p>;
  }
  if (state === 'protected') {
    return <p aria-live="polite">Local storage is protected.</p>;
  }
  if (state === 'unsupported') {
    return (
      <p>
        This browser cannot promise persistent storage. Export backups from this
        device regularly.
      </p>
    );
  }
  return (
    <div>
      <p>
        This browser may clear local saves when storage is low. Protection
        reduces that risk but does not replace exported backups.
      </p>
      <button
        type="button"
        className="ledger-btn"
        onClick={() => void requestPersistence()}
      >
        <span className="ledger-btn-text">Protect local saves</span>
      </button>
    </div>
  );
}
