<h1 align="center">5e Dungeon Puzzles</h1>

<p align="center"><em>Fourteen chamber puzzles, a misty fen and the water rising. A GM-run dungeon puzzle tool for D&amp;D 5e (2014 rules).</em></p>

<p align="center">
  <a href="https://github.com/greencr0w/5e-dungeon-puzzles/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/greencr0w/5e-dungeon-puzzles/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/greencr0w/5e-dungeon-puzzles/pkgs/container/5e-dungeon-puzzles"><img alt="Docker image" src="https://github.com/greencr0w/5e-dungeon-puzzles/actions/workflows/docker-publish.yml/badge.svg"></a>
  <img alt="Platforms: amd64, arm64" src="https://img.shields.io/badge/docker-amd64%20%7C%20arm64-8a6a3a">
  <img alt="Rules: D&amp;D 5e 2014" src="https://img.shields.io/badge/rules-D%26D%205e%20(2014)-8b2e1f">
  <a href="LICENSE"><img alt="Licence: CC BY-SA 4.0" src="https://img.shields.io/badge/licence-CC%20BY--SA%204.0-b08d57"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#chamber-puzzles">Puzzles</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#docker-image">Docker image</a> ·
  <a href="#how-5e-rules-are-used">Rules</a> ·
  <a href="deploy/README.md">Self-hosting</a>
</p>

