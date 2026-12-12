import { COMPLICATIONS, defaultDeck } from '../../engine';
import type { Encounter } from '../../engine';

/**
 * Optional table extras for a lock: the timing bar, heist planning, the
 * complications deck and tells. All off unless the GM turns them on. The
 * same settings as Genesis Terminal (which has a rival hacker instead of tells).
 */
export function ExtrasSettings({ encounter, onChange }: { encounter: Encounter; onChange(patch: Partial<Encounter>): void }) {
  const int = (v: string, lo: number, hi: number, dflt: number) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt;
  };
  const on = !!(encounter.timingBar || encounter.planning || encounter.complications || encounter.tells);
  const deck = encounter.complications;
  const fallback = defaultDeck(encounter.ruleset.id);
  const chosen = new Set(deck?.cards?.length ? deck.cards : fallback.map((c) => c.id));
  // This rule set's own cards first, then the other deck's, which can be mixed in.
  const cards = [...fallback, ...COMPLICATIONS.filter((c) => !fallback.includes(c))];
  return (
    <details className="panel" open={on}>
      <summary>Table extras: timing bar, planning, complications, tells</summary>
      <p className="hint">All optional. Minigames give an edge (advantage or a bonus); the roll still decides.</p>
      <label className="check">
        <input type="checkbox" checked={!!encounter.timingBar} onChange={(e) => onChange({ timingBar: e.target.checked || undefined })} /> Timing bar on pick checks
      </label>
      <p className="hint">Before a pick, the lockpicker may stop the sweeping pick in the sweet spot. Inside: advantage. Harder DCs make the spot smaller.</p>

      <label className="check">
        <input type="checkbox" checked={!!encounter.planning} onChange={(e) => onChange({ planning: e.target.checked ? { rolls: 3, dc: 12 } : undefined })} /> Heist planning before the attempt
      </label>
      {encounter.planning && (
        <div className="inline-form">
          <label className="field field--inline">
            Scouting checks
            <input type="number" min={1} max={10} value={encounter.planning.rolls} onChange={(e) => onChange({ planning: { ...encounter.planning!, rolls: int(e.target.value, 1, 10, 3) } })} />
          </label>
          <label className="field field--inline">
            DC
            <input type="number" min={1} max={40} value={encounter.planning.dc} onChange={(e) => onChange({ planning: { ...encounter.planning!, dc: int(e.target.value, 1, 40, 12) } })} />
          </label>
        </div>
      )}
      <p className="hint">The party cases the place first. Each success is intel to spend: learn about a part, file a pick to fit (DC −2), a puzzle hint, or an inside tip (advantage on the first pick). Patrols wait until you start the attempt.</p>

      <label className="check">
        <input type="checkbox" checked={!!deck} onChange={(e) => onChange({ complications: e.target.checked ? { every: 2 } : undefined })} /> Complications deck
      </label>
      {deck && (
        <>
          <label className="field field--inline">
            Draw every (rounds, 0 = only when you draw)
            <input type="number" min={0} max={20} value={deck.every} onChange={(e) => onChange({ complications: { ...deck, every: int(e.target.value, 0, 20, 2) } })} />
          </label>
          <div className="mods">
            {cards.map((c) => (
              <label key={c.id} className={`check ${fallback.includes(c) ? '' : 'check--other'}`} title={c.text}>
                <input
                  type="checkbox"
                  checked={chosen.has(c.id)}
                  onChange={(e) => {
                    const next = new Set(chosen);
                    if (e.target.checked) next.add(c.id);
                    else next.delete(c.id);
                    const picked = cards.map((x) => x.id).filter((id) => next.has(id));
                    const same = picked.length === fallback.length && fallback.every((x) => next.has(x.id));
                    onChange({ complications: { ...deck, cards: same ? undefined : picked.length ? picked : [c.id] } });
                  }}
                />
                {c.title}
              </label>
            ))}
          </div>
        </>
      )}
      <p className="hint">A random twist each draw: rising water, rolling fog, a settling floor, a guard change, steady hands... Everyone sees the card. Faded cards come from the other deck (locks or chambers) and can be mixed in.</p>

      <label className="check">
        <input type="checkbox" checked={!!encounter.tells} onChange={(e) => onChange({ tells: e.target.checked || undefined })} /> Sound and feel tells
      </label>
      <p className="hint">Players may listen to a part (Wisdom (Perception), DC 5 below the pick, once per part) and tap back its click rhythm for advantage on the check. Success tells them something true (a false set, a guarding trap, how hard the pin is) and gives advantage on the next pick of it.</p>
    </details>
  );
}
