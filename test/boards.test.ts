import { describe, expect, it } from 'vitest';
import {
  BOARD_KINDS,
  addNode,
  applyAction,
  bellSolution,
  boardProblems,
  buildView,
  channelPath,
  createEncounter,
  muralSolvable,
  plateRoute,
  pourSolution,
  randomPuzzle,
  readPuzzle,
  startSession,
  updateNode,
} from '../src/engine';
import type { ChannelsSpec, ChimesSpec, Encounter, MemorySpec, MirrorsSpec, PlatesSpec, Puzzle, Session } from '../src/engine';
import { dnd5eDungeon } from '../src/rulesets/dnd5e-dungeon';

const rs = dnd5eDungeon;

/** A seeded random source, so generated boards are the same every run. */
function seeded(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 1_000_000) / 1_000_000;
  };
}

function chamber(puzzle: Puzzle, extra: (enc: Encounter, id: string) => Encounter = (e) => e) {
  let enc = createEncounter(rs, 'Chamber');
  const r = addNode(enc, 'directory', { name: 'Puzzle', tier: 1, puzzle });
  enc = extra(r.encounter, r.node.id);
  let s = startSession(enc, rs);
  s = applyAction(enc, s, rs, { type: 'gmAddHacker', name: 'Ada' }, { role: 'gm' });
  s = applyAction(enc, s, rs, { type: 'gmAddHacker', name: 'Bo' }, { role: 'gm' });
  const [a, b] = Object.keys(s.hackers) as [string, string];
  return { enc, id: r.node.id, s, a, b };
}

const move = (enc: Encounter, s: Session, id: string, m: unknown, actor: string) => applyAction(enc, s, rs, { type: 'puzzleMove', nodeId: id, move: m }, { role: 'hacker', actor });

describe('chamber puzzle designs', () => {
  it('every kind makes valid, unsolved boards', () => {
    for (const kind of BOARD_KINDS) {
      for (let seed = 1; seed <= 25; seed++) {
        const p = randomPuzzle(kind, 'hints', seeded(seed * 7919 + kind.length));
        expect(boardProblems(p), `${kind} seed ${seed}`).toEqual([]);
      }
    }
  });

  it('survives export and import', () => {
    for (const kind of BOARD_KINDS) {
      const p = randomPuzzle(kind, 'hints', seeded(3));
      const back = readPuzzle(JSON.parse(JSON.stringify(p)));
      expect(back).toEqual(p);
    }
  });

  it('finds broken designs', () => {
    const p = randomPuzzle('mural', 'hints', seeded(4));
    expect(boardProblems({ ...p, board: { size: 3, start: [1, 0, 2, 3, 4, 5, 6, 7, 8], picture: 0 } })).toContain('This arrangement can never be put back in order. Shuffle it again.');
    expect(muralSolvable(3, [0, 1, 2, 3, 4, 5, 6, 8, 7])).toBe(true);
    const plates = randomPuzzle('plates', 'hints', seeded(5));
    expect(boardProblems({ ...plates, board: { ...(plates.board as PlatesSpec), safe: [7 - 7 + 99] } }).length).toBeGreaterThan(0);
  });
});

