import * as B from '../engine/balance';
import type { SaveV1 } from '../engine/types';

export function StatusBar({ save, onMenu }: { save: SaveV1; onMenu?: () => void }) {
  const items = [
    ['Week', `${save.at.week} of ${B.WEEKS}`],
    ['Energy', `${save.energy}/${B.ENERGY_MAX}`],
    ['Coins', `${save.money}`],
    ['Jo bond', `${save.bond.c ?? 0}/${B.BOND_MAX}`],
  ];
  return (
    <header className="status">
      {items.map(([label, value]) => (
        <span key={label}>
          <small>{label}</small>
          <b>{value}</b>
        </span>
      ))}
      {/* Kept as an empty box during the rush so the strip does not jump. */}
      {onMenu ? (
        <button className="menu" aria-label="Menu" onClick={onMenu}>
          ≡
        </button>
      ) : (
        <i className="menu" />
      )}
    </header>
  );
}
