/**
 * Chamber puzzles: puzzles the whole party works together, piece by piece, on a
 * shared board. Unlike the lock puzzles (an answer typed in and checked), these
 * keep a board state in the session, and every move goes through the server so
 * all players see the same tiles, plates and beams.
 *
 * Pure: no React, no ruleset, no session. Each kind has a design (`BoardSpec`,
 * GM only, holds the solution), a state (`NodeState.board`, may hold secrets such
 * as face-down tiles), and a player view that never does.
 */

import { applyMove2, boardMaxHints2, boardProblems2, boardView2, initialBoard2, isBoard2Kind, randomBoard2, readBoard2 } from './boards2';
import type { Board2Options, Board2Spec, Board2State, Board2View } from './boards2';
import type { BoardKind, Puzzle } from './types';

export * from './boards2';
export * from './boards3';
import { applyMove3, boardMaxHints3, boardProblems3, boardView3, initialBoard3, isBoard3Kind, randomBoard3, readBoard3 } from './boards3';
import type { Board3Options, Board3Spec, Board3State, Board3View } from './boards3';
export * from './boards4';
import { applyMove4, boardMaxHints4, boardProblems4, boardView4, initialBoard4, isBoard4Kind, randomBoard4, readBoard4 } from './boards4';
import type { Board4Options, Board4Spec, Board4State, Board4View, MoveContext } from './boards4';

export const BOARD_KINDS: BoardKind[] = ['memory', 'chimes', 'mural', 'channels', 'plates', 'mirrors', 'bells', 'scales', 'statues', 'inlay', 'pour', 'ferry', 'weave', 'stones', 'arrange', 'linked', 'twin'];
export const isBoardKind = (k: string): k is BoardKind => (BOARD_KINDS as string[]).includes(k);

// ---------------------------------------------------------------- designs

export interface MemorySpec {
  cols: number;
  rows: number;
  /** Face id per tile; each face appears exactly twice. */
  faces: number[];
}

export interface ChimesSpec {
  /** Distinct chimes on the statue, 3 to 6. */
  tones: number;
  /** The whole tune, 3 to 9 notes. */
  sequence: number[];
  /** Notes in the first round of the echo (1 to 3). */
  start: number;
}

export interface MuralSpec {
  /** 3 or 4 tiles a side. */
  size: number;
  /** Tile at each place at the start. The value size*size-1 is the gap. */
  start: number[];
  /** Which picture the mural shows. */
  picture: number;
  /** 0 = no limit. Each move past it counts as a wrong move. */
  moveLimit?: number;
}

export type Fluid = 'water' | 'lava' | 'light';

export interface ChannelsSpec {
  cols: number;
  rows: number;
  /** Open sides of each tile when correctly turned: bit 0 north, 1 east, 2 south, 3 west. */
  pieces: number[];
  /** Quarter turns clockwise each tile starts at. */
  start: number[];
  source: number;
  /** Side of the source tile the flow comes in from. */
  sourceSide: number;
  basin: number;
  /** Side of the basin tile the flow must leave by. */
  basinSide: number;
  fluid: Fluid;
  /** Show where the flow would reach before the sluice is opened. */
  showFlow?: boolean;
}

export interface PlatesSpec {
  cols: number;
  rows: number;
  /** Glyph id per plate. Row 0 is the far side; the party starts below the last row. */
  glyphs: number[];
  /** Glyph ids that are safe to tread on. */
  safe: number[];
}

/** Mirror chamber cells. */
export const CELL = { empty: 0, mirror: 1, pillar: 2, gem: 3, hazard: 4 } as const;

export interface MirrorsSpec {
  cols: number;
  rows: number;
  /** CELL code per cell. */
  cells: number[];
  /** Mirror angle each mirror starts at: 0 = "/", 1 = "\". */
  start: number[];
  /** The angles that solve it. */
  solution: number[];
  /** The beam enters this cell travelling in this direction (0 north, 1 east, 2 south, 3 west). */
  emitter: { cell: number; dir: number };
}

export interface BellsSpec {
  layout: 'ring' | 'grid';
  /** Ring: 5 to 9 bells. Grid: always 9 (3 x 3). */
  count: number;
  /** Which bells are ringing (braziers lit) at the start. */
  start: boolean[];
  moveLimit?: number;
}

export type BoardSpec = MemorySpec | ChimesSpec | MuralSpec | ChannelsSpec | PlatesSpec | MirrorsSpec | BellsSpec | Board2Spec | Board3Spec | Board4Spec;

// ---------------------------------------------------------------- states

export interface MemoryState {
  matched: boolean[];
  /** Tiles face up and not yet matched (0 to 2). */
  up: number[];
  misses: number;
}
export interface ChimesState {
  stage: number;
  input: number[];
  /** Bumped every time the statue plays the tune, so screens replay it. */
  plays: number;
}
export interface MuralState {
  tiles: number[];
  moves: number;
}
export interface ChannelsState {
  rot: number[];
  /** Tiles the flow reached the last time the sluice was opened. */
  wet: number[];
  moves: number;
  releases: number;
}
export interface PlatesState {
  /** Plate the party stands on, or null on the starting ledge. */
  pos: number | null;
  stepped: number[];
  sprung: number[];
}
export interface MirrorsState {
  orient: number[];
  moves: number;
}
export interface BellsState {
  lit: boolean[];
  moves: number;
}

export type BoardState = MemoryState | ChimesState | MuralState | ChannelsState | PlatesState | MirrorsState | BellsState | Board2State | Board3State | Board4State;

// ---------------------------------------------------------------- player views

