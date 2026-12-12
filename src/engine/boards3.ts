/**
 * The third set of chamber puzzles, from the fen: the ferry crossing, the reed
 * lattice and the hag's stones. Same contract as boards.ts and boards2.ts
 * (design, state, player view, moves, hints, checks, random designs, reading
 * untrusted JSON); boards.ts hands these kinds over to this file.
 *
 * All three are original designs on old, public-domain puzzle shapes (a river
 * crossing, a picture grid from run-length clues, and a take-away stone game).
 */

import type { Puzzle } from './types';

export type Board3Kind = 'ferry' | 'weave' | 'stones';
export const BOARD3_KINDS: Board3Kind[] = ['ferry', 'weave', 'stones'];
export const isBoard3Kind = (k: string): k is Board3Kind => (BOARD3_KINDS as string[]).includes(k);

// ---------------------------------------------------------------- designs

export interface FerrySpec {
  /** What has to cross, as the players see it. */
  items: string[];
  /** How many items the punt carries beside the ferryman. */
  seats: number;
  /** Pairs that must never be left on a bank without the ferryman. */
  enemies: [number, number][];
}

export interface WeaveSpec {
  cols: number;
  rows: number;
  /** The picture, row by row: true where a reed is pushed through. */
  cells: boolean[];
  /** What the picture shows, for the GM and the victory line. */
  picture: string;
}

export interface StonesSpec {
  /** Stones in each pile at the start (1 to 3 piles of 1 to 9). */
  piles: number[];
  /** Most stones one may take from a pile in a turn. 0: any number. */
  maxTake: number;
  /** true: whoever takes the last stone wins. false: whoever takes it loses. */
  lastWins: boolean;
  /** Who sits across the table. */
  opponent: string;
}

export type Board3Spec = FerrySpec | WeaveSpec | StonesSpec;

// ---------------------------------------------------------------- states

export interface FerryState {
  /** Per item: on the far bank. */
  far: boolean[];
  /** The punt (and the ferryman) is on the far bank. */
  boatFar: boolean;
  moves: number;
}
export interface WeaveState {
  /** Per cell: 0 untouched, 1 reed pushed through, 2 marked empty. */
  marks: number[];
  moves: number;
}
export interface StonesState {
  piles: number[];
  /** What the opponent took last, for the players to read. */
  last: { pile: number; take: number } | null;
  games: number;
}

export type Board3State = FerryState | WeaveState | StonesState;

// ---------------------------------------------------------------- views

export type FerryStep = number[];

export interface FerryView {
  kind: 'ferry';
  items: string[];
  seats: number;
  enemies: [number, number][];
  far: boolean[];
  boatFar: boolean;
  moves: number;
  /** Crossings a hint has worked out from where things stand now. */
  suggest: FerryStep[];
}
export interface WeaveView {
  kind: 'weave';
  cols: number;
  rows: number;
  rowClues: number[][];
  colClues: number[][];
  marks: number[];
  /** Cells a hint has shown: true filled, false empty, null unknown. */
  known: (boolean | null)[];
  moves: number;
}
export interface StonesView {
  kind: 'stones';
  piles: number[];
  maxTake: number;
  lastWins: boolean;
  opponent: string;
  last: { pile: number; take: number } | null;
  games: number;
  /** A winning take a hint has found, if there is one from here. */
  suggest: { pile: number; take: number } | null;
}

export type Board3View = FerryView | WeaveView | StonesView;

// ---------------------------------------------------------------- ferry logic

const bit = (far: boolean[]) => far.reduce((t, f, i) => t | (f ? 1 << i : 0), 0);

/** True if a bank holding these items (bitmask) is safe without the ferryman. */
function bankSafe(spec: FerrySpec, mask: number): boolean {
  return spec.enemies.every(([a, b]) => !((mask >> a) & 1 && (mask >> b) & 1));
}

/** Every crossing from a state that leaves the bank behind safe: the items to carry. */
function ferryMoves(spec: FerrySpec, farMask: number, boatFar: boolean): number[][] {
  const n = spec.items.length;
  const here = boatFar ? farMask : ((1 << n) - 1) & ~farMask;
  const idx = [...Array(n).keys()].filter((i) => (here >> i) & 1);
  const out: number[][] = [[]];
  for (let k = 1; k <= spec.seats; k++) {
    const pick = (start: number, acc: number[]) => {
      if (acc.length === k) return void out.push([...acc]);
      for (let j = start; j < idx.length; j++) pick(j + 1, [...acc, idx[j]!]);
    };
    pick(0, []);
  }
  return out.filter((carry) => {
    const cm = carry.reduce((t, i) => t | (1 << i), 0);
    return bankSafe(spec, here & ~cm);
  });
}