describe('memory tiles', () => {
  it('hides faces from players until turned, matches pairs and opens when done', () => {
    const p = randomPuzzle('memory', 'hints', seeded(11));
    const { enc, id, s: s0, a, b } = chamber(p);
    const spec = p.board as MemorySpec;
    let view = buildView(enc, s0, rs, {});
    const pv = view.nodes.find((n) => n.id === id)!.puzzle!;
    expect(pv.board?.kind).toBe('memory');
    expect(JSON.stringify(pv)).not.toContain('"faces":[' + spec.faces.join(','));
    if (pv.board?.kind === 'memory') expect(pv.board.faces.every((f) => f === null)).toBe(true);

    // A miss: two different faces.
    const first = 0;
    const other = spec.faces.findIndex((f) => f !== spec.faces[first]);
    let s = move(enc, s0, id, { flip: first }, a);
    s = move(enc, s, id, { flip: other }, b);
    expect(s.log.at(-1)!.event).toBe('tile-miss');
    expect(s.failures).toBe(0); // memory mismatches cost nothing by default

    // Now find every pair.
    const pairs = new Map<number, number[]>();
    spec.faces.forEach((f, i) => pairs.set(f, [...(pairs.get(f) ?? []), i]));
    for (const [, [x, y]] of pairs) {
      s = move(enc, s, id, { flip: x }, a);
      s = move(enc, s, id, { flip: y }, b);
    }
    expect(s.nodes[id]!.unlocked).toBe(true);
    view = buildView(enc, s, rs, {});
    expect(view.nodes.find((n) => n.id === id)!.unlocked).toBe(true);
  });

  it('hints show one pair at a time', () => {
    const p = randomPuzzle('memory', 'hints', seeded(12));
    const { enc, id, s: s0, a } = chamber(p);
    const s = applyAction(enc, s0, rs, { type: 'hack', nodeId: id, check: { total: 30, mode: 'normal' } }, { role: 'hacker', actor: a });
    const v = buildView(enc, s, rs, {}).nodes.find((n) => n.id === id)!.puzzle!;
    if (v.board?.kind !== 'memory') throw new Error('memory');
    expect(v.board.faces.filter((f) => f !== null)).toHaveLength(2);
  });
});

describe('echo chimes', () => {
  it('grows the tune each round and costs a round of the doom clock on a sour note', () => {
    const p = randomPuzzle('chimes', 'hints', seeded(21));
    const spec = p.board as ChimesSpec;
    const { enc: base, id } = chamber(p);
    const r = addNode(base, 'trace', { name: 'Rising water', tier: 1, parentId: base.nodes[0]!.id });
    const enc = r.encounter;
    let s = startSession(enc, rs);
    s = applyAction(enc, s, rs, { type: 'gmAddHacker', name: 'Ada' }, { role: 'gm' });
    const a = Object.keys(s.hackers)[0]!;
    expect(s.trace).not.toBeNull();
    const before = s.trace!.remaining;
    const wrongTone = (spec.sequence[0]! + 1) % spec.tones;
    s = move(enc, s, id, { tone: wrongTone }, a);
    expect(s.trace!.remaining).toBe(before - 1);
    for (let stage = spec.start; stage <= spec.sequence.length; stage++) {
      for (const t of spec.sequence.slice(0, stage)) s = move(enc, s, id, { tone: t }, a);
    }
    expect(s.nodes[id]!.unlocked).toBe(true);
  });
});

describe('sliding mural', () => {
  it('slides only next to the gap and opens when in order', () => {
    const p: Puzzle = { kind: 'mural', mode: 'hints', clue: '', board: { size: 3, start: [0, 1, 2, 3, 4, 5, 6, 8, 7], picture: 0 } };
    const { enc, id, s: s0, a } = chamber(p);
    expect(() => move(enc, s0, id, { slide: 0 }, a)).toThrow(/next to the gap/);
    const s = move(enc, s0, id, { slide: 8 }, a);
    expect(s.nodes[id]!.unlocked).toBe(true);
  });
});

describe('channels', () => {
  it('spills (a failure) until the stones are turned true, then flows', () => {
    const p = randomPuzzle('channels', 'hints', seeded(31));
    const spec = p.board as ChannelsSpec;
    const { enc, id, s: s0, a } = chamber(p);
    let s = move(enc, s0, id, { release: true }, a);
    expect(s.log.some((l) => l.event === 'channel-spill')).toBe(true);
    expect(s.failures).toBe(1);
    for (const c of channelPath(spec)) for (let k = 0; k < (4 - spec.start[c]!) % 4; k++) s = move(enc, s, id, { turn: c }, a);
    s = move(enc, s, id, { release: true }, a);
    expect(s.nodes[id]!.unlocked).toBe(true);
  });

  it('a hint sets a stone fast', () => {
    const p = randomPuzzle('channels', 'hints', seeded(32));
    const spec = p.board as ChannelsSpec;
    const { enc, id, s: s0, a } = chamber(p);
    const s = applyAction(enc, s0, rs, { type: 'hack', nodeId: id, check: { total: 30, mode: 'normal' } }, { role: 'hacker', actor: a });
    expect(() => move(enc, s, id, { turn: spec.source }, a)).toThrow(/set fast/);
  });
});

