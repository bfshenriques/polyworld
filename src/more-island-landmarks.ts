// Marcos da segunda leva de ilhas: Berlengas, Malta, Skye, Stromboli, Liberdade, Havai, Noronha, Santiago, Zanzibar, Komodo, Miyajima e Bora Bora.
// Os que têm uma parte no mar procuram sozinhos a água mais próxima (openSea).
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { teideCrater } from "./island-landmarks";
import { beam, floorOval, joint, v, type Ground, type Model } from "./landmark-parts";

type Build = (s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground) => Model;
const WHITE = "#fbfaf5", RED = "#c8372d", GOLD = "#ffc93a", DARK = "#23202a";
const STONE = "#c9b893", STONE_DARK = "#a08f6e", GREY = "#8f8b86", GREY_DARK = "#6d6a67";
const WOOD = "#9a6b3c", WOOD_DARK = "#6d4626", STRAW = "#c9a65a", LEAF = "#3f9a45";

const lower = (root: B.TransformNode, ground: Ground) => (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
const inBox = (x: number, z: number, cx: number, cz: number, w: number, d: number) => Math.abs(x - cx) < w / 2 && Math.abs(z - cz) < d / 2;
// O sítio mais próximo com água num raio de "free" à volta, e o ângulo para lá
function openSea(root: B.TransformNode, ground: Ground, free: number, from = free) {
  const wet = (x: number, z: number) => ground(root.position.x + x, root.position.z + z) < 0;
  for (let d = from; d < 45; d += 1) for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2, x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (wet(x, z) && Array.from({ length: 12 }, (_, k) => k * 0.5236).every(t => wet(x + Math.sin(t) * free, z + Math.cos(t) * free) && wet(x + Math.sin(t) * free * 0.5, z + Math.cos(t) * free * 0.5))) return { x, z, a };
  }
  return { x: 0, z: from, a: 0 };
}
// nó ao nível do mar
const afloat = (s: B.Scene, root: B.TransformNode, x: number, z: number, turn = 0) => {
  const n = joint(s, root, x, -root.position.y, z);
  n.rotation.y = turn;
  return n;
};
// ameias à volta de um retângulo
function battlements(s: B.Scene, P: B.Mesh[], cx: number, y: number, cz: number, w: number, d: number, hex: string) {
  for (let i = 0; i * 0.8 <= w; i++) for (const k of [-1, 1]) P.push(paint(place(box(s, 0.42, 0.5, 0.42), cx - w / 2 + i * 0.8, y, cz + (k * d) / 2), hex));
  for (let i = 1; i * 0.8 < d; i++) for (const k of [-1, 1]) P.push(paint(place(box(s, 0.42, 0.5, 0.42), cx + (k * w) / 2, y, cz - d / 2 + i * 0.8), hex));
}
function palm(s: B.Scene, P: B.Mesh[], x: number, y: number, z: number, h: number, lean = 0.15) {
  P.push(beam(s, v(x, y - 0.3, z), v(x + lean * h, y + h, z), 0.24, "#a07a4c"));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    P.push(beam(s, v(x + lean * h, y + h, z), v(x + lean * h + Math.cos(a) * 1.6, y + h - 0.55 + (i % 2) * 0.4, z + Math.sin(a) * 1.6), 0.26, i % 2 ? LEAF : "#58ad52"));
  }
}

// ---------- Berlengas: o forte e o farol ----------
export const berlengaFort: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [], y = low(0, 0);
  P.push(paint(place(cyl(s, 3.2, 5.6, 6.4, 8), 0, y + 0.7, 0), STONE), paint(place(cyl(s, 0.25, 6, 6, 8), 0, y + 2.35, 0), STONE_DARK));
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; P.push(paint(place(box(s, 0.55, 0.6, 0.55), Math.cos(a) * 2.65, y + 2.7, Math.sin(a) * 2.65, 1, 1, 1, 0, -a), STONE)); }
  P.push(paint(place(box(s, 1.1, 1.7, 0.4), 0, y + 0.85, 2.85), WOOD_DARK), paint(place(box(s, 1.5, 0.3, 0.6), 0, y + 1.8, 2.8), STONE_DARK));
  for (const a of [0.6, 2.5, 3.8, 5.4]) P.push(paint(place(cyl(s, 0.9, 1, 0.9, 8), Math.cos(a) * 2.9, y + 2.7, Math.sin(a) * 2.9), WHITE), paint(place(cyl(s, 0.6, 0, 1.2, 8), Math.cos(a) * 2.9, y + 3.4, Math.sin(a) * 2.9), "#c9603d"));
  // farol
  P.push(paint(place(cyl(s, 4.6, 1, 1.5, 10), 0, y + 4.6, -0.4), WHITE));
  for (const h of [3.6, 5.4]) P.push(paint(place(cyl(s, 0.7, 1.34 - (h - 3.6) * 0.1, 1.42 - (h - 3.6) * 0.1, 10), 0, y + h, -0.4), RED));
  P.push(paint(place(cyl(s, 0.18, 1.7, 1.7, 10), 0, y + 6.95, -0.4), DARK), paint(place(cyl(s, 0.8, 0.85, 0.85, 8), 0, y + 7.4, -0.4), "#ffe27a"), paint(place(cyl(s, 0.6, 0, 1.2, 10), 0, y + 8.1, -0.4), RED));
  merge("berlengas", P, mat).parent = root;
  return { look: 4, solid: (x, z) => Math.hypot(x, z) < 3.6 };
};