/** The shortest list of crossings from here to everything on the far bank, or null. */
export function ferrySolution(spec: FerrySpec, far: boolean[], boatFar: boolean): FerryStep[] | null {
  const n = spec.items.length;
  const all = (1 << n) - 1;
  const key = (m: number, b: boolean) => m * 2 + (b ? 1 : 0);
  const start = key(bit(far), boatFar);
  const prev = new Map<number, [number, number[]] | null>([[start, null]]);
  const queue = [start];
  while (queue.length) {
    const k = queue.shift()!;
    const m = k >> 1;
    const b = (k & 1) === 1;
    if (m === all) {
      const steps: FerryStep[] = [];
      for (let c = k; prev.get(c); c = prev.get(c)![0]) steps.unshift(prev.get(c)![1]);
      return steps;
    }
    for (const carry of ferryMoves(spec, m, b)) {
      const cm = carry.reduce((t, i) => t | (1 << i), 0);
      const nk = key(b ? m & ~cm : m | cm, !b);
      if (!prev.has(nk)) {
        prev.set(nk, [k, carry]);
        queue.push(nk);
      }
    }
  }
  return null;
}

// ---------------------------------------------------------------- weave logic

export function runs(line: boolean[]): number[] {
  const out: number[] = [];
  let r = 0;
  for (const c of line) {
    if (c) r += 1;
    else if (r) (out.push(r), (r = 0));
  }
  if (r) out.push(r);
  return out;
}

export function weaveClues(s: Pick<WeaveSpec, 'cols' | 'rows'>, cells: boolean[]): { rows: number[][]; cols: number[][] } {
  const rows = [...Array(s.rows).keys()].map((y) => runs(cells.slice(y * s.cols, y * s.cols + s.cols)));
  const cols = [...Array(s.cols).keys()].map((x) => runs([...Array(s.rows).keys()].map((y) => cells[y * s.cols + x]!)));
  return { rows, cols };
}

const sameRuns = (a: number[][], b: number[][]) => a.length === b.length && a.every((r, i) => r.length === b[i]!.length && r.every((v, j) => v === b[i]![j]));

/** The order hints show cells in: spread over the picture, filled cells first. */
function weaveHintOrder(s: WeaveSpec): number[] {
  const filled = s.cells.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
  const step = Math.max(1, Math.floor(filled.length / 6));
  const order: number[] = [];
  for (let k = 0; k < step; k++) for (let j = k; j < filled.length; j += step) order.push(filled[j]!);
  return order;
}

// ---------------------------------------------------------------- stones logic

const pileKey = (piles: number[]) => piles.join(',');

/** True if the player about to move can force a win from here. */
export function stonesWin(spec: Pick<StonesSpec, 'maxTake' | 'lastWins'>, piles: number[], memo = new Map<string, boolean>()): boolean {
  const k = pileKey(piles);
  const known = memo.get(k);
  if (known !== undefined) return known;
  let win: boolean;
  if (piles.every((p) => p === 0)) {
    // The other side took the last stone.
    win = !spec.lastWins;
  } else {
    win = stonesTakes(spec, piles).some(({ pile, take }) => !stonesWin(spec, piles.map((p, i) => (i === pile ? p - take : p)), memo));
  }
  memo.set(k, win);
  return win;
}

function stonesTakes(spec: Pick<StonesSpec, 'maxTake'>, piles: number[]): { pile: number; take: number }[] {
  const out: { pile: number; take: number }[] = [];
  piles.forEach((p, i) => {
    const most = spec.maxTake > 0 ? Math.min(spec.maxTake, p) : p;
    for (let t = 1; t <= most; t++) out.push({ pile: i, take: t });
  });
  return out;
}

/** A take that wins from here, or null if every take loses against perfect play. */
export function stonesBestTake(spec: Pick<StonesSpec, 'maxTake' | 'lastWins'>, piles: number[]): { pile: number; take: number } | null {
  const memo = new Map<string, boolean>();
  return stonesTakes(spec, piles).find(({ pile, take }) => !stonesWin(spec, piles.map((p, i) => (i === pile ? p - take : p)), memo)) ?? null;
}

