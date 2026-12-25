// O "Malagueta Brava", o barco pirata das Caraíbas: o casco é uma malagueta, com a ponta à proa e o pé verde à popa.
// É tudo inventado para este jogo: o nome, a forma, a bandeira (uma malagueta de pala com duas maracas) e a tripulação.
// Navega às voltas, para quando alguém se aproxima e dispara cocos dos canhões. Não faz mal a ninguém.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { beam, joint, v, type Ground, type Model } from "./landmark-parts";
import { limb } from "./world-landmarks";

const RED = "#ee3d30", RED_DARK = "#d02c27", GREEN = "#3f9a45", LEAF = "#6cc04a", GOLD = "#ffc93a", ORANGE = "#f58a2c";
const WOOD = "#9a6b3c", WOOD_DARK = "#6d4626", PLANKS = ["#d2a468", "#c4955a"], NIGHT = "#2b2350", WHITE = "#fbf6ea", DARK = "#26222c", TEAL = "#1fa3a0";

const COURSE = 16;                   // raio da volta que dá
const SPEED = 3;                     // unidades por segundo
const STOP = 25;                     // com alguém a esta distância, para
const SALVO = 18;                    // segundos entre salvas, com alguém por perto

// ---------- O casco ----------
// Da popa à proa: [z, meia largura, altura da borda, altura da quilha]
const HULL: [z: number, w: number, top: number, keel: number][] = [
  [-8.2, 2.3, 4.6, 1.2], [-7, 3, 4.5, 0.1], [-5, 3.35, 4.1, -0.7], [-2.5, 3.4, 3.4, -1], [0.5, 3.15, 3, -1], [3.5, 2.6, 3.1, -0.8],
  [6, 1.95, 3.6, -0.3], [8, 1.3, 4.5, 0.9], [9.8, 0.75, 5.7, 2.9], [11.1, 0.38, 7, 5.2], [11.8, 0.06, 8.4, 7.9],
];
function hullAt(z: number) {
  const i = Math.max(0, Math.min(HULL.length - 2, HULL.findIndex(h => h[0] > z) - 1)), a = HULL[i], b = HULL[i + 1];
  const k = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))), mix = (n: number) => a[n] + (b[n] - a[n]) * k;
  return { w: mix(1), top: mix(2), keel: mix(3) };
}
const deckAt = (z: number) => hullAt(z).top - (z < 7 ? 0.75 : 0.1);
const CABIN = { from: -8, to: -4.3, top: 5.6 };
const GUNS = [-3, -0.4, 2.2];        // z de cada canhão, dos dois lados

