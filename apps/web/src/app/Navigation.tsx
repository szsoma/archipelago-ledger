export type ScreenId = 'map' | 'port' | 'fleet' | 'ledger' | 'journal';

const destinations: { id: ScreenId; label: string }[] = [
  { id: 'map', label: 'Map' },
  { id: 'port', label: 'Port' },
  { id: 'fleet', label: 'Fleet' },
  { id: 'ledger', label: 'Ledger' },
  { id: 'journal', label: 'Journal' },
];

export function Navigation({
  active,
  onChange,
}: {
  active: ScreenId;
  onChange: (screen: ScreenId) => void;
}) {
  return (
    <nav aria-label="Primary">
      <ul className="primary-nav">
        {destinations.map((destination) => (
          <li key={destination.id}>
            <button
              type="button"
              aria-current={active === destination.id ? 'page' : undefined}
              onClick={() => onChange(destination.id)}
            >
              {destination.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
