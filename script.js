"use strict";
(() => {
const $ = s => document.querySelector(s);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const lerp = gsap.utils.interpolate, rand = gsap.utils.random;
const INK = "#1b1820";

/* =====================================================================
   ARTWORK
   Engraving is drawn as families of lines that follow a form: each line is
   a blend between the two cubic curves (8 numbers each) that bound it.
   ===================================================================== */
const mix = (A, B, t) => A.map((a, i) => a + (B[i] - a) * t);
const curve = c => `M${c[0].toFixed(1)} ${c[1].toFixed(1)}C${c.slice(2).map(n => n.toFixed(1)).join(" ")}`;
function hatch(A, B, n, w0, w1, dash = "") {
  let s = "";
  for (let i = 1; i < n; i++) s += `<path d="${curve(mix(A, B, i / n))}" stroke-width="${(w0 + (w1 - w0) * i / n).toFixed(2)}" ${dash && i % 2 ? `stroke-dasharray="${dash}"` : ""}/>`;
  return `<g fill="none" stroke="${INK}">${s}</g>`;
}
function pointOn(c, t) {
  const u = 1 - t, p = i => u * u * u * c[i] + 3 * u * u * t * c[i + 2] + 3 * u * t * t * c[i + 4] + t * t * t * c[i + 6];
  return [p(0), p(1)];
}
/* rows of small overlapping feathers between two curves */
function scales(A, B, rows, cols, r, fill, sw = .8) {
  let s = "";
  for (let j = rows; j >= 0; j--) for (let i = 0; i <= cols; i++) {
    const c = mix(A, B, i / cols), t = (j + (i % 2) * .5) / rows;
    if (t > 1) continue;
    const [x, y] = pointOn(c, t), [x2, y2] = pointOn(c, Math.min(1, t + .02)), [x1, y1] = pointOn(c, Math.max(0, t - .02));
    const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    s += `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)}) scale(${r})" d="M-1.300-1C.4-1.100 1 -.5 1 0S.4 1.100-1.300 1M-.7-.4H.5M-.7 .4H.5"/>`;
  }
  return `<g fill="${fill}" stroke="${INK}" stroke-width="${sw}" vector-effect="non-scaling-stroke">${s.replaceAll("<path", '<path vector-effect="non-scaling-stroke"')}</g>`;
}
/* one flight feather, pointing along +x */
function feather(x, y, angle, len, w, fill) {
  let barbs = "";
  for (let i = len * .3; i < len * .93; i += 5.5) barbs += `M${i.toFixed(1)} 0l6 ${(-w * .5).toFixed(1)}M${i.toFixed(1)} 0l5 ${(w * .34).toFixed(1)}`;
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})" stroke="${INK}" fill="none">
    <path fill="${fill}" stroke-width="1.300" d="M0 ${-w * .3}C${len * .3} ${-w * .7} ${len * .8} ${-w * .66} ${len} ${-w * .1}C${len} ${w * .3} ${len * .8} ${w * .5} 0 ${w * .4}Z"/>
    <path stroke-width=".55" d="${barbs}"/><path stroke-width="1.200" d="M0 0H${len * .97}"/></g>`;
}
/* The pigeon is a paper puppet: every joint is its own layer, so moving one
   only shifts it on the graphics chip and never redraws the engraving. */
const art = inner => `<svg viewBox="0 0 420 380">${inner}</svg>`;
const joint = (id, inner) => `<span class="joint" id="${id}">${inner}</span>`;
function wing(id, far) {
  const pale = far ? "#8c909c" : "#d8d5ca", mid = far ? "#747987" : "#b9bbc0", dark = far ? "#4b505f" : "#6c7280";
  const S = [242, 178], W = [208, 88];
  let sec = "", secCov = "", prim = "", primCov = "";
  for (let i = 0; i <= 7; i++) {
    const t = i / 7, x = lerp(S[0] - 6, W[0], t), y = lerp(S[1], W[1], t), a = lerp(-194, -160, t);
    sec += feather(x, y, a, lerp(84, 108, t), 21, mid);
    secCov += feather(x + 4, y, a, 52, 19, pale);
  }
  for (let i = 0; i <= 9; i++) {
    const t = i / 9, x = lerp(W[0], 222, t), y = lerp(W[1] + 4, 66, t), a = lerp(-160, -84, t);
    prim += feather(x, y, a, lerp(110, 158, Math.sin(t * 2.200)), 19, i % 2 ? dark : mid);
    primCov += feather(x + 2, y + 2, a, 50, 17, pale);
  }
  return joint(id, joint(id + "Hand", art(`${prim}${primCov}
      <path fill="${pale}" stroke="${INK}" stroke-width="1.300" d="M198 96C202 74 216 56 232 36 234 54 232 74 222 92Z"/>`)) + art(`${sec}${secCov}
    <path fill="${pale}" stroke="${INK}" stroke-width="1.400" d="M262 194C266 156 246 116 226 84 216 76 200 82 198 94 212 122 218 154 220 190Z"/>
    ${hatch([256, 188, 260, 156, 242, 118, 222, 86], [224, 188, 222, 154, 216, 122, 202, 96], 7, .5, 1)}`));
}

function drawPigeon() {
  const back = [226, 128, 206, 168, 150, 198, 90, 248], belly = [292, 128, 350, 214, 280, 312, 104, 262];
  const neckL = [238, 82, 236, 112, 226, 136, 206, 166], neckR = [292, 96, 296, 124, 312, 146, 316, 176];
  const wingTop = [262, 160, 226, 140, 150, 170, 44, 306], wingLow = [270, 176, 270, 250, 180, 280, 44, 306];
  const body = "M226 128C206 168 150 198 90 248 100 268 140 288 188 291 246 294 292 268 310 226 322 194 312 158 292 128Z";
  const wingShape = "M262 160C226 138 150 170 44 306 180 284 276 254 272 180 271 172 268 165 262 160Z";
  const leg = (x, far) => `<g stroke="${INK}" stroke-width="1.200" fill="${far ? "#7c3f3a" : "#b4594c"}">
    <path d="M${x - 5} 290H${x + 5}L${x + 4} 338 ${x + 30} 345Q${x + 36} 350 ${x + 29} 351L${x + 3} 349 ${x + 18} 356Q${x + 20} 361 ${x + 13} 360L${x - 4} 351 ${x - 20} 354Q${x - 25} 352 ${x - 20} 349L${x - 5} 341Z"/>
    <path fill="none" stroke-width=".7" d="M${x - 5} 298H${x + 4}M${x - 5} 306H${x + 4}M${x - 5} 314H${x + 4}M${x - 5} 322H${x + 4}M${x - 5} 330H${x + 4}M${x + 10} 341v7M${x + 18} 343v7M${x - 11} 344v6"/>
    <path fill="${far ? "#777b88" : "#c3c4c5"}" d="M${x - 22} 268H${x + 20}Q${x + 14} 296 ${x + 5} 302L${x + 2} 296 ${x - 2} 304 ${x - 6} 297Q${x - 16} 292 ${x - 22} 268Z"/></g>`;
  let tail = "";
  [[-17, 0], [-10, 1], [-4, 0], [3, 1], [10, 0]].forEach(([a, d], i) => tail += `<span class="joint tailFeather">${art(feather(128, 246 + i * 2, 154 - a, 124, 21, d ? "#7b818e" : "#a9acb3"))}</span>`);
  $("#pigeonArt").innerHTML = joint("pg", `
    ${wing("farWing", true)}
    ${joint("legs", joint("farLeg", art(leg(258, true))) + joint("nearLeg", art(leg(226, false))))}
    ${joint("torso", `
      ${joint("tail", tail)}
      ${art(`<clipPath id="cBody"><path d="${body}"/></clipPath><path d="${body}" fill="#c3c4c5"stroke="${INK}" stroke-width="1.800"/>
      <g clip-path="url(#cBody)">${hatch(back, belly, 26, .35, 1.700)}
        ${hatch([330, 200, 300, 270, 230, 300, 130, 300], [300, 180, 280, 240, 210, 280, 120, 282], 8, 1.100, .4)}</g>`)}
      ${joint("neck", `
        ${art(`<path d="M236 88C236 114 226 140 203 168L214 170 215 184 228 180 234 196 246 186 256 200 266 188 279 198 286 184 300 190 304 176 317 178C314 146 296 122 294 92Z" fill="#8d9a96" stroke="${INK}" stroke-width="1.300" stroke-linejoin="round"/>
        ${scales(neckL, neckR, 8, 9, 6.500, "#93a09b")}
        <path d="M232 128C246 142 286 146 303 134L307 145C288 158 246 154 226 139Z" fill="#7c5f74" opacity=".5"/>`)}
        ${joint("medal", art(`<path d="M222 141C244 160 286 163 309 149L311 155C288 171 242 167 218 147Z" fill="#8a1424" stroke="${INK}"/>
          <path d="M280 161 292 159 295 176 286 180 278 177Z" fill="#8a1424" stroke="${INK}" stroke-width=".8"/>
          <circle cx="287" cy="190" r="14" fill="#c9a24e" stroke="${INK}" stroke-width="1.300"/><circle cx="287" cy="190" r="10.500" fill="none" stroke="${INK}" stroke-width=".6"/><use href="#spades" x="280" y="183" width="14" height="14" fill="${INK}"/>`))}
        ${joint("head", `
          ${joint("jaw", art(`<path d="M297 97C308 99 317 101 323 102 316 109 304 109 294 105Z" fill="#6d5e58" stroke="${INK}" stroke-width="1.100"/>`))}
          ${art(`<clipPath id="cHead"><path id="headShape" d="M233 100C226 70 244 52 268 52 290 52 303 67 304 84 305 104 294 120 273 122 252 124 238 116 233 100Z"/></clipPath><path d="M296 82C310 80 325 89 329 105 320 100 308 101 297 100Z" fill="#8d7c72" stroke="${INK}" stroke-width="1.200"/>
          <path d="M302 92C310 91 318 94 324 99" fill="none" stroke="${INK}" stroke-width=".7"/>
          <use href="#headShape" fill="#c9cacb" stroke="${INK}" stroke-width="1.700"/>
          <g clip-path="url(#cHead)">${hatch([300, 62, 262, 40, 226, 62, 234, 112], [304, 118, 296, 128, 262, 130, 236, 118], 15, .35, 1.300, "9 3 14 2")}</g>
          <path d="M294 80C300 75 309 76 311 82 311 88 303 90 296 89Z" fill="#efe9da" stroke="${INK}" stroke-width="1"/>
          <circle cx="277" cy="83" r="11" fill="#dcd6c8" stroke="${INK}" stroke-width=".8"/>
          <circle cx="277" cy="83" r="7.600" fill="#c8702f" stroke="${INK}" stroke-width="1.200"/><circle cx="278" cy="83" r="3.900" fill="#0d0b12"/><circle cx="279.600" cy="81" r="1.300" fill="#fff"/>`)}
          ${joint("lid", art(`<path d="M266 83A11 11 0 0 1 288 83 11 11 0 0 1 266 83Z" fill="#b5b6b8" stroke="${INK}" stroke-width="1"/>`))}
          ${art(`<path d="M263 76C270 69 282 69 290 76" fill="none" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"/>`)}<i id="grip"></i><i id="grip2"></i>`)}`)}
      ${joint("wingFolded", art(`<clipPath id="cWing"><path d="${wingShape}"/></clipPath>${feather(120, 262, 158, 104, 17, "#59606f")}${feather(122, 256, 154, 108, 17, "#6c7280")}${feather(126, 250, 150, 108, 17, "#59606f")}
        <path d="${wingShape}" fill="#d8d5ca" stroke="${INK}" stroke-width="1.700"/>
        <g clip-path="url(#cWing)">${hatch(wingTop, wingLow, 11, .5, 1.200)}
          ${scales([258, 164, 236, 152, 200, 158, 172, 180], [270, 190, 262, 226, 236, 252, 206, 262], 7, 9, 8, "#d8d5ca")}
          <path d="M170 172C186 196 190 236 178 276M136 200C152 220 156 254 146 290" fill="none" stroke="#2b2f3c" stroke-width="12"/>
          <path d="M163 172C179 196 183 236 171 276M129 200C145 220 149 254 139 290" fill="none" stroke="#d8d5ca" stroke-width="1"/></g>`))}
      ${joint("ruff", art(`<g fill="#c3c4c5" stroke="${INK}"><path d="M300 150l14-3-7 10 13 2-10 8 11 6-12 5 8 9-13 1"/><path d="M196 172l-8-11 12 4-3-13 11 8"/></g>`))}
      ${wing("nearWing", false)}`)}`);
}

