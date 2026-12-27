// Every picture in the game: the drawings. Pens and shared parts are in kit.ts.
import { INK, p, q, l, e, c, ne, r, nr, at, dots, plate, steam, bowl, cup, glass, ice, bean, leaf, mint, tomatoSlice, strawberry, cherries, banana, bananaSlice, egg1, friedEgg, bacon, crispBacon, sausage, cookedSausage, patty, loaf, slice, cheeseLayer, lettuceLayer, tomatoLayer, bunTop, bunBase, fry, friesPile, pancakeStack, cakeBody, fishShape, salmonSlice, grillMarks, lobster, dough, croissantBody, chocBar, cheeseWedge, butter, tomato, onion, ringPath, onionRing, cornCob, kernel, puff, popTub, scoop, coupe, swirl, potatoShape, pepperShape, lemonShape, lemonSlice, pie, basket, pastaTop, tin, casserole, strands, shrimp, slicedLoaf, muffin2, stuffed, tortilla, taco, roll, breadTri, foldedCrepe, frame } from "./kit.ts";
import type { S } from "./kit.ts";
import foodsA from "./foods-a.ts";
import foodsB from "./foods-b.ts";
import foodsC from "./foods-c.ts";
import foodsD from "./foods-d.ts";
import foodsE from "./foods-e.ts";
import foodsF from "./foods-f.ts";
import foodsG from "./foods-g.ts";
import foodsH from "./foods-h.ts";
import foodsI from "./foods-i.ts";
import foodsJ from "./foods-j.ts";
import foodsK from "./foods-k.ts";
import foodsL from "./foods-l.ts";
import drinks from "./drinks.ts";

