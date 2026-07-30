import { PORTS_BY_ID, SHIP_CLASSES_BY_ID } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';
import type { AuthState } from '../auth/auth-types';
import type { SyncState } from '../persistence/save-sync-coordinator';

const SYNC_LABELS: Record<SyncState['status'], string> = {
  'saved-local': 'Saved locally',
  syncing: 'Syncing',
  synced: 'Synced',
  offline: 'Offline',
  conflict: 'Conflict',
  'sync-failed': 'Sync failed',
};

export function ResourceBar({
  view,
  authState,
  syncState,
  onOpenProfile,
}: {
  view: GameView;
  authState: AuthState;
  syncState: SyncState;
  onOpenProfile: () => void;
}) {
  const shipClass = SHIP_CLASSES_BY_ID[view.player.ship.classId];
  const cargoUsed = Object.values(view.player.cargo).reduce(
    (total, cargo) => total + cargo.quantity,
    0,
  );
  const day = Math.floor(view.nowHour / 24) + 1;
  const location =
    view.location.kind === 'docked'
      ? PORTS_BY_ID[view.location.portId].name
      : `To ${PORTS_BY_ID[view.location.voyage.to].name}`;
  const cargoLabel = `Cargo ${cargoUsed} of ${shipClass.cargoCapacity}`;

  const profileLabel =
    authState.status === 'authenticated'
      ? `Captain profile: ${authState.identity.email}`
      : 'Captain profile: Guest';
  const profileDisplay =
    authState.status === 'authenticated'
      ? authState.identity.email
      : 'Guest';

  return (
    <header className="command-resource-bar">
      <div className="resource-location">
        <span>{location}</span>
        <span>Day {day}</span>
      </div>

      <span
        className="resource-token"
        aria-label={`${view.player.money} Réal`}
      >
        <span aria-hidden="true">🪙</span>
        <span className="lg:hidden" aria-hidden="true">
          {view.player.money}
        </span>
        <span className="hidden lg:inline">{view.player.money} Réal</span>
      </span>

      <span
        className="resource-token"
        role="meter"
        aria-label={cargoLabel}
        aria-valuemin={0}
        aria-valuemax={shipClass.cargoCapacity}
        aria-valuenow={cargoUsed}
      >
        <span aria-hidden="true">▦</span>
        <span className="lg:hidden" aria-hidden="true">
          {cargoUsed}/{shipClass.cargoCapacity}
        </span>
        <span className="hidden lg:inline">{cargoLabel}</span>
      </span>

      <span aria-live="polite" aria-atomic="true">
        {SYNC_LABELS[syncState.status]}
      </span>

      <button
        type="button"
        aria-label={profileLabel}
        onClick={onOpenProfile}
      >
        <span aria-hidden="true">⚓</span>
        <span className="lg:hidden" aria-hidden="true">
          {profileDisplay}
        </span>
        <span className="hidden lg:inline">{profileLabel}</span>
      </button>
    </header>
  );
}
