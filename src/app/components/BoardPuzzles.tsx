import { Fragment, useEffect, useRef, useState } from 'react';
import { CELL, CHIME_NAMES, FACING, MEMORY_FACES, MURAL_PICTURES, PLATE_GLYPHS, bellSolution, channelPath, neighbour, pieceCells, plateRoute, pourSolution, rotateShape, ferrySolution, stonesBestTake, arrangeSolution, linkedSolution } from '../../engine';
import type {
  ArrangeSpec,
  ArrangeView,
  LinkedSpec,
  LinkedView,
  TwinView,
  BellsSpec,
  BellsView,
  BoardView,
  ChannelsSpec,
  ChannelsView,
  ChimesSpec,
  ChimesView,
  FerrySpec,
  FerryStep,
  FerryView,
  StonesSpec,
  StonesView,
  WeaveSpec,
  WeaveView,
  MemorySpec,
  MemoryView,
  MirrorsSpec,
  MirrorsView,
  MuralView,
  PlatesSpec,
  PlatesView,
  Puzzle,
  InlaySpec,
  InlayView,
  PourSpec,
  PourStep,
  PourView,
  ScalesSpec,
  ScalesView,
  StatuesSpec,
  StatuesView,
} from '../../engine';
import { Icon } from '../icons';
import type { play } from '../sound';

/**
 * Chamber puzzles as boards to touch. Every click is one move sent to the
 * server (or applied locally at the table), so everyone sees the same board.
 * The GM also gets the solution drawn faintly on top.
 */

type Tap = (cue: Parameters<typeof play>[0]) => void;

interface BoardProps<V> {
  b: V;
  /** GM only: the whole puzzle, solution included. */
  answer?: Puzzle;
  canAct: boolean;
  sound: boolean;
  tap: Tap;
  onMove(move: unknown): void;
}

export function BoardPanel(props: BoardProps<BoardView>) {
  const { b } = props;
  switch (b.kind) {
    case 'memory':
      return <Memory {...props} b={b} />;
    case 'chimes':
      return <Chimes {...props} b={b} />;
    case 'mural':
      return <Mural {...props} b={b} />;
    case 'channels':
      return <Channels {...props} b={b} />;
    case 'plates':
      return <Plates {...props} b={b} />;
    case 'mirrors':
      return <Mirrors {...props} b={b} />;
    case 'bells':
      return <Bells {...props} b={b} />;
    case 'scales':
      return <Scales {...props} b={b} />;
    case 'statues':
      return <Statues {...props} b={b} />;
    case 'inlay':
      return <Inlay {...props} b={b} />;
    case 'pour':
      return <Pour {...props} b={b} />;
    case 'ferry':
      return <Ferry {...props} b={b} />;
    case 'weave':
      return <Weave {...props} b={b} />;
    case 'stones':
      return <Stones {...props} b={b} />;
    case 'arrange':
      return <Arrange {...props} b={b} />;
    case 'linked':
      return <Linked {...props} b={b} />;
    case 'twin':
      return <Twin {...props} b={b} />;
  }
}

/** One line for the GM about the solution; the rest is drawn on the board. */
export function boardAnswerText(p: Puzzle): string {
  const s = p.board as unknown as Record<string, unknown> | undefined;
  if (!s) return '';
  switch (p.kind) {
    case 'memory':
      return 'faces are drawn faintly on the tiles.';
    case 'chimes':
      return (s as unknown as ChimesSpec).sequence.map((t) => CHIME_NAMES[t]).join(', ');
    case 'mural':
      return `${MURAL_PICTURES[(s as unknown as { picture: number }).picture] ?? 'the picture'}; tile numbers show where each belongs.`;
    case 'channels':
      return 'the channel is outlined on the board; turn those stones until the flow runs through.';
    case 'plates':
      return `safe glyphs: ${(s as unknown as PlatesSpec).safe.map((g) => PLATE_GLYPHS[g]).join(', ')}. Safe plates are marked.`;
    case 'mirrors':
      return 'each mirror\'s right angle is drawn faintly.';
    case 'bells':
      return 'the pulls that solve it from here are marked.';
    case 'scales': {
      const sc = s as unknown as ScalesSpec;
      return `weights ${sc.items.map((it, i) => `${it} ${sc.weights[i]}`).join(', ')}; counterweight ${sc.counterweight}.`;
    }
    case 'statues': {
      const st = s as unknown as StatuesSpec;
      return st.names.map((n, i) => `${n} faces ${FACING[st.solution[i]!]}`).join(', ') + '.';
    }
    case 'inlay':
      return 'where each piece goes is outlined on the board.';
    case 'ferry': {
      const fs = s as unknown as FerrySpec;
      return `${(ferrySolution(fs, fs.items.map(() => false), false) ?? []).length} crossings at best; the ones that solve it from here are listed under the board.`;
    }
    case 'weave':
      return `${(s as unknown as WeaveSpec).picture}; the reeds are drawn faintly on the lattice.`;
    case 'stones': {
      const ss = s as unknown as StonesSpec;
      const t = stonesBestTake(ss, ss.piles);
      return t ? `open with ${t.take} from pile ${t.pile + 1}, then keep the position losing for ${ss.opponent}${ss.piles.length > 1 && ss.maxTake === 0 && ss.lastWins ? ' (make the piles XOR to zero)' : ''}.` : 'no winning start.';
    }
    case 'arrange': {
      const as = s as unknown as ArrangeSpec;
      const sol = arrangeSolution(as);
      if (!sol) return 'no arrangement works.';
      return as.slots.map((sl, i) => `${sl.label}: ${sol[i] === null ? (sl.accept.length ? '(left wrong)' : 'empty') : as.tokens[sol[i]!]}`).join('; ') + (as.check === 'commit' && as.need ? ` (${as.need} right is enough)` : '') + '.';
    }
    case 'linked': {
      const ls = s as unknown as LinkedSpec;
      const sol = linkedSolution(ls, ls.start) ?? [];
      const count = ls.levers.map((l, i) => [l.name, sol.filter((x) => x === i).length] as const).filter(([, n]) => n > 0);
      return `${sol.length} pulls at best: ${count.map(([n, k]) => `${n} ${k === 1 ? 'once' : `${k} times`}`).join(', ')}, in any order.`;
    }
    case 'twin':
      return 'two players, one at each lever, pulling within the window. Any sound plan for timing it should work.';
    case 'pour': {
      const ps = s as unknown as PourSpec;
      return `${(pourSolution(ps, ps.start) ?? []).map(pourText).join(', ')}, then offer the urn holding ${ps.target}.`;
    }
    default:
      return '';
  }
}

// ---------------------------------------------------------------- memory

