/**
 * The fourth set of chamber puzzles, for GMs bringing puzzles over from their
 * own adventures: arrange (tokens into slots), linked rings (levers that each
 * turn several rings) and two hands (two levers pulled at the same moment).
 * Same contract as boards3.ts; boards.ts hands these kinds over to this file.
 *
 * Arrange is deliberately general. One slot and a few tokens is "pick the right
 * door"; numbered slots are "put these in order"; named slots are "match each
 * to its owner"; reusable tokens with several right answers per slot and a pass
 * mark below the slot count is "present the evidence". Spare slots that must
 * stay empty and decoy tokens that fit nowhere make the rest.
 */

import type { Puzzle } from './types';

export type Board4Kind = 'arrange' | 'linked' | 'twin';
export const BOARD4_KINDS: Board4Kind[] = ['arrange', 'linked', 'twin'];
export const isBoard4Kind = (k: string): k is Board4Kind => (BOARD4_KINDS as string[]).includes(k);

/** Who made a move and when: two hands needs both. */
export interface MoveContext {
  actor?: string;
  now?: number;
}

// ---------------------------------------------------------------- designs

export interface ArrangeSlot {
  label: string;
  /** Tokens that are right here. Empty: the slot must be left empty. */
  accept: number[];
}

export interface ArrangeSpec {
  /** What the players handle: heads, tablets, banners, clues. Decoys fit nowhere. */
  tokens: string[];
  slots: ArrangeSlot[];
  /**
   * each: a token dropped in a slot is judged at once; right ones lock, wrong ones bounce back (a wrong move).
   * commit: tokens go anywhere and the party presents the whole arrangement when ready.
   */
  check: 'each' | 'commit';
  /** commit: how many slots must be right to pass. Missing or 0 = all of them. */
  need?: number;
  /** commit: after a wrong arrangement, tell the party how many slots were right. */
  showCount?: boolean;
  /** A token can go in more than one slot (evidence that answers several lies). */
  reuse?: boolean;
  /** What the slots are, for the board: "plinth", "plaque", "door". */
  slotNoun?: string;
}

export interface LinkedSpec {
  /** Notches around each ring, 2 to 12. A mark at 0 is at the top. */
  notches: number;
  rings: string[];
  /** Each lever turns these rings one notch forward. */
  levers: { name: string; turns: number[] }[];
  /** Where each ring's mark starts. */
  start: number[];
  /** 0 = no limit. Each pull past it counts as a wrong move. */
  moveLimit?: number;
}

export interface TwinSpec {
  levers: [string, string];
  /** Seconds the two pulls may be apart, 0.5 to 5. */
  window: number;
  /** One player may pull both (a table playing on one screen). Off: two different players. */
  sameHand?: boolean;
}

export type Board4Spec = ArrangeSpec | LinkedSpec | TwinSpec;

// ---------------------------------------------------------------- states

export interface ArrangeState {
  /** Token in each slot, or null. */
  placed: (number | null)[];
  /** Slots fixed in place (judged right, or shown by a hint). */
  locked: boolean[];
  tries: number;
  /** After a wrong commit: how many were right (only kept when the design shows it). */
  lastRight: number | null;
}
export interface LinkedState {
  pos: number[];
  moves: number;
}
export interface TwinState {
  /** The pull still waiting for its partner. */
  pending: { lever: number; at: number; by: string | null } | null;
  /** Pulls that found no partner in time. */
  lone: number;
}

export type Board4State = ArrangeState | LinkedState | TwinState;

// ---------------------------------------------------------------- views

export interface ArrangeView {
  kind: 'arrange';
  tokens: string[];
  slots: string[];
  placed: (number | null)[];
  locked: boolean[];
  check: 'each' | 'commit';
  need: number;
  reuse: boolean;
  slotNoun: string;
  tries: number;
  lastRight: number | null;
}
export interface LinkedView {
  kind: 'linked';
  notches: number;
  rings: string[];
  levers: { name: string; turns: number[] }[];
  pos: number[];
  moves: number;
  moveLimit: number;
  /** Pulls a hint has worked out from here, as lever indexes. */
  suggest: number[];
}
export interface TwinView {
  kind: 'twin';
  levers: [string, string];
  window: number;
  sameHand: boolean;
  /** The lever a hand is on now, if any (the other side sees it twitch). */
  waiting: number | null;
  lone: number;
  hinted: boolean;
}

