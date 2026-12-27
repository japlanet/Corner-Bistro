// Turns the line drawings in src/art/art.ts into lit, shaded pictures.
//
//   node tools/render-art.mjs            writes public/art/*.webp and stamps the version
//   node tools/render-art.mjs --sheet    also writes contact sheets to tools/out/ for review
//   node tools/render-art.mjs --preview src/art/foods-a.ts out.png [id ...]
//                                        paints only that file's drawings, large and small, into one picture
//
// Each outlined shape gets a gradient, a rim of light, a soft inner shadow, a glint and
// (for baked things) some texture. That takes heavy SVG filters, which Safari draws
// unreliably, so it is done once here, in headless Chrome, and the game only shows pictures.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const { person, PEOPLE_COUNT } = await import(path.join(ROOT, "src/art/people.ts"));

const { scene, SCENE } = await import(path.join(ROOT, "src/art/scene.ts"));
const { LOOKS } = await import(path.join(ROOT, "src/art/looks.ts"));
const scenes = { scene, ...Object.fromEntries(Object.entries(LOOKS).map(([id, s]) => [`scene-${id}`, s])) };

const { PUZZLE_DISHES } = await import(path.join(ROOT, "src/game/content.ts"));
const PRIZES = Object.values(PUZZLE_DISHES);
const [, , mode, previewFile, previewOut, ...previewIds] = process.argv;
const preview = mode === "--preview";
let jobs;
if (preview) {
  const { frame } = await import(path.join(ROOT, "src/art/kit.ts"));
  jobs = Object.fromEntries(Object.entries((await import(path.resolve(previewFile))).default).filter(([id]) => !previewIds.length || previewIds.includes(id)).map(([id, s]) => [id, frame(s)]));
} else {
  const { svg, ART_IDS } = await import(path.join(ROOT, "src/art/art.ts"));
  jobs = Object.fromEntries(ART_IDS.map(id => [id, svg(id)]));
  for (let i = 0; i < PEOPLE_COUNT; i++) jobs[`face-${i}`] = person(i);
}