// ---------------------------------------------------------------- the common API

const spec = <T>(p: Puzzle) => p.board as unknown as T;

export function initialBoard3(p: Puzzle): Board3State {
  switch (p.kind) {
    case 'ferry':
      return { far: spec<FerrySpec>(p).items.map(() => false), boatFar: false, moves: 0 };
    case 'weave': {
      const s = spec<WeaveSpec>(p);
      return { marks: Array(s.cols * s.rows).fill(0), moves: 0 };
    }
    case 'stones':
      return { piles: [...spec<StonesSpec>(p).piles], last: null, games: 0 };
    default:
      throw new Error(`${p.kind} is not a chamber puzzle`);
  }
}

export function boardMaxHints3(p: Puzzle): number {
  switch (p.kind) {
    case 'ferry': {
      const s = spec<FerrySpec>(p);
      return Math.max(0, Math.min(4, (ferrySolution(s, s.items.map(() => false), false)?.length ?? 1) - 1));
    }
    case 'weave': {
      const s = spec<WeaveSpec>(p);
      return Math.max(0, Math.min(6, s.cells.filter(Boolean).length - 1));
    }
    case 'stones':
      return 3;
    default:
      return 0;
  }
}

export function boardView3(p: Puzzle, state: Board3State | undefined, hints: number, solved: boolean): Board3View {
  const st = state ?? initialBoard3(p);
  const h = Math.max(0, Math.min(hints, boardMaxHints3(p)));
  switch (p.kind) {
    case 'ferry': {
      const s = spec<FerrySpec>(p);
      const b = st as FerryState;
      const far = solved ? s.items.map(() => true) : b.far;
      return {
        kind: 'ferry',
        items: [...s.items],
        seats: s.seats,
        enemies: s.enemies.map(([a, c]) => [a, c] as [number, number]),
        far: [...far],
        boatFar: solved || b.boatFar,
        moves: b.moves,
        suggest: solved || h === 0 ? [] : (ferrySolution(s, b.far, b.boatFar) ?? []).slice(0, h),
      };
    }
    case 'weave': {
      const s = spec<WeaveSpec>(p);
      const b = st as WeaveState;
      const clues = weaveClues(s, s.cells);
      const shown = new Set(weaveHintOrder(s).slice(0, h));
      return {
        kind: 'weave',
        cols: s.cols,
        rows: s.rows,
        rowClues: clues.rows,
        colClues: clues.cols,
        marks: solved ? s.cells.map((c) => (c ? 1 : 2)) : [...b.marks],
        known: s.cells.map((c, i) => (solved || shown.has(i) ? c : null)),
        moves: b.moves,
      };
    }
    case 'stones': {
      const s = spec<StonesSpec>(p);
      const b = st as StonesState;
      return {
        kind: 'stones',
        piles: [...b.piles],
        maxTake: s.maxTake,
        lastWins: s.lastWins,
        opponent: s.opponent,
        last: b.last ? { ...b.last } : null,
        games: b.games,
        suggest: solved || h === 0 ? null : stonesBestTake(s, b.piles),
      };
    }
    default:
      throw new Error(`${p.kind} is not a chamber puzzle`);
  }
}

export interface Move3Result {
  state: Board3State;
  solved: boolean;
  wrong: boolean;
  text?: string;
  event?: string;
}

const int = (v: unknown, what: string): number => {
  const n = Number(v);
  if (!Number.isInteger(n)) throw new Error(`Pick a ${what}`);
  return n;
};