const ART: Record<string, S> = {
  // -- coffee and tea --
  bean1: bean,
  bean2: at(bean, 2, 22, 0.56, -20) + at(bean, 27, 24, 0.56, 30) + at(bean, 14, 4, 0.56, 10),
  bean3: p("M10 50c2-14 12-26 22-26s20 12 22 26c0 7-44 7-44 0z", "#6f3d24") + dots([[24, 40], [34, 34], [40, 44], [30, 48], [20, 48], [46, 49]], 1.6, "#a8683f") + at(bean, 38, 6, 0.32, 20) + at(bean, 10, 12, 0.32, -30),
  bean4: tin("#2f6f73", "#f4ead9") + at(bean, 22, 25, 0.32),
  tea1: leaf(0, 0, 1, 35),
  tea2: l("M34 26C34 12 44 8 54 10", "#8d7a6d", 2) + p("M14 30l6-8h24l6 8v28H14z", "#fbf3e2") + q("M18 42h28v13H18z", "#a8763c", 0.75) + r(46, 6, 14, 13, 2, "#6fae4b") + l("M20 22h24", INK, 2),
  tea3: steam(31, 5) + cup("#c9782c"),
  tea4: p("M46 30c14-6 16 16 0 16", "none", 'stroke-width="4"') + p("M16 34C8 32 6 24 2 22c6-3 12 0 16 6z", "#f3c9c4") + p("M12 40c0-12 9-20 20-20s20 8 20 20-8 16-20 16-20-4-20-16z", "#f3c9c4") + e(32, 21, 10, 3.6, "#e9a9a3") + c(32, 14, 3.4, "#d2504a") + q("M18 38c1-6 4-10 9-12-3 4-4 8-5 14z", "#fff", 0.7) + dots([[34, 40], [30, 45], [38, 45]], 3, "#d2504a") + ne(34, 43.500, 1.8, 1.8, "#fbcf3e"),
  tea5: l("M32 6v50", INK, 3) + e(32, 50, 28, 7, "#dfe9ec") + e(32, 30, 20, 5.500, "#dfe9ec") + c(32, 6, 3.500, "#fbc63f") + at(p("M6 40c0-14 52-14 52 0v10H6z", "#e8b06a") + p("M6 36c4-16 48-16 52 0-8 6-44 6-52 0z", "#f7b7c0"), 11, 30, 0.28) + at(p("M6 40c0-14 52-14 52 0v10H6z", "#74402a") + p("M6 36c4-16 48-16 52 0-8 6-44 6-52 0z", "#fffaf0"), 36, 30, 0.28) + at(strawberry, 19, 14, 0.24) + at(p("M8 50L32 12l24 38z", "#f8dfb0") + l("M15 42h34", "#6fae4b", 6), 33, 13, 0.26),
  espresso: steam(31, 3) + at(cup("#4a2412", ne(31, 25.500, 11, 2.600, "#b87840"), "#6f9bc4"), 3, 8, 0.9),
  latte: glass("#c98f5c", q("M18.400 22h27.200l-.8 9H19.200z", "#fff3df") + q("M19.200 31h25.600l-.6 6H19.800z", "#e0b487") + l("M16 14h32l-4 44H20z", "#8fb3bd", 1.7)),
  cappuccino: steam(31, 2) + cup("#fff3df", dots([[24, 25], [30, 24], [36, 26], [29, 27.500], [40, 25]], 1.1, "#8a5233") + p("M12 24c2-7 10-6 13-8 5-3 10 0 12 1 6-1 12 2 13 7-4 5-34 5-38 0z", "#fffaf0") + dots([[24, 20], [31, 18], [37, 21], [30, 23]], 1.2, "#8a5233")),
  mocha: glass("#7b4427", q("M18.400 22h27.200l-.6 7H19z", "#fff3df") + q("M20.200 42h23.600l-1.300 14H21.600z", "#4f2819") + swirl(32, 9, 1.05) + l("M22 12c5 4 10-3 19 2M26 5c4 2 6 0 10 2", "#74402a", 2.200)),
  hotchoc: steam(31, 0) + cup("#7b4427", nr(22, 21, 8, 6, 2, "#fff") + nr(32, 23, 8, 6, 2, "#ffe1e6") + nr(29, 18.500, 7, 5, 2, "#fff"), "#d2504a"),

  // -- pantry --
  flour1: l("M32 60V24", "#b98329", 3.4) + [[0, 44], [0, 34], [0, 24]].map(([, y]) => p(`M32 ${y}c-12-1-14-9-13-14 8 1 13 6 13 14zM32 ${y}c12-1 14-9 13-14-8 1-13 6-13 14z`, "#f2c14d")).join("") + p("M32 20c-6-6-4-13 0-17 4 4 6 11 0 17z", "#f2c14d"),
  flour2: p("M14 14h36l3 10-2 34H13l-2-34z", "#fbf3e2") + p("M14 14l4-6h28l4 6z", "#e9d8b8") + nr(16, 28, 32, 18, 3, "#7fb2b5") + at(l("M32 60V24", "#fff", 5) + q("M32 44c-12-1-14-9-13-14 8 1 13 6 13 14zM32 44c12-1 14-9 13-14-8 1-13 6-13 14zM32 28c-6-6-4-13 0-17 4 4 6 11 0 17z", "#fff"), 21, 25.500, 0.34) + ne(48, 57, 9, 3, "#fff"),
  dough: dough("#f6e3bd"),
  pastry: p("M6 46l10-18h42l-8 18z", "#f6d898") + p("M6 46h44v8H6z", "#eec47a") + p("M50 46l8-18v8l-8 18z", "#d9a657") + l("M7 50h42", "#c08c40", 1.8) + p("M14 28c0-9 12-9 12 0s-12 9-12 0z", "#f9e6bb") + l("M20 28c0-3 3-3 3 0", "#c08c40", 2) + p("M20 19h32c5 0 5 11 0 11H20c6-2 6-9 0-11z", "#f9e6bb"),
  sweet1: p("M12 24l20-8 20 8-20 9z", "#fff") + p("M12 24l20 9v23l-20-9z", "#eef3f4") + p("M52 24l-20 9v23l20-9z", "#d7e2e5") + dots([[19, 34], [26, 44], [40, 42], [46, 34], [32, 24]], 1.3, "#b9cbd0"),
  sweet2: at(p("M12 24l20-8 20 8-20 9z", "#fff") + p("M12 24l20 9v23l-20-9z", "#eef3f4") + p("M52 24l-20 9v23l20-9z", "#d7e2e5"), 13, 0, 0.36) + at(p("M12 24l20-8 20 8-20 9z", "#fff") + p("M12 24l20 9v23l-20-9z", "#eef3f4") + p("M52 24l-20 9v23l20-9z", "#d7e2e5"), 29, 3, 0.36) + bowl("#fff", at(p("M12 24l20-8 20 8-20 9z", "#fff") + p("M12 24l20 9v23l-20-9z", "#eef3f4") + p("M52 24l-20 9v23l20-9z", "#d7e2e5"), 22, 10, 0.36), "#f3c9c4"),
  sweet3: p("M24 6h16v8l6 8c3 5 3 28 0 34H18c-3-6-3-29 0-34l6-8z", "#b5611f") + r(23, 4, 18, 7, 2, "#d2504a") + nr(18, 32, 28, 15, 2, "#f9e6bb") + q("M30 35c-7 4-7 8 2 9 9-1 9-5 2-9z", "#d2504a") + q("M21 24l4-6v36h-4z", "#fff", 0.3) + p("M44 18c8 0 8 10 1 10", "none"),
  sweet4: chocBar(),
  sweet5: p("M6 34h52v18H6z", "#d2504a") + p("M6 34L14 22h36l8 12z", "#fbe3d0") + [[18, 29], [28, 28], [38, 28], [47, 29]].map(([x, y], i) => e(x, y, 5, 4, ["#74402a", "#f3e3c8", "#4f2819", "#a5633c"][i])).join("") + p("M6 34L14 8h36l8 12-8 2H14z", "#e2706a", 'opacity="0"') + l("M32 34v18", "#fbc63f", 5) + p("M32 40c-4-8-12-6-12-2s8 5 12 2c4 3 12 2 12-2s-8-6-12 2z", "#fbc63f"),

  // -- dairy and eggs --
  milk2: p("M44 24c14-3 14 20 0 20", "none", 'stroke-width="4"') + p("M16 14l-6-5h34v5c0 8 5 14 5 26 0 14-6 17-18 17s-18-3-18-17c0-12 3-18 3-26z", "#d3e8ee") + q("M15.500 25c4-2 27-2 31.500 0 2 6 2 10 2 15 0 14-6 16-17.500 16s-17-2-17-16c0-6 0-9 1-15z", "#fffdf4") + l("M15.500 25c8 2.500 23 2.500 31.500 0", "#d9caa8", 1.800) + l("M16 14c8 3 20 3 28 0", "#a9c3cc", 2),
  milk3: butter,
  milk4: cheeseWedge,
  milk5: p("M6 28v14c0 16 52 16 52 0V28z", "#eeb032") + e(32, 28, 26, 13, "#fddb74") + p("M32 28L56 22c4 6 2 11-4 14z", "#fff2bf") + p("M32 28l20 8v14l-20-9z", "#fbc63f") + ne(20, 26, 4, 2, "#e0a530") + ne(30, 20, 3, 1.600, "#e0a530") + ne(43, 40, 2.400, 2.400, "#dd9b25") + ne(16, 42, 3, 3, "#c98a1c"),
  egg1,
  egg2: at(egg1, 0, 6, 0.7, -14) + at(egg1, 21, 12, 0.7, 14),
  egg4: l("M10 34C10 2 54 2 54 34", INK, 6.500) + l("M10 34C10 2 54 2 54 34", "#c98d4e", 3) + at(egg1, 6, 16, 0.44, -14) + at(egg1, 30, 16, 0.44, 14) + at(egg1, 18, 12, 0.46) + basket(),

  // -- vegetables --
  salad1: p("M32 58C20 54 8 44 10 28 11 18 18 20 20 12c3-6 10-3 12-6 2 3 9 0 12 6 2 8 9 6 10 16 2 16-10 26-22 30z", "#8cc65c") + l("M32 56V20M32 44L20 32M32 44l12-12M32 32l-7-8M32 32l7-8", "#d9efb8", 2.600),
  salad2: p("M8 36C4 24 14 12 24 12c6-6 14-4 18 1 12 0 18 12 14 22 2 12-10 22-24 22S6 48 8 36z", "#6fae4b") + p("M16 38c-3-10 6-18 14-17 8-3 16 4 17 12 2 10-6 18-16 18s-14-5-15-13z", "#93cc63") + l("M30 50c-2-8-2-14 2-22M30 42l-7-7M31 38l8-6", "#dcf0bd", 2.600) + l("M12 30c1-6 4-10 9-13", "#4c8a35", 2),
  salad3: at(p("M22 6c6-4 14-4 20 0 6 12 6 40 0 52-6 4-14 4-20 0-6-12-6-40 0-52z", "#4f9440") + l("M27 10c-3 12-3 32 0 44M36 10c3 12 3 32 0 44", "#86c264", 2.600), -6, -4, 0.92, 45) + c(48, 48, 11, "#4f9440") + ne(48, 48, 8.400, 8.400, "#dff0b8") + dots([[45, 45], [51, 45], [48, 51], [44, 50], [52, 50]], 1.2, "#a9c878"),
  salad4: tomato,
  salad5: pepperShape,
  root1: leaf(8, -4, 0.5, -28) + leaf(24, -4, 0.5, 28) + leaf(16, -6, 0.5) + p("M32 24c12 0 18 7 17 15-1 9-10 13-15 16l-2 7-2-7c-5-3-14-7-15-16-1-8 5-15 17-15z", "#d83e68") + q("M24 50c4 4 6 5 8 12 2-7 4-8 8-12-5 2-11 2-16 0z", "#fff") + ne(23, 33, 3, 5, "#fff", 0.45),
  root2: onion,
  root3: leaf(24, -6, 0.46, 0, "#5ea145") + leaf(32, -2, 0.46, 40, "#6fae4b") + leaf(16, -4, 0.46, -30, "#6fae4b") + p("M20 24c4-6 20-6 24 0 3 12-6 30-12 36-6-6-15-24-12-36z", "#f0852d") + l("M21 32h9M34 38h8M25 46h7", "#b85a14", 2.200) + ne(26, 28, 3, 3, "#fff", 0.35),
  root4: potatoShape,
  root5: p("M32 16c20-6 28 6 27 20-1 15-12 21-27 21S6 51 5 36C4 22 12 10 32 16z", "#ee8a2c") + l("M32 18c-8 10-8 28 0 38M32 18c8 10 8 28 0 38M20 17c-9 9-9 26-1 36M44 17c9 9 9 26 1 36", "#b85a14", 2) + p("M27 18c2-6 1-10 7-13l5 3c-3 3-3 6-2 10z", "#6d8f3c") + ne(13, 30, 2.400, 6, "#fff", 0.4),

  // -- meat and fish --
  meat1: bacon,
  meat2: sausage("#e08a72"),
  meat3: patty("#d4685c") + ne(32, 31, 20, 4.500, "#e58a7c") + dots([[22, 31], [32, 29], [41, 32], [29, 34]], 1.400, "#fbe0d6"),
  meat4: p("M8 30C8 16 26 10 40 14c14 4 20 16 14 26-6 9-14 6-22 10C20 56 8 46 8 30z", "#fbe6da") + q("M14 31c0-11 14-15 25-12 10 3 15 12 11 18-5 6-12 4-20 8C21 49 14 42 14 31z", "#d2453f") + l("M22 30c5-4 8 2 13-2s8 0 10 2M24 39c4-3 7 1 11-2", "#f6b6a8", 2.200) + c(23, 27, 0.100, "#fff"),
  fish1: p("M50 18C40 6 14 10 12 30c-1 15 14 24 28 20l6 6c2-5 1-10-3-13-10 2-17-3-16-10 1-8 12-9 20-5 6 0 6-6 3-10z", "#f59a7a") + l("M36 12c-2 5-2 9 0 13M24 16c1 5 3 8 6 11M14 28c5 0 9 2 13 4M17 42c4-2 7-4 11-4M29 50c0-4 2-6 4-8", "#c9583e", 2.200) + ne(45, 20, 1.900, 1.900, INK) + l("M50 18c4-3 6-8 5-13M50 18c5 0 8-2 9-6", "#c9583e", 2),
  fish2: p("M8 44C2 24 20 5 51 4 46 21 27 37 8 44z", "#46608a") + l("M13 36C14 24 27 12 43 9M16 38C22 28 33 18 45 13", "#8ea6c8", 2) + p("M8 44C21 30 44 23 61 26 55 46 30 59 13 53 8 51 7 47 8 44z", "#2f4260") + q("M13 46C25 34 43 28 56 29 49 43 29 53 16 49z", "#d5dfec") + p("M19 45c6-8 19-12 28-11-3 9-17 15-28 11z", "#f2954a", 'stroke-width="1.600"') + ne(32, 40, 6, 1.600, "#fff", 0.45),
  fish3: fishShape("#b9cdd6", "#edf4f6"),
  fish4: salmonSlice("#fb8d68", "#fff0e6"),
  fish5: lobster("#5b6f8f", "#33475f"),

  // -- fruit and corn --
  fruit1: cherries,
  fruit2: strawberry,
  fruit3: lemonShape,
  fruit4: banana,
  fruit5: leaf(18, -12, 0.44, 0, "#4f9440") + leaf(8, -8, 0.44, -38, "#5ea145") + leaf(28, -8, 0.44, 38, "#5ea145") + p("M32 18c12 0 17 10 17 21S42 60 32 60s-17-10-17-21 5-21 17-21z", "#f2b32f") + l("M20 24l26 26M16 34l22 24M32 19l17 18M44 24L18 50M48 34L26 58M32 19L15 37", "#b87a17", 1.800),
  corn1: kernel(20, 24, -20) + kernel(42, 20, 25) + kernel(32, 38, 0) + kernel(16, 48, 30) + kernel(48, 46, -30),
  corn2: cornCob(),
  corn3: at(cornCob(), 2, 0, 0.6, -46) + at(cornCob(), 24, 0, 0.6, -6) + at(cornCob(), 13, -4, 0.6, -28) + basket(),

  // -- bakery --
  bread: loaf,
  croissant: croissantBody,
  choccroissant: croissantBody + l("M10 34c8-14 16-6 20-16 4 10 14 2 24 16M16 40c4-8 8-3 16-9 8 6 12 1 16 9", "#5a2e1b", 3.200),
  cookie: plate() + [[22, 38], [42, 38], [32, 27]].map(([x, y]) => e(x, y, 13, 10, "#dba35c") + dots([[x - 5, y - 2], [x + 4, y - 4], [x + 2, y + 3], [x - 3, y + 5], [x + 7, y + 2]], 1.900, "#5a2e1b")).join(""),
  muffin: p("M14 34h36l-6 24H20z", "#7fb2b5") + l("M22 36l3 20M32 36v20M42 36l-3 20", "#4f8f95", 2) + p("M9 34C6 24 16 20 18 16c5-10 23-10 28 0 2 4 12 8 9 18-3 6-43 6-46 0z", "#d9964c") + dots([[22, 26], [32, 19], [41, 27], [31, 30], [48, 31], [15, 32]], 2.400, "#8a5226") + ne(24, 18, 4, 2.400, "#fff", 0.35),
  cake: cakeBody("#f3cf83", "#fff6e2"),
  choccake: cakeBody("#8a5233", "#54291a", c(22, 20, 3.200, "#c9283b") + c(32, 17, 3.200, "#c9283b") + c(42, 20, 3.200, "#c9283b")),
  strawberrycake: cakeBody("#f3cf83", "#fff6e2", at(strawberry, 13, 4, 0.28) + at(strawberry, 33, 4, 0.28) + at(strawberry, 23, 2, 0.32)),
  rolls: [[18, 38], [46, 38], [32, 27]].map(([x, y]) => e(x, y, 13, 10, "#f8dca0") + q(`M${x - 8} ${y - 2}c2-4 6-5 9-5-3 2-5 3-6 6z`, "#fff", 0.900)).join("") + l("M8 54h48", "#c9b28a", 3),
  buns: at(bunTop(36) + bunBase(38), -1, 14, 0.62) + at(bunTop(36) + bunBase(38), 25, 14, 0.62) + at(bunTop(36) + bunBase(38), 12, -4, 0.62),
  cheesesandwich: slice(43) + cheeseLayer(37) + slice(30),
  deli: slice(47) + cheeseLayer(41) + tomatoLayer(35) + lettuceLayer(31) + slice(24) + l("M32 4v18", INK, 2.200) + c(32, 6, 4, "#8aa83a"),
  bakedpotato: at(potatoShape, 0, 4) + p("M18 28c8-8 20-10 30-4-6 9-20 12-30 4z", "#fdf0c4") + r(27, 17, 11, 8, 1.500, "#fbdd62", 'transform="rotate(-10 32 21)"') + steam(33, 0),
  pizzabase: e(32, 37, 30, 21, "#e6b061") + ne(32, 34, 28, 17.500, "#f8dfa6") + ne(32, 35, 21, 12.500, "#c93d26") + ne(32, 34.500, 19.500, 11.200, "#e4553d") + l("M32 35c4-3 8 1 3 3.500s-13 0-12-5 13-7 20-3 5 10-3 12.500", "#f58d70", 2.200) + ne(12, 32, 3, 2, "#d99a48", 0.7) + ne(50, 45, 4, 2, "#d99a48", 0.7) + ne(27, 19, 4, 1.500, "#d99a48", 0.6),
  pizza: e(32, 36, 28, 18, "#d9964c") + ne(32, 35, 23.500, 13.500, "#fbcf5a") + [[20, 32], [34, 28], [45, 36], [30, 42]].map(([x, y]) => e(x, y, 5, 3.600, "#d2453f")).join("") + mint(26, 38) + mint(40, 33) + l("M32 35L12 25M32 35l22-8M32 35l3 18", "#c98a36", 1.600),

  // -- breakfast --
  friedegg: at(plate(), 0, 6) + at(friedEgg, 5, 8, 0.86),
  pancakes: pancakeStack(r(27, 19, 10, 6, 1.500, "#fbdd62")),
  syruppancakes: pancakeStack(p("M12 27c0-9 40-9 40 0 1 4-1 5-2 5-3 0-2-3-4-3s-2 4-2 9-5 6-5 0 0-7-3-7-3 3-3 12-6 9-6 0 1-11-2-11-2 2-2 6-5 6-5 0 0-4-3-4c-3 0-5-3-3-7z", "#7a3410") + p("M40 54c2-4 16-4 16 0s-15 4-16 0z", "#7a3410") + ne(25, 24.500, 8, 1.900, "#fff", 0.6) + ne(45, 53, 4, 1, "#fff", 0.5)),
  berrypancakes: pancakeStack(at(strawberry, 14, 6, 0.32, -20) + at(strawberry, 32, 7, 0.32, 20) + at(strawberry, 22, 0, 0.36) + mint(40, 12)),
  omelette: plate() + p("M8 42C8 22 30 14 46 22c12 6 12 18 8 22-10 6-40 6-46-2z", "#fbce4b") + p("M8 42c10-4 34-6 46 2-10 6-40 6-46-2z", "#fde48f") + dots([[24, 30], [36, 26], [46, 32]], 1.900, "#5ea145") + ne(30, 24, 8, 2.500, "#fff", 0.400),
  frenchtoast: plate() + at(p("M8 20c0-12 48-12 48 0 0 5-4 7-4 10v22H12V30c0-3-4-5-4-10z", "#d9964c") + q("M14 21c0-7 36-7 36 0 0 4-4 5-4 9v17H18V30c0-4-4-5-4-9z", "#f6c974"), 4, 6, 0.700, -14) + at(p("M8 20c0-12 48-12 48 0 0 5-4 7-4 10v22H12V30c0-3-4-5-4-10z", "#d9964c") + q("M14 21c0-7 36-7 36 0 0 4-4 5-4 9v17H18V30c0-4-4-5-4-9z", "#f6c974"), 17, 8, 0.700, 14) + dots([[30, 22], [38, 28], [24, 30], [34, 36], [44, 34]], 1.400, "#fff"),
  grilledcheese: plate() + at(p("M6 50L32 8l26 42z", "#c97f35") + p("M6 50h52v6H6z", "#fbc63f") + l("M20 40l14-20M30 44l12-14M14 48l6-8", "#8a4c1c", 3), 7, 2, 0.800) + p("M22 47c0 6 4 7 4 1M38 47c0 8 5 7 5 0", "#fbc63f"),
  crispybacon: plate() + at(crispBacon, 6, 3, 0.800) + at(crispBacon, 8, 14, 0.800),
  sausages: plate() + at(cookedSausage, 5, 2, 0.800) + at(cookedSausage, 8, 14, 0.800),
  baconeggs: plate() + at(crispBacon, 22, 8, 0.600, -20) + at(friedEgg, 0, 12, 0.720),
  fullbreakfast: e(32, 42, 30, 17, "#dfe9ec") + ne(32, 41, 24, 12.500, "#fff") + at(crispBacon, 28, 8, 0.520, -14) + at(cookedSausage, 26, 25, 0.560) + at(friedEgg, 1, 13, 0.620) + tomatoSlice(18, 48, 6),

  // -- vegetables, pasta, soup --
  gardensalad: leaf(4, 6, 0.500, -30, "#8cc65c") + leaf(28, 6, 0.500, 30, "#6fae4b") + leaf(16, 2, 0.500, 0, "#8cc65c") + bowl("#7ab850", tomatoSlice(22, 30, 6) + tomatoSlice(42, 31, 6) + leaf(22, 14, 0.340, 70, "#93cc63"), "#c98d4e"),
  greeksalad: bowl("#7ab850", c(20, 30, 6, "#4f9440") + ne(20, 30, 4.200, 4.200, "#dff0b8") + tomatoSlice(44, 31, 6) + r(27, 20, 9, 8, 1.500, "#fff", 'transform="rotate(-12 31 24)"') + r(35, 25, 8, 7, 1.500, "#fff", 'transform="rotate(14 39 28)"') + c(30, 33, 3.400, "#4a3558") + c(16, 24, 3, "#4a3558") + l("M42 22c6-1 8 2 9 5", "#f6c62e", 3.500), "#4c79a8"),
  pasta: ne(32, 54, 26, 5, "#d9bd8a", 0.6) + e(32, 40, 23, 15, "#cf9f3f") + ["M10 44c-5 3-6 8-3 13", "M16 50c-2 4-1 7 2 9", "M52 42c6 3 7 9 4 14", "M46 48c4 2 5 6 3 9", "M8 46C2 30 22 14 40 18s20 20 8 28-34 8-36-2", "M14 50C6 34 16 22 32 22s26 12 20 24-26 10-32 4", "M10 38C14 24 34 26 44 34s-2 18-16 16-16-12-6-16 20 0 18 6", "M20 46C18 34 30 28 42 28s14 10 8 16"].map(d => l(d, INK, 6.400) + l(d, "#f8dc84", 4)).join(""),
  pomodoro: steam(32, 4) + bowl("#e9b94f", pastaTop + p("M21 27c2-7 20-7 22 0 1 6-23 6-22 0z", "#e4553d") + mint(33, 25), "#f4ead9"),
  mac: steam(32, 4) + bowl("#fbc63f", [[18, 31, 0], [28, 28, 60], [38, 30, -40], [46, 32, 20], [24, 34, -20], [34, 35, 100]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">${l(`M${x - 4} ${y}q4-6 8 0`, INK, 6)}${l(`M${x - 4} ${y}q4-6 8 0`, "#fde48f", 3.200)}</g>`).join(""), "#d2504a"),
  rawfries: r(6, 40, 52, 14, 4, "#c98d4e") + fry(12, 22, 20, -10) + fry(20, 20, 22, 4) + fry(28, 22, 20, -4) + fry(36, 20, 22, 8) + fry(44, 22, 20, -6) + l("M10 47h44", "#8a5a2b", 1.800),
  rawrings: r(6, 42, 52, 14, 4, "#c98d4e") + onionRing(20, 33, 9, "#fff") + onionRing(44, 34, 8, "#f1e4f0") + onionRing(32, 22, 10, "#fff") + ne(32, 22, 3, 3, "#f1e4f0"),
  tomatosoup: steam(32, 4) + bowl("#e4553d", l("M22 32c5-3 10 3 16 0", "#fbd3bd", 2.600) + mint(41, 33)),
  vegsoup: steam(32, 4) + bowl("#d9702c", [[20, 31], [42, 32]].map(([x, y]) => e(x, y, 5.500, 3.600, "#ff9d3c")).join("") + e(31, 28, 5, 3, "#f3e2b0") + dots([[27, 34], [36, 29], [47, 28], [25, 27]], 2.600, "#5ea145") + l("M31 36c3-3 6-3 9-2", "#6fb04e", 3), "#6d8f3c"),
  pumpkinsoup: steam(32, 4) + bowl("#ee9a34", l("M20 32c4-4 8 4 12 0s8 3 11 0", "#fff6e2", 2.600) + dots([[27, 28], [36, 29], [33, 35]], 1.500, "#5f7f35"), "#ea8226") + l("M17 43c1 6 3 9 6 11M47 43c-1 6-3 9-6 11M32 44v11", "#b9560f", 2),
  mussels: p("M6 32h52l-4 22c-1 4-43 4-44 0z", "#33475f") + l("M6 36H1M58 36h5", INK, 4) + e(32, 32, 26, 9, "#f3d58c") + at(leaf(0, 0, 1, 0, "#33475f"), 6, 10, 0.440, -60) + at(leaf(0, 0, 1, 0, "#40587a"), 28, 10, 0.440, 55) + at(leaf(0, 0, 1, 0, "#33475f"), 18, 4, 0.460, 10) + e(22, 30, 5, 3, "#f29a4e") + e(42, 31, 5, 3, "#f29a4e") + mint(33, 34),
  chowder: steam(32, 4) + bowl("#fbe3a0", dots([[20, 31], [26, 34], [33, 30], [40, 34], [45, 31], [30, 35], [37, 29]], 2.300, "#f0b323") + dots([[24, 29], [36, 33]], 1.500, "#5ea145"), "#dba35c"),
  jam: p("M14 22h36v30c0 7-36 7-36 0z", "#c9283b") + q("M18 26h4v26c-3-1-4-2-4-4z", "#fff", 0.350) + r(12, 10, 40, 11, 3, "#fbf3e2") + l("M20 10v11M28 10v11M36 10v11M44 10v11", "#d2504a", 2) + r(21, 30, 24, 17, 2, "#fbf3e2") + at(strawberry, 26, 31, 0.230),
  jamtoast: plate() + at(p("M8 20c0-12 48-12 48 0 0 5-4 7-4 10v22H12V30c0-3-4-5-4-10z", "#d9964c") + q("M13 21c0-7 38-7 38 0 0 4-4 5-4 9v17H17V30c0-4-4-5-4-9z", "#fbe3b0") + p("M18 22c4-5 24-6 28 0 1 5-4 6-3 12 0 6-3 10-10 8-8 2-13 0-12-8 0-6-4-7-3-12z", "#c9283b"), 7, -1, 0.820) + ne(28, 17, 4, 2, "#fff", 0.500),
  caramel: p("M8 26h40l-3 26c-1 5-33 5-34 0z", "#8fa3aa") + p("M48 28h13v6H48z", "#54291a") + e(28, 26, 20, 7, "#cfd9dc") + ne(28, 26.500, 16, 5, "#c9782c") + ne(23, 25, 5, 1.600, "#f7c98a") + l("M34 26C36 14 40 8 46 5", "#c98d4e", 4),

  // -- grill, buns, seafood --
  patty: patty("#7d4228") + l("M16 29l8 8M26 27l10 10M37 27l9 8", "#4a2214", 3) + ne(24, 28, 8, 1.800, "#fff", 0.180),
  steak: plate() + at(p("M8 30C8 16 26 10 40 14c14 4 20 16 14 26-6 9-14 6-22 10C20 56 8 46 8 30z", "#8a4a2c") + l("M16 24l22 22M27 18l20 20M14 36l12 12M40 18l12 12", "#542715", 3.200), 6, 4, 0.800) + mint(48, 24),
  grilledsalmon: plate() + at(salmonSlice("#ee7f4f", "#fbc3a4") + grillMarks, 5, 4, 0.780) + lemonSlice(49, 44, 0.800),
  grilledlobster: at(plate(), 0, 6) + at(lobster("#e2513c", "#a52c20"), 6, 0, 0.820, 0) + lemonSlice(52, 50, 0.800),
  skewers: plate() + [[0, 20], [0, 34]].map(([, y], i) => `<g transform="rotate(-14 32 ${y})">` + l(`M3 ${y}h58`, "#8a5a2b", 2.600) + r(10, y - 6, 10, 12, 2.500, i ? "#d2453f" : "#f6c62e") + c(27, y, 6.500, "#f1e4f0") + r(35, y - 6, 10, 12, 2.500, i ? "#f6c62e" : "#5ea145") + c(50, y, 5, "#e4553d") + "</g>").join(""),
  burger: bunBase(49) + patty("#7d4228", 42) + tomatoLayer(36) + lettuceLayer(32) + bunTop(30),
  cheeseburger: bunBase(51) + patty("#7d4228", 45) + cheeseLayer(39) + tomatoLayer(35) + lettuceLayer(31) + bunTop(29),
  hotdog: p("M4 38C4 26 12 22 20 24h24c8-2 16 2 16 14 0 12-10 14-28 14S4 50 4 38z", "#d98f42") + p("M2 32c0-9 9-10 14-8h32c5-2 14-1 14 8s-9 10-14 8H16c-5 2-14 1-14-8z", "#a3502d") + p("M6 42c10 6 42 6 52 0-1 10-10 11-26 11S7 52 6 42z", "#e8a655") + l("M8 32q4-7 8 0t8 0 8 0 8 0 8 0 8 0", "#fbc63f", 3.400),
  garlicprawns: at(p("M6 30h52c0 16-8 22-26 22S6 46 6 30z", "#3f4a4f") + l("M56 32h8", INK, 5), -2, 4) + e(30, 34, 26, 9, "#f3c04f") + at(ART_PRAWN("#f0744f"), 4, 10, 0.460, -20) + at(ART_PRAWN("#f0744f"), 26, 12, 0.460, 30) + at(ART_PRAWN("#f0744f"), 14, 18, 0.440, 80) + mint(35, 36) + mint(18, 32),
  sushi: r(4, 44, 56, 8, 2, "#c98d4e") + l("M12 52v5M52 52v5", INK, 3.400) + [[18, 34], [46, 34]].map(([x, y]) => p(`M${x - 12} ${y}v8c0 6 24 6 24 0v-8z`, "#2d3f38") + e(x, y, 12, 6, "#fff") + ne(x - 2, y, 4, 2.200, "#f58a63") + ne(x + 4, y + 0.500, 2.400, 1.800, "#86c264")).join("") + p("M18 20c0-6 28-6 28 0v5c0 5-28 5-28 0z", "#fff") + p("M15 19c2-10 32-12 35-1-4 6-30 7-35 1z", "#f58a63") + l("M24 14l2 7M32 12l2 8M40 13l2 7", "#fdd3bd", 2.200),
  fries: friesPile(20, 14) + p("M14 30c10 6 26 6 36 0l-4 28H18z", "#d2504a") + q("M20 36c2 8 2 12 3 18h-4z", "#fff", 0.350) + c(32, 46, 5.500, "#fbf3e2"),
  rings: plate() + onionRing(20, 37, 9, "#dd9a3e", 7) + onionRing(44, 37, 9, "#e2a548", 7) + onionRing(32, 23, 9.500, "#dd9a3e", 7),
  batteredfish: plate() + p("M6 38c2-14 18-20 32-15l12-8c3 6 4 12 2 18 4 6 3 12 0 14-5-2-7-5-9-7C30 50 8 50 6 38z", "#dd9a3e") + l("M16 34c3-3 5 2 8-1M28 29c3-3 5 2 8-1M22 41c3-3 5 2 8-1M38 37c2-2 4 1 6 0", "#a8651f", 2.200) + ne(22, 28, 6, 2, "#fff", 0.400),
  fishchips: at(friesPile(20, 14), 18, 4, 0.800, 10) + p("M4 36l56-4-10 24H16z", "#f4ead9") + q("M10 40l46-4-1 3-44 4zM13 47l39-3-1 3-37 3z", "#b9b0a2", 0.700) + l("M4 36l56-4-10 24H16z") + at(p("M6 38c2-14 18-20 32-15l12-8c3 6 4 12 2 18 4 6 3 12 0 14-5-2-7-5-9-7C30 50 8 50 6 38z", "#dd9a3e") + l("M16 34c3-3 5 2 8-1M28 29c3-3 5 2 8-1M22 41c3-3 5 2 8-1", "#a8651f", 2.400), 2, 6, 0.720) + lemonSlice(46, 38, 0.700),
  steakfrites: e(32, 42, 30, 16, "#dfe9ec") + ne(32, 41, 24, 11.500, "#fff") + at(friesPile(20, 14), 24, 6, 0.760, 16) + at(p("M8 30C8 16 26 10 40 14c14 4 20 16 14 26-6 9-14 6-22 10C20 56 8 46 8 30z", "#8a4a2c") + l("M16 24l22 22M27 18l20 20M14 36l12 12M40 18l12 12", "#542715", 3.600), 2, 16, 0.620),
  doughnut: p(ringPath(32, 35, 27, 21, 8.5, 5.5, -2), "#e09a45", 'fill-rule="evenodd"') + q("M10 28c4-8 12-12 22-12-9 4-14 7-17 14z", "#fff", 0.400) + dots([[18, 40], [26, 47], [40, 46], [48, 38], [44, 26], [22, 25], [34, 22]], 1.700, "#fff"),
  chocdoughnut: p(ringPath(32, 37, 27, 20, 8.5, 5.5, -5), "#e09a45", 'fill-rule="evenodd"') + p("M7 32c2-13 13-17 25-17s23 4 25 17c0 5-4 3-6 7s-6 1-9 4-7 0-10 2-6-4-10-3-5-3-8-3-7-2-7-7zM23.5 32a8.500 5.500 0 1 0 17 0a8.500 5.500 0 1 0-17 0z", "#5f2e1c", 'fill-rule="evenodd"') + l("M17 28l3 3M24 21l4 1M40 22l3-2M48 30l-3 3M22 38l4-1M39 40l4-2", "#fbc63f", 2.400) + l("M15 34l2-3M44 26l4 1M31 42h3", "#f7b7c0", 2.400),

  // -- fruit, corn, cold things --
  fruitsalad: at(strawberry, 6, 8, 0.380, -20) + at(cherries, 32, 4, 0.420) + bowl("#f7b75a", bananaSlice(20, 29) + bananaSlice(31, 33) + at(strawberry, 32, 16, 0.300, 40) + dots([[24, 34], [42, 34]], 2.600, "#5ea145"), "#cfe7ea"),
  rawpie: pie("#c9283b", "#f8e3b4"),
  cherrypie: steam(32, 0) + pie("#a81d30", "#dd9440"),
  grilledcorn: plate() + at(cornCob(l("M24 16l14 6M22 26l18 6M22 36l17 5", "#6b3a14", 3, 0.800)), 6, -2, 0.840, 20),
  smoothie: glass("#f48a9b", at(strawberry, 6, 2, 0.340, -20), "#4f8f95"),
  milkshake: glass("#fbe39a", swirl(31, 11, 0.950) + at(banana, 34, -2, 0.360, -20), "#d2504a"),
  lemonade: glass("#fbeb8c", ice(24, 26, 12) + ice(34, 36, -16) + ice(25, 44, 8) + lemonSlice(17, 14, 0.950), "#6fae4b"),
  cooler: glass("#fbc84a", ice(25, 28, 14) + ice(34, 40, -10) + p("M10 6l16 4-9 12z", "#f9d93e") + l("M10 6l16 4", "#5ea145", 3.600) + c(36, 13, 4.500, "#c9283b"), "#f48a9b"),
  cream: bowl("#fffaf0", swirl(32, 22, 1.350), "#f3c9c4"),
  popcorn: popTub(),
  butterpopcorn: popTub("#ffe48a", r(26, 34, 13, 9, 1.500, "#fbdd62") + p("M30 20c4-5 12-3 12 2 0 3-2 2-2 5s-3 2-3-1-7-2-7-6z", "#fbdd62")),
  caramelpopcorn: popTub("#e2a04a", l("M16 18c6 6 9-6 15 0s10-4 18 2", "#9a5418", 3)),
  vanilla: coupe(scoop(23, 32, 12, "#fff3cd") + scoop(41, 32, 12, "#fff3cd") + scoop(32, 22, 12, "#fff8df")),
  chocice: coupe(scoop(23, 32, 12, "#74402a") + scoop(41, 32, 12, "#74402a") + scoop(32, 22, 12, "#8a5233") + r(40, 2, 5, 18, 1.500, "#dba35c", 'transform="rotate(18 42 11)"')),
  sorbet: coupe(scoop(23, 32, 12, "#ef6b80") + scoop(41, 32, 12, "#ef6b80") + scoop(32, 22, 12, "#f48a9b") + mint(36, 12)),
  icedtea: glass("#d98a35", ice(24, 27, 10) + ice(33, 38, -12) + lemonSlice(46, 15, 0.950) + mint(24, 20), "#d2504a"),
  sundae: coupe(scoop(21, 32, 11, "#fff3cd") + scoop(43, 32, 11, "#fff3cd") + swirl(32, 22, 1.150) + l("M20 24c4 5 6-2 12 1s8-3 12 1", "#74402a", 3) + c(33, 7, 4.500, "#c9283b")),
  bananasplit: at(banana, 2, 8, 0.900, -4) + scoop(20, 34, 9.500, "#fff3cd") + scoop(34, 31, 9.500, "#8a5233") + scoop(47, 34, 9, "#f48a9b") + p("M3 38h58c-4 12-14 15-29 15S7 50 3 38z", "#cfe7ea") + q("M9 42c3 4 8 7 14 8-7 0-13-3-16-8z", "#fff", 0.800) + swirl(33, 17, 0.600) + c(34, 6, 3.400, "#c9283b"),
  // -- the regulars' secret dishes, each with its hidden first step --
  "bakedcod-prep": plate() + [[14, 38, -8], [22, 30, 14], [34, 40, 6], [38, 30, -12]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">` + p(`M${x - 4} ${y - 3}l22 1c3 1 3 5 0 5l-22 1c-3-1-3-6 0-7z`, "#f0852d") + l(`M${x} ${y - 1}h12`, "#ffd9a0", 1.800) + "</g>").join("") + mint(34, 26),
  bakedcod: plate() + ne(32, 43, 19, 6, "#fbdf8a") + p("M11 33C13 20 32 15 47 20c9 3 9 11 4 16-8 6-31 7-37 3-2-1-3-3-3-6z", "#fff6e4") + q("M15 28c4-8 18-12 31-7 6 2 7 6 5 9-9-5-24-6-36-2z", "#eab04f", 0.900) + l("M23 24c2 4 2 9 0 14M32 22c2 5 2 11 0 16M41 23c2 4 2 9 0 13", "#d9b98c", 1.600) + [[13, 45], [22, 49], [43, 48], [52, 43]].map(([x, y]) => e(x, y, 5, 3.600, "#f0852d") + ne(x, y - 0.500, 2.200, 1.400, "#f9b25e")).join("") + mint(34, 22),
  "tealoaf-prep": cup("#c9782a", nr(24, 21, 7, 6, 1.500, "#fff", 0.950) + nr(32, 22, 7, 5, 1.500, "#fff", 0.850), "#f3c9c4"),
  tealoaf: slicedLoaf("#d98f34", "#f8d583", l("M12 28c6-4 14-4 20-3", "#ffe9ad", 3, 0.800) + dots([[42, 30], [50, 34], [44, 40], [51, 43], [47, 26]], 1.700, "#7a4a22")) + leaf(-2, 38, 0.300, -50),
  "wakeup-prep": bowl("#4a2618", l("M20 32c5-4 9 3 14 0s8 1 11 0", "#8a5638", 2.600) + at(bean, 25, 14, 0.300, 20), "#fff"),
  wakeup: plate() + muffin2(19, 32, "#8a5233") + muffin2(45, 32, "#8a5233") + muffin2(32, 38, "#9c6039") + dots([[14, 26], [22, 24], [42, 24], [49, 27], [26, 33], [38, 33]], 1.700, "#3d1f12") + at(bean, 23, 18, 0.280, 10),
  "oniontart-prep": plate() + strands("#f2bf5a", "#b0702a", 7) + mint(38, 26),
  oniontart: plate() + p("M5 34h54l-6 14H11z", "#d98f42") + e(32, 33, 28, 11, "#e2a04c") + ne(32, 33.500, 23, 8, "#fbd75f") + onionRing(23, 32, 4.500, "#f1dcef", 2.500) + onionRing(37, 35, 4.500, "#f1dcef", 2.500) + onionRing(43, 30, 3.500, "#f1dcef", 2.500) + dots([[31, 29], [16, 35], [30, 38]], 1.600, "#5ea145"),
  "stuffedpeppers-prep": bowl("#c25a34", dots([[21, 31], [30, 29], [38, 33], [45, 31], [27, 35]], 2.300, "#f0a45a") + dots([[24, 28], [34, 32], [41, 29]], 1.700, "#5ea145"), "#f4ead9"),
  stuffedpeppers: plate() + stuffed(18, "#e4453d") + stuffed(46, "#f0a02c") + stuffed(32, "#5ea145"),
  "steaksandwich-prep": bowl("#8a4a22", strands("#d08a3c", "#6b3414"), "#fff"),
  steaksandwich: plate() + p("M7 42h50v4c0 6-50 6-50 0z", "#d98f42") + lettuceLayer(39) + p("M8 34c0-5 48-5 48 0v3c0 5-48 5-48 0z", "#7a3d24") + l("M14 36l5 3M26 36l5 3M38 36l5 3", "#4a2113", 2.400) + p("M8 31q4-4 8 0t8 0 8 0 8 0 8 0 8 0c0 5-6 1-8 4s-6-2-10 1-7-3-11 0-6-1-9 0-4-2-2-5z", "#dc9a48") + p("M6 29c0-22 52-22 52 0 0 3-52 3-52 0z", "#d98f42") + l("M18 20l5 5M29 17l5 6M41 18l4 6", "#fae0ac", 3),
  "cottagepie-prep": bowl("#fbe6a4", p("M18 32c-1-9 7-14 14-14s16 5 14 14c-4 4-24 4-28 0z", "#fdeeb8") + l("M23 28c6-5 12 3 18-3", "#e0b95e", 2) + p("M27 19l6-4 7 3-6 5z", "#fbd84e"), "#4f8f95"),
  cottagepie: steam(32, 0) + casserole("#8a4a2c", p("M9 31c1-6 5-9 9-7 2-6 9-6 11-2 3-5 10-4 12 1 4-4 12 0 14 8-6 7-40 7-46 0z", "#f7d983") + l("M15 29c3-3 5-3 8-1M27 27c3-3 6-3 9 0M40 28c3-3 6-2 8 1M22 33c4-2 6-2 9 0M36 33c4-2 6-2 9 0", "#c9822f", 2), "#a8453f"),
  "seafoodpasta-prep": bowl("#ea7445", shrimp(12, 14, 0.360) + shrimp(30, 16, 0.340, 40) + mint(35, 36), "#fff"),
  seafoodpasta: steam(32, 0) + bowl("#e9b94f", pastaTop + q("M18 32c5-5 20-7 28-1-6 6-22 7-28 1z", "#ec7a4b", 0.850) + shrimp(12, 8, 0.420, -10) + shrimp(30, 9, 0.420, 30) + mint(33, 34), "#5377b5"),
  "pumpkinloaf-prep": bowl("#ee9330", swirl(32, 27, 0.500) + dots([[20, 32], [44, 32], [38, 35]], 1.600, "#fff"), "#6d8f3c"),
  pumpkinloaf: slicedLoaf("#cf6f25", "#f3a23f", l("M12 28c6-4 14-4 20-3", "#ffd08a", 3, 0.700) + [[14, 25, 20], [22, 23, -15], [30, 26, 30], [19, 30, 70]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">` + ne(x, y, 3, 1.600, "#6f8f45") + "</g>").join("")),
  "cheesecake-prep": plate() + p("M10 34v6c0 9 44 9 44 0v-6z", "#b5763a") + e(32, 34, 22, 8, "#cf9450") + dots([[22, 33], [30, 37], [38, 32], [44, 36], [28, 30]], 1.500, "#8a5227"),
  cheesecake: plate() + p("M8 34L46 20l10 12v12L8 47z", "#fff3d6") + p("M8 43l48-3v5L8 49z", "#c08243") + p("M8 34L46 20c6 2 10 6 10 12z", "#d93b45") + p("M20 33v6c0 3 4 3 4 0v-3c0-2 4-2 4 0v7c0 3 5 3 5 0v-8z", "#d93b45") + at(strawberry, 29, 1, 0.420, 8),
  "tacos-prep": plate() + tortilla(42) + tortilla(37) + tortilla(32),
  tacos: plate() + taco(18, 6) + taco(4, 16),
  "teasalmon-prep": bowl("#8a5a34", leaf(14, 14, 0.300, -40) + leaf(31, 13, 0.300, 40) + leaf(22, 17, 0.260, 90, "#4f8a3a") + dots([[21, 33], [33, 35], [43, 32]], 1.900, "#fff"), "#5b4a44"),
  teasalmon: plate() + leaf(1, 14, 0.340, -60) + leaf(38, 6, 0.340, 50, "#83bf55") + at(salmonSlice("#c65a30", "#f0a67c"), 6, 6, 0.780) + q("M17 23c8-7 20-7 29-2-9-1-19 0-29 2z", "#7a2f14", 0.600) + l("M47 14c-3-3 0-5-2-9M53 16c-3-3 0-5-2-9", "#b79f90", 2, 0.800),
  "breadpudding-prep": plate() + breadTri(20, 36, -8) + breadTri(33, 31, 6) + breadTri(45, 37, 14) + nr(28, 31, 8, 5, 1.500, "#fbd84e"),
  breadpudding: casserole("#f3c65e", breadTri(17, 25, -14) + breadTri(28, 22, -4) + breadTri(39, 23, 6) + breadTri(49, 27, 16) + dots([[18, 34], [27, 33], [36, 35], [45, 33]], 1.900, "#6b3a22") + dots([[22, 18], [32, 16], [42, 19], [26, 26], [46, 24]], 1, "#fff"), "#f4ead9"),
  "shakshuka-prep": bowl("#d8432c", l("M19 31c4-3 8-2 10 1M35 29c4-1 7 1 9 4", "#f6c62e", 3.200) + l("M26 35c4-2 8-2 11 0", "#5ea145", 3) + dots([[32, 29], [22, 35]], 1.800, "#f58a66"), "#4a4a52"),
  shakshuka: l("M50 32h13", "#33333a", 6) + p("M4 30c0 14 10 20 25 20s25-6 25-20z", "#4a4a52") + e(29, 30, 26, 11, "#5d5d66") + ne(29, 30.500, 22, 8.500, "#d8432c") + [[19, 29], [36, 27], [30, 34]].map(([x, y]) => e(x, y, 7.500, 4.300, "#fff") + ne(x, y - 0.300, 3.200, 2.200, "#f9b233")).join("") + mint(27, 27) + mint(44, 34),
  "crepes-prep": plate() + foldedCrepe(1, 7, -8) + foldedCrepe(19, 5, 12),
  crepes: plate() + foldedCrepe(-2, 8, -8) + foldedCrepe(12, 4, 4) + foldedCrepe(24, 6, 18) + bananaSlice(20, 44) + bananaSlice(32, 46) + bananaSlice(44, 43) + l("M16 26c8 4 12-6 18 0s10-4 16 2M20 34c8 3 14-4 24 0", "#a85a18", 2.800),
  "sausagerolls-prep": plate() + roll(20, 14, "#fbeed2", "#ef9f92", "#e6cf9f") + roll(8, 26, "#fbeed2", "#ef9f92", "#e6cf9f"),
  sausagerolls: plate() + roll(20, 10, "#dd9440", "#9a4a2a", "#8f5120") + roll(24, 27, "#dd9440", "#9a4a2a", "#8f5120") + roll(5, 21, "#e3a04c", "#9a4a2a", "#8f5120"),
  // -- recipes won in board puzzles --
  syrupbiscuits: plate() + [[21, 38], [43, 38], [32, 27]].map(([x, y]) => e(x, y, 12.500, 9.500, "#e2aa58") + p(`M${x - 8} ${y - 1}c0-6 16-7 16-1 1 4-3 3-4 6s-4 2-5-1-7 0-7-4z`, "#b8661c") + ne(x - 2, y - 3.500, 3, 1.300, "#fff", 0.600)).join(""),
  shortbread: plate() + [[14, 34, -6], [27, 36, 2], [19, 23, 4], [33, 25, -4]].map(([x, y, a]) => `<g transform="rotate(${a} ${x + 9} ${y + 5})">` + r(x, y, 20, 11, 2, "#f0cd85") + dots([[x + 4, y + 3.500], [x + 10, y + 3.500], [x + 16, y + 3.500], [x + 4, y + 7.500], [x + 10, y + 7.500], [x + 16, y + 7.500]], 0.900, "#b98a3e") + "</g>").join(""),
  croque: plate() + slice(43) + cheeseLayer(38) + p("M9 36h46v4H9z", "#ef9f92") + p("M8 33c0-5 48-5 48 0v3H8z", "#dd9a4c") + p("M12 32c4-4 36-4 40 0l-3 6-5-3-6 5-6-4-7 3-6-3z", "#fbd75f") + at(friedEgg, 12, 4, 0.600),
  loadedpotato: plate() + p("M7 38C4 24 18 16 34 16s26 10 23 22-14 12-25 12S9 48 7 38z", "#b98350") + p("M13 31c4-9 34-11 40-1-4 8-10 3-14 9s-8-1-13 2-13-3-13-10z", "#fbc63f") + p("M23 27c2-6 16-7 19-1 0 5-19 6-19 1z", "#fffaf0") + dots([[28, 24], [34, 25], [38, 23], [31, 27]], 1.300, "#5ea145"),
  caprese: plate() + [[13, 40], [27, 42], [41, 41], [51, 36]].map(([x, y], i) => (i % 2 ? e(x, y, 8.500, 7, "#fffaf0") : tomatoSlice(x, y, 8))).join("") + [[20, 32], [34, 31], [46, 30]].map(([x, y], i) => (i % 2 ? tomatoSlice(x, y, 7.500) : e(x, y, 8, 6.500, "#fffaf0"))).join("") + leaf(16, 12, 0.300, -30, "#57a04a") + leaf(29, 10, 0.300, 25, "#57a04a"),
  onionsoup: steam(32, 0) + bowl("#a8632a", strands("#d99a48", "#7a431b", 1) + p("M19 28c0-7 27-9 28-1 0 5-3 4-5 7s-6-1-9 1-14 0-14-7z", "#fbc63f") + dots([[27, 26], [36, 25], [33, 30]], 1.500, "#c9822f"), "#8a5233"),
  lasagne: plate() + [44, 37, 30].map((y, i) => p(`M9 ${y - 4}h46v5H9z`, "#f7d982") + p(`M9 ${y - 1}q5 5 10 0t12 1 12-1 12 0v3H9z`, i % 2 ? "#fff1cf" : "#d2492f")).join("") + p("M7 26c2-9 48-9 50 0 0 4-4 2-6 6s-5-2-9 0-8-1-12 1-7-3-12-1-11-1-11-6z", "#fbc63f") + dots([[18, 24], [28, 22], [40, 23], [48, 26]], 1.800, "#c9702a") + mint(33, 20),
  carbonara: steam(32, 0) + bowl("#f3d98a", pastaTop + [[22, 29, 15], [35, 27, -20], [42, 33, 30], [27, 35, -8]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})">` + r(x - 4, y - 2, 8, 4.500, 1.200, "#c4473c") + l(`M${x - 3} ${y}h6`, "#fbd3bd", 1.400) + "</g>").join("") + e(32, 25, 5.500, 4, "#f9b233"), "#5d6d74"),
  surfturf: at(plate(), 0, 6) + at(p("M8 30C8 16 26 10 40 14c14 4 20 16 14 26-6 9-14 6-22 10C20 56 8 46 8 30z", "#8a4a2c") + l("M16 24l22 22M27 18l20 20M14 36l12 12", "#542715", 3.200), -1, 17, 0.600) + at(lobster("#e2513c", "#a52c20"), 25, 0, 0.620, 14) + lemonSlice(50, 51, 0.700),
  fishpie: casserole("#f7e3b0", p("M5 31c0-12 54-12 54 0-2 8-52 8-54 0z", "#dd9a45") + p("M17 28c4-5 14-6 19-1l7-4c1 4 1 7 0 10l-7-3c-5 5-15 4-19-2z", "#f0bd6b") + dots([[22, 27]], 1.200, "#7a431b") + l("M10 31c2-4 5-5 7-6M54 31c-2-4-5-5-7-6", "#a8651f", 1.800), "#5377b5"),
  toffeedoughnut: at(plate(), 0, 6) + p(ringPath(32, 33, 25, 19, 7, 4.500, -1), "#d98f42", 'fill-rule="evenodd"') + p(ringPath(32, 30, 22.500, 15.500, 7.500, 4.800, 0), "#c9741f", 'fill-rule="evenodd"') + p("M12 34c1 5 3 9 5 9s2-5 4-5 2 8 5 8 2-7 4-7z", "#c9741f") + l("M18 23c5-5 13-7 20-6", "#ffd9a0", 2.400, 0.800) + dots([[17, 30], [25, 39], [40, 39], [47, 29], [42, 21]], 1.300, "#fff6e2"),
  baconburger: at(bunBase(49) + p("M8 44h48v5H8z", "#7a3d24") + cheeseLayer(41) + p("M5 38q6-6 12 0t12 0 12 0 12 0 6-1v4q-6 5-12 0t-12 0-12 0-12 0-6 1z", "#b5402f") + l("M7 38q5-4 10 0t12 0 12 0 12 0", "#f0b48f", 1.600) + p("M8 32h48v5H8z", "#7a3d24") + lettuceLayer(30) + bunTop(28), 0, 3),
  lemontart: plate() + p("M5 35h54l-7 13H12z", "#d98f42") + e(32, 34, 28, 11, "#e2a04c") + ne(32, 34, 23, 8, "#ffe04f") + lemonSlice(32, 33, 0.750) + swirl(15, 31, 0.350) + swirl(49, 31, 0.350) + swirl(32, 24, 0.350),
  tropical: glass("#ffb52e", q("M20.500 40h23l-1.700 16H21.600z", "#f0673a", 0.850) + ice(24, 24, 10) + ice(34, 28, -14) + at(p("M8 40C10 16 54 16 56 40z", "#fbd84e") + l("M18 38l4-12M30 38V22M42 38l-4-13", "#c98d12", 2.400), 34, 1, 0.360, 30), "#5ea145") + c(17, 14, 4.500, "#c9283b"),
  chocpopcorn: popTub("#8a5233", l("M16 20c5-4 8 2 12-2s9 3 14-1 5 1 7 3", "#4a2618", 3.200)),
  fritters: plate() + [[19, 38], [44, 39], [32, 26]].map(([x, y]) => p(`M${x - 12} ${y}c-2-7 5-10 11-9 7-2 15 3 13 9 1 7-7 9-13 8-6 1-12-2-11-8z`, "#dd9a3e") + dots([[x - 5, y - 2], [x + 3, y - 4], [x + 6, y + 2], [x - 2, y + 4], [x - 8, y + 2]], 1.900, "#fbd84e") + dots([[x, y], [x + 8, y - 2]], 1.200, "#5ea145")).join(""),
  lemonripple: coupe(scoop(21, 32, 10, "#fff3b0") + scoop(43, 32, 10, "#fff3b0") + scoop(32, 22, 10.500, "#fff3b0"), l("M26 17c4-3 7 3 12 0M15 27c3-2 6 2 9 0M38 27c4-2 6 2 10 0", "#f0b52a", 2.400) + lemonSlice(48, 14, 0.650)),
  alaska: plate() + p("M10 40h44v5c0 7-44 7-44 0z", "#c98a4a") + p("M8 40C6 22 18 10 32 9s27 13 24 31c-6 5-42 5-48 0z", "#fffaf0") + l("M15 34c4-3 6 2 10-1s6 2 10-1 7 2 12-1M19 24c4-3 6 2 10-1s8 2 14-1M27 15c3-2 6 1 9 0", "#d9954a", 2.400) + p("M32 11c-5-3-3-7 0-11 3 4 5 8 0 11z", "#f0802c"),
  browniesundae: p("M12 24h40l-7 25H19z", "#cfe7ea") + q("M15 26h34l-1.500 6h-31z", "#fff6e2") + q("M16.500 32h31l-2 7h-27z", "#5a2e1b") + q("M18.500 39h27l-2 7h-23z", "#fbe9c0") + r(27, 49, 10, 5, 1, "#cfe7ea") + e(32, 57, 14, 4, "#cfe7ea") + r(12, 12, 13, 11, 2, "#6b3a22", 'transform="rotate(-14 18 18)"') + scoop(38, 23, 9, "#fff1cf") + swirl(29, 14, 0.650) + l("M26 22c4 3 7-1 10 2s7-1 11 1", "#4a2618", 2.800) + c(29, 4, 4, "#d2283b"),

  ...foodsA,
  ...foodsB,
  ...foodsC,
  ...foodsD,
  ...foodsE,
  ...foodsF, ...foodsG, ...foodsH, ...foodsI, ...foodsJ, ...foodsK, ...foodsL, ...drinks,
};
/** A cooked prawn, for use inside other pictures. */
function ART_PRAWN(f: S): S {
  return p("M50 18C40 6 14 10 12 30c-1 15 14 24 28 20l6 6c2-5 1-10-3-13-10 2-17-3-16-10 1-8 12-9 20-5 6 0 6-6 3-10z", f, 'stroke-width="3.500"') + l("M36 12c-2 5-2 9 0 13M24 16c1 5 3 8 6 11M14 28c5 0 9 2 13 4M17 42c4-2 7-4 11-4", "#fbd3bd", 3.400);
}

// -- generators: open crates, carts and cabinets in bistro teal ---------------
const TEAL = "#2f6f73";
Object.assign(ART, {
  "g-pantry": r(7, 4, 50, 56, 4, TEAL) + nr(11, 8, 42, 48, 2, "#f4ead9") + l("M11 31h42", TEAL, 4) + at(p("M14 14h36l3 10-2 34H13l-2-34z", "#fff") + nr(16, 28, 32, 18, 3, "#7fb2b5"), 12, 11, 0.320) + at(chocBar(), 32, 10, 0.330) + p("M15 42h12v12H15zM15 42l2-4h8l2 4", "#fbcf5a") + p("M34 40h14v14H34z", "#f3c9c4") + r(33, 36, 16, 5, 1.500, "#d2504a"),
  "g-veg": leaf(2, 0, 0.560, -30) + at(tomato, 32, 6, 0.440) + leaf(12, -2, 0.560, 0, "#8cc65c") + at(at(p("M20 24c4-6 20-6 24 0 3 12-6 30-12 36-6-6-15-24-12-36z", "#f0852d"), 0, 0), 22, 8, 0.440, 200) + p("M5 30h54v26H5z", "#c98d4e") + l("M5 38.500h54M5 47h54", "#8a5a2b", 2.200) + nr(8, 31, 5, 24, 0, "#a86f35") + nr(51, 31, 5, 24, 0, "#a86f35") + r(22, 36, 20, 13, 2, TEAL) + q("M32 46c-6-3-6-7 0-8 6 1 6 5 0 8z", "#8cc65c") + l("M5 30h54v26H5z"),
  "g-fruit": l("M9 28V14M55 28V14", INK, 4) + p("M4 16l6-11h44l6 11c-2 6-9 6-11 0-2 6-9 6-11 0-2 6-10 6-12 0-2 6-9 6-11 0-2 6-9 6-11 0z", "#5ea145") + q("M15 16l3-10h9l-1 10c-2 5-9 5-11 0zM38 16L37 6h9l3 10c-2 5-9 5-11 0z", "#fff6e2", 0.900) + at(cornCob(), 4, 20, 0.340, -30) + at(strawberry, 24, 22, 0.260) + at(lemonShape, 38, 22, 0.300) + p("M5 38h54l-4 19H9z", "#c98d4e") + l("M7 47h50", "#8a5a2b", 2.200) + l("M23 38v19M41 38v19", "#8a5a2b", 2.200),

  // -- devices: steel and copper --
  "d-coffee": r(10, 4, 44, 14, 4, "#d2504a") + r(14, 18, 36, 34, 0, "#8fa3aa") + nr(18, 22, 28, 28, 2, "#4a565b") + r(25, 18, 14, 7, 2, "#cfd9dc") + l("M32 25v6", "#6f3d24", 3) + p("M24 34h16c0 8-2 12-5 12h-6c-3 0-5-4-5-12z", "#fff") + r(7, 50, 50, 9, 3, "#cfd9dc") + c(19, 11, 2.600, "#fbcf3e") + c(28, 11, 2.600, "#fff") + nr(36, 9, 12, 4, 2, "#fff", 0.600),
  "d-oven": r(5, 5, 54, 54, 5, "#cfd9dc") + nr(9, 9, 46, 9, 2, "#8fa3aa") + c(16, 13.500, 3, "#fff") + c(26, 13.500, 3, "#fff") + nr(38, 11, 13, 5, 1, "#ff9d4a") + r(10, 24, 44, 30, 4, "#5a3a2c") + nr(15, 30, 34, 19, 3, "#ffb454") + at(loaf, 21, 28, 0.360) + l("M15 24h34", "#fff", 3.400) + l("M15 48h34", "#8a5233", 2),
  "d-pan": l("M44 40l16 14", INK, 9) + l("M45 41l14 12", "#8a5233", 5) + e(27, 29, 25, 20, "#4a565b") + ne(27, 28, 20, 15.500, "#2f393d") + l("M14 22c3-5 8-8 13-8", "#8fa3aa", 3) + dots([[22, 32], [32, 26], [34, 34]], 1.600, "#8fa3aa"),
  "d-board": r(6, 12, 46, 42, 6, "#d9a562") + l("M12 22h34M12 32h34M12 43h30", "#b57e3c", 1.800) + c(44, 19, 3, "#f6ead7") + `<g transform="rotate(38 40 34)">` + p("M34 4h10v34c0 4-10 2-10-6z", "#dfe9ec") + r(35, 38, 8, 20, 3, "#54291a") + "</g>",
  "d-pot": e(32, 58, 22, 3, "#c9b28a") + l("M8 32H2M56 32h6", INK, 5) + p("M8 26h48v24c0 9-48 9-48 0z", "#c8733c") + q("M13 32c1 10 2 16 5 20-4-1-6-3-6-6z", "#fff", 0.350) + e(32, 26, 24, 7, "#e0935c") + ne(32, 26.500, 19, 4.600, "#7a3f1f") + l("M40 26C42 14 46 8 52 5", INK, 6) + l("M40 26C42 14 46 8 52 5", "#d9a562", 3.200) + dots([[24, 26], [30, 27.500], [35, 25.500]], 2, "#f0b27a"),
  "d-grill": l("M16 42l-6 18M48 42l6 18M32 46v12", INK, 4) + p("M6 26h52c0 16-10 22-26 22S6 42 6 26z", "#3f4a4f") + e(32, 26, 26, 8, "#5d6b71") + ne(32, 26.500, 22, 5.500, "#e8602c") + l("M14 24v5M20 22v8.500M26 21v11M32 21v11M38 21v11M44 22v8.500M50 24v5", "#23292c", 2.400) + q("M20 16c-3-5 3-6 1-12 6 4 6 9 3 12zM36 14c-3-4 3-6 1-11 6 4 6 8 3 11z", "#ff9d4a"),
  "d-fryer": l("M44 16L60 6", INK, 6) + l("M44 16L60 6", "#54291a", 3) + r(6, 26, 52, 32, 5, "#cfd9dc") + p("M12 14h36v18H12z", "#e6eef0") + l("M18 14v18M24 14v18M30 14v18M36 14v18M42 14v18M12 20h36M12 26h36", "#8fa3aa", 1.600) + fry(18, 6, 16, -8) + fry(26, 4, 18, 6) + fry(34, 6, 16, -4) + nr(8, 28, 48, 7, 2, "#f0b32f") + l("M8 36h48") + c(20, 47, 5, "#d2504a") + l("M20 47v-4", "#fff", 2) + nr(32, 43, 18, 7, 2, "#8fa3aa"),
  "d-blender": r(20, 2, 24, 7, 2, "#54291a") + p("M14 9h36l-5 32H19z", "#d9eef0") + q("M17 22h30l-3 17H20z", "#f48a9b") + l("M14 9h36l-5 32H19z") + p("M49 14c10 0 9 18-2 18", "none", 'stroke-width="3.400"') + l("M21 14l3 22", "#fff", 3) + p("M16 41h32l5 18H11z", "#d2504a") + c(32, 51, 4.500, "#fff") + l("M32 51l2-3", INK, 2) + c(20, 52, 1.600, "#fbcf3e"),
  "d-popper": r(8, 12, 48, 34, 2, "#d9eef0") + p("M5 12C7 3 57 3 59 12z", "#d2504a") + p("M22 15h20l-3 9H25z", "#8fa3aa") + [[16, 40], [26, 41], [36, 40], [47, 41], [21, 34], [32, 34], [42, 34]].map(([x, y]) => puff(x, y, 0.800)).join("") + l("M8 12h48v34H8z") + r(5, 46, 54, 9, 2, "#d2504a") + nr(10, 48.500, 44, 3.500, 1.500, "#fbcf3e") + c(16, 58, 4, "#54291a") + c(48, 58, 4, "#54291a"),
  "d-freezer": p("M5 24h54v28c0 4-2 6-6 6H11c-4 0-6-2-6-6z", "#e9f3f4") + p("M5 24l5-13h44l5 13z", "#9cc7cb") + e(18, 19, 7, 3.600, "#fff3cd") + e(32, 19, 7, 3.600, "#f48a9b") + e(46, 19, 7, 3.600, "#8a5233") + l("M32 32v20M23 37l18 10M41 37L23 47M32 36l-4-3M32 36l4-3M32 48l-4 3M32 48l4 3", "#5fa3aa", 2.800),

  // -- things that are not on the board --
  storage: r(6, 6, 52, 52, 4, "#a86f35") + nr(10, 10, 44, 20, 2, "#f4ead9") + nr(10, 34, 44, 20, 2, "#f4ead9") + p("M15 17h12v13H15z", "#7fb2b5") + p("M33 14h14v16H33z", "#fbcf5a") + p("M16 40h16v14H16z", "#d2504a") + p("M38 44h11v10H38z", "#6fae4b"),
  table: l("M32 34v22M20 58h24", INK, 5) + e(32, 30, 28, 10, "#fff") + p("M4 30c4 14 8 6 12 10s10 1 16 1 12 3 16-1 8 4 12-10c-4 13-52 13-56 0z", "#d2504a") + at(cup("#4a2412"), 20, 8, 0.380),
  bin: p("M14 20h36l-4 38H18z", "#8fa3aa") + l("M24 28l2 22M32 28v22M40 28l-2 22", "#5d6b71", 3) + r(9, 12, 46, 8, 3, "#cfd9dc") + r(25, 6, 14, 7, 3, "#cfd9dc"),
  undo: p("M26 10L8 26l18 16V32c14-2 22 4 26 18 6-20-4-32-26-32z", "#fbcf5a"),
  coin: c(32, 32, 26, "#fbc63f") + ne(32, 32, 19, 19, "#fddb74") + p("M22 40c0-14 20-14 20 0zM20 40h24M32 26v-3", "#e09a22"),
  book: p("M8 12c10-4 18-2 24 4 6-6 14-8 24-4v40c-10-4-18-2-24 4-6-6-14-8-24-4z", "#fffaf0") + l("M32 16v40", INK, 2.200) + l("M14 22c5-1 9 0 13 2M14 31c5-1 9 0 13 2M50 22c-5-1-9 0-13 2M50 31c-5-1-9 0-13 2M50 40c-5-1-9 0-13 2", "#c9b28a", 2.600) + c(20, 43, 4, "#e4553d"),
  shop: p("M8 26h48v30H8z", "#f4ead9") + p("M4 24l6-14h44l6 14c-2 7-9 7-11 0-2 7-9 7-11 0-2 7-10 7-12 0-2 7-9 7-11 0-2 7-9 7-11 0z", "#d2504a") + p("M14 36h14v20H14z", "#8a5233") + r(34, 36, 16, 12, 2, "#9cc7cb"),
  gear: p("M27 6h10l2 8 5 2 7-4 6 8-5 6 1 6 7 4-3 9-8-1-4 4 1 8-9 3-5-6h-4l-5 6-9-3 1-8-4-4-8 1-3-9 7-4 1-6-5-6 6-8 7 4 5-2z", "#b9cbd0") + c(32, 32, 9, "#fffaf0"),
});

const cache = new Map<string, string>();
/** The full SVG element for an item. */
export function svg(id: string): string {
  let s = cache.get(id);
  if (!s) {
    s = frame(ART[id] ?? c(32, 32, 20, "#f0f"));
    cache.set(id, s);
  }
  return s;
}
export const hasArt = (id: string): boolean => id in ART;

/** For tools/render-art.mjs, which paints everything here into public/art. */
export const ART_IDS = Object.keys(ART);