function Memory({ b, answer, canAct, tap, onMove }: BoardProps<MemoryView>) {
  const spec = answer?.board as MemorySpec | undefined;
  return (
    <>
      <div className="board-memory" style={{ gridTemplateColumns: `repeat(${b.cols}, 1fr)` }} role="group" aria-label="Memory tiles">
        {b.faces.map((f, i) => {
          const up = f !== null;
          const ghost = !up && spec ? spec.faces[i] : null;
          const name = f !== null ? MEMORY_FACES[f] : ghost !== null && ghost !== undefined ? MEMORY_FACES[ghost] : null;
          const state = b.matched[i] ? 'is-matched' : b.up.includes(i) ? 'is-up' : b.glimpsed[i] ? 'is-glimpsed' : up ? 'is-up' : '';
          return (
            <button
              key={i}
              type="button"
              className={`tile ${state} ${ghost !== null && ghost !== undefined ? 'is-ghost' : ''}`}
              disabled={!canAct || b.matched[i] || (b.up.includes(i) && b.up.length < 2)}
              aria-label={up ? `Tile ${i + 1}: ${name}` : `Tile ${i + 1}, face down`}
              onClick={() => {
                tap('click');
                onMove({ flip: i });
              }}
            >
              {name ? <Icon name={`face/${name}`} /> : <span className="tile__back" aria-hidden />}
            </button>
          );
        })}
      </div>
      <p className="board__status">
        Pairs found: {b.matched.filter(Boolean).length / 2} of {b.faces.length / 2}. Misses: {b.misses}.
      </p>
    </>
  );
}

// ---------------------------------------------------------------- chimes

const CHIME_FREQ = [131, 175, 220, 294, 392, 523];

function useChime(sound: boolean) {
  const ctx = useRef<AudioContext | null>(null);
  return (tone: number) => {
    if (!sound || typeof AudioContext === 'undefined') return;
    ctx.current ??= new AudioContext();
    const a = ctx.current;
    const t = a.currentTime;
    for (const [mult, gain] of [
      [1, 0.25],
      [2.76, 0.08],
      [5.4, 0.04],
    ] as const) {
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = 'sine';
      o.frequency.value = (CHIME_FREQ[tone] ?? 220) * mult;
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(g).connect(a.destination);
      o.start(t);
      o.stop(t + 1.7);
    }
  };
}

function Chimes({ b, canAct, sound, onMove }: BoardProps<ChimesView>) {
  const [lit, setLit] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const chime = useChime(sound);
  const timers = useRef<number[]>([]);
  const playTune = () => {
    timers.current.forEach(clearTimeout);
    setPlaying(true);
    timers.current = b.tune.flatMap((t, k) => [
      window.setTimeout(() => {
        setLit(t);
        chime(t);
      }, 600 + k * 750),
      window.setTimeout(() => setLit(null), 600 + k * 750 + 450),
    ]);
    timers.current.push(window.setTimeout(() => setPlaying(false), 600 + b.tune.length * 750));
  };
  // The statue plays whenever the tune changes (a new round, a sour note, a replay).
  useEffect(() => {
    playTune();
    return () => timers.current.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b.plays]);
  return (
    <>
      <div className="board-chimes" role="group" aria-label="Chimes">
        {Array.from({ length: b.tones }, (_, t) => (
          <button
            key={t}
            type="button"
            className={`chime chime--${t} ${lit === t ? 'is-lit' : ''}`}
            disabled={!canAct || playing}
            onClick={() => {
              chime(t);
              setLit(t);
              window.setTimeout(() => setLit((x) => (x === t ? null : x)), 300);
              onMove({ tone: t });
            }}
          >
            <Icon name="face/bell" />
            <span>{CHIME_NAMES[t]}</span>
          </button>
        ))}
      </div>
      <p className="board__status">
        Round: {b.stage} of {b.length} notes. You have answered {b.entered} of {b.stage}.{' '}
        <button type="button" className="btn btn--small" disabled={!canAct || playing} onClick={() => onMove({ replay: true })}>
          Ask it to play again
        </button>
      </p>
      {b.carved.some((c) => c !== null) && (
        <p className="puzzle__known-row">
          Carved on the plinth:{' '}
          {b.carved.map((c, i) => (
            <span key={i} className="puzzle__slot" title={c === null ? 'unknown' : CHIME_NAMES[c]}>
              {c === null ? '?' : c + 1}
            </span>
          ))}
        </p>
      )}
    </>
  );
}

// ---------------------------------------------------------------- mural

/** Original mural pictures, drawn on a 300 x 300 board. */
function MuralPicture({ picture }: { picture: number }) {
  if (picture === 1)
    return (
      <g>
        <rect width="300" height="300" fill="#2a3b2a" />
        <rect y="220" width="300" height="80" fill="#3d3222" />
        <rect x="132" y="120" width="36" height="120" fill="#4a321f" />
        <circle cx="150" cy="95" r="80" fill="#365a2c" />
        <circle cx="95" cy="120" r="45" fill="#2f4f27" />
        <circle cx="205" cy="120" r="45" fill="#2f4f27" />
        <circle cx="150" cy="50" r="40" fill="#43703a" />
        <path d="M92 270 v-50 q0 -18 14 -18 q14 0 14 18 v50 z" fill="#7a2f2a" />
        <circle cx="106" cy="190" r="12" fill="#d9b48a" />
        <path d="M94 180 l4 -14 l8 9 l8 -9 l4 14 z" fill="#e0b13a" />
        <circle cx="240" cy="40" r="14" fill="#efe0a8" />
        <path d="M30 240 q20 -15 40 0 M200 250 q30 -20 60 0" stroke="#5c4a30" strokeWidth="6" fill="none" />
      </g>
    );
  if (picture === 2)
    return (
      <g>
        <rect width="300" height="300" fill="#121a2e" />
        <rect y="150" width="300" height="150" fill="#0d2a33" />
        <circle cx="150" cy="80" r="45" fill="#e8e1c4" />
        <circle cx="170" cy="70" r="40" fill="#121a2e" />
        <ellipse cx="150" cy="220" rx="45" ry="16" fill="#9fb8b0" opacity="0.6" />
        {[170, 195, 240, 270].map((y, i) => (
          <path key={y} d={`M${10 + i * 12} ${y} q35 -12 70 0 t70 0 t70 0 t70 0`} stroke="#3c7b84" strokeWidth="4" fill="none" />
        ))}
        {[30, 70, 230, 260, 110].map((x, i) => (
          <circle key={x} cx={x} cy={20 + i * 22} r="2.5" fill="#fff8d8" />
        ))}
        <path d="M0 150 l40 -30 l30 20 l40 -40 l35 50 z" fill="#1d2740" />
      </g>
    );
  return (
    <g>
      <rect width="300" height="300" fill="#3b1f17" />
      <circle cx="225" cy="70" r="38" fill="#e9a23b" />
      <path d="M0 300 L90 120 L150 210 L205 140 L300 300 z" fill="#2b221d" />
      <path d="M90 120 l-20 40 h40 z M205 140 l-15 30 h30 z" fill="#d8cbb3" />
      <path
        d="M40 90 q30 -40 70 -20 q15 -25 40 -15 l-10 12 q20 5 30 20 l-25 -5 q-10 25 -40 25 q-30 0 -45 15 q5 -20 -20 -32 z"
        fill="#6e1d16"
      />
      <path d="M85 70 l-30 -35 l45 20 z M120 60 l5 -45 l18 40 z" fill="#8f2a1f" />
      <circle cx="148" cy="52" r="3" fill="#f3d27a" />
      <path d="M0 300 h300 v-30 q-60 -15 -150 0 t-150 0 z" fill="#1a1411" />
    </g>
  );
}