/** Runs inside the page. */
async function paint(jobs, ITEM_SIZE, scenes, SCENE) {
  const NS = "http://www.w3.org/2000/svg";
  const INK = "#4a2c22";
  const GRAINY = new Set("syrupbiscuits shortbread loadedpotato fishpie toffeedoughnut baconburger lemontart fritters tealoaf pumpkinloaf wakeup oniontart steaksandwich sausagerolls cheesecake-prep bean4 pastry bagel salmonbagel choux crisppastry softtortilla rawkiev breakfastroll chickenbacon blt chickenburger bbqburger prawnroll fishburger baguette meatballsub benedict pestochicken quesadilla mushcheeseburger tandooriwrap truffleburger brisketroll eggsroyale smokeburger hamcroissant cuban briebaguette pulledroll philly muffuletta towerburger salamipizza margherita fourcheese calzone avobreakfast grandpancakes victoria profiteroles gingerhouse custardtart walnutcake baklavasundae croquembouche millefeuille churrosundae lemonmeringue hummingbird pumpkinpie dessertboard hightea breakfasttray pasty chickenpie chickenwaffles friedchicken chickenchips crispychicken kiev katsu root4 bread croissant choccroissant cookie muffin cake strawberrycake buns cheesesandwich deli pizza frenchtoast grilledcheese bakedpotato burger cheeseburger hotdog rings batteredfish fishchips doughnut chocdoughnut cherrypie jamtoast rawfries rawrings egg4 corn3 g-veg g-fruit d-board storage pancakes syruppancakes berrypancakes carrotcake bananabread gingerbread churros strawberrytart pineapplepizza garlicbread spinachpie waffles berrywaffles panini hashbrown mushburger icewaffles nuttoast almondbiscuits honeycake granola limepie naan garlicnaan currynaan mushpizza baklava coconutcake orangecake lobsterroll almondcroissant trufflefries coconutprawns brownies honeywaffles celebrationcake mushpie pestopizza breakfastwaffles wellington chocorange trufflepizza pralinecroissant toad spicebuns samosas toffeepudding springrolls club scampi fishcakes bruschetta avotoast cheesyfries d-clay g-market g-island oats crumbs lasagnesheets oatsmoothie carrotcakesmoothie honeyoatshake cookieshake oatcookies flapjacks batter scones choccookies lemoncake applepie bluebmuffin applecrumble creamscone toffeeapples chocstrawberries rasptart marshsquares smores eclairs cinnamonrolls peachcobbler blackbcrumble redvelvet marmalade bakedapples marmaladetoast poachedpears jamdoughnut banoffee etonmess peartart peanutcookies pecanpie pistbaklava bluebcheesecake raspcake caramelcheesecake peachcake frostedcarrot passioncake pistcake fruitcake chocwaffles applepancakes bluebpancakes quiche eggsontoast quailtoast beanpatty saladsandwich crabsandwich tunasandwich eggsandwich hamsandwich pastramisandwich chickbacon baconpatty mushpatty grilledpork falafel pulledpork caesarwrap fishtacos falafelwrap beanburger bluecheeseburger pulledporkbun banhmi prosciuttobaguette seafoodpizza vegpizza goatpizza summerrolls beansontoast crabcakes tunarolls crabrolls duckpancakes tealoaf-prep steaksandwich-prep cottagepie-prep tacos-prep picnic".split(" "));
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const css = c => "#" + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const full = h => (h.length === 4 ? "#" + [...h.slice(1)].map(c => c + c).join("") : h);
  const hsl = ([r, g, b]) => {
    const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, L = (M + m) / 510;
    const H = !d ? 0 : M === r ? (((g - b) / d + 6) % 6) * 60 : M === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
    return [H, d ? d / 255 / (1 - Math.abs(2 * L - 1)) : 0, L];
  };
  const fromHsl = (h, s, l) => {
    const a = s * Math.min(l, 1 - l);
    return css([0, 8, 4].map(n => 255 * (l - a * Math.max(-1, Math.min((n + h / 30) % 12 - 3, 9 - ((n + h / 30) % 12), 1)))));
  };
  /** Lit (1), plain (0) and shaded (-1) versions of a colour. Light leans yellow, shade leans red, and neither goes grey. */
  const tone = (c, k) => {
    const [h, s, l] = hsl(c);
    if (s < 0.2 || l > 0.9) return k > 0 ? css(mix(c, [255, 255, 255], 0.5)) : k < 0 ? css(mix(c, l > 0.7 ? (c[0] - c[2] > 14 ? [225, 170, 110] : [150, 165, 205]) : [20, 25, 50], 0.28)) : css(c);
    const warm = h < 70 || h > 320;
    const S = l > 0.8 ? s * 0.92 : Math.min(1, s * 1.12 + 0.03);
    if (k > 0) return fromHsl(warm && h < 70 ? h + 5 : h, S, l + (1 - l) * 0.24);
    if (k < 0) return fromHsl(warm && h < 70 ? Math.max(2, h - 9) : h, S, l * 0.76);
    return fromHsl(h, S, l);
  };
  const FILTER = (id, gloss, grain, shade = "#8a1c08", depth = 0.34) => `
    <filter id="${id}" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
      ${grain ? `<feTurbulence type="fractalNoise" baseFrequency=".34" numOctaves="3" seed="4" result="n"/>
      <feColorMatrix in="n" values="0 0 0 0 .36  0 0 0 0 .16  0 0 0 0 .05  0 ${grain} 0 0 ${-grain * 0.47}" result="n2"/>
      <feComposite in="n2" in2="SourceAlpha" operator="in" result="grain"/>` : ""}
      <feOffset in="SourceAlpha" dx="-2.600" dy="-3.800"/><feGaussianBlur stdDeviation="2.600" result="o1"/>
      <feComposite in="SourceAlpha" in2="o1" operator="out" result="sh"/>
      <feFlood flood-color="${shade}" flood-opacity="${depth}"/><feComposite in2="sh" operator="in" result="shade"/>
      <feOffset in="SourceAlpha" dx="1.700" dy="2.200"/><feGaussianBlur stdDeviation="1.300" result="o2"/>
      <feComposite in="SourceAlpha" in2="o2" operator="out" result="rm"/>
      <feFlood flood-color="#fff8e0" flood-opacity="${0.35 + gloss * 0.3}"/><feComposite in2="rm" operator="in" result="rim"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="3.200" result="bump"/>
      <feSpecularLighting in="bump" surfaceScale="5" specularConstant="${0.12 + gloss * 0.62}" specularExponent="${gloss > 0.5 ? 26 : 12}" lighting-color="#fffaf0" result="sp"><feDistantLight azimuth="236" elevation="52"/></feSpecularLighting>
      <feComposite in="sp" in2="SourceAlpha" operator="in" result="glint"/>
      <feMerge><feMergeNode in="SourceGraphic"/>${grain ? '<feMergeNode in="grain"/>' : ""}<feMergeNode in="shade"/><feMergeNode in="rim"/><feMergeNode in="glint"/></feMerge>
    </filter>`;
  const stage = document.body.appendChild(document.createElement("div"));
  const out = {};
  for (const [id, markup] of Object.entries(jobs)) {
    stage.innerHTML = markup;
    const el = stage.firstChild;
    el.setAttribute("width", 400);
    const g = document.createElementNS(NS, "g");
    g.append(...el.childNodes);
    el.append(g);
    const defs = {};
    for (const s of g.querySelectorAll("path,ellipse,circle,rect")) {
      const stroke = s.getAttribute("stroke");
      let f = s.getAttribute("fill");
      if (stroke === INK && (!f || f === "none")) {
        s.setAttribute("stroke", "#6b3f2c");
        if (s.getAttribute("stroke-width") === "2.2") s.setAttribute("stroke-width", "1.5");
      }
      if (!/^#/.test(f ?? "")) continue;
      f = full(f);
      const c = hex(f);
      const [h, sat, L] = hsl(c);
      const outlined = !!stroke && stroke !== "none";
      const key = f.slice(1);
      defs[key] ??= `<linearGradient id="g${key}" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${tone(c, 1)}"/><stop offset=".5" stop-color="${tone(c, 0)}"/><stop offset="1" stop-color="${tone(c, -1)}"/></linearGradient>`;
      if (!outlined) {
        if (s.getAttribute("opacity") === "1" && f !== "#ffffff") s.setAttribute("fill", `url(#g${key})`);
        continue;
      }
      s.setAttribute("fill", `url(#g${key})`);
      s.setAttribute("stroke", sat < 0.2 || L > 0.9 ? css(mix(c, [70, 65, 95], 0.55)) : fromHsl(h < 60 ? Math.max(4, h - 10) : h, Math.min(1, sat * 0.95), L * 0.45));
      s.setAttribute("stroke-width", (parseFloat(s.getAttribute("stroke-width")) * 0.6).toFixed(2));
      const baked = GRAINY.has(id) && h > 22 && h < 42 && sat > 0.3 && L > 0.35 && L < 0.75;
      const china = sat < 0.25 || L > 0.9;
      const b = s.getBBox();
      if (Math.min(b.width, b.height) > 1.5) s.setAttribute("filter", `url(#${baked ? "baked" : china ? (L < 0.75 ? "steel" : c[0] - c[2] > 14 ? "cream" : "china") : id.startsWith("face-") ? "skin" : "gloss"})`);
    }
    // Fill the square: small drawings grow a little, tall ones are never cut off.
    const face = id.startsWith("face-");
    const SIZE = face ? 264 : ITEM_SIZE;
    const b = face ? { x: 1, y: -1, width: 62, height: 65 } : g.getBBox();
    const pad = face ? 0 : Math.max(4, ...[...g.querySelectorAll("[stroke-width]")].map(e => e.getAttribute("stroke-width") / 2 + 1.5));
    const side = face ? 66 : Math.max(b.width + pad * 2, b.height + pad * 2, 54);
    const x = b.x + b.width / 2 - side / 2;
    const y = face ? b.y : b.y + b.height / 2 - side / 2;
    const shadow = face ? "" : `<filter id="drop" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx=".6" dy="1.500" stdDeviation="1.100" flood-color="#3a1c10" flood-opacity=".42"/></filter>`;
    const doc = `<svg xmlns="${NS}" width="${SIZE * 2}" height="${SIZE * 2}" viewBox="${x} ${y} ${side} ${side}"><defs>${Object.values(defs).join("")}${FILTER("gloss", 0.75, 0)}${FILTER("china", 0.5, 0, "#4a5a9a", 0.32)}${FILTER("steel", 0.6, 0, "#10182c", 0.4)}${FILTER("skin", 0.12, 0, "#7a2c18", 0.17)}${FILTER("cream", 0.45, 0, "#b0702c", 0.36)}${FILTER("baked", 0.25, 1)}${shadow}</defs><g ${face ? "" : 'filter="url(#drop)"'}>${g.innerHTML}</g></svg>`;
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(doc);
    await img.decode();
    // Draw at double size, then halve: smoother edges than drawing small.
    const big = Object.assign(document.createElement("canvas"), { width: SIZE * 2, height: SIZE * 2 });
    big.getContext("2d").drawImage(img, 0, 0, SIZE * 2, SIZE * 2);
    const small = Object.assign(document.createElement("canvas"), { width: SIZE, height: SIZE });
    const k = small.getContext("2d");
    k.imageSmoothingQuality = "high";
    k.drawImage(big, 0, 0, SIZE, SIZE);
    out[id] = small.toDataURL("image/webp", 0.88).split(",")[1];
  }
  for (const [id, markup] of Object.entries(scenes)) {
    const back = new Image();
    back.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup);
    await back.decode();
    const wide = Object.assign(document.createElement("canvas"), SCENE);
    wide.getContext("2d").drawImage(back, 0, 0);
    out[id] = wide.toDataURL("image/webp", 0.85).split(",")[1];
  }
  document.body.innerHTML = "";
  const pre = document.body.appendChild(document.createElement("pre"));
  pre.id = "done";
  pre.textContent = JSON.stringify(out);
}

