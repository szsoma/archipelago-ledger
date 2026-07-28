export type ScreenId =
  | 'map'
  | 'port'
  | 'shipyard'
  | 'contracts'
  | 'fleet'
  | 'ledger'
  | 'journal';

const destinations: { id: ScreenId; label: string; icon: string }[] = [
  { id: 'map', label: 'Map', icon: '/icons/map.png' },
  { id: 'port', label: 'Port', icon: '/icons/dock.png' },
  { id: 'shipyard', label: 'Shipyard', icon: '/icons/coin.png' },
  { id: 'contracts', label: 'Contracts', icon: '/icons/coin.png' },
  { id: 'fleet', label: 'Fleet', icon: '/icons/coin.png' },
  { id: 'ledger', label: 'Ledger', icon: '/icons/coin.png' },
  { id: 'journal', label: 'Journal', icon: '/icons/coin.png' },
];

export function Navigation({
  active,
  onChange,
}: {
  active: ScreenId;
  onChange: (screen: ScreenId) => void;
}) {
  return (
    <nav
      aria-label="Primary"
      className="fixed right-0 bottom-0 left-0 z-50 border-t-(--spacing-frame-border) border-brass bg-gradient-to-b from-wood-700 to-wood-900 pb-[env(safe-area-inset-bottom)] shadow-[inset_0_2px_0_rgb(247_227_161_/_0.25)] lg:static lg:col-start-1 lg:row-start-2 lg:border-r-(--spacing-frame-border) lg:border-t-0 lg:bg-gradient-to-r"
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-6 gap-1 p-2 lg:w-auto lg:grid-cols-1 lg:content-start lg:gap-2 lg:p-3">
        {destinations.map((destination) => {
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
                  <img
                    src={destination.icon}
                    alt=""
                    className="h-5 w-5 render-pixelated"
                    width={20}
                    height={20}
                    loading="lazy"
                  />
                  <span className="text-[0.55rem] leading-none max-[26rem]:hidden lg:text-sm lg:inline">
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