function Mural({ b, answer, canAct, tap, onMove }: BoardProps<MuralView>) {
  const n = b.size;
  const gap = n * n - 1;
  const cell = 300 / n;
  const gapAt = b.tiles.indexOf(gap);
  return (
    <>
      <div className="board-mural" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }} role="group" aria-label={`Mural: ${MURAL_PICTURES[b.picture]}`}>
        {b.tiles.map((v, i) => {
          if (v === gap) return <div key={i} className="mural-gap" aria-label="Gap" />;
          const near = [0, 1, 2, 3].some((d) => neighbour(n, n, gapAt, d) === i);
          const vx = (v % n) * cell;
          const vy = Math.floor(v / n) * cell;
          const mark = b.marked.includes(v) || !!answer;
          return (
            <button
              key={i}
              type="button"
              className={`mural-tile ${near ? 'is-near' : ''} ${v === i ? 'is-home' : ''}`}
              disabled={!canAct || !near}
              aria-label={`Panel ${v + 1}${near ? ', can slide' : ''}`}
              onClick={() => {
                tap('grind');
                onMove({ slide: i });
              }}
            >
              <svg viewBox={`${vx} ${vy} ${cell} ${cell}`} preserveAspectRatio="none">
                <MuralPicture picture={b.picture} />
              </svg>
              {mark && <span className="mural-tile__no">{v + 1}</span>}
            </button>
          );
        })}
      </div>
      <p className="board__status">
        {MURAL_PICTURES[b.picture]}. Moves: {b.moves}
        {b.moveLimit ? ` of ${b.moveLimit} before the stones strain` : ''}.
      </p>
      <details className="mural-peek">
        <summary>How it should look</summary>
        <svg viewBox="0 0 300 300" className="mural-peek__img" aria-label="The whole mural">
          <MuralPicture picture={b.picture} />
        </svg>
      </details>
    </>
  );
}

// ---------------------------------------------------------------- channels

const FLUID_COLOUR = { water: '#4fa3c7', lava: '#e5622a', light: '#f3dc7a' } as const;

function sideXY(cx: number, cy: number, side: number, r: number): [number, number] {
  return [cx + [0, r, 0, -r][side]!, cy + [-r, 0, r, 0][side]!];
}

function Channels({ b, answer, canAct, tap, onMove }: BoardProps<ChannelsView>) {
  const S = 60;
  const W = b.cols * S;
  const H = b.rows * S;
  const wet = new Set(b.wet);
  const path = answer?.board ? new Set(channelPath(answer.board as ChannelsSpec)) : null;
  const colour = FLUID_COLOUR[b.fluid];
  const cxOf = (c: number) => (c % b.cols) * S + S / 2;
  const cyOf = (c: number) => Math.floor(c / b.cols) * S + S / 2;
  const [sx, sy] = sideXY(cxOf(b.source), cyOf(b.source), b.sourceSide, S / 2 + 14);
  const [bx, by] = sideXY(cxOf(b.basin), cyOf(b.basin), b.basinSide, S / 2 + 14);
  return (
    <>
      <svg className="board-svg board-channels" viewBox={`-30 -10 ${W + 60} ${H + 20}`} role="group" aria-label="Channel stones">
        <circle cx={sx} cy={sy} r="12" fill={colour} className="channels__source" />
        <rect x={bx - 13} y={by - 13} width="26" height="26" rx="4" className="channels__basin" />
        {b.masks.map((m, c) => {
          const x = (c % b.cols) * S;
          const y = Math.floor(c / b.cols) * S;
          const isWet = wet.has(c);
          return (
            <g
              key={c}
              className={`stone ${b.fixed[c] ? 'is-fixed' : ''} ${canAct && !b.fixed[c] ? 'is-live' : ''}`}
              onClick={() => {
                if (!canAct || b.fixed[c] || !m) return;
                tap('ringTurn');
                onMove({ turn: c });
              }}
              role="button"
              aria-label={`Stone ${c + 1}${b.fixed[c] ? ', set fast' : ''}`}
            >
              <rect x={x + 2} y={y + 2} width={S - 4} height={S - 4} rx="5" className="stone__face" />
              {path?.has(c) && <rect x={x + 5} y={y + 5} width={S - 10} height={S - 10} rx="4" className="stone__gm" />}
              {[0, 1, 2, 3]
                .filter((d) => m & (1 << d))
                .map((d) => {
                  const [ex, ey] = sideXY(x + S / 2, y + S / 2, d, S / 2 - 2);
                  return <line key={d} x1={x + S / 2} y1={y + S / 2} x2={ex} y2={ey} className="stone__groove" style={isWet ? { stroke: colour } : undefined} />;
                })}
              {m !== 0 && <circle cx={x + S / 2} cy={y + S / 2} r="6" className="stone__hub" style={isWet ? { fill: colour } : undefined} />}
            </g>
          );
        })}
      </svg>
      <p className="board__status">
        Turns: {b.moves}. Sluice opened {b.releases} time{b.releases === 1 ? '' : 's'}.{' '}
        <button
          type="button"
          className="btn btn--small btn--primary"
          disabled={!canAct}
          onClick={() => {
            tap('drip');
            onMove({ release: true });
          }}
        >
          Open the sluice
        </button>
      </p>
    </>
  );
}

// ---------------------------------------------------------------- plates

