<img src="public/icon-192.png" width="96" height="96" alt="">

# Smearguru: PokeMMO Breeding Planner (Alpha)

> **Alpha.** The planner is new and still being checked against the game. Plans, rules and prices may be
> wrong in places, so double-check before spending in-game money, and please
> [report anything that looks off](https://github.com/ssmith130/PokeMMOBreeder/issues/new).

Tell it the Pokémon you have and the one you want, and it works out the breeding tree with the fewest
breeds: which parents to pair, what each one holds, which gender to pay for, and what it all costs.

**Use it at [smearguru.org](https://smearguru.org).**

![The planner with the five tabs (Breeding planner, My box, Build center, Catch rate, Encounters) and the Take the tour button: common builds on the left, and on the right a 5-breed plan for an Adamant 6×31 Dratini from the box, its cost by item, and the Eggs tray with the first egg in the Daycare](docs/screenshot.png)

## A quick look

| Start from a build: common builds | Start from a build: competitive sets |
| --- | --- |
| <img src="docs/screens/common-builds.webp" width="400" alt="Eight common builds as cards (Breloom, Smeargle, Typhlosion, Cloyster, Dusknoir, Persian, Meowth, Banette), with Catching Breloom open: Adamant, Poison Heal, Toxic Orb, Atk and Spe 31, False Swipe tagged egg or TM"> | <img src="docs/screens/competitive-sets.webp" width="400" alt="Competitive sets from the PokeMMO StratDex with OU, UU, NU and Doubles filters; Swords Dance Garchomp open with its nature, hidden ability, Leftovers, IVs, EVs and type-coloured moves"> |
| **Events: Christmas raids** | **My box with IV stats** |
| <img src="docs/screens/events.webp" width="400" alt="The Events tab: a Christmas event raids bar, a chip for each raid boss with its stars, and support and weather builds marked with how many raids use them"> | <img src="docs/screens/my-box.webp" width="400" alt="A 60-spot PC box with shiny stars, hidden-ability diamonds and 31 counts; the 3×31 bar of the IV stats chart is picked, so the twelve 3×31 Pokémon are lit up and the rest dimmed; rough worth below"> |

| **Catch rate** | **Encounters** |
| <img src="docs/screens/catch-rate.webp" width="400" alt="The Catch rate tab for a level 30 Gible at 1 HP and asleep: Ultra Ball is the best ball at 70% a throw, and every ball is listed with its chance, how many throws make it 90% sure and the cost of a catch"> | <img src="docs/screens/encounters.webp" width="400" alt="The Encounters tab: PokeMMO's game clock at 9:20 in the morning in Winter, when day and night start in your own time, and Clefairy's wild locations for Winter with the morning column lit up, Mt. Moon's rows opened floor by floor and the game's horde icon on the hordes"> |

![The Build center: one card per species line, best first, each with its goal, breeds, cost, the box Pokémon it uses and nature and ability dropdowns](docs/screens/build-center.webp)


## Features

- **Fewest breeds or lowest cost.** The planner tries the ways your Pokémon can be paired and picks the
  shortest plan, or the cheapest one if you'd rather. A Fewest breeds plan also checks the cheapest plan in the
  background and, when it's at least $1,000 cheaper, says "Lowest cost saves $X with one more breed" with a button
  to switch.
- **Tour and help notes.** A first visit starts a short tour of the site (skip it, or replay it any time with
  "Take the tour" by the theme switch or at the bottom of the page). Every panel has a "?" that explains it, with
  a short looping clip of that part of the site in use: point at it to peek, click to keep it open, click the clip
  to make it bigger. The clips are `public/help/<key>.mp4` (854×480, 60 fps), loaded only when a note opens.
- **Every item spelled out.** Each parent's Power item or Everstone, the gender picks, incense babies, and
  Pokémon worth buying from the GTL when yours can't make the goal on their own.
- **Buy parents to skip breeds.** Under "Buy parents on the GTL", tick which parents the plan may buy: 1×31, 2×31
  or 3×31, each with any nature or with your goal's nature, each with its own price (Dittos follow the "Any nature"
  ticks). Prices start at estimates from late-2026 forum posts (1×31 $3k, 2×31 $8k, 3×31 $35k; see "Prices are
  estimates" below), so check the GTL and type in what you see.
- **Recommended nature.** Picking a species fills in the nature that suits it (`Builds.recommendNatures`: from what
  its line is built for, with Jolly/Timid first for a fast Pokémon, base Speed 80+, and Adamant/Modest for a slow one;
  walls get the nature that raises their better defence). The nature list shows the recommended ones first. A nature
  you picked yourself, or Any nature, stays when you change species.
  Shiny goals never buy parents.
- **A cost you can trust.** Braces, Everstones, gender selection, incense, TMs and held items add up to a
  total, and every price can be changed to match the market.
- **Use cheaper plan.** A tick under Prices and options that plans for the lowest cost with GTL prices that follow
  the market instead of one price for every Pokémon (`opts.market`, `opts.bridges` in `src/planner.js`). A bought
  Pokémon costs the grid price times its cheapest egg group's factor (Field, Water A/B, Bug, Flying and Plant 0.8;
  Humanoid, Chaos and Water C 1; Mineral 1.3; Monster and Fairy 1.5; Dragon 1.75), times the average factor of its
  31s (Spe 1.3, Atk and SpA 1.15, HP 1, Def and SpD 0.85), times 1.4 or 2 when it has to be the rare gender of a 3:1
  or 7:1 line. It can also breed a **bridge**: a male of a 1:1 line that shares the goal's egg group and is in a
  cheaper one too (Rhyhorn for Monster, Ekans or Magikarp for Dragon, Skitty or Hoppip for Fairy), so the 31s come
  from cheap breeders. The factors are estimates from players' posts (2023-2026) and can be edited under "Prices by
  egg group, stat and gender".
- **Same Pokémon, same plan.** Each plan gets a fixed amount of search work (`PLAN_WORK` in `src/page.html`, a few
  seconds on a laptop), not a number of seconds, so a big box gives the same plan on every run and every computer.
  A 40-second clock only stops a search on a very slow device, and the page says when that happened.
  With "Use the Pokémon in my box" on, "Only use Pokémon from my box" plans from the box alone: nothing is bought
  (not even the fallback plan with dashed cards) and the Pokémon rows typed into the planner are left out.
  When plans tie, the one that uses up fewer of your 31s and natures wins (every 31 counts, not only the goal's).
  "Protect my valuable Pokémon" (under Prices and options) goes further: each of your Pokémon counts at half its
  rough GTL worth from the box's worth estimate (about what selling it brings, so buying is never cheaper than
  using your own), and the plan with the lowest cost plus worth used up wins (`opts.protect`, pool items'
  `worth`). It only changes which of your Pokémon a plan uses and how, so a Pokémon that already fits a step
  is still used as is rather than bred again.
  "Use mostly Dittos" (beside it) picks a Ditto partner over a male wherever that takes no more breeds, so there
  are fewer gender picks and your own males stay free (`opts.ditto`); it never adds a breed.
  "Don't use my Pokémon with" (2×31 or more, up to 6×31) keeps your best Pokémon out of every plan, from the box and the list.
  When a search is cut short, "check deeper" runs it again with 4, 16 or 64 times the work (and a longer
  clock, up to 5 minutes) for the same Pokémon and goal; changing anything goes back to the usual search.
  A plan, once made, is locked for its goal, prices and options (kept in this browser, the last 8 goals): changing
  your box or rows shows the same plan again instead of searching, with a note that your Pokémon changed and a
  "Look for a better plan" button (a new search, as deep as the plan's, that only replaces it if it does better).
  If a Pokémon the plan uses is gone or edited, only its spot changes: another Pokémon that fits it, or a small
  plan for just that spot; failing that the whole plan is searched again, as deep as before. Lucky rolls and
  "Mark as obtained" still plan again.
- **Step by step or as a tree.** Tick breeds off as you go, and the planner shows what is ready to breed next.
  The tree pops out full screen.
- **Use a different Pokémon.** The round arrows on a parent from your box or list take it out of the plan: another
  Pokémon that fits takes its spot (lit up), or just that spot is planned again. "Undo" brings the old plan back,
  and "Left out of this plan" lists the Pokémon you swapped out, each with a × to let it back in. Swaps are kept per
  goal (localStorage `pokemmo-breeding-skips`), so changing prices keeps them.
- **Share a plan.** "Copy link" by the Breeding plan heading makes a `smearguru.org/#p=…` link that carries the plan
  itself and the Pokémon in it, so a friend sees the same plan without having your Pokémon. Theirs opens with a
  "Plan from a link" bar and a button to plan it with their own Pokémon instead.
- **Eggs, then hatched.** Each breed has two ticks: **Egg** when you leave the parents at the Daycare (its parents
  leave your box, and the breeds that made them count as hatched) and **Hatched** when the egg hatches. Eggs on the
  way are listed in an "Eggs" tray above the steps, each with its breed number, what it'll hatch as and a Hatched
  button, and breeds that need one say "Waiting on the egg from breed N". Saves from before this (plain Done ticks)
  load as hatched (`state.done` = hatched, `state.eggs` = in the Daycare).
- **Lucky rolls.** An egg bred without an Everstone has a 1 in 25 chance of your nature anyway (no Synchronize in
  breeding). After a plan shows, the planner checks each breed that isn't bred for the nature and, where hatching it
  with your nature by chance would save breeds or money, says so under that step. The plan itself stays the
  guaranteed one. When an egg hatches, "Hatched with a lucky roll?" on it in the Eggs tray (or "Got a lucky roll?"
  on a hatched breed you still have) lets you enter the nature, IVs (and ability) it really hatched with; the rest
  of the plan is redone from the Pokémon you have now (the hatched breeds become "you hatched it" cards, eggs still
  in the Daycare become "your egg, not hatched yet" cards with their own Hatched button, and the Pokémon used to
  breed them stay out). Undo above the plan, or Clear checkmarks, goes back.
- **It hatched!** Ticking Hatched on the last breed opens a little celebration: the egg pops, your new Pokémon hops
  out with its IVs, nature, ability and egg moves, how many breeds and roughly how much it took, and buttons to see it
  in My box or copy it for Discord (with a link so friends can plan their own).
- **Egg moves and TMs.** It plans who has to know each egg move, or lets you teach it with a TM instead.
- **Start from a build.** A folding panel above the goal with three tabs: Common builds, Competitive sets and Events.
  Each build is a card (a stripe in its types' colours, nature and item chips, the IVs it needs); clicking one opens
  its details underneath (nature, ability with the game's hidden ability mark, held item with its icon, IVs, EVs where
  the set gives them, and moves coloured by type) and "Use this build" loads it. A move that has to be bred in is
  tagged "egg move", or "egg or TM" when a TM can teach it instead.
- **Common builds.** Catching Breloom (Toxic Orb) and Smeargle (Safety Goggles or Leftovers), gym re-run Typhlosion
  (Choice Specs), trainer re-run Cloyster (Choice Band, Icicle Spear), fossil farming Dusknoir, Pay Day Persian
  (Silk Scarf), Pickup Meowth and Amulet Coin Banette (Frisk and Thief). They live in `PRESETS` in `src/page.html`.
- **Competitive sets.** Under "Start from a build", a searchable list of PokeMMO PvP sets (OU, UU, NU, Doubles), each
  with its nature, ability (hidden ones marked), the IVs that must be 31 or 0, and the egg moves to breed in. Picking
  one replaces the goal and keeps your Pokémon; the item goes into the costs when the planner knows it. Build
  center cards list the sets for their line and open them in the planner with your box. The sets live in
  `data/presets.json`, taken from the PokeMMO StratDex (mmoshowdown.com) in November 2026: each has a `source`
  link and a `basis`, `set` for a set written there or `usage` for one put together from its PokeMMO usage stats
  where no set is written yet (shown as "from usage", left `"verified": false`).
- **0 IVs.** A goal stat can be 0 as well as 31 (the 0 button under each IV): 0 Spe for Trick Room or Gyro Ball, 0 Atk
  for special attackers. A 0 is planned like a 31 (a parent with it holds the Power item, or both parents have it),
  but it's never bought, so it has to come from your own Pokémon. With exact IV numbers, a goal of 0 means exactly 0.
- **Event builds.** The Events tab holds raid builds for the Christmas event: a chip for each raid boss (its stars,
  phases and the plan people used) and the builds for it, grouped by what they do, with a ⭐ on the ones that work in
  five or more raids. See [Event builds](#event-builds).
- **Saved builds.** Keep several setups, and move them to another device with a code.
- **My box.** A second tab holds the Pokémon from your game in a PC box like PokeMMO's: box icons in a
  10×6 grid of 60 spots like PokeMMO's (6 across on phones, so the icons stay readable), several named boxes (Delete this box asks first, then offers Undo), alphas drawn bigger with a red outline, the game's gold star on shinies, its hidden ability mark on hidden-ability Pokémon, costumed icons with a hanger mark, and eggs drawn as an egg, drag to move. Hover over one to see its IVs, nature, ability and egg moves.
  Sort works like the game's sort menu: pick one or more of Level, Pokédex Number, 31 IV, Total IV, Gender, Egg group,
  Primary type, Catch Date and Name (the first picked decides the order, the next breaks ties, each can be flipped),
  then Sort this box or all of them, with Undo. Catch date is when a Pokémon went into the box on the site; level is
  optional (set in the editor, read off the game's panel or a "Level:" line, 1 for hatched Pokémon).
  The search bar above the box finds Pokémon in all your boxes by species, egg group, move, ability or nature, with
  quick buttons for ♀, ♂, Shiny, Alpha, Hidden ability, Egg moves and a number of 31s; matches stay lit and the rest
  dim, and it jumps to the first box with a match. "Icons Gen 5 | Gen 7" in the box heading switches every Pokémon
  icon on the site between the DS-era icons PokeMMO's box uses by default and the newer Gen 7 ones (Gen 7 unless
  you pick Gen 5; the Gen 5 icons come from a Black/White ROM by `src/build-gen5-icons.py`, their shiny colours are
  an approximation).
  Under the box, IV stats show the average IV total and how many Pokémon have 0×31 up to 6×31, for this box or all
  of them; Copy stats puts that on the clipboard as a few lines of text to paste in Discord. Hovering over a bar
  lights up those Pokémon in the box and dims the rest; clicking (or tapping) it keeps them lit until you click it
  again or press Esc, and the note says how many more are in your other boxes.
  Below that is a rough Pokéyen worth: each Pokémon counts as about what a similar one sells for on the GTL
  (shinies, alphas, hidden abilities, costumes, natures, strong species and 7:1 females each adjust it), labelled an
  estimate, with every value editable under "How this is counted". The defaults come from GTL guides and player
  reports; see [Box worth](#box-worth).
  Under that, "Find buys for my boxes" makes a GTL shopping list for all your boxes (`src/shop.js`): it
  counts, per egg group, the males with a 31 in each stat (any male of a group can father any line of it), lines
  you only have as males (they need a female or a Ditto) and genderless lines with no Ditto 31s, then picks the
  buys that fill the most gaps for their price, mostly alphas (two 31s and the hidden ability, cheap since 2025).
  A male of a two-group species fills both, and sells at the cheaper group's price (Rhyhorn, Field and Monster).
  Cheap, well connected groups (Water A, Field) get a male even before you breed in them. Prices: an editable
  alpha price ($6,000, event alphas 3×) and the planner's Ditto and 2×31 prices, times the "Use cheaper plan" group and stat
  factors. A table shows the males per group and stat, red where there are none and + where a buy fills it.
  `node test/shop.test.js` checks it.
  Tick "Use the Pokémon in my box" and the planner breeds with them; ticking off breeds can take the parents
  out of the box and put the finished Pokémon in (unticking puts them back). The box is kept apart from saved
  builds and moves to another device with its own code. Box size is `BOX_COLS`/`BOX_ROWS` in `src/page.html`.
- **Build center.** A third tab suggests builds you can breed from the Pokémon in your boxes, best first: for each
  species, the hardest goal on a ladder (Atk/SpA and Spe → HP too → 25+ Def and SpD → 4×31 → 5×31 without the unused
  attacking stat, then 6×31 only for Pokémon that attack both ways, like Lucario) that the planner finds a plan for, using only your Pokémon plus braces and Everstones (buying
  parents is left to the planner tab: with buying allowed, every species reached 6×31 by buying dozens of 1×31s). Physical, special or defensive follows how the fully evolved Pokémon is really used (the `USE` table in `src/builds.js`, checked against every set in `data/presets.json`; Ninetales is special and defensive, never physical), else its Gen 5 base stats, with Huge Power and Pure
  Power doubling Attack (so Azumarill and Medicham are physical; Open in planner asks for the ability when a Pokémon
  of that line in your boxes has it).
  One card per species line: when a line is built more than one way (physical, special, defensive) and the ways
  reach different goals, the card has a tab for each. When a Pokémon of the line in your boxes has its hidden
  ability, or a Pokémon that can breed with it knows one of its egg moves, the check also tries the build with that
  ability and with the two egg moves most of your Pokémon know that suit the role (no Flail on a special attacker), and the card starts on the best version that works
  (all of them together if possible). Ability and Egg move dropdowns pick another; the card shows how likely the
  ability is to pass on. Neither Spore nor False Swipe is an egg move in PokeMMO (Shroomish learns Spore by level and False Swipe
  from a TM).
  Each card has a nature dropdown (the recommended natures first, then others that suit the build, the ones in your
  boxes marked). A card shows the scan's answer first and checks its recommended nature in the background (with
  `CHECK_WORK`, then `BIG_WORK`) once it's on screen: it switches to that nature when your boxes can make it, and
  otherwise says so (too big to check, or not possible at that goal). Picking a nature re-checks
  the card. With "Allow buying from the GTL" ticked, when your boxes can't make a card's picks (or the check runs too long), it shows the cheapest plan that
  buys 1×31 to 3×31 parents off the GTL instead (`GTL_FALLBACK` in `src/builds.js`). The first look is a quick check (`QUICK_WORK` per rung, `QUICK_CHECK` for a card's
  picks; a rung that runs out of work doesn't stop the climb), and a card checks its starting nature only once it
  scrolls into view. A card the quick check cut short has "Check deeper" (the status line has one for all of them):
  its line is scanned again with `DEEP_WORK` per rung and its picks get `CHECK_WORK`, then `BIG_WORK`. Deeper
  answers are remembered like the quick ones. "Allow buying from the GTL" (off by default) is what lets a card fall
  back to a plan that buys parents; with it off, cards use only your boxes (`noFallback` in `checkGoal`). It"
  also checks each card with every row of the buy grid allowed (fewest breeds) and shows what that saves in breeds
  and box Pokémon, what it costs extra, and what to buy; "Open with GTL buys in the planner" ticks the whole grid. Each card also says what the next goal up is missing. View by species or by egg group, filter, and Open in planner fills in the goal and turns on
  "Use the Pokémon in my box". Each check gets a fixed amount of planner work (not a time limit; up to four workers at once), so the same box gives the same answer on every computer, though breed counts marked "up to" can come out
  lower in the planner tab. Answers are remembered in the browser (localStorage `pokemmo-breeding-build-center-cache`)
  and only the species whose possible parents changed are checked again; bump `VERSION` in `src/builds.js` when a
  change to the checks should redo them all. Logic in `src/builds.js`.
- **Egg IV odds.** A panel under Prices works like PokeMMO's breeding window: type two parents' IVs (and what each
  holds) and it shows each stat's possible egg IVs with their odds, plus the chance an egg has everything in the
  Want column. PokeMMO copies three IVs from the parents (braced stats count among them) and gives the rest the
  parents' average, rounded down (PokeMMO Wiki, Breeding; matches the game's window), so a stat with no brace is the
  higher parent's IV 25% of the time, the average 50% and the lower 25% (20/60/20 with one brace, 12.5/75/12.5 with
  two). Shiny parents use the wiki's shiny rule. "Egg odds" under each breed of a plan fills it in from that breed.
  Logic: `Planner.eggOdds` in `src/planner.js`.
- **25+ is good enough.** A tick by the goal's IVs turns its 31s into 25s (in exact numbers). An egg never comes out
  below the lower parent, so two parents with 25+ pass 25+ on without a brace, and plans need fewer braces.
- **Links you can paste.** The tab is in the address (`#planner`, `#box`, `#builds`, `#catch`, `#encounters`; old `#dex` links still work), so a link can open a tab and
  Back moves between tabs. "Copy link for this setup" (under Saved builds) and "Copy link" under the box make a link
  with the code after the # (`smearguru.org/#b=PMB2…` for a build, `#x=PMBX2…` for a box). A build link opens the
  build in the planner (Save keeps it, Undo goes back); a box link offers to add the box, with its name, as a new
  box. The code then leaves the address so a reload doesn't open it again. Links made on claude.ai point to the
  address in site-url.txt. A link to one full box is about 600 characters, well under Discord's 2,000.
- **Backup file.** "Download a backup" (at the bottom of every tab, and under "Fill or move your box") saves your
  boxes, saved builds, the planner's current setup and your settings (theme, sort, Build center view) as one
  `smearguru-backup-<date>.json` file. "Load a backup" asks first, then replaces what's in this browser, with Undo
  right after. Nothing goes to a server, so it works on GitHub Pages.
- **Move everything to another device.** "Move to another device" (bottom of every tab, and under "Fill or move
  your box") opens one dialog: "Copy all my data" gives one code (`PMBA2…`) with everything the backup file has,
  to paste on the phone; "Copy as a link" makes `smearguru.org/#a=PMBA2…`, which opens the site and offers to load
  it. Loading asks first and has Undo, like a backup. The code packs the boxes and builds like box and build codes
  plus a little JSON (which breed each hatched Pokémon came from, build ids, settings), so it's about box code
  size plus a few hundred characters for builds. Pasting it into the build or box import fields works too.
- **Short codes.** Build and box codes (PMB2 / PMBX2) pack each Pokémon into a few bytes rather than JSON, so a
  code for one box (about 800 characters) fits in a Discord message, which tops out at 2,000. The copy message
  says when a code is too long and Discord will send it as a file. Older PMB1 / PMBX1 codes still import, and a
  code can be pasted with the rest of the Discord message around it. Natures are stored as their place in
  `NATURES` and species as dex numbers, so that list must not be reordered.
- **Load the game's export file.** PokeMMO can save every Pokémon you own to a file (Settings › Utilities ›
  Dump Moddable Resources, tick only "Possessed Pokémon"; it lands in `PokeMMO/dump/resources/dump.zip`). Load that
  zip (or the `data/monsters.json` inside it) under Import from PokeMMO, or drop it on the panel, and every box
  comes in with exact IVs, nature, ability, gender, level, moves, nickname, alpha, shiny, costume, eggs and spot.
  A list of the game's boxes (with a small map of each) lets you untick boxes to leave out and tick "Don't use for
  breeding" on others. They either replace your boxes by number (game box 1 into your box 1; your box names stay,
  and a Pokémon seen before by the game's own number keeps its "Don't use" tick and nickname) or go in as new
  boxes. You pick your trainer name from the OTs found, and those Pokémon get "Caught OT". The party can come in
  as a box called Party. The zip is read in the browser with `DecompressionStream`; nothing is uploaded. Undo puts
  your boxes back.
- **Don't use for breeding.** A tick on a box (under the box) or on one Pokémon (in its editor) keeps it out of
  the planner and the Build center, so a shiny, PvP or trade box can sit in My box without being bred from. They
  show faded (a crossed circle on single Pokémon), still count in IV stats and box worth, and the ticks travel in
  box codes, backups and "Move to another device".
- **Import from PokeMMO.** Fill the box without typing: share the PokeMMO window with the page, open your PC
  and go through the box a row at a time from its top-left spot. Each Pokémon is read off the box's side panel as
  the cursor reaches it (species, level, gender, IVs, nature, ability, egg moves) and lands in the same spot of
  the box on show if that box is empty (keeping any name you gave it), or else of a new box, after a check-over
  list. It also reads the game's name for the box (and names the new box after it), alphas, shinies, costumes and
  eggs, and follows the cursor even while the game pulses it dim. Use the arrow keys rather than the mouse.
  Pokémon can also be pasted as text in the Showdown / PokePaste format (as in Showdown, an IV left out is a 31; `? Atk`
  marks an unknown one). Rescan a box later to pick up what changed in the game. See [Importing from PokeMMO](#importing-from-pokemmo).
- **The game's own icons.** Braces, Everstone and incenses are drawn with the Black/White item icons PokeMMO shows,
  and hidden abilities with the game's small diamond from its box. The icons are snapped to whole screen pixels at
  any zoom or Windows scaling, so they stay crisp, and get a thin light rim in the dark theme. Held items on builds
  use the item sprites from PokeAPI.
- **Catch rate.** A fourth tab works out the odds that one ball catches a wild Pokémon or an alpha in PokeMMO:
  pick the Pokémon, its level, HP and status, and what the fight is like (turn, night or cave, surfing, fishing, Repeat
  Ball streak, turns asleep), and it ranks every ball by its chance and by what a catch costs, and lists the best ball
  for each turn of the fight with the odds of having caught it by then. Catch rates are the PokeMMO wiki's own data
  (starter evolutions 30 and 15, the Beldum line 25/20/15, the roaming legendaries 5, every alpha 10 and the level 100
  alpha Tyranitar 3). See [Catch rate](#catch-rate).
- **Encounters.** A fifth tab (Wild on phones) shows where each Pokémon lives in the wild the way the game's Pokédex
  does (Wild Locations): kind of encounter, region, area, levels and the chance in the morning, day and night, for each season,
  with the time of day it is now lit up. It also shows PokeMMO's game clock (4x real time on UTC, so a game day is
  6 real hours), when morning, day and night start in your own time, the season and when it changes, and "Out to
  shiny hunt": every Pokémon in hordes (or any wild encounter) for the current season and a time of day, by region
  or filtered by Pokémon or place; a card opens that Pokémon's locations. Its catch rate links to the Catch rate tab.
  **By place** turns it round: pick any route, cave, water or other area (or press an area in a Pokémon's table) to
  see every Pokémon there, with the area's floors or parts listed. A tick shows horde chances out of 100% (the game
  counts them out of every encounter, where a spot's hordes add up to 5%).
  Caves and other areas with floors or parts are one row like in the game; a row's "3 floors" button (or the Show
  each floor tick) lists each floor with its own levels and chances, and By place can show a single floor.
  Hordes of 3 and 5 carry the game's own horde icons. Altering Cave, which the server fills at random every game day,
  says so and counts down to its next change instead of listing Pokémon that can't be known.
  **More filters** under Out to shiny hunt narrow the list by how you meet it (grass, caves, surfing, any rod or one
  rod, Headbutt, Rock Smash, Honey Trees…), horde size (only 3s or only 5s), the EVs it gives (most first, for EV
  training), egg group, ability (Synchronize leads; hidden ones marked) or what it can hold in the wild. Every card
  shows its EV yield. Every Pokémon carries its **Shiny Wars 2026 tier** (T0 50 points a shiny … T7 3 points, from
  the event's tier chart; a whole evolution line shares one, legendaries are untiered), and the hunt list can **sort
  by tier**, best first, or by best chance. **+ Add to box** (or the + by a Pokémon in By place) starts a My box spot for one you caught.
- **Where to catch it.** A Pokémon the plan buys on the GTL, and a Build center card that is short of parents, link
  to "Where to catch …" on the Encounters tab (its own species, or the first of its line you can meet in the wild).
- **Works anywhere.** Phone-friendly, light and dark themes, and it can be added to your home screen like
  an app. Nothing to sign up for, and what you enter stays in your browser.

## The breeding rules it follows

- A Power item guarantees the holder's IV in its stat, and a stat both parents share at 31 always carries
  over. Other IVs are averaged, so the planner doesn't count on them.
- An Everstone passes the holder's nature and takes its item slot. Both parents are used up.
- The egg is the mother's species, or the non-Ditto parent's. The ability comes from that parent by chance
  (80%, or about 60% for a hidden ability). A hidden ability also passes from a father of the egg's own
  line, since PokeMMO checks species for it, and from either of two genderless parents of one line (alpha Magneton
  with Magnemite, seen in game); any other ability only passes from a male or genderless parent with Ditto. Egg moves
  pass from either parent, as long as the egg's species can learn them.
- Incense babies (Azurill, Wynaut, Munchlax, Mime Jr., Bonsly, Budew, Chingling, Happiny, Mantyke) only
  hatch when a parent holds their incense, which takes that parent's item slot. Otherwise the egg is the
  next stage, such as Marill.
- Genderless Pokémon (Beldum, Magnemite, Bronzor and others) breed with Ditto or with any Pokémon of their own
  line (Beldum with Metang), and Ditto can't be bred. One-gender species breed with Ditto, or with a partner
  from their egg group (Miltank with Tauros).
- Nidoran and Volbeat/Illumise eggs hatch as either species, decided by the egg's gender. When the Pokémon
  you want only comes in one gender (Vespiquen, Gallade, Nidoking), its final egg gets that gender picked.
- Gender selection costs $5k for the common gender (or either gender of a 1:1 species), and $9k or $21k for
  the rare gender of a 3:1 or 7:1 species.
- An egg is only alpha when both parents are alpha (with Ditto, an alpha Ditto). Tick Alpha on the goal and the plan uses only your alphas and buys nothing; with a normal goal an alpha can still be a parent. Alpha parents and eggs get the game's red claw mark on plan cards.
- Manaphy and Phione aren't in PokeMMO, and the Torchic line has no Speed Boost there, so the species list
  leaves them out (see `src/extract-species.js`).
- A shiny can only breed with another shiny (a shiny Ditto counts), and two shinies always make a shiny egg
  (PokeMMO Wiki). So a plan is all shiny or all normal: tick Shiny on the goal and it breeds only from your
  shinies, with buying off; leave it off and your shinies are left out, so none get used up. Shiny breeds also
  pass IVs a little better than normal ones, which the planner doesn't count on.
- OT shinies: a shiny egg keeps your Original Trainer only when it's the same species as a shiny you caught
  yourself (PokeMMO Wiki, Breeding: Maintaining Original Trainer). An OT female can breed with any shiny father,
  even a bought one; an OT male needs a shiny mother of his own species or a shiny Ditto. Tick "Caught OT" on the
  shinies you caught, and "Keep my OT" under a shiny goal: every breed then has one of them (or the egg bred from
  one) as a parent of the goal's line. The planner counts a whole evolution line as one species, which the wiki
  doesn't settle.
- Costumes (Royal Charmander line from Shiny Wars 2026; Ninja Meowth, Vampire Sneasel, Pirate Gible and Pharaoh
  Riolu lines from Halloween 2026) pass to an egg of the costumed parent's own line: from the mother, the
  non-Ditto parent, or a father of the same line. Two different costumes can't breed together. It passes on
  every breed (players in game, 2026-11-20; no wiki gives odds). A costume goal breeds from your Pokémon in that costume (no
  buying for that side); otherwise costumed Pokémon are left out, and the Build center ignores them. The box
  shows a costumed Pokémon with the game's costumed icon and a hanger mark (PokeMMO Wiki, Costume Pokémon and
  Breeding). `data/costume-icons.png` is made by `src/build-costume-icons.py` from the PokeMMO client's costume
  layers and the species' DS icons; add a row there and to `COSTUME_ICONS` in `src/page.html` for new costumes.
  The screen import sees a costume on its own: PokeMMO's box icons are those DS icons with the costume layer on
  top, so the spot under the cursor is matched against the plain and costumed icon (`data/costume-reader.png`,
  made by the same script with a fourth argument). The game's shiny icon colours aren't in its files, so for a
  shiny only the icon's shape and the costume's own colours are compared.

Covers all 649 Pokémon from Generations 1 to 5, as in PokeMMO.

## Run it yourself

The site is a single static page with no server code. To build and open it:

```sh
python3 build.py                        # writes dist/index.html, needs only Python 3
python3 -m http.server 8000 -d dist     # then open http://localhost:8000
```

On Windows you can double-click `start-localhost.bat` instead, which serves the site at
http://localhost:8000 using PowerShell. Opening `dist/index.html` straight from disk works too.

Every push to `main` builds the site and publishes it to GitHub Pages
(`.github/workflows/pages.yml`). To host it somewhere else or on your own domain, see
[docs/hosting.md](docs/hosting.md).

## How it's put together

| Path | What it is |
| --- | --- |
| `src/page.html` | The page: layout, styles and UI code. |
| `src/planner.js` | The breeding search. Also runs in Node: `require('./src/planner.js')`. |
| `src/builds.js` | The Build center's goal ladders and suggestions, which call the planner. Also runs in Node. |
| `test/planner.test.js` | Checks for the breeding search (`node test/planner.test.js`). |
| `src/catch.js` | The Catch rate tab's maths: the catch formula, every ball's rule and the best ball each turn. Also runs in Node. |
| `data/catch.json` | PokeMMO's catch rates (from the wiki), weights, alpha catch rates and which lines have alphas. See [Catch rate](#catch-rate). |
| `test/catch.test.js` | Checks for the catch maths (`node test/catch.test.js`). |
| `src/dex.js` | The Encounters tab's game clock, season and wild location lookups. Also runs in Node. |
| `data/dex.json` | Wild locations by dex number, plus each wild Pokémon's EV yield and held items (`info`) and every Pokémon's Shiny Wars tier (`tiers`), made by `python3 src/extract-dex.py <monster.json> data/shiny-wars-2026.json` from [PokeMMO Hub](https://github.com/PokeMMO-Tools/pokemmo-hub)'s `src/data/pokemmo/monster.json`, folded into one row per area like the game's Pokédex. |
| `data/shiny-wars-2026.json` | The PokeMMO Shiny Wars 2026 tier chart as the forum post lists it (one Pokémon per line, tiers 0-7, points per tier). `src/extract-dex.py` spreads each tier over the whole evolution line into `data/dex.json`. Update it when a new Shiny Wars posts its chart. |
| `data/horde-icons.png` | PokeMMO's own horde icons (3 and 5 Pokémon in a cluster) for the Encounters tab, cut from the client's `data/sprites/atlas/main.png` (`horde_3x` and `horde_5x` in `main.atlas`); `src/items.py` turns them into `#horde-3` and `#horde-5` symbols. |
| `test/dex.test.js` | Checks for the clock, the seasons and that Clefairy's rows match the game (`node test/dex.test.js`). |
| `docs/screenshot.png`, `docs/screens/` | The screenshots in this README (taken from a local build in the dark theme). |
| `public/help/` | The short clips the "?" help notes play, one per note (`<key>.mp4`, the key is the button's `data-help`). Recorded from a local build with Playwright frame by frame; record them again when the part of the site they show changes. |
| `data/presets.json` | The competitive sets, one per line, for editing by hand. Each set has its StratDex `source` and `basis`; `"verified": true` only for written StratDex sets. |
| `test/presets.test.js` | Checks every competitive set against the species data (`node test/presets.test.js`). |
| `data/events.json` | Seasonal event raid builds (Christmas), one per line: the event's text, its raid bosses and the builds for them. See [Event builds](#event-builds). |
| `test/events.test.js` | Checks the event builds against the species data (`node test/events.test.js`). |
| `test/builds.test.js`, `test/builds-bench.js` | Checks for the Build center, and a timing run on a made-up box (`node test/builds-bench.js 300`). |
| `data/species.json` | Every species' types (Gen 5, so no Fairy), egg groups, gender ratio, abilities, egg moves and base stats. PokeMMO uses today's abilities and base stats (Gen 6 and 7 changes included), with its own names for two abilities (Reactive Gas for Neutralizing Gas, Snow Plow for Slush Rush); all of it was checked against the PokeMMO Wiki's species pages on 2026-11-30. Egg moves are PokeMMO's own (see the next row); Shedinja is marked as unable to breed and Nidorina/Nidoqueen as able to, as in PokeMMO; Snover and Abomasnow have PokeMMO's extra ability Hail Warning. |
| `data/egg-moves-pokemmo.json` | PokeMMO's egg moves per line, copied from MMOBreeder's egg move page (taken from the game client) on 2026-11-24. PokeMMO teaches many main-game egg moves with tutors, so these lists are about a third as long. `src/extract-species.js` uses it. |
| `data/tms.json` | Which species can learn each TM the page offers, matched to the PokeMMO Wiki's TM lists (2026-11-30). |
| `data/learners.json` | Which species learn each egg move by level-up, TM or tutor, for the egg move finder. |
| `data/box-icons.png` | Box icons for all 649 species, 25 per row in dex order. |
| `data/logo.png` | The Smearguru logo, painted onto Smeargle's box icon by `src/build-logo.py`. |
| `data/costume-reader.png` | Plain and costumed icons the screen import compares box spots with to see a costume. |
| `data/unknown-icon.png` | The "?" icon shown for an unknown or empty species (the sheet's own "?" at the end is no longer used). |
| `data/item-icons.png`, `data/item-icons.json` | Held item icons for builds (Choice Band, Leftovers, Toxic Orb…), every item a preset or event set names. `src/build-item-icons.py` takes the Gen 1-5 ones from the Black/White ROM like the breeding items, and later items from PokeAPI. Rerun it with the ROM after adding a set with a new item. |
| `data/ball-icons.png` | PokeMMO's own icons for the 24 balls on the Catch rate tab, made by `src/build-ball-icons.py` from the Black/White ROM (`python3 src/build-ball-icons.py <rom.nds>`); `src/items.py` turns them into `#ball-<key>` symbols. |
| `data/move-types.json` | Each move's type, for the type-coloured move tags on build cards (from Pokémon Showdown). |
| `data/costume-icons.png` | Costumed box icons, made by `src/build-costume-icons.py` (see the costume rule above). |
| `data/breeding-items.png` | PokeMMO's brace, Everstone and incense icons (the Black/White item icons the game shows), taken from a ROM by `src/build-breeding-icons.py`. That script also prints the game's hidden ability mark used for `HA_ICON` in `src/page.html`. |
| `src/items.py` | Puts the breeding item icons into the page, one SVG symbol per icon. |
| `public/` | App icons, favicons, the link-preview image and the web app manifest (redrawn by `src/build-icons.py`), and the page's fonts (`public/fonts`, under the SIL Open Font License). |
| `build.py` | Puts it all into `dist/`, along with `404.html`, `robots.txt` and `sitemap.xml`. Also writes `build/artifact.html`, a version for claude.ai. |
| `site-url.txt` | The site's address, used for link previews and the sitemap. |
| `goatcounter.txt` | Optional GoatCounter site code for visitor counts; off while it's empty. |
| `src/extract-species.js`, `src/extract-stats.js`, `src/extract-tms.js`, `src/extract-learners.js`, `src/build-sprites.py` | Regenerate the data from Pokémon Showdown and PokeAPI (run `extract-stats.js` after `extract-species.js`, which leaves the base stats out). |

The scripts that redraw images need Pillow; everything else needs only Python 3's standard library.

## Event builds

Seasonal raid builds live in `data/events.json` (Christmas for now) and show as their own group under
"Start from a build": a chip for each raid boss (its phases and the plan people used), and the builds used
in it. Loading one works like a competitive set: the goal is replaced and your Pokémon stay.

- **Hide it after the event:** set `"on": false` in `event`, then rebuild.
- **Next event:** replace `event` (label, dates text, rules, sources), `raids` and `sets`. Sets are written
  like the competitive sets plus `raids` (the raid keys they're used in); give keys the event's prefix (`xmas-`).
- `node test/events.test.js` checks every build against the species data and every raid key.
- The Christmas builds come from the 2024 and 2025 raid guides and are unverified until checked in game.

## Importing from PokeMMO

The import reads the screen, not the game. The page asks the browser to share a window (as for a video call),
finds the PC box's side panel by its labels (Stats, Nature, Ability, Markings), and watches for the blue box
cursor. Each time the cursor settles on a new spot, a copy of the panel is read with
[Tesseract.js](https://github.com/naptha/tesseract.js) (open-source text recognition, about 4 MB, loaded from
jsDelivr the first time and run in the browser), and the text is matched against the site's species, natures,
abilities and egg moves. The spot comes from where the cursor was, so the direction you go doesn't matter and a
spot visited twice is just read again. The party column is left out. While the cursor moves, the game pulses it between a bright blue, rgb(0,190,253),
and a dimmer rgb(66,168,204), so the reader tells it by its hue rather than its brightness (going by brightness lost
it in about half the frames of a recorded run, and a spot it only stopped on while dim was never read).

The game's name for the box ("B1", "SHITTOS"), centred above the box tabs, is read too: when the reader starts and
whenever it changes. A new box made from the import is named after it (the name can still be changed before adding),
the review says when you already have a box of that name (Rescan updates it instead), and warns when the reads came
from more than one game box or, on a Rescan, from a game box with another name. Text recognition takes a 1 for an l
now and then, so in a name that's capitals and digits apart from that, an l or | reads as 1 ("Bl" becomes "B1").

The page asks you to start on the box's top-left spot and go a row at a time: → along the top row, ↓ at its
end, ← back along the next row, and so on down the box, waiting for each Pokémon to show up on the page's map
before moving on. In PokeMMO, → at the end of a row goes to the party column rather than the next row (Sean
checked), so the snake never takes it there; a stray trip into the party column is ignored. Holding a key down isn't recommended: the game's key repeat outruns the screen share and
Pokémon get skipped (in Chrome and Edge every frame of the shared window is looked at as it arrives; other
browsers check about 40 times a second). The page tells filled spots from empty ones by their sprites and level
numbers, marks the cursor's spot on its map, and outlines in red any Pokémon the cursor went past without a
read: in each row, any between the spots the cursor was seen on. Move the cursor back onto those to read them.

To fix a box after the game's box has changed (a Pokémon swapped, moved, released or put in), press **Rescan**
under the box, or "Rescan <box name>" in the import panel. Move the cursor onto just the spots that changed, or
go through the whole box; spots the cursor doesn't go to are left alone. When done, the page lists what changed
before touching anything: a different Pokémon in a spot replaces the old one, a Pokémon found in another spot of
the same box is moved there (keeping its nickname and egg moves from the site), and a spot that's now empty in the
game, with the cursor gone over it, is emptied. Untick any change that looks wrong, apply, and Undo puts it all back.

Screen capture can catch the game half-way through redrawing the side panel, and a copy that mixes two Pokémon reads
wrong. So each spot is read as soon as its panel changes, and that read only counts as sure once two looks at least
50 ms apart see the same panel (if it changed in between, it's read again); a spot the cursor merely passed over keeps
its first read, marked as glimpsed, and a glimpse never replaces a sure read. On a Rescan, a glimpsed spot that seems to
hold a different Pokémon is listed unticked, and a Pokémon that matches the box in everything but one IV is taken as the
same one (most likely a misread) with an unticked line offering the new number, in case the box is the one that's wrong.
Once the panel has held steady with the cursor on a spot, a panel change while the cursor stays put is ignored: it's
most likely the mouse pointer resting on another Pokémon. Clicking spots with the mouse didn't work well in Sean's tests
(2026-11-21), so the steps and tips say to use the arrow keys.

Nothing is saved or uploaded. Copies of the side panel stay in the browser's memory and are dropped when the
player reads again or closes the page; "Save what was read" downloads them as a file for a bug report, and only
when pressed. Reading text off the screen isn't perfect, so the check-over list matters, and interface mods,
themes and texture packs can make it less reliable.

It never touches PokeMMO: no mod, nothing read from the game's memory or network traffic, and no key presses
sent to it. The player moves the cursor by hand. PokeMMO's Code of Conduct bans client modification, packet
interception and anything that automates input, so the import is built to stay clear of all three; don't pair
it with a macro or auto-clicker to step through the box.

It is tuned to the default interface theme. Alphas are picked up from the red mark in the panel's corner, and shinies from the gold star in the same corner.
Eggs are read too: the panel's title says what one hatches as ("Lv. ??? Togepi Egg") and its moves show, while
Stats, IVs, nature and ability show ??? until it hatches. An egg goes in the box as that species with the egg flag
(drawn as an egg with the species small in the corner, "Egg: Yes" in text, a trailing list in box codes); the
planner, Build center, IV stats and box worth leave eggs out until the flag is unticked in the box editor or a
Rescan reads the hatched Pokémon in its spot.

## Box worth

The My box worth estimate (`monWorth` in `src/page.html`) uses these defaults, recalibrated 2026-12-03 (see
"Prices are estimates" below). Each value can be changed under "How this is counted".

| What | Value (before 2026-12-03) | Where it comes from |
| --- | --- | --- |
| 0×31 | $500, $2k good nature (was $1k, $3k) | Random Magikarp sell for ~600-1,300 ([GTL guide, forums 2026](https://forums.pokemmo.com/index.php?/topic/199224-pokemmo-ultimate-master-gtl-guide/)) |
| 1-3×31 | the planner's buy prices: $3k / $8k / $35k, natured $5k / $15k / $60k, Ditto $4k / $10k / $40k (were $5k / $20k / $80k, $8k / $40k / $160k, $6k / $25k / $100k) | below |
| 4×31 | $60k, $120k good nature (was $150k, $300k) | a 4×31 male can turn up for ~80k ([forum, May 2026](https://forums.pokemmo.com/index.php?/topic/197806-how-do-people-breed-5x316x31-pok%C3%A9mon-cheaply/)) |
| 5×31 | $200k, $400k good nature (was $400k, $900k) | 5×31 male breeder ~400k (same thread); 5×31 alphas about one gym run, ~400k (forum, Jul 2026) |
| 6×31 | $400k, $800k good nature (was $700k, $1.5M) | ~885k to breed without a nature ([PikaMMO breeding tool](https://www.pikammo.fr/Pokemmo/en/tools/breeding)); egg-shiny hunters sell 5-6×31 leftovers at a loss |
| Strong / weak species | ×1.5 / ×0.6 on 4-6×31 | line's best base stat total 580+ / under 450 |
| Female of a 7:1 species | ×1.5 | females pass the species on and are scarce in starter lines |
| Hidden ability | +50%, at least +$10k (was $20k); not added on alphas, which all have it | HA Pokémon 50k-500k (PikaMMO) |
| Shiny | +$2M | 200k to 10M+ (PikaMMO); common horde shinies 2-8M (April 2026) |
| Alpha you can catch now (swarm list) | +$2k (was +$15k for every alpha) | a caught alpha is a cheap 2×31 + HA: unwanted alphas sell for $5-8k, and "alphas set the floor price for 2x31s" ([forum, Feb 2026](https://forums.pokemmo.com/index.php?/topic/196329-regarding-scrpy-mirroring-and-the-economy/)) |
| Event alpha | +$10k | a guess: fewer on the GTL |
| Starter, Suicune or Articuno alpha | +$15M | alpha Charizard / Venusaur / Blastoise listed at 17-19M ([forum, Oct 2026](https://forums.pokemmo.com/index.php?/topic/201238-selling-alpha-charizard-alpha-venusaur-alpha-blastoise-alpha-snorlax-many-particles-comp-bred/)) |
| Other alpha you can't catch now | +$5M | alpha Snorlax listed at 8M (same post) |
| Costume | +$400k (was $250k) | costume Garchomp 500-800k ([forum, Nov 2026](https://forums.pokemmo.com/index.php?/topic/201472/)) |
| Egg move, 0 Atk/Spe | +$5k each (was $10k) | a guess |

Not counted: secret shinies.

## Prices are estimates

Nobody publishes PokeMMO Pokémon sale prices (the price trackers cover items only), so every Pokémon price on the
site, in the box worth, the GTL shopping list and the planner's "Buy parents on the GTL" grid, is an estimate from
players' posts. The site says so next to each one and asks people to check the GTL. The December 2026 values
follow these late-2026 reports: breeders sell low since alphas and alt accounts flooded the GTL ("low prices for
breeders, both Alphas and common", [forum, Nov 2026](https://forums.pokemmo.com/index.php?/topic/201975-a-possible-solution-to-the-problem-of-low-prices-for-breeders/));
Dittos were seen under 4k (Nov 2026) and sell by the box of 60 for 250-300k (Feb and May 2026); "Dittos set the floor
price for 1x31s" and alphas the floor for 2×31s (Feb 2026); a 1×31 Field breeder was ~2k as far back as 2023.
The GTL shopping list's alpha price is $6,000 (was $8,000) and event alphas count 3× (was 1.15×). Saves still
holding an old default price get the new one; prices someone typed in stay.

## Catch rate

PokeMMO uses the Gen 3/4 catch formula with no critical captures and no rounding (Xanarchy on the PokeMMO forums,
February 2025), so one ball catches with X ÷ 255, where X = (3 × max HP − 2 × HP) ÷ (3 × max HP) × catch rate ×
ball × status, and always once X reaches 255. Sleep and freeze are ×2; paralysis, burn and poison ×1.5.

- **Catch rates** (`data/catch.json`, `rate` by dex number) are the PokeMMO wiki's
  [Module:CatchRateData](https://pokemmo.shoutwiki.com/wiki/Module:CatchRateData), copied on 2026-11-24. It matches
  the main games except where PokeMMO changed them, as staff confirmed on the forums: starter middle stages 30 and
  final stages 15, the Beldum line 25/20/15, and the roaming Articuno, Zapdos, Moltres, Raikou, Entei and Suicune 5.
  Species the wiki leaves out (`outside`: legendaries you can't meet in the wild) use the main games' number from
  [CatchCalc](https://c4vv.github.io/CatchCalc/), which also gives the weights (hectograms) for the Heavy Ball.
- **Alphas** are 10 whatever the species (`alphaRate`), the level 100 alpha Tyranitar 3, and the raid alphas Articuno
  and Suicune 0 (no ball works). `alphas` lists which lines appear in the daily alpha swarms, in events or only as
  limited prizes, from the wiki's [Module:Alpha](https://pokemmo.shoutwiki.com/wiki/Module:Alpha).
- **Balls** are in `src/catch.js` (`BALLS`, with the wiki's shop prices). Each is marked `wiki`, `player` (Repeat
  Ball: +0.1 a catch up to ×2.5 at 15; Dream Ball: ×1.5, ×2.5, then ×4 by the third turn asleep) or `guess` (Fast,
  Heavy and Level Ball, which the wiki only describes loosely). The guessed balls are left out of the best ball
  unless you tick them in.
- `node test/catch.test.js` checks the formula against the forum's worked example, the wiki's numbers and the ball rules.

## Credits

Species, move and TM data come from [Pokémon Showdown](https://github.com/smogon/pokemon-showdown), and the
box icons, including the Smeargle icon the Smearguru logo is painted on, from
[PokeAPI/sprites](https://github.com/PokeAPI/sprites). The fonts are Chakra Petch and IBM Plex, served from
this site under the SIL Open Font License. Gender selection, brace and incense prices come from the
[PokeMMO wiki](https://pokemmo.shoutwiki.com/), the Everstone price from the GTL in December 2026, the Ditto prices and the egg group and stat factors
from players' posts on the PokeMMO forums (2023-2026); the other
prices are estimates you can edit. The rules were checked against PokeMMO sources in November 2026.
Wild locations, EV yields and held items on the Encounters tab come from [PokeMMO Hub](https://github.com/PokeMMO-Tools/pokemmo-hub)'s copy of the
PokeMMO client data (December 2026); the Shiny Wars tiers from the [PokeMMO Shiny Wars 2026](https://forums.pokemmo.com/index.php?/topic/198507-pokemmo-shiny-wars-2026/) post; the clock and season rules from [PikaMMO](https://www.pikammo.fr/Pokemmo/en/tools/heure).

Pokémon and its sprites are © Nintendo, Game Freak and The Pokémon Company. This is an unofficial fan
tool, not affiliated with PokeMMO.