export type Board4View = ArrangeView | LinkedView | TwinView;

// ---------------------------------------------------------------- arrange logic

export const arrangeNeed = (s: ArrangeSpec) => (s.check === 'commit' && s.need && s.need > 0 ? Math.min(s.need, s.slots.length) : s.slots.length);

/** Whether a slot holds what it should (an empty slot is right when it accepts nothing). */
export function slotRight(slot: ArrangeSlot, token: number | null): boolean {
  if (slot.accept.length === 0) return token === null;
  return token !== null && slot.accept.includes(token);
}

/**
 * A right token for every slot, as one arrangement that reaches the pass mark
 * (respecting "each token once" unless tokens are reused), or null if none can.
 * Slots that must stay empty come out as null. Small boards: plain backtracking.
 */
export function arrangeSolution(s: ArrangeSpec): (number | null)[] | null {
  const need = arrangeNeed(s);
  const order = s.slots.map((_, i) => i);
  const out: (number | null)[] = s.slots.map(() => null);
  const used = new Set<number>();
  const go = (k: number, right: number): boolean => {
    if (right + (order.length - k) < need) return false;
    if (k === order.length) return right >= need;
    const i = order[k]!;
    const slot = s.slots[i]!;
    if (slot.accept.length === 0) {
      out[i] = null;
      return go(k + 1, right + 1);
    }
    for (const t of slot.accept) {
      if (!s.reuse && used.has(t)) continue;
      out[i] = t;
      if (!s.reuse) used.add(t);
      if (go(k + 1, right + 1)) return true;
      if (!s.reuse) used.delete(t);
    }
    out[i] = null;
    // Leave this slot wrong and see if the rest still reach the mark.
    return go(k + 1, right);
  };
  return go(0, 0) ? out : null;
}

/** The order hints fix slots in: the solution's slots that take a token, first to last. */
function arrangeHintSlots(s: ArrangeSpec): number[] {
  const sol = arrangeSolution(s);
  if (!sol) return [];
  return sol.map((t, i) => (t !== null ? i : -1)).filter((i) => i >= 0);
}

// ---------------------------------------------------------------- linked rings logic

export function pullLever(s: Pick<LinkedSpec, 'notches' | 'levers'>, pos: number[], lever: number): number[] {
  const turns = s.levers[lever]?.turns ?? [];
  return pos.map((p, r) => (turns.includes(r) ? (p + 1) % s.notches : p));
}