function Plates({ b, answer, canAct, tap, onMove }: BoardProps<PlatesView>) {
  const spec = answer?.board as PlatesSpec | undefined;
  const safeCells = spec ? new Set(spec.glyphs.map((g, i) => (spec.safe.includes(g) ? i : -1)).filter((i) => i >= 0)) : null;
  const route = spec ? new Set(plateRoute(spec) ?? []) : null;
  const reachable = (c: number) => (b.pos === null ? Math.floor(c / b.cols) === b.rows - 1 : [0, 1, 2, 3].some((d) => neighbour(b.cols, b.rows, b.pos!, d) === c));
  return (
    <>
      <p className="plates__edge">The far side</p>
      <div className="board-plates" style={{ gridTemplateColumns: `repeat(${b.cols}, 1fr)` }} role="group" aria-label="Pressure plates">
        {b.glyphs.map((g, c) => {
          const can = canAct && reachable(c) && b.pos !== c;
          const cls = [
            'plate',
            b.pos === c ? 'is-here' : '',
            b.sprung.includes(c) ? 'is-sprung' : '',
            b.stepped.includes(c) ? 'is-stepped' : '',
            b.known.includes(c) ? 'is-known' : '',
            can ? 'is-reachable' : '',
            safeCells?.has(c) ? 'is-gm-safe' : '',
            route?.has(c) ? 'is-gm-route' : '',
          ].join(' ');
          return (
            <button
              key={c}
              type="button"
              className={cls}
              disabled={!can}
              aria-label={`${PLATE_GLYPHS[g]} plate${b.pos === c ? ', you are here' : ''}${b.sprung.includes(c) ? ', sprung' : ''}`}
              onClick={() => {
                tap('click');
                onMove({ step: c });
              }}
            >
              <Icon name={`face/${PLATE_GLYPHS[g]}`} />
              {b.pos === c && <span className="plate__token" aria-hidden />}
            </button>
          );
        })}
      </div>
      <p className="plates__edge plates__edge--near">
        The ledge {b.pos === null ? '(the party waits here)' : ''}
        {b.pos !== null && canAct && (
          <button type="button" className="btn btn--small" onClick={() => onMove({ back: true })}>
            Step back to the ledge
          </button>
        )}
      </p>
    </>
  );
}

// ---------------------------------------------------------------- mirrors

function Mirrors({ b, answer, canAct, tap, onMove }: BoardProps<MirrorsView>) {
  const S = 56;
  const W = b.cols * S;
  const H = b.rows * S;
  const spec = answer?.board as MirrorsSpec | undefined;
  const cx = (c: number) => (c % b.cols) * S + S / 2;
  const cy = (c: number) => Math.floor(c / b.cols) * S + S / 2;
  const lit = new Set(b.beam.map((x) => x.cell));
  // Beam: from outside the emitter's edge, through each cell centre, to where it ends.
  const back = (b.emitter.dir + 2) % 4;
  const [ox, oy] = sideXY(cx(b.emitter.cell), cy(b.emitter.cell), back, S / 2 + 18);
  const pts = [`${ox},${oy}`, ...b.beam.map((x) => `${cx(x.cell)},${cy(x.cell)}`)];
  if (b.end.out) {
    const [ex, ey] = sideXY(cx(b.end.cell), cy(b.end.cell), b.end.dir, S / 2 + 18);
    pts.push(`${ex},${ey}`);
  }
  return (
    <>
      <svg className="board-svg board-mirrors" viewBox={`-30 -30 ${W + 60} ${H + 60}`} role="group" aria-label="Mirrors">
        <rect x="0" y="0" width={W} height={H} className="mirrors__floor" />
        {Array.from({ length: b.cols * b.rows }, (_, c) => (
          <rect key={c} x={(c % b.cols) * S} y={Math.floor(c / b.cols) * S} width={S} height={S} className="mirrors__flag" />
        ))}
        <polyline points={pts.join(' ')} className={`mirrors__beam ${b.hazardHit ? 'is-bad' : ''}`} />
        <circle cx={ox} cy={oy} r="10" className="mirrors__sun" />
        {b.cells.map((k, c) => {
          const x = cx(c);
          const y = cy(c);
          if (k === CELL.mirror) {
            const o = b.orient[c];
            const d = S / 2 - 8;
            const ghost = spec && spec.solution[c] !== o ? spec.solution[c] : null;
            return (
              <g
                key={c}
                className={`mirror ${b.fixed[c] ? 'is-fixed' : ''} ${canAct && !b.fixed[c] ? 'is-live' : ''}`}
                role="button"
                aria-label={`Mirror ${c + 1}, ${o ? 'leaning left' : 'leaning right'}${b.fixed[c] ? ', set fast' : ''}`}
                onClick={() => {
                  if (!canAct || b.fixed[c]) return;
                  tap('ringTurn');
                  onMove({ turn: c });
                }}
              >
                <circle cx={x} cy={y} r={S / 2 - 4} className="mirror__base" />
                {ghost !== null && ghost !== undefined && <line x1={x - d} y1={ghost ? y - d : y + d} x2={x + d} y2={ghost ? y + d : y - d} className="mirror__ghost" />}
                <line x1={x - d} y1={o ? y - d : y + d} x2={x + d} y2={o ? y + d : y - d} className="mirror__glass" />
              </g>
            );
          }
          if (k === CELL.pillar) return <rect key={c} x={x - S / 2 + 6} y={y - S / 2 + 6} width={S - 12} height={S - 12} rx="4" className="mirrors__pillar" />;
          if (k === CELL.gem)
            return <path key={c} d={`M${x} ${y - 14} l12 10 l-12 18 l-12 -18 z`} className={`mirrors__gem ${lit.has(c) ? 'is-lit' : ''}`} />;
          if (k === CELL.hazard)
            return (
              <g key={c} className={`mirrors__jar ${lit.has(c) ? 'is-hit' : ''}`}>
                <path d={`M${x - 7} ${y - 15} h14 v5 q10 6 8 18 q-2 12 -15 12 q-13 0 -15 -12 q-2 -12 8 -18 z`} />
              </g>
            );
          return null;
        })}
      </svg>
      <p className="board__status">
        Gems lit: {b.gemsLit} of {b.gems}. {b.hazardHit ? 'The beam is on an oil jar!' : ''}
      </p>
    </>
  );
}

// ---------------------------------------------------------------- bells

function Bells({ b, answer, canAct, tap, onMove }: BoardProps<BellsView>) {
  const n = b.lit.length;
  const gmPulls = answer?.board ? new Set(bellSolution(answer.board as BellsSpec, b.lit) ?? []) : null;
  const pos = (i: number): [number, number] => {
    if (b.layout === 'grid') return [(i % 3) * 80 + 40, Math.floor(i / 3) * 80 + 40];
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [120 + Math.cos(a) * 90, 120 + Math.sin(a) * 90];
  };
  const size = b.layout === 'grid' ? 240 : 240;
  return (
    <>
      <div className="board-bells" style={{ width: size, height: size }} role="group" aria-label="Bell ropes">
        {b.lit.map((on, i) => {
          const [x, y] = pos(i);
          return (
            <button
              key={i}
              type="button"
              className={`bell ${on ? 'is-ringing' : ''} ${b.suggest.includes(i) ? 'is-suggested' : ''} ${gmPulls?.has(i) ? 'is-gm' : ''}`}
              style={{ left: x - 26, top: y - 26 }}
              disabled={!canAct}
              aria-label={`Rope ${i + 1}: bell ${on ? 'ringing' : 'silent'}`}
              onClick={() => {
                tap(on ? 'toll' : 'bell');
                onMove({ pull: i });
              }}
            >
              <Icon name={b.layout === 'grid' ? 'face/flame' : 'face/bell'} />
              <span className="bell__no">{i + 1}</span>
            </button>
          );
        })}
      </div>
      <p className="board__status">
        {b.layout === 'grid' ? 'Braziers lit' : 'Bells ringing'}: {b.lit.filter(Boolean).length} of {n}. Pulls: {b.moves}
        {b.moveLimit ? ` of ${b.moveLimit}` : ''}.
      </p>
    </>
  );
}