// ---------- Malta: a porta da cidade e os cavaleiros ----------
export const knightsGate: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [], y = low(0, 0);
  for (const k of [-1, 1]) {
    P.push(paint(place(box(s, 2.6, 6.8, 2.6), k * 3, y + 2.4, -1), STONE), paint(place(box(s, 2.9, 0.3, 2.9), k * 3, y + 5.9, -1), STONE_DARK));
    battlements(s, P, k * 3, y + 6.25, -1, 2.4, 2.4, STONE);
    P.push(paint(place(box(s, 2.8, 4.6, 1.5), k * 5.6, y + 1.3, -1), STONE_DARK));
    battlements(s, P, k * 5.6, y + 3.8, -1, 2.4, 1.1, STONE);
    P.push(paint(place(box(s, 0.35, 1.1, 0.1), k * 3, y + 3.9, 0.33), DARK));
    // bandeira vermelha com a cruz branca
    P.push(paint(place(cyl(s, 3, 0.1, 0.12), k * 3, y + 7.6, -1), WOOD_DARK), paint(place(box(s, 1.6, 1, 0.06), k * 3 + 0.85, y + 8.5, -1), RED));
    P.push(paint(place(box(s, 1.6, 0.2, 0.09), k * 3 + 0.85, y + 8.5, -1), WHITE), paint(place(box(s, 0.2, 1, 0.09), k * 3 + 0.65, y + 8.5, -1), WHITE));
  }
  P.push(paint(place(box(s, 3.6, 1.6, 1.8), 0, y + 4.2, -1), STONE), paint(place(box(s, 3.6, 0.3, 2.1), 0, y + 5.1, -1), STONE_DARK));
  battlements(s, P, 0, y + 5.4, -1, 3.2, 1.6, STONE);
  for (let i = 0; i < 7; i++) P.push(paint(place(box(s, 0.12, 1.3, 0.12), -1.5 + i * 0.5, y + 2.9, -0.7), DARK));   // grade levantada
  merge("malta", P.splice(0), mat).parent = root;
  const knights = [-1.9, 1.9].map(x => {
    const k = joint(s, root, x, low(x, 2.6), 2.6), steel = "#b9c0c9";
    for (const e of [-1, 1]) P.push(paint(place(cyl(s, 0.9, 0.36, 0.3, 7), e * 0.24, 0.45, 0), steel), paint(place(ico(s, 0.26), e * 0.58, 1.72, 0), steel));
    P.push(paint(place(cyl(s, 1.1, 0.95, 0.85, 8), 0, 1.35, 0), RED), paint(place(box(s, 0.62, 0.16, 0.1), 0, 1.45, 0.45), WHITE), paint(place(box(s, 0.16, 0.62, 0.1), 0, 1.45, 0.45), WHITE));
    P.push(paint(place(cyl(s, 0.66, 0.5, 0.6, 9), 0, 2.25, 0), steel), paint(place(box(s, 0.42, 0.09, 0.1), 0, 2.3, 0.27), DARK), paint(place(cyl(s, 0.6, 0.05, 0.3, 6), 0, 2.85, -0.08, 1, 1, 1, -0.4), RED));
    P.push(beam(s, v(0.7, 0, 0.3), v(0.7, 3.5, 0.3), 0.09, WOOD), paint(place(cyl(s, 0.5, 0, 0.24, 4), 0.7, 3.7, 0.3), steel));
    // escudo com a cruz
    P.push(paint(place(box(s, 0.75, 1, 0.12), -0.6, 1.3, 0.4), "#1f1d24"), paint(place(box(s, 0.55, 0.15, 0.15), -0.6, 1.35, 0.42), WHITE), paint(place(box(s, 0.15, 0.7, 0.15), -0.6, 1.35, 0.42), WHITE));
    merge("cavaleiro", P.splice(0), mat).parent = k;
    return k;
  });
  return {
    look: 3,
    solid: (x, z) => inBox(x, z, -4.4, -1, 5.6, 3) || inBox(x, z, 4.4, -1, 5.6, 3) || Math.hypot(Math.abs(x) - 1.9, z - 2.6) < 0.9,
    animate(time, dt, px, pz) {
      for (const k of knights) {
        const near = Math.hypot(px, pz) < 16, want = near ? Math.atan2(px - k.position.x, pz - k.position.z) : 0;
        k.rotation.y += Math.atan2(Math.sin(want - k.rotation.y), Math.cos(want - k.rotation.y)) * Math.min(1, dt * 2);
        k.scaling.y = 1 + Math.sin(time * 1.8 + k.position.x) * 0.01;
      }
    },
  };
};

