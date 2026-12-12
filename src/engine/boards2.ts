/**
 * The second set of chamber puzzles: scales, statues, shape inlay, and pour and
 * fill. Same contract as boards.ts (design, state, player view, moves, hints,
 * checks, random designs); boards.ts hands these kinds over to this file.
 */

import type { Puzzle } from './types';

export type Board2Kind = 'scales' | 'statues' | 'inlay' | 'pour';
export const BOARD2_KINDS: Board2Kind[] = ['scales', 'statues', 'inlay', 'pour'];
export const isBoard2Kind = (k: string): k is Board2Kind => (BOARD2_KINDS as string[]).includes(k);

// ---------------------------------------------------------------- designs

export interface ScalesSpec {
  /** Hidden weight of each item, 1 to 9. */
  weights: number[];
  /** What the far pan holds. */
  counterweight: number;
  /** Item names, for flavour. */
  items: string[];
}

export interface StatuesSpec {
  names: string[];
  /** Facing each statue starts at: 0 north, 1 east, 2 south, 3 west. */
  start: number[];
  solution: number[];
}

export interface InlaySpec {
  cols: number;
  rows: number;
  /** Cells of the recess the pieces must fill. */
  target: number[];
  /** Each piece as [x, y] offsets, in the orientation that solves it. */
  pieces: [number, number][][];
  /** Where each piece sits when solved: anchor cell and quarter turns. */
  solution: { cell: number; rot: number }[];
}

export interface PourSpec {
  capacities: number[];
  /** What each urn holds at the start. */
  start: number[];
  /** The measure to set on the altar. */
  target: number;
  /** A spring to fill urns from. Without it, only pouring between urns and emptying. */
  spring: boolean;
  liquid: 'water' | 'wine' | 'acid' | 'quicksilver';
}

export type Board2Spec = ScalesSpec | StatuesSpec | InlaySpec | PourSpec;

// ---------------------------------------------------------------- states

export interface ScalesState {
  onPan: boolean[];
  tries: number;
}
export interface StatuesState {
  facing: number[];
  moves: number;
}
export interface InlayState {
  /** Per piece: where it sits, or null if it is still in the pile. */
  placed: ({ cell: number; rot: number } | null)[];
  moves: number;
}
export interface PourState {
  amounts: number[];
  moves: number;
}

export type Board2State = ScalesState | StatuesState | InlayState | PourState;

// ---------------------------------------------------------------- views

export interface ScalesView {
  kind: 'scales';
  items: string[];
  onPan: boolean[];
  /** -1 the pan rises (too light), 0 level, 1 it sinks (too heavy). */
  tilt: -1 | 0 | 1;
  /** Weights a hint has revealed, or null. */
  known: (number | null)[];
  tries: number;
}
export interface StatuesView {
  kind: 'statues';
  names: string[];
  facing: number[];
  fixed: boolean[];
  moves: number;
}
export interface InlayView {
  kind: 'inlay';
  cols: number;
  rows: number;
  target: number[];
  pieces: [number, number][][];
  placed: ({ cell: number; rot: number } | null)[];
  fixed: boolean[];
  moves: number;
}
export interface PourView {
  kind: 'pour';
  capacities: number[];
  amounts: number[];
  target: number;
  spring: boolean;
  liquid: PourSpec['liquid'];
  moves: number;
  /** The next steps a hint suggests, from where things stand now. */
  suggest: PourStep[];
}

export type Board2View = ScalesView | StatuesView | InlayView | PourView;

export type PourStep = { fill: number } | { empty: number } | { pour: [number, number] };

export const SCALE_ITEMS = ['gold idol', 'iron ingot', 'silver chalice', 'jade frog', 'bone die', 'lead crown', 'amber egg', 'glass eye', 'copper bell'] as const;
export const STATUE_NAMES = ['The King', 'The Queen', 'The Knight', 'The Priest', 'The Thief', 'The Hound'] as const;
export const FACING = ['north', 'east', 'south', 'west'] as const;
const FACING_POETIC = ['the cold star', 'the rising sun', 'the warm wind', 'the setting sun'] as const;