// ---------------------------------------------------------------- scales

function Scales({ b, answer, canAct, tap, onMove }: BoardProps<ScalesView>) {
  const spec = answer?.board as ScalesSpec | undefined;
  const angle = -b.tilt * 8;
  return (
    <>
      <svg className="board-svg board-scales" viewBox="0 0 320 175" role="img" aria-label={`The scale ${b.tilt === 0 ? 'hangs level' : b.tilt > 0 ? 'sinks on your side' : 'rises on your side'}`}>
        <rect x="150" y="40" width="20" height="120" className="scales__post" />
        <rect x="110" y="155" width="100" height="12" rx="3" className="scales__post" />
        <g transform={`rotate(${angle} 160 40)`} className="scales__beam">
          <rect x="40" y="36" width="240" height="8" rx="3" />
          <line x1="60" y1="40" x2="60" y2="100" /> <line x1="260" y1="40" x2="260" y2="100" />
          <g transform={`rotate(${-angle} 60 100)`}>
            <path d="M25 100 h70 q-6 18 -35 18 q-29 0 -35 -18 z" className="scales__pan" />
            <text x="60" y="134" className="scales__label">{b.onPan.filter(Boolean).length} on the pan</text>
          </g>
          <g transform={`rotate(${-angle} 260 100)`}>
            <path d="M225 100 h70 q-6 18 -35 18 q-29 0 -35 -18 z" className="scales__pan" />
            <rect x="245" y="78" width="30" height="22" rx="3" className="scales__weight" />
          </g>
        </g>
        <circle cx="160" cy="40" r="7" className="scales__pivot" />
      </svg>
      <div className="board-items" role="group" aria-label="Items">
        {b.items.map((it, i) => (
          <button
            key={i}
            type="button"
            className={`item ${b.onPan[i] ? 'is-on' : ''}`}
            disabled={!canAct}
            aria-pressed={b.onPan[i]}
            onClick={() => {
              tap('click');
              onMove({ toggle: i });
            }}
          >
            {it}
            {(b.known[i] ?? spec?.weights[i]) != null && <span className="item__weight">{b.known[i] ?? spec?.weights[i]}</span>}
          </button>
        ))}
      </div>
      <p className="board__status">
        {b.tilt === 0 ? 'The pans hang level.' : b.tilt > 0 ? 'Your pan sinks: too heavy.' : 'Your pan rises: too light.'} Times locked: {b.tries}.{' '}
        <button
          type="button"
          className="btn btn--small btn--primary"
          disabled={!canAct}
          onClick={() => {
            tap('grind');
            onMove({ weigh: true });
          }}
        >
          Lock the scale
        </button>
      </p>
    </>
  );
}

// ---------------------------------------------------------------- statues

function Statues({ b, answer, canAct, tap, onMove }: BoardProps<StatuesView>) {
  const spec = answer?.board as StatuesSpec | undefined;
  const turn = (i: number, back: boolean) => {
    tap('grind');
    onMove({ turn: i, ...(back ? { back: true } : {}) });
  };
  return (
    <div className="board-statues" role="group" aria-label="Statues">
      {b.names.map((n, i) => (
        <div key={i} className={`statue ${b.fixed[i] ? 'is-fixed' : ''}`}>
          <svg viewBox="-40 -40 80 80" className="statue__dial" aria-label={`${n} faces ${FACING[b.facing[i]!]}`} role="img">
            <circle r="34" className="statue__plinth" />
            {['N', 'E', 'S', 'W'].map((d, k) => (
              <text key={d} x={[0, 27, 0, -27][k]} y={[-24, 4, 31, 4][k]} className="statue__compass">
                {d}
              </text>
            ))}
            {spec && <path d="M0 0 L0 -26" transform={`rotate(${spec.solution[i]! * 90})`} className="statue__ghost" />}
            <g transform={`rotate(${b.facing[i]! * 90})`} className="statue__gaze">
              <path d="M-9 4 L0 -24 L9 4 Z" />
              <circle r="9" />
            </g>
          </svg>
          <span className="statue__name">{n}</span>
          <span className="statue__facing">faces {FACING[b.facing[i]!]}</span>
          <span className="btn-row">
            <button type="button" className="btn btn--small" disabled={!canAct || b.fixed[i]} onClick={() => turn(i, true)} aria-label={`Turn ${n} left`}>
              ⟲
            </button>
            <button type="button" className="btn btn--small" disabled={!canAct || b.fixed[i]} onClick={() => turn(i, false)} aria-label={`Turn ${n} right`}>
              ⟳
            </button>
          </span>
        </div>
      ))}
      <p className="board__status">Turns: {b.moves}.</p>
    </div>
  );
}

// ---------------------------------------------------------------- inlay

const PIECE_COLOURS = ['#a8743c', '#6fa89c', '#8f9b5a', '#b0584a', '#8fb4d9', '#c9a24a', '#9a7fb8', '#7a8c99'];

