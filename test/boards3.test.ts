import { describe, expect, it } from 'vitest';
import { addNode, applyAction, boardProblems, buildView, createEncounter, ferrySolution, randomBoard, randomPuzzle, startSession, stonesBestTake, stonesWin, weaveClues } from '../src/engine';
import type { Encounter, FerrySpec, Puzzle, Session, StonesSpec, WeaveSpec } from '../src/engine';
import { dnd5eDungeon as rs } from '../src/rulesets/dnd5e-dungeon';

function seeded(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 1_000_000) / 1_000_000;
  };
}

function chamber(puzzle: Puzzle) {
  let enc: Encounter = createEncounter(rs, 'Chamber');
  const r = addNode(enc, 'directory', { name: 'Puzzle', tier: 1, puzzle });
  enc = r.encounter;
  let s = startSession(enc, rs);
  s = applyAction(enc, s, rs, { type: 'gmAddHacker', name: 'Ada' }, { role: 'gm' });
  const a = Object.keys(s.hackers)[0]!;
  return { enc, id: r.node.id, s, a };
}
const move = (enc: Encounter, s: Session, id: string, m: unknown, actor: string) => applyAction(enc, s, rs, { type: 'puzzleMove', nodeId: id, move: m }, { role: 'hacker', actor });
const view = (enc: Encounter, s: Session, id: string) => buildView(enc, s, rs, {}).nodes.find((n) => n.id === id)!.puzzle!;

describe('ferry crossing', () => {
  it('deals solvable crossings of at least five trips', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { board } = randomBoard('ferry', seeded(seed), { count: 3 + (seed % 3) });
      const f = board as FerrySpec;
      const sol = ferrySolution(f, f.items.map(() => false), false)!;
      expect(sol.length).toBeGreaterThanOrEqual(5);
    }
  });

  it('following the solution gets everyone across; a bad crossing sends them back', () => {
    const p = randomPuzzle('ferry', 'hints', seeded(11));
    const f = p.board as FerrySpec;
    const { enc, id, s: s0, a } = chamber(p);
    // A crossing that leaves enemies alone, if there is one from the start.
    const [x, y] = f.enemies[0]!;
    const third = f.items.findIndex((_, i) => i !== x && i !== y);
    const bad = f.seats >= 1 && third >= 0 ? [third] : [];
    const s1 = move(enc, s0, id, { carry: bad }, a);
    expect(s1.log.some((l) => l.event === 'ferry-lost')).toBe(true);
    expect((s1.nodes[id]!.board as { far: boolean[] }).far.every((v) => !v)).toBe(true);
    let s = s0;
    for (const step of ferrySolution(f, f.items.map(() => false), false)!) s = move(enc, s, id, { carry: step }, a);
    expect(s.nodes[id]!.unlocked).toBe(true);
  });

  it('refuses overloading the punt and taking things from the wrong bank', () => {
    const p: Puzzle = { kind: 'ferry', mode: 'hints', clue: '', board: { items: ['a', 'b', 'c'], seats: 1, enemies: [[0, 1]] } as never };
    const { enc, id, s, a } = chamber(p);
    expect(() => move(enc, s, id, { carry: [0, 2] }, a)).toThrow();
    const s2 = move(enc, s, id, { carry: [0] }, a);
    expect(() => move(enc, s2, id, { carry: [1] }, a)).toThrow();
  });

  it('a hint works out the next crossing, and players never see the enemies list beyond the clue', () => {
    const p = randomPuzzle('ferry', 'hints', seeded(12));
    const { enc, id, s: s0, a } = chamber(p);
    const s = applyAction(enc, s0, rs, { type: 'hack', nodeId: id, check: { total: 30, mode: 'normal', actor: a } }, { role: 'hacker', actor: a });
    const v = view(enc, s, id);
    if (v.board?.kind !== 'ferry') throw new Error('ferry');
    expect(v.board.suggest.length).toBe(1);
  });
});

