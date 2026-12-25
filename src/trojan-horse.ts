// O Cavalo de Troia, à porta da cidade: sobe-se pela rampa até à barriga, onde se escondem os soldados gregos,
// e de lá pela escada do pescoço até ao varandim em cima da cabeça.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { beam, joint, loft, ring, v, type Ground, type Model } from "./landmark-parts";
import { limb } from "./world-landmarks";

const PLANK = ["#b98350", "#a87443", "#c8935d", "#9c6a3c"], DARK = "#5f3d23", RIB = "#7a5030", GOLD = "#e8b93c", RED = "#b8372b", CREAM = "#f0dfba";
const STONE = ["#d3bd92", "#c4ac80", "#dcc9a2"], BRONZE = "#c98f3e", SKIN = "#d99e74";

// Medidas do cavalo, virado para +z ("f"). As alturas contam-se a partir do chão onde pousa.
const HALL = 10;                                 // o chão da barriga
const RAMP = { half: 1.6, from: -26, to: -0.5 }; // a rampa entra pela barriga, entre as pernas de trás
const rampAt = (f: number) => HALL + (f - RAMP.to) * 0.54;
const HATCH = -7.5;                              // onde a rampa passa a estar dentro do cavalo
const STAIR = { half: 1.35, from: 3, to: 10.6 };
const TOP = 25.2;                                // o varandim
const stairAt = (f: number) => HALL + ((f - STAIR.from) * (TOP - HALL)) / (STAIR.to - STAIR.from);
const DECK = { half: 1.7, to: 14.6 };
const SIDE = 3.25;                               // meia largura da barriga, por dentro
const BASE = { w: 6.9, d: 12.6 };                // meio estrado das rodas
const CREW: [e: number, f: number][] = [[-1, -6.4], [1, -5.6], [-1, -4.2], [1, -3.2], [-1, -1.8]];
const YARD = { w: 9, d: 14.2 };                  // meio terreiro de pedra
const GATE_Z = -19.5;                            // a porta de Troia

// Soldado grego sentado, virado para +z
function soldier(s: B.Scene, root: B.TransformNode, mat: B.Material, x: number, y: number, z: number, turn: number, tunic: string) {
  const all = joint(s, root, x, y, z), P: B.Mesh[] = [];
  all.rotation.y = turn;
  P.push(paint(place(box(s, 0.9, 0.5, 0.6), 0, 0.25, -0.05), RIB));
  for (const e of [-1, 1]) {
    limb(s, P, v(e * 0.2, 0.62, 0), v(e * 0.24, 0.62, 0.55), 0.17, 0.14, tunic, 6);
    limb(s, P, v(e * 0.24, 0.62, 0.55), v(e * 0.24, 0.08, 0.6), 0.14, 0.12, BRONZE, 6);
    limb(s, P, v(e * 0.36, 1.3, 0), v(e * 0.4, 0.88, 0.3), 0.13, 0.1, SKIN, 6);
  }
  limb(s, P, v(0, 0.55, 0), v(0, 1.4, 0), 0.32, 0.38, BRONZE, 7);
  limb(s, P, v(0, 0.55, 0), v(0, 0.75, 0), 0.38, 0.35, tunic, 7);
  P.push(beam(s, v(0.55, 0.02, 0.35), v(0.6, 2.7, 0.2), 0.07, DARK), paint(place(cyl(s, 0.35, 0, 0.16, 4), 0.605, 2.85, 0.19), "#d5dde0"));
  P.push(paint(place(cyl(s, 0.1, 0.95, 0.95, 12), -0.52, 0.8, 0.35, 1, 1, 1, Math.PI / 2, -0.5), RED));
  P.push(paint(place(cyl(s, 0.14, 0.4, 0.4, 8), -0.54, 0.8, 0.37, 1, 1, 1, Math.PI / 2, -0.5), GOLD));
  merge("soldado", P.splice(0), mat).parent = all;
  // cabeça com elmo e penacho
  const head = joint(s, all, 0, 1.45, 0);
  P.push(paint(place(ico(s, 0.27), 0, 0.27, 0.03), SKIN), paint(place(ico(s, 0.32), 0, 0.34, -0.04, 1, 1.05, 1), BRONZE));
  for (const e of [-1, 1]) P.push(paint(place(box(s, 0.1, 0.32, 0.18), e * 0.22, 0.14, 0.17), BRONZE), paint(place(ico(s, 0.04, 0), e * 0.1, 0.29, 0.28), "#2a1a14"));
  P.push(paint(place(box(s, 0.05, 0.22, 0.06), 0, 0.27, 0.3), BRONZE));
  for (let i = 0; i < 6; i++) { const a = 0.9 - i * 0.42; P.push(paint(place(box(s, 0.09, 0.26, 0.2), 0, 0.34 + Math.cos(a) * 0.42, Math.sin(a) * 0.42, 1, 1, 1, a), i % 2 ? RED : "#d14b3c")); }
  merge("soldadoCabeca", P, mat).parent = head;
  return head;
}