function Inlay({ b, answer, canAct, tap, onMove }: BoardProps<InlayView>) {
  const [sel, setSel] = useState<number | null>(null);
  const [rot, setRot] = useState(0);
  const S = 52;
  const spec = answer?.board as InlaySpec | undefined;
  const target = new Set(b.target);
  const owner = new Map<number, number>();
  b.placed.forEach((pl, i) => pl && (pieceCells(b, b.pieces[i]!, pl.cell, pl.rot) ?? []).forEach((c) => owner.set(c, i)));
  const ghost = new Map<number, number>();
  spec?.solution.forEach((pl, i) => (pieceCells(spec, spec.pieces[i]!, pl.cell, pl.rot) ?? []).forEach((c) => ghost.set(c, i)));
  const clickCell = (c: number) => {
    if (!canAct) return;
    const o = owner.get(c);
    if (sel === null) {
      if (o !== undefined && !b.fixed[o]) {
        setSel(o);
        setRot(b.placed[o]!.rot);
      }
      return;
    }
    // The clicked place is where the piece's top-left square goes.
    const shape = rotateShape(b.pieces[sel]!, rot);
    const minX = Math.min(...shape.map(([x]) => x));
    const minY = Math.min(...shape.map(([, y]) => y));
    const ax = (c % b.cols) - minX;
    const ay = Math.floor(c / b.cols) - minY;
    tap('click');
    onMove({ piece: sel, cell: ay * b.cols + ax, rot });
    setSel(null);
  };
  return (
    <>
      <svg className="board-svg board-inlay" viewBox={`0 0 ${b.cols * S} ${b.rows * S}`} role="group" aria-label="The recess">
        {Array.from({ length: b.cols * b.rows }, (_, c) => {
          const x = (c % b.cols) * S;
          const y = Math.floor(c / b.cols) * S;
          const o = owner.get(c);
          return (
            <g key={c} onClick={() => clickCell(c)} className={`inlay__cell ${canAct ? 'is-live' : ''}`} role="button" aria-label={`Place ${c + 1}`}>
              <rect x={x + 1} y={y + 1} width={S - 2} height={S - 2} className={target.has(c) ? 'inlay__recess' : 'inlay__stone'} />
              {ghost.has(c) && o === undefined && <rect x={x + 8} y={y + 8} width={S - 16} height={S - 16} fill="none" stroke={PIECE_COLOURS[ghost.get(c)! % 8]} strokeDasharray="3 3" />}
              {o !== undefined && <rect x={x + 3} y={y + 3} width={S - 6} height={S - 6} rx="3" fill={PIECE_COLOURS[o % 8]} className={`inlay__piece ${b.fixed[o] ? 'is-fixed' : ''} ${sel === o ? 'is-sel' : ''}`} />}
            </g>
          );
        })}
      </svg>
      <div className="board-pile" role="group" aria-label="Pieces">
        {b.pieces.map((pc, i) => {
          const shape = rotateShape(pc, sel === i ? rot : (b.placed[i]?.rot ?? 0));
          const xs = shape.map(([x]) => x);
          const ys = shape.map(([, y]) => y);
          const minX = Math.min(...xs);
          const minY = Math.min(...ys);
          const w = Math.max(...xs) - minX + 1;
          const h = Math.max(...ys) - minY + 1;
          return (
            <button
              key={i}
              type="button"
              className={`pile__piece ${sel === i ? 'is-sel' : ''} ${b.placed[i] ? 'is-placed' : ''}`}
              disabled={!canAct || b.fixed[i]}
              aria-pressed={sel === i}
              aria-label={`Piece ${i + 1}${b.placed[i] ? ', placed' : ''}`}
              onClick={() => {
                setSel(sel === i ? null : i);
                setRot(b.placed[i]?.rot ?? 0);
              }}
            >
              <svg viewBox={`0 0 ${w * 12} ${h * 12}`} width={w * 12} height={h * 12}>
                {shape.map(([x, y], k) => (
                  <rect key={k} x={(x - minX) * 12 + 1} y={(y - minY) * 12 + 1} width="10" height="10" fill={PIECE_COLOURS[i % 8]} />
                ))}
              </svg>
            </button>
          );
        })}
      </div>
      <p className="board__status">
        {sel === null ? 'Pick a piece, turn it if you like, then click where its top-left square goes.' : `Piece ${sel + 1}: click a place in the recess.`}
        {sel !== null && (
          <>
            <button type="button" className="btn btn--small" onClick={() => setRot((rot + 1) % 4)}>
              Turn it
            </button>
            {b.placed[sel] && (
              <button
                type="button"
                className="btn btn--small"
                onClick={() => {
                  onMove({ piece: sel, remove: true });
                  setSel(null);
                }}
              >
                Lift it out
              </button>
            )}
          </>
        )}
      </p>
    </>
  );
}

// ---------------------------------------------------------------- pour and fill

const LIQUID_COLOUR = { water: '#4fa3c7', wine: '#8a2034', acid: '#9fd14a', quicksilver: '#c9d3da' } as const;

function pourText(step: PourStep): string {
  if ('fill' in step) return `fill urn ${step.fill + 1}`;
  if ('empty' in step) return `empty urn ${step.empty + 1}`;
  return `pour ${step.pour[0] + 1} into ${step.pour[1] + 1}`;
}

function Pour({ b, canAct, tap, onMove }: BoardProps<PourView>) {
  const [from, setFrom] = useState<number | null>(null);
  const max = Math.max(...b.capacities);
  const colour = LIQUID_COLOUR[b.liquid];
  return (
    <>
      <div className="board-urns" role="group" aria-label="Urns">
        {b.capacities.map((cap, i) => (
          <div key={i} className={`urn ${from === i ? 'is-sel' : ''}`}>
            <button
              type="button"
              className="urn__body"
              style={{ height: `${(cap / max) * 150 + 20}px` }}
              disabled={!canAct}
              aria-label={`Urn ${i + 1}: ${b.amounts[i]} of ${cap}${from !== null && from !== i ? `. Pour urn ${from + 1} into it` : ''}`}
              onClick={() => {
                if (from === null) setFrom(i);
                else if (from === i) setFrom(null);
                else {
                  tap('drip');
                  onMove({ pour: [from, i] });
                  setFrom(null);
                }
              }}
            >
              <span className="urn__liquid" style={{ height: `${(b.amounts[i]! / cap) * 100}%`, background: colour }} />
              <span className="urn__amount">{b.amounts[i]}</span>
            </button>
            <span className="urn__cap">holds {cap}</span>
            <span className="btn-row">
              {b.spring && (
                <button type="button" className="btn btn--small" disabled={!canAct} onClick={() => onMove({ fill: i })}>
                  Fill
                </button>
              )}
              <button type="button" className="btn btn--small" disabled={!canAct || !b.amounts[i]} onClick={() => onMove({ empty: i })}>
                Empty
              </button>
              <button type="button" className="btn btn--small btn--primary" disabled={!canAct || !b.amounts[i]} onClick={() => onMove({ offer: i })}>
                Offer
              </button>
            </span>
          </div>
        ))}
      </div>
      <p className="board__status">
        {from === null ? 'Click an urn to pick it up, then the urn to pour into.' : `Pouring from urn ${from + 1}: click another urn.`} The altar wants {b.target}. Moves: {b.moves}.
      </p>
      {b.suggest.length > 0 && <p className="puzzle__known-row">Worked out: {b.suggest.map(pourText).join(', ')}.</p>}
    </>
  );
}

// ---------------------------------------------------------------- ferry crossing

function ferryText(items: string[], step: FerryStep): string {
  return step.length ? `take ${step.map((i) => items[i]).join(' and ')}` : 'cross alone';
}