// ---------------------------------------------------------------- inlay helpers

export function rotateShape(shape: [number, number][], rot: number): [number, number][] {
  let out = shape.map(([x, y]) => [x, y] as [number, number]);
  for (let r = 0; r < ((rot % 4) + 4) % 4; r++) out = out.map(([x, y]) => [0 - y, x + 0]);
  return out;
}

/** Cells a piece covers when its anchor is at `cell`, or null if any falls off the board. */
export function pieceCells(spec: Pick<InlaySpec, 'cols' | 'rows'>, shape: [number, number][], cell: number, rot: number): number[] | null {
  const ax = cell % spec.cols;
  const ay = Math.floor(cell / spec.cols);
  const out: number[] = [];
  for (const [dx, dy] of rotateShape(shape, rot)) {
    const x = ax + dx;
    const y = ay + dy;
    if (x < 0 || y < 0 || x >= spec.cols || y >= spec.rows) return null;
    out.push(y * spec.cols + x);
  }
  return out;
}

function covered(spec: InlaySpec, placed: InlayState['placed']): Map<number, number> {
  const m = new Map<number, number>();
  placed.forEach((p, i) => {
    if (!p) return;
    for (const c of pieceCells(spec, spec.pieces[i]!, p.cell, p.rot) ?? []) m.set(c, i);
  });
  return m;
}

const inlayDone = (spec: InlaySpec, placed: InlayState['placed']) => {
  const m = covered(spec, placed);
  return spec.target.every((c) => m.has(c)) && placed.every(Boolean);
};

// ---------------------------------------------------------------- pour helpers

function applyPour(spec: PourSpec, amounts: number[], step: PourStep): number[] | null {
  const a = [...amounts];
  if ('fill' in step) {
    if (!spec.spring || a[step.fill] === spec.capacities[step.fill]) return null;
    a[step.fill] = spec.capacities[step.fill]!;
  } else if ('empty' in step) {
    if (!a[step.empty]) return null;
    a[step.empty] = 0;
  } else {
    const [f, t] = step.pour;
    if (f === t || !a[f] || a[t] === spec.capacities[t]) return null;
    const n = Math.min(a[f]!, spec.capacities[t]! - a[t]!);
    a[f]! -= n;
    a[t]! += n;
  }
  return a;
}

/** Fewest steps from these amounts to the target in some urn, or null if it can't be reached. */
export function pourSolution(spec: PourSpec, from: number[]): PourStep[] | null {
  const key = (a: number[]) => a.join(',');
  const prev = new Map<string, { k: string; step: PourStep } | null>([[key(from), null]]);
  const queue = [from];
  const n = spec.capacities.length;
  const steps: PourStep[] = [];
  for (let i = 0; i < n; i++) {
    steps.push({ fill: i }, { empty: i });
    for (let j = 0; j < n; j++) if (i !== j) steps.push({ pour: [i, j] });
  }
  while (queue.length) {
    const a = queue.shift()!;
    if (a.includes(spec.target)) {
      const path: PourStep[] = [];
      let k = key(a);
      while (prev.get(k)) {
        const p = prev.get(k)!;
        path.unshift(p.step);
        k = p.k;
      }
      return path;
    }
    for (const s of steps) {
      const b = applyPour(spec, a, s);
      if (!b || prev.has(key(b))) continue;
      prev.set(key(b), { k: key(a), step: s });
      queue.push(b);
    }
  }
  return null;
}

// ---------------------------------------------------------------- the common API

const spec = <T>(p: Puzzle) => p.board as unknown as T;