![The GM's chamber view of the Barrow of the Heron King sample in the fen theme: mossy stone features along the top, four warden statues on turning plinths, the doom clock "The Barrow Floods" at 24 rounds, reeds in the mist at the bottom and the chronicle on the right](docs/screenshots/chamber.jpg)

The GM builds a chamber: puzzles, sealed doors, traps, treasure and a doom clock. The party works the puzzles together, at the table on one screen or each from their own device, on a shared board where every move shows up for everyone. Checks earn hints, wrong moves can spring traps or speed the clock, and opening the way on reveals what the GM hid behind it.

> Unofficial fan tool. Not affiliated with or endorsed by Wizards of the Coast. Rules are paraphrased from the 5e SRD 5.1 (CC BY 4.0) plus marked homebrew. Every puzzle design here is original.

## The fen

The whole tool is dressed as a misty marsh at night: black water and drifting fog banks, reeds against the ground mist, bog-wood bars, carved stone buttons and lantern light, with will-o'-wisps drifting past and frogs, bubbling mud and far-off birds now and then (Effects menu; all made in the browser, no image or sound files). The look is original.

- **Start here:** *Tutorial: The Sunken Steps*, a small chamber with a step-by-step coach: memory masks, a hint from a study check, stepping stones, holding back the tide and a riddle door.
- **Fen chambers:** *The Barrow of the Heron King* (statues, memory tiles, bell pulls, a riddle and a Glyph of Warding on the coffin), *The Lantern Causeway* (mirrors, channels and plates, with the complications deck) and *The Bog Witch's Stilt-House* (scales, pour and fill, shape inlay and a sliding seal, with heist planning) and *The Ferryman's Rest* (the ferry crossing, the reed lattice and the hag's stones).
- **Fen flourishes:** black water creeps up the foot of the screen as the doom clock runs down, a pool of lantern light follows your pointer over the chamber, solving a puzzle sends ripples across still water, and wisps rise around the victory card.
- **Fen complications deck:** chambers draw their own cards: the water rises, the mud holds, fog rolls in, the lantern flares, still water, the stone settles, moss falls away, the mechanism resets, damp chalk. Lock cards can be mixed in.
- **From the lockpicking sim:** wards and arcane checks, sample locks and its tutorial, the How to play page, and the table extras (planning, complications, timing bar, tells, edge puzzles) all work here too.

| Library | Tutorial coach | Player window |
| --- | --- | --- |
| ![The Chambers library with the fen chambers, demos and locks and chests](docs/screenshots/library.jpg) | ![The Sunken Steps tutorial with the coach on the right and two masks turned](docs/screenshots/tutorial.jpg) | ![The player window for the tutorial chamber, showing only what the party has found](docs/screenshots/player.jpg) |

## Chamber puzzles

| Puzzle | What the party does | Hint check | A wrong move (default) |
| --- | --- | --- | --- |
| **Memory tiles** | Turn tiles two at a time to find every pair of carved faces. | Wisdom (Perception): one pair is glimpsed | Nothing but time |
| **Echo chimes** | A statue plays a tune; play it back. It grows a note each round. | Intelligence (History) or an instrument: a note is carved | The doom clock loses a round |
| **Sliding mural** | Slide 8 or 15 panels back into a picture. | Intelligence (Investigation): a panel's place is marked | Nothing (optional move limit) |
| **Channels** | Turn carved stones so water, lava or light runs to the basin, then open the sluice. | Wisdom (Survival) or Investigation: a stone is set fast | A failed attempt: traps guarding it fire |
| **Pressure plates** | Cross a floor of glyphs; only the ones the verse names are safe. | Perception or Investigation: a safe plate shows | A trap (SRD damage by tier and level) |
| **Mirrors and beams** | Turn mirrors so the sunbeam lights every gem and misses the oil jars. | Intelligence (Arcana): a mirror is set fast | Burning oil |
| **Bell pulls** | Each rope swings its bell and both neighbours. Ring them all. | Investigation: a rope to pull is marked | Nothing (optional move limit) |
| **Scales** | Set relics of hidden weight on a scale until it balances the counterweight, then lock it. | Athletics or Investigation: an item's weight is judged | A failed attempt and a trap |
| **Statues** | Turn each statue to face where the verse says. | Religion, History or Insight: a statue's facing shows | Nothing but time |
| **Shape inlay** | Turn and fit carved pieces into a recess with no gap and nothing left over. | Investigation: a piece's place is marked | Nothing but time |
| **Pour and fill** | Pour between urns of fixed sizes to offer an exact measure on the altar. | Investigation or Medicine: the next pours are worked out | A failed attempt and a trap |
| **Ferry crossing** | Get everything over the water in a small punt, never leaving the wrong two alone together. | Investigation or Survival: the next crossing is worked out | Everything is fished back to the start |
| **Reed lattice** | Push reeds through a woven screen so each row and column matches its knots; a picture appears. | Investigation or Perception: a reed is shown | Nothing but time |
| **Hag's stones** | Beat a guardian who never errs at a take-away game of stones. | Investigation or Insight: the winning take is seen | The doom clock loses a round |
| **Riddles** | Speak the answer. Several answers can be accepted. | Letters are revealed | A failed attempt |

Every layout the editor deals is checked to be solvable, and the GM can resize it, re-deal it, change what a wrong move costs, and reset a board mid-game. Players never receive face-down tiles, safe plates or answers; the GM sees the solution drawn faintly on the board. The lockpicking sim's lock puzzles (runes, rings, sigils, elemental keys, dials, warded keyways, lever tumblers) are all here too, for doors and chests in the same chamber. See [docs/puzzles.md](docs/puzzles.md).

The **doom clock** replaces the lock sim's patrol: rising water, a lowering ceiling, pouring sand or a waking guardian, counting down from the moment the party enters. Anyone can try to hold it back (+2 rounds, DC +1 each time).

**Online play.** The GM presses **Play online** and players join with a six-letter code from their own devices; everyone works the same boards live. The server enforces roles and only ever sends players what they may see. The GM account can be preset from the server settings (`GM_USERNAME`, `GM_PASSWORD`), and the GM can make player accounts with passwords ahead of the game.

## Screenshots

| Channels | Pressure plates | Mirrors |
| --- | --- | --- |
| ![Channel stones between the source and the basin](docs/screenshots/board-channels.jpg) | ![A floor of glyph plates, with the GM's safe path marked](docs/screenshots/board-plates.jpg) | ![A sunbeam reflecting off mirrors toward the gems](docs/screenshots/board-mirrors.jpg) |
| **Echo chimes** | **Sliding mural** | **Bell pulls** |
| ![Four chimes with the round counter](docs/screenshots/board-chimes.jpg) | ![A shuffled mural of a drowned moon](docs/screenshots/board-mural.jpg) | ![Seven bells in a ring, some ringing](docs/screenshots/board-bells.jpg) |
| **Scales** | **Shape inlay** | **Pour and fill** |
| ![A balance scale with relics on the shelf](docs/screenshots/board-scales.jpg) | ![A stone recess with carved pieces beside it](docs/screenshots/board-inlay.jpg) | ![Urns of different sizes and the altar](docs/screenshots/board-pour.jpg) |
| **Ferry crossing** | **Reed lattice** | **Hag's stones** |
| ![A punt between two banks with one passenger aboard, and the pairs that must not be left together](docs/screenshots/board-ferry.jpg) | ![A woven reed grid with number knots along the top and side and a few reeds pushed through](docs/screenshots/board-weave.jpg) | ![Three piles of stones on a table](docs/screenshots/board-stones.jpg) |
| **Memory tiles** | **Statues** | **Victory** |
| ![Memory tiles face down](docs/screenshots/board-memory.jpg) | ![Four statues on turning plinths](docs/screenshots/board-statues.jpg) | ![The victory card with the tutorial's rewards](docs/screenshots/victory.jpg) |

| The Ferryman's Rest | Chamber editor |
| --- | --- |
| ![The Ferryman's Rest sample, with the ferry crossing, the reed lattice and the hag's stones](docs/screenshots/ferrymans-rest.jpg) | ![The chamber editor with the Lantern Causeway's Safe Stones selected](docs/screenshots/editor.jpg) |

## Quick start

### Docker

A ready-built image is published to the GitHub Container Registry for `amd64` and `arm64` on every change to `main` (see [Docker image](#docker-image)):

```sh
docker pull ghcr.io/greencr0w/5e-dungeon-puzzles:latest
docker run -d --name dungeon -p 8082:8080 -v dungeon-data:/data \
  -e COOKIE_SECURE=false ghcr.io/greencr0w/5e-dungeon-puzzles:latest
```

Open http://localhost:8082 and press **Start tutorial** in the library, or **Use** on any fen chamber or demo. Choose **Sign in** to set up online play: the first account becomes the admin, unless you preset the GM account with `GM_USERNAME` and `GM_PASSWORD` (see [deploy/README.md](deploy/README.md#gm-account-and-player-accounts)). (`COOKIE_SECURE=false` is only for plain http; leave it out behind an https proxy.)

### Komodo or docker compose

Paste [`deploy/komodo-stack.yml`](deploy/komodo-stack.yml) into a Komodo Stack (mode "UI Defined", Save, then Deploy), or run it with `docker compose up -d`:

```yaml
services:
  dungeon:
    image: ghcr.io/greencr0w/5e-dungeon-puzzles:latest
    container_name: dungeon
    restart: unless-stopped
    ports:
      - "8082:8080"
    environment:
      COOKIE_SECURE: "false"   # plain http only; remove behind https
      # Optional preset GM account (Komodo: put these in the stack's Environment box).
      # Left empty, the first person to sign in becomes the admin.
      GM_USERNAME: ${GM_USERNAME:-}
      GM_PASSWORD: ${GM_PASSWORD:-}
      GM_PASSWORD_HASH: ${GM_PASSWORD_HASH:-}
    volumes:
      - dungeon-data:/data

volumes:
  dungeon-data:
```

It runs happily beside [Genesis Terminal](https://github.com/greencr0w/sfhs-public) (8080) and the [5e Lockpicking Sim](https://github.com/greencr0w/5e-lockpicking-sim) (8081) on the same server. [deploy/README.md](deploy/README.md) covers SWAG on a subdomain (with `docker-compose.yml` and `.env.example`), image tags, backups and building from source.

### Docker image

| | |
| --- | --- |
| **Image** | [`ghcr.io/greencr0w/5e-dungeon-puzzles`](https://github.com/greencr0w/5e-dungeon-puzzles/pkgs/container/5e-dungeon-puzzles) (public, no login needed) |
| **Pull** | `docker pull ghcr.io/greencr0w/5e-dungeon-puzzles:latest` |
| **Platforms** | `linux/amd64`, `linux/arm64` |
| **Tags** | `latest` and `edge` (tip of `main`), `sha-<7 chars>` (an exact build), semver tags from `v*` git tags |
| **Port** | 8080 inside the container |
| **Data** | `/data` (SQLite database, nightly backups); mount a volume here |
| **Settings** | `COOKIE_SECURE`, `GM_USERNAME`, `GM_PASSWORD` or `GM_PASSWORD_HASH` (each also `*_FILE`), `TRUST_PROXY`, `PORT` |

### From source

Needs Node.js 22.5 or newer.

```sh
npm install && npm run build && npm start    # http://localhost:8080, data in ./data
npm test                                     # rules, server and cheat tests
```

## How 5e rules are used

| Puzzle tier | DC | Example |
| --- | --- | --- |
| Trivial | 5 | A child could see it |
| Easy | 10 | A worn clue, an obvious pattern |
| Medium | 15 | Needs a careful look |
| Hard | 20 | Lost lore, faded carvings |
| Very hard | 25 | A tomb meant never to be opened |
| Nearly impossible | 30 | The work of a god |

- Each puzzle is set to open by itself with checks earning hints (the default), or to need both a check and the solution, or either one.
- Traps use the SRD trap tables: Setback (save DC 11), Dangerous (13) or Deadly (17) by tier, with damage dice by the character level in the chamber's settings.
- Locked doors and chests use the full lockpicking rules: thieves' tools, wards, Arcane Lock (+10), forcing, Knock, poison needles, Reliable Talent and passive Perception.
- Homebrew is marked in the settings: the doom clock, holding it back, and what a wrong move costs.

## Sound and atmosphere

Every sound is made in the browser with Web Audio, so there are no sound files to license: chimes struck in tune, stones grinding, water trickling through channels, bells, pins clicking home, the bolt drawing back, blades and needles, the alarm bell, footsteps and a quill scratching each line into the chronicle. Between actions the fen breathes: fog banks roll through, will-o'-wisps drift past, frogs call, mud bubbles and a marsh bird cries far off. **Effects** in the top bar holds Lantern light, the atmosphere level (off, subtle, intense), Reduce motion, volume and buttons to try each effect. Effects are short and dim, with no bright flashes; Reduce motion turns them all off, and the player window never plays ambient sounds so a second screen doesn't double them.

## Status

Alpha. All fourteen chamber puzzles, the doom clock, the fen theme, a chamber tutorial, four fen chambers and two demos (The Drowned Shrine and The Alchemist's Vault) are built, along with everything from the lockpicking sim. "5e Dungeon Puzzles" is a working title.

**Waiting to merge:** [PR #3](https://github.com/greencr0w/5e-dungeon-puzzles/pull/3) fixes a server crash from a malformed message, adds cheat-proofing (rate limits, players can only aim at what they've found), its own sign-in cookie so it doesn't sign you out of the other two apps on the same host, makes it installable as an app, adds a shared template library and fixes chamber screens that still said "lock". Those are not in the image yet.

This repository started as a copy of [greencr0w/5e-lockpicking-sim](https://github.com/greencr0w/5e-lockpicking-sim), itself a copy of [greencr0w/sfhs-public](https://github.com/greencr0w/sfhs-public) (Genesis Terminal), which is based on Liam Harland's Starfinder Hacking Simulator. The `dnd5e-dungeon` ruleset builds on the lock sim's `dnd5e-locks`, which still ships for pure lock challenges. The engine in `src/engine` is kept close to that repo so fixes can be ported; its tests still run against the Esper Genesis ruleset, kept as a test fixture in `test/fixtures/`. More build notes are in [docs/HACKING-SIM-README.md](docs/HACKING-SIM-README.md).

## Licence

CC BY-SA 4.0, inherited from the projects above. See [LICENSE](LICENSE). Icons from [game-icons.net](https://game-icons.net) (CC BY 3.0); artists listed in [src/app/icons/CREDITS.txt](src/app/icons/CREDITS.txt).