export interface MemoryView {
  kind: 'memory';
  cols: number;
  rows: number;
  /** Face shown on each tile, or null when face down. */
  faces: (number | null)[];
  matched: boolean[];
  up: number[];
  /** Tiles a hint has shown (face visible, not yet matched). */
  glimpsed: boolean[];
  misses: number;
}
export interface ChimesView {
  kind: 'chimes';
  tones: number;
  length: number;
  stage: number;
  /** The tune the statue is playing now (it is heard, so players get it). */
  tune: number[];
  entered: number;
  plays: number;
  /** Notes carved by hints: note per position, or null. */
  carved: (number | null)[];
}
export interface MuralView {
  kind: 'mural';
  size: number;
  tiles: number[];
  picture: number;
  moves: number;
  moveLimit: number;
  /** Tiles whose home a hint has marked. */
  marked: number[];
}
export interface ChannelsView {
  kind: 'channels';
  cols: number;
  rows: number;
  /** Open sides of each tile as it is turned now. */
  masks: number[];
  /** Tiles a hint has fixed in place. */
  fixed: boolean[];
  source: number;
  sourceSide: number;
  basin: number;
  basinSide: number;
  fluid: Fluid;
  wet: number[];
  moves: number;
  releases: number;
}
export interface PlatesView {
  kind: 'plates';
  cols: number;
  rows: number;
  glyphs: number[];
  pos: number | null;
  stepped: number[];
  sprung: number[];
  /** Plates a hint has shown to be safe. */
  known: number[];
}
export interface MirrorsView {
  kind: 'mirrors';
  cols: number;
  rows: number;
  cells: number[];
  orient: number[];
  fixed: boolean[];
  emitter: { cell: number; dir: number };
  /** The beam: cells it passes, in order, with the direction it travels. */
  beam: { cell: number; dir: number }[];
  /** Where the beam leaves the chamber or stops. */
  end: { cell: number; dir: number; out: boolean };
  gems: number;
  gemsLit: number;
  hazardHit: boolean;
  moves: number;
}
export interface BellsView {
  kind: 'bells';
  layout: 'ring' | 'grid';
  lit: boolean[];
  moves: number;
  moveLimit: number;
  /** Bells hints say to pull (from where things stand now). */
  suggest: number[];
}

export type BoardView = MemoryView | ChimesView | MuralView | ChannelsView | PlatesView | MirrorsView | BellsView | Board2View | Board3View | Board4View;

// ---------------------------------------------------------------- names for things

/** Memory faces: carved images, in pairs. */
export const MEMORY_FACES = [
  'skull', 'crown', 'serpent', 'raven', 'moon', 'sun', 'sword', 'chalice', 'key', 'eye',
  'castle', 'wolf', 'rose', 'flame', 'candle', 'owl', 'anchor', 'hand',
] as const;
/** Plate glyphs. */
export const PLATE_GLYPHS = ['sun', 'moon', 'star', 'skull', 'serpent', 'crown', 'eye', 'key'] as const;
/** Chime names, low to high. */
export const CHIME_NAMES = ['deep bell', 'bronze gong', 'stone drum', 'silver chime', 'glass bell', 'high whistle'] as const;
/** Mural pictures. */
export const MURAL_PICTURES = ['The dragon over the mountain', 'The king beneath the tree', 'The drowned moon'] as const;

// ---------------------------------------------------------------- grid helpers

/** Direction offsets: north, east, south, west. */
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
export const opposite = (d: number) => (d + 2) % 4;

export function neighbour(cols: number, rows: number, cell: number, dir: number): number | null {
  const x = (cell % cols) + DX[dir]!;
  const y = Math.floor(cell / cols) + DY[dir]!;
  return x < 0 || y < 0 || x >= cols || y >= rows ? null : y * cols + x;
}

/** Turns a side mask clockwise by quarter turns. */
export function rotateMask(mask: number, turns: number): number {
  const r = ((turns % 4) + 4) % 4;
  return ((mask << r) | (mask >> (4 - r))) & 15;
}

const isPerm = (a: number[], n: number) => a.length === n && new Set(a).size === n && a.every((v) => Number.isInteger(v) && v >= 0 && v < n);

// ---------------------------------------------------------------- channels

/** Tiles the flow reaches with the tiles turned as given, and whether it gets out at the basin. */
export function channelFlow(spec: ChannelsSpec, rot: number[]): { wet: number[]; reached: boolean } {
  const mask = (c: number) => rotateMask(spec.pieces[c] ?? 0, rot[c] ?? 0);
  if (!(mask(spec.source) & (1 << spec.sourceSide))) return { wet: [], reached: false };
  const seen = new Set<number>([spec.source]);
  const queue = [spec.source];
  while (queue.length) {
    const c = queue.shift()!;
    const m = mask(c);
    for (let d = 0; d < 4; d++) {
      if (!(m & (1 << d))) continue;
      const n = neighbour(spec.cols, spec.rows, c, d);
      if (n === null || seen.has(n)) continue;
      if (!(mask(n) & (1 << opposite(d)))) continue;
      seen.add(n);
      queue.push(n);
    }
  }
  const reached = seen.has(spec.basin) && !!(mask(spec.basin) & (1 << spec.basinSide));
  return { wet: [...seen].sort((a, b) => a - b), reached };
}

/** The tiles that make up the designed channel, source first (for hints). */
export function channelPath(spec: ChannelsSpec): number[] {
  // Walk from the source along the designed (unturned) pieces.
  const path = [spec.source];
  let prevSide = spec.sourceSide;
  let c = spec.source;
  for (let guard = 0; guard < spec.cols * spec.rows; guard++) {
    if (c === spec.basin) break;
    const m = spec.pieces[c] ?? 0;
    const out = [0, 1, 2, 3].find((d) => d !== prevSide && m & (1 << d) && neighbour(spec.cols, spec.rows, c, d) !== null && !path.includes(neighbour(spec.cols, spec.rows, c, d)!));
    if (out === undefined) break;
    c = neighbour(spec.cols, spec.rows, c, out)!;
    prevSide = opposite(out);
    path.push(c);
  }
  return path;
}

// ---------------------------------------------------------------- plates