function Ferry({ b, answer, canAct, tap, onMove }: BoardProps<FerryView>) {
  const [load, setLoad] = useState<number[]>([]);
  const spec = answer?.board as FerrySpec | undefined;
  const plan = spec ? ferrySolution(spec, b.far, b.boatFar) : null;
  const toggle = (i: number) => {
    if (!canAct || b.far[i] !== b.boatFar) return;
    setLoad((l) => (l.includes(i) ? l.filter((x) => x !== i) : l.length < b.seats ? [...l, i] : l));
  };
  const bank = (far: boolean) => (
    <div className={`ferry__bank ${far ? 'ferry__bank--far' : 'ferry__bank--near'}`} aria-label={far ? 'The far bank' : 'The near bank'}>
      <span className="ferry__label">{far ? 'Far bank' : 'Near bank'}</span>
      {b.items.map((it, i) =>
        b.far[i] === far && !load.includes(i) ? (
          <button key={i} type="button" className="ferry__item" disabled={!canAct || far !== b.boatFar} onClick={() => toggle(i)} title={far === b.boatFar ? 'Put it in the punt' : 'The punt is on the other bank'}>
            {it}
          </button>
        ) : null,
      )}
    </div>
  );
  return (
    <>
      <div className="board-ferry" role="group" aria-label="Ferry crossing">
        {bank(false)}
        <div className="ferry__water">
          <div className={`ferry__punt ${b.boatFar ? 'is-far' : ''}`}>
            <span className="ferry__man" aria-hidden="true">⚲</span>
            {load.map((i) => (
              <button key={i} type="button" className="ferry__item ferry__item--aboard" onClick={() => toggle(i)} title="Put it back on the bank">
                {b.items[i]}
              </button>
            ))}
            {!load.length && <span className="hint">empty</span>}
          </div>
        </div>
        {bank(true)}
      </div>
      <ul className="ferry__rules">
        {b.enemies.map(([x, y], k) => (
          <li key={k}>
            {b.items[x]} ✕ {b.items[y]}
          </li>
        ))}
      </ul>
      <p className="board__status">
        Click what goes in the punt (up to {b.seats}), then cross.
        <button
          type="button"
          className="btn btn--small btn--primary"
          disabled={!canAct}
          onClick={() => {
            tap('bubble');
            onMove({ carry: load });
            setLoad([]);
          }}
        >
          Pole across
        </button>
        Crossings: {b.moves}.
      </p>
      {b.suggest.length > 0 && <p className="puzzle__known-row">Worked out: {b.suggest.map((s) => ferryText(b.items, s)).join(', then ')}.</p>}
      {plan && plan.length > 0 && <p className="hint">GM: from here, {plan.map((s) => ferryText(b.items, s)).join('; ')}.</p>}
    </>
  );
}

// ---------------------------------------------------------------- reed lattice

function Weave({ b, answer, canAct, tap, onMove }: BoardProps<WeaveView>) {
  const spec = answer?.board as WeaveSpec | undefined;
  const [mode, setMode] = useState<1 | 2>(1);
  const maxRow = Math.max(1, ...b.rowClues.map((r) => r.length));
  const maxCol = Math.max(1, ...b.colClues.map((c) => c.length));
  return (
    <>
      <div className="board-weave" style={{ gridTemplateColumns: `auto repeat(${b.cols}, 2.4rem)` }} role="group" aria-label="Reed lattice">
        <span className="weave__corner" />
        {b.colClues.map((c, x) => (
          <span key={`c${x}`} className="weave__clue weave__clue--col" style={{ minHeight: `${maxCol * 1.1}rem` }}>
            {(c.length ? c : [0]).map((n, k) => (
              <span key={k}>{n}</span>
            ))}
          </span>
        ))}
        {[...Array(b.rows).keys()].map((y) => (
          <Fragment key={y}>
            <span className="weave__clue weave__clue--row" style={{ minWidth: `${maxRow * 1.1}rem` }}>
              {(b.rowClues[y]!.length ? b.rowClues[y]! : [0]).join(' ')}
            </span>
            {[...Array(b.cols).keys()].map((x) => {
              const i = y * b.cols + x;
              const k = b.known[i];
              const mark = k === true ? 1 : k === false ? 2 : b.marks[i]!;
              return (
                <button
                  key={i}
                  type="button"
                  className={`reed reed--${mark} ${k !== null ? 'is-known' : ''} ${spec?.cells[i] ? 'is-ghost' : ''}`}
                  disabled={!canAct || k !== null}
                  aria-label={`Row ${y + 1}, column ${x + 1}: ${mark === 1 ? 'reed' : mark === 2 ? 'marked empty' : 'open'}`}
                  onClick={() => {
                    tap(mark === mode ? 'click' : 'leverLift');
                    onMove({ cell: i, mark: mark === mode ? 0 : mode });
                  }}
                />
              );
            })}
          </Fragment>
        ))}
      </div>
      <p className="board__status">
        Clicks
        <span className="seg seg--small">
          <label>
            <input type="radio" checked={mode === 1} onChange={() => setMode(1)} /> push a reed
          </label>
          <label>
            <input type="radio" checked={mode === 2} onChange={() => setMode(2)} /> mark empty
          </label>
        </span>
        The numbers are the runs of reeds in that row or column, in order. Moves: {b.moves}.
      </p>
    </>
  );
}

// ---------------------------------------------------------------- hag's stones

function Stones({ b, canAct, tap, onMove }: BoardProps<StonesView>) {
  const [pick, setPick] = useState<{ pile: number; take: number } | null>(null);
  const most = (p: number) => (b.maxTake > 0 ? Math.min(b.maxTake, b.piles[p]!) : b.piles[p]!);
  return (
    <>
      <div className="board-stones" role="group" aria-label="Stone piles">
        {b.piles.map((n, p) => (
          <div key={p} className="stone-pile">
            <span className="stone-pile__label">Pile {p + 1}</span>
            <div className="stone-pile__stones">
              {[...Array(n).keys()].map((k) => {
                const chosen = pick?.pile === p && k >= n - pick.take;
                return (
                  <button
                    key={k}
                    type="button"
                    className={`pebble ${chosen ? 'is-picked' : ''} ${b.last?.pile === p ? 'is-touched' : ''}`}
                    disabled={!canAct || n - k > most(p)}
                    aria-label={`Take ${n - k} from pile ${p + 1}`}
                    onClick={() => setPick({ pile: p, take: n - k })}
                  />
                );
              })}
              {n === 0 && <span className="hint">empty</span>}
            </div>
          </div>
        ))}
      </div>
      <p className="board__status">
        {b.last ? `${b.opponent} took ${b.last.take} from pile ${b.last.pile + 1}. ` : `${b.opponent} waits for you to move. `}
        {pick ? `Take ${pick.take} from pile ${pick.pile + 1}?` : 'Click the stones to take (from the top of one pile).'}
        <button
          type="button"
          className="btn btn--small btn--primary"
          disabled={!canAct || !pick}
          onClick={() => {
            tap('click');
            onMove(pick);
            setPick(null);
          }}
        >
          Take them
        </button>
        {b.maxTake > 0 ? `Up to ${b.maxTake} a turn. ` : 'Any number from one pile. '}
        Last stone {b.lastWins ? 'wins' : 'loses'}. Games lost: {b.games}.
      </p>
      {b.suggest && <p className="puzzle__known-row">You see it: take {b.suggest.take} from pile {b.suggest.pile + 1}.</p>}
    </>
  );
}

// ---------------------------------------------------------------- arrange