// ---------- Skye: o castelo e o monstro do lago ----------
export const lochMonster: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [];
  // castelo, atrás
  const cx = 0, cz = -5, y = low(cx, cz);
  P.push(paint(place(box(s, 3.6, 5.2, 3), cx, y + 1.9, cz), GREY)); battlements(s, P, cx, y + 4.7, cz, 3.2, 2.6, GREY);
  P.push(paint(place(box(s, 4.4, 3.4, 2.2), cx + 3.2, y + 1.1, cz), GREY_DARK), paint(place(cyl(s, 4.4, 2.5, 2.5, 3), cx + 3.2, y + 3.3, cz, 1, 1, 0.8, 0, 0, Math.PI / 2), "#4b4a55"));
  P.push(paint(place(cyl(s, 6.4, 1.5, 1.7, 9), cx - 2, y + 2.5, cz + 1), GREY), paint(place(cyl(s, 1.6, 0, 2, 9), cx - 2, y + 6.4, cz + 1), "#4b4a55"));
  P.push(paint(place(box(s, 0.9, 1.5, 0.12), cx + 0.3, y + 0.75, cz + 1.52), WOOD_DARK));
  for (const [x, h] of [[-0.7, 3], [0.9, 3], [2.6, 1.7], [4.2, 1.7]]) P.push(paint(place(box(s, 0.35, 0.6, 0.1), cx + x, y + h, cz + (x > 2 ? 1.12 : 1.52)), "#ffd978"));
  // margem do lago
  const RX = 5, RZ = 3, lz = 2;
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, x = Math.cos(a) * (RX + 0.2), z = lz + Math.sin(a) * (RZ + 0.2); P.push(paint(place(ico(s, 0.42, 0), x, low(x, z) + 0.05, z, 1.2, 0.7, 1, i), i % 2 ? GREY : GREY_DARK)); }
  merge("castelo", P.splice(0), mat).parent = root;
  const lake = joint(s, root, 0, 0, lz);
  floorOval(s, lake, mat, (x, z) => ground(root.position.x + x, root.position.z + z), RX, RZ, ["#2d5f86", "#33698f", "#295778"]);
  lake.getChildMeshes().forEach(m => (m.position.y = -root.position.y));
  const base = low(0, lz), SKIN = "#3f8a6b", BELLY = "#9cc98a";
  const ness = joint(s, root, 0, base, lz);
  for (const [x, r] of [[-0.3, 0.95], [-1.9, 0.7], [-3.1, 0.42]]) P.push(paint(place(ico(s, r), x, 0, 0, 1.1, 1, 0.75), SKIN), paint(place(cyl(s, 0.4, 0, 0.35, 4), x, r + 0.08, 0), "#2f6b54"));
  const neck: [number, number, number][] = [[0.6, 0.2, 0.6], [0.95, 0.7, 0.5], [1.15, 1.2, 0.44], [1.22, 1.7, 0.4], [1.25, 2.2, 0.38]];
  for (const [x, h, r] of neck) P.push(paint(place(ico(s, r), x, h, 0, 1, 1.25, 1), SKIN));
  P.push(paint(place(ico(s, 0.46), 1.42, 2.7, 0, 1.35, 0.85, 0.95), SKIN), paint(place(ico(s, 0.3), 1.88, 2.58, 0, 1.1, 0.7, 0.95), BELLY));
  for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.14), 1.55, 2.95, e * 0.28), WHITE), paint(place(ico(s, 0.07, 0), 1.65, 2.98, e * 0.36), DARK), paint(place(cyl(s, 0.35, 0.05, 0.12, 5), 1.2, 3.18, e * 0.18), BELLY));
  merge("nessie", P, mat).parent = ness;
  return {
    look: 2,
    solid: (x, z) => ((x / 5.2) ** 2 + ((z - lz) / 3.2) ** 2 < 1) || inBox(x, z, 1.4, cz, 8.6, 3.8) || Math.hypot(x + 2, z - cz - 1) < 1.3,
    animate(time, _dt, px, pz) {
      const a = time * 0.3;
      // mergulha quando não está ninguém por perto e aparece para ver quem chegou
      const up = Math.hypot(px, pz) < 16 ? 0 : -1.6 + Math.sin(time * 0.5) * 1.2;
      ness.position.set(Math.cos(a) * 1.6, base + up + Math.sin(time * 1.3) * 0.12, lz + Math.sin(a) * 0.8);
      ness.rotation.y = -a - Math.PI / 2; ness.rotation.z = Math.sin(time * 1.1) * 0.06;
    },
  };
};

// ---------- Stromboli: sempre em erupção ----------
export const stromboliEruption: Build = (s, root, mat, ground) => {
  const crater = teideCrater(s, root, mat, ground);
  const hot = new B.StandardMaterial("lavaViva", s);
  hot.disableLighting = true; hot.emissiveColor = B.Color3.FromHexString("#ff7a1f");
  const bombs = Array.from({ length: 16 }, (_, i) => {
    const m = ico(s, 0.16 + (i % 4) * 0.06, 0);
    m.material = hot; m.isPickable = false; m.parent = root;
    return { m, a: i * 2.4, out: 1.2 + (i % 5) * 0.55, up: 5 + (i % 3) * 1.6, at: i / 16 };
  });
  return {
    look: 3, solid: crater.solid,
    animate(time, dt, px, pz, since, py) {
      crater.animate?.(time, dt, px, pz, since, py);
      for (const b of bombs) {
        const k = (time * 0.55 + b.at) % 1;
        b.m.position.set(Math.cos(b.a) * b.out * k * 2, 0.3 + b.up * 4 * k * (1 - k) - k * 1.2, Math.sin(b.a) * b.out * k * 2);
        b.m.rotation.x = time * 3 + b.a;
      }
    },
  };
};

