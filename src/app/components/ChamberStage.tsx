import { PUZZLE_KINDS, isCountermeasure } from '../../engine';
import type { View, ViewNode } from '../../engine';
import { Icon, iconFor } from '../icons';
import { TYPE_LABEL } from '../labels';
import { PuzzlePanel } from './PuzzlePanel';

/** An icon per puzzle kind, so the features read at a glance. */
const KIND_ICON: Record<string, string> = {
  memory: 'face/eye',
  chimes: 'face/bell',
  mural: 'face/castle',
  channels: 'face/drop',
  plates: 'face/star',
  mirrors: 'face/sunbeams',
  bells: 'face/candle',
  riddle: 'face/hand',
  scales: 'face/chalice',
  statues: 'face/crown',
  inlay: 'face/gem',
  pour: 'face/amphora',
  ferry: 'face/canoe',
  weave: 'face/reed',
  stones: 'face/stone-pile',
  arrange: 'face/stone-tablet',
  linked: 'face/gears',
  twin: 'face/shaking-hands',
  runes: 'module/security',
};

/**
 * The chamber as the party sees it: every feature they have found along the
 * top, and the chosen one's puzzle laid out large, so the whole table can work
 * it together. Checks, forcing and traps stay in the side panel.
 */
export function ChamberStage({
  view,
  gm,
  selectedId,
  onSelect,
  canAct,
  sound,
  onMove,
  onSolve,
  onReset,
}: {
  view: View;
  gm: boolean;
  selectedId: string | null;
  onSelect(id: string): void;
  canAct: boolean;
  sound: boolean;
  onMove(nodeId: string, move: unknown): void;
  onSolve(nodeId: string, answer: unknown): void;
  onReset(nodeId: string): void;
}) {
  const features = view.nodes.filter((n) => n.type !== 'entry' && n.type !== 'trace' && !isCountermeasure(n.type) && n.type !== 'threat');
  const withPuzzle = features.filter((n) => n.puzzle);
  const chosen: ViewNode | undefined = features.find((n) => n.id === selectedId) ?? withPuzzle.find((n) => !n.unlocked) ?? withPuzzle[0] ?? features[0];
  const status = (n: ViewNode) =>
    n.unlocked ? (n.puzzle ? 'solved' : 'open') : n.puzzle?.solved ? 'solved, check left' : n.puzzle ? (PUZZLE_KINDS.find((k) => k.id === n.puzzle!.kind)?.label ?? 'puzzle') : 'closed';
  return (
    <div
      className="chamber"
      onPointerMove={(e) => {
        // Carry the lantern: a pool of warm light follows the pointer over the chamber.
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--lx', `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty('--ly', `${e.clientY - r.top}px`);
      }}
    >
      <nav className="chamber__features" aria-label="Features of the chamber">
        {features.length === 0 && <p className="hint">Nothing found yet.</p>}
        {features.map((n) => (
          <button
            key={n.id}
            type="button"
            className={`feature ${n.id === chosen?.id ? 'is-on' : ''} ${n.unlocked ? 'is-open' : ''} ${n.gm?.hidden && gm ? 'is-hidden' : ''}`}
            onClick={() => onSelect(n.id)}
            aria-pressed={n.id === chosen?.id}
          >
            <Icon name={(n.puzzle && KIND_ICON[n.puzzle.kind]) || iconFor({ type: n.type, variant: n.variant, skill: n.skill })} />
            <span className="feature__name">{n.name}</span>
            <span className="feature__state">{status(n)}</span>
          </button>
        ))}
      </nav>
      {chosen && (
        <section className="chamber__body" aria-label={chosen.name}>
          <h2 className="chamber__title">
            {chosen.name} <small>{TYPE_LABEL[chosen.type]}</small>
          </h2>
          {chosen.puzzle && !chosen.unlocked && !chosen.puzzle.solved && (
            <PuzzlePanel
              puzzle={chosen.puzzle}
              answer={chosen.gm?.puzzle}
              canAct={canAct && chosen.puzzle.workable}
              sound={sound}
              onSolve={(a) => onSolve(chosen.id, a)}
              onMove={(m) => onMove(chosen.id, m)}
            />
          )}
          {chosen.puzzle && !chosen.unlocked && !chosen.puzzle.workable && !chosen.puzzle.solved && (
            <p className="hint">{chosen.puzzle.mode === 'and' ? 'Make the check in the side panel first.' : 'This cannot be worked yet: something else must be opened first.'}</p>
          )}
          {chosen.puzzle?.solved && !chosen.unlocked && <p className="hint">The puzzle is solved. One check in the side panel and it opens.</p>}
          {chosen.unlocked && (
            <div className="chamber__solved">
              <p className="glow">{chosen.puzzle ? 'Solved.' : 'Open.'}</p>
              {chosen.content && <pre className="file">{chosen.content}</pre>}
            </div>
          )}
          {!chosen.puzzle && !chosen.unlocked && <p className="hint">No puzzle here: use the side panel to pick, force or study it.</p>}
          {gm && chosen.gm?.puzzle?.board && (
            <p>
              <button type="button" className="btn btn--small" onClick={() => onReset(chosen.id)}>
                Reset this puzzle's board
              </button>
            </p>
          )}
        </section>
      )}
    </div>
  );
}