function hull(s: B.Scene, P: B.Mesh[]) {
  // às faixas, de borda a borda, a passar pela quilha
  const at = ([z, w, top, keel]: (typeof HULL)[number], k: number) => {
    const a = Math.PI * k, belly = 1 + 0.1 * Math.sin(2 * Math.min(a, Math.PI - a));
    return v(-Math.cos(a) * w * belly, top - Math.sin(a) ** 0.85 * (top - keel), z);
  };
  const strip = (from: number, to: number, n: number, hex: string) => {
    const pathArray = Array.from({ length: n + 1 }, (_, i) => HULL.map(h => at(h, to + ((from - to) * i) / n)));
    P.push(paint(B.MeshBuilder.CreateRibbon("p", { pathArray }, s), hex));
  };
  strip(0, 0.035, 1, GOLD); strip(0.035, 0.3, 4, RED); strip(0.3, 0.7, 6, RED_DARK); strip(0.7, 0.965, 4, RED); strip(0.965, 1, 1, GOLD);
  P.push(paint(place(ico(s, 1, 2), 0, 2.9, -8.15, 2.3, 1.75, 0.8), RED));
  // o convés, em tábuas ao comprido
  const N = 8;
  for (let i = 0; i < N; i++) {
    const side = (k: number) => HULL.slice(0, -1).map(([z, w]) => v((k * 2 - 1) * w * 0.98, deckAt(z), z));
    P.push(paint(B.MeshBuilder.CreateRibbon("p", { pathArray: [side(i / N), side((i + 1) / N)] }, s), PLANKS[i % 2]));
  }
  // corrimão
  for (const e of [-1, 1]) for (let z = -4; z < 7; z += 1) {
    const a = hullAt(z), b = hullAt(Math.min(7, z + 1)), y = 0.55;
    P.push(beam(s, v(e * a.w, a.top - 0.1, z), v(e * a.w, a.top + y, z), 0.13, WOOD_DARK));
    P.push(beam(s, v(e * a.w, a.top + y, z), v(e * b.w, b.top + y, Math.min(7, z + 1)), 0.17, GOLD));
  }
  // o pé da malagueta: o chapéu verde agarrado à popa e o talo, que segura a lanterna
  P.push(paint(place(ico(s, 1, 2), 0, 3, -8.6, 2, 1.6, 0.75), GREEN));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2, c = Math.cos(a), n = Math.sin(a);
    limb(s, P, v(c * 1.5, 3 + n * 1.2, -8.8), v(c * 2.9, 2.75 + n * 2.1, -7.9), 0.7, 0.5, i % 2 ? GREEN : LEAF, 5);
    limb(s, P, v(c * 2.9, 2.75 + n * 2.1, -7.9), v(c * 3.4, 2.5 + n * 2.3, -6.2 - (i % 2) * 0.5), 0.5, 0.04, i % 2 ? GREEN : LEAF, 5);
  }
  const stalk = [v(0, 3.2, -9), v(0, 4.5, -10.3), v(0, 6.2, -10.9), v(0, 7.8, -10.7), v(0, 8.7, -9.9)];
  for (let i = 0; i < 4; i++) limb(s, P, stalk[i], stalk[i + 1], 0.62 - i * 0.1, 0.52 - i * 0.1, i % 2 ? LEAF : GREEN, 7);
  P.push(beam(s, v(0, 8.6, -9.9), v(0, 7.9, -9.9), 0.08, DARK));
  for (const y of [7.85, 6.95]) P.push(paint(place(cyl(s, 0.16, 0.5, 0.75, 6), 0, y, -9.9), DARK));
}

// A malagueta de pala no olho, com duas maracas cruzadas atrás. Vê-se dos dois lados; "k" é o tamanho
function emblem(s: B.Scene, P: B.Mesh[], x: number, y: number, z: number, k: number) {
  const flat = (from: number, build: (L: B.Mesh[]) => void) => {
    const L: B.Mesh[] = [];
    build(L);
    for (const m of L) { m.scaling.set(k, k, from * k); m.position.set(x, y, z); m.bakeCurrentTransformIntoVertices(); P.push(m); }
  };
  flat(0.7, L => {
    for (const e of [-1, 1]) {
      // o cabo vai aos bocados, para acompanhar o pano quando ele ondula
      const cabo = (i: number) => v(e * (1.05 - 0.225 * i), -0.95 + 0.2 * i, 0);
      for (let i = 0; i < 8; i++) L.push(beam(s, cabo(i), cabo(i + 1), 0.14, WHITE));
      L.push(paint(place(ico(s, 0.36, 2), -e * 0.98, 0.86, 0, 1, 1.2, 0.45, 0, 0, e * 0.85), GOLD));
    }
  });
  flat(0.3, L => {
    const c = [v(0.05, 0.85, 0), v(0.12, 0.35, 0), v(0.1, -0.15, 0), v(-0.08, -0.6, 0), v(-0.42, -0.95, 0), v(-0.85, -1.08, 0)], r = [0.4, 0.52, 0.48, 0.36, 0.2, 0.02];
    L.push(paint(place(ico(s, 0.41, 2), 0.05, 0.85, 0), RED));
    for (let i = 0; i < 5; i++) { limb(s, L, c[i], c[i + 1], r[i], r[i + 1], RED, 10); if (i) L.push(paint(place(ico(s, r[i], 2), c[i].x, c[i].y, 0), RED)); }
    L.push(paint(place(ico(s, 0.42, 1), 0.05, 1.08, 0, 1.15, 0.5, 1.1), LEAF));
    limb(s, L, v(0.05, 1.15, 0), v(0.3, 1.62, 0), 0.12, 0.08, LEAF, 5);
  });
  flat(1, L => {
    for (const e of [-1, 1]) {
      const f = e * 0.17;
      L.push(paint(place(cyl(s, 0.03, 0.3, 0.3, 10), -0.1, 0.5, f, 1, 1, 1, Math.PI / 2), WHITE), paint(place(cyl(s, 0.03, 0.13, 0.13, 8), -0.08, 0.47, f + e * 0.03, 1, 1, 1, Math.PI / 2), DARK));
      L.push(paint(place(cyl(s, 0.03, 0.36, 0.36, 10), 0.32, 0.48, f, 1, 1, 1, Math.PI / 2), DARK), beam(s, v(-0.32, 0.8, f), v(0.6, 0.56, f), 0.07, DARK));
      for (let i = 0; i < 5; i++) {
        const p = (j: number) => v(0.1 + Math.cos(Math.PI * (1 + j / 5)) * 0.27, 0.1 + Math.sin(Math.PI * (1 + j / 5)) * 0.24, f);
        L.push(beam(s, p(i), p(i + 1), 0.075, WHITE));
      }
    }
  });
}