/** Shortest safe route from the near edge to the far edge, or null if there is none. */
export function plateRoute(spec: PlatesSpec, from: number | null = null): number[] | null {
  const { cols, rows } = spec;
  const safe = (c: number) => spec.safe.includes(spec.glyphs[c] ?? -1);
  const prev = new Map<number, number>();
  const queue: number[] = [];
  if (from === null) {
    for (let x = 0; x < cols; x++) {
      const c = (rows - 1) * cols + x;
      if (safe(c)) {
        prev.set(c, -1);
        queue.push(c);
      }
    }
  } else {
    prev.set(from, -1);
    queue.push(from);
  }
  while (queue.length) {
    const c = queue.shift()!;
    if (Math.floor(c / cols) === 0) {
      const route = [c];
      while (prev.get(route[0]!)! >= 0) route.unshift(prev.get(route[0]!)!);
      return from === null ? route : route.slice(1);
    }
    for (let d = 0; d < 4; d++) {
      const n = neighbour(cols, rows, c, d);
      if (n !== null && !prev.has(n) && safe(n)) {
        prev.set(n, c);
        queue.push(n);
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------- mirrors

/** How a mirror turns a beam: [angle][travel direction] = new direction. */
const REFLECT = [
  [1, 0, 3, 2], // "/"
  [3, 2, 1, 0], // "\"
];

export function traceBeam(spec: MirrorsSpec, orient: number[]): Pick<MirrorsView, 'beam' | 'end' | 'gemsLit' | 'hazardHit'> {
  const beam: { cell: number; dir: number }[] = [];
  const seen = new Set<string>();
  const lit = new Set<number>();
  let cell: number | null = spec.emitter.cell;
  let dir = spec.emitter.dir;
  let hazardHit = false;
  let end = { cell, dir, out: true };
  while (cell !== null) {
    const key = `${cell}:${dir}`;
    if (seen.has(key)) {
      end = { cell, dir, out: false };
      break;
    }
    seen.add(key);
    const kind = spec.cells[cell] ?? CELL.empty;
    if (kind === CELL.pillar) {
      end = { cell, dir, out: false };
      break;
    }
    if (kind === CELL.mirror) dir = REFLECT[orient[cell] ? 1 : 0]![dir]!;
    beam.push({ cell, dir });
    if (kind === CELL.gem) lit.add(cell);
    if (kind === CELL.hazard) {
      hazardHit = true;
      end = { cell, dir, out: false };
      break;
    }
    const next = neighbour(spec.cols, spec.rows, cell, dir);
    if (next === null) {
      end = { cell, dir, out: true };
      break;
    }
    cell = next;
  }
  return { beam, end, gemsLit: lit.size, hazardHit };
}

const gemCount = (spec: MirrorsSpec) => spec.cells.filter((c) => c === CELL.gem).length;

/** Mirrors the solved beam touches, in order (for hints). */
function mirrorPath(spec: MirrorsSpec): number[] {
  return traceBeam(spec, spec.solution).beam.map((b) => b.cell).filter((c, i, a) => spec.cells[c] === CELL.mirror && a.indexOf(c) === i);
}

const mirrorsSolved = (spec: MirrorsSpec, orient: number[]) => {
  const t = traceBeam(spec, orient);
  return !t.hazardHit && t.gemsLit === gemCount(spec);
};

// ---------------------------------------------------------------- bells

export function bellNeighbours(layout: 'ring' | 'grid', count: number, i: number): number[] {
  if (layout === 'ring') return [(i + count - 1) % count, i, (i + 1) % count];
  const out = [i];
  for (let d = 0; d < 4; d++) {
    const n = neighbour(3, 3, i, d);
    if (n !== null) out.push(n);
  }
  return out;
}

export function pullBell(spec: Pick<BellsSpec, 'layout' | 'count'>, lit: boolean[], i: number): boolean[] {
  const next = [...lit];
  for (const n of new Set(bellNeighbours(spec.layout, spec.count, i))) next[n] = !next[n];
  return next;
}

/** The fewest pulls that light every bell from here, or null if it can't be done. */
export function bellSolution(spec: Pick<BellsSpec, 'layout' | 'count'>, lit: boolean[]): number[] | null {
  const n = spec.count;
  let best: number[] | null = null;
  for (let set = 0; set < 1 << n; set++) {
    const pulls = [...Array(n).keys()].filter((i) => set & (1 << i));
    if (best && pulls.length >= best.length) continue;
    let s = lit;
    for (const p of pulls) s = pullBell(spec, s, p);
    if (s.every(Boolean)) best = pulls;
  }
  return best;
}

// ---------------------------------------------------------------- mural

/** True if a sliding mural can be put back in order from this arrangement. */
export function muralSolvable(size: number, tiles: number[]): boolean {
  const gap = size * size - 1;
  const seq = tiles.filter((t) => t !== gap);
  let inv = 0;
  for (let i = 0; i < seq.length; i++) for (let j = i + 1; j < seq.length; j++) if (seq[i]! > seq[j]!) inv++;
  if (size % 2 === 1) return inv % 2 === 0;
  const gapRowFromBottom = size - Math.floor(tiles.indexOf(gap) / size);
  return (inv + gapRowFromBottom) % 2 === 1;
}

const muralDone = (tiles: number[]) => tiles.every((t, i) => t === i);

// ---------------------------------------------------------------- the common API

const spec = <T extends BoardSpec>(p: Puzzle) => p.board as T;

/** The state a board starts in. */
export function initialBoard(p: Puzzle): BoardState {
  if (isBoard3Kind(p.kind)) return initialBoard3(p);
  if (isBoard4Kind(p.kind)) return initialBoard4(p);
  switch (p.kind) {
    case 'memory': {
      const s = spec<MemorySpec>(p);
      return { matched: s.faces.map(() => false), up: [], misses: 0 };
    }
    case 'chimes':
      return { stage: Math.max(1, Math.min(spec<ChimesSpec>(p).start, spec<ChimesSpec>(p).sequence.length)), input: [], plays: 0 };
    case 'mural':
      return { tiles: [...spec<MuralSpec>(p).start], moves: 0 };
    case 'channels':
      return { rot: [...spec<ChannelsSpec>(p).start], wet: [], moves: 0, releases: 0 };
    case 'plates':
      return { pos: null, stepped: [], sprung: [] };
    case 'mirrors':
      return { orient: [...spec<MirrorsSpec>(p).start], moves: 0 };
    case 'bells':
      return { lit: [...spec<BellsSpec>(p).start], moves: 0 };
    default:
      return initialBoard2(p);
  }
}

/** How many hints a board can give. Never enough to solve it outright. */
export function boardMaxHints(p: Puzzle): number {
  if (isBoard3Kind(p.kind)) return p.board ? boardMaxHints3(p) : 0;
  if (isBoard4Kind(p.kind)) return p.board ? boardMaxHints4(p) : 0;
  if (!p.board) return 0;
  switch (p.kind) {
    case 'memory':
      return Math.max(0, spec<MemorySpec>(p).faces.length / 2 - 1);
    case 'chimes':
      return Math.max(0, spec<ChimesSpec>(p).sequence.length - 1);
    case 'mural':
      return Math.max(0, spec<MuralSpec>(p).size ** 2 - 2);
    case 'channels':
      return Math.max(0, channelPath(spec<ChannelsSpec>(p)).length - 1);
    case 'plates':
      return Math.max(0, (plateRoute(spec<PlatesSpec>(p))?.length ?? 1) - 1);
    case 'mirrors':
      return Math.max(0, mirrorPath(spec<MirrorsSpec>(p)).length - 1);
    case 'bells': {
      const s = spec<BellsSpec>(p);
      return Math.max(0, (bellSolution(s, s.start)?.length ?? 1) - 1);
    }
    default:
      return boardMaxHints2(p);
  }
}

/** What players see. `hints` is the number of hints earned; `solved` shows everything. */
export function boardView(p: Puzzle, state: BoardState | undefined, hints: number, solved: boolean): BoardView {
  if (isBoard3Kind(p.kind)) return boardView3(p, state as Board3State | undefined, hints, solved);
  if (isBoard4Kind(p.kind)) return boardView4(p, state as Board4State | undefined, hints, solved);
  const st = state ?? initialBoard(p);
  const h = Math.max(0, Math.min(hints, boardMaxHints(p)));
  switch (p.kind) {
    case 'memory': {
      const s = spec<MemorySpec>(p);
      const b = st as MemoryState;
      const glimpsed = s.faces.map((f) => f < h);
      return {
        kind: 'memory',
        cols: s.cols,
        rows: s.rows,
        faces: s.faces.map((f, i) => (solved || b.matched[i] || b.up.includes(i) || glimpsed[i] ? f : null)),
        matched: solved ? s.faces.map(() => true) : [...b.matched],
        up: [...b.up],
        glimpsed,
        misses: b.misses,
      };
    }
    case 'chimes': {
      const s = spec<ChimesSpec>(p);
      const b = st as ChimesState;
      const stage = solved ? s.sequence.length : b.stage;
      return {
        kind: 'chimes',
        tones: s.tones,
        length: s.sequence.length,
        stage,
        tune: s.sequence.slice(0, stage),
        entered: b.input.length,
        plays: b.plays,
        carved: s.sequence.map((t, i) => (solved || i < h ? t : null)),
      };
    }
    case 'mural': {
      const s = spec<MuralSpec>(p);
      const b = st as MuralState;
      return {
        kind: 'mural',
        size: s.size,
        tiles: solved ? s.start.map((_, i) => i) : [...b.tiles],
        picture: s.picture,
        moves: b.moves,
        moveLimit: s.moveLimit ?? 0,
        marked: [...Array(h).keys()],
      };
    }
    case 'channels': {
      const s = spec<ChannelsSpec>(p);
      const b = st as ChannelsState;
      const path = channelPath(s);
      const fixed = s.pieces.map((_, i) => solved || path.indexOf(i) >= 0 && path.indexOf(i) < h);
      const rot = b.rot.map((r, i) => (fixed[i] && !solved ? 0 : r));
      const live = s.showFlow || solved ? channelFlow(s, rot).wet : b.wet;
      return {
        kind: 'channels',
        cols: s.cols,
        rows: s.rows,
        masks: s.pieces.map((m, i) => rotateMask(m, rot[i] ?? 0)),
        fixed,
        source: s.source,
        sourceSide: s.sourceSide,
        basin: s.basin,
        basinSide: s.basinSide,
        fluid: s.fluid,
        wet: live,
        moves: b.moves,
        releases: b.releases,
      };
    }
    case 'plates': {
      const s = spec<PlatesSpec>(p);
      const b = st as PlatesState;
      const route = plateRoute(s) ?? [];
      return {
        kind: 'plates',
        cols: s.cols,
        rows: s.rows,
        glyphs: [...s.glyphs],
        pos: b.pos,
        stepped: [...b.stepped],
        sprung: [...b.sprung],
        known: solved ? route : route.slice(0, h),
      };
    }
    case 'mirrors': {
      const s = spec<MirrorsSpec>(p);
      const b = st as MirrorsState;
      const path = mirrorPath(s);
      const fixed = s.cells.map((_, i) => solved || (path.indexOf(i) >= 0 && path.indexOf(i) < h));
      const orient = b.orient.map((o, i) => (fixed[i] ? s.solution[i]! : o));
      return {
        kind: 'mirrors',
        cols: s.cols,
        rows: s.rows,
        cells: [...s.cells],
        orient,
        fixed,
        emitter: { ...s.emitter },
        ...traceBeam(s, orient),
        gems: gemCount(s),
        moves: b.moves,
      };
    }
    case 'bells': {
      const s = spec<BellsSpec>(p);
      const b = st as BellsState;
      return {
        kind: 'bells',
        layout: s.layout,
        lit: solved ? b.lit.map(() => true) : [...b.lit],
        moves: b.moves,
        moveLimit: s.moveLimit ?? 0,
        suggest: solved || h === 0 ? [] : (bellSolution(s, b.lit) ?? []).slice(0, h),
      };
    }
    default:
      return boardView2(p, state as Board2State | undefined, hints, solved);
  }
}

export interface MoveResult {
  state: BoardState;
  solved: boolean;
  /** A move that costs the party (a mismatch, a sprung plate, a stray beam...). */
  wrong: boolean;
  /** Something worth putting in the log (most moves are not). */
  text?: string;
  /** Log and sound event name. */
  event?: string;
}

const int = (v: unknown, what: string): number => {
  const n = Number(v);
  if (!Number.isInteger(n)) throw new Error(`Pick a ${what}`);
  return n;
};

/** Applies one player move. Throws on a move that isn't possible. */
export function applyMove(p: Puzzle, state: BoardState | undefined, move: unknown, hints: number, ctx: MoveContext = {}): MoveResult {
  if (isBoard3Kind(p.kind)) return applyMove3(p, state as Board3State | undefined, move, hints) as MoveResult;
  if (isBoard4Kind(p.kind)) return applyMove4(p, state as Board4State | undefined, move, hints, ctx) as MoveResult;
  const st = structuredClone(state ?? initialBoard(p));
  const m = (move && typeof move === 'object' ? move : {}) as Record<string, unknown>;
  const h = Math.max(0, Math.min(hints, boardMaxHints(p)));
  switch (p.kind) {
    case 'memory': {
      const s = spec<MemorySpec>(p);
      const b = st as MemoryState;
      const i = int(m.flip, 'tile');
      if (i < 0 || i >= s.faces.length) throw new Error('No such tile');
      if (b.matched[i]) throw new Error('That pair is already found');
      if (b.up.length >= 2) b.up = [];
      if (b.up.includes(i)) throw new Error('That tile is already face up');
      b.up.push(i);
      if (b.up.length < 2) return { state: b, solved: false, wrong: false, event: 'tile-flip' };
      const [a, c] = b.up as [number, number];
      if (s.faces[a] === s.faces[c]) {
        b.matched[a] = b.matched[c] = true;
        b.up = [];
        const done = b.matched.every(Boolean);
        return { state: b, solved: done, wrong: false, event: 'tile-match', text: `A pair: two ${MEMORY_FACES[s.faces[a]!] ?? 'tiles'} stay face up.` };
      }
      b.misses += 1;
      return { state: b, solved: false, wrong: true, event: 'tile-miss', text: `No match: ${MEMORY_FACES[s.faces[a]!] ?? '?'} and ${MEMORY_FACES[s.faces[c]!] ?? '?'}.` };
    }
    case 'chimes': {
      const s = spec<ChimesSpec>(p);
      const b = st as ChimesState;
      if (m.replay) {
        b.plays += 1;
        b.input = [];
        return { state: b, solved: false, wrong: false, event: 'chime-replay' };
      }
      const t = int(m.tone, 'chime');
      if (t < 0 || t >= s.tones) throw new Error('No such chime');
      if (s.sequence[b.input.length] !== t) {
        b.input = [];
        b.plays += 1;
        return { state: b, solved: false, wrong: true, event: 'chime-wrong', text: `A sour note. The statue falls silent, then begins the tune again (${b.stage} notes).` };
      }
      b.input.push(t);
      if (b.input.length < b.stage) return { state: b, solved: false, wrong: false, event: 'chime-note' };
      if (b.stage >= s.sequence.length) return { state: b, solved: true, wrong: false, event: 'chime-round' };
      b.stage += 1;
      b.input = [];
      b.plays += 1;
      return { state: b, solved: false, wrong: false, event: 'chime-round', text: `The echo holds. The statue plays a longer tune (${b.stage} of ${s.sequence.length} notes).` };
    }
    case 'mural': {
      const s = spec<MuralSpec>(p);
      const b = st as MuralState;
      const i = int(m.slide, 'tile');
      const gap = b.tiles.indexOf(s.size * s.size - 1);
      const near = [0, 1, 2, 3].some((d) => neighbour(s.size, s.size, gap, d) === i);
      if (!near) throw new Error('Only a tile next to the gap can slide');
      [b.tiles[gap], b.tiles[i]] = [b.tiles[i]!, b.tiles[gap]!];
      b.moves += 1;
      const over = !!s.moveLimit && b.moves > s.moveLimit;
      if (muralDone(b.tiles)) return { state: b, solved: true, wrong: false, event: 'mural-slide' };
      return { state: b, solved: false, wrong: over, event: over ? 'mural-strain' : 'mural-slide', text: over ? `The stones grind and groan: past ${s.moveLimit} moves.` : undefined };
    }
    case 'channels': {
      const s = spec<ChannelsSpec>(p);
      const b = st as ChannelsState;
      const path = channelPath(s);
      const isFixed = (c: number) => path.indexOf(c) >= 0 && path.indexOf(c) < h;
      if (m.release) {
        const rot = b.rot.map((r, i) => (isFixed(i) ? 0 : r));
        const flow = channelFlow(s, rot);
        b.wet = flow.wet;
        b.releases += 1;
        const what = s.fluid === 'lava' ? 'Lava' : s.fluid === 'light' ? 'Light' : 'Water';
        if (flow.reached) return { state: b, solved: true, wrong: false, event: 'channel-flow', text: `${what} runs true from source to basin.` };
        return { state: b, solved: false, wrong: true, event: 'channel-spill', text: `${what} spills from a broken channel ${flow.wet.length ? `after ${flow.wet.length} stone${flow.wet.length === 1 ? '' : 's'}` : 'at once'}.` };
      }
      const c = int(m.turn, 'stone');
      if (c < 0 || c >= s.pieces.length) throw new Error('No such stone');
      if (isFixed(c)) throw new Error('That stone is set fast');
      if (!s.pieces[c]) throw new Error('That stone has no channel');
      b.rot[c] = ((b.rot[c] ?? 0) + 1) % 4;
      b.moves += 1;
      b.wet = [];
      return { state: b, solved: false, wrong: false, event: 'channel-turn' };
    }
    case 'plates': {
      const s = spec<PlatesSpec>(p);
      const b = st as PlatesState;
      if (m.back) {
        b.pos = null;
        return { state: b, solved: false, wrong: false, event: 'plate-back' };
      }
      const c = int(m.step, 'plate');
      if (c < 0 || c >= s.glyphs.length) throw new Error('No such plate');
      const row = Math.floor(c / s.cols);
      const ok = b.pos === null ? row === s.rows - 1 : [0, 1, 2, 3].some((d) => neighbour(s.cols, s.rows, b.pos!, d) === c);
      if (!ok) throw new Error(b.pos === null ? 'Step onto the nearest row first' : 'You can only step to a plate beside you');
      const glyph = PLATE_GLYPHS[s.glyphs[c]!] ?? 'plate';
      if (!s.safe.includes(s.glyphs[c]!)) {
        if (!b.sprung.includes(c)) b.sprung.push(c);
        b.pos = null;
        return { state: b, solved: false, wrong: true, event: 'plate-sprung', text: `The ${glyph} plate sinks with a click. Whoever stood on it is thrown back to the ledge.` };
      }
      if (!b.stepped.includes(c)) b.stepped.push(c);
      b.pos = c;
      if (row === 0) return { state: b, solved: true, wrong: false, event: 'plate-safe', text: 'The far side: every plate held.' };
      return { state: b, solved: false, wrong: false, event: 'plate-safe' };
    }
    case 'mirrors': {
      const s = spec<MirrorsSpec>(p);
      const b = st as MirrorsState;
      const path = mirrorPath(s);
      const c = int(m.turn, 'mirror');
      if (s.cells[c] !== CELL.mirror) throw new Error('That is not a mirror');
      if (path.indexOf(c) >= 0 && path.indexOf(c) < h) throw new Error('That mirror is set fast');
      b.orient[c] = b.orient[c] ? 0 : 1;
      b.moves += 1;
      const orient = b.orient.map((o, i) => (path.indexOf(i) >= 0 && path.indexOf(i) < h ? s.solution[i]! : o));
      const t = traceBeam(s, orient);
      if (mirrorsSolved(s, orient)) return { state: b, solved: true, wrong: false, event: 'mirror-turn', text: 'Every gem blazes with light.' };
      if (t.hazardHit) return { state: b, solved: false, wrong: true, event: 'beam-stray', text: 'The beam strikes something it should not. Smoke and a flash of heat.' };
      return { state: b, solved: false, wrong: false, event: 'mirror-turn' };
    }
    case 'bells': {
      const s = spec<BellsSpec>(p);
      const b = st as BellsState;
      const i = int(m.pull, 'rope');
      if (i < 0 || i >= s.count) throw new Error('No such rope');
      b.lit = pullBell(s, b.lit, i);
      b.moves += 1;
      const over = !!s.moveLimit && b.moves > s.moveLimit;
      if (b.lit.every(Boolean)) return { state: b, solved: true, wrong: false, event: 'bell-pull', text: 'Every bell rings together.' };
      return { state: b, solved: false, wrong: over, event: over ? 'bell-strain' : 'bell-pull', text: over ? `The ropes are pulled too often (${b.moves}).` : undefined };
    }
    default:
      return applyMove2(p, state as Board2State | undefined, move, hints);
  }
}

// ---------------------------------------------------------------- checking designs

export function boardProblems(p: Puzzle): string[] {
  if (isBoard2Kind(p.kind)) return p.board ? boardProblems2(p) : ['The puzzle has no board.'];
  if (isBoard3Kind(p.kind)) return p.board ? boardProblems3(p) : ['The puzzle has no board.'];
  if (isBoard4Kind(p.kind)) return p.board ? boardProblems4(p) : ['The puzzle has no board.'];
  const out: string[] = [];
  const b = p.board as unknown as Record<string, unknown> | undefined;
  if (!b) return ['The puzzle has no board.'];
  const grid = (cols: unknown, rows: unknown, min: number, max: number) => {
    if (!Number.isInteger(cols) || !Number.isInteger(rows) || (cols as number) < min || (rows as number) < min || (cols as number) > max || (rows as number) > max) out.push(`The board must be ${min} to ${max} a side.`);
  };
  switch (p.kind) {
    case 'memory': {
      const s = p.board as MemorySpec;
      grid(s.cols, s.rows, 2, 6);
      if (!Array.isArray(s.faces) || s.faces.length !== s.cols * s.rows) out.push('Every tile needs a face.');
      else {
        if (s.faces.length % 2) out.push('Use an even number of tiles.');
        const counts = new Map<number, number>();
        for (const f of s.faces) counts.set(f, (counts.get(f) ?? 0) + 1);
        if ([...counts.values()].some((n) => n !== 2)) out.push('Each face must appear exactly twice.');
        if ([...counts.keys()].some((f) => !Number.isInteger(f) || f < 0 || f >= MEMORY_FACES.length)) out.push('Unknown face.');
        // Hints reveal faces 0, 1, 2... so faces must be numbered from 0 with no gaps.
        if ([...counts.keys()].some((f) => f >= counts.size)) out.push('Faces must be numbered from the first one with no gaps.');
      }
      break;
    }
    case 'chimes': {
      const s = p.board as ChimesSpec;
      if (!Number.isInteger(s.tones) || s.tones < 3 || s.tones > CHIME_NAMES.length) out.push(`Use 3 to ${CHIME_NAMES.length} chimes.`);
      if (!Array.isArray(s.sequence) || s.sequence.length < 3 || s.sequence.length > 9) out.push('The tune needs 3 to 9 notes.');
      else if (s.sequence.some((t) => !Number.isInteger(t) || t < 0 || t >= s.tones)) out.push('The tune uses a chime that is not there.');
      if (!Number.isInteger(s.start) || s.start < 1 || s.start > 3) out.push('The first echo is 1 to 3 notes.');
      break;
    }
    case 'mural': {
      const s = p.board as MuralSpec;
      if (s.size !== 3 && s.size !== 4) out.push('A mural is 3 or 4 tiles a side.');
      else if (!isPerm(s.start ?? [], s.size * s.size)) out.push('Every tile must be on the mural once.');
      else if (!muralSolvable(s.size, s.start)) out.push('This arrangement can never be put back in order. Shuffle it again.');
      else if (muralDone(s.start)) out.push('The mural starts already solved.');
      if (!Number.isInteger(s.picture) || s.picture < 0 || s.picture >= MURAL_PICTURES.length) out.push('Unknown picture.');
      break;
    }
    case 'channels': {
      const s = p.board as ChannelsSpec;
      grid(s.cols, s.rows, 3, 7);
      const n = s.cols * s.rows;
      if (!Array.isArray(s.pieces) || s.pieces.length !== n || !Array.isArray(s.start) || s.start.length !== n) {
        out.push('Every stone needs a channel and a starting turn.');
        break;
      }
      if (!(Number.isInteger(s.source) && s.source >= 0 && s.source < n && Number.isInteger(s.basin) && s.basin >= 0 && s.basin < n)) out.push('Place the source and the basin.');
      else if (!channelFlow(s, s.pieces.map(() => 0)).reached) out.push('The channels as designed do not join the source to the basin.');
      else if (channelFlow(s, s.start).reached) out.push('The channels start already joined. Turn some stones.');
      if (!['water', 'lava', 'light'].includes(s.fluid)) out.push('Unknown flow.');
      break;
    }
    case 'plates': {
      const s = p.board as PlatesSpec;
      grid(s.cols, s.rows, 3, 8);
      if (!Array.isArray(s.glyphs) || s.glyphs.length !== s.cols * s.rows) out.push('Every plate needs a glyph.');
      else if (s.glyphs.some((g) => !Number.isInteger(g) || g < 0 || g >= PLATE_GLYPHS.length)) out.push('Unknown glyph.');
      if (!Array.isArray(s.safe) || !s.safe.length) out.push('At least one glyph must be safe.');
      else if (!out.length && !plateRoute(s)) out.push('There is no safe way across.');
      break;
    }
    case 'mirrors': {
      const s = p.board as MirrorsSpec;
      grid(s.cols, s.rows, 3, 8);
      const n = s.cols * s.rows;
      if (!Array.isArray(s.cells) || s.cells.length !== n || !Array.isArray(s.start) || s.start.length !== n || !Array.isArray(s.solution) || s.solution.length !== n) {
        out.push('Every cell needs a kind and a mirror angle.');
        break;
      }
      if (!gemCount(s)) out.push('Place at least one gem for the beam to light.');
      if (!s.emitter || !(s.emitter.cell >= 0 && s.emitter.cell < n) || !(s.emitter.dir >= 0 && s.emitter.dir < 4)) out.push('Place the light.');
      else if (!mirrorsSolved(s, s.solution)) out.push('The solution does not light every gem without striking a hazard.');
      else if (mirrorsSolved(s, s.start)) out.push('The mirrors start already solved. Turn some.');
      break;
    }
    case 'bells': {
      const s = p.board as BellsSpec;
      if (s.layout === 'grid' && s.count !== 9) out.push('A grid has 9 bells.');
      if (s.layout === 'ring' && (s.count < 5 || s.count > 9)) out.push('A ring has 5 to 9 bells.');
      if (s.layout !== 'grid' && s.layout !== 'ring') out.push('Unknown layout.');
      if (!Array.isArray(s.start) || s.start.length !== s.count) out.push('Every bell needs a starting state.');
      else if (s.start.every(Boolean)) out.push('Every bell starts ringing. Silence some.');
      else if (!bellSolution(s, s.start)) out.push('No pulls can ring every bell from here.');
      break;
    }
  }
  return out;
}

// ---------------------------------------------------------------- random designs

type Rnd = () => number;
const pickN = (rnd: Rnd, n: number) => Math.floor(rnd() * n);
function shuffle<T>(a: T[], rnd: Rnd): T[] {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = pickN(rnd, i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export interface BoardOptions extends Board2Options, Omit<Board3Options, 'cols' | 'rows' | 'count'>, Board4Options {
  cols?: number;
  rows?: number;
  size?: number;
  length?: number;
  fluid?: Fluid;
  layout?: 'ring' | 'grid';
}

/** A fresh, solvable board of a kind, with a clue to go with it. */
export function randomBoard(kind: BoardKind, rnd: Rnd = Math.random, o: BoardOptions = {}): { board: BoardSpec; clue: string } {
  if (isBoard2Kind(kind)) return randomBoard2(kind, rnd, o);
  if (isBoard3Kind(kind)) return randomBoard3(kind, rnd, o);
  if (isBoard4Kind(kind)) return randomBoard4(kind, rnd, o);
  switch (kind) {
    case 'memory': {
      const cols = o.cols ?? 4;
      const rows = o.rows ?? 3;
      const pairs = Math.floor((cols * rows) / 2);
      const faces = shuffle([...Array(pairs).keys()].flatMap((f) => [f, f]), rnd);
      return { board: { cols, rows: (pairs * 2) / cols, faces }, clue: 'Stone tiles line the wall, each carved on its hidden face. Turn them two at a time and find every pair.' };
    }
    case 'chimes': {
      const tones = 4;
      const length = o.length ?? 6;
      const sequence = Array.from({ length }, () => pickN(rnd, tones));
      return { board: { tones, sequence, start: 2 }, clue: 'A bronze statue raises its hands and strikes a tune on the chimes around it. It waits for you to answer, note for note.' };
    }
    case 'mural': {
      const size = o.size ?? 3;
      const n = size * size;
      let tiles = [...Array(n).keys()];
      let gap = n - 1;
      let last = -1;
      for (let k = 0; k < (size === 3 ? 60 : 140) || muralDone(tiles); k++) {
        const opts = [0, 1, 2, 3].map((d) => neighbour(size, size, gap, d)).filter((c): c is number => c !== null && c !== last);
        const c = opts[pickN(rnd, opts.length)]!;
        [tiles[gap], tiles[c]] = [tiles[c]!, tiles[gap]!];
        last = gap;
        gap = c;
      }
      tiles = [...tiles];
      const picture = pickN(rnd, MURAL_PICTURES.length);
      return { board: { size, start: tiles, picture, moveLimit: 0 }, clue: 'A carved mural has been broken into sliding panels. Restore the picture.' };
    }
    case 'channels':
      return randomChannels(rnd, o);
    case 'plates':
      return randomPlates(rnd, o);
    case 'mirrors':
      return randomMirrors(rnd, o);
    case 'bells': {
      const layout = o.layout ?? 'ring';
      const count = layout === 'grid' ? 9 : 7;
      const spec: BellsSpec = { layout, count, start: Array(count).fill(true), moveLimit: 0 };
      for (let tries = 0; tries < 50; tries++) {
        let lit: boolean[] = Array(count).fill(true);
        const pulls = shuffle([...Array(count).keys()], rnd).slice(0, 3 + pickN(rnd, 2));
        for (const pl of pulls) lit = pullBell(spec, lit, pl);
        if (!lit.every(Boolean) && (bellSolution(spec, lit)?.length ?? 0) >= 2) {
          spec.start = lit;
          break;
        }
      }
      return {
        board: spec,
        clue:
          layout === 'ring'
            ? 'Bell ropes hang in a ring. Each rope swings its own bell and both its neighbours: a silent bell rings, a ringing one falls silent. Make them all ring at once.'
            : 'Nine braziers in a square, each with a chain. A pull flares or smothers that brazier and those beside it. Light them all.',
      };
    }
  }
}

function randomChannels(rnd: Rnd, o: BoardOptions): { board: ChannelsSpec; clue: string } {
  const cols = o.cols ?? 5;
  const rows = o.rows ?? 5;
  const fluid = o.fluid ?? 'water';
  for (;;) {
    const source = pickN(rnd, rows) * cols;
    const basin = pickN(rnd, rows) * cols + cols - 1;
    // Randomised depth-first search for a path from source to basin.
    const path = [source];
    const seen = new Set(path);
    const walk = (c: number): boolean => {
      if (c === basin) return true;
      for (const d of shuffle([0, 1, 2, 3], rnd)) {
        const n = neighbour(cols, rows, c, d);
        if (n === null || seen.has(n)) continue;
        seen.add(n);
        path.push(n);
        if (walk(n)) return true;
        path.pop();
      }
      return false;
    };
    if (!walk(source)) continue;
    if (path.length < cols + 1) continue;
    const pieces = Array<number>(cols * rows).fill(0);
    const dirTo = (a: number, b: number) => [0, 1, 2, 3].find((d) => neighbour(cols, rows, a, d) === b)!;
    path.forEach((c, i) => {
      const inSide = i === 0 ? 3 : dirTo(c, path[i - 1]!);
      const outSide = i === path.length - 1 ? 1 : dirTo(c, path[i + 1]!);
      pieces[c] = (1 << inSide) | (1 << outSide);
    });
    // Fill the rest with loose pieces: straights, bends, tees and dead ends.
    const LOOSE = [0b0101, 0b0011, 0b0111, 0b0001, 0b0011, 0b0101];
    for (let c = 0; c < pieces.length; c++) if (!pieces[c]) pieces[c] = rotateMask(LOOSE[pickN(rnd, LOOSE.length)]!, pickN(rnd, 4));
    const start = pieces.map(() => pickN(rnd, 4));
    const spec: ChannelsSpec = { cols, rows, pieces, start, source, sourceSide: 3, basin, basinSide: 1, fluid, showFlow: false };
    if (channelFlow(spec, start).reached) continue;
    const what = fluid === 'lava' ? 'Lava wells up' : fluid === 'light' ? 'A shaft of sunlight falls' : 'Water trickles';
    return { board: spec, clue: `${what} at one side of a floor of carved stones; a basin waits at the other. Turn the stones to make one channel, then open the sluice.` };
  }
}

function randomPlates(rnd: Rnd, o: BoardOptions): { board: PlatesSpec; clue: string } {
  const cols = o.cols ?? 5;
  const rows = o.rows ?? 6;
  const glyphSet = shuffle([...PLATE_GLYPHS.keys()], rnd).slice(0, 5);
  const safe = glyphSet.slice(0, 2);
  const unsafe = glyphSet.slice(2);
  for (;;) {
    const glyphs = Array.from({ length: cols * rows }, () => unsafe[pickN(rnd, unsafe.length)]!);
    // A wandering safe path from the near edge to the far one.
    let c = (rows - 1) * cols + pickN(rnd, cols);
    const path = [c];
    while (Math.floor(c / cols) > 0) {
      const dirs = [0, 0, 1, 3].filter((d) => {
        const n = neighbour(cols, rows, c, d);
        return n !== null && !path.includes(n);
      });
      if (!dirs.length) break;
      c = neighbour(cols, rows, c, dirs[pickN(rnd, dirs.length)]!)!;
      path.push(c);
    }
    if (Math.floor(c / cols) !== 0) continue;
    for (const pc of path) glyphs[pc] = safe[pickN(rnd, safe.length)]!;
    // A few stray safe plates so the route isn't simply "follow the safe ones".
    for (let k = 0; k < Math.floor((cols * rows) / 6); k++) glyphs[pickN(rnd, glyphs.length)] = safe[pickN(rnd, safe.length)]!;
    const spec: PlatesSpec = { cols, rows, glyphs, safe };
    if (!plateRoute(spec)) continue;
    const names = safe.map((g) => PLATE_GLYPHS[g]).join(' and the ');
    return { board: spec, clue: `Carved above the arch: "Walk only beneath the ${names}; all else falls away."` };
  }
}

function randomMirrors(rnd: Rnd, o: BoardOptions): { board: MirrorsSpec; clue: string } {
  const cols = o.cols ?? 6;
  const rows = o.rows ?? 6;
  const n = cols * rows;
  for (;;) {
    const cells = Array<number>(n).fill(CELL.empty);
    const solution = Array<number>(n).fill(0);
    const row = pickN(rnd, rows);
    const emitter = { cell: row * cols, dir: 1 };
    let cell = emitter.cell;
    let dir = 1;
    const used = new Set<number>();
    const pathCells: number[] = [];
    let mirrors = 0;
    let ok = true;
    for (let steps = 0; steps < 40; steps++) {
      used.add(cell);
      pathCells.push(cell);
      const turn = mirrors < 4 && steps > 0 && rnd() < 0.4;
      if (turn) {
        const newDir = rnd() < 0.5 ? (dir + 1) % 4 : (dir + 3) % 4;
        const next = neighbour(cols, rows, cell, newDir);
        if (next !== null && !used.has(next)) {
          cells[cell] = CELL.mirror;
          solution[cell] = REFLECT[0]![dir] === newDir ? 0 : 1;
          dir = newDir;
          mirrors++;
          cell = next;
          continue;
        }
      }
      const next = neighbour(cols, rows, cell, dir);
      if (next === null) break;
      if (used.has(next)) {
        ok = false;
        break;
      }
      cell = next;
    }
    if (!ok || mirrors < 3) continue;
    const plain = pathCells.filter((c) => cells[c] === CELL.empty && c !== emitter.cell);
    if (plain.length < 3) continue;
    for (const g of shuffle(plain, rnd).slice(0, 3)) cells[g] = CELL.gem;
    const free = shuffle([...Array(n).keys()].filter((c) => !used.has(c)), rnd);
    free.slice(0, 2).forEach((c) => (cells[c] = CELL.hazard));
    free.slice(2, 4).forEach((c) => (cells[c] = CELL.pillar));
    free.slice(4, 7).forEach((c) => {
      cells[c] = CELL.mirror;
      solution[c] = pickN(rnd, 2);
    });
    const start = solution.map((s, i) => (cells[i] === CELL.mirror && rnd() < 0.6 ? 1 - s : s));
    const spec: MirrorsSpec = { cols, rows, cells, start, solution, emitter };
    if (!mirrorsSolved(spec, solution)) continue;
    if (mirrorsSolved(spec, start)) {
      const first = mirrorPath(spec)[0]!;
      start[first] = 1 - solution[first]!;
      if (mirrorsSolved(spec, start)) continue;
    }
    return { board: spec, clue: 'A shaft of light falls through a slot in the wall. Bronze mirrors on pivots stand about the floor, and three dull gems are set in the flagstones. Light every gem. Keep the light from the oil jars.' };
  }
}

/** Reads a board design from untrusted JSON. Bad designs are kept so the editor can show what's wrong. */
export function readBoard(kind: BoardKind, raw: unknown): BoardSpec | undefined {
  if (isBoard2Kind(kind)) return readBoard2(kind, raw);
  if (isBoard3Kind(kind)) return readBoard3(kind, raw);
  if (isBoard4Kind(kind)) return readBoard4(kind, raw);
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const ints = (v: unknown, max = 100) => (Array.isArray(v) ? v.slice(0, max).map((x) => Math.trunc(Number(x)) || 0) : []);
  const num = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : d);
  switch (kind) {
    case 'memory':
      return { cols: num(r.cols, 4), rows: num(r.rows, 3), faces: ints(r.faces, 36) };
    case 'chimes':
      return { tones: num(r.tones, 4), sequence: ints(r.sequence, 9), start: num(r.start, 2) };
    case 'mural':
      return { size: num(r.size, 3), start: ints(r.start, 16), picture: num(r.picture), moveLimit: Math.max(0, num(r.moveLimit)) };
    case 'channels':
      return {
        cols: num(r.cols, 5),
        rows: num(r.rows, 5),
        pieces: ints(r.pieces, 49).map((m) => m & 15),
        start: ints(r.start, 49).map((t) => ((t % 4) + 4) % 4),
        source: num(r.source),
        sourceSide: num(r.sourceSide, 3) & 3,
        basin: num(r.basin),
        basinSide: num(r.basinSide, 1) & 3,
        fluid: r.fluid === 'lava' || r.fluid === 'light' ? r.fluid : 'water',
        showFlow: !!r.showFlow,
      };
    case 'plates':
      return { cols: num(r.cols, 5), rows: num(r.rows, 6), glyphs: ints(r.glyphs, 64), safe: ints(r.safe, 8) };
    case 'mirrors': {
      const e = (r.emitter ?? {}) as Record<string, unknown>;
      return {
        cols: num(r.cols, 6),
        rows: num(r.rows, 6),
        cells: ints(r.cells, 64),
        start: ints(r.start, 64).map((x) => (x ? 1 : 0)),
        solution: ints(r.solution, 64).map((x) => (x ? 1 : 0)),
        emitter: { cell: num(e.cell), dir: num(e.dir, 1) & 3 },
      };
    }
    case 'bells':
      return {
        layout: r.layout === 'grid' ? 'grid' : 'ring',
        count: num(r.count, 7),
        start: Array.isArray(r.start) ? r.start.slice(0, 9).map(Boolean) : [],
        moveLimit: Math.max(0, num(r.moveLimit)),
      };
  }
}