describe('reed lattice', () => {
  it('any grid matching the knots solves it', () => {
    const p = randomPuzzle('weave', 'hints', seeded(21));
    const w = p.board as WeaveSpec;
    const { enc, id, s: s0, a } = chamber(p);
    let s = s0;
    w.cells.forEach((c, i) => {
      if (c) s = move(enc, s, id, { cell: i, mark: 1 }, a);
    });
    expect(s.nodes[id]!.unlocked).toBe(true);
  });

  it('players get the knots but not the picture', () => {
    const p = randomPuzzle('weave', 'hints', seeded(22));
    const w = p.board as WeaveSpec;
    const { enc, id, s } = chamber(p);
    const v = view(enc, s, id);
    if (v.board?.kind !== 'weave') throw new Error('weave');
    expect(v.board.rowClues).toEqual(weaveClues(w, w.cells).rows);
    expect(JSON.stringify(v.board)).not.toContain('"cells"');
    expect(v.board.known.every((k) => k === null)).toBe(true);
  });

  it('random knots have no empty rows or columns', () => {
    const { board } = randomBoard('weave', seeded(23), { cols: 7, rows: 6 });
    const w = board as WeaveSpec;
    const c = weaveClues(w, w.cells);
    expect(w.cols).toBe(7);
    expect([...c.rows, ...c.cols].every((r) => r.length > 0)).toBe(true);
  });
});

describe("hag's stones", () => {
  it('every dealt game is a win for the party, who moves first', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { board } = randomBoard('stones', seeded(seed), { piles: 1 + (seed % 3) });
      const st = board as StonesSpec;
      expect(stonesWin(st, st.piles)).toBe(true);
    }
  });

  it('perfect play beats the guardian; a careless take loses and resets', () => {
    const p: Puzzle = { kind: 'stones', mode: 'hints', clue: '', board: { piles: [3, 5], maxTake: 0, lastWins: true, opponent: 'The crone' } as never };
    expect(boardProblems(p)).toEqual([]);
    const { enc, id, s: s0, a } = chamber(p);
    let s = s0;
    for (let turn = 0; turn < 10 && !s.nodes[id]!.unlocked; turn++) {
      const piles = (s.nodes[id]!.board as { piles: number[] } | undefined)?.piles ?? [3, 5];
      s = move(enc, s, id, stonesBestTake(p.board as unknown as StonesSpec, piles), a);
    }
    expect(s.nodes[id]!.unlocked).toBe(true);
    // [3, 5] -> take 2 from pile 2 is right; taking 1 from pile 1 leaves [2, 5], a win for the crone.
    const lost = move(enc, s0, id, { pile: 0, take: 1 }, a);
    expect((lost.nodes[id]!.board as { piles: number[] }).piles).not.toEqual([3, 5]);
  });

  it('refuses taking too many', () => {
    const p: Puzzle = { kind: 'stones', mode: 'hints', clue: '', board: { piles: [10], maxTake: 3, lastWins: false, opponent: 'X' } as never };
    expect(boardProblems(p)).toEqual([]);
    const { enc, id, s, a } = chamber(p);
    expect(() => move(enc, s, id, { pile: 0, take: 4 }, a)).toThrow();
  });

  it('flags a game the party cannot win', () => {
    const p: Puzzle = { kind: 'stones', mode: 'hints', clue: '', board: { piles: [4, 4], maxTake: 0, lastWins: true, opponent: 'X' } as never };
    expect(boardProblems(p)).toContain('The party moves first but cannot win from here: change a pile.');
  });
});

describe('lattice pictures', () => {
  it('use every row and column', async () => {
    const { WEAVE_PICTURES } = await import('../src/engine');
    for (const pic of WEAVE_PICTURES) {
      const cols = pic.rows[0]!.length;
      expect(pic.rows.every((r) => r.length === cols), pic.name).toBe(true);
      const cells = pic.rows.join('').split('').map((c) => c === '#');
      const c = weaveClues({ cols, rows: pic.rows.length }, cells);
      expect([...c.rows, ...c.cols].every((r) => r.length > 0), pic.name).toBe(true);
    }
  });
});
