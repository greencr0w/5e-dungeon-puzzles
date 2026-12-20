import { useAuth } from '../session-store';

/** A plain-language guide for first-time GMs and players. Modelled on Genesis Terminal's help page. */
export function Help() {
  const auth = useAuth();
  return (
    <div className="screen screen--library">
      <div className="library prose">
        <h1 className="glow">How to play</h1>
        <p>
          The GM builds a <strong>chamber</strong> out of <strong>features</strong>: puzzles laid out on the floor and walls, doors and chests to pick, traps,
          and whatever lies beyond. The party works them one at a time, with moves on the boards and ability checks (D&amp;D 5e, 2014 rules) that earn hints.
          A <strong>doom clock</strong> (rising water, fog, a returning witch) counts down while they work.
        </p>

        <h2>Try it in five minutes (GM)</h2>
        <p>
          On the <a href="#/">Chambers</a> page, press <strong>Start tutorial</strong> by <em>The Sunken Steps</em>. A small fen chamber opens on the GM screen with
          step-by-step help: turn memory masks, earn a hint with a study check, cross the stepping stones, hold back the tide and answer the riddle door.
        </p>
        <p>Then try a sample chamber. Each one opens in the editor so you can change anything, then press <strong>Run ▶</strong>.</p>
        <ul>
          <li>
            <strong>The Barrow of the Heron King</strong>: statues, memory tiles, bell pulls, a riddle door, a Glyph of Warding on the coffin and a secret goal.
          </li>
          <li>
            <strong>The Lantern Causeway</strong>: mirrors and beams, channels and pressure plates, with the fen complications deck drawing every three rounds.
          </li>
          <li>
            <strong>The Bog Witch's Stilt-House</strong>: scales, pour and fill, shape inlay and a sliding seal, with a planning phase before the witch comes home.
          </li>
          <li>
            <strong>The Ferryman's Rest</strong>: the ferry crossing, the reed lattice and the hag's stones, with complications every four rounds.
          </li>
          <li>
            <strong>Demos</strong>: <em>The Drowned Shrine</em>, <em>The Alchemist's Vault</em> and <em>The Hall of Two Hands</em> have every chamber puzzle at least once.
          </li>
        </ul>

        <h2>Chamber puzzles</h2>
        <p>
          Chamber puzzles are shared boards the whole party works, move by move, on the GM screen or in the Player window. Each puzzle opens by solving it; set
          it in the editor to need a check too, to open with either, or to give advantage on a check. A good study check gives a hint, never the whole answer.
          What a wrong move costs is up to you: nothing but time, a failed attempt (traps guarding it fire), or a faster doom clock.
        </p>
        <ul>
          <li><strong>Memory tiles</strong>: turn tiles two at a time and find every pair.</li>
          <li><strong>Echo chimes</strong>: play back a tune that grows each time.</li>
          <li><strong>Sliding mural</strong> and <strong>sliding tile seal</strong>: slide the panels back into a picture.</li>
          <li><strong>Channels</strong>: turn stones so the water runs from source to basin, then open the sluice.</li>
          <li><strong>Pressure plates</strong>: cross on the safe carvings only.</li>
          <li><strong>Mirrors and beams</strong>: light every gem, and keep the beam off the oil.</li>
          <li><strong>Bell pulls</strong>: each pull swings a bell and its neighbours; make them all ring.</li>
          <li><strong>Scales</strong>, <strong>statues</strong>, <strong>shape inlay</strong> and <strong>pour and fill</strong>: weigh, turn, fit and measure.</li>
          <li><strong>Ferry crossing</strong>: get everything over the water in a small punt without leaving the wrong two alone together.</li>
          <li><strong>Reed lattice</strong>: push reeds through so each row and column matches the knots beside it; a picture appears.</li>
          <li><strong>Hag's stones</strong>: beat a guardian who never makes a mistake at a game of taking stones.</li>
          <li>
            <strong>Arrange</strong>: set pieces in slots. One slot is "pick the right door"; numbered slots are "put these in order"; named slots are "match
            each to its owner". Pieces can be judged as they are placed, or all at once when the party presents them, with a pass mark (three of five lies
            answered) and pieces that can be used more than once. Decoys fit nowhere, and a slot can be one that must stay empty. Built for bringing logic puzzles
            over from your own adventures.
          </li>
          <li><strong>Linked rings</strong>: each lever turns several rings a notch; bring every mark to the top. You choose which rings each lever turns.</li>
          <li>
            <strong>Two hands</strong>: two levers that must come down within a second or two of each other, pulled by two different players. A lever pulled
            alone counts as a wrong move.
          </li>
          <li><strong>Riddles</strong> and the arcane and mechanical lock puzzles work on any feature too.</li>
        </ul>

        <h2>Locks and chests</h2>
        <p>
          Doors and chests use the full lockpicking rules: pins picked with thieves' tools, wards, traps, a patrol and noise. Switch the <strong>Rules</strong> on the
          Chambers page to <em>locks and traps</em> for a lock on its own, or try a sample from <strong>Locks and chests</strong>:
        </p>
        <ul>
          <li>
            <strong>Tutorial: The Practice Door</strong>: a lockpicker, a patrol, a pin, a dial, a hidden trap, a ward and the bolt, with a coach.
          </li>
          <li>
            <strong>The Watchhouse Postern</strong>: a patrol from the start, distractions, the noise meter, an alarm and a frozen lock.
          </li>
          <li>
            <strong>The Clockmaker's Cabinet</strong>: the mechanical puzzles (combination dial, warded keyway, lever tumblers) and a gnomish maker.
          </li>
          <li>
            <strong>The Reliquary of Saint Aldra</strong>: an Arcane Lock and every arcane puzzle, wards and a curse.
          </li>
          <li>
            <strong>The Smuggler's Strongbox</strong>: every kind of trap, searching, passive Perception and an acid vial over the prize.
          </li>
          <li>
            <strong>The Guild Entrance Exam</strong>: one lock at every DC from 5 to 30.
          </li>
          <li>
            <strong>Demo lock</strong>, <strong>The Archmage's Coffer</strong> (wards and techno-arcana) and <strong>Demo heist</strong> (planning, complications, tells, the timing bar and edge puzzles).
          </li>
        </ul>

        <h2>At the table</h2>
        <ol>
          <li>
            Press <strong>Run</strong> on a chamber. The GM screen shows everything; dim features with the crossed eye are hidden from players.
          </li>
          <li>
            Open <strong>Lockpickers</strong> and set each picker's Dex, proficiency bonus and thieves' tools (proficient or expertise). Pick checks then fill in
            the bonus. Add passive Perception to spot traps for free, Reliable Talent for rogues of level 11 and up, and the quality of their picks.
          </li>
          <li>
            Select a part and press <strong>Roll 1d20</strong>, or type a total the player rolled at the table. Tick a situation (an ally helps, darkness,
            rushing) for advantage, disadvantage or a harder DC.
          </li>
          <li>
            Press <strong>Player window</strong> and put it on a second screen: players see only what they have found.
          </li>
          <li>
            Press <strong>Next round</strong> to move round-based timers on. By default each attempt also takes a round.
          </li>
          <li>
            Optional <strong>Table extras</strong> (in the chamber's settings): a planning phase where the party scouts for intel before
            you press <strong>Start the attempt</strong>, a complications deck (chambers draw fen cards: rising water, rolling fog, a settling floor), a
            timing bar on picks, listening for tells, and puzzles that give advantage. Minigames only ever give an edge; the d20 still decides.
          </li>
          <li>
            <strong>Install it.</strong> In Chrome or Edge use "Install app" in the address bar; on an iPhone or iPad use Share, then "Add to Home Screen".
            Table mode then works without an internet connection.
          </li>
        </ol>

        {auth.server ? (
          <>
            <h2>Playing online</h2>
            <p>Everyone uses their own device. The GM hosts; players join with a room code.</p>
            <ol>
              <li>
                <strong>Sign in</strong> (top right). Make a player account for each player on your account page, or send them an invite link.
              </li>
              <li>
                On the Run screen press <strong>Play online</strong> to get a room code. Players choose <a href="#/join">Join</a> and type it.
              </li>
              <li>
                Give each player a lockpicker in the <strong>Room</strong> panel. Until then they only watch. Tick <strong>Secret rolls</strong> if you want the
                server to roll and players to see only whether a pin set.
              </li>
            </ol>
          </>
        ) : (
          <>
            <h2>Playing online</h2>
            <p>
              Online play needs this app's server (see the README on GitHub for Docker setup). This copy is running without one, so only table mode works: one
              device, with an optional Player window.
            </p>
          </>
        )}

        <h2>Ways in</h2>
        <ul>
          <li>
            <strong>Pick it.</strong> Dexterity with thieves' tools against the part's DC. Beat a pin by 10 or more and you may rake the whole lock open (a lock
            setting).
          </li>
          <li>
            <strong>Search for traps</strong> (Investigation) before you pick. Found traps can be disarmed. A high passive Perception spots them without a search.
          </li>
          <li>
            <strong>Force it</strong> (Athletics). Loud: every alarm hears it and any patrol sets out.
          </li>
          <li>
            <strong>A key or command word</strong> opens a part with no roll. Hide one in a note behind another part.
          </li>
          <li>
            <strong>Spells.</strong> Knock opens a part outright (or suppresses an Arcane Lock), but it's heard 300 feet away. Dispel Magic ends an Arcane Lock
            or a magical trap. Detect Magic shows magical parts, even hidden ones.
          </li>
          <li>
            <strong>Wards</strong> are spells laid on a part: a seal makes it harder or bars it, a glyph goes off when it opens, and a veil hides it. Under{' '}
            <em>Arcane</em> on a part you can study for wards, identify one, unravel it by hand, speak its command word, or dispel it.
          </li>
        </ul>

        <h2>Building a chamber or a lock</h2>
        <ul>
          <li>
            <strong>New chamber</strong> starts with an entrance. Add features behind it, tick "Add a puzzle" on a feature and pick a chamber puzzle; the
            board is laid out for you; "Deal a new layout" deals another. A Doom clock part makes the chamber a race.
          </li>
          <li>
            Locks and chests work as in the lockpicking sim: start from a lock sample, which opens with the lock face. Select a part, then use the toolbar to add a part behind it. Drag parts to move them; drag from a
            part's bottom dot to another's top dot to change what it sits behind.
          </li>
          <li>Each part's tier sets its DC: Crude 5, Simple 10, Average 15, Good 20, Masterwork 25, Legendary 30.</li>
          <li>
            A <strong>Bolt</strong> can require other parts first (all its pins, say). Contents behind a part show up when it opens.
          </li>
          <li>
            <strong>Puzzles.</strong> Tick "Add a puzzle" on a part. Mechanical: combination dial, warded keyway, lever tumblers. Arcane: rune sequence, rotating
            rings, command word riddle, sigil tracing, elemental keys. Choose whether the check and the puzzle are both needed, either one will do, or only the
            puzzle opens it and good checks earn hints. Players never receive the answer; you see it on the run screen.
          </li>
          <li>
            <strong>Traps</strong> (poison needle, blade or dart, acid vial, jamming plate, false set, alarm) guard parts. Choose what they guard and what sets
            them off: any failure, a failure by 5 or more, too many failures, or only when you fire them. Damage follows the SRD trap tables for the party's level.
          </li>
          <li>
            <strong>Patrols.</strong> Add a Patrol part and it walks its round from the start. Before anyone starts on the lock the picker can distract it; once they're
            busy, the others can slip away once enough parts are open. Each distraction makes the patrol more suspicious.
          </li>
          <li>
            <strong>Victory goals.</strong> Select a part and tick <em>Victory goal</em>, then add loot, lore, intel or notes that players see when it's done.
            Goals can be hidden until done. With no goals, drawing the bolt wins.
          </li>
          <li>
            <strong>Lock settings</strong> (click empty space on the map): the maker's mark (dwarven, elven, gnomish, guild), its condition (rusted, oiled, frozen,
            flooded), a curse (mimic, soulbound), the noise limit, picks breaking, and how long patrols and distractions take.
          </li>
          <li>Your work saves by itself. Use Export now and then to keep a backup file.</li>
        </ul>

        <h2>Words you'll see</h2>
        <dl>
          <dt>DC</dt>
          <dd>The number a check must meet or beat. It comes from the part's tier.</dd>
          <dt>Failures</dt>
          <dd>Failed attempts. Reaching the limit (3 by default) sets off traps that wait for it, such as a jamming plate or an acid vial.</dd>
          <dt>Noise</dt>
          <dd>Failed and snapped picks, forcing and Knock make noise. At the limit every alarm rings and the watch comes.</dd>
          <dt>Arcane Lock</dt>
          <dd>While active, every other part is DC +10. Suppress it (Knock, or opening it) or end it (Dispel Magic).</dd>
          <dt>Patrol</dt>
          <dd>A countdown to the watch arriving. Distract it, keep quiet, or be gone before it ends.</dd>
          <dt>Expertise</dt>
          <dd>Doubles the proficiency bonus on thieves' tools checks. Rogues get it at level 1.</dd>
        </dl>

        <h2>If something goes wrong</h2>
        <ul>
          <li>
            <strong>Made a mistake as GM?</strong> Undo steps back. Reset starts the attempt over without changing the lock.
          </li>
          <li>
            <strong>Lost a lock?</strong> In the editor, Versions keeps the last saved versions.
          </li>
          <li>
            <strong>Locks live in this browser</strong> unless you're signed in to a server. Clearing site data deletes them, so export a backup.
          </li>
        </ul>
      </div>
    </div>
  );
}
