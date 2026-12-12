import { describe, expect, it } from 'vitest';
import { applyAction, buildView, exportEncounter, importFile, puzzleProblems, startSession, validateGraph } from '../src/engine';
import type { Action, CheckInput, Encounter, Session } from '../src/engine';
import { dnd5eLocks as rs } from '../src/rulesets/dnd5e-locks';
import { findRuleset } from '../src/rulesets';
import { TEMPLATES, TUTORIAL_PARTS, buildTemplate } from '../src/app/templates';
import { CHAMBER_TUTORIAL_NAME, CHAMBER_TUTORIAL_PARTS, FEN_TEMPLATES } from '../src/app/fen';
import { CHAMBER_TUTORIAL_STEPS, TUTORIAL_STEPS, stepsFor, tutorialIndex } from '../src/app/tutorial';

const t = (n: number): CheckInput => ({ total: n, mode: 'normal', actor: 'h1' });
const gm = { role: 'gm' as const };

describe('sample locks', () => {
  it.each(TEMPLATES.map((tp) => [tp.id, tp] as const))('%s builds a valid lock', (_id, tp) => {
    const rs = (tp.rulesetId && findRuleset(tp.rulesetId)) || findRuleset('dnd5e-locks')!;
    const enc = buildTemplate(rs, tp);
    expect(validateGraph(enc, rs)).toEqual([]);
    for (const n of enc.nodes) if (n.puzzle) expect(puzzleProblems(n.puzzle), n.name).toEqual([]);
    for (const o of enc.objectives ?? []) if (o.nodeId) expect(enc.nodes.some((n) => n.id === o.nodeId)).toBe(true);
    for (const n of enc.nodes) for (const g of [...n.guards, ...(n.requires ?? [])]) expect(enc.nodes.some((m) => m.id === g)).toBe(true);
    // Every setting it uses is one the rules know.
    for (const k of Object.keys(enc.settings)) expect(rs.settings.some((s) => s.key === k), k).toBe(true);
    // It survives export and import, and the session starts.
    const [back] = importFile(exportEncounter(enc));
    expect(back!.nodes.length).toBe(enc.nodes.length);
    expect(back!.tutorial).toBe(enc.tutorial);
    expect(() => startSession(enc, rs)).not.toThrow();
  });

  it('builds fresh ids each time', () => {
    const a = buildTemplate(rs, TEMPLATES[1]!);
    const b = buildTemplate(rs, TEMPLATES[1]!);
    expect(a.id).not.toBe(b.id);
    expect(a.nodes[1]!.id).not.toBe(b.nodes[1]!.id);
  });

  it('only the two tutorials are marked as one', () => {
    expect(TEMPLATES.filter((tp) => tp.tutorial).map((tp) => tp.id)).toEqual(['fen-tutorial', 'tutorial']);
  });

  it('deals the same boards every time a fen sample is made', () => {
    const drs = findRuleset('dnd5e-dungeon')!;
    for (const tp of FEN_TEMPLATES) {
      const a = buildTemplate(drs, tp);
      const b = buildTemplate(drs, tp);
      expect(a.nodes.map((n) => n.puzzle)).toEqual(b.nodes.map((n) => n.puzzle));
    }
  });

  it('turns on the table extras a sample asks for', () => {
    const drs = findRuleset('dnd5e-dungeon')!;
    expect(buildTemplate(drs, TEMPLATES.find((tp) => tp.id === 'fen-causeway')!).complications).toEqual({ every: 3 });
    expect(buildTemplate(drs, TEMPLATES.find((tp) => tp.id === 'fen-stilthouse')!).planning).toEqual({ rolls: 3, dc: 12 });
  });

  it('starts the watchhouse patrol walking', () => {
    const enc = buildTemplate(rs, TEMPLATES.find((tp) => tp.id === 'watchhouse')!);
    const s = startSession(enc, rs);
    expect(s.trace?.remaining).toBe(8);
  });
});