describe('pressure plates', () => {
  it('a wrong plate springs a trap and throws the party back; the safe route crosses', () => {
    const p = randomPuzzle('plates', 'hints', seeded(41));
    const spec = p.board as PlatesSpec;
    const { enc, id, s: s0, a } = chamber(p);
    const bad = [...Array(spec.cols).keys()].map((x) => (spec.rows - 1) * spec.cols + x).find((c) => !spec.safe.includes(spec.glyphs[c]!));
    let s = s0;
    if (bad !== undefined) {
      s = move(enc, s, id, { step: bad }, a);
      expect(s.log.some((l) => l.event === 'chamber-trap')).toBe(true);
      expect(s.failures).toBe(1);
    }
    expect(() => move(enc, s, id, { step: 0 }, a)).toThrow(/nearest row/);
    for (const c of plateRoute(spec)!) s = move(enc, s, id, { step: c }, a);
    expect(s.nodes[id]!.unlocked).toBe(true);
  });
});

describe('mirrors', () => {
  it('lights every gem when the mirrors are set to the solution', () => {
    const p = randomPuzzle('mirrors', 'hints', seeded(51));
    const spec = p.board as MirrorsSpec;
    const { enc, id, s: s0, a } = chamber(p);
    let s = s0;
    spec.cells.forEach((c, i) => {
      if (c === 1 && spec.start[i] !== spec.solution[i] && !s.nodes[id]?.unlocked) s = move(enc, s, id, { turn: i }, a);
    });
    expect(s.nodes[id]!.unlocked).toBe(true);
    expect(() => move(enc, s0, id, { turn: spec.cells.indexOf(0) }, a)).toThrow(/not a mirror/);
  });
});

describe('bell pulls', () => {
  it('rings every bell with the solving pulls; hints suggest them', () => {
    const p = randomPuzzle('bells', 'hints', seeded(61));
    const { enc, id, s: s0, a } = chamber(p);
    const spec = p.board as { layout: 'ring'; count: number; start: boolean[] };
    const pulls = bellSolution(spec, spec.start)!;
    const hinted = applyAction(enc, s0, rs, { type: 'hack', nodeId: id, check: { total: 30, mode: 'normal' } }, { role: 'hacker', actor: a });
    const v = buildView(enc, hinted, rs, {}).nodes.find((n) => n.id === id)!.puzzle!;
    if (v.board?.kind !== 'bells') throw new Error('bells');
    expect(v.board.suggest).toHaveLength(1);
    let s = s0;
    for (const pl of pulls) s = move(enc, s, id, { pull: pl }, a);
    expect(s.nodes[id]!.unlocked).toBe(true);
  });
});

describe('riddles', () => {
  it('accept any of several answers', () => {
    const p: Puzzle = { kind: 'riddle', mode: 'hints', clue: 'What has roots nobody sees?', answer: 'a mountain | mountains' };
    const { enc, id, s: s0, a } = chamber(p);
    const s = applyAction(enc, s0, rs, { type: 'solvePuzzle', nodeId: id, answer: 'Mountains' }, { role: 'hacker', actor: a });
    expect(s.nodes[id]!.unlocked).toBe(true);
  });
});

describe('GM tools', () => {
  it('resets a board and players cannot', () => {
    const p = randomPuzzle('bells', 'hints', seeded(71));
    const { enc, id, s: s0, a } = chamber(p);
    let s = move(enc, s0, id, { pull: 0 }, a);
    expect(() => applyAction(enc, s, rs, { type: 'gmResetBoard', nodeId: id }, { role: 'hacker', actor: a })).toThrow();
    s = applyAction(enc, s, rs, { type: 'gmResetBoard', nodeId: id }, { role: 'gm' });
    expect(s.nodes[id]!.board).toEqual({ lit: (p.board as { start: boolean[] }).start, moves: 0 });
  });

  it('spectators cannot move pieces', () => {
    const p = randomPuzzle('bells', 'hints', seeded(72));
    const { enc, id, s } = chamber(p);
    expect(() => applyAction(enc, s, rs, { type: 'puzzleMove', nodeId: id, move: { pull: 0 } }, { role: 'spectator' })).toThrow();
  });
});

// Keep updateNode referenced for editors that patch puzzles in place.
void updateNode;