// ---------- Estátua da Liberdade ----------
export const libertyStatue: Build = (s, root, mat, ground) => {
  const y = lower(root, ground)(0, 0), P: B.Mesh[] = [], G = "#79b8a0", GD = "#5f9f8a";
  // base em estrela e pedestal
  for (const a of [0, 0.7854, 0.3927, 1.178]) P.push(paint(place(box(s, 6, 1.6, 6), 0, y + 0.4, 0, 1, 1, 1, 0, a), STONE_DARK));
  P.push(paint(place(box(s, 3.6, 1, 3.6), 0, y + 1.7, 0), STONE), paint(place(cyl(s, 3.6, 3.1, 4, 4), 0, y + 4, 0, 1, 1, 1, 0, Math.PI / 4), STONE), paint(place(box(s, 2.8, 0.4, 2.8), 0, y + 5.95, 0), STONE_DARK));
  const b = y + 6.1;
  // túnica com pregas
  P.push(paint(place(cyl(s, 4.6, 1.3, 2.1, 9), 0, b + 2.3, 0), G));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; P.push(beam(s, v(Math.cos(a) * 1.05, b + 0.1, Math.sin(a) * 1.05), v(Math.cos(a) * 0.62, b + 4.3, Math.sin(a) * 0.62), 0.2, GD)); }
  P.push(beam(s, v(-0.75, b + 4.5, 0.35), v(0.85, b + 2.6, 0.7), 0.34, GD));
  P.push(paint(place(ico(s, 0.85), 0, b + 4.6, 0, 1, 0.75, 0.75), G), paint(place(cyl(s, 0.5, 0.42, 0.5, 7), 0, b + 5.3, 0), G), paint(place(ico(s, 0.52), 0, b + 5.85, 0, 0.9, 1.1, 0.95), G));
  for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.06, 0), e * 0.18, b + 5.95, 0.46), DARK));
  P.push(paint(place(cyl(s, 0.22, 1.15, 1.05, 10), 0, b + 6.2, 0), GD));
  for (let i = 0; i < 7; i++) { const a = Math.PI * (i / 6); P.push(beam(s, v(Math.cos(a) * 0.5, b + 6.3 + Math.sin(a) * 0.1, 0.1), v(Math.cos(a) * 1.15, b + 6.45 + Math.sin(a) * 0.75, 0.1), 0.12, G)); }
  // braço com a tocha, e o livro
  P.push(beam(s, v(-0.7, b + 4.8, 0), v(-1.15, b + 7.3, 0.1), 0.42, G), paint(place(cyl(s, 0.7, 0.7, 0.24, 7), -1.2, b + 7.6, 0.1), GD), paint(place(cyl(s, 0.14, 0.95, 0.95, 8), -1.2, b + 7.95, 0.1), GD));
  P.push(paint(place(cyl(s, 0.95, 0, 0.6, 6), -1.2, b + 8.45, 0.1), GOLD));
  P.push(beam(s, v(0.75, b + 4.6, 0), v(1.05, b + 3.5, 0.65), 0.38, G), paint(place(box(s, 0.6, 1.15, 0.2), 1, b + 3.7, 0.85, 1, 1, 1, -0.2, 0.3), GD));
  merge("liberdade", P, mat).parent = root;
  return { look: 9, solid: (x, z) => Math.hypot(x, z) < 4 };
};

// ---------- Havai: a onda e o surfista ----------
export const bigWave: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [];
  const sea = openSea(root, ground, 5, 8);
  floorOval(s, root, mat, ground, 4.6, 3.6, ["#ecd9a0", "#e4cf92", "#f1e0ad"]);
  // pranchas espetadas na areia e uma cabana de palha
  [["#e2559b", -2.6], ["#2f9fd8", -1.8], ["#f2b632", -1]].forEach(([hex, x]) => {
    const n = Number(x), y = low(n, 1);
    P.push(paint(place(ico(s, 0.5, 2), n, y + 1.25, 1, 0.75, 2.9, 0.16, -0.12), String(hex)), paint(place(box(s, 0.08, 2.2, 0.2), n, y + 1.25, 1, 1, 1, 1, -0.12), WHITE));
  });
  const hy = low(1.8, -0.8);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.push(paint(place(cyl(s, 2.2, 0.16, 0.18), 1.8 + x, hy + 1, -0.8 + z), WOOD));
  P.push(paint(place(cyl(s, 1.5, 0.2, 4, 9), 1.8, hy + 2.7, -0.8), STRAW), paint(place(box(s, 2, 0.9, 0.4), 1.8, hy + 0.45, 0.2), WOOD));
  palm(s, P, -3.4, low(-3.4, -1), -1, 4.2, 0.2); palm(s, P, 3.9, low(3.9, 1), 1, 3.6, -0.15);
  merge("praia", P.splice(0), mat).parent = root;
  // a onda: gomos que sobem e se enrolam por cima
  const wave = afloat(s, root, sea.x, sea.z, sea.a + Math.PI / 2);
  for (let i = -6; i <= 6; i++) {
    const h = 3.4 * (1 - (Math.abs(i) / 7.5) ** 2), x = i * 0.75;
    P.push(paint(place(box(s, 0.8, h, 1.1), x, h * 0.42 - 0.2, -0.9, 1, 1, 1, 0.32), i % 2 ? "#2597bd" : "#2ba3c8"));
    P.push(paint(place(box(s, 0.8, h * 0.42, 0.45), x, h * 0.88, -0.1, 1, 1, 1, 1.05), "#58c3da"));
    P.push(paint(place(ico(s, 0.3 + h * 0.06), x, h * 0.93, 0.35), WHITE), paint(place(ico(s, 0.34, 0), x, 0.1, 0.9 + (i % 2) * 0.2), "#eafafd"));
  }
  merge("onda", P.splice(0), mat).parent = wave;
  const surfer = joint(s, wave, 0, 1, 0.7);
  P.push(paint(place(ico(s, 0.5, 2), 0, 0, 0, 2.3, 0.14, 0.6), "#ffd23a"));
  for (const e of [-1, 1]) P.push(beam(s, v(e * 0.45, 0.05, 0), v(e * 0.15, 0.75, 0), 0.2, "#8a5a3a"), beam(s, v(e * 0.2, 1.3, 0), v(e * 0.95, 1.45, 0), 0.15, "#8a5a3a"));
  P.push(paint(place(box(s, 0.5, 0.3, 0.34), 0, 0.82, 0), RED), paint(place(box(s, 0.46, 0.55, 0.3), 0, 1.2, 0), "#8a5a3a"), paint(place(ico(s, 0.27), 0, 1.75, 0), "#8a5a3a"), paint(place(ico(s, 0.28), 0, 1.86, -0.06, 1, 0.75, 1), "#2a1a14"));
  merge("surfista", P, mat).parent = surfer;
  return {
    look: 2, solid: (x, z) => inBox(x, z, 1.8, -0.8, 2.6, 2.6) || inBox(x, z, -1.8, 1, 2.4, 0.8),
    animate(time) {
      const k = Math.sin(time * 0.6);
      wave.position.y = -root.position.y + Math.sin(time * 1.1) * 0.15;
      wave.scaling.y = 1 + Math.sin(time * 1.4) * 0.05;
      surfer.position.set(k * 2.6, 1.15 + Math.sin(time * 2.2) * 0.2, 0.8);
      surfer.rotation.set(-0.15, Math.cos(time * 0.6) * 0.3, k * -0.15);
    },
  };
};