export function initialBoard2(p: Puzzle): Board2State {
  switch (p.kind) {
    case 'scales':
      return { onPan: spec<ScalesSpec>(p).weights.map(() => false), tries: 0 };
    case 'statues':
      return { facing: [...spec<StatuesSpec>(p).start], moves: 0 };
    case 'inlay':
      return { placed: spec<InlaySpec>(p).pieces.map(() => null), moves: 0 };
    case 'pour':
      return { amounts: [...spec<PourSpec>(p).start], moves: 0 };
    default:
      throw new Error(`${p.kind} is not a chamber puzzle`);
  }
}

/** Items on the pan in a solution (the lightest set that balances). */
function scalesSolution(s: ScalesSpec): number[] {
  let best: number[] | null = null;
  for (let set = 1; set < 1 << s.weights.length; set++) {
    const items = s.weights.map((_, i) => i).filter((i) => set & (1 << i));
    if (items.reduce((t, i) => t + s.weights[i]!, 0) === s.counterweight && (!best || items.length < best.length)) best = items;
  }
  return best ?? [];
}

export function boardMaxHints2(p: Puzzle): number {
  switch (p.kind) {
    case 'scales':
      return Math.max(0, spec<ScalesSpec>(p).weights.length - 1);
    case 'statues':
      return Math.max(0, spec<StatuesSpec>(p).solution.length - 1);
    case 'inlay':
      return Math.max(0, spec<InlaySpec>(p).pieces.length - 1);
    case 'pour': {
      const s = spec<PourSpec>(p);
      return Math.max(0, (pourSolution(s, s.start)?.length ?? 1) - 1);
    }
    default:
      return 0;
  }
}

export function boardView2(p: Puzzle, state: Board2State | undefined, hints: number, solved: boolean): Board2View {
  const st = state ?? initialBoard2(p);
  const h = Math.max(0, Math.min(hints, boardMaxHints2(p)));
  switch (p.kind) {
    case 'scales': {
      const s = spec<ScalesSpec>(p);
      const b = st as ScalesState;
      const onPan = solved ? s.weights.map((_, i) => scalesSolution(s).includes(i)) : b.onPan;
      const load = s.weights.reduce((t, w, i) => t + (onPan[i] ? w : 0), 0);
      return {
        kind: 'scales',
        items: [...s.items],
        onPan: [...onPan],
        tilt: load === s.counterweight ? 0 : load > s.counterweight ? 1 : -1,
        known: s.weights.map((w, i) => (solved || i < h ? w : null)),
        tries: b.tries,
      };
    }
    case 'statues': {
      const s = spec<StatuesSpec>(p);
      const b = st as StatuesState;
      const fixed = s.solution.map((_, i) => solved || i < h);
      return { kind: 'statues', names: [...s.names], facing: b.facing.map((f, i) => (fixed[i] ? s.solution[i]! : f)), fixed, moves: b.moves };
    }
    case 'inlay': {
      const s = spec<InlaySpec>(p);
      const b = st as InlayState;
      const fixed = s.pieces.map((_, i) => solved || i < h);
      return {
        kind: 'inlay',
        cols: s.cols,
        rows: s.rows,
        target: [...s.target],
        pieces: s.pieces.map((pc) => pc.map(([x, y]) => [x, y] as [number, number])),
        placed: b.placed.map((pl, i) => (fixed[i] ? { ...s.solution[i]! } : pl ? { ...pl } : null)),
        fixed,
        moves: b.moves,
      };
    }
    case 'pour': {
      const s = spec<PourSpec>(p);
      const b = st as PourState;
      return {
        kind: 'pour',
        capacities: [...s.capacities],
        amounts: [...b.amounts],
        target: s.target,
        spring: s.spring,
        liquid: s.liquid,
        moves: b.moves,
        suggest: solved || h === 0 ? [] : (pourSolution(s, b.amounts) ?? []).slice(0, Math.min(h, 3)),
      };
    }
    default:
      throw new Error(`${p.kind} is not a chamber puzzle`);
  }
}