export function applyMove3(p: Puzzle, state: Board3State | undefined, move: unknown, _hints: number): Move3Result {
  const st = structuredClone(state ?? initialBoard3(p));
  const m = (move && typeof move === 'object' ? move : {}) as Record<string, unknown>;
  switch (p.kind) {
    case 'ferry': {
      const s = spec<FerrySpec>(p);
      const b = st as FerryState;
      const carry = Array.isArray(m.carry) ? [...new Set(m.carry.map((x) => int(x, 'passenger')))] : [];
      if (carry.length > s.seats) throw new Error(`The punt only carries ${s.seats} beside the ferryman`);
      if (carry.some((i) => i < 0 || i >= s.items.length || b.far[i] !== b.boatFar)) throw new Error('That is not on the bank with the punt');
      for (const i of carry) b.far[i] = !b.boatFar;
      b.boatFar = !b.boatFar;
      b.moves += 1;
      const left = s.items.map((_, i) => i).filter((i) => b.far[i] === !b.boatFar);
      const clash = s.enemies.find(([x, y]) => left.includes(x) && left.includes(y));
      if (clash) {
        const text = `Left alone on the ${b.boatFar ? 'near' : 'far'} bank, ${s.items[clash[0]]} and ${s.items[clash[1]]} go for each other. Everything is fished back to the start.`;
        return { state: initialBoard3(p), solved: false, wrong: true, event: 'ferry-lost', text };
      }
      if (b.far.every(Boolean)) return { state: b, solved: true, wrong: false, event: 'ferry-across', text: 'The last crossing grounds on the far bank with everyone whole.' };
      return { state: b, solved: false, wrong: false, event: 'ferry-cross' };
    }
    case 'weave': {
      const s = spec<WeaveSpec>(p);
      const b = st as WeaveState;
      const cell = int(m.cell, 'reed');
      if (cell < 0 || cell >= s.cells.length) throw new Error('No such reed');
      const mark = int(m.mark ?? ((b.marks[cell]! + 1) % 3), 'mark');
      if (mark < 0 || mark > 2) throw new Error('No such mark');
      b.marks[cell] = mark;
      b.moves += 1;
      const want = weaveClues(s, s.cells);
      const have = weaveClues(s, b.marks.map((x) => x === 1));
      if (sameRuns(want.rows, have.rows) && sameRuns(want.cols, have.cols))
        return { state: b, solved: true, wrong: false, event: 'weave-done', text: `The last reed slides home and the lattice shows ${s.picture}.` };
      return { state: b, solved: false, wrong: false, event: mark === 1 ? 'weave-push' : 'weave-mark' };
    }
    case 'stones': {
      const s = spec<StonesSpec>(p);
      const b = st as StonesState;
      const pile = int(m.pile, 'pile');
      const take = int(m.take, 'number of stones');
      if (pile < 0 || pile >= b.piles.length) throw new Error('No such pile');
      if (take < 1 || take > b.piles[pile]! || (s.maxTake > 0 && take > s.maxTake)) throw new Error(s.maxTake > 0 ? `Take 1 to ${Math.min(s.maxTake, b.piles[pile]!)} stones from one pile` : 'Take at least one stone from one pile');
      b.piles[pile]! -= take;
      const lose = (why: string): Move3Result => ({
        state: { piles: [...s.piles], last: null, games: b.games + 1 },
        solved: false,
        wrong: true,
        event: 'stones-lost',
        text: `${why} ${s.opponent} sweeps the stones back into their piles for another game.`,
      });
      if (b.piles.every((x) => x === 0)) {
        if (s.lastWins) return { state: b, solved: true, wrong: false, event: 'stones-won', text: `You take the last stone. ${s.opponent} bows and the way opens.` };
        return lose('You had to take the last stone, and so you lose.');
      }
      // The opponent plays perfectly when it can, and otherwise takes one stone from its biggest pile.
      const biggest = b.piles.indexOf(Math.max(...b.piles));
      const reply = stonesBestTake(s, b.piles) ?? { pile: biggest, take: 1 };
      b.piles[reply.pile]! -= reply.take;
      b.last = reply;
      if (b.piles.every((x) => x === 0)) {
        if (s.lastWins) return lose(`${s.opponent} takes the last stone.`);
        return { state: b, solved: true, wrong: false, event: 'stones-won', text: `${s.opponent} is left with the last stone and must take it. The way opens.` };
      }
      return { state: b, solved: false, wrong: false, event: 'stones-take', text: `${s.opponent} takes ${reply.take} from pile ${reply.pile + 1}.` };
    }
    default:
      throw new Error(`${p.kind} is not a chamber puzzle`);
  }
}