// ---------- Noronha: os golfinhos ----------
// Um golfinho virado para +z
export function dolphin(s: B.Scene, parent: B.TransformNode, mat: B.Material, back: string) {
  const d = joint(s, parent, 0, 0, 0), P: B.Mesh[] = [];
  P.push(paint(place(ico(s, 0.55, 2), 0, 0, 0, 0.8, 0.85, 2.3), back), paint(place(ico(s, 0.5, 2), 0, -0.13, 0.1, 0.72, 0.75, 2.1), "#dfe8ee"));
  P.push(paint(place(cyl(s, 0.7, 0.12, 0.26, 6), 0, -0.05, 1.4, 1, 1, 1, Math.PI / 2), back), paint(place(cyl(s, 0.65, 0, 0.5, 3), 0, 0.6, -0.15, 0.3, 1, 1, -0.5), back));
  P.push(paint(place(box(s, 1.2, 0.09, 0.42), 0, 0.02, -1.4), back));
  for (const e of [-1, 1]) P.push(paint(place(box(s, 0.6, 0.07, 0.28), e * 0.55, -0.2, 0.4, 1, 1, 1, 0, e * 0.5, -e * 0.5), back), paint(place(ico(s, 0.06, 0), e * 0.33, 0.12, 0.92), DARK));
  merge("golfinho", P, mat).parent = d;
  return d;
}
export const jumpingDolphins: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [];
  const sea = openSea(root, ground, 5, 6), bay = afloat(s, root, sea.x, sea.z, sea.a);
  // miradouro virado para a baía
  const deck = joint(s, root, 0, low(0, 0), 0); deck.rotation.y = sea.a;
  P.push(paint(place(box(s, 4.4, 0.3, 3), 0, 0.15, 0), WOOD));
  for (let i = 0; i < 6; i++) P.push(paint(place(box(s, 0.14, 1, 0.14), -2.1 + i * 0.84, 0.75, 1.4), WOOD_DARK));
  P.push(paint(place(box(s, 4.4, 0.14, 0.18), 0, 1.25, 1.4), WOOD_DARK));
  P.push(paint(place(cyl(s, 1.1, 0.12, 0.16), 1.2, 0.85, 1), GREY_DARK), paint(place(cyl(s, 0.9, 0.3, 0.22, 8), 1.2, 1.5, 1.05, 1, 1, 1, 1.35), "#3b6ea8"));
  P.push(paint(place(cyl(s, 2.4, 0.12, 0.14), -1.7, 1.4, -1), WOOD), paint(place(cyl(s, 0.8, 0.1, 2.6, 8), -1.7, 2.7, -1), STRAW));
  merge("miradouro", P.splice(0), mat).parent = deck;
  const pod = Array.from({ length: 5 }, (_, i) => {
    const d = dolphin(s, bay, mat, i % 2 ? "#5f7f9c" : "#54738f");
    d.scaling.setAll(i === 4 ? 0.65 : 1);
    const splash = joint(s, bay, 0, 0.1, 0);
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; P.push(paint(place(ico(s, 0.2, 0), Math.cos(a) * 0.7, 0.1 + (k % 2) * 0.25, Math.sin(a) * 0.7), "#eafafd")); }
    merge("salpico", P.splice(0), mat).parent = splash;
    return { d, splash, x: -3.4 + i * 1.7, at: i * 0.23 };
  });
  return {
    look: 1.5, solid: () => false,
    animate(time) {
      for (const p of pod) {
        const k = (time * 0.32 + p.at) % 1, j = Math.min(1, k / 0.6), z = -2.6 + j * 5.2;
        p.d.position.set(p.x, -1.1 + 14 * j * (1 - j), z);
        p.d.rotation.x = (j - 0.5) * 2.3;
        p.d.setEnabled(k < 0.6);
        const wet = k < 0.12 ? k / 0.12 : k > 0.5 && k < 0.7 ? (k - 0.5) / 0.2 : -1;
        p.splash.setEnabled(wet >= 0);
        if (wet >= 0) { p.splash.position.z = k < 0.12 ? -2.4 : 2.4; p.splash.scaling.set(0.5 + wet, 1.6 * (1 - wet) + 0.1, 0.5 + wet); }
      }
    },
  };
};