function Arrange({ b, answer, canAct, tap, onMove }: BoardProps<ArrangeView>) {
  const spec = answer?.board as ArrangeSpec | undefined;
  const sol = spec ? arrangeSolution(spec) : null;
  const [held, setHeld] = useState<number | null>(null);
  const inUse = new Set(b.placed.filter((x): x is number => x !== null));
  const free = b.tokens.map((_, i) => i).filter((i) => b.reuse || !inUse.has(i));
  const drop = (slot: number) => {
    if (!canAct || b.locked[slot]) return;
    if (held === null) {
      if (b.placed[slot] !== null) {
        tap('click');
        onMove({ slot, token: null });
      }
      return;
    }
    tap('grind');
    onMove({ slot, token: held });
    setHeld(null);
  };
  const filled = b.placed.filter((x) => x !== null).length;
  return (
    <>
      <div className="board-arrange" role="group" aria-label="Arrange the pieces">
        <div className="arrange__slots">
          {b.slots.map((label, i) => {
            const t = b.placed[i];
            const ghost = sol && sol[i] !== undefined ? (sol[i] === null ? 'leave empty' : b.tokens[sol[i]!]) : null;
            return (
              <button
                key={i}
                type="button"
                className={`arrange__slot ${b.locked[i] ? 'is-locked' : ''} ${held !== null && !b.locked[i] ? 'is-open' : ''}`}
                disabled={!canAct || b.locked[i] || (held === null && t === null)}
                onClick={() => drop(i)}
                aria-label={`${label}: ${t === null || t === undefined ? 'empty' : b.tokens[t]}`}
              >
                <span className="arrange__label">{label}</span>
                <span className={`arrange__piece ${t === null || t === undefined ? 'is-empty' : ''}`}>{t === null || t === undefined ? '—' : b.tokens[t]}</span>
                {ghost && <span className="arrange__ghost">GM: {ghost}</span>}
              </button>
            );
          })}
        </div>
        <div className="arrange__tray" role="group" aria-label="Pieces">
          {free.map((i) => (
            <button
              key={i}
              type="button"
              className={`arrange__token ${held === i ? 'is-held' : ''}`}
              disabled={!canAct}
              aria-pressed={held === i}
              onClick={() => {
                tap('click');
                setHeld(held === i ? null : i);
              }}
            >
              {b.tokens[i]}
            </button>
          ))}
          {free.length === 0 && <span className="hint">Every piece is placed.</span>}
        </div>
      </div>
      <p className="board__status">
        {held !== null ? `Holding ${b.tokens[held]}: choose a ${b.slotNoun} for it.` : `Pick up a piece, then choose a ${b.slotNoun}. Click a filled ${b.slotNoun} to take its piece back.`}
        {b.check === 'commit' && (
          <button
            type="button"
            className="btn btn--small btn--primary"
            disabled={!canAct || filled === 0}
            onClick={() => {
              tap('bell');
              onMove({ commit: true });
            }}
          >
            Present it
          </button>
        )}
        {b.check === 'commit' && b.need < b.slots.length ? ` ${b.need} of ${b.slots.length} must be right.` : ''}
        {b.lastRight !== null ? ` Last try: ${b.lastRight} of ${b.slots.length} right.` : ''}
        {b.tries ? ` Wrong tries: ${b.tries}.` : ''}
      </p>
    </>
  );
}

// ---------------------------------------------------------------- linked rings

function Linked({ b, canAct, tap, onMove }: BoardProps<LinkedView>) {
  const R = 40 + b.rings.length * 22;
  return (
    <>
      <div className="board-linked">
        <svg className="board-svg linked__rings" viewBox={`${-R - 6} ${-R - 6} ${2 * R + 12} ${2 * R + 12}`} role="img" aria-label={b.rings.map((r, i) => `${r} ${b.pos[i]} notches past the top`).join(', ')}>
          {b.rings.map((name, i) => {
            const r = R - i * 22;
            const ang = (b.pos[i]! / b.notches) * 360;
            return (
              <g key={i}>
                <circle r={r - 9} className={`linked__ring linked__ring--${i % 3}`} />
                {[...Array(b.notches).keys()].map((k) => (
                  <line key={k} x1={0} y1={-(r - 3)} x2={0} y2={-(r - 15)} transform={`rotate(${(k / b.notches) * 360})`} className="linked__notch" />
                ))}
                <g transform={`rotate(${ang})`} className="linked__mark">
                  <path d={`M0 ${-(r - 2)} L-6 ${-(r - 15)} L6 ${-(r - 15)} Z`} className={b.pos[i] === 0 ? 'is-home' : ''} />
                </g>
                <title>{name}</title>
              </g>
            );
          })}
          <path d={`M0 ${-R - 5} L-5 ${-R + 3} L5 ${-R + 3} Z`} className="linked__top" />
        </svg>
        <div className="linked__levers">
          {b.levers.map((l, i) => (
            <button
              key={i}
              type="button"
              className={`btn linked__lever ${b.suggest[0] === i ? 'is-suggested' : ''}`}
              disabled={!canAct}
              onClick={() => {
                tap('grind');
                onMove({ lever: i });
              }}
            >
              {l.name}
              <span className="hint">turns {l.turns.map((r) => b.rings[r]).join(' and ')}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="board__status">
        {b.rings.map((r, i) => `${r}: ${b.pos[i]} past the top`).join(' · ')}. Pulls: {b.moves}
        {b.moveLimit ? ` of ${b.moveLimit} before the stone strains` : ''}.
      </p>
      {b.suggest.length > 0 && <p className="puzzle__known-row">Worked out: {b.suggest.map((l) => b.levers[l]!.name).join(', then ')}.</p>}
    </>
  );
}

// ---------------------------------------------------------------- two hands

function Twin({ b, canAct, tap, onMove }: BoardProps<TwinView>) {
  return (
    <>
      <div className="board-twin" role="group" aria-label="Two levers">
        {b.levers.map((name, i) => (
          <div key={i} className={`twin__side ${b.waiting === i ? 'is-held' : ''} ${b.waiting !== null && b.waiting !== i ? 'is-twitching' : ''}`}>
            <svg viewBox="-30 -50 60 100" className="twin__lever" aria-hidden="true">
              <rect x="-18" y="30" width="36" height="12" rx="3" className="twin__base" />
              <g transform={`rotate(${b.waiting === i ? 35 : -20} 0 34)`} className="twin__arm">
                <rect x="-3" y="-30" width="6" height="64" rx="3" />
                <circle cy="-32" r="8" />
              </g>
            </svg>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!canAct}
              onClick={() => {
                tap('leverLift');
                onMove({ lever: i });
              }}
            >
              Pull {name.replace(/^the /i, 'the ')}
            </button>
          </div>
        ))}
      </div>
      <p className="board__status">
        Both levers must come down within {b.window} second{b.window === 1 ? '' : 's'} of each other{b.sameHand ? '' : ', pulled by two different people'}. Count it down together.
        {b.lone ? ` Lone pulls: ${b.lone}.` : ''}
      </p>
      {b.hinted && <p className="puzzle__known-row">The levers are worn smooth by two hands at once: both must come down together.</p>}
    </>
  );
}
