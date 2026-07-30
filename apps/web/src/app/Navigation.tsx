import type { ReactNode } from 'react';
import { ScreenLink } from './ScreenLink';
import type { ScreenId as WorkspaceScreenId } from './screen-state';

/**
 * @deprecated Temporary compatibility for the legacy App shell.
 * Task 7 removes this union together with `Navigation`.
 */
export type ScreenId = WorkspaceScreenId | 'journal';

const railDestinations: {
  id: WorkspaceScreenId;
  label: string;
  icon: string;
}[] = [
  { id: 'map', label: 'Map', icon: '/icons/map.png' },
  { id: 'port', label: 'Port', icon: '/icons/dock.png' },
  { id: 'fleet', label: 'Fleet', icon: '/icons/coin.png' },
  { id: 'contracts', label: 'Contracts', icon: '/icons/coin.png' },
  { id: 'ledger', label: 'Ledger', icon: '/icons/coin.png' },
];

const mobileDestinations = railDestinations.slice(0, 3);

const legacyDestinations: {
  id: ScreenId;
  label: string;
  icon: string;
}[] = [
  { id: 'map', label: 'Map', icon: '/icons/map.png' },
  { id: 'port', label: 'Port', icon: '/icons/dock.png' },
  { id: 'shipyard', label: 'Shipyard', icon: '/icons/coin.png' },
  { id: 'contracts', label: 'Contracts', icon: '/icons/coin.png' },
  { id: 'fleet', label: 'Fleet', icon: '/icons/coin.png' },
  { id: 'ledger', label: 'Ledger', icon: '/icons/coin.png' },
  { id: 'journal', label: 'Journal', icon: '/icons/coin.png' },
];

function DestinationIcon({ src }: { src: string }): ReactNode {
  return (
    <img
      src={src}
      alt=""
      className="h-5 w-5 render-pixelated"
      width={20}
      height={20}
      loading="lazy"
    />
  );
}

/**
 * @deprecated Temporary compatibility for the legacy App shell.
 * Task 7 replaces this component with `NavigationRail` and `MobileNavigation`.
 */
export function Navigation({
  active,
  onChange,
}: {
  active: ScreenId;
  onChange: (screen: ScreenId) => void;
}): ReactNode {
  return (
    <nav
      aria-label="Primary"
      className="fixed right-0 bottom-0 left-0 z-50 border-t-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-700 to-wood-900 pb-[env(safe-area-inset-bottom)] shadow-[inset_0_2px_0_rgb(247_227_161_/_0.25)] lg:static lg:col-start-1 lg:row-start-2 lg:border-r-(--spacing-frame-border) lg:border-t-0 lg:bg-gradient-to-r"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-6 gap-1 p-2 lg:w-auto lg:grid-cols-1 lg:content-start lg:gap-2 lg:p-3">
        {legacyDestinations.map((destination) => {
          const isActive = active === destination.id;
          return (
            <li key={destination.id}>
              <button
                type="button"
                aria-label={destination.label}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onChange(destination.id)}
                className={`ledger-btn w-full flex-col gap-1 px-2 py-2 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 ${
                  isActive ? '[&_.ledger-btn-text]:text-gold-light' : ''
                }`}
              >
                <span className="ledger-btn-text flex flex-col items-center gap-1 leading-none lg:flex-row">
                  <DestinationIcon src={destination.icon} />
                  <span className="text-[0.55rem] leading-none max-[26rem]:hidden lg:inline lg:text-sm">
                    {destination.label}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function NavigationRail({
  active,
}: {
  active: WorkspaceScreenId;
}): ReactNode {
  return (
    <nav
      aria-label="Primary"
      className="command-navigation-rail hidden border-r-(--spacing-frame-border) border-brass bg-gradient-to-r from-wood-700 to-wood-900 shadow-[inset_-2px_0_0_rgb(247_227_161_/_0.25)] lg:block"
    >
      <ul className="grid content-start gap-2 p-3">
        {railDestinations.map((destination) => (
          <li key={destination.id}>
            <ScreenLink
              screen={destination.id}
              current={active === destination.id}
              className="ledger-btn w-full justify-start gap-3 px-4"
            >
              <span className="ledger-btn-text flex items-center gap-3">
                <DestinationIcon src={destination.icon} />
                <span>{destination.label}</span>
              </span>
            </ScreenLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function MobileNavigation({
  active,
  onOpenMore,
}: {
  active: WorkspaceScreenId;
  onOpenMore: () => void;
}): ReactNode {
  return (
    <nav
      aria-label="Mobile primary"
      className="command-mobile-navigation fixed right-0 bottom-0 left-0 z-50 border-t-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-700 to-wood-900 pb-[env(safe-area-inset-bottom)] shadow-[inset_0_2px_0_rgb(247_227_161_/_0.25)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-4 gap-1 p-2">
        {mobileDestinations.map((destination) => (
          <li key={destination.id}>
            <ScreenLink
              screen={destination.id}
              current={active === destination.id}
              className="ledger-btn w-full flex-col gap-1 px-2 py-2"
            >
              <span className="ledger-btn-text flex flex-col items-center gap-1 leading-none">
                <DestinationIcon src={destination.icon} />
                <span className="text-[0.65rem] leading-none">
                  {destination.label}
                </span>
              </span>
            </ScreenLink>
          </li>
        ))}
        <li>
          <button
            type="button"
            className="ledger-btn w-full flex-col gap-1 px-2 py-2"
            onClick={onOpenMore}
          >
            <span className="ledger-btn-text flex flex-col items-center gap-1 leading-none">
              <DestinationIcon src="/icons/coin.png" />
              <span className="text-[0.65rem] leading-none">More</span>
            </span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
