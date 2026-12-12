/**
 * The complications deck: random twists the GM draws during an attempt (or that
 * come up every few rounds). The same layout as Genesis Terminal's deck. Locks
 * have their own cards and dungeon chambers theirs (fen and barrow twists).
 * Effects live in session.ts (drawComplication), keyed by `effect`.
 */
export type ComplicationEffect =
  | 'clock-faster'
  | 'clock-slower'
  | 'disadvantage'
  | 'advantage'
  | 'bonus'
  | 'dc-up'
  | 'dc-down'
  | 'noise-down'
  | 'noise-up'
  | 'trap-resets'
  | 'lose-hint';

export interface ComplicationCard {
  id: string;
  title: string;
  /** What everyone reads when it is drawn. */
  text: string;
  /** Which deck it belongs to by default: picking a lock, or a dungeon chamber. */
  deck: 'lock' | 'chamber';
  effect: ComplicationEffect;
}

export const COMPLICATIONS: ComplicationCard[] = [
  { id: 'guard-change', deck: 'lock', effect: 'clock-faster', title: 'Guard change', text: 'Boots on the stair: the watch changes early. The patrol comes a round sooner (no patrol: +1 noise).' },
  { id: 'candle-gutters', deck: 'lock', effect: 'disadvantage', title: 'Candle gutters', text: 'The light dies to a blue stub. The next pick has disadvantage.' },
  { id: 'wards-shift', deck: 'lock', effect: 'dc-up', title: 'Wards shift', text: 'Something inside the lock turns over. A locked part you know gets DC +2.' },
  { id: 'worn-tumbler', deck: 'lock', effect: 'dc-down', title: 'Worn tumbler', text: 'Years of keys have worn a pin smooth. A locked part you know gets DC −2.' },
  { id: 'quiet-moment', deck: 'lock', effect: 'bonus', title: 'A quiet moment', text: 'The house goes still and you can hear every pin. The next pick gets +2.' },
  { id: 'cart-rumbles', deck: 'lock', effect: 'noise-down', title: 'Cart rumbles past', text: 'A cart rattles over the cobbles outside and covers your work. Noise −2.' },
  { id: 'dog-barks', deck: 'lock', effect: 'noise-up', title: 'Dog barks', text: 'A hound starts up in the yard. Noise +2.' },
  { id: 'trap-resets', deck: 'lock', effect: 'trap-resets', title: 'Trap resets', text: 'A spring winds itself back. A trap you had disarmed is armed again.' },
  { id: 'smudged-notes', deck: 'lock', effect: 'lose-hint', title: 'Smudged notes', text: 'Sweat smears your chalk marks. Every unsolved puzzle loses one hint.' },
  { id: 'steady-hands', deck: 'lock', effect: 'advantage', title: 'Steady hands', text: 'Your breathing slows and your hands stop shaking. The next pick has advantage.' },

  { id: 'water-rises', deck: 'chamber', effect: 'clock-faster', title: 'The water rises', text: 'Black water seeps up between the flagstones. The doom clock runs a round sooner (no doom clock: +1 noise).' },
  { id: 'mud-holds', deck: 'chamber', effect: 'clock-slower', title: 'The mud holds', text: 'Peat settles into the cracks and slows whatever is coming. The doom clock gains a round.' },
  { id: 'fog-rolls-in', deck: 'chamber', effect: 'disadvantage', title: 'Fog rolls in', text: 'A cold mist pours down the stair and swallows the lantern light. The next check has disadvantage.' },
  { id: 'lantern-flares', deck: 'chamber', effect: 'bonus', title: 'The lantern flares', text: 'Your lantern catches fresh oil and the carvings leap out of the dark. The next check gets +2.' },
  { id: 'still-water', deck: 'chamber', effect: 'advantage', title: 'Still water', text: 'The pool goes glass-flat, and in it the room reflects as it was built. The next check has advantage.' },
  { id: 'stone-settles', deck: 'chamber', effect: 'dc-up', title: 'The stone settles', text: 'The floor groans and sinks a hand\'s breadth into the bog. A feature you know gets DC +2.' },
  { id: 'moss-falls', deck: 'chamber', effect: 'dc-down', title: 'Moss falls away', text: 'A sheet of wet moss peels off the wall and bares an old carving. A feature you know gets DC −2.' },
  { id: 'mechanism-resets', deck: 'chamber', effect: 'trap-resets', title: 'The mechanism resets', text: 'Chains rattle in the walls. A trap you had disarmed is armed again.' },
  { id: 'damp-chalk', deck: 'chamber', effect: 'lose-hint', title: 'Damp chalk', text: 'Drips from the roof wash away your marks. Every unsolved puzzle loses one hint.' },
];

/** The deck a lock or a chamber uses when the GM hasn't picked cards. */
export function defaultDeck(rulesetId: string): ComplicationCard[] {
  const deck = rulesetId === 'dnd5e-dungeon' ? 'chamber' : 'lock';
  return COMPLICATIONS.filter((c) => c.deck === deck);
}