export function trojanHorse(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
  let base = -Infinity;
  for (let x = -6; x <= 6; x += 2) for (let z = -12; z <= 12; z += 2) base = Math.max(base, low(x, z));
  base += 0.1;
  const P: B.Mesh[] = [];
  const done = (name: string, parent: B.TransformNode, m: B.Material = mat) => { const all = merge(name, P.splice(0), m); all.parent = parent; return all; };
  const glow = new B.StandardMaterial("cavaloBrilho", s);
  glow.disableLighting = true; glow.emissiveColor = new B.Color3(1, 0.72, 0.25);

  // Olha para sul, para a cidade; a rampa desce para norte, para o lado da praia
  const all = joint(s, root, 0, base, 0);
  all.rotation.y = Math.PI;
  const plank = (i: number, k: number) => PLANK[(i * 5 + k * 3 + ((i * k) % 3)) % PLANK.length];

  // ---- terreiro de pedra, para as rodas assentarem, estrado e rodas ----
  for (const [w, d, y, hex] of [[17.5, 28, 0, STONE[1]], [18.3, 28.8, -0.5, STONE[0]], [19.3, 29.8, -1.4, STONE[1]]] as [number, number, number, string][]) P.push(paint(place(box(s, w, 6, d), 0, y - 2.98, 0), hex));
  for (const e of [-1, 1]) {
    P.push(paint(place(box(s, 1.1, 1.1, 24.5), e * 4.2, 2.1, 0), RIB));
    for (const f of [-8.6, 0, 8.6]) {
      P.push(paint(place(cyl(s, 0.9, 4.6, 4.6, 14), e * 5.7, 2.2, f, 1, 1, 1, 0, 0, Math.PI / 2), "#93633a"));
      P.push(paint(place(cyl(s, 1, 3.7, 3.7, 14), e * 5.7, 2.2, f, 1, 1, 1, 0, 0, Math.PI / 2), PLANK[2]));
      P.push(paint(place(cyl(s, 1.5, 1.1, 1.1, 8), e * 5.8, 2.2, f, 1, 1, 1, 0, 0, Math.PI / 2), DARK));
      for (const a of [0, 1.05, 2.1]) P.push(paint(place(box(s, 1.12, 3.8, 0.34), e * 5.7, 2.2, f, 1, 1, 1, a), RIB));
      P.push(paint(place(cyl(s, 1.6, 0.5, 0.5, 6), e * 5.85, 2.2, f, 1, 1, 1, 0, 0, Math.PI / 2), GOLD));
    }
  }
  for (let i = 0; i < 9; i++) {
    const f = -11.2 + i * 2.8;
    P.push(paint(place(box(s, 9.6, 0.35, 2.6), 0, 2.8, f), PLANK[i % 4]));
  }
  for (const f of [-12.1, 12.1]) P.push(paint(place(box(s, 9.8, 1.3, 0.7), 0, 2.2, f), DARK));
  // cordas com que o iam puxar, no chão à frente
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) {
    const at = (n: number) => { const x = e * (2.2 + n * 0.7 + (n % 2) * 0.5), f = 12.4 + n * 1.2; return v(x, n ? low(-x, -f) - base + 0.12 : 2.2, f); };
    P.push(beam(s, at(i), at(i + 1), 0.2, "#d9c08d"));
  }

  // ---- pernas: tábuas à volta, com cascos e joelheiras ----
  for (const e of [-1, 1]) for (const back of [true, false]) {
    const f = back ? -7.6 : 6.4, bend = back ? -0.9 : 0.35, x = e * 3.15;
    const shape: [number, number, number, number][] = [[3, 0, 1.05, 1.15], [4.2, 0, 0.8, 0.9], [6.2, bend, 0.85, 1.05], [7.4, bend * 0.8, 1.05, 1.35], [10.2, back ? 0.5 : 0, 1.2, back ? 2.3 : 1.7], [12.4, back ? 0.8 : -0.2, 1, back ? 2.2 : 1.6]];
    P.push(loft(s, shape.map(([y, df, ru, rw]) => ring(v(x + (y > 9 ? e * 0.15 : 0), y, f + df), ru, rw, 9)), (i, k) => plank(i, k + (back ? 2 : 0))));
    P.push(paint(place(cyl(s, 0.9, 2.3, 2.8, 9), x, 3.35, f + 0.1), DARK));
    P.push(paint(place(cyl(s, 0.4, 2.1, 2.1, 9), x, 6.2, f + bend, 1, 1, 1.15), RED), paint(place(cyl(s, 0.18, 2.3, 2.3, 9), x, 6.5, f + bend, 1, 1, 1.15), GOLD), paint(place(cyl(s, 0.18, 2.3, 2.3, 9), x, 5.9, f + bend, 1, 1, 1.15), GOLD));
  }
  done("cavaloPernas", all);

  // ---- a barriga: esqueleto à vista por dentro e tábuas por fora ----
  // [f, altura do meio, meia largura, meia altura]
  const HULL: [number, number, number, number][] = [[-10.3, 13.2, 0.7, 0.8], [-9.5, 12.8, 2.7, 2.6], [HATCH, 12.3, 4, 4], [-4, 12.2, 4.05, 4], [RAMP.to, 12.1, 4.1, 4], [3, 12.2, 4.1, 4.1], [6.4, 12.5, 3.9, 4.2], [8.4, 13, 3, 3.5], [9.4, 13.3, 1.4, 1.8]];
  const N = 16, up = v(0, 1, 0), side = v(1, 0, 0);
  // o buraco da barriga: as três tábuas de baixo
  const isHatch = (i: number, k: number) => (i === 2 || i === 3) && k >= 10 && k <= 12;
  const hull = loft(s, HULL.map(([f, y, ru, rh]) => ring(v(0, y, f), ru, rh, N, side, up)), (i, k) => (isHatch(i, k) ? null : plank(i, k)), PLANK[1]);
  // pescoço, à volta da escada
  const slope = v(0, TOP - HALL, STAIR.to - STAIR.from).normalize(), across = v(0, slope.z, -slope.y);   // "across" aponta para a nuca
  const onNeck = (k: number, off = 1.55) => { const f = STAIR.from - 0.3 + (STAIR.to - STAIR.from) * k; return v(0, stairAt(f) + off, f); };
  const NECK: [number, number, number][] = [[0.22, 3.4, 3.1], [0.42, 2.85, 2.7], [0.6, 2.4, 2.35], [0.78, 2.1, 2.1], [0.92, 2, 1.95]];
  const neck = loft(s, NECK.map(([k, ru, rh]) => ring(onNeck(k), ru, rh, N, side, across)), (i, k) => plank(i + 3, k));
  P.push(hull, neck);
  // faixas pintadas por fora: peitoral e cilha, com discos dourados
  const band = (c: B.Vector3, ru: number, rh: number, w: B.Vector3, along: B.Vector3, wide: number, hex: string) =>
    P.push(loft(s, [ring(c.subtract(along.scale(wide / 2)), ru, rh, N, side, w), ring(c.add(along.scale(wide / 2)), ru, rh, N, side, w)], () => hex));
  const ahead = v(0, 0, 1);
  band(v(0, 12.2, 1.6), 4.2, 4.18, up, ahead, 1.5, RED);
  for (const f of [0.75, 2.45]) band(v(0, 12.2, f), 4.26, 4.24, up, ahead, 0.28, GOLD);
  for (const [k, ru, rh] of [[0.45, 2.92, 2.78], [0.74, 2.26, 2.24]]) {
    band(onNeck(k), ru, rh, across, slope, 0.7, RED);
    for (const t of [-0.45, 0.45]) band(onNeck(k).add(slope.scale(t)), ru + 0.05, rh + 0.05, across, slope, 0.2, GOLD);
  }
  for (const e of [-1, 1]) for (const [y, h, f] of [[12.4, 1.5, 1.6], [13.4, 1.9, -7.2], [12.8, 1.7, 5.8]]) {
    P.push(paint(place(cyl(s, 0.3, h * 1.3, h * 1.5, 12), e * (f === 1.6 ? 4.28 : 4.05), y, f, 1, 1, 1, 0, 0, -e * Math.PI / 2), GOLD), paint(place(cyl(s, 0.4, h * 0.6, h * 0.8, 10), e * (f === 1.6 ? 4.32 : 4.1), y, f, 1, 1, 1, 0, 0, -e * Math.PI / 2), RED));
  }
  // crina: tábuas espetadas ao longo do pescoço
  for (let i = 0; i < 11; i++) {
    const k = 0.24 + i * 0.066, c = onNeck(k), r = 3 - i * 0.1;
    P.push(beam(s, c.add(across.scale(r * 0.75)), c.add(across.scale(r + 1.05)).add(slope.scale(0.5)), 0.72, i % 2 ? DARK : "#8c2a22"));
  }
  const shell = done("cavaloCasca", all);

  // esqueleto: arcos e longarinas
  for (const [f, y, ru, rh] of HULL.slice(1, 8)) {
    const r = ring(v(0, y, f), ru - 0.12, rh - 0.12, N, side, up), open = f > HATCH - 0.1 && f < 2;
    for (let k = 0; k < N; k++) if (!(open && k >= 10 && k <= 12)) P.push(beam(s, r[k], r[(k + 1) % N], 0.3, RIB));
  }
  for (const [k, ru, rh] of NECK) {
    const r = ring(onNeck(k), ru - 0.1, rh - 0.1, N, side, across);
    for (let i = 0; i < N; i++) P.push(beam(s, r[i], r[(i + 1) % N], 0.24, RIB));
  }
  for (const a of [0, 0.7, 1.571, 2.44, Math.PI]) for (let i = 1; i < 7; i++) {
    const at = ([f, y, ru, rh]: typeof HULL[number]) => v(Math.cos(a) * (ru - 0.15), y + Math.sin(a) * (rh - 0.15), f);
    P.push(beam(s, at(HULL[i]), at(HULL[i + 1]), 0.24, DARK));
  }
  // o chão, dos dois lados da entrada e à frente dela
  for (let f = HATCH + 0.25, i = 0; f < RAMP.to; f += 0.5, i++) for (const e of [-1, 1]) P.push(paint(place(box(s, 1.8, 0.2, 0.47), e * 2.5, HALL - 0.1, f), PLANK[i % 4]));
  for (let f = RAMP.to + 0.25, i = 0; f < 4.6; f += 0.5, i++) P.push(paint(place(box(s, 6.8, 0.2, 0.47), 0, HALL - 0.1, f), PLANK[(i + 1) % 4]));
  // rampa
  for (const e of [-1, 1]) P.push(beam(s, v(e * 1.5, rampAt(RAMP.from) - 0.35, RAMP.from), v(e * 1.5, HALL - 0.35, RAMP.to), 0.36, DARK));
  for (let f = RAMP.from + 0.3, i = 0; f < RAMP.to; f += 0.6, i++) {
    P.push(paint(place(box(s, 3.4, 0.14, 0.64), 0, rampAt(f) - 0.07, f, 1, 1, 1, -Math.atan(0.54)), PLANK[(i * 3) % 4]));
    if (i % 2) P.push(paint(place(box(s, 3.2, 0.12, 0.12), 0, rampAt(f) + 0.02, f), RIB));
  }
  for (const f of [-17, -12.6]) for (const e of [-1, 1]) P.push(beam(s, v(e * 1.5, low(-e * 1.5, -f) - base - 0.5, f), v(e * 1.5, rampAt(f) - 0.3, f), 0.32, RIB));
  // escada do pescoço
  for (const e of [-1, 1]) P.push(beam(s, v(e * STAIR.half, HALL - 0.2, STAIR.from - 0.1), v(e * STAIR.half, TOP - 0.2, STAIR.to), 0.26, DARK));
  for (let i = 0; i < 30; i++) { const f = STAIR.from + ((i + 0.5) / 30) * (STAIR.to - STAIR.from); P.push(paint(place(box(s, STAIR.half * 2, 0.14, 0.4), 0, stairAt(f) - 0.07, f), PLANK[(i * 3) % 4])); }
  // varandim em cima da cabeça
  for (let f = STAIR.to + 0.05, i = 0; f < DECK.to; f += 0.5, i++) P.push(paint(place(box(s, 3.9, 0.2, 0.47), 0, TOP - 0.1, f + 0.2), PLANK[i % 4]));
  for (const e of [-1, 1]) {
    for (let i = 0; i < 5; i++) P.push(beam(s, v(e * 1.9, TOP - 0.2, STAIR.to + 0.1 + i * 0.99), v(e * 1.9, TOP + 1, STAIR.to + 0.1 + i * 0.99), 0.16, RIB));
    P.push(beam(s, v(e * 1.9, TOP + 1, STAIR.to), v(e * 1.9, TOP + 1, DECK.to), 0.2, RED), beam(s, v(e * 1.9, TOP + 0.5, STAIR.to), v(e * 1.9, TOP + 0.5, DECK.to), 0.12, RIB));
    P.push(beam(s, v(e * 1.5, TOP - 0.2, DECK.to - 0.3), v(e * 1.1, TOP - 4, DECK.to - 0.6), 0.26, DARK));
  }
  for (const h of [0.5, 1]) P.push(beam(s, v(-1.9, TOP + h, DECK.to), v(1.9, TOP + h, DECK.to), h === 1 ? 0.2 : 0.12, h === 1 ? RED : RIB));
  done("cavaloEsqueleto", all);

  // ---- cabeça ----
  const SNOUT: [number, number, number, number][] = [[9.2, 22.6, 1.5, 1.5], [10.1, 22.5, 2.1, 2.3], [11.8, 21.9, 2.1, 2.5], [13.6, 20.7, 1.75, 2.05], [15.8, 19.1, 1.4, 1.5], [17.8, 17.7, 1.4, 1.4], [18.9, 17, 1.1, 1.05]];
  const nod = v(0, -0.62, 0.785).normalize(), brow = v(0, nod.z, -nod.y);
  P.push(loft(s, SNOUT.map(([f, y, ru, rh]) => ring(v(0, y, f), ru, rh, 12, side, brow)), (i, k) => plank(i + 1, k), PLANK[3]));
  // queixada, boca e narinas
  P.push(loft(s, ([[11.2, 19.9, 1.5, 1.4], [13.4, 18.7, 1.25, 1], [16, 17, 1.05, 0.7], [17.6, 16, 0.85, 0.5]] as typeof SNOUT).map(([f, y, ru, rh]) => ring(v(0, y, f), ru, rh, 10, side, brow)), (i, k) => PLANK[(i + k) % 2 ? 1 : 3], PLANK[3]));
  for (const e of [-1, 1]) {
    P.push(paint(place(ico(s, 0.3), e * 0.75, 17.75, 18.9, 1, 1.2, 1), "#2f1d12"));
    // orelhas
    P.push(paint(place(cyl(s, 3, 0, 1.4, 5), e * 1.85, TOP + 0.6, 9.9, 1, 1, 0.6, -0.1, 0, -e * 0.16), PLANK[1]), paint(place(cyl(s, 2.1, 0, 0.8, 5), e * 1.87, TOP + 0.45, 10.15, 1, 1, 0.6, -0.1, 0, -e * 0.16), RED));
    // sobrancelha e órbita
    P.push(paint(place(cyl(s, 0.35, 1.5, 1.7, 10), e * 1.98, 21.9, 12.7, 1, 1, 1, 0, 0, -e * 1.4), DARK));
    P.push(paint(place(box(s, 0.5, 0.35, 2.1), e * 2.05, 22.75, 12.6, 1, 1, 1, 0.45), DARK));
  }
  // cabresto e testeira
  const strap = ([f, y, ru, rh]: typeof SNOUT[number], hex: string, wide: number) => band(v(0, y, f), ru + 0.1, rh + 0.1, brow, nod, wide, hex);
  strap([15.4, 19.35, 1.55, 1.7], RED, 0.6); strap([15.05, 19.6, 1.62, 1.77], GOLD, 0.18); strap([15.75, 19.1, 1.56, 1.7], GOLD, 0.18);
  strap([11.3, 22.05, 2.15, 2.5], RED, 0.55);
  for (const e of [-1, 1]) P.push(beam(s, v(e * 2.1, 21.5, 11.5), v(e * 1.68, 19.1, 15.3), 0.3, RED), paint(place(ico(s, 0.36), e * 1.7, 19.1, 15.4), GOLD));
  P.push(paint(place(cyl(s, 0.3, 1, 1.25, 10), 0, 22.6, 15.05, 1, 1, 1, 0.9), GOLD));
  done("cavaloCabeca", all);
  for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.52), e * 2.08, 21.95, 12.75, 0.55, 1, 1), "#ffffff"));
  done("cavaloOlhos", all, glow);

  // ---- cauda ----
  const tail = joint(s, all, 0, 14.4, -9.7);
  for (let i = 0; i < 5; i++) for (const e of [-1, 0, 1]) {
    const at = (n: number) => v(e * (0.32 + Math.sin(n * 0.7) * 0.4), 0.6 - n * n * 0.24 + n * 0.1, -n * 0.95 + n * n * 0.07);
    P.push(beam(s, at(i), at(i + 1.05), 0.5 - i * 0.05, (i + e) % 2 ? DARK : "#8c2a22"));
  }
  done("cavaloCauda", tail);

  // ---- os gregos escondidos e as lanternas ----
  const heads = CREW.map(([e, f], i) => ({ e, f, head: soldier(s, all, mat, e * 2.7, HALL, f, -e * Math.PI / 2, i % 2 ? "#3a6ea5" : RED) }));
  const lamps = ([[0, 14.4, -4], [0, 14.4, 1.4]] as [number, number, number][]).map(([x, y, f]) => {
    P.push(beam(s, v(x, y, f), v(x, 16, f), 0.06, DARK), paint(place(cyl(s, 0.12, 0.5, 0.34, 6), x, y, f), DARK), paint(place(cyl(s, 0.12, 0.34, 0.5, 6), x, y - 0.6, f), DARK));
    done("cavaloLanterna", all);
    P.push(paint(place(ico(s, 0.24), 0, 0, 0), "#ffffff"));
    const l = done("cavaloLuz", all, glow);
    l.position.set(x, y - 0.3, f);
    return l;
  });

  // ---- a porta de Troia, em pedra, com duas torres ----
  const solids: [x: number, z: number, w: number, d: number][] = [];
  const wall = (x: number, z: number, w: number, d: number, h: number, tone: number) => {
    const y0 = Math.min(low(x - w / 2, z), low(x + w / 2, z)) - 1.5, y1 = low(0, GATE_Z) + h, rows = Math.ceil((y1 - y0) / 1.1);
    // fiadas de pedra, mais largas em baixo
    for (let i = 0; i < rows; i++) {
      const k = 1 - i / rows, grow = k * 0.9;
      P.push(paint(place(box(s, w + grow, (y1 - y0) / rows + 0.02, d + grow), x, y0 + ((y1 - y0) * (i + 0.5)) / rows, z), STONE[(i * 2 + tone) % 3]));
    }
    P.push(paint(place(box(s, w + 0.5, 0.35, d + 0.5), x, y1 + 0.1, z), "#a98f63"));
    const teeth = (len: number, at: (t: number, e: number) => [number, number]) => { const n = Math.max(2, Math.round(len / 1.25)); for (let i = 0; i <= n; i++) for (const e of [-1, 1]) { const [px, pz] = at(-len / 2 + (len * i) / n, e); P.push(paint(place(box(s, 0.68, 0.95, 0.68), px, y1 + 0.7, pz), STONE[(i + tone) % 3])); } };
    teeth(w - 0.3, (t, e) => [x + t, z + e * (d / 2 - 0.12)]);
    if (d > 3) teeth(d - 0.3, (t, e) => [x + e * (w / 2 - 0.12), z + t]);
    solids.push([x, z, w + 1, d + 1]);
    return y1;
  };
  let towerTop = 0;
  for (const e of [-1, 1]) {
    towerTop = wall(e * 5.4, GATE_Z, 5, 5, 11, e + 1);
    wall(e * 11.6, GATE_Z - 0.6, 7.6, 2.4, 7.2, e + 2);
  }
  const gy = low(0, GATE_Z);
  // por cima da porta
  for (let i = 0; i < 3; i++) P.push(paint(place(box(s, 6.2, 1, 3), 0, gy + 6.6 + i, GATE_Z), STONE[i]));
  for (let i = -2; i <= 2; i++) P.push(paint(place(box(s, 0.68, 0.95, 0.68), i * 1.25, gy + 9.55, GATE_Z + 1.2), STONE[(i + 3) % 3]));
  // as portas de madeira, abertas para dentro
  for (const e of [-1, 1]) {
    P.push(paint(place(box(s, 0.35, 6.4, 2.7), e * 2.65, gy + 3, GATE_Z - 3), "#86552f"));
    for (const h of [1.2, 3, 4.8]) P.push(paint(place(box(s, 0.45, 0.35, 2.75), e * 2.65, gy + h, GATE_Z - 3), BRONZE));
    solids.push([e * 2.65, GATE_Z - 3, 0.8, 3]);
  }
  // fitas azuis com ondas, à volta das torres
  for (const e of [-1, 1]) {
    P.push(paint(place(box(s, 5.5, 0.9, 5.5), e * 5.4, gy + 8.6, GATE_Z), "#2f6f93"));
    for (let i = 0; i < 5; i++) for (const f of [-1, 1]) P.push(paint(place(box(s, 0.5, 0.5, 0.1), e * 5.4 - 2 + i, gy + 8.6, GATE_Z + f * 2.77, 1, 1, 1, 0, 0, Math.PI / 4), CREAM));
  }
  done("troia", root);
  const flags = [-1, 1].map(e => {
    P.push(beam(s, v(e * 5.4, towerTop, GATE_Z), v(e * 5.4, towerTop + 4.4, GATE_Z), 0.16, DARK));
    done("troiaMastro", root);
    const n = joint(s, root, e * 5.4, towerTop + 3.6, GATE_Z);
    for (let i = 0; i < 4; i++) P.push(paint(place(box(s, 0.62, 1.4 - i * 0.22, 0.07), 0.4 + i * 0.6, 0, 0), i % 2 ? CREAM : RED));
    done("troiaBandeira", n);
    return n;
  });
  // fogos ao lado da porta
  const fires = [-1, 1].map(e => {
    const x = e * 3.9, z = GATE_Z + 4.2, y = low(x, z);
    P.push(paint(place(cyl(s, 2, 0.35, 0.8, 6), x, y + 0.8, z), "#6f675c"), paint(place(cyl(s, 0.5, 1.4, 0.7, 8), x, y + 2, z), BRONZE));
    done("troiaTocha", root);
    P.push(paint(place(cyl(s, 1.5, 0, 0.95, 6), 0, 0.75, 0), "#ffffff"));
    const f = done("troiaFogo", root, glow);
    f.position.set(x, y + 2.2, z);
    solids.push([x, z, 1.4, 1.4]);
    return f;
  });

  const inRamp = (u: number, f: number) => Math.abs(u) < RAMP.half && f > RAMP.from && f < RAMP.to;
  let turned = 0;
  return {
    look: base + 14, far: 46,
    solid(x, z, y) {
      const u = -x, f = -z, h = y - base;
      if (h > HALL - 3) return h < HALL + 2 && CREW.some(([e, g]) => Math.hypot(u - e * 2.75, f - g) < 0.75);
      if (h < -0.7 && Math.abs(u) < YARD.w && Math.abs(f) < YARD.d) return true;   // o lado do terreiro
      if (Math.abs(u) < BASE.w && Math.abs(f) < BASE.d) return !(inRamp(u, f) && h > rampAt(f) - 1);
      return solids.some(([sx, sz, w, d]) => Math.abs(x - sx) < w / 2 && Math.abs(z - sz) < d / 2);
    },
    floors(x, z) {
      const u = -x, f = -z, a = Math.abs(u), out: number[] = [];
      if (a < YARD.w && Math.abs(f) < YARD.d) out.push(base + 0.02);
      if (inRamp(u, f)) out.push(base + rampAt(f));
      if (a < SIDE && f > HATCH && f < STAIR.from && !inRamp(u, f)) out.push(base + HALL);
      if (a < STAIR.half && f >= STAIR.from && f < STAIR.to) out.push(base + stairAt(f));
      if (a < DECK.half && f >= STAIR.to && f < DECK.to - 0.3) out.push(base + TOP);
      return out;
    },
    animate(time, dt, px, pz, since, py) {
      // com o jogador lá dentro tiram-se as tábuas de fora, para se ver o esqueleto e quem lá está
      const f = -pz, h = py - base;
      shell.setEnabled(!(Math.abs(px) < 4.5 && f > HATCH - 2.5 && f < STAIR.to && h > 4));
      const flare = since >= 0 && since < 5 ? 0.35 * Math.sin(time * 9) + 0.35 : 0;
      glow.emissiveColor.set(1, 0.72 + Math.sin(time * 3) * 0.06 + flare * 0.2, 0.25 + flare * 0.4);
      tail.rotation.set(Math.sin(time * 1.1) * 0.05, 0, Math.sin(time * 0.8) * 0.12);
      flags.forEach((n, i) => { n.rotation.y = 0.6 + Math.sin(time * 1.9 + i) * 0.3; });
      fires.forEach((n, i) => { n.scaling.set(1, 1 + Math.sin(time * 11 + i * 2) * 0.2, 1); });
      lamps.forEach((n, i) => { n.scaling.setAll(1 + Math.sin(time * 6 + i) * 0.08); });
      // viram a cabeça para quem entra
      turned += ((h > HALL - 4 ? 1 : 0) - turned) * Math.min(1, dt * 3);
      heads.forEach(({ e, f: g, head }, i) => {
        const to = Math.atan2(-px - e * 2.7, f - g) + e * Math.PI / 2, near = Math.atan2(Math.sin(to), Math.cos(to));
        head.rotation.y = turned * Math.max(-1.2, Math.min(1.2, near)) + (1 - turned) * Math.sin(time * 0.5 + i) * 0.4;
        head.rotation.x = Math.sin(time * 1.2 + i * 2) * 0.05;
      });
    },
  };
}