function drawScenery() {
  let rings = "", craters = "";
  for (let r = 58, i = 0; r < 200; r += 5 + i * .35, i++) rings += `<circle r="${r}" stroke-opacity="${(.5 * (1 - r / 205)).toFixed(3)}" stroke-dasharray="${i % 2 ? "40 3 90 4" : "none"}"/>`;
  for (let y = -44; y <= 46; y += 3.500) { const h = Math.sqrt(48 * 48 - y * y), k = 12 + 5 * Math.sin(y / 9); if (h > k) craters += `M${-h} ${y}Q${-h + k} ${y + 2} ${-h + k * 2 + 6} ${y}`; }
  $("#moon").innerHTML = `<g fill="none" stroke="#c9d3ec" stroke-width=".9">${rings}</g><circle r="48" fill="#ece3cb"/>
    <path fill="none" stroke="#6f7590" stroke-width=".8" d="${craters}"/><g fill="none" stroke="#8b8a94" stroke-width=".8"><ellipse cx="12" cy="-23" rx="9" ry="7"/><ellipse cx="9" cy="15" rx="12" ry="9"/><ellipse cx="31" cy="-3" rx="6" ry="6"/><ellipse cx="29" cy="25" rx="4" ry="3.500"/><path d="M6-27h10M4-24h9M4-21h6M0 9h14M-2 12h12M-3 15h10M-2 18h7M27-6h6M26-3h5M27 0h3"/></g>`;

  const house = (x, y, s, lit) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#0f1834" d="M0 0V-34H70V0Z"/><path stroke="#24335f" stroke-width="1" d="M0-6H70M0-12H70M0-18H70M0-24H70M0-30H70"/><path fill="#c6d1ea" d="M-8-32 14-66H56L78-32 70-30 60-34 40-29 22-34 6-29Z"/><path fill="#0f1834" d="M46-66V-80H55V-62Z"/><path fill="#c6d1ea" d="M44-80h13v-4H44z"/><path fill="${lit ? "#e0a94e" : "#24335f"}" d="M12-24H24V-9H12ZM44-24H56V-9H44Z"/><path stroke="#0f1834" stroke-width="1.500" d="M18-24V-9M12-17H24M50-24V-9M44-17H56"/></g>`;
  const trees = [[40, 392, 1.500], [120, 400, 1.100], [205, 396, 1.350], [395, 402, .9], [470, 398, 1.200], [545, 408, .8], [905, 404, .85], [955, 396, 1.200], [1120, 402, 1], [1190, 392, 1.450], [1290, 398, 1.100], [1390, 390, 1.500], [1500, 394, 1.300]];
  let lines = "";
  for (let i = 0; i < 13; i++) lines += `M0 ${402 + i * 12}Q400 ${372 + i * 13} 800 ${412 + i * 12}T1600 ${398 + i * 12}`;
  $("#land").innerHTML = `<path fill="#1c2a55" d="M0 300C140 210 250 250 380 190S620 240 760 200 1010 130 1160 210 1420 180 1600 250V560H0Z"/>
    <path fill="none" stroke="#5a6b9c" stroke-width="1" d="M60 270l60 40M110 246l80 54M170 236l90 60M300 226l70 70M350 206l90 90M420 196l80 90M700 214l60 70M760 202l80 80M960 184l70 90M1010 170l90 110M1070 172l90 110M1130 188l80 90M1320 214l70 70M1400 206l80 80"/>
    <path fill="#33457a" d="M0 370C180 300 330 340 520 318S860 350 1010 320 1380 300 1600 350V560H0Z"/>
    <g transform="translate(700 372)"><path fill="#0f1834" d="M0 0V-62H96V0ZM34-62V-128H62V-62Z"/><path stroke="#24335f" d="M0-12H96M0-24H96M0-36H96M0-48H96M34-76H62M34-90H62M34-104H62"/><path fill="#c6d1ea" d="M-14-58 14-88H34V-70H62V-88H84L110-58 84-62 48-56 12-62ZM24-124 48-176 72-124 48-130Z"/><path fill="none" stroke="#b08a3e" stroke-width="2" d="M48-176V-196M41-189H55"/><path fill="#e0a94e" d="M18-20V-36Q24-46 30-36V-20ZM66-20V-36Q72-46 78-36V-20ZM43-96V-108Q48-116 53-108V-96Z"/></g>
    ${house(590, 398, .9, 1)}${house(838, 404, .8, 1)}${house(1030, 400, 1, 1)}${house(290, 404, 1.050, 1)}
    ${trees.map(([x, y, s]) => `<use href="#spruce" x="0" y="-120" width="60" height="120" transform="translate(${x} ${y + 16}) scale(${s})"/>`).join("")}
    <path fill="#aebbd9" d="M0 404C200 372 420 384 640 402S1100 420 1300 398 1500 392 1600 400V1100H0Z"/>
    <path fill="none" stroke="#5a6b9c" stroke-width="1" d="${lines}"/>`;

  $("#envCorners").innerHTML = ["", "matrix(-1 0 0 1 480 0)", "matrix(1 0 0 -1 0 320)", "matrix(-1 0 0 -1 480 320)"].map((t, i) =>
    i === 1 ? "" : `<g transform="${t}"><path d="M26 74V40Q26 26 40 26H86M31 66C44 60 44 44 34 42M74 31C68 44 52 46 48 36M31 31 52 52"/></g>`).join("");
}

