import { PORTS_BY_ID, SHIP_CLASSES_BY_ID } from '@archipelago/content';
import type { GameView } from '@archipelago/simulation';

export function ResourceBar({
  view,
  onOpenProfile,
}: {
  view: GameView;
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

  return (
    <header className="command-resource-bar">
      <div className="resource-location">
        <span>{location}</span>
        <span>Day {day}</span>
      </div>

      <span className="resource-token" aria-label={`${view.player.money} Réal`}>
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
        Saved locally
      </span>

      <button
        type="button"
        aria-label="Captain profile: Guest"
        onClick={onOpenProfile}
      >
        <span aria-hidden="true">⚓</span>
        <span className="lg:hidden" aria-hidden="true">
          Guest
        </span>
        <span className="hidden lg:inline">Captain profile: Guest</span>
      </button>
    </header>
  );
}
