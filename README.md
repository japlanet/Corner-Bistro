# Corner Bistro

A merge-and-cook game for phones. Tap generators for ingredients, merge matching ones into better ones,
combine and cook them, and serve the customers. There is no energy, no cooldown, no timer, no story, no ads
and nothing to buy.

**Play:** https://japlanet.github.io/Corner-Bistro/ (on a phone, add it to the Home Screen; it then works offline)

- **Generators** are free and unlimited. Tap for one ingredient, hold for a stream. They lean towards what the
  waiting customers still need, or can be set to give just one kind.
- **Merge** two of the same ingredient for the next step. **Split** undoes a merge, or takes apart
  food put together by hand.
- **Combine** two foods by dropping one on the other. **Cook** by dropping food on a device; it takes under two
  seconds, and a tap finishes it at once.
- **Dough** is made in a bowl: tap two bottles of milk to empty them, merge the bottles into a mixing bowl, and drop in flour, milk
  and an egg. The bowl is used up. Bread, cakes, pastry and pizza start from dough.
- **Cake stands** (level 6) come from merging two bowls. Put the parts of a cheesecake or another fancy cake on one in
  any order; the stand goes out with the cake.
- **Coffee** comes in every mix of size, milk, syrup and ice. Espressos merge into doubles and doubles into XLs; a tin of
  decaf brews decaf; the rest goes in in any order. `src/game/coffee.ts` lists them for the recipes and the drawings.
- **Staged dishes**: cook each part, then put the parts on the chef's counter in any order.
- **Orders** never expire and can be swapped for free. The first seat always has a quick one.
- **Levels** bring new dishes every time up to level 60, with 11 generators and 17 devices along the way; after that
  orders continue endlessly.
- A gold dot marks food a waiting order needs as it is; a green tick marks a finished dish.
- **Coins** buy better generators, storage, tables, café looks, and second devices (which can be sold back).
- Nothing can get stuck: binning can be undone, equipment cannot be binned, and food in storage counts for orders.
- Settings has separate sound and music switches, **Check for update**, and a hold-for-two-seconds start over.

## Regulars

Serve someone three times and they ask for a dish of their own, showing only its name and picture. The player works
out both steps by experiment in the test kitchen: tries are free, the regular says how close each one was, and hints
are free too. Once solved, the dish joins the menu, and after a few more visits they ask for a second one. The recipes are at the bottom of the dish list in `content.ts`
(spoilers).

## Riddle orders

From level 4 a customer sometimes describes a craving in three or four clues instead of naming a dish. The player picks
from the whole menu, makes it, and is paid by how many clues it fits. `src/game/riddles.ts` holds the clues:
contents and cooking methods are read from the recipes; taste, warmth and texture are lists, where a dish that
could go either way always counts as fitting. When adding a dish, give it a line in `FEEL`; the tests fail if it is missing.

## Board puzzles

From level 2 every level opens one small puzzle in the recipe book: fixed pieces, no generators, one dish to make,
and its recipe as the prize. Frozen pieces thaw when a match is dropped on them, which reveals hidden pieces beside
them. `tools/make-puzzles.mjs` builds the boards backwards from the dish and keeps ones where careless merging
rarely wins; `src/game/puzzles.ts` has the rules and the solver behind the hints. To change a prize, edit its
`prize(...)` line in `content.ts` and run the tool with that level, for example `node tools/make-puzzles.mjs 12`.
Without a level it only makes boards that are missing, so that half-finished puzzles in saved games stay valid.

## Layout

Same pnpm workspace shape as the other games. The game lives in `artifacts/corner-bistro`.

| Path | What |
| --- | --- |
| `src/game/content.ts` | Every ingredient chain, generator, device and recipe, with unlock levels. |
| `src/game/coffee.ts` | The coffee menu: sizes, syrups, and when each arrives. |
| `src/game/engine.ts` | The rules as pure functions: generating, merging, cooking, orders, upgrades. |
| `src/game/save.ts` | Reading a saved game back safely, and bringing older ones up to date. |
| `src/game/*.test.ts` | Checks the recipes for conflicts, plays 4 whole games to level 62, and fuzzes the rules. |
| `src/art/` | All pictures, drawn as SVG in code: shapes and flat colours only. Shared parts are in `kit.ts`, later dishes in `foods-*.ts`, coffees in `drinks.ts`, café looks in `looks.ts`. |
| `tools/render-art.mjs` | Paints those drawings with light, shading and texture into `public/art/*.webp`. |
| `src/audio/engine.ts` | All sound, synthesised with Web Audio. |
| `src/components/` | Board (drag and tap), customers, bottom tray and panels. |

To add a dish: one `dish(...)` or `build(...)` line in `content.ts` and one drawing with the same id in `art.ts` or a `foods-*.ts`, then
run `node tools/render-art.mjs` (needs Google Chrome; add `--sheet` for contact sheets in `tools/out`). The tests report
recipes that clash or lead nowhere, and any picture that is missing or not painted yet.

## Running it

```sh
pnpm install
PORT=5177 BASE_PATH=/ pnpm --filter @workspace/corner-bistro run dev
pnpm run build   # typecheck, tests and production build
```

Pushing to `main` deploys to GitHub Pages.