// Vela enfunada para a frente, às riscas, presa em cima e em baixo
function sail(s: B.Scene, P: B.Mesh[], z: number, y0: number, y1: number, w0: number, w1: number, tones: [string, string], stripes: number) {
  const ROWS = 5, puff = (w0 + y1 - y0) * 0.12;
  const belly = (u: number, k: number) => z + 0.3 + puff * (1 - u * u * 0.8) * Math.sin(Math.PI * (0.12 + k * 0.8));
  const at = (i: number, j: number) => {
    const u = (i / (stripes * 2)) * 2 - 1, k = j / ROWS;
    return v((u * (w0 + (w1 - w0) * k)) / 2, y0 + (y1 - y0) * k + (1 - k) * (1 - u * u) * 0.5, belly(u, k));
  };
  const col = (i: number) => Array.from({ length: ROWS + 1 }, (_, j) => at(i, j));
  for (let i = 0; i < stripes; i++) P.push(paint(B.MeshBuilder.CreateRibbon("p", { pathArray: [col(i * 2), col(i * 2 + 1), col(i * 2 + 2)] }, s), tones[i % 2]));
  P.push(paint(place(cyl(s, w1 + 0.7, 0.2, 0.2, 6), 0, y1 + 0.05, z + 0.3, 1, 1, 1, 0, 0, Math.PI / 2), WOOD_DARK));
  return (x: number, y: number) => { const k = (y - y0) / (y1 - y0); return belly((x * 2) / (w0 + (w1 - w0) * k), k); };   // onde está o pano
}

// ---------- A tripulação ----------
interface Look { shirt: string; stripe: string; pants: string; skin: string; hat: string; captain?: boolean; maracas?: boolean }
// De pé e virado para +z, com 2 de altura
function pirate(s: B.Scene, parent: B.TransformNode, mat: B.Material, x: number, y: number, z: number, turn: number, o: Look) {
  const all = joint(s, parent, x, y, z), P: B.Mesh[] = [];
  all.rotation.y = turn;
  for (const e of [-1, 1]) { limb(s, P, v(e * 0.17, 0, 0), v(e * 0.16, 0.75, 0), 0.15, 0.18, o.pants, 6); P.push(paint(place(box(s, 0.24, 0.16, 0.4), e * 0.18, 0.08, 0.07), DARK)); }
  for (let i = 0; i < 4; i++) limb(s, P, v(0, 0.7 + i * 0.17, 0), v(0, 0.87 + i * 0.17, 0), 0.35 - i * 0.012, 0.338 - i * 0.012, i % 2 ? o.stripe : o.shirt);
  P.push(paint(place(ico(s, 0.3, 2), 0, 1.63, 0), o.skin), paint(place(ico(s, 0.07), 0, 1.6, 0.3), o.skin));
  for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.045, 0), e * 0.12, 1.7, 0.27), DARK));
  if (o.captain) {
    P.push(paint(place(cyl(s, 0.1, 1.15, 1.15, 10), 0, 1.86, 0, 1, 1, 0.75), o.hat), paint(place(ico(s, 0.34, 1), 0, 1.95, 0, 1, 0.85, 0.95), o.hat), paint(place(cyl(s, 0.09, 0.7, 0.72, 10), 0, 1.95, 0, 1, 1, 0.95), GOLD));
    limb(s, P, v(0.3, 1.95, 0), v(0.55, 2.6, -0.3), 0.06, 0.16, ORANGE, 5);
    P.push(paint(place(cyl(s, 0.04, 0.19, 0.19, 8), 0.12, 1.7, 0.28, 1, 1, 1, Math.PI / 2), DARK));
  } else {
    P.push(paint(place(ico(s, 0.33, 2), 0, 1.76, -0.03, 1, 0.75, 1), o.hat));
    for (const e of [-1, 1]) limb(s, P, v(0, 1.68, -0.3), v(e * 0.16, 1.45, -0.5), 0.05, 0.1, o.hat, 4);
  }
  merge("pirata", P.splice(0), mat).parent = all;
  const arms = [-1, 1].map(e => {
    const a = joint(s, all, e * 0.34, 1.3, 0);
    limb(s, P, v(0, 0, 0), v(e * 0.12, -0.55, 0.08), 0.12, 0.09, o.shirt, 6);
    P.push(paint(place(ico(s, 0.11), e * 0.13, -0.62, 0.1), o.skin));
    if (o.maracas) { limb(s, P, v(e * 0.13, -0.6, 0.1), v(e * 0.15, -0.95, 0.12), 0.04, 0.04, WHITE, 4); P.push(paint(place(ico(s, 0.18), e * 0.16, -1.08, 0.12, 1, 1.25, 1), e > 0 ? GOLD : TEAL)); }
    merge("pirataBraco", P.splice(0), mat).parent = a;
    return a;
  });
  return { all, arms, y };
}