/* ---------- wax seal: one drawing, cut along a crack into halves and chips ---------- */
const crackTop = [[-9, 60], [17, 54], [33, 61], [48, 49], [66, 58], [81, 50], [98, 57], [129, 52]];
const crackLow = [[-9, 65], [19, 62], [35, 73], [50, 60], [67, 75], [82, 62], [97, 69], [129, 61]];
function drawSeal() {
  let rim = "";
  for (let i = 0; i <= 72; i++) {
    const a = i / 72 * Math.PI * 2, r = 53 + 2.600 * Math.sin(3 * a + 1) + 1.900 * Math.sin(5 * a + 2) + 1.200 * Math.sin(9 * a);
    rim += `${i ? "L" : "M"}${(60 + r * Math.cos(a)).toFixed(1)} ${(60 + r * Math.sin(a)).toFixed(1)}`;
  }
  let ticks = "";
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; ticks += `M${60 + 34 * Math.cos(a)} ${60 + 34 * Math.sin(a)}L${60 + 37 * Math.cos(a)} ${60 + 37 * Math.sin(a)}`; }
  $(".defs").insertAdjacentHTML("beforeend", `<g id="waxArt">
    <path d="${rim}Z" fill="#7d1220" stroke="#4a0810" stroke-width="1.500"/>
    <path d="M15 44C22 26 38 14 58 12" fill="none" stroke="#b5404c" stroke-width="3" stroke-linecap="round" opacity=".7"/><path d="M106 74C100 92 84 105 66 108" fill="none" stroke="#4a0810" stroke-width="4" stroke-linecap="round" opacity=".7"/>
    <circle cx="60" cy="60" r="41" fill="#6b0e1a"/><path d="M31 89A41 41 0 0 1 89 31" fill="none" stroke="#3f060d" stroke-width="3"/><path d="M89 31A41 41 0 0 1 31 89" fill="none" stroke="#a8323f" stroke-width="2"/>
    <circle cx="60" cy="60" r="31" fill="none" stroke="#3f060d" stroke-width="1"/><path d="${ticks}" stroke="#a8323f" stroke-width="1"/>
    <use href="#spades" x="38.500" y="37.500" width="42" height="42" fill="#3f060d"/><use href="#spades" x="40.500" y="39.800" width="42" height="42" fill="#b5404c"/><use href="#spades" x="39.300" y="38.500" width="42" height="42" fill="#8c1928"/></g>`);
  const poly = pts => pts.map(p => p.join()).join(" ");
  const piece = (id, pts, cls = "") => `<svg class="${cls}" viewBox="0 0 120 120" aria-hidden="true"><clipPath id="${id}"><polygon points="${poly(pts)}"/></clipPath><use href="#waxArt" clip-path="url(#${id})"/></svg>`;
  $("#waxWhole").innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><use href="#waxArt"/><g id="cracks" fill="none" stroke="#2c0308" stroke-width="1.600" stroke-linejoin="round"><polyline points="${poly(crackTop)}"/><polyline points="${poly(crackLow)}"/></g></svg>`;
  $("#waxHigh").innerHTML = piece("wh", [[-9, -9], ...crackTop, [129, -9]]);
  $("#waxLow").innerHTML = piece("wl", [[-9, 129], ...crackLow, [129, 129]]);
  let bits = "";
  for (let i = 0; i < 7; i++) bits += piece("wb" + i, [crackTop[i], crackTop[i + 1], crackLow[i + 1], crackLow[i]], "bit");
  for (let i = 0; i < 12; i++) { const x = 14 + i * 8, y = 58 + (i % 3) * 4; bits += `<svg class="bit crumb" viewBox="0 0 120 120" aria-hidden="true"><path fill="${i % 2 ? "#7d1220" : "#a8323f"}" d="M${x} ${y}l4-3 3 4-3 4z"/></svg>`; }
  $("#waxBits").innerHTML = bits;
  document.querySelectorAll("#waxBits .bit").forEach((b, i) => { b.style.transformOrigin = i < 7 ? `${(crackTop[i][0] + crackTop[i + 1][0]) / 2.400}% 50%` : `${(16 + (i - 7) * 8) / 1.200}% 50%`; });
}

/* ---------- playing card ---------- */
const RANKS = { A: "Ace", 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight", 9: "Nine", 10: "Ten", J: "Jack", Q: "Queen", K: "King" };
const SUITS = { spades: "Spades", hearts: "Hearts", diamonds: "Diamonds", clubs: "Clubs" };
const cardName = g => `${RANKS[g.rank]} of ${SUITS[g.suit]}`;
function drawCard(g) {
  const L = 66, C = 100, R = 134, col = (x, ys) => ys.map(y => [x, y]);
  const four = [58, 113, 167, 222], ends = [58, 222];
  const pips = {
    2: col(C, ends), 3: col(C, [58, 140, 222]), 4: [...col(L, ends), ...col(R, ends)], 5: [...col(L, ends), ...col(R, ends), [C, 140]],
    6: [...col(L, [58, 140, 222]), ...col(R, [58, 140, 222])], 7: [...col(L, [58, 140, 222]), ...col(R, [58, 140, 222]), [C, 99]],
    8: [...col(L, [58, 140, 222]), ...col(R, [58, 140, 222]), [C, 99], [C, 181]], 9: [...col(L, four), ...col(R, four), [C, 140]], 10: [...col(L, four), ...col(R, four), [C, 85], [C, 195]]
  }[g.rank];
  const ink = /hearts|diamonds/.test(g.suit) ? "#8a1424" : INK;
  const suit = (x, y, s) => `<use href="#${g.suit}" x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}"/>`;
  const flip = 'transform="rotate(180 100 140)"';
  const index = `<g fill="${ink}"><text x="22" y="36" text-anchor="middle" font-family="Fell" font-size="${g.rank === "10" ? 27 : 32}" letter-spacing="${g.rank === "10" ? -2 : 0}">${g.rank}</text>${suit(22, 52, 21)}</g>`;
  const rays = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * Math.PI * 2, r = i % 2 ? 58 : 66; return `M${100 + 47 * Math.cos(a)} ${140 + 47 * Math.sin(a)}L${100 + r * Math.cos(a)} ${140 + r * Math.sin(a)}`; }).join("");
  const crown = { J: "M74 84Q100 68 126 84L122 92H78ZM116 78Q128 58 134 66 130 78 120 82", Q: "M74 90 70 66 86 78 100 60 114 78 130 66 126 90Z", K: "M72 90 66 62 84 74 90 58 100 70 110 58 116 74 134 62 128 90ZM96 58V44M104 58V44M90 50H110" }[g.rank];
  const middle = pips ? pips.map(([x, y]) => y > 140 ? `<g ${flip}>${suit(200 - x, 280 - y, 32)}</g>` : suit(x, y, 32)).join("")
    : g.rank === "A" ? `<path stroke="${ink}" stroke-width="1" fill="none" d="${rays}"/><circle cx="100" cy="140" r="45" fill="none" stroke="${ink}"/>${suit(100, 140, 70)}`
    : `<path stroke="${ink}" stroke-width=".9" fill="none" d="${rays}"/><circle cx="100" cy="140" r="45" fill="#fbf4e2" stroke="${ink}" stroke-width="1.500"/><circle cx="100" cy="140" r="41" fill="none" stroke="#b08a3e"/>
       <text x="100" y="163" text-anchor="middle" font-family="Fell" font-size="64">${g.rank}</text>
       ${[`transform="translate(0 -18)"`, `transform="rotate(180 100 140) translate(0 -18)"`].map(t => `<g ${t}><path d="${crown}" fill="#b08a3e" stroke="${INK}" stroke-width="1.300" stroke-linejoin="round"/><path d="M78 87H122" stroke="${INK}" stroke-width=".8"/></g>`).join("")}`;
  $("#card").innerHTML = `<svg viewBox="0 0 200 280" role="img" aria-label="Your playing card: the ${cardName(g)}"><rect x=".7" y=".7" width="198.600" height="278.600" rx="12" fill="#fbf4e2" stroke="${INK}" stroke-width="1.400"/>
    <rect x="40" y="26" width="120" height="228" fill="none" stroke="${INK}" stroke-width=".8"/><rect x="43" y="29" width="114" height="222" fill="none" stroke="#b08a3e" stroke-width=".8"/>
    ${index}<g ${flip}>${index}</g><g fill="${ink}">${middle}</g></svg>`;
}

/* =====================================================================
   SOUND: everything is shaped noise, made on the spot
   ===================================================================== */
let audio = null, soundOn = false, noise;
function burst(freq, q, len, gain, type = "bandpass", delay = 0, slide = 1) {
  const t = audio.currentTime + delay, src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  src.buffer = noise; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * slide, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + len * .25); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  src.connect(f).connect(g).connect(audio.destination); src.start(t, Math.random()); src.stop(t + len);
}
const SOUNDS = {
  wing: () => burst(520, .8, .13, .5, "bandpass", 0, .45),
  land: () => { burst(140, .7, .16, .9, "lowpass"); burst(1800, .6, .2, .08, "highpass", .02); },
  paper: () => { for (let i = 0; i < 5; i++) burst(rand(2200, 5200), .7, rand(.05, .14), rand(.05, .16), "bandpass", i * .07); },
  seal: () => { burst(2600, 2, .035, .9); burst(160, .8, .14, 1, "lowpass", .01); for (let i = 0; i < 6; i++) burst(rand(1500, 4200), 5, .03, .35, "bandpass", .09 + i * rand(.04, .08)); },
  pen: () => burst(rand(3600, 5200), 1.500, .12, .05)
};
let jumping = false;          // true while a timeline is being skipped to its end
const play = name => { if (soundOn && !jumping) SOUNDS[name](); };
$("#sound").addEventListener("click", () => {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  soundOn = !soundOn; audio.resume();
  $("#sound").setAttribute("aria-pressed", soundOn);
  $("#sound span").textContent = soundOn ? "Sound on" : "Sound off";
  play("paper");
});