export interface Move2Result {
  state: Board2State;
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

export function applyMove2(p: Puzzle, state: Board2State | undefined, move: unknown, hints: number): Move2Result {
  const st = structuredClone(state ?? initialBoard2(p));
  const m = (move && typeof move === 'object' ? move : {}) as Record<string, unknown>;
  const h = Math.max(0, Math.min(hints, boardMaxHints2(p)));
  switch (p.kind) {
    case 'scales': {
      const s = spec<ScalesSpec>(p);
      const b = st as ScalesState;
      if (m.weigh) {
        b.tries += 1;
        const load = s.weights.reduce((t, w, i) => t + (b.onPan[i] ? w : 0), 0);
        if (load === s.counterweight) return { state: b, solved: true, wrong: false, event: 'scales-level', text: 'The pans hang level, and something clicks deep in the wall.' };
        return { state: b, solved: false, wrong: true, event: 'scales-drop', text: `The scale is locked ${load > s.counterweight ? 'too heavy' : 'too light'}: the floor beneath it lurches.` };
      }
      const i = int(m.toggle, 'item');
      if (i < 0 || i >= s.weights.length) throw new Error('No such item');
      b.onPan[i] = !b.onPan[i];
      return { state: b, solved: false, wrong: false, event: 'scales-place' };
    }
    case 'statues': {
      const s = spec<StatuesSpec>(p);
      const b = st as StatuesState;
      const i = int(m.turn, 'statue');
      if (i < 0 || i >= s.solution.length) throw new Error('No such statue');
      if (i < h) throw new Error('That statue is set fast');
      b.facing[i] = ((b.facing[i] ?? 0) + (m.back ? 3 : 1)) % 4;
      b.moves += 1;
      const facing = b.facing.map((f, k) => (k < h ? s.solution[k]! : f));
      if (facing.every((f, k) => f === s.solution[k])) return { state: b, solved: true, wrong: false, event: 'statue-turn', text: 'The last statue grinds into place, and every gaze meets where it should.' };
      return { state: b, solved: false, wrong: false, event: 'statue-turn' };
    }
    case 'inlay': {
      const s = spec<InlaySpec>(p);
      const b = st as InlayState;
      const i = int(m.piece, 'piece');
      if (i < 0 || i >= s.pieces.length) throw new Error('No such piece');
      if (i < h) throw new Error('That piece is set fast');
      if (m.remove) {
        b.placed[i] = null;
        b.moves += 1;
        return { state: b, solved: false, wrong: false, event: 'inlay-lift' };
      }
      const cell = int(m.cell, 'place');
      const rot = ((int(m.rot ?? 0, 'turn') % 4) + 4) % 4;
      const cells = pieceCells(s, s.pieces[i]!, cell, rot);
      if (!cells) throw new Error('That piece would hang off the edge');
      const target = new Set(s.target);
      if (cells.some((c) => !target.has(c))) throw new Error('The piece does not sit in the recess there');
      const fixedPlaced = b.placed.map((pl, k) => (k < h ? s.solution[k]! : pl));
      const taken = covered(s, fixedPlaced.map((pl, k) => (k === i ? null : pl)));
      if (cells.some((c) => taken.has(c))) throw new Error('Another piece is in the way');
      b.placed[i] = { cell, rot };
      b.moves += 1;
      const all = b.placed.map((pl, k) => (k < h ? s.solution[k]! : pl));
      if (inlayDone(s, all)) return { state: b, solved: true, wrong: false, event: 'inlay-set', text: 'The last piece drops flush, and the whole pattern glows.' };
      return { state: b, solved: false, wrong: false, event: 'inlay-set' };
    }
    case 'pour': {
      const s = spec<PourSpec>(p);
      const b = st as PourState;
      if (m.offer !== undefined) {
        const i = int(m.offer, 'urn');
        if (i < 0 || i >= s.capacities.length) throw new Error('No such urn');
        if (b.amounts[i] === s.target) return { state: b, solved: true, wrong: false, event: 'pour-offer', text: `Exactly ${s.target} measures on the altar. The bowl tips, and the way opens.` };
        b.amounts[i] = 0;
        b.moves += 1;
        return { state: b, solved: false, wrong: true, event: 'pour-wrong', text: `Wrong measure: the altar tips it out${s.liquid === 'acid' ? ', hissing' : ''}, and the urn is empty again.` };
      }
      const step: PourStep | null =
        m.fill !== undefined ? { fill: int(m.fill, 'urn') } : m.empty !== undefined ? { empty: int(m.empty, 'urn') } : Array.isArray(m.pour) ? { pour: [int(m.pour[0], 'urn'), int(m.pour[1], 'urn')] } : null;
      if (!step) throw new Error('Pour, fill or empty an urn');
      const idx = 'fill' in step ? [step.fill] : 'empty' in step ? [step.empty] : step.pour;
      if (idx.some((i) => i < 0 || i >= s.capacities.length)) throw new Error('No such urn');
      const next = applyPour(s, b.amounts, step);
      if (!next) throw new Error('Nothing would move');
      b.amounts = next;
      b.moves += 1;
      return { state: b, solved: false, wrong: false, event: 'pour' };
    }
    default:
      throw new Error(`${p.kind} is not a chamber puzzle`);
  }
}

export function boardProblems2(p: Puzzle): string[] {
  const out: string[] = [];
  switch (p.kind) {
    case 'scales': {
      const s = spec<ScalesSpec>(p);
      if (!Array.isArray(s.weights) || s.weights.length < 3 || s.weights.length > 8) out.push('Use 3 to 8 items.');
      else if (s.weights.some((w) => !Number.isInteger(w) || w < 1 || w > 9)) out.push('Weights run 1 to 9.');
      else if (!scalesSolution(s).length) out.push('No set of items balances the counterweight.');
      if (!Array.isArray(s.items) || s.items.length !== s.weights?.length) out.push('Every item needs a name.');
      break;
    }
    case 'statues': {
      const s = spec<StatuesSpec>(p);
      const n = s.solution?.length ?? 0;
      if (n < 2 || n > 6) out.push('Use 2 to 6 statues.');
      if (s.start?.length !== n || s.names?.length !== n) out.push('Every statue needs a name and a starting facing.');
      else if ([...s.start, ...s.solution].some((f) => !Number.isInteger(f) || f < 0 || f > 3)) out.push('Statues face north, east, south or west.');
      else if (s.start.every((f, i) => f === s.solution[i])) out.push('The statues start already solved. Turn some.');
      break;
    }
    case 'inlay': {
      const s = spec<InlaySpec>(p);
      if (!Number.isInteger(s.cols) || !Number.isInteger(s.rows) || s.cols < 3 || s.rows < 3 || s.cols > 7 || s.rows > 7) out.push('The board must be 3 to 7 a side.');
      if (!Array.isArray(s.pieces) || s.pieces.length < 2 || s.pieces.length > 8) out.push('Use 2 to 8 pieces.');
      else if (s.solution?.length !== s.pieces.length) out.push('Every piece needs a solved place.');
      else if (!inlayDone(s, s.solution)) out.push('The pieces as solved do not fill the recess exactly.');
      else if (s.pieces.reduce((t, pc) => t + pc.length, 0) !== s.target.length) out.push('The pieces do not fill the recess exactly.');
      break;
    }
    case 'pour': {
      const s = spec<PourSpec>(p);
      if (!Array.isArray(s.capacities) || s.capacities.length < 2 || s.capacities.length > 4) out.push('Use 2 to 4 urns.');
      else if (s.capacities.some((c) => !Number.isInteger(c) || c < 1 || c > 20)) out.push('Urns hold 1 to 20 measures.');
      else if (s.start?.length !== s.capacities.length || s.start.some((a, i) => !Number.isInteger(a) || a < 0 || a > s.capacities[i]!)) out.push('Each urn starts with 0 to its size.');
      else if (s.start.includes(s.target)) out.push('An urn already holds the measure.');
      else if (!pourSolution(s, s.start)) out.push('The measure can never be poured.');
      if (!['water', 'wine', 'acid', 'quicksilver'].includes(s.liquid)) out.push('Unknown liquid.');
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

export interface Board2Options {
  count?: number;
  cols?: number;
  rows?: number;
  liquid?: PourSpec['liquid'];
  spring?: boolean;
}

export function randomBoard2(kind: Board2Kind, rnd: Rnd = Math.random, o: Board2Options = {}): { board: Board2Spec; clue: string } {
  switch (kind) {
    case 'scales': {
      const n = Math.max(3, Math.min(8, o.count ?? 5));
      const weights = Array.from({ length: n }, () => 1 + pickN(rnd, 9));
      const pick = shuffle([...Array(n).keys()], rnd).slice(0, 2 + pickN(rnd, Math.max(1, n - 3)));
      const counterweight = pick.reduce((t, i) => t + weights[i]!, 0);
      const items = shuffle([...SCALE_ITEMS], rnd).slice(0, n);
      return {
        board: { weights, counterweight, items },
        clue: `A great bronze scale. One pan holds a sealed stone weight; the other is empty. Beside it, on a shelf: ${items.join(', ')}. Balance the scale and lock it.`,
      };
    }
    case 'statues': {
      const n = Math.max(2, Math.min(6, o.count ?? 4));
      const names = STATUE_NAMES.slice(0, n) as unknown as string[];
      const solution = Array.from({ length: n }, () => pickN(rnd, 4));
      let start = solution.map(() => pickN(rnd, 4));
      if (start.every((f, i) => f === solution[i])) start = start.map((f) => (f + 1) % 4);
      const lines = names.map((nm, i) => `${nm} looks toward ${FACING_POETIC[solution[i]!]}.`);
      return { board: { names: [...names], start, solution }, clue: `Statues on turning plinths. Worn letters on the wall: "${lines.join(' ')}"` };
    }
    case 'inlay':
      return randomInlay(rnd, o);
    case 'pour': {
      const sets = [
        [3, 5, 8],
        [4, 7, 11],
        [5, 7, 12],
        [3, 7, 10],
        [4, 9, 13],
      ];
      for (;;) {
        const capacities = sets[pickN(rnd, sets.length)]!;
        const spring = o.spring ?? false;
        const start = spring ? capacities.map(() => 0) : capacities.map((c, i) => (i === capacities.length - 1 ? c : 0));
        const big = capacities.at(-1)!;
        const target = 1 + pickN(rnd, big - 1);
        const spec: PourSpec = { capacities, start, target, spring, liquid: o.liquid ?? 'wine' };
        if (start.includes(target)) continue;
        const sol = pourSolution(spec, start);
        if (!sol || sol.length < 4) continue;
        return {
          board: spec,
          clue: `${capacities.length} urns of ${capacities.join(', ')} measures${spring ? ' beside a spring' : `, the largest full of ${spec.liquid}`}. An altar bowl is marked: "${target} measures, no more and no less." No other vessel, and no marks on the urns.`,
        };
      }
    }
  }
}

function randomInlay(rnd: Rnd, o: Board2Options): { board: InlaySpec; clue: string } {
  const cols = o.cols ?? 5;
  const rows = o.rows ?? 5;
  for (;;) {
    // The recess: a rectangle in the middle, with one or two corners chipped away.
    const w = Math.min(cols, 4);
    const hgt = Math.min(rows, 4);
    const x0 = Math.floor((cols - w) / 2);
    const y0 = Math.floor((rows - hgt) / 2);
    let target: number[] = [];
    for (let y = y0; y < y0 + hgt; y++) for (let x = x0; x < x0 + w; x++) target.push(y * cols + x);
    const corners = [target[0]!, target[w - 1]!, target[target.length - w]!, target.at(-1)!];
    target = target.filter((c) => !shuffle(corners, rnd).slice(0, 1 + pickN(rnd, 2)).includes(c));
    // Grow pieces of 3 to 4 cells until the recess is used up.
    const free = new Set(target);
    const pieces: number[][] = [];
    let ok = true;
    while (free.size) {
      const seed = [...free][pickN(rnd, free.size)]!;
      const piece = [seed];
      free.delete(seed);
      const want = 3 + pickN(rnd, 2);
      while (piece.length < want) {
        const opts = piece.flatMap((c) => [c - cols, c + cols, c % cols ? c - 1 : -1, (c + 1) % cols ? c + 1 : -1]).filter((c) => free.has(c));
        if (!opts.length) break;
        const c = opts[pickN(rnd, opts.length)]!;
        piece.push(c);
        free.delete(c);
      }
      if (piece.length < 2) {
        ok = false;
        break;
      }
      pieces.push(piece);
    }
    if (!ok || pieces.length < 3 || pieces.length > 7) continue;
    const shapes: [number, number][][] = [];
    const solution: { cell: number; rot: number }[] = [];
    for (const pc of pieces) {
      const anchor = pc[0]!;
      const ax = anchor % cols;
      const ay = Math.floor(anchor / cols);
      const rot = pickN(rnd, 4);
      // Store the shape turned back by `rot`, so placing it with `rot` turns solves it.
      const offsets = pc.map((c) => [(c % cols) - ax, Math.floor(c / cols) - ay] as [number, number]);
      shapes.push(rotateShape(offsets, (4 - rot) % 4));
      solution.push({ cell: anchor, rot });
    }
    const order = shuffle([...shapes.keys()], rnd);
    const spec: InlaySpec = { cols, rows, target, pieces: order.map((i) => shapes[i]!), solution: order.map((i) => solution[i]!) };
    if (!inlayDone(spec, spec.solution)) continue;
    return { board: spec, clue: 'A recess is cut into the altar top in a strange pattern. Beside it lie carved stone pieces that must fit it exactly, with no gap and nothing left over.' };
  }
}

export function readBoard2(kind: Board2Kind, raw: unknown): Board2Spec | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const ints = (v: unknown, max = 64) => (Array.isArray(v) ? v.slice(0, max).map((x) => Math.trunc(Number(x)) || 0) : []);
  const num = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : d);
  const strs = (v: unknown, max = 8) => (Array.isArray(v) ? v.slice(0, max).map((x) => String(x).slice(0, 40)) : []);
  switch (kind) {
    case 'scales':
      return { weights: ints(r.weights, 8), counterweight: num(r.counterweight), items: strs(r.items) };
    case 'statues':
      return { names: strs(r.names, 6), start: ints(r.start, 6).map((f) => f & 3), solution: ints(r.solution, 6).map((f) => f & 3) };
    case 'inlay':
      return {
        cols: num(r.cols, 5),
        rows: num(r.rows, 5),
        target: ints(r.target, 49),
        pieces: Array.isArray(r.pieces) ? r.pieces.slice(0, 8).map((pc) => (Array.isArray(pc) ? pc.slice(0, 9).map((xy) => [num((xy as unknown[])?.[0]), num((xy as unknown[])?.[1])] as [number, number]) : [])) : [],
        solution: Array.isArray(r.solution) ? r.solution.slice(0, 8).map((x) => ({ cell: num((x as Record<string, unknown>)?.cell), rot: num((x as Record<string, unknown>)?.rot) & 3 })) : [],
      };
    case 'pour':
      return {
        capacities: ints(r.capacities, 4),
        start: ints(r.start, 4),
        target: num(r.target, 1),
        spring: !!r.spring,
        liquid: (['water', 'wine', 'acid', 'quicksilver'] as const).find((l) => l === r.liquid) ?? 'wine',
      };
  }
}