describe('demo chamber', () => {
  it('is a valid chamber with one of every chamber puzzle between them', async () => {
    const { demoChamber, demoVault, demoHall } = await import('../src/app/sample');
    const { validateGraph } = await import('../src/engine');
    const { FEN_TEMPLATES } = await import('../src/app/fen');
    const { buildTemplate } = await import('../src/app/templates');
    const encs = [demoChamber(rs), demoVault(rs), demoHall(rs), buildTemplate(rs, FEN_TEMPLATES.find((t) => t.id === 'fen-ferry')!)];
    for (const enc of encs) expect(validateGraph(enc, rs)).toEqual([]);
    const kinds = new Set(encs.flatMap((e) => e.nodes.map((n) => n.puzzle?.kind)).filter(Boolean));
    for (const k of BOARD_KINDS) expect(kinds.has(k)).toBe(true);
  });
});

describe('second set of chamber puzzles', () => {
  it('scales: locking the wrong load is a failure; the right load balances', async () => {
    const p = randomPuzzle('scales', 'hints', seeded(81));
    const spec = p.board as { weights: number[]; counterweight: number };
    const { enc, id, s: s0, a } = chamber(p);
    let s = move(enc, s0, id, { weigh: true }, a);
    expect(s.failures).toBe(1);
    // Find a balancing set by brute force and place it.
    let pick: number[] = [];
    for (let set = 1; set < 1 << spec.weights.length && !pick.length; set++) {
      const items = spec.weights.map((_, i) => i).filter((i) => set & (1 << i));
      if (items.reduce((t, i) => t + spec.weights[i]!, 0) === spec.counterweight) pick = items;
    }
    for (const i of pick) s = move(enc, s, id, { toggle: i }, a);
    const v = buildView(enc, s, rs, {}).nodes.find((n) => n.id === id)!.puzzle!;
    if (v.board?.kind !== 'scales') throw new Error('scales');
    expect(v.board.tilt).toBe(0);
    expect(JSON.stringify(v.board)).not.toContain('"weights"');
    s = move(enc, s, id, { weigh: true }, a);
    expect(s.nodes[id]!.unlocked).toBe(true);
  });

  it('statues: turning each to its facing solves it', () => {
    const p = randomPuzzle('statues', 'hints', seeded(82));
    const spec = p.board as { start: number[]; solution: number[] };
    const { enc, id, s: s0, a } = chamber(p);
    let s = s0;
    spec.start.forEach((f, i) => {
      for (let k = 0; k < (spec.solution[i]! - f + 4) % 4; k++) s = move(enc, s, id, { turn: i }, a);
    });
    expect(s.nodes[id]!.unlocked).toBe(true);
  });

  it('inlay: refuses overlaps and pieces outside the recess, fits the solution', () => {
    const p = randomPuzzle('inlay', 'hints', seeded(83));
    const spec = p.board as { target: number[]; solution: { cell: number; rot: number }[]; cols: number; rows: number };
    const { enc, id, s: s0, a } = chamber(p);
    const outside = [...Array(spec.cols * spec.rows).keys()].find((c) => !spec.target.includes(c))!;
    expect(() => move(enc, s0, id, { piece: 0, cell: outside, rot: 0 }, a)).toThrow();
    let s = s0;
    spec.solution.forEach((pl, i) => (s = move(enc, s, id, { piece: i, cell: pl.cell, rot: pl.rot }, a)));
    expect(s.nodes[id]!.unlocked).toBe(true);
  });

  it('pour: the shortest pours reach the measure; a wrong offer is a failure', () => {
    const p = randomPuzzle('pour', 'hints', seeded(84));
    const spec = p.board as { capacities: number[]; start: number[]; target: number; spring: boolean; liquid: 'wine' };
    const { enc, id, s: s0, a } = chamber(p);
    let s = move(enc, s0, id, { offer: 0 }, a);
    expect(s.failures).toBe(1);
    s = s0;
    for (const step of pourSolution(spec, spec.start)!) s = move(enc, s, id, step, a);
    const amounts = (s.nodes[id]!.board as { amounts: number[] }).amounts;
    s = move(enc, s, id, { offer: amounts.indexOf(spec.target) }, a);
    expect(s.nodes[id]!.unlocked).toBe(true);
  });
});