// ---------- Santiago: a rua da Cidade Velha e os canhões ----------
export const oldTown: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [];
  floorOval(s, root, mat, ground, 7, 2.2, ["#a79f94", "#989086", "#b3aba0"]);
  const houses: [number, number, string][] = [[-5, -3.4, "#f0b64a"], [-1.7, -3.4, "#4fb3bf"], [1.7, -3.4, "#e88474"], [5, -3.4, "#8cc06a"], [-3.6, 3.6, "#f4f0e4"]];
  for (const [x, z, hex] of houses) {
    const y = low(x, z), f = z < 0 ? 1 : -1;
    P.push(paint(place(box(s, 2.7, 3.2, 2.4), x, y + 0.7, z), hex), paint(place(box(s, 2.8, 0.35, 2.5), x, y + 0.1, z), GREY_DARK));
    P.push(paint(place(cyl(s, 3.1, 2.2, 2.2, 3), x, y + 2.75, z, 1, 1, 1.05, 0, 0, Math.PI / 2), STRAW));
    P.push(paint(place(box(s, 0.7, 1.4, 0.1), x - 0.5, y + 0.75, z + f * 1.24), "#2f5f8f"), paint(place(box(s, 0.6, 0.6, 0.1), x + 0.7, y + 1.3, z + f * 1.24), WHITE), paint(place(box(s, 0.42, 0.42, 0.12), x + 0.7, y + 1.3, z + f * 1.25), "#2f5f8f"));
  }
  // muralha baixa com dois canhões
  const wy = low(2.8, 4);
  P.push(paint(place(box(s, 6, 1.6, 0.8), 2.8, wy + 0.2, 4.8), STONE_DARK)); battlements(s, P, 2.8, wy + 1.2, 4.8, 5.6, 0.1, STONE);
  for (const x of [1.4, 4.2]) {
    const y = low(x, 3.6);
    P.push(paint(place(cyl(s, 1.9, 0.34, 0.5, 9), x, y + 0.75, 3.8, 1, 1, 1, 1.45), DARK), paint(place(box(s, 0.7, 0.4, 1.2), x, y + 0.42, 3.5), WOOD));
    for (const e of [-1, 1]) P.push(paint(place(cyl(s, 0.14, 0.7, 0.7, 10), x + e * 0.44, y + 0.35, 3.5, 1, 1, 1, 0, 0, Math.PI / 2), WOOD_DARK));
    for (const [a, b, c] of [[-0.2, 0.15, 0], [0.12, 0.15, 0.1], [-0.04, 0.42, 0.04]]) P.push(paint(place(ico(s, 0.18), x + 1.1 + a, y + b, 3.2 + c), DARK));
  }
  palm(s, P, -0.9, low(-0.9, 4), 4, 4.4);
  merge("cidadeVelha", P, mat).parent = root;
  return { look: 2, solid: (x, z) => houses.some(([hx, hz]) => inBox(x, z, hx, hz, 3.3, 3)) || inBox(x, z, 2.8, 4.4, 6.2, 2.4) };
};

// ---------- Zanzibar: o mercado das especiarias e o barco à vela ----------
export const spiceMarket: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [];
  floorOval(s, root, mat, ground, 5.4, 4.2, ["#e2cfa2", "#d9c492", "#ead9b0"]);
  const stalls: [number, number, string][] = [[-3, -1.4, "#d8432f"], [0, -2, "#2f8fb8"], [3, -1.4, "#e39a2d"]];
  const spices = ["#d9a520", "#b5381f", "#7a4a24", "#e0702a", "#5f7f2f", "#efe2b8"];
  stalls.forEach(([x, z, hex], n) => {
    const y = low(x, z);
    for (const [a, b] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) P.push(paint(place(cyl(s, b > 0 ? 2 : 2.5, 0.1, 0.12), x + a, y + (b > 0 ? 1 : 1.25), z + b), WOOD_DARK));
    for (let i = 0; i < 5; i++) P.push(paint(place(box(s, 0.48, 0.1, 1.9), x - 0.96 + i * 0.48, y + 2.28, z, 1, 1, 1, 0.3), i % 2 ? WHITE : hex));
    P.push(paint(place(box(s, 2.1, 0.8, 1), x, y + 0.4, z + 0.1), WOOD));
    // montinhos de especiarias em cestos
    for (let i = 0; i < 3; i++) {
      const c = spices[(n * 2 + i) % 6], bx = x - 0.65 + i * 0.65;
      P.push(paint(place(cyl(s, 0.2, 0.58, 0.46, 8), bx, y + 0.9, z + 0.15), STRAW), paint(place(cyl(s, 0.42, 0.04, 0.5, 8), bx, y + 1.18, z + 0.15), c));
      const fx = bx, fz = z + 1.25;
      P.push(paint(place(cyl(s, 0.5, 0.62, 0.5, 8), fx, low(fx, fz) + 0.25, fz), "#cbb48a"), paint(place(ico(s, 0.28), fx, low(fx, fz) + 0.5, fz, 1, 0.7, 1), spices[(n + i * 2 + 1) % 6]));
    }
  });
  palm(s, P, -4.9, low(-4.9, 0.8), 0.8, 4.6); palm(s, P, 4.9, low(4.9, 0.8), 0.8, 4, -0.15);
  merge("mercado", P.splice(0), mat).parent = root;
  const sea = openSea(root, ground, 5, 9), dhow = afloat(s, root, sea.x, sea.z);
  for (const [z, w, h] of [[-2, 1.2, 1.2], [-1, 1.7, 0.95], [0, 1.8, 0.9], [1, 1.5, 1], [2, 0.8, 1.3]]) P.push(paint(place(box(s, w, h, 1.05), 0, h / 2 - 0.15, z), WOOD_DARK), paint(place(box(s, w + 0.12, 0.14, 1.05), 0, h - 0.12, z), "#e8dcc0"));
  P.push(beam(s, v(0, 0.5, 0.3), v(0, 4.6, 0.5), 0.18, WOOD), beam(s, v(0, 1.7, 2.7), v(0, 6, -1.8), 0.13, WOOD));
  // vela latina, em tiras cada vez mais curtas
  for (let i = 0; i < 8; i++) { const k = i / 7, z = 2.4 - k * 4, top = 1.9 + k * 3.7; P.push(paint(place(box(s, 0.07, top - 1.35, 0.6), 0.15 + Math.sin(k * 3) * 0.35, (top + 1.35) / 2, z), i % 2 ? "#f7f0dc" : "#efe5ca")); }
  merge("dhow", P, mat).parent = dhow;
  return {
    look: 1.6, solid: (x, z) => stalls.some(([sx, sz]) => inBox(x, z, sx, sz + 0.3, 2.5, 2.6)),
    animate(time) {
      const a = time * 0.22;
      dhow.position.set(sea.x + Math.cos(a) * 2.6, -root.position.y + Math.sin(time) * 0.1, sea.z + Math.sin(a) * 2.6);
      dhow.rotation.set(Math.sin(time * 0.8) * 0.04, -a, 0.1);
    },
  };
};

