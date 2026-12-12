import type { View } from '../engine';
import { TUTORIAL_PARTS as P } from './templates';
import { CHAMBER_TUTORIAL_NAME, CHAMBER_TUTORIAL_PARTS } from './fen';

/**
 * The tutorial's steps, matched by name to the parts of the "Tutorial: The
 * Practice Door" template. Each step is done when the view shows it was done,
 * so the coach keeps up however the GM gets there (or if they skip ahead).
 */
export interface TutorialStep {
  title: string;
  body: string;
  done(v: View, selected: string | null): boolean;
}

const byName = (v: View, name: string) => v.nodes.find((n) => n.name === name);
const open = (v: View, name: string) => !!byName(v, name)?.unlocked;
const logged = (v: View, ...events: string[]) => v.log.some((l) => events.includes(l.event));

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Meet your lockpicker',
    body: 'This is the GM screen. Open the "Lockpickers" panel on the right and set Picker 1\'s Dex (try +3) and thieves\' tools (Proficient, or Expertise for a rogue). Pick checks then fill in the bonus for you.',
    done: (v) => v.hackers.some((h) => typeof h.dexMod === 'number'),
  },
  {
    title: 'Draw off the patrol',
    body: `A watchman is already walking his round: see PATROL at the top, counting down. Before anyone starts on the lock, open "Distract the patrol" and roll. Success buys extra rounds; each try makes him more suspicious. Press "Next round" to move time on yourself.`,
    done: (v) => logged(v, 'patrol-distracted', 'patrol-not-fooled', 'patrol-ignores') || open(v, P.latch),
  },
  {
    title: 'Pick a pin',
    body: `Click "${P.latch}" on the lock face (or the Map tab). Bright parts can be worked now. Press "Roll 1d20": meet or beat the DC and it sets. A miss counts toward the failure limit at the top and makes noise.`,
    done: (v) => open(v, P.latch),
  },
  {
    title: 'Read what you find',
    body: `Opening the latch showed what was behind it. Select "${P.note}" and read it: it has the numbers for the dial.`,
    done: (v, sel) => sel === byName(v, P.note)?.id || open(v, P.dial),
  },
  {
    title: 'Work a puzzle',
    body: `Select "${P.dial}". Turn the dial to each number from the note in turn, then try it. Some puzzles need a check too, some open with either, and some only give hints for a good roll.`,
    done: (v) => open(v, P.dial),
  },
  {
    title: 'Search for traps',
    body: `"${P.pin}" looks innocent. Select it, and under "Other ways" open "Search for traps" and roll (Investigation). Found traps can be disarmed; a high passive Perception spots them for free.`,
    done: (v) => logged(v, 'traps-found', 'traps-none', 'passive-spot') || !!byName(v, P.needle)?.gm?.discovered || open(v, P.pin),
  },
  {
    title: 'Deal with a ward',
    body: `The note says "${P.bolt}" carries an Alarm spell that rings when it opens. Press "Detect Magic" in the toolbar to sense it, select the bolt, and under "Arcane" either speak the word from the note, cast Dispel Magic, or study and unravel it by hand.`,
    done: (v) => {
      const w = byName(v, P.bolt)?.ward;
      return !!w && (w.ended || w.suppressed || w.fired);
    },
  },
  {
    title: 'Draw the bolt',
    body: `Pick "${P.pin}", then select "${P.bolt}" and pick it. The bolt needs the dial and the pin first. The goal on the right ticks off, and everyone sees the victory card and what they won.`,
    done: (v) => !!v.complete,
  },
  {
    title: 'Run it for players',
    body: 'Press "Player window" in the toolbar: it shows players only what they have found, so put it on a second screen. To play on separate devices, sign in and press "Play online".',
    done: () => false,
  },
];

/** The step to show: the first one not yet done, or further on if the GM skipped. */
export function tutorialIndex(v: View, selected: string | null, skipped = 0, steps: TutorialStep[] = TUTORIAL_STEPS): number {
  // Skipped steps stay skipped: look for the first unfinished step from there on.
  const auto = steps.findIndex((s, i) => i >= skipped && !s.done(v, selected));
  return auto === -1 ? steps.length - 1 : auto;
}

// ------------------------------------------------------------------ the chamber tutorial

const C = CHAMBER_TUTORIAL_PARTS;
const hints = (v: View, name: string) => byName(v, name)?.puzzle?.hints ?? 0;

/** Steps for "Tutorial: The Sunken Steps", matched by name to its features (fen.ts). */
export const CHAMBER_TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: 'Step into the chamber',
    body: `This is the GM screen. The Chamber tab shows every feature the party has found as a row of stones; the doom clock ("${C.tide}") is already counting at the top. Click "${C.tiles}" to lay its puzzle out.`,
    done: (v, sel) => sel === byName(v, C.tiles)?.id || open(v, C.tiles),
  },
  {
    title: 'Turn the masks',
    body: 'Click two masks to turn them face up. A pair stays up; a miss turns back over. Anyone can make the moves: you for the table, or players in their own window. Find all four pairs.',
    done: (v) => open(v, C.tiles),
  },
  {
    title: 'Earn a hint with a check',
    body: `Select "${C.stones}". Its puzzle opens only by solving it, but a good study check (Perception or Investigation) shows a safe stone. Roll under "Study" in the side panel: meet the DC for a hint, which shows on the board.`,
    done: (v) => hints(v, C.stones) > 0 || open(v, C.stones),
  },
  {
    title: 'Cross the stones',
    body: `Step from the near bank to the far one on safe stones only. The clue says which carvings are safe. A wrong stone springs the "${C.snare}" and counts as a mistake; nothing worse in the tutorial.`,
    done: (v) => open(v, C.stones),
  },
  {
    title: 'Hold back the tide',
    body: `"${C.tide}" moves on a round every check, and when you press "Next round". Open "Hold it back" by the doom clock and roll: success buys rounds, and each try is harder. In this chamber anyone can try, whatever else they are doing.`,
    done: (v) => logged(v, 'doom-held', 'doom-worse', 'doom-unmoved') || open(v, C.door),
  },
  {
    title: 'Answer the door',
    body: `"${C.door}" needs the masks and the stones first. Select it, read the carving and type the answer. A study check spells out letters if you are stuck. Open it and the goal on the right ticks off: everyone sees the victory card.`,
    done: (v) => !!v.complete,
  },
  {
    title: 'Run it for players',
    body: 'Press "Player window" in the toolbar: it shows players only what they have found, and they can work the boards from there. To play on separate devices, sign in and press "Play online". Then try a sample chamber from the library.',
    done: () => false,
  },
];

/** The coach's steps for a tutorial, by its name. */
export const stepsFor = (encounterName: string): TutorialStep[] => (encounterName === CHAMBER_TUTORIAL_NAME ? CHAMBER_TUTORIAL_STEPS : TUTORIAL_STEPS);