export function pirateShip(s: B.Scene, root: B.TransformNode, mat: B.Material, _ground: Ground): Model {
  const P: B.Mesh[] = [], G: B.Mesh[] = [];
  const done = (name: string, parent: B.TransformNode, m: B.Material = mat) => { const all = merge(name, P.splice(0), m); all.parent = parent; return all; };
  const sea = joint(s, root, 0, -root.position.y, 0), ship = joint(s, sea, 0, 0, 0);
  const glow = new B.StandardMaterial("malaguetaLuzes", s);
  glow.specularColor = B.Color3.Black(); glow.emissiveColor = new B.Color3(0.45, 0.38, 0.2);

  // o casco vira-se para baixo e apanha pouca luz: dá-se-lhe alguma, para a malagueta ser bem vermelha
  const skin = new B.StandardMaterial("malaguetaCasco", s);
  skin.specularColor = B.Color3.Black(); skin.backFaceCulling = false; skin.emissiveColor = new B.Color3(0.32, 0.32, 0.32);
  hull(s, P);
  done("malaguetaCasco", ship, skin);
  G.push(paint(place(cyl(s, 0.75, 0.55, 0.45, 6), 0, 7.4, -9.9), "#ffe07a"));
  // a cabine da popa, com o leme por cima
  const mid = (CABIN.from + CABIN.to) / 2, long = CABIN.to - CABIN.from;
  P.push(paint(place(box(s, 5, 2.6, long), 0, CABIN.top - 1.3, mid), WOOD), paint(place(box(s, 5.6, 0.2, long + 0.5), 0, CABIN.top, mid), TEAL));
  P.push(paint(place(box(s, 1.1, 1.6, 0.14), 0, deckAt(CABIN.to) + 0.8, CABIN.to + 0.04), WOOD_DARK));
  for (const e of [-1, 1]) {
    P.push(paint(place(cyl(s, 0.16, 0.95, 0.95, 10), e * 1.5, 4.55, CABIN.to + 0.03, 1, 1, 1, Math.PI / 2), GOLD));
    G.push(paint(place(cyl(s, 0.2, 0.7, 0.7, 10), e * 1.5, 4.55, CABIN.to + 0.05, 1, 1, 1, Math.PI / 2), "#ffe07a"));
    for (let z = CABIN.from; z <= CABIN.to; z += long / 4) P.push(beam(s, v(e * 2.65, CABIN.top, z), v(e * 2.65, CABIN.top + 0.75, z), 0.12, GOLD));
    P.push(beam(s, v(e * 2.65, CABIN.top + 0.75, CABIN.from), v(e * 2.65, CABIN.top + 0.75, CABIN.to), 0.16, GOLD));
  }
  P.push(beam(s, v(0, CABIN.top, -4.7), v(0, CABIN.top + 0.9, -4.7), 0.22, WOOD_DARK));

  // canhões, com a boca de fora do casco
  for (const z of GUNS) for (const e of [-1, 1]) {
    const { w, top } = hullAt(z), y = top - 0.95;
    P.push(paint(place(box(s, 0.3, 0.95, 1), e * (w * 1.05), y, z), GOLD));
    limb(s, P, v(e * (w - 0.4), y, z), v(e * (w + 0.95), y + 0.12, z), 0.33, 0.26, DARK);
    limb(s, P, v(e * (w + 0.85), y + 0.11, z), v(e * (w + 1.05), y + 0.13, z), 0.34, 0.34, DARK);
  }
  // mastros, velas e cordas
  const masts = [{ z: -1.4, top: 17 }, { z: 4.2, top: 13.6 }];
  for (const { z, top } of masts) {
    limb(s, P, v(0, deckAt(z) - 0.4, z), v(0, top, z), 0.27, 0.13, WOOD);
    for (const e of [-1, 1]) for (const back of [-1.7, 1.5]) P.push(beam(s, v(0, top - 2.6, z), v(e * hullAt(z + back).w, hullAt(z + back).top + 0.5, z + back), 0.05, WOOD_DARK));
  }
  const sun: [string, string] = [GOLD, ORANGE];
  const cloth = sail(s, P, -1.4, 5.8, 10.6, 7, 6, sun, 7);
  sail(s, P, -1.4, 11.1, 14.2, 5.6, 3.8, sun, 5);
  sail(s, P, 4.2, 5.4, 9, 5.2, 4.4, sun, 5);
  sail(s, P, 4.2, 9.5, 12.1, 4.1, 2.8, sun, 5);
  const E: B.Mesh[] = [];
  emblem(s, E, 0, 8, 0, 1.35);
  for (const m of E) {               // moldado à barriga da vela
    const p = m.getVerticesData(B.VertexBuffer.PositionKind)!;
    for (let i = 0; i < p.length; i += 3) p[i + 2] += cloth(p[i], p[i + 1]);
    m.setVerticesData(B.VertexBuffer.PositionKind, p);
  }
  P.push(...E);
  // a vela da proa é uma folha de malagueta
  const top = v(0, 11.6, 4.6), tip = v(0, 7.9, 11.4), low = v(0, 5, 7.4);
  const edge = (to: B.Vector3, out: number) => [0, 0.33, 0.67, 1].map(k => B.Vector3.Lerp(top, to, k).add(v(out * Math.sin(Math.PI * Math.min(1, k * 0.75)), 0, 0)));
  const half = edge(B.Vector3.Lerp(tip, low, 0.5), 0.7);
  P.push(paint(B.MeshBuilder.CreateRibbon("p", { pathArray: [edge(tip, 0), half] }, s), LEAF), paint(B.MeshBuilder.CreateRibbon("p", { pathArray: [half, edge(low, 0)] }, s), GREEN));
  // bandeirinhas de festa entre os mastros
  const rope = (k: number) => v(0, 16.4 - 3.2 * k - Math.sin(Math.PI * k) * 0.9, -1.4 + 5.6 * k);
  for (let i = 0; i < 9; i++) {
    P.push(beam(s, rope(i / 9), rope((i + 1) / 9), 0.05, WHITE));
    const p = rope((i + 0.5) / 9);
    P.push(paint(place(cyl(s, 0.6, 0.5, 0, 3), p.x, p.y - 0.3, p.z, 0.15, 1, 1), [TEAL, "#e2559b", GOLD, LEAF, "#7a4bb0"][i % 5]));
  }
  // o cesto da gávea é meio coco
  P.push(paint(place(cyl(s, 0.95, 1.9, 1.05, 10), 0, 14.9, -1.4), "#7a4a2a"), paint(place(cyl(s, 0.14, 1.9, 1.95, 10), 0, 15.42, -1.4), WHITE));
  // tesouro e barris no convés
  const dy = deckAt(1.2);
  P.push(paint(place(box(s, 1.3, 0.7, 0.85), 0.9, dy + 0.35, 1.4), WOOD_DARK), paint(place(ico(s, 0.55, 1), 0.9, dy + 0.7, 1.4, 1, 0.5, 0.65), GOLD), paint(place(ico(s, 0.13, 0), 0.75, dy + 1, 1.5), "#e2559b"), paint(place(ico(s, 0.13, 0), 1.1, dy + 0.98, 1.4), TEAL));
  for (const [x, z] of [[-1.5, 1.9], [-0.9, 2.6]]) P.push(paint(place(cyl(s, 1, 0.65, 0.65, 9), x, deckAt(z) + 0.5, z), WOOD), paint(place(cyl(s, 0.12, 0.72, 0.72, 9), x, deckAt(z) + 0.6, z), DARK));
  done("malaguetaBrava", ship);
  merge("malaguetaLuzes", G, glow).parent = ship;

  const wheel = joint(s, ship, 0, CABIN.top + 1.05, -4.62);
  P.push(paint(place(B.MeshBuilder.CreateTorus("p", { diameter: 1, thickness: 0.12, tessellation: 14 }, s), 0, 0, 0, 1, 1, 1, Math.PI / 2), WOOD));
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; P.push(beam(s, v(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0), v(-Math.cos(a) * 0.7, -Math.sin(a) * 0.7, 0), 0.08, GOLD)); }
  done("malaguetaLeme", wheel);

  // a bandeira ondula: mexe-se cada vértice, mais na ponta do que junto ao mastro
  const pole = joint(s, ship, 0, 17, -1.4);
  P.push(paint(place(cyl(s, 3.6, 0.1, 0.16, 6), 0, 1.6, 0), WOOD_DARK), paint(place(ico(s, 0.2), 0, 3.45, 0), GOLD));
  done("malaguetaPau", pole);
  const CUTS = 9;
  for (let i = 0; i < CUTS; i++) P.push(paint(place(box(s, 4.6 / CUTS, 3, 0.05), ((i + 0.5) * 4.6) / CUTS, 1.75, 0), NIGHT));
  for (const y of [0.32, 3.18]) for (let i = 0; i < CUTS; i++) P.push(paint(place(box(s, 4.6 / CUTS, 0.16, 0.08), ((i + 0.5) * 4.6) / CUTS, y, 0), TEAL));
  emblem(s, P, 2.4, 1.65, 0, 1);
  const flag = done("malaguetaBandeira", pole);
  flag.rotation.y = Math.PI / 2;     // para a popa
  const still = Float32Array.from(flag.getVerticesData(B.VertexBuffer.PositionKind)!), moved = still.slice();
  flag.setVerticesData(B.VertexBuffer.PositionKind, moved, true);
  flag.alwaysSelectAsActiveMesh = true;
  const wave = (time: number) => {
    for (let i = 0; i < still.length; i += 3) moved[i + 2] = still[i + 2] + Math.sin(still[i] * 1.7 - time * 5) * 0.1 * still[i];
    flag.updateVerticesData(B.VertexBuffer.PositionKind, moved);
  };

  const captain = pirate(s, ship, mat, 0, CABIN.top + 0.1, -5.5, 0, { shirt: "#7a4bb0", stripe: "#7a4bb0", pants: DARK, skin: "#8d5a3a", hat: TEAL, captain: true });
  const lookout = pirate(s, ship, mat, 0.45, 14.7, -1.4, 0, { shirt: WHITE, stripe: TEAL, pants: DARK, skin: "#f0c39c", hat: ORANGE });
  const dancers = [
    pirate(s, ship, mat, -1.9, deckAt(-0.6), -0.6, -Math.PI / 2, { shirt: WHITE, stripe: "#e2559b", pants: "#3b4a7a", skin: "#c98f63", hat: LEAF, maracas: true }),
    pirate(s, ship, mat, 1.9, deckAt(-1.6), -1.6, Math.PI / 2, { shirt: GOLD, stripe: "#7a4bb0", pants: "#6d4626", skin: "#6b4228", hat: "#e2559b", maracas: true }),
    pirate(s, ship, mat, 0, deckAt(6), 5.9, 0, { shirt: WHITE, stripe: ORANGE, pants: TEAL, skin: "#f3cda9", hat: "#7a4bb0", maracas: true }),
  ];

  // o papagaio às voltas aos mastros
  const bird = joint(s, ship, 0, 0, 0);
  P.push(paint(place(ico(s, 0.3, 1), 0, 0, 0, 0.85, 0.85, 1.6), "#2f7fe0"), paint(place(ico(s, 0.23, 1), 0, 0.2, 0.5), GOLD), paint(place(cyl(s, 0.25, 0, 0.2, 5), 0, 0.16, 0.76, 1, 1, 1, 1.9), DARK));
  limb(s, P, v(0, 0, -0.35), v(0, -0.08, -1.2), 0.16, 0.08, "#e2559b", 5);
  done("papagaio", bird);
  const wings = [-1, 1].map(e => {
    const w = joint(s, bird, e * 0.18, 0.08, 0);
    P.push(paint(place(box(s, 0.6, 0.07, 0.55), e * 0.3, 0, 0), "#2f7fe0"), paint(place(box(s, 0.5, 0.06, 0.4), e * 0.8, 0, -0.06), GOLD));
    done("papagaioAsa", w);
    return w;
  });

  // espuma: à volta do casco e o rasto que vai ficando para trás
  P.push(paint(B.MeshBuilder.CreateTorus("p", { diameter: 2, thickness: 0.09, tessellation: 26 }, s), "#f4fbfd"));
  const foam = done("malaguetaEspuma", ship);
  foam.scaling.set(3.35, 0.7, 7.4); foam.position.z = -0.6;
  const wake = Array.from({ length: 16 }, (_, i) => {
    P.push(paint(place(cyl(s, 0.06, 1.5, 1.5, 9), 0, 0, 0), "#f4fbfd"));
    return { m: done("malaguetaRasto", sea), side: i % 2 ? 1 : -1, k: Math.floor(i / 2) };
  });

  // uma salva: fumo na boca de cada canhão, e um coco que cai ao mar
  const shots = GUNS.flatMap((z, i) => [-1, 1].map(e => {
    const { w, top } = hullAt(z), from = v(e * (w + 1.2), top - 0.8, z);
    P.push(paint(ico(s, 0.34, 1), "#6b4226"), paint(place(ico(s, 0.1, 0), 0, 0.26, 0.2), WHITE));
    const ball = done("coco", ship);
    P.push(paint(ico(s, 0.8, 1), WHITE), paint(place(ico(s, 0.55, 1), e * 0.8, 0.3, 0.3), "#e9e4da"), paint(place(ico(s, 0.5, 1), e * 0.6, -0.2, -0.45), "#f3efe6"));
    const smoke = done("canhaoFumo", ship);
    for (let k = 0; k < 6; k++) P.push(beam(s, v(0, 0, 0), v(Math.cos(k * 1.05) * 0.7, 1.6 + (k % 2) * 0.5, Math.sin(k * 1.05) * 0.7), 0.2, "#e8f7fb"));
    const splash = done("cocoSplash", ship);
    for (const m of [ball, smoke, splash]) m.setEnabled(false);
    return { e, from, wait: i * 0.35 + (e > 0 ? 0.15 : 0), ball, smoke, splash };
  }));
  const fire = (t: number) => {
    for (const { e, from, wait, ball, smoke, splash } of shots) {
      const k = t - wait, land = (5 + Math.sqrt(25 + 18 * from.y)) / 9;      // sobe a 5 e cai com gravidade 9
      ball.setEnabled(k > 0 && k < land);
      smoke.setEnabled(k > 0 && k < 1.6);
      splash.setEnabled(k > land && k < land + 0.7);
      if (k <= 0) continue;
      ball.position.set(from.x + e * 9 * k, from.y + 5 * k - 4.5 * k * k, from.z);
      ball.rotation.z = k * 6;
      smoke.position.set(from.x + e * Math.min(1.4, k * 2.5), from.y + k * 0.7, from.z);
      smoke.scaling.setAll(0.4 + Math.min(1, k * 3) * 0.8); smoke.visibility = Math.max(0, 1 - k / 1.6);
      const up = (k - land) / 0.7;
      splash.position.set(from.x + e * 9 * land, 0, from.z);
      splash.scaling.set(1 + up * 0.8, Math.sin(Math.PI * Math.max(0, Math.min(1, up))) + 0.01, 1 + up * 0.8);
    }
  };

  // o caminho, em função do tempo que já navegou
  const at = (t: number) => { const a = (t * SPEED) / COURSE; return { x: Math.cos(a) * COURSE, z: Math.sin(a) * COURSE, yaw: -a }; };
  let clock = -1, go = 1, near = 0;
  return {
    look: 8 - root.position.y, far: 40,
    star: () => at(clock),
    solid(x, z) {
      const p = at(clock), dx = x - p.x, dz = z - p.z, c = Math.cos(p.yaw), n = Math.sin(p.yaw);
      const side = dx * c - dz * n, along = dx * n + dz * c;
      return along > -10.4 && along < 9.6 && Math.abs(side) < hullAt(along).w + 0.9;
    },
    animate(time, dt, px, pz, since) {
      // quem recarrega o jogo ao pé do barco não o pode ter em cima
      if (clock < 0) { clock = 0; if (Math.hypot(px - COURSE, pz) < 15) clock = (Math.PI * COURSE) / SPEED; }
      const p = at(clock), close = Math.hypot(px - p.x, pz - p.z) < STOP;
      go += ((close ? 0 : 1) - go) * Math.min(1, dt * 1.2);
      clock += dt * go;
      const q = at(clock);
      ship.position.set(q.x, Math.sin(time * 0.9) * 0.14, q.z);
      ship.rotation.set(Math.sin(time * 0.75) * 0.025, q.yaw, Math.sin(time * 0.6) * 0.035 + go * 0.05);
      wave(time);
      // salva ao ser descoberto e, com alguém por perto, de vez em quando
      near = Math.hypot(px, pz) < COURSE + 45 ? near + dt : 0;
      const party = since >= 0 && since < 6;
      fire(party ? since - 0.7 : since > 6 && near > 0 ? (near % SALVO) - (SALVO - 5) : -1);

      wheel.rotation.z = Math.sin(time * 0.5) * 0.7;
      captain.arms.forEach((a, i) => { a.rotation.x = party && i ? -2.7 + Math.sin(time * 9) * 0.25 : -1.15 + Math.sin(time * 0.5 + i * 3) * 0.2; });
      // o vigia procura com a mão na testa; com alguém por perto, acena-lhe
      const toYou = Math.atan2(px - q.x, pz - q.z) - q.yaw;
      lookout.all.rotation.y = close ? toYou : Math.sin(time * 0.4) * 2;
      lookout.arms[1].rotation.x = close || party ? -2.9 : -2.2; lookout.arms[1].rotation.z = close || party ? Math.sin(time * 8) * 0.35 : -0.5;
      dancers.forEach((d, i) => {
        const beat = time * (party ? 9 : 5) + i * 1.3;
        d.all.position.y = d.y + Math.abs(Math.sin(beat)) * (party ? 0.35 : 0.12);
        d.all.rotation.z = Math.sin(beat) * 0.1;
        d.arms.forEach((a, k) => { a.rotation.x = -1.9 + Math.sin(beat * 2 + k * Math.PI) * 0.35; a.rotation.z = (k ? 1 : -1) * 0.25; });
      });
      const b = time * 0.8;
      bird.position.set(Math.cos(b) * 5.5, 12.5 + Math.sin(time * 0.9) * 1.5, 1.4 + Math.sin(b) * 6.5);
      bird.rotation.set(0, Math.atan2(-Math.sin(b) * 5.5, Math.cos(b) * 6.5), 0.3);
      wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(time * 11) * 0.6; });
      foam.scaling.x = 3.35 + Math.sin(time * 1.3) * 0.12; foam.position.y = 0.12 - ship.position.y;
      for (const { m, side, k } of wake) {
        const age = (k + (clock * 0.9) % 1) / 8, w = at(clock - 2.2 - age * 5), out = side * (1 + age * 2.2);
        m.position.set(w.x + Math.cos(w.yaw) * out, 0.09, w.z - Math.sin(w.yaw) * out);
        m.scaling.x = m.scaling.z = (0.75 + age * 0.9) * (0.05 + go * 0.95);
        m.visibility = (1 - age) * go;
      }
    },
  };
}