// ---------- Komodo: os dragões-de-komodo ----------
export const komodoDragons: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [], SKIN = "#77705a", BACK = "#5e5846";
  for (const [x, z, k] of [[0, 0, 1.3], [1, 0.5, 0.8], [-0.9, 0.4, 0.9]]) P.push(paint(place(ico(s, k, 0), x, low(x, z) + k * 0.3, z, 1.1, 0.7, 1, x, z), GREY_DARK));
  palm(s, P, 0.2, low(0.2, -0.6), -0.6, 4.6, 0.12);
  merge("rochas", P.splice(0), mat).parent = root;
  const pack = [[1.2, 3.7, 0, 0.16], [1, 5.3, 2.4, -0.13], [0.6, 4.5, 4.4, 0.2]].map(([k, r, a, speed]) => {
    const all = joint(s, root, 0, 0, 0); all.scaling.setAll(k);
    P.push(paint(place(ico(s, 0.55, 2), 0, 0.6, 0, 0.95, 0.75, 2), SKIN), paint(place(ico(s, 0.46, 2), 0, 0.76, -0.05, 0.8, 0.7, 2.1), BACK));
    merge("komodo", P.splice(0), mat).parent = all;
    const legs = [[0.5, 0.6], [-0.5, 0.6], [0.5, -0.6], [-0.5, -0.6]].map(([x, z]) => {
      const l = joint(s, all, x, 0.55, z), e = Math.sign(x);
      P.push(beam(s, v(0, 0, 0), v(e * 0.35, -0.15, 0), 0.24, SKIN), beam(s, v(e * 0.35, -0.1, 0), v(e * 0.38, -0.52, 0.05), 0.2, SKIN), paint(place(box(s, 0.28, 0.09, 0.36), e * 0.4, -0.5, 0.14), BACK));
      merge("komodoPata", P.splice(0), mat).parent = l;
      return l;
    });
    const tail: B.TransformNode[] = [];
    for (let i = 0; i < 5; i++) {
      const t = joint(s, tail[i - 1] ?? all, 0, i ? 0 : 0.55, i ? -0.52 : -0.95);
      P.push(paint(place(ico(s, 0.34 - i * 0.06), 0, -i * 0.02, -0.25, 0.9, 0.85, 1.3), i % 2 ? BACK : SKIN));
      merge("komodoCauda", P.splice(0), mat).parent = t;
      tail.push(t);
    }
    const head = joint(s, all, 0, 0.72, 1);
    P.push(paint(place(ico(s, 0.34), 0, 0.02, 0.15, 0.9, 0.85, 1.3), SKIN), paint(place(ico(s, 0.3), 0, 0.12, 0.62, 0.9, 0.7, 1.5), SKIN), paint(place(ico(s, 0.24), 0, 0, 0.68, 0.9, 0.5, 1.6), "#a2977a"));
    for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.07, 0), e * 0.22, 0.26, 0.6), "#ffcf3a"), paint(place(ico(s, 0.04, 0), e * 0.27, 0.27, 0.63), DARK));
    merge("komodoCabeca", P.splice(0), mat).parent = head;
    const tongue = joint(s, head, 0, 0.02, 1);
    P.push(paint(place(box(s, 0.05, 0.03, 0.4), 0, 0, 0.2), "#e2607a"));
    for (const e of [-1, 1]) P.push(paint(place(box(s, 0.04, 0.03, 0.2), e * 0.05, 0, 0.47, 1, 1, 1, 0, e * 0.5), "#e2607a"));
    merge("komodoLingua", P.splice(0), mat).parent = tongue;
    return { all, legs, tail, head, tongue, k, r, a, speed, go: 1, x: Math.cos(a) * r, z: Math.sin(a) * r };
  });
  return {
    look: 1.2, solid: (x, z) => Math.hypot(x, z) < 1.7 || pack.some(p => Math.hypot(x - p.x, z - p.z) < 1.2 * p.k),
    animate(time, dt, px, pz) {
      for (const p of pack) {
        const near = Math.hypot(px - p.x, pz - p.z) < 3.4;
        p.go += ((near ? 0 : 1) - p.go) * Math.min(1, dt * 3);
        p.a += p.speed * p.go * dt;
        p.x = Math.cos(p.a) * p.r; p.z = Math.sin(p.a) * p.r;
        const d = Math.sign(p.speed), dx = -Math.sin(p.a) * d, dz = Math.cos(p.a) * d;
        p.all.position.set(p.x, low(p.x, p.z), p.z);
        p.all.rotation.set(Math.atan2(low(p.x - dx, p.z - dz) - low(p.x + dx, p.z + dz), 2), Math.atan2(dx, dz), 0);
        p.legs.forEach((l, i) => (l.rotation.y = Math.sin(time * 4 + (i % 3 ? Math.PI : 0)) * 0.45 * p.go));
        p.tail.forEach((t, i) => (t.rotation.y = Math.sin(time * 2 - i * 0.7) * 0.2));
        p.head.rotation.set(-0.25 * (1 - p.go), Math.sin(time * 1.5 + p.r) * 0.3, 0);
        const lick = Math.sin(time * 1.7 + p.r * 3);
        p.tongue.scaling.z = lick > 0.5 ? 1 : 0.01;
      }
    },
  };
};