/* =====================================================================
   STAGE MANAGEMENT
   ===================================================================== */
let step, guest = null, main = null;      // main = the timeline that Skip can finish
const setStep = s => { step = document.body.dataset.step = s; };
const say = text => { $("#status").textContent = ""; setTimeout(() => { $("#status").textContent = text; }, 60); };
const skippable = on => { $("#skip").hidden = !on; };
const finish = tl => { jumping = true; tl.progress(1); jumping = false; };

/* Runs a timeline, or with reduced motion crossfades straight to its end. */
function run(tl, sound) {
  main = tl;
  if (!calm()) return;
  tl.pause();
  if (sound) play(sound);
  gsap.timeline().to(["#front", "#stage"], { opacity: 0, duration: .18 }).add(() => finish(tl)).to(["#front", "#stage"], { opacity: 1, duration: .25 });
}

/* ---------- pigeon joints ---------- */
const JOINTS = { "#pg": "225 240", "#torso": "238 288", "#tail": "124 248", "#neck": "262 172", "#head": "262 104", "#jaw": "297 100", "#lid": "277 72", "#medal": "264 158", "#wingFolded": "258 172", "#nearWing": "240 180", "#farWing": "246 180", "#nearWingHand": "212 90", "#farWingHand": "212 90", "#legs": "240 352", "#nearLeg": "228 282", "#farLeg": "258 282", "#ruff": "250 180" };
const NEUTRAL = { rotation: 0, scaleX: 1, scaleY: 1, xPercent: 0, yPercent: 0 };
const bird = Object.keys(JOINTS).join();
function standStill() {
  gsap.killTweensOf(bird + ",.tailFeather,#lift");
  gsap.set(bird, NEUTRAL); gsap.set("#lid", { scaleY: .3 }); gsap.set("#ruff", { opacity: 0 });
  gsap.set(".tailFeather", { rotation: 0 }); gsap.set("#lift", { x: 0, y: 0, scale: 1, rotation: 0 });
  wingsOpen(false);
}
const wingsOpen = open => { gsap.set("#nearWing,#farWing", { visibility: open ? "visible" : "hidden" }); gsap.set("#wingFolded", { visibility: open ? "hidden" : "visible" }); };

/* One full wingbeat. The hand trails the arm; the far wing trails the near one. */
function beat(tl, at, dur, up = 1, down = -.72) {
  const half = dur / 2;
  tl.to("#nearWing", { scaleY: down, rotation: 10, duration: half, ease: "sine.inOut" }, at)
    .to("#farWing", { scaleY: down, rotation: 34, duration: half, ease: "sine.inOut" }, at + .02)
    .to("#nearWingHand,#farWingHand", { rotation: 26, duration: half * .6, ease: "sine.out" }, at)
    .to("#nearWingHand,#farWingHand", { rotation: -8, duration: half * .6, ease: "sine.in" }, at + half * .6)
    .to("#nearWing", { scaleY: up, rotation: -6, duration: half, ease: "sine.inOut" }, at + half)
    .to("#farWing", { scaleY: up, rotation: 24, duration: half, ease: "sine.inOut" }, at + half + .02)
    .to("#nearWingHand,#farWingHand", { rotation: -30, duration: half * .5, ease: "sine.out" }, at + half * 1.200)
    .to("#nearWingHand,#farWingHand", { rotation: 0, duration: half * .45, ease: "sine.inOut" }, at + half * 1.700)
    .to("#pg", { yPercent: -1.800, duration: half, ease: "sine.out" }, at).to("#pg", { yPercent: 0, duration: half, ease: "sine.in" }, at + half)
    .call(play, ["wing"], at + half * .15);
}

/* ---------- the envelope in the beak: hangs, swings and lags behind ---------- */
const carry = { on: false, k: 1, a: 12, v: 0, x: null, from: null };
const ew = () => $("#rig").offsetWidth, pw = () => $("#flyer").offsetWidth;
const smallScale = () => pw() * .42 / ew();
function carryTick() {
  if (!carry.on) return;
  const g = $("#grip").getBoundingClientRect(), g2 = $("#grip2").getBoundingClientRect(), w = ew(), dt = Math.min(gsap.ticker.deltaRatio(60), 3);
  const gx = g.x, gy = g.y, unit = Math.hypot(g.x - g2.x, g.y - g2.y) / 100, s = unit * 176 / w;
  const vx = carry.x === null ? 0 : (gx - carry.x) / dt; carry.x = gx;
  const want = 13 + gsap.utils.clamp(-38, 38, vx * 3.200);
  carry.v = (carry.v + (want - carry.a) * .045 * dt) * Math.pow(.88, dt); carry.a += carry.v * dt;
  const r = carry.a * Math.PI / 180, dx = w * s * .3, dy = w * s / 3 - 4 * unit;
  const to = { x: gx + dx * Math.cos(r) - dy * Math.sin(r) - innerWidth / 2, y: gy + dx * Math.sin(r) + dy * Math.cos(r) - innerHeight / 2, rotation: carry.a, scale: s };
  if (carry.k < 1) for (const p in to) to[p] = lerp(carry.from[p], to[p], carry.k);
  gsap.set("#rig", to);
}
/* where the envelope rests: on the sill, leaning against the lantern */
function restPose() {
  const s = smallScale(), f = $("#front").offsetHeight, sill = $("#sill").offsetHeight;
  return { x: $("#flyer").offsetLeft + pw() * 1.020 - innerWidth / 2, y: f - sill * .34 - ew() * s / 3 - innerHeight / 2, scale: s, rotation: -2.500 };
}

/* The shadow under the pigeon answers to its height. */
function shadowTick() {
  const h = -gsap.getProperty("#lift", "y") / pw(), k = Math.max(0, 1 - h / 1.900);
  gsap.set("#pigeonShadow", { scale: .45 + .55 * k, opacity: k * k });
}
gsap.ticker.add(carryTick); gsap.ticker.add(shadowTick);

/* Everything exactly as it stands while the pigeon waits for a name. */
function waitingPose() {
  standStill();
  carry.on = false;
  gsap.set("#front,#land,#frame,#moon", { clearProps: "transform" });
  gsap.set("#moon", { xPercent: 0, yPercent: 0 });
  gsap.set("#dim", { opacity: 0 }); gsap.set("#lantern,#glow", { x: 0 });
  gsap.set("#flyer", { visibility: "visible", x: 0, y: 0, scale: 1 });
  gsap.set("#env", { rotationY: 0, rotationX: 9, y: 0 });
  gsap.set("#rigShadow", { opacity: 0, z: -300, scale: 1.200 });          // far enough back to clear the envelope as it turns
  gsap.set("#rig", { visibility: "visible", z: 0, rotationX: 0, ...restPose() });
  gsap.set("#envGround", { opacity: 1 });
  gsap.set("#flap", { rotationX: 0, z: 6 });
  gsap.set("#waxWhole,#cracks", { clearProps: "all" }); gsap.set("#cracks", { opacity: 0 });
  gsap.set("#waxHigh,#waxLow,#waxBits,#sheet", { visibility: "hidden" });
  gsap.set("#waxHigh,#waxLow", { x: 0, y: 0, rotation: 0 });
  gsap.set("#waxBits .bit", { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 });
  gsap.set("#stage", { clearProps: "clipPath,visibility" });
  gsap.set("#quill,#hint", { visibility: "hidden" });
  $("#envName span").textContent = "";
}

/* =====================================================================
   1. ARRIVAL (4.6 s)
   ===================================================================== */
