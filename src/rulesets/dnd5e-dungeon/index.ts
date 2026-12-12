import type { Ruleset, SettingDef } from '../../engine/ruleset';
import { tierDef } from '../../engine/ruleset';
import { dnd5eLocks } from '../dnd5e-locks';

/**
 * D&D 5e (2014) dungeon chambers. Built on the locks and traps ruleset (doors
 * and chests in a chamber still pick, force and trap the same way), with chamber
 * wording, a doom clock in place of the patrol, and puzzle-friendly defaults.
 * Unofficial fan content; anything beyond the SRD is marked homebrew.
 */

const TIERS = [
  { tier: 0, label: 'Trivial (DC 5)', example: 'A child could see it', dc: 5, rootThreshold: 0 },
  { tier: 1, label: 'Easy (DC 10)', example: 'A worn clue, an obvious pattern', dc: 10, rootThreshold: 10 },
  { tier: 2, label: 'Medium (DC 15)', example: 'Needs a careful look', dc: 15, rootThreshold: 10 },
  { tier: 3, label: 'Hard (DC 20)', example: 'Lost lore, faded carvings', dc: 20, rootThreshold: 10 },
  { tier: 4, label: 'Very hard (DC 25)', example: 'A tomb meant never to be opened', dc: 25, rootThreshold: 10 },
  { tier: 5, label: 'Nearly impossible (DC 30)', example: 'The work of a god', dc: 30, rootThreshold: 10 },
];

/** Locks settings with chamber wording, and the doom clock in place of the patrol. */
function settings(): SettingDef[] {
  const relabel: Record<string, Partial<SettingDef>> = {
    partyLevel: { label: 'Character level (for trap damage)' },
    rootByOverkill: { default: false, help: 'Beat a lock part by 10 or more and the whole door opens. Homebrew. Off by default in chambers.' },
    roundsPerAttempt: { help: 'Each check (a hint, a pick, forcing a door) moves round-based timers on by this many rounds. Moves on chamber puzzles take no time. 0 = only the GM moves time.' },
    traceRounds: { label: 'Doom clock runs out in (rounds)', help: '10 rounds is one minute. The doom clock (rising water, a lowering ceiling, sand, a waking guardian) starts when the party enters, unless you set it to start on a failure.' },
    traceSeconds: { label: 'Doom clock runs out in (seconds, real-time mode)' },
    distractRounds: { label: 'Rounds holding it back buys', help: 'Homebrew. Bailing water, bracing the ceiling or barring the door buys this many rounds. Each time it gets harder (DC +1).' },
    noiseLimit: { default: 0, help: 'Failed picks, forcing and Knock make noise. At this much every alarm rings and the doom clock quickens 2 rounds. 0 turns the noise meter off (the default in chambers).' },
  };
  const out = dnd5eLocks.settings
    .filter((d) => d.key !== 'distractAfter')
    .map((d) => ({ ...d, ...(relabel[d.key] ?? {}) }) as SettingDef);
  out.push({ key: 'doomAnyone', label: 'Anyone can hold back the doom clock', type: 'boolean', default: true, help: 'Homebrew. Any character can try to hold the doom clock back at any time, whatever they are doing.' });
  return out;
}

export const dnd5eDungeon: Ruleset = {
  ...dnd5eLocks,
  id: 'dnd5e-dungeon',
  version: 1,
  name: 'D&D 5e (2014) dungeon chambers',
  tiers: TIERS,
  defaultCheck: 'Intelligence (Investigation)',
  defaultSkill: 'investigation',
  settings: settings(),
  terminology: {
    network: 'chamber',
    node: 'feature',
    countermeasure: 'trap',
    persona: 'picks',
    hacker: 'adventurer',
    relay: 'line of sight',
  },
  messages: {
    ...dnd5eLocks.messages,
    sessionStart: (enc) => `You step into ${enc.name}.`,
    hackSuccess: (node, r) => `${node.name}: success. ${r.total} vs DC ${r.dc}${r.margin > 0 ? `, beat by ${r.margin}` : ''}.`,
    hackFailure: (node, r) => `${node.name} resists. ${r.total} vs DC ${r.dc}, failed by ${-r.margin}.`,
    discovered: (node) => `You find ${node.name}.`,
    failureThreshold: (f, t) => `Careful: ${f} of ${t} mistakes. The chamber's traps may wake.`,
  },
  checks: {
    ...dnd5eLocks.checks,
    traceEvade: 'Strength (Athletics), or a clever use of a spell or tool',
  },
  phrases: {
    ...dnd5eLocks.phrases,
    rootAccess: 'THE WAY OPENS: {name}. The chamber is beaten. Any traps still set must be disarmed.',
    rootOverkill: 'You beat {name} by {margin}: the whole door gives way.',
    rootOpen: 'Open: {name} gives without a check.',
    traceStart: 'DOOM: {name} begins. {time} until it is too late.',
    traceGain: 'You slow {name}. {time} left.',
    traceSlip: '{name} quickens. {time} left.',
    traceHold: '{name} keeps on. {time} left.',
    traceTick: '{name}: {time} left.',
    traceStopped: '{name} stops.',
    traceLocated: 'TOO LATE: {name} has run its course.',
    traceLockout: 'TOO LATE: {name}. You have to get out and come back another way.',
    disconnect: '{hacker} steps back from the puzzle.',
    reconnect: '{hacker} returns to the puzzle.',
    diagnose: 'You study every feature: all DCs are now visible.',
    secretSuccess: '{name}: success.',
    secretFailure: '{name} resists.',
  },
  tierDc: (tier) => tierDef(dnd5eDungeon, tier).dc,
  overkillThreshold: (tier) => tierDef(dnd5eDungeon, tier).rootThreshold,
};