export function boardProblems3(p: Puzzle): string[] {
  const out: string[] = [];
  switch (p.kind) {
    case 'ferry': {
      const s = spec<FerrySpec>(p);
      const n = s.items?.length ?? 0;
      if (n < 2 || n > 6) out.push('Use 2 to 6 passengers.');
      if (!Number.isInteger(s.seats) || s.seats < 1 || s.seats > 3) out.push('The punt carries 1 to 3 beside the ferryman.');
      else if ((s.enemies ?? []).some(([a, b]) => a === b || a < 0 || b < 0 || a >= n || b >= n)) out.push('Each pair needs two different passengers.');
      else if (n >= 2 && !ferrySolution(s, s.items.map(() => false), false)) out.push('Nobody can ever get everyone across.');
      break;
    }
    case 'weave': {
      const s = spec<WeaveSpec>(p);
      if (!Number.isInteger(s.cols) || !Number.isInteger(s.rows) || s.cols < 3 || s.rows < 3 || s.cols > 10 || s.rows > 10) out.push('The lattice must be 3 to 10 a side.');
      else if (s.cells?.length !== s.cols * s.rows) out.push('The picture does not fit the lattice.');
      else if (!s.cells.some(Boolean)) out.push('The picture is empty.');
      break;
    }
    case 'stones': {
      const s = spec<StonesSpec>(p);
      if (!Array.isArray(s.piles) || s.piles.length < 1 || s.piles.length > 3) out.push('Use 1 to 3 piles.');
      else if (s.piles.some((x) => !Number.isInteger(x) || x < 1 || x > 15)) out.push('Piles hold 1 to 15 stones.');
      else if (!Number.isInteger(s.maxTake) || s.maxTake < 0 || s.maxTake > 9) out.push('Take at most 1 to 9 (or 0 for any).');
      else if (!stonesWin(s, s.piles)) out.push('The party moves first but cannot win from here: change a pile.');
      break;
    }
  }
  return out;
}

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

export const FERRY_PASSENGERS = ['the heron', 'the eel basket', 'the marsh cat', 'the frog jar', 'the sack of rice', 'the sleeping toad', 'the lantern', 'the otter'] as const;
export const STONES_OPPONENTS = ['The bog-oak crone', 'The drowned ferryman', 'The moss-bearded troll', 'The heron-masked priest'] as const;

/** Pictures for the reed lattice: fen motifs drawn in # and dots. */
export const WEAVE_PICTURES: { name: string; rows: string[] }[] = [
  { name: 'a heron on one leg', rows: ['..##.', '...##', '..#..', '.###.', '#####', '..#..', '.##..'] },
  { name: 'a hanging lantern', rows: ['..#..', '.###.', '#.#.#', '#####', '#.#.#', '.###.', '..#..'] },
  { name: 'a frog', rows: ['#...#', '##.##', '#####', '.###.', '#.#.#'] },
  { name: 'a bulrush', rows: ['..#..', '.###.', '.###.', '.###.', '..#..', '#.#.#', '.###.'] },
  { name: 'a moon over water', rows: ['.###..', '##...#', '##....', '.###..', '....#.', '#.#.#.', '.#.#.#'] },
];

export interface Board3Options {
  count?: number;
  seats?: number;
  cols?: number;
  rows?: number;
  picture?: number;
  piles?: number;
  maxTake?: number;
  lastWins?: boolean;
}