const chrome = (dir, args) => execFileSync(CHROME, ["--headless=new", `--user-data-dir=${dir}/profile-${Math.random().toString(36).slice(2)}`, "--force-device-scale-factor=1", "--hide-scrollbars", ...args], { maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"], timeout: 110000 });

const tmp = mkdtempSync(path.join(tmpdir(), "bistro-art-"));
try {
  const page = path.join(tmp, "page.html");
  writeFileSync(page, `<!DOCTYPE html><meta charset="utf-8"><body><script>const jobs=${JSON.stringify(jobs).replace(/</g, "\\u003c")};(${paint})(jobs,208,${JSON.stringify(preview ? {} : scenes).replace(/</g, "\\u003c")},${JSON.stringify(SCENE)}).catch(e=>{document.body.textContent="FAILED "+e.stack})</script>`);
  const dom = String(chrome(tmp, ["--virtual-time-budget=100000", "--dump-dom", "file://" + page]));
  const json = dom.match(/<pre id="done">([^<]*)<\/pre>/)?.[1];
  if (!json) throw new Error("Chrome did not finish: " + dom.slice(-600));
  const pics = JSON.parse(json);
  if (preview) {
    const html = path.join(tmp, "preview.html");
    const n = Object.keys(pics).length;
    writeFileSync(html, `<body style="margin:0;background:#fff6e4;display:grid;grid-template-columns:repeat(7,180px);font:12px sans-serif;text-align:center">${Object.entries(pics).map(([id, b]) => `<div><img width=130 src="data:image/webp;base64,${b}"><img width=40 src="data:image/webp;base64,${b}"><br>${id}</div>`).join("")}`);
    chrome(tmp, [`--screenshot=${path.resolve(previewOut)}`, `--window-size=1260,${Math.ceil(n / 7) * 150 + 10}`, "file://" + html]);
    console.log(`${n} drawings in ${previewOut}`);
    process.exitCode = 0;
  } else {
  const dir = path.join(ROOT, "public/art");
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(dir)) if (f.endsWith(".webp") && !pics[f.slice(0, -5)]) rmSync(path.join(dir, f));
  const hash = createHash("sha256");
  let bytes = 0;
  // A picture that comes out the same keeps its version, so nobody downloads it again.
  const listed = path.join(dir, "list.json");
  const before = existsSync(listed) ? JSON.parse(readFileSync(listed, "utf8")) : {};
  const list = {};
  for (const [id, b64] of Object.entries(pics)) {
    const buf = Buffer.from(b64, "base64");
    hash.update(id).update(buf);
    const file = path.join(dir, `${id}.webp`);
    const same = before[id] && existsSync(file) && readFileSync(file).equals(buf);
    list[id] = same ? before[id] : createHash("sha256").update(buf).digest("hex").slice(0, 8);
    bytes += buf.length;
    writeFileSync(path.join(dir, `${id}.webp`), buf);
  }
  const version = hash.digest("hex").slice(0, 10);
  writeFileSync(path.join(dir, "list.json"), JSON.stringify(list));
  writeFileSync(path.join(ROOT, "src/art/version.ts"), `// Written by tools/render-art.mjs.\nexport const ART_VERSION = "${version}";\n`);
  const sw = path.join(ROOT, "public/sw.js");
  writeFileSync(sw, readFileSync(sw, "utf8").replace(/const ART = "[^"]*"/, `const ART = "${version}"`));
  console.log(`${Object.keys(pics).length} pictures, ${(bytes / 1024).toFixed(0)} KB, version ${version}`);

  if (process.argv.includes("--sheet")) {
    const outDir = path.join(ROOT, "tools/out");
    mkdirSync(outDir, { recursive: true });
    const faces = path.join(tmp, "faces.html");
    writeFileSync(faces, `<body style="margin:0;background:#e9c288;display:grid;grid-template-columns:repeat(6,210px)">${Object.keys(pics).filter(i => i.startsWith("face-")).map(i => `<img width=206 src="file://${dir}/${i}.webp">`).join("")}`);
    chrome(tmp, [`--screenshot=${outDir}/faces.png`, "--window-size=1260,650", "file://" + faces]);
    const specials = path.join(tmp, "specials.html");
    writeFileSync(specials, `<body style="margin:0;background:#f7ead3;display:grid;grid-template-columns:repeat(8,155px);font:12px sans-serif;text-align:center">${Object.keys(pics).filter(i => PRIZES.includes(i)).map(i => `<div><img width=150 src="file://${dir}/${i}.webp"><br>${i}</div>`).join("")}`);
    chrome(tmp, [`--screenshot=${outDir}/specials.png`, "--window-size=1240,680", "file://" + specials]);
    const ids = Object.keys(pics);
    for (let n = 0; n * 60 < ids.length; n++) {
      const sheet = path.join(tmp, `sheet${n}.html`);
      writeFileSync(sheet, `<body style="margin:0;background:#f7ead3;display:grid;grid-template-columns:repeat(10,130px);font:12px sans-serif;text-align:center">${ids.slice(n * 60, n * 60 + 60).map(i => `<div><img width=112 src="file://${dir}/${i}.webp"><br>${i}</div>`).join("")}`);
      chrome(tmp, [`--screenshot=${outDir}/sheet${n + 1}.png`, "--window-size=1300,820", "file://" + sheet]);
    }
  }
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