function arrival() {
  setStep("arrival"); skippable(true);
  standStill(); wingsOpen(true);
  const W = innerWidth, H = innerHeight, p = pw(), start = -($("#flyer").offsetLeft + p * 1.700);
  Object.assign(carry, { on: true, k: 1, x: null, a: 40, v: 0 });
  gsap.set("#rig", { visibility: "visible", z: 0 }); gsap.set("#env", { rotationX: 0, rotationY: 0 });
  gsap.set("#flyer", { visibility: "visible", x: start }); gsap.set("#lift", { y: -H * .5, scale: .5 });
  gsap.set("#pg", { rotation: 6 }); gsap.set("#nearLeg,#farLeg", { rotation: 74 }); gsap.set("#neck", { rotation: 10 });
  gsap.set("#cracks", { opacity: 0 }); gsap.set("#flap", { z: 6 });

  const tl = gsap.timeline({ id: "arrival", onComplete: ask });
  // the glide in: low swoop, then a steep flare that trades speed for height
  tl.to("#flyer", { x: p * .05, duration: 1.900, ease: "power2.out" }, 0)
    .to("#flyer", { x: 0, duration: .7, ease: "sine.inOut" }, 1.900)
    .to("#lift", { scale: 1, duration: 1.750, ease: "power1.inOut" }, 0)
    .to("#lift", { y: -p * .2, duration: 1.150, ease: "sine.in" }, 0)
    .to("#lift", { y: -p * .52, duration: .8, ease: "power2.out" }, 1.150)
    .to("#lift", { y: -p * .4, duration: .3, ease: "sine.inOut" }, 1.950)
    .to("#lift", { y: 0, duration: .33, ease: "power2.in" }, 2.250)
    .to("#pg", { rotation: -34, duration: .75, ease: "power2.inOut" }, 1.050)
    .to("#pg", { rotation: -14, duration: .5, ease: "sine.inOut" }, 2.050)
    .to("#neck", { rotation: 26, duration: .7, ease: "power2.inOut" }, 1.150)   // head stays level while the body pitches
    .to("#tail", { rotation: -22, duration: .5, ease: "power2.out" }, 1.300)
    .to(".tailFeather", { rotation: i => (i - 2) * -9, duration: .4, ease: "power2.out" }, 1.300)
    .to("#nearLeg", { rotation: -24, duration: .5, ease: "back.out(1.6)" }, 1.500)
    .to("#farLeg", { rotation: -34, duration: .5, ease: "back.out(1.6)" }, 1.580);
  let t = 0;
  for (const d of [.3, .28, .28, .27]) { beat(tl, t, d); t += d; }
  for (const d of [.3, .29, .28, .27]) { beat(tl, t, d, 1.140, -.95); t += d; }      // braking beats: bigger, deeper
  // touchdown
  const T = 2.580;
  tl.call(play, ["land"], T)
    .to("#nearLeg,#farLeg", { rotation: 0, duration: .1, ease: "power1.out" }, T - .05)
    .to("#pg", { rotation: 0, yPercent: 0, duration: .22, ease: "power2.out" }, T)
    .to("#torso", { yPercent: 5.300, rotation: 9, duration: .13, ease: "power2.out" }, T)
    .to("#legs", { scaleY: .72, duration: .13, ease: "power2.out" }, T)
    .to("#neck", { rotation: -12, duration: .16, ease: "power2.out" }, T)
    .to("#torso", { yPercent: -1, rotation: -3, duration: .26, ease: "sine.inOut" }, T + .13).to("#torso", { yPercent: 0, rotation: 0, duration: .3, ease: "sine.inOut" }, T + .39)
    .to("#legs", { scaleY: 1.050, duration: .26, ease: "sine.inOut" }, T + .13).to("#legs", { scaleY: 1, duration: .3, ease: "sine.inOut" }, T + .39)
    .to("#neck", { rotation: 6, duration: .24, ease: "sine.inOut" }, T + .18).to("#neck", { rotation: 0, duration: .3, ease: "sine.inOut" }, T + .42)
    .to("#medal", { rotation: 14, duration: .12, ease: "power2.out" }, T + .04).to("#medal", { rotation: 0, duration: .9, ease: "elastic.out(1,.35)" }, T + .16)
    .to("#tail", { rotation: 14, duration: .16, ease: "power2.out" }, T + .05).to("#tail", { rotation: 0, duration: .7, ease: "elastic.out(1,.5)" }, T + .21)
    .to(".tailFeather", { rotation: 0, duration: .4, ease: "power2.inOut" }, T + .25)
    // wings held high for balance, then folded away
    .to("#nearWing,#farWing", { scaleY: .92, rotation: -16, duration: .2, ease: "power2.out" }, T)
    .to("#nearWingHand,#farWingHand", { rotation: -58, duration: .34, ease: "power2.in" }, T + .16)
    .to("#nearWing,#farWing", { rotation: -98, scaleX: .7, scaleY: .74, duration: .34, ease: "power2.inOut" }, T + .18)
    .call(wingsOpen, [false], T + .52)
    .fromTo("#wingFolded", { scaleY: 1.120, rotation: 4 }, { scaleY: 1, rotation: 0, duration: .4, ease: "back.out(2.5)", immediateRender: false }, T + .52);
  puff(tl, T);
  // the bow, and the letter set down
  const B = 3.250;
  tl.to("#torso", { rotation: -4, duration: .14, ease: "sine.out" }, B - .14)
    .to("#torso", { rotation: 17, duration: .42, ease: "power2.inOut" }, B)
    .to("#neck", { rotation: 20, duration: .4, ease: "power2.inOut" }, B + .04)
    .to("#tail", { rotation: -9, duration: .4, ease: "sine.inOut" }, B + .06)
    .call(() => { carry.on = false; play("paper"); }, null, B + .46)
    .to("#rig", { ...restPose(), duration: .2, ease: "power2.in" }, B + .47)
    .to("#envGround", { opacity: 1, duration: .2, ease: "power1.in" }, B + .47)
    .to("#rig", { rotation: 1.500, duration: .1, ease: "power1.out" }, B + .67).to("#rig", { rotation: -2.500, duration: .3, ease: "sine.inOut" }, B + .77)
    .to("#env", { rotationX: 9, duration: .3, ease: "back.out(2)" }, B + .62)
    .to("#jaw", { rotation: 12, duration: .08 }, B + .44).to("#jaw", { rotation: 0, duration: .12 }, B + .66)
    .to("#neck", { rotation: -7, duration: .36, ease: "power2.inOut" }, B + .72).to("#neck", { rotation: 0, duration: .25, ease: "sine.inOut" }, B + 1.080)
    .to("#torso", { rotation: -3, duration: .4, ease: "power2.inOut" }, B + .76).to("#torso", { rotation: 0, duration: .22, ease: "sine.inOut" }, B + 1.150)
    .to("#tail", { rotation: 0, duration: .4, ease: "back.out(2)" }, B + .8);
  run(tl);
}
/* a little snow knocked off the sill */
function puff(tl, at) {
  const box = $("#puffs"); box.innerHTML = "<i></i>".repeat(14);
  [...box.children].forEach((el, i) => {
    const dir = i % 2 ? 1 : -1, far = rand(24, 84);
    tl.set(el, { opacity: .95, scale: rand(.5, 1.300), x: dir * 12 }, at)
      .to(el, { x: dir * far, duration: .7, ease: "power2.out" }, at)
      .to(el, { y: -rand(8, 38), duration: .26, ease: "power2.out" }, at).to(el, { y: 8, duration: .44, ease: "power2.in" }, at + .26)
      .to(el, { opacity: 0, duration: .22, ease: "power1.in" }, at + .5);
  });
}

/* ---------- idle: pigeons move in quick jerks and long holds ---------- */
let idleTl = null, blinkCall = null;
function blink() {
  if (!calm()) gsap.timeline().to("#lid", { scaleY: 1, duration: .07 }).to("#lid", { scaleY: .3, duration: .12 });
  blinkCall = gsap.delayedCall(rand(1.600, 4.200), blink);
}
const HABITS = [
  tl => tl.to("#head", { rotation: -14, duration: .13, ease: "power3.out" }).to("#head", { rotation: 0, duration: .2, ease: "power2.inOut" }, "+=1.1"),
  tl => tl.to("#head", { rotation: 13, duration: .14, ease: "power3.out" }).to("#neck", { rotation: 4, duration: .16, ease: "power3.out" }, "<.03").to("#head,#neck", { rotation: 0, duration: .22, ease: "power2.inOut" }, "+=.8"),
  tl => tl.to("#head", { scaleX: .82, rotation: -5, duration: .12, ease: "power3.out" }).to("#head", { scaleX: 1, rotation: 0, duration: .13, ease: "power3.out" }, "+=.7"),
  ruffle,
  tl => tl.to("#tail", { rotation: 7, duration: .1, ease: "power2.out" }).to("#tail", { rotation: -5, duration: .1 }).to("#tail", { rotation: 0, duration: .5, ease: "elastic.out(1,.4)" })
];
function ruffle(tl) {
  return tl.to("#torso", { scaleX: 1.050, scaleY: 1.035, duration: .22, ease: "power2.out" }).to("#ruff", { opacity: 1, duration: .1 }, "<")
    .to("#wingFolded", { rotation: 5, scaleY: 1.050, duration: .07, repeat: 7, yoyo: true, ease: "sine.inOut" }, "<.06")
    .to("#neck", { rotation: -5, duration: .06, repeat: 8, yoyo: true, ease: "sine.inOut" }, "<").to("#medal", { rotation: 9, duration: .1, repeat: 5, yoyo: true, ease: "sine.inOut" }, "<")
    .to("#ruff", { opacity: 0, duration: .15 }).to("#torso,#wingFolded", { scaleX: 1, scaleY: 1, rotation: 0, duration: .4, ease: "back.out(2)" }, "<").to("#neck,#medal", { rotation: 0, duration: .3 }, "<");
}
function idle() {
  stopIdle();
  if (calm()) return;
  blinkCall = gsap.delayedCall(1, blink);
  const next = () => { idleTl = gsap.timeline({ delay: rand(.5, 1.700), onComplete: next }); rand(HABITS)(idleTl); };
  next();
}
function stopIdle() {
  if (idleTl) idleTl.kill(); if (blinkCall) blinkCall.kill();
  idleTl = null;
  gsap.killTweensOf(bird);
  gsap.set("#lid", { scaleY: .3 }); gsap.set("#ruff", { opacity: 0 }); gsap.set("#legs,#farLeg,#nearLeg,#jaw", NEUTRAL);
  gsap.to("#torso,#neck,#head,#tail,#wingFolded,#medal", { ...NEUTRAL, duration: calm() ? 0 : .15 });
}