/** The fewest pulls (lever indexes) from here to every mark at the top, or null. */
export function linkedSolution(s: Pick<LinkedSpec, 'notches' | 'levers'>, pos: number[]): number[] | null {
  const key = (p: number[]) => p.join(',');
  const start = key(pos);
  if (pos.every((p) => p === 0)) return [];
  const prev = new Map<string, [string, number] | null>([[start, null]]);
  const queue: number[][] = [pos];
  const cap = 300000;
  while (queue.length && prev.size < cap) {
    const cur = queue.shift()!;
    for (let l = 0; l < s.levers.length; l++) {
      const next = pullLever(s, cur, l);
      const k = key(next);
      if (prev.has(k)) continue;
      prev.set(k, [key(cur), l]);
      if (next.every((p) => p === 0)) {
        const path: number[] = [];
        for (let c: string | undefined = k; prev.get(c!); c = prev.get(c!)![0]) path.unshift(prev.get(c!)![1]);
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

// ---------------------------------------------------------------- the common API

const spec = <T>(p: Puzzle) => p.board as unknown as T;

export function initialBoard4(p: Puzzle): Board4State {
  switch (p.kind) {
    case 'arrange': {
      const s = spec<ArrangeSpec>(p);
      return { placed: s.slots.map(() => null), locked: s.slots.map(() => false), tries: 0, lastRight: null };
    }
    case 'linked':
      return { pos: [...spec<LinkedSpec>(p).start], moves: 0 };
    case 'twin':
      return { pending: null, lone: 0 };
    default:
      throw new Error(`${p.kind} is not a chamber puzzle`);
  }
}

export function boardMaxHints4(p: Puzzle): number {
  switch (p.kind) {
    case 'arrange':
      return Math.max(0, arrangeHintSlots(spec<ArrangeSpec>(p)).length - 1);
    case 'linked': {
      const s = spec<LinkedSpec>(p);
      return Math.max(0, Math.min(4, (linkedSolution(s, s.start)?.length ?? 1) - 1));
    }
    case 'twin':
      return 1;
    default:
      return 0;
  }
}

/** Arrange: lays the first `h` hinted tokens into their slots and locks them. */
function withHints(s: ArrangeSpec, b: ArrangeState, h: number): ArrangeState {
  if (h <= 0) return b;
  const sol = arrangeSolution(s);
  if (!sol) return b;
  const out = structuredClone(b);
  for (const i of arrangeHintSlots(s).slice(0, h)) {
    const t = sol[i]!;
    if (out.locked[i] && slotRight(s.slots[i]!, out.placed[i]!)) continue;
    if (!s.reuse) out.placed = out.placed.map((x, j) => (x === t && !out.locked[j] ? null : x));
    out.placed[i] = t;
    out.locked[i] = true;
  }
  return out;
}

export function boardView4(p: Puzzle, state: Board4State | undefined, hints: number, solved: boolean): Board4View {
  const st = state ?? initialBoard4(p);
  const h = Math.max(0, Math.min(hints, boardMaxHints4(p)));
  switch (p.kind) {
    case 'arrange': {
      const s = spec<ArrangeSpec>(p);
      let b = withHints(s, st as ArrangeState, h);
      if (solved) {
        const sol = arrangeSolution(s);
        if (sol && !s.slots.every((sl, i) => slotRight(sl, b.placed[i]!))) b = { ...b, placed: sol, locked: s.slots.map(() => true) };
      }
      return {
        kind: 'arrange',
        tokens: [...s.tokens],
        slots: s.slots.map((x) => x.label),
        placed: [...b.placed],
        locked: solved ? s.slots.map(() => true) : [...b.locked],
        check: s.check,
        need: arrangeNeed(s),
        reuse: !!s.reuse,
        slotNoun: s.slotNoun || 'slot',
        tries: b.tries,
        lastRight: s.showCount ? b.lastRight : null,
      };
    }
    case 'linked': {
      const s = spec<LinkedSpec>(p);
      const b = st as LinkedState;
      return {
        kind: 'linked',
        notches: s.notches,
        rings: [...s.rings],
        levers: s.levers.map((l) => ({ name: l.name, turns: [...l.turns] })),
        pos: solved ? s.rings.map(() => 0) : [...b.pos],
        moves: b.moves,
        moveLimit: s.moveLimit ?? 0,
        suggest: solved || h === 0 ? [] : (linkedSolution(s, b.pos) ?? []).slice(0, h),
      };
    }
    case 'twin': {
      const s = spec<TwinSpec>(p);
      const b = st as TwinState;
      return { kind: 'twin', levers: [s.levers[0], s.levers[1]], window: s.window, sameHand: !!s.sameHand, waiting: solved ? null : (b.pending?.lever ?? null), lone: b.lone, hinted: h > 0 };
    }
    default:
      throw new Error(`${p.kind} is not a chamber puzzle`);
  }
}

export interface Move4Result {
  state: Board4State;
  solved: boolean;
  wrong: boolean;
  text?: string;
  event?: string;
}

/** "The left lever" reads as "the left lever" mid-sentence. */
const mid = (name: string) => name.replace(/^The /, 'the ');

const int = (v: unknown, what: string): number => {
  const n = Number(v);
  if (!Number.isInteger(n)) throw new Error(`Pick a ${what}`);
  return n;
};

export function applyMove4(p: Puzzle, state: Board4State | undefined, move: unknown, hints: number, ctx: MoveContext = {}): Move4Result {
  const h = Math.max(0, Math.min(hints, boardMaxHints4(p)));
  const m = (move && typeof move === 'object' ? move : {}) as Record<string, unknown>;
  switch (p.kind) {
    case 'arrange': {
      const s = spec<ArrangeSpec>(p);
      const b = withHints(s, structuredClone((state as ArrangeState | undefined) ?? (initialBoard4(p) as ArrangeState)), h);
      const noun = s.slotNoun || 'slot';
      if (m.commit) {
        if (s.check !== 'commit') throw new Error('Each piece is judged as it is placed');
        const right = s.slots.filter((sl, i) => slotRight(sl, b.placed[i]!)).length;
        b.tries += 1;
        if (right >= arrangeNeed(s)) {
          b.locked = s.slots.map(() => true);
          return { state: b, solved: true, wrong: false, event: 'arrange-done', text: 'Everything sits where it belongs. Something deep in the stone gives way.' };
        }
        b.lastRight = right;
        return { state: b, solved: false, wrong: true, event: 'arrange-wrong', text: s.showCount ? `Not yet: ${right} of ${s.slots.length} are right.` : 'It is not right yet.' };
      }
      const slot = int(m.slot, noun);
      if (slot < 0 || slot >= s.slots.length) throw new Error(`No such ${noun}`);
      if (b.locked[slot]) throw new Error(`That ${noun} is already settled`);
      if (m.token === null || m.token === undefined) {
        b.placed[slot] = null;
        b.lastRight = null;
        return { state: b, solved: false, wrong: false, event: 'arrange-lift' };
      }
      const token = int(m.token, 'piece');
      if (token < 0 || token >= s.tokens.length) throw new Error('No such piece');
      if (!s.reuse) {
        const at = b.placed.indexOf(token);
        if (at >= 0 && b.locked[at]) throw new Error('That piece is already settled');
        if (at >= 0) b.placed[at] = null;
      }
      b.placed[slot] = token;
      b.lastRight = null;
      if (s.check === 'each') {
        const sl = s.slots[slot]!;
        if (!slotRight(sl, token)) {
          b.placed[slot] = null;
          b.tries += 1;
          return { state: b, solved: false, wrong: true, event: 'arrange-wrong', text: `${s.tokens[token]} does not belong at ${sl.label}. It is thrown back.` };
        }
        b.locked[slot] = true;
        // Slots that must stay empty settle once every slot that takes a piece is right.
        const filled = s.slots.every((x, i) => x.accept.length === 0 || (b.locked[i] && slotRight(x, b.placed[i]!)));
        if (filled) {
          b.locked = s.slots.map(() => true);
          return { state: b, solved: true, wrong: false, event: 'arrange-done', text: `${s.tokens[token]} settles at ${sl.label}, and the last of them is in place.` };
        }
        return { state: b, solved: false, wrong: false, event: 'arrange-right', text: `${s.tokens[token]} settles at ${sl.label}.` };
      }
      return { state: b, solved: false, wrong: false, event: 'arrange-place' };
    }
    case 'linked': {
      const s = spec<LinkedSpec>(p);
      const b = structuredClone((state as LinkedState | undefined) ?? (initialBoard4(p) as LinkedState));
      const lever = int(m.lever, 'lever');
      if (lever < 0 || lever >= s.levers.length) throw new Error('No such lever');
      b.pos = pullLever(s, b.pos, lever);
      b.moves += 1;
      if (b.pos.every((x) => x === 0)) return { state: b, solved: true, wrong: false, event: 'linked-done', text: 'Every mark comes to the top at once, and the rings lock together.' };
      const over = !!s.moveLimit && b.moves > s.moveLimit;
      return { state: b, solved: false, wrong: over, event: over ? 'linked-strain' : 'linked-turn', text: over ? `The rings grind on past ${s.moveLimit} pulls.` : undefined };
    }
    case 'twin': {
      const s = spec<TwinSpec>(p);
      const b = structuredClone((state as TwinState | undefined) ?? (initialBoard4(p) as TwinState));
      const lever = int(m.lever, 'lever');
      if (lever !== 0 && lever !== 1) throw new Error('No such lever');
      const now = ctx.now ?? Date.now();
      const by = ctx.actor ?? null;
      const pend = b.pending;
      const inTime = pend && now - pend.at <= s.window * 1000;
      const twoHands = !pend || s.sameHand || pend.by === null || by === null || pend.by !== by;
      if (pend && inTime && pend.lever !== lever && twoHands) {
        b.pending = null;
        return { state: b, solved: true, wrong: false, event: 'twin-done', text: `${s.levers[0]} and ${mid(s.levers[1])} come down together. The way grinds open.` };
      }
      // A pull that waited too long was a lone pull: its ward fires now.
      const stale = !!pend && !inTime;
      if (stale) b.lone += 1;
      b.pending = { lever, at: now, by };
      return {
        state: b,
        solved: false,
        wrong: stale,
        event: stale ? 'twin-alone' : 'twin-pull',
        text: stale ? `${s.levers[pend!.lever]} was pulled alone and snaps back. Something answers it.` : `A hand on ${mid(s.levers[lever]!)}. Across the way, the other lever twitches.`,
      };
    }
    default:
      throw new Error(`${p.kind} is not a chamber puzzle`);
  }
}

export function boardProblems4(p: Puzzle): string[] {
  const out: string[] = [];
  switch (p.kind) {
    case 'arrange': {
      const s = spec<ArrangeSpec>(p);
      const nt = s.tokens?.length ?? 0;
      const ns = s.slots?.length ?? 0;
      if (nt < 1 || nt > 12) out.push('Use 1 to 12 pieces.');
      else if (ns < 1 || ns > 10) out.push('Use 1 to 10 slots.');
      else if (s.tokens.some((t) => !t.trim())) out.push('Every piece needs a name.');
      else if (s.slots.some((sl) => !sl.label.trim())) out.push('Every slot needs a name.');
      else if (s.slots.some((sl) => sl.accept.some((t) => !Number.isInteger(t) || t < 0 || t >= nt))) out.push('A slot accepts a piece that is not there.');
      else if (s.check === 'each' && s.slots.every((sl) => sl.accept.length === 0)) out.push('No slot takes a piece.');
      else if (!arrangeSolution(s)) out.push(s.reuse ? 'No arrangement reaches the pass mark.' : 'No arrangement reaches the pass mark with each piece used once.');
      break;
    }
    case 'linked': {
      const s = spec<LinkedSpec>(p);
      const nr = s.rings?.length ?? 0;
      if (!Number.isInteger(s.notches) || s.notches < 2 || s.notches > 12) out.push('Rings have 2 to 12 notches.');
      else if (nr < 1 || nr > 5) out.push('Use 1 to 5 rings.');
      else if ((s.levers?.length ?? 0) < 1 || s.levers.length > 5) out.push('Use 1 to 5 levers.');
      else if (s.levers.some((l) => !l.turns.length || l.turns.some((r) => !Number.isInteger(r) || r < 0 || r >= nr))) out.push('Every lever must turn at least one ring.');
      else if (s.start?.length !== nr || s.start.some((x) => !Number.isInteger(x) || x < 0 || x >= s.notches)) out.push('Set where each ring starts.');
      else if (s.start.every((x) => x === 0)) out.push('Every mark starts at the top already.');
      else if (!linkedSolution(s, s.start)) out.push('No set of pulls brings every mark to the top.');
      break;
    }
    case 'twin': {
      const s = spec<TwinSpec>(p);
      if (!Array.isArray(s.levers) || s.levers.length !== 2 || s.levers.some((l) => !String(l).trim())) out.push('Name both levers.');
      else if (!(s.window >= 0.5 && s.window <= 5)) out.push('Allow 0.5 to 5 seconds between the pulls.');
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

export interface Board4Options {
  /** Linked: rings. */
  rings?: number;
  notches?: number;
}

const ORDERS: { what: string; items: string[] }[] = [
  { what: 'the seasons, from the first thaw', items: ['Spring', 'Summer', 'Autumn', 'Winter'] },
  { what: 'the moon, from dark to full', items: ['New moon', 'Crescent', 'Half moon', 'Gibbous', 'Full moon'] },
  { what: 'a life, from first breath to last', items: ['The cradle', 'The sword', 'The crown', 'The staff', 'The tomb'] },
];
const RING_NAMES = ['Outer ring', 'Middle ring', 'Inner ring', 'Hub', 'Core'];

/** A fresh board. Arrange gets a ready-made order puzzle to edit; linked rings are dealt solvable. */
export function randomBoard4(kind: Board4Kind, rnd: Rnd = Math.random, o: Board4Options = {}): { board: Board4Spec; clue: string } {
  switch (kind) {
    case 'arrange': {
      const ord = ORDERS[pickN(rnd, ORDERS.length)]!;
      const tokens = shuffle(ord.items, rnd);
      const ordinal = ['First', 'Second', 'Third', 'Fourth', 'Fifth'];
      const slots = ord.items.map((it, i) => ({ label: ordinal[i]!, accept: [tokens.indexOf(it)] }));
      return { board: { tokens, slots, check: 'commit', showCount: true, slotNoun: 'plaque' }, clue: `Carved tiles lie on a ledge below a row of empty plaques. Set them in the order of ${ord.what}.` };
    }
    case 'linked': {
      const n = Math.max(2, Math.min(5, o.rings ?? 3));
      const notches = Math.max(3, Math.min(12, o.notches ?? 6));
      const rings = RING_NAMES.slice(0, n);
      // Each lever turns a ring and its neighbour, round the circle: always solvable for an odd ring count.
      for (;;) {
        const levers = rings.map((_, i) => ({ name: `${['Tide', 'Current', 'Depth', 'Storm', 'Calm'][i]} lever`, turns: n === 1 ? [0] : [i, (i + 1) % n] }));
        const start = rings.map(() => pickN(rnd, notches));
        if (start.every((x) => x === 0)) continue;
        const spec: LinkedSpec = { notches, rings, levers, start, moveLimit: 0 };
        const sol = linkedSolution(spec, start);
        if (!sol || sol.length < 3) continue;
        return { board: spec, clue: `Stone rings sit one inside another, each with a single mark, each with ${notches} notches round it. Every lever turns two rings one notch the same way. Bring every mark to the top.` };
      }
    }
    case 'twin':
      return {
        board: { levers: ['The left lever', 'The right lever'], window: 2, sameHand: false },
        clue: 'The passage splits around a sealed arch. Each side bends out of sight to a lever shaped like an open hand. The arch was made for two.',
      };
  }
}

export function readBoard4(kind: Board4Kind, raw: unknown): Board4Spec | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const ints = (v: unknown, max = 100) => (Array.isArray(v) ? v.slice(0, max).map((x) => Math.trunc(Number(x)) || 0) : []);
  const num = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : d);
  const str = (v: unknown, max = 80) => (typeof v === 'string' ? v.slice(0, max) : '');
  switch (kind) {
    case 'arrange':
      return {
        tokens: Array.isArray(r.tokens) ? r.tokens.slice(0, 12).map((t) => String(t).slice(0, 80)) : [],
        slots: Array.isArray(r.slots)
          ? r.slots.slice(0, 10).map((x) => {
              const sl = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
              return { label: str(sl.label), accept: [...new Set(ints(sl.accept, 12))] };
            })
          : [],
        check: r.check === 'each' ? 'each' : 'commit',
        ...(num(r.need) > 0 ? { need: num(r.need) } : {}),
        ...(r.showCount ? { showCount: true } : {}),
        ...(r.reuse ? { reuse: true } : {}),
        ...(str(r.slotNoun, 20) ? { slotNoun: str(r.slotNoun, 20) } : {}),
      };
    case 'linked':
      return {
        notches: num(r.notches, 6),
        rings: Array.isArray(r.rings) ? r.rings.slice(0, 5).map((x) => String(x).slice(0, 30)) : [],
        levers: Array.isArray(r.levers)
          ? r.levers.slice(0, 5).map((x) => {
              const l = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
              return { name: str(l.name, 30) || 'Lever', turns: [...new Set(ints(l.turns, 5))] };
            })
          : [],
        start: ints(r.start, 5),
        moveLimit: Math.max(0, num(r.moveLimit)),
      };
    case 'twin': {
      const lv = Array.isArray(r.levers) ? r.levers : [];
      const w = Number(r.window);
      return { levers: [str(lv[0], 40) || 'The left lever', str(lv[1], 40) || 'The right lever'], window: Number.isFinite(w) ? Math.round(w * 10) / 10 : 2, sameHand: !!r.sameHand };
    }
  }
}