describe('tutorial', () => {
  const enc: Encounter = buildTemplate(rs, TEMPLATES.find((tp) => tp.id === 'tutorial')!);
  const id = (name: string) => enc.nodes.find((n) => n.name === name)!.id;

  it('has every part the coach names', () => {
    for (const name of Object.values(TUTORIAL_PARTS)) expect(enc.nodes.some((n) => n.name === name), name).toBe(true);
  });

  it('advances one step at a time through a full run', () => {
    let s: Session = startSession(enc, rs);
    let selected: string | null = null;
    const step = () => tutorialIndex(buildView(enc, s, rs, { gm: true }), selected);
    const act = (a: Action) => (s = applyAction(enc, s, rs, a, gm));

    expect(step()).toBe(0);
    act({ type: 'gmUpdateHacker', hackerId: 'h1', patch: { dexMod: 3, toolProf: 'proficient' } });
    expect(step()).toBe(1);
    act({ type: 'distractPatrol', check: t(20) });
    expect(step()).toBe(2);
    act({ type: 'hack', nodeId: id(TUTORIAL_PARTS.latch), check: t(15) });
    expect(step()).toBe(3);
    selected = id(TUTORIAL_PARTS.note);
    expect(step()).toBe(4);
    act({ type: 'solvePuzzle', nodeId: id(TUTORIAL_PARTS.dial), answer: [12, 30, 7] });
    expect(step()).toBe(5);
    act({ type: 'searchTraps', nodeId: id(TUTORIAL_PARTS.pin), check: t(15) });
    expect(s.nodes[id(TUTORIAL_PARTS.needle)]?.discovered).toBe(true);
    expect(step()).toBe(6);
    act({ type: 'detectMagic' });
    act({ type: 'wardWord', nodeId: id(TUTORIAL_PARTS.bolt), text: 'tam' });
    expect(step()).toBe(7);
    act({ type: 'hack', nodeId: id(TUTORIAL_PARTS.pin), check: t(15) });
    act({ type: 'hack', nodeId: id(TUTORIAL_PARTS.bolt), check: t(15) });
    expect(s.complete).toBeTruthy();
    // The Alarm was quieted, so it did not ring.
    expect(s.nodes[id(TUTORIAL_PARTS.bolt)]?.ward?.fired).toBeFalsy();
    expect(step()).toBe(TUTORIAL_STEPS.length - 1);
  });

  it('lets the GM skip ahead', () => {
    const s = startSession(enc, rs);
    expect(tutorialIndex(buildView(enc, s, rs, { gm: true }), null, 3)).toBe(3);
    expect(tutorialIndex(buildView(enc, s, rs, { gm: true }), null, 99)).toBe(TUTORIAL_STEPS.length - 1);
  });

  it('keeps going after a skip, even with earlier steps undone', () => {
    let s = startSession(enc, rs);
    s = applyAction(enc, s, rs, { type: 'searchTraps', nodeId: id(TUTORIAL_PARTS.pin), check: t(15) }, gm);
    // Skipped to "Search for traps" without setting up the picker: the search still counts.
    expect(tutorialIndex(buildView(enc, s, rs, { gm: true }), null, 5)).toBe(6);
  });

  it('counts a dispelled ward too', () => {
    let s = startSession(enc, rs);
    s = applyAction(enc, s, rs, { type: 'dispel', nodeId: id(TUTORIAL_PARTS.bolt), slot: 3 }, gm);
    expect(TUTORIAL_STEPS[6]!.done(buildView(enc, s, rs, { gm: true }), null)).toBe(true);
  });
});

describe('chamber tutorial', () => {
  const drs = findRuleset('dnd5e-dungeon')!;
  const enc: Encounter = buildTemplate(drs, TEMPLATES.find((tp) => tp.id === 'fen-tutorial')!);
  const id = (name: string) => enc.nodes.find((n) => n.name === name)!.id;
  const C = CHAMBER_TUTORIAL_PARTS;

  it('uses the chamber coach', () => {
    expect(enc.name).toBe(CHAMBER_TUTORIAL_NAME);
    expect(stepsFor(enc.name)).toBe(CHAMBER_TUTORIAL_STEPS);
    expect(stepsFor('Tutorial: The Practice Door')).toBe(TUTORIAL_STEPS);
    for (const name of Object.values(C)) expect(enc.nodes.some((n) => n.name === name), name).toBe(true);
  });

  it('advances one step at a time through a full run', () => {
    let s: Session = startSession(enc, drs);
    let selected: string | null = null;
    const step = () => tutorialIndex(buildView(enc, s, drs, { gm: true }), selected, 0, CHAMBER_TUTORIAL_STEPS);
    const act = (a: Action) => (s = applyAction(enc, s, drs, a, gm));

    expect(s.trace).toBeTruthy();
    expect(step()).toBe(0);
    selected = id(C.tiles);
    expect(step()).toBe(1);
    // Turn the masks pair by pair, the way players would.
    const faces = (enc.nodes.find((n) => n.name === C.tiles)!.puzzle!.board as { faces: number[] }).faces;
    const done = new Set<number>();
    for (let i = 0; i < faces.length; i++) {
      if (done.has(i)) continue;
      const j = faces.findIndex((f, k) => k !== i && f === faces[i]);
      act({ type: 'puzzleMove', nodeId: id(C.tiles), move: { flip: i } });
      act({ type: 'puzzleMove', nodeId: id(C.tiles), move: { flip: j } });
      done.add(i).add(j);
    }
    expect(s.nodes[id(C.tiles)]?.unlocked).toBe(true);
    expect(step()).toBe(2);
    act({ type: 'hack', nodeId: id(C.stones), check: t(25) });
    expect(step()).toBe(3);
    act({ type: 'gmUnlock', nodeId: id(C.stones), unlocked: true });
    expect(step()).toBe(4);
    act({ type: 'distractPatrol', check: t(25) });
    expect(step()).toBe(5);
    act({ type: 'solvePuzzle', nodeId: id(C.door), answer: 'Heron' });
    expect(s.complete).toBeTruthy();
    expect(step()).toBe(CHAMBER_TUTORIAL_STEPS.length - 1);
  });
});