/* =====================================================================
   2. IDENTIFICATION
   ===================================================================== */
const input = $("#name"), error = $("#error"), form = $("#ask");
function ask() {
  waitingPose(); setStep("ask"); skippable(false); document.body.dataset.ready = "";
  form.reset(); error.textContent = ""; input.removeAttribute("aria-invalid");
  gsap.set(form, { visibility: "visible" });
  if (calm()) gsap.fromTo(form, { opacity: 0, y: 0, rotation: 0 }, { opacity: 1, duration: .25 });
  else gsap.fromTo(form, { y: -innerHeight * .8, rotation: -5, opacity: 1 }, { y: 0, rotation: 0, duration: .75, ease: "back.out(1.15)" });
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) input.focus({ preventScroll: true });
  idle();
}
const plain = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
const findGuest = typed => GUESTS.find(g => [g.name, ...(g.aliases || [])].some(n => plain(n) === plain(typed)));

form.addEventListener("submit", e => {
  e.preventDefault();
  if (step !== "ask") return;
  const found = plain(input.value) && findGuest(input.value);
  if (found) { guest = found; return addressing(); }
  error.textContent = "";                       // so a repeated error is announced again
  requestAnimationFrame(() => { error.textContent = plain(input.value) ? "The pigeon has no letter under that name. Check the spelling and try again." : "The pigeon requires a name. Please write yours above."; });
  input.setAttribute("aria-invalid", "true"); input.focus({ preventScroll: true });
  if (plain(input.value)) refuse();
});
input.addEventListener("input", () => { if (error.textContent) { error.textContent = ""; input.removeAttribute("aria-invalid"); } });

/* Wrong name: the letter is picked back up and held while the head says no. */
function refuse() {
  if (calm()) return;
  stopIdle();
  const tl = idleTl = gsap.timeline({ onComplete: idle });
  if (!carry.on) {
    tl.to("#torso", { rotation: 17, duration: .26, ease: "power2.inOut" }, .12).to("#neck", { rotation: 20, duration: .26, ease: "power2.inOut" }, .14)
      .call(() => {
        const g = p => gsap.getProperty("#rig", p);
        Object.assign(carry, { on: true, k: 0, x: null, a: g("rotation"), v: 0, from: { x: g("x"), y: g("y"), rotation: g("rotation"), scale: g("scale") } });
        play("paper");
      }, null, .4)
      .to(carry, { k: 1, duration: .16, ease: "power1.out" }, .4)
      .to("#envGround", { opacity: 0, duration: .25 }, .45)
      .to("#torso", { rotation: -5, duration: .3, ease: "back.out(1.6)" }, .5).to("#neck", { rotation: -6, duration: .3, ease: "back.out(1.6)" }, .52);
  }
  tl.addLabel("no");
  [-1, 1, -1, 1, -1].forEach((d, i) => tl.to("#head", { scaleX: d < 0 ? .7 : 1, rotation: d * 7, duration: .13, ease: "sine.inOut" }, `no+=${i * .13}`).to("#neck", { rotation: -6 + d * 5, duration: .13, ease: "sine.inOut" }, `no+=${i * .13 + .03}`));
  tl.to("#head", { scaleX: 1, rotation: -8, duration: .2, ease: "power2.out" }).to("#head,#neck,#torso", { rotation: 0, duration: .35, ease: "sine.inOut" }, "+=.6");
}

/* =====================================================================
   3. ADDRESSING
   ===================================================================== */
/* Moves the camera towards the envelope: near things grow faster than far ones. */
function camera(tl, at, z, dur, ease) {
  const r = restPose(), o = `${r.x + innerWidth / 2}px ${r.y + innerHeight / 2}px`;
  tl.to("#front", { scale: 1 + z * .85, y: z * innerHeight * .1, transformOrigin: o, duration: dur, ease }, at)
    .to("#frame", { scale: 1 + z * .4, duration: dur, ease }, at).to("#land", { scale: 1 + z * .14, transformOrigin: "50% 100%", duration: dur, ease }, at)
    .to("#dim", { opacity: z * .45, duration: dur, ease }, at);
}
function addressing() {
  setStep("addressing"); stopIdle(); delete document.body.dataset.ready;
  input.blur();
  say(`Letter found for ${guest.name}. The envelope is being addressed.`);
  const name = $("#envName span"); name.textContent = guest.name;
  name.style.fontSize = ""; const room = $("#envName").clientWidth;
  if (name.offsetWidth > room) name.style.fontSize = room / name.offsetWidth + "em";
  gsap.set(name, { "--wipe": 0, webkitMaskPosition: "100% 0", maskPosition: "100% 0" });

  const tl = gsap.timeline({ id: "addressing", onComplete: awaitSeal });
  tl.to("#neck", { rotation: -5, duration: .12, ease: "sine.out" }, .1)
    .to("#neck", { rotation: 20, duration: .16, ease: "power2.inOut" }, .22).to("#neck", { rotation: 0, duration: .2, ease: "back.out(2)" }, .38)
    .to("#neck", { rotation: 15, duration: .15, ease: "power2.inOut" }, .6).to("#neck", { rotation: 0, duration: .25, ease: "back.out(2)" }, .75)
    .to("#medal", { rotation: -10, duration: .2 }, .3).to("#medal", { rotation: 0, duration: .8, ease: "elastic.out(1,.4)" }, .5)
    .to(form, { y: 12, duration: .14, ease: "sine.out" }, .15).to(form, { y: -innerHeight, rotation: 4, duration: .5, ease: "power2.in" }, .29).set(form, { visibility: "hidden" }, .8);
  camera(tl, .55, 1, 1.250, "power2.inOut");
  tl.call(() => { carry.on = false; }, null, .56)
    .to("#envGround", { opacity: 0, duration: .4 }, .6)
    .to("#rig", { x: 0, scale: 1, duration: 1.200, ease: "power3.inOut" }, .6)
    .to("#rig", { y: 0, duration: 1.200, ease: "back.inOut(1.1)" }, .6)
    .to("#rig", { rotation: 3, duration: .6, ease: "sine.inOut" }, .6).to("#rig", { rotation: 0, duration: .75, ease: "back.out(1.6)" }, 1.200)
    .to("#env", { rotationX: 0, duration: .8, ease: "sine.inOut" }, .8)
    .to("#rigShadow", { opacity: .9, duration: .9, ease: "power1.in" }, .8);

  // the quill: each letter is a small push, the nib bobbing as it goes
  const W = 1.750, n = [...guest.name].length, each = Math.min(.17, 1.300 / n), pen = { p: 0 };
  const write = () => {
    const box = $("#envFront"), w = name.offsetWidth, h = name.offsetHeight, pos = 100 - pen.p * 100;
    name.style.maskPosition = name.style.webkitMaskPosition = `${pos}% 0`;
    const x = name.offsetLeft + $("#envName").offsetLeft + (pen.p * 1.200 - .1) * w, y = $("#envName").offsetTop + name.offsetTop + h * (.66 - .2 * Math.sin(pen.p * n * 6.280));
    gsap.set("#quill", { x, y: y - $("#quill").clientHeight, rotation: 5 * Math.sin(pen.p * n * 6.280 + 1) });
    return box;
  };
  tl.set("#quill", { visibility: "visible" }, W - .3).call(write, null, W - .3)
    .fromTo("#quill", { opacity: 0 }, { opacity: 1, duration: .25, ease: "power2.out" }, W - .3);
  for (let i = 0; i < n; i++) tl.to(pen, { p: (i + 1) / n, duration: each, ease: "sine.inOut", onUpdate: write }, W + i * each).call(play, ["pen"], W + i * each);
  const E = W + n * each;
  tl.to("#quill", { x: "+=60", y: "-=90", rotation: 18, duration: .4, ease: "power2.in" }, E + .05).to("#quill", { opacity: 0, duration: .15 }, E + .3).set("#quill", { visibility: "hidden" }, E + .46);

  // dip, then turn over
  const F = E + .5;
  tl.to("#rig", { scale: .93, duration: .32, ease: "sine.inOut" }, F).to("#rig", { scale: 1, duration: .5, ease: "back.out(1.8)" }, F + .45)
    .to("#rig", { y: -innerHeight * .03, duration: .4, ease: "sine.out" }, F).to("#rig", { y: 0, duration: .45, ease: "bounce.out" }, F + .45)
    .to("#env", { rotationY: -12, duration: .2, ease: "sine.out" }, F).to("#env", { rotationY: 186, duration: .62, ease: "power2.inOut" }, F + .2).to("#env", { rotationY: 180, duration: .25, ease: "sine.inOut" }, F + .82)
    .to("#rigShadow", { scale: 1.340, opacity: .6, duration: .4, ease: "sine.out" }, F).to("#rigShadow", { scale: 1.200, opacity: .9, duration: .45, ease: "power2.in" }, F + .42)
    .call(play, ["paper"], F + .3);
  run(tl, "pen");
}

/* =====================================================================
   4. THE SEAL
   ===================================================================== */