export function randomBoard3(kind: Board3Kind, rnd: Rnd = Math.random, o: Board3Options = {}): { board: Board3Spec; clue: string } {
  switch (kind) {
    case 'ferry': {
      const n = Math.max(3, Math.min(6, o.count ?? 3));
      const seats = Math.max(1, Math.min(3, o.seats ?? (n >= 5 ? 2 : 1)));
      for (let tries = 0; ; tries++) {
        const items = shuffle([...FERRY_PASSENGERS], rnd).slice(0, n);
        const pairs: [number, number][] = [];
        const want = Math.max(1, Math.min(n, 2 + pickN(rnd, n - 1)));
        for (let k = 0; k < 40 && pairs.length < want; k++) {
          const a = pickN(rnd, n);
          const b = pickN(rnd, n);
          if (a !== b && !pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) pairs.push([Math.min(a, b), Math.max(a, b)]);
        }
        const spec: FerrySpec = { items, seats, enemies: pairs };
        const sol = ferrySolution(spec, items.map(() => false), false);
        if (!sol || (sol.length < 5 && tries < 200)) continue;
        return { board: spec, clue: ferryClue(spec) };
      }
    }
    case 'weave': {
      if (o.picture !== undefined || !o.cols) {
        const pic = WEAVE_PICTURES[o.picture ?? pickN(rnd, WEAVE_PICTURES.length)] ?? WEAVE_PICTURES[0]!;
        const cols = pic.rows[0]!.length;
        const cells = pic.rows.join('').split('').map((c) => c === '#');
        return { board: { cols, rows: pic.rows.length, cells, picture: pic.name }, clue: weaveClue() };
      }
      const cols = Math.max(3, Math.min(10, o.cols));
      const rows = Math.max(3, Math.min(10, o.rows ?? cols));
      for (;;) {
        const cells = Array.from({ length: cols * rows }, () => rnd() < 0.55);
        const { rows: rc, cols: cc } = weaveClues({ cols, rows }, cells);
        if (rc.every((r) => r.length) && cc.every((c) => c.length)) return { board: { cols, rows, cells, picture: 'a pattern of knots' }, clue: weaveClue() };
      }
    }
    case 'stones': {
      const count = Math.max(1, Math.min(3, o.piles ?? 2));
      const maxTake = Math.max(0, Math.min(9, o.maxTake ?? (count === 1 ? 3 : 0)));
      const lastWins = o.lastWins ?? count > 1;
      const opponent = STONES_OPPONENTS[pickN(rnd, STONES_OPPONENTS.length)]!;
      for (;;) {
        const piles = Array.from({ length: count }, () => (count === 1 ? 9 + pickN(rnd, 7) : 2 + pickN(rnd, 6)));
        const spec: StonesSpec = { piles, maxTake, lastWins, opponent };
        if (stonesWin(spec, piles) && stonesBestTake(spec, piles)) return { board: spec, clue: stonesClue(spec) };
      }
    }
  }
}

export function ferryClue(s: FerrySpec): string {
  const list = s.items.join(', ');
  const rules = s.enemies.map(([a, b]) => `${cap(s.items[a]!)} and ${s.items[b]} must never be left alone together.`).join(' ');
  return `A flat-bottomed punt waits at the black water's edge. Across it must go ${list}. The punt carries the ferryman and ${s.seats === 1 ? 'one more' : `${s.seats} more`}. ${rules}`;
}

function weaveClue(): string {
  return 'A screen of woven reeds hangs across the passage, its knots cut with numbers along the top and side. Push reeds through so every row and column matches its knots, and the screen will show what it hides.';
}

export function stonesClue(s: StonesSpec): string {
  const piles = s.piles.length === 1 ? `a pile of ${s.piles[0]} stones` : `${s.piles.length} piles of stones (${s.piles.join(', ')})`;
  const take = s.maxTake > 0 ? `take 1 to ${s.maxTake} stones from ${s.piles.length === 1 ? 'the pile' : 'one pile'}` : 'take as many stones as you like from one pile';
  return `${s.opponent} sits at a table of ${piles} and beckons. "Turn about. You go first. Each turn, ${take}. Whoever takes the last stone ${s.lastWins ? 'wins' : 'loses'}."`;
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function readBoard3(kind: Board3Kind, raw: unknown): Board3Spec | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const ints = (v: unknown, max = 100) => (Array.isArray(v) ? v.slice(0, max).map((x) => Math.trunc(Number(x)) || 0) : []);
  const num = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : d);
  const strs = (v: unknown, max = 8) => (Array.isArray(v) ? v.slice(0, max).map((x) => String(x).slice(0, 40)) : []);
  switch (kind) {
    case 'ferry':
      return {
        items: strs(r.items, 6),
        seats: num(r.seats, 1),
        enemies: Array.isArray(r.enemies) ? r.enemies.slice(0, 15).map((e) => [num((e as unknown[])?.[0]), num((e as unknown[])?.[1])] as [number, number]) : [],
      };
    case 'weave':
      return {
        cols: num(r.cols, 5),
        rows: num(r.rows, 5),
        cells: Array.isArray(r.cells) ? r.cells.slice(0, 100).map((c) => !!c) : [],
        picture: typeof r.picture === 'string' ? r.picture.slice(0, 60) : 'a pattern of knots',
      };
    case 'stones':
      return { piles: ints(r.piles, 3), maxTake: num(r.maxTake, 0), lastWins: r.lastWins !== false, opponent: typeof r.opponent === 'string' ? r.opponent.slice(0, 40) : 'The guardian' };
  }
}
