# Corner Bistro

A merge-and-cook game for phones. Tap generators for ingredients, merge matching ones into better ones, cook them
and put them together, and serve the customers, one level's worth at a time. There is no countdown, no story, no ads
and nothing to buy. Energy makes ingredients worth thinking about, but there is always a way to get more.

**Play:** https://japlanet.github.io/Corner-Bistro/ (on a phone, add it to the Home Screen; it then works offline)

- **Generators** take one energy for each ingredient. Tap for one, hold for a stream. They lean towards what the
  waiting customers still need, or can be set to give just one kind.
- **Merge** two of the same ingredient for the next step; most lines are seven or eight long. **Split** undoes a
  merge.
- **Cook** by dropping food on a device; it takes under two seconds, and a tap finishes it at once.
- The **prep station** chops, and puts everything together: salads, sandwiches, burgers, and coffees with milk,
  syrup or ice, all in any order. Nothing is combined by hand.
- **One tap adds the rest**: once the first ingredient is in, tapping the device brings in everything else the dish
  needs, from the board and from storage. Orders decide which dish; if they don't, small pictures ask. It never
  takes a finished dish a customer is waiting for. Where a tap would do this the device shows a plus.
- When what is in a device could be a dish already, or the start of a bigger one, it waits and shows a play button,
  unless a customer's order settles it. A tap makes what is there.
- **No dish takes more than four steps**, counting everything cooked or mixed on the way; the tests hold to that.
- **Dough** is made in a bowl: tap two bottles of milk to empty them, merge the bottles into a mixing bowl, and drop
  in flour, milk and an egg. The bowl is used up. Bread, buns and pizza start from dough. Bowls also make pastry and
  cake batter.
- **Cake stands** (level 7) come from merging two bowls. Put the parts of a cheesecake or another fancy cake on one
  in any order; the stand goes out with the cake.
- **Coffee** comes in every mix of size, milk, syrup and ice. How far the beans are merged sets the size; the rest
  goes in at the prep station. `src/game/coffee.ts` lists them for the recipes and the drawings.
- **Juices, smoothies and milkshakes** come from the blender: fruit, vegetables, dairy and something sweet.
- **Orders** never expire and can be swapped for free. While customers are still coming in, the first seat always
  has a quick one, and nobody orders a dish that would take more than about 30 energy with the stalls as they are.
- **Each level has a set number of customers**, 4 at first and 12 later. When the last one is served the doors
  close, and nobody comes in until the player opens up again. The kitchen, puzzles and games stay available
  meanwhile.
- **Levels** bring new dishes every time up to level 60, with 11 generators and 15 devices along the way; after that
  orders continue endlessly.
- A gold dot marks food a waiting order needs as it is; a green tick marks a finished dish.
- **Coins** buy better generators, storage, tables, café looks, and second devices (which can be sold back).
- Nothing can get stuck: binning can be undone, equipment cannot be binned, and food in storage counts for orders.
- Settings has separate sound and music switches, **Check for update**, and **Start over at level 1**. The bistro
  left behind is kept, and can be gone back to.

## Energy

It comes back by itself, one every two minutes up to 50, and anything earned goes on top. Finishing a level, solving a board
puzzle, working out a regular's dish and getting a craving exactly right all give some. So do three quick games,
which deal a new round as often as the player likes: sorting jars (`src/game/games.ts` checks that every deal can be
finished), matching pairs, and picking the ingredients of a dish. None of them has a timer. What the quick games
give is in `games.ts`, and the other amounts are `ENERGY_FOR` and `energyGift` in `energy.ts`; `player.ts` can
simulate careful and careless players (`waste`) to see what a change does.

## Regulars

Serve someone three times and they ask for a dish of their own, showing only its name and picture. The player works
out both steps by experiment in the test kitchen: tries are free, the regular says how close each one was, and hints
are free too. Once solved, the dish joins the menu, and after a few more visits they ask for a second one. The
recipes are in `content.ts` (spoilers).