const seal = $("#seal"), hint = $("#hint");
function awaitSeal() {
  prepare();
  setStep("seal"); seal.disabled = false; seal.focus({ preventScroll: true });
  gsap.fromTo(hint, { visibility: "visible", opacity: 0, y: calm() ? 0 : 14 }, { opacity: 1, y: 0, duration: .4, ease: "power2.out" });
  say(`The envelope is addressed to ${guest.name}. Press the wax seal to break it.`);
}
seal.addEventListener("click", () => { if (step === "seal") opening(); });

/* =====================================================================
   5 and 6. OPENING AND READING (under 5 s from the crack)
   ===================================================================== */
const reader = $("#reader"), letter = $("#letter");
const narrow = () => innerWidth < 960;
/* The pigeon's place while the letter is read: smaller, at the edge. */
const perch = () => narrow() ? { x: 0, y: $("#sill").offsetHeight * .46 - 14, scale: Math.min(.8, (parseFloat(getComputedStyle(reader).bottom) + 16) / pw()) } : { x: 24 - $("#flyer").offsetLeft, y: 0, scale: Math.min(.9, (innerWidth - 600) / 2 / pw() * .82) };

/* The lantern moves out from under the letter, or off the sill on a phone. */
const lampSpot = () => ({ x: narrow() ? innerWidth : innerWidth * .8 - $("#flyer").offsetLeft - pw() * 1.240 });

function fillLetter() {
  $("#dearName").textContent = guest.name;
  $("#message").textContent = guest.message;
  $("#enclosed").textContent = `Enclosed: the ${cardName(guest)}, which is yours to keep. The pigeon has been paid in full and expects no reply.`;
  drawCard(guest);
  reader.hidden = false; reader.scrollTop = 0; letter.style.minHeight = "";
  letter.style.minHeight = Math.ceil(letter.offsetHeight / 3) * 3 + "px";       // three equal folds
  gsap.set(reader, { visibility: "hidden", y: 0, opacity: 1 });
}
/* Blank folded sheet, the exact size and place of the real letter. */
function buildSheet() {
  const b = letter.getBoundingClientRect(), sheet = $("#sheet");
  sheet.querySelectorAll(".panel").forEach(p => p.remove());
  [0, 1, 2].forEach(i => sheet.insertAdjacentHTML("beforeend", `<div class="panel" id="fold${i}" style="top:${i * 33.3333}%"><div class="face"><div class="paper" style="top:${-i * 100}%"></div><i style="--dir:${i ? "180deg" : "0deg"}"></i></div>${i === 1 ? "" : `<div class="back"><i style="--dir:${i ? "180deg" : "0deg"}"></i></div>`}</div>`));
  gsap.set(sheet, { left: b.left, top: b.top, width: b.width, height: b.height });
  gsap.set("#fold0", { transformOrigin: "50% 100%", rotationX: -180, z: 1.200 });
  gsap.set("#fold2", { transformOrigin: "50% 0%", rotationX: 180, z: .6 });
  return b;
}
/* Done while the guest looks at the seal, so the click itself has nothing to wait for. */
let sheetBox;
function prepare() { fillLetter(); sheetBox = buildSheet(); }
/* Splits text into words so ink can run along each line; undone when finished. */
function inkIn(tl, at) {
  let row = -1, top = null; const undo = [];
  letter.querySelectorAll("[data-ink]").forEach(el => {
    if (el.dataset.ink === "whole") { row += 2; top = null; tl.fromTo(el, { opacity: 0, y: 7 }, { opacity: 1, y: 0, duration: .3, ease: "power2.out", clearProps: "all" }, at + row * .035); return; }
    const text = el.textContent; el.textContent = "";
    text.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) return el.append(w); const s = document.createElement("span"); s.style.display = "inline-block"; s.textContent = w; el.append(s); });
    undo.push(() => { el.textContent = text; });
  });
  row = 0; top = null;
  const left = letter.getBoundingClientRect().left, spans = [...letter.querySelectorAll("[data-ink]:not([data-ink=whole]) > span")];
  const spots = spans.map(s => s.getBoundingClientRect());
  spans.forEach((s, i) => {
    if (top === null || Math.abs(spots[i].top - top) > 12) { row++; top = spots[i].top; }
    tl.fromTo(s, { opacity: 0, y: 3 }, { opacity: 1, y: 0, duration: .2, ease: "power1.out" }, at + .1 + row * .036 + (spots[i].left - left) / letter.offsetWidth * .14);
  });
  tl.add(() => undo.forEach(f => f()));
}

function opening() {
  setStep("opening"); seal.disabled = true; skippable(true);
  $("#skip").focus({ preventScroll: true });
  gsap.killTweensOf(hint); gsap.set(hint, { visibility: "hidden" });
  const b = sheetBox, W = innerWidth, H = innerHeight, w = ew(), h = w * 2 / 3;
  const cx = b.left + b.width / 2 - W / 2, cy = b.top + b.height / 2 - H / 2;          // sheet centre, from screen centre
  const tuck = Math.min(w * .9 / b.width, h * .84 / (b.height / 3)), fit = Math.min(.92, H * .84 / b.height);
  gsap.set("#sheet", { visibility: "hidden", x: -cx, y: -cy + h * .03, scale: tuck, z: 1.500, rotation: 0 });
  gsap.set("#sheetShadow", { opacity: 0, scaleY: 1 });

  const tl = gsap.timeline({ id: "opening", onComplete: reading });
  // the seal: pressed, cracked, parted
  tl.to("#waxWhole", { scale: .94, duration: .09, ease: "power2.out" }, 0)
    .to("#rig", { scale: .985, duration: .09, ease: "power2.out" }, 0).to("#rig", { scale: 1, duration: .5, ease: "elastic.out(1,.4)" }, .14)
    .call(play, ["seal"], .1).to("#cracks", { opacity: 1, duration: .03 }, .1)
    .to("#waxWhole", { rotation: 1.500, duration: .03, repeat: 3, yoyo: true }, .11)
    .set("#waxWhole", { visibility: "hidden" }, .26).set("#waxHigh,#waxLow,#waxBits", { visibility: "visible" }, .26)
    .to("#waxHigh", { y: -w * .006, rotation: -2, duration: .14, ease: "power3.out" }, .26).to("#waxLow", { y: w * .012, rotation: 3, duration: .2, ease: "back.out(3)" }, .26);
  document.querySelectorAll("#waxBits .bit").forEach((el, i) => {
    const crumb = i > 6, side = crumb ? (i - 12.500) / 5 : (i - 3) / 3, d = rand(.62, .95), up = rand(.02, crumb ? .16 : .09) * w;
    tl.to(el, { x: side * w * rand(.08, .26), rotation: rand(-260, 260), duration: d, ease: "power1.out" }, .26)
      .to(el, { y: -up, duration: d * .27, ease: "power2.out" }, .26).to(el, { y: H * .62, duration: d * .73, ease: "power2.in" }, .26 + d * .27);
  });
  // the flap: a small resistance, then up and over
  tl.call(play, ["paper"], .55)
    .to("#flap", { rotationX: 14, duration: .13, ease: "power2.out" }, .46).to("#flap", { rotationX: 9, duration: .08, ease: "sine.inOut" }, .59)
    .to("#flap", { rotationX: 187, duration: .56, ease: "power2.inOut" }, .67).to("#flap", { rotationX: 180, duration: .22, ease: "sine.inOut" }, 1.230)
    .to("#flap", { z: .3, duration: .2 }, .95)
    .set("#sheet", { visibility: "visible" }, .9)
  // the letter: drawn out against friction
    .call(play, ["paper"], 1.200)
    .to("#sheet", { y: -cy + h * .045, duration: .12, ease: "sine.out" }, 1.080)
    .to("#sheet", { y: -cy - h * 1.020, duration: .66, ease: "power2.inOut" }, 1.200)
    .to("#rig", { y: h * .12, duration: .6, ease: "sine.inOut" }, 1.250)
    .to("#rig", { y: H, rotation: -7, duration: .62, ease: "power2.in" }, 1.850)
    .to("#rigShadow", { opacity: 0, duration: .3 }, 1.850)
    .set("#sheet", { z: 30 }, 1.880)
    .to("#sheet", { y: -cy, scale: fit, duration: .8, ease: "power3.inOut" }, 1.880)
    .to("#sheet", { rotation: 2.200, duration: .36, ease: "sine.inOut" }, 1.880).to("#sheet", { rotation: 0, duration: .55, ease: "back.out(1.4)" }, 2.240)
    .to("#sheetShadow", { opacity: .8, duration: .5 }, 1.950);
  // unfolding in thirds, light sliding over each panel as it turns
  const unfold = (n, at, sign) => tl
    .to(`#fold${n}`, { rotationX: 7 * sign, z: 0, duration: .66, ease: "power2.inOut" }, at).to(`#fold${n}`, { rotationX: 0, duration: .32, ease: "sine.inOut" }, at + .66)
    .fromTo(`#fold${n} .back i`, { opacity: 0 }, { opacity: .8, duration: .33, ease: "power1.in", immediateRender: false }, at)
    .fromTo(`#fold${n} .face i`, { opacity: .85 }, { opacity: .1, duration: .36, ease: "power1.out" }, at + .33).to(`#fold${n} .face i`, { opacity: 0, duration: .3 }, at + .69)
    .call(play, ["paper"], at + .1);
  tl.set("#fold1 i", { opacity: .75 }, 1.900);
  unfold(0, 2.300, 1); unfold(2, 2.620, -1);
  tl.to("#fold1 i", { opacity: .35, duration: .4, ease: "power1.inOut" }, 2.450).to("#fold1 i", { opacity: 0, duration: .5, ease: "power1.out" }, 2.850)
    .to("#sheetShadow", { scaleY: 3.100, duration: .95, ease: "power2.inOut" }, 2.350);
  // settle to reading size while the camera draws back
  const S = 3.220, strip = reader.getBoundingClientRect().bottom;
  camera(tl, S - .5, 0, 1, "power2.inOut");
  tl.to("#flyer", { ...perch(), duration: 1, ease: "power2.inOut" }, S - .5)
    .to("#lantern,#glow", { ...lampSpot(), duration: 1, ease: "power2.inOut" }, S - .5)
    .to("#dim", { opacity: .3, duration: .6 }, S)
    .to("#sheet", { x: 0, y: 0, z: 0, scale: 1, duration: .62, ease: "power3.inOut" }, S)
    .fromTo("#stage", { clipPath: "inset(0px 0px 0px 0px)" }, { clipPath: `inset(0px 0px ${H - strip}px 0px)`, duration: .5, ease: "power2.inOut", immediateRender: false }, S + .1)
    .set(reader, { visibility: "visible" }, S + .63).set("#sheet,#rig,#stage", { visibility: "hidden" }, S + .65);
  // ink, and the card from behind the page
  inkIn(tl, S + .55);
  const from = narrow() ? { x: 10, y: 130, rotation: 0 } : { x: -190, y: 20, rotation: 0 };
  tl.fromTo("#card", from, { x: narrow() ? 0 : 12, y: narrow() ? -5 : 0, rotation: narrow() ? -10 : 10, duration: .5, ease: "power3.out" }, S + .9)
    .to("#card", { x: 0, y: 0, rotation: narrow() ? -7 : 7, duration: .3, ease: "sine.inOut" }, S + 1.400)
    .fromTo("#stamp", { opacity: 0, scale: 1.700, rotation: -24 }, { opacity: .88, scale: 1, rotation: -13, duration: .24, ease: "power3.in" }, S + 1.250);
  tl.timeScale(1.080);                          // keeps the whole opening under 5 s
  run(tl, "seal");
}
function reading() {
  gsap.set("#stage,#sheet,#rig", { visibility: "hidden" });
  setStep("reading"); skippable(false); $("#again").hidden = false; document.body.dataset.ready = "";
  reader.focus({ preventScroll: true });
  say(`The letter is open. Official Summons to Game Night, for ${guest.name}.`);
  idle();
}