// ---------- Miyajima: o portal vermelho na água ----------
export const seaTorii: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [], sea = openSea(root, ground, 4, 6);
  const gate = afloat(s, root, sea.x, sea.z, sea.a), V = "#e0482a", VD = "#b93820";
  for (const e of [-1, 1]) {
    P.push(beam(s, v(e * 2.6, -1, 0), v(e * 2.15, 5.6, 0), 0.62, V));
    for (const f of [-1, 1]) P.push(beam(s, v(e * 2.5, -1, f * 1.5), v(e * 2.35, 2.6, f * 1.3), 0.34, VD));
    P.push(beam(s, v(e * 2.45, 1.7, -1.6), v(e * 2.45, 1.7, 1.6), 0.26, V), paint(place(box(s, 0.95, 0.4, 0.95), e * 2.6, 0.1, 0), DARK));
  }
  P.push(paint(place(box(s, 6.2, 0.45, 0.4), 0, 4.3, 0), V), paint(place(box(s, 7.2, 0.5, 0.7), 0, 5.7, 0), V), paint(place(box(s, 0.7, 0.95, 0.2), 0, 5, 0.1), GOLD));
  P.push(paint(place(box(s, 6, 0.32, 1.15), 0, 6.1, 0), "#4a3a34"));
  for (const e of [-1, 1]) P.push(paint(place(box(s, 1.7, 0.32, 1.15), e * 3.6, 6.28, 0, 1, 1, 1, 0, 0, e * 0.25), "#4a3a34"), paint(place(box(s, 1.5, 0.45, 0.65), e * 3.5, 5.85, 0, 1, 1, 1, 0, 0, e * 0.22), V));
  merge("torii", P.splice(0), mat).parent = gate;
  // em terra: lanternas de pedra e uma cerejeira
  for (const e of [-1, 1]) {
    const x = Math.cos(sea.a) * e * 1.9, z = -Math.sin(sea.a) * e * 1.9, y = low(x, z);
    P.push(paint(place(cyl(s, 1.1, 0.34, 0.44, 7), x, y + 0.5, z), GREY), paint(place(box(s, 0.7, 0.55, 0.7), x, y + 1.3, z), "#ffe9a8"), paint(place(cyl(s, 0.5, 0.1, 1.3, 4), x, y + 1.8, z, 1, 1, 1, 0, Math.PI / 4), GREY_DARK));
  }
  const tx = -Math.sin(sea.a) * 2.8, tz = -Math.cos(sea.a) * 2.8, ty = low(tx, tz);
  P.push(paint(place(cyl(s, 2, 0.25, 0.4), tx, ty + 0.9, tz), "#6b4a3c"));
  for (const [x, h, z, r] of [[0, 2.7, 0, 1.2], [0.9, 2.3, 0.3, 0.8], [-0.8, 2.4, -0.3, 0.85], [0.1, 2.3, -0.9, 0.7]]) P.push(paint(place(ico(s, r), tx + x, ty + h, tz + z, 1, 0.8, 1), h > 2.35 ? "#f7b6cf" : "#f29dbd"));
  merge("lanternas", P, mat).parent = root;
  return { look: 3, solid: (x, z) => Math.hypot(x - tx, z - tz) < 0.6 };
};

// ---------- Bora Bora: cabanas em cima da lagoa ----------
export const lagoonHuts: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [], sea = openSea(root, ground, 3.5, 6);
  const pier = afloat(s, root, 0, 0, sea.a), far = Math.hypot(sea.x, sea.z);
  // passadiço desde a praia, com três cabanas na ponta
  const start = 2, deck = Math.max(1, root.position.y + low(Math.sin(sea.a) * start, Math.cos(sea.a) * start) + 0.1), end = far + 1.5;
  P.push(beam(s, v(0, deck, start), v(0, 1, end), 0.02, WOOD));
  const n = Math.ceil((end - start) / 0.55);
  for (let i = 0; i <= n; i++) {
    const k = i / n, z = start + (end - start) * k, y = deck + (1 - deck) * k;
    P.push(paint(place(box(s, 1.3, 0.12, 0.46), 0, y, z), i % 2 ? WOOD : "#b07f4b"));
    if (i % 4 === 0) for (const e of [-1, 1]) P.push(paint(place(cyl(s, y + 1.2, 0.14, 0.14), e * 0.6, y / 2 - 0.4, z), WOOD_DARK));
  }
  for (const [x, z] of [[-2.7, far - 0.3], [2.7, far - 0.3], [0, far + 3.3]]) {
    P.push(paint(place(box(s, 3, 0.18, 2.8), x, 1, z), "#b07f4b"), paint(place(box(s, 2.1, 1.5, 1.9), x, 1.8, z), "#e0c48c"));
    P.push(paint(place(cyl(s, 1.8, 0.2, 3.7, 8), x, 3.35, z), STRAW), paint(place(cyl(s, 0.5, 0.5, 0.2, 6), x, 4.3, z), WOOD_DARK));
    P.push(paint(place(box(s, 0.7, 1.2, 0.1), x, 1.68, z - 0.97), WOOD_DARK), paint(place(box(s, 0.7, 0.6, 0.1), x, 1.9, z + 0.97), "#7fd6e6"));
    for (const a of [-1.3, 1.3]) for (const b of [-1.2, 1.2]) P.push(paint(place(cyl(s, 2, 0.16, 0.16), x + a, 0, z + b), WOOD_DARK));
  }
  merge("cabanas", P.splice(0), mat).parent = pier;
  floorOval(s, root, mat, ground, 3.4, 2.8, ["#f3e6bd", "#eedfb0", "#f7ecc9"]);
  palm(s, P, -1.8, low(-1.8, -1.2), -1.2, 4.4, 0.2); palm(s, P, 1.7, low(1.7, -1.5), -1.5, 3.8, -0.2);
  P.push(paint(place(box(s, 0.8, 0.12, 1.9), -0.4, low(-0.4, -0.4) + 0.35, -0.4, 1, 1, 1, 0.1), "#e8573f"));
  merge("praiaLagoa", P, mat).parent = root;
  return { look: 2, solid: () => false };
};