## Riddle orders

From level 4 a customer sometimes describes a craving in three or four clues instead of naming a dish. The player
picks from the whole menu, makes it, and is paid by how many clues it fits. `src/game/riddles.ts` holds the clues:
contents and cooking methods are read from the recipes; taste, warmth and texture are the words at the end of a
dish's line in `menu.ts`, where a question mark means it could go either way and always counts as fitting.

## Board puzzles

From level 2 every level opens one small puzzle in the recipe book: fixed pieces, no generators, one dish to make,
and its recipe as the prize. Frozen pieces thaw when a match is dropped on them, which reveals hidden pieces beside
them. `tools/make-puzzles.mjs` builds the boards backwards from the dish and keeps ones where careless merging
rarely wins; `src/game/puzzles.ts` has the rules and the solver behind the hints. To change a prize, edit its `P`
line in `menu.ts` and run the tool with that level, for example `node tools/make-puzzles.mjs 12`. Without a level it
only makes boards that are missing, so that half-finished puzzles in saved games stay valid.

## Layout

Same pnpm workspace shape as the other games. The game lives in `artifacts/corner-bistro`.

| Path | What |
| --- | --- |
| `src/App.tsx` | The game screen: taps and drops, what each event looks and sounds like, and which sheet or card is open. |
| `src/components/` | Board (drag and tap), customers, bottom tray, and a file for each kind of sheet: recipes (`HowTo`, `Book`), level cards, regulars, cravings, puzzles, quick games, settings. |
| `src/game/menu.ts` | The menu, one line for each dish: level, equipment, what goes in, name, and how it tastes. `P` marks a puzzle prize. |
| `src/game/content.ts`, `coffee.ts` | Merge lines, generators, devices and regulars' dishes, and the reading of the menu; every coffee and when it arrives. |
| `src/game/engine.ts` | The rules, as pure functions, gathered from: `state` (what a game is), `board` (generating, merging, cooking, storage), `fill` (adding the rest with one tap), `needs` (what orders call for, and hints), `orders`, `energy`, `shop`, `secrets` (the test kitchen) and `kept` (puzzles in the main game). |
| `src/game/riddles.ts` | Cravings: the clues, and writing them about a dish. |
| `src/game/puzzles.ts` | Board puzzles: rules and solver. The boards in `puzzle-data.ts` are written by `tools/make-puzzles.mjs`, not by hand. |
| `src/game/games.ts` | The three quick games that earn energy. |
| `src/game/save.ts`, `slot.ts` | Reading a saved game back safely and bringing older ones up to date; where games are kept on the device. |
| `src/game/*.test.ts` | Checks the recipes for conflicts, plays 4 whole games to level 62 with the simulated player in `player.ts`, and fuzzes the rules. |
| `src/art/` | All pictures, drawn as SVG in code: shapes and flat colours only. Shared parts are in `kit.ts`, later dishes in `foods-*.ts`, coffees in `drinks.ts`, café looks in `looks.ts`. |
| `tools/render-art.mjs` | Paints those drawings with light, shading and texture into `public/art/*.webp`, and stamps `src/art/version.ts` and `public/sw.js`. |
| `src/audio/engine.ts` | All sound, synthesised with Web Audio. |
| `src/update.ts`, `public/sw.js` | Playing offline, and moving to a new version. |

To add a dish: one line in `menu.ts` and one drawing with the same id in `art.ts` or a `foods-*.ts`, then run `node
tools/render-art.mjs` (needs Google Chrome; add `--sheet` for contact sheets in `tools/out`). The tests report
recipes that clash or lead nowhere, and any picture that is missing or not painted yet.

## Running it

```sh
pnpm install
PORT=5177 BASE_PATH=/ pnpm --filter @workspace/corner-bistro run dev
pnpm run build   # typecheck, tests and production build
```

Pushing to `main` deploys to GitHub Pages.