/* =====================================================================
   7. AFTERWARDS
   ===================================================================== */
$("#pigeon").addEventListener("click", () => {
  if (!("ready" in document.body.dataset) || calm()) return;
  stopIdle();
  const tl = idleTl = gsap.timeline({ onComplete: idle });
  rand([
    // startled hop, wings and all
    () => {
      tl.to("#torso", { yPercent: 3.200, duration: .12, ease: "power2.out" }).to("#legs", { scaleY: .82, duration: .12, ease: "power2.out" }, "<").call(wingsOpen, [true])
        .set("#nearWing,#farWing", { scaleY: .5, rotation: -40 }).addLabel("up")
        .to("#torso,#legs", { yPercent: 0, scaleY: 1, duration: .1 }, "up").to("#lift", { y: -pw() * .2, duration: .28, ease: "power2.out" }, "up").to("#lift", { y: 0, duration: .24, ease: "power2.in" }, "up+=.3");
      beat(tl, tl.labels.up, .26); beat(tl, tl.labels.up + .26, .26);
      tl.addLabel("down", "up+=.54").call(wingsOpen, [false], "down").call(play, ["land"], "down")
        .to("#torso", { yPercent: 2.400, duration: .09, ease: "power2.out" }, "down").to("#legs", { scaleY: .86, duration: .09 }, "down")
        .to("#torso,#legs", { yPercent: 0, scaleY: 1, duration: .4, ease: "back.out(2.5)" }, "down+=.09");
    },
    // affronted: looks away, then back
    () => tl.to("#torso", { rotation: -7, duration: .2, ease: "power3.out" }).to("#head", { scaleX: -1, xPercent: -6, duration: .16, ease: "power2.inOut" }, "<").to("#lid", { scaleY: .75, duration: .1 })
      .to("#head", { scaleX: 1, xPercent: 0, duration: .15, ease: "power2.inOut" }, "+=1").to("#lid", { scaleY: .3, duration: .1 }, "<").to("#torso", { rotation: 0, duration: .3, ease: "sine.inOut" }, "<"),
    () => ruffle(tl),
    // a small bow
    () => tl.to("#torso", { rotation: 13, duration: .3, ease: "power2.inOut" }).to("#neck", { rotation: 16, duration: .3, ease: "power2.inOut" }, "<.04").to("#lid", { scaleY: 1, duration: .15 }, "<").to("#torso,#neck", { rotation: 0, duration: .45, ease: "back.out(1.5)" }, "+=.35").to("#lid", { scaleY: .3, duration: .15 }, "<")
  ])();
});

$("#again").addEventListener("click", () => {
  if (step !== "reading") return;
  setStep("returning"); stopIdle(); $("#again").hidden = true; delete document.body.dataset.ready;
  say("The letter has been returned. Please enter a name.");
  const tl = gsap.timeline({ onComplete: ask });
  tl.to(reader, calm() ? { opacity: 0, duration: .25 } : { y: innerHeight, duration: .55, ease: "power2.in" })
    .to("#flyer", { x: 0, y: 0, scale: 1, duration: calm() ? 0 : .6, ease: "power2.inOut" }, calm() ? ">" : .25)
    .to("#lantern,#glow", { x: 0, duration: calm() ? 0 : .6, ease: "power2.inOut" }, "<").to("#dim", { opacity: 0, duration: .3 }, "<")
    .add(() => { reader.hidden = true; play("paper"); });
});

$("#skip").addEventListener("click", () => { if (main && main.progress() < 1 && !main.paused()) finish(main); });

let seenW = innerWidth, seenH = innerHeight;
addEventListener("resize", () => {
  if (innerWidth === seenW && Math.abs(innerHeight - seenH) < 100) return;     // only a browser bar sliding away
  seenW = innerWidth; seenH = innerHeight;
  if (step === "ask" && !carry.on) gsap.set("#rig", restPose());
  if (step === "seal") prepare();
  if (step === "reading") { gsap.set("#flyer", perch()); gsap.set("#lantern,#glow", lampSpot()); gsap.set("#card", { clearProps: "transform" }); }
  if ((step === "arrival" || step === "opening") && main) finish(main);       // positions were measured for the old size
});

/* ---------- snow ---------- */
function snowfall() {
  const cv = $("#snow"), c = cv.getContext("2d"); let flakes = [];
  const size = () => { cv.width = cv.offsetWidth; cv.height = cv.offsetHeight; flakes = Array.from({ length: Math.min(90, cv.width / 9) }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: rand(.6, 2.300), p: rand(0, 6) })); };
  size(); addEventListener("resize", size);
  gsap.ticker.add((t, ms) => {
    if (calm()) return c.clearRect(0, 0, cv.width, cv.height);
    c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = "#dfe6f5"; c.beginPath();
    for (const f of flakes) {
      f.y += (12 + f.r * 16) * Math.min(ms, 60) / 1000; if (f.y > cv.height) { f.y = -4; f.x = Math.random() * cv.width; }
      const x = f.x + Math.sin(t * .6 + f.p) * 9; c.moveTo(x + f.r, f.y); c.arc(x, f.y, f.r, 0, 6.300);
    }
    c.globalAlpha = .75; c.fill();
  });
}

/* Warns the host about typing slips in guests.js. */
function checkGuests() {
  const cards = new Set(), names = new Set();
  GUESTS.forEach(g => {
    if (!RANKS[g.rank] || !SUITS[g.suit]) console.warn(`guests.js: ${g.name} has an unknown card (${g.rank} of ${g.suit}).`);
    if (cards.has(g.rank + g.suit)) console.warn(`guests.js: ${g.name} shares a card with another guest.`);
    cards.add(g.rank + g.suit);
    new Set([g.name, ...(g.aliases || [])].map(plain)).forEach(n => { if (names.has(n)) console.warn(`guests.js: "${n}" belongs to two guests.`); names.add(n); });
  });
}

drawPigeon(); drawScenery(); drawSeal(); checkGuests();
const origin = (x, y) => ({ transformOrigin: `${x / 4.200}% ${y / 3.800}%` });       // from drawing units
for (const j in JOINTS) gsap.set(j, origin(...JOINTS[j].split(" ")));
document.querySelectorAll(".tailFeather").forEach((f, i) => gsap.set(f, origin(128, 246 + i * 2)));
gsap.to("#flame", { scaleY: 1.080, scaleX: .94, transformOrigin: "50% 100%", duration: .5, repeat: -1, yoyo: true, repeatRefresh: true, ease: "sine.inOut", paused: calm() });
snowfall();
document.fonts.load("20px Pinyon");           // the envelope script, fetched before it is needed
Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]).then(arrival);
})();
