// Marcos das ilhas: casinhas de Santana, vulcão Teide, casas de Santorini, moais, tartarugas gigantes e o tesouro dos piratas.
// Ficam em terreiros planos, feitos por tools/build_islands.py; onde estão, diz a lista SPOTS em landmarks.ts.
import * as B from "@babylonjs/core";
import { puffs } from "./azores";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { beam, floorOval, joint, v, type Ground, type Model } from "./landmark-parts";

const WHITE = "#fbfaf5", BLUE = "#2f6fd0", RED = "#c8372d", WOOD = "#9a6b3c", WOOD_DARK = "#6d4626", GOLD = "#ffc93a";
// altura do chão a partir da base do marco
const lower = (root: B.TransformNode, ground: Ground) => (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
const inBox = (x: number, z: number, cx: number, cz: number, w: number, d: number) => Math.abs(x - cx) < w / 2 && Math.abs(z - cz) < d / 2;

// Placa triangular ou de outra forma, com espessura, virada para +z
function slab(s: B.Scene, pts: [number, number][], z: number, depth: number, hex: string) {
  const n = pts.length, pos: number[] = [], idx: number[] = [];
  for (const d of [z + depth / 2, z - depth / 2]) for (const [x, y] of pts) pos.push(x, y, d);
  for (let i = 1; i + 1 < n; i++) idx.push(0, i, i + 1, n, n + i + 1, n + i);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, n + i, j, j, n + i, n + j); }
  const m = new B.Mesh("p", s), vd = new B.VertexData(), normals: number[] = [];
  B.VertexData.ComputeNormals(pos, idx, normals);
  vd.positions = pos; vd.indices = idx; vd.normals = normals;
  vd.uvs = new Array(n * 4).fill(0);
  vd.applyToMesh(m);
  return paint(m, hex);
}

// ---------- Madeira: casinhas de Santana, com o telhado de palha até ao chão ----------
export function santanaHouses(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = lower(root, ground), P: B.Mesh[] = [];
  const houses: [number, number, number][] = [[-4.6, 0.6, 0.35], [0.2, -1.6, 0], [4.9, 0.4, -0.35]];
  for (const [hx, hz, turn] of houses) {
    const node = joint(s, root, hx, low(hx, hz), hz);
    node.rotation.y = turn;
    // empena: branca, com barra vermelha em baixo e moldura azul
    for (const z of [1.7, -1.7]) {
      P.push(slab(s, [[-1.75, 0], [1.75, 0], [0, 3.9]], z, 0.16, WHITE));
      P.push(slab(s, [[-1.78, -0.4], [1.78, -0.4], [1.55, 0.5], [-1.55, 0.5]], z, 0.2, RED));
    }
    for (const k of [-1, 1]) {
      // o telhado: duas águas grossas de palha, com a ponta clara
      P.push(paint(place(box(s, 0.5, 5.1, 4.2), k * 1.25, 1.95, 0, 1, 1, 1, 0, 0, k * 0.425), "#b9924e"));
      P.push(paint(place(box(s, 0.54, 0.3, 4.3), k * 2.2, -0.1, 0, 1, 1, 1, 0, 0, k * 0.425), "#d3b06a"));
      P.push(beam(s, v(k * 1.7, 0.1, 1.84), v(0, 3.85, 1.84), 0.12, BLUE));
      P.push(paint(place(box(s, 0.5, 0.62, 0.1), k * 0.92, 1.05, 1.82), BLUE), paint(place(box(s, 0.34, 0.46, 0.12), k * 0.92, 1.05, 1.83), WHITE));
      // canteiros
      for (let i = 0; i < 4; i++) P.push(paint(place(ico(s, 0.2), k * (0.75 + i * 0.36), 0.15, 2.35 + (i % 2) * 0.15), ["#e2559b", "#f2b632", "#7c56c9", "#e4473b"][i]));
    }
    P.push(paint(place(cyl(s, 4.3, 0.55, 0.55, 6), 0, 4.2, 0, 1, 1, 1, Math.PI / 2), "#a67f3f"));
    P.push(paint(place(box(s, 0.8, 1.5, 0.12), 0, 0.72, 1.82), RED), paint(place(box(s, 0.96, 1.66, 0.08), 0, 0.78, 1.81), BLUE));
    P.push(paint(place(box(s, 0.5, 0.5, 0.12), 0, 2.35, 1.82), BLUE), paint(place(box(s, 0.34, 0.34, 0.14), 0, 2.35, 1.83), WHITE));
    merge("santana", P.splice(0), mat).parent = node;
  }
  return { look: 2.2, solid: (x, z) => houses.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 2.3) };
}

// ---------- Tenerife: o cimo do Teide, a fumegar ----------
export function teideCrater(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = lower(root, ground), P: B.Mesh[] = [];
  const R = 2.3, N = 13;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R, h = 0.75 + ((i * 7) % 5) * 0.13;
    P.push(paint(place(ico(s, 0.75, 0), x, low(x, z) + 0.15, z, 1, h, 1, i, i * 2, 0), i % 3 ? "#6d5a55" : "#8a6f5f"));
    if (i % 2) P.push(paint(place(ico(s, 0.32, 0), x * 0.72, low(x * 0.72, z * 0.72) + 0.12, z * 0.72, 1, 0.7, 1, i), "#e3c94f"));  // enxofre
  }
  merge("teide", P, mat).parent = root;
  const lava = place(cyl(s, 0.1, 3.1, 3.1, 11), 0, 0.12, 0), glow = new B.StandardMaterial("teideLava", s);
  glow.disableLighting = true; lava.material = glow; lava.isPickable = false; lava.parent = root;
  const cold = B.Color3.FromHexString("#d8420f"), hot = B.Color3.FromHexString("#ff9a2a");
  const smoke = puffs(s, root.position.add(v(0, 0.8, 0)), "#a29ca3", 7, 13, 1.5, 6);
  return {
    look: 1.5,
    solid: (x, z) => Math.hypot(x, z) < 2.7,
    animate(time) {
      B.Color3.LerpToRef(cold, hot, 0.5 + Math.sin(time * 1.4) * 0.5, glow.emissiveColor);
      smoke.animate(time, 0.09);
    },
  };
}

// ---------- Santorini: casas brancas e igrejas de cúpula azul ----------
export function santoriniVillage(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = lower(root, ground), P: B.Mesh[] = [];
  const dark = "#2b5fb8";
  floorOval(s, root, mat, ground, 7.6, 6.6, ["#efe9dc", "#e6dfcf", "#f4efe4"]);
  // x, z, largura, altura, fundo, cúpula
  const houses: [number, number, number, number, number, boolean][] = [
    [0, -2.8, 3.4, 2.6, 3, true], [-4, -1.6, 2.6, 2.2, 2.6, false], [3.9, -2, 2.6, 3, 2.6, false],
    [-3.6, 2.4, 2.8, 1.9, 2.4, true], [3.9, 2, 2.4, 1.8, 2.6, true],
  ];
  for (const [x, z, w, h, d, dome] of houses) {
    const y = low(x, z);
    P.push(paint(place(box(s, w, h + 1.5, d), x, y + h / 2 - 0.75, z), WHITE));
    P.push(paint(place(box(s, w + 0.14, 0.22, d + 0.14), x, y + h, z), "#ece8dd"));
    P.push(paint(place(box(s, 0.72, 1.35, 0.1), x - w * 0.18, y + 0.66, z + d / 2 + 0.02), dark));
    P.push(paint(place(box(s, 0.5, 0.5, 0.1), x + w * 0.26, y + 1.15, z + d / 2 + 0.02), dark));
    if (!dome) { P.push(paint(place(box(s, 0.5, 0.7, 0.5), x + w * 0.28, y + h + 0.4, z - d * 0.25), WHITE)); continue; }
    const r = Math.min(w, d) * 0.42;
    P.push(paint(place(cyl(s, 0.5, r * 2, r * 2, 12), x, y + h + 0.3, z), WHITE));
    P.push(paint(place(ico(s, r, 2), x, y + h + 0.52, z, 1, 0.95, 1), BLUE));
    P.push(paint(place(box(s, 0.09, 0.62, 0.09), x, y + h + 0.75 + r, z), WHITE), paint(place(box(s, 0.38, 0.09, 0.09), x, y + h + 0.84 + r, z), WHITE));
  }
  // campanário com o sino
  const by = low(-1.2, 1);
  for (const k of [-1, 1]) P.push(paint(place(box(s, 0.45, 3.4, 0.5), -1.2 + k * 0.65, by + 1.2, 0.4), WHITE));
  P.push(paint(place(box(s, 1.75, 0.45, 0.5), -1.2, by + 3, 0.4), WHITE), paint(place(cyl(s, 0.5, 1.5, 1.5, 12), -1.2, by + 3.2, 0.4, 1, 1, 0.6, Math.PI / 2), WHITE));
  P.push(paint(place(cyl(s, 0.5, 0.2, 0.55, 8), -1.2, by + 2.4, 0.4), GOLD));
  // vasos de buganvília
  for (const [x, z] of [[1.9, -0.9], [-2.3, -0.1], [2.4, 3.6], [-1.9, 3.9]]) {
    P.push(paint(place(cyl(s, 0.45, 0.6, 0.4), x, low(x, z) + 0.22, z), "#c4764a"), paint(place(ico(s, 0.45), x, low(x, z) + 0.75, z), "#d8408f"));
  }
  merge("santorini", P, mat).parent = root;
  return {
    look: 2.4,
    solid: (x, z) => houses.some(([hx, hz, w, , d]) => inBox(x, z, hx, hz, w + 0.7, d + 0.7)) || Math.abs(Math.abs(x + 1.2) - 0.65) < 0.4 && Math.abs(z - 0.4) < 0.5,
  };
}

// ---------- Ilha da Páscoa: uma fila de moais ----------
export function moaiRow(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = lower(root, ground), P: B.Mesh[] = [];
  const tones = ["#8d8a80", "#7f7c74", "#979286"];
  const base = Math.min(low(-7, 0), low(7, 0), low(0, 0));
  P.push(paint(place(box(s, 16.4, 1.9, 3), 0, base - 0.35, 0), "#6e675d"));
  for (let i = 0; i < 9; i++) P.push(paint(place(ico(s, 0.7, 0), -7.6 + i * 1.9, base + 0.1, 1.75, 1.2, 0.7, 0.8, i, i), i % 2 ? "#7c746a" : "#645d55"));
  const sizes = [0.95, 1.15, 1.05, 1.35, 1, 1.2, 0.9];
  sizes.forEach((k, i) => {
    const x = -6.6 + i * 2.2, y = base + 0.6, hex = tones[i % 3], dark = "#5b5850";
    const add = (m: B.Mesh, px: number, py: number, pz: number, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, c = hex) =>
      P.push(paint(place(m, x + px * k, y + py * k, pz * k, sx * k, sy * k, sz * k, rx, 0, rz), c));
    add(cyl(s, 1.7, 1.25, 1.45, 8), 0, 0.85, 0, 1, 1, 0.75);
    for (const e of [-1, 1]) {
      add(box(s, 0.28, 1.3, 0.4), e * 0.68, 0.85, 0.1, 1, 1, 1, 0, e * 0.06);          // braços
      add(box(s, 0.16, 0.95, 0.35), e * 0.6, 2.75, -0.02);                             // orelhas compridas
      add(box(s, 0.34, 0.2, 0.12), e * 0.25, 2.95, 0.5, 1, 1, 1, 0, 0, dark);          // olhos fundos
    }
    add(box(s, 1.05, 2.1, 0.85), 0, 2.65, 0, 1, 1, 1, -0.07);
    add(box(s, 1.12, 0.3, 0.42), 0, 3.2, 0.42);                                        // testa
    add(box(s, 0.28, 0.95, 0.42), 0, 2.72, 0.55, 1, 1, 1, -0.18);                      // nariz
    add(box(s, 0.6, 0.12, 0.2), 0, 2.08, 0.5, 1, 1, 1, 0, 0, dark);                    // boca
    add(box(s, 0.8, 0.36, 0.3), 0, 1.82, 0.42);                                        // queixo
    if (i === 1 || i === 3 || i === 5) add(cyl(s, 0.7, 1.15, 1.25, 9), 0, 4.02, 0, 1, 1, 1, 0, 0, "#a4523a");  // chapéu de pedra vermelha
  });
  merge("moai", P, mat).parent = root;
  return { look: 3, solid: (x, z) => inBox(x, z, 0, 0.1, 17, 4) };
}

// ---------- Galápagos: tartarugas gigantes, a passear em roda ----------
export function giantTortoises(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = lower(root, ground), P: B.Mesh[] = [];
  floorOval(s, root, mat, ground, 1.9, 1.5, ["#4f9fb8", "#5aabc2"]);      // charco onde bebem
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, x = Math.cos(a) * 2, z = Math.sin(a) * 1.6;
    P.push(paint(place(ico(s, 0.35, 0), x, low(x, z) + 0.05, z, 1, 0.7, 1, i), "#6a625a"));
  }
  merge("charco", P.splice(0), mat).parent = root;
  const SKIN = "#7d7a58", SHELL = "#5d4a2e", PLATE = "#7d6540";
  // tamanho, raio da roda, onde começa, velocidade
  const herd = [[1.25, 4.2, 0, 0.09], [0.95, 5.6, 2.2, -0.07], [1.05, 4.9, 4.1, 0.08], [0.45, 3.3, 5.2, 0.13]].map(([k, r, from, speed]) => {
    const all = joint(s, root, 0, 0, 0);
    all.scaling.setAll(k);
    P.push(paint(place(ico(s, 1.3, 2), 0, 0.95, 0, 0.95, 0.82, 1.15), SHELL));
    P.push(paint(place(cyl(s, 0.3, 2.35, 2.7, 12), 0, 0.72, 0, 1, 1, 1.18), "#4a3a24"));
    // as placas da carapaça
    for (const [x, y, z, w] of [[0, 1.98, 0, 0.62], [0, 1.78, 0.75, 0.5], [0, 1.78, -0.75, 0.5], [0.72, 1.68, 0.36, 0.45], [-0.72, 1.68, 0.36, 0.45], [0.72, 1.68, -0.42, 0.45], [-0.72, 1.68, -0.42, 0.45]])
      P.push(paint(place(cyl(s, 0.16, w * 1.3, w * 2, 6), x, y, z, 1, 1, 1, z * 0.55, 0, -x * 0.65), PLATE));
    P.push(paint(place(cyl(s, 0.6, 0, 0.3, 5), 0, 0.6, -1.65, 1, 1, 1, -1.9), SKIN));
    merge("tartaruga", P.splice(0), mat).parent = all;
    const legs = [[0.8, 0.85], [-0.8, 0.85], [0.8, -0.85], [-0.8, -0.85]].map(([x, z]) => {
      const l = joint(s, all, x, 0.7, z);
      P.push(paint(place(cyl(s, 0.8, 0.5, 0.6, 7), 0, -0.32, 0), SKIN));
      merge("tartarugaPata", P.splice(0), mat).parent = l;
      return l;
    });
    const neck = joint(s, all, 0, 0.95, 1.15);
    P.push(paint(place(cyl(s, 1.1, 0.34, 0.46, 7), 0, 0.3, 0.38, 1, 1, 1, 0.85), SKIN));
    P.push(paint(place(ico(s, 0.34), 0, 0.72, 0.92, 0.9, 0.8, 1.2), "#8d8a66"));
    for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.07, 0), e * 0.26, 0.82, 1.1), "#17150f"));
    merge("tartarugaCabeca", P.splice(0), mat).parent = neck;
    return { all, legs, neck, k, r, a: from, speed, go: 1, x: 0, z: 0 };
  });
  return {
    look: 1.2,
    solid: (x, z) => herd.some(t => Math.hypot(x - t.x, z - t.z) < 1.35 * t.k) || Math.hypot(x, z) < 1.9,
    animate(time, dt, px, pz) {
      for (const t of herd) {
        // param para olhar quando alguém chega perto
        const near = Math.hypot(px - t.x, pz - t.z) < 3.2 + t.k ? 1 : 0;
        t.go += ((near ? 0 : 1) - t.go) * Math.min(1, dt * 3);
        t.a += t.speed * t.go * dt;
        t.x = Math.cos(t.a) * t.r; t.z = Math.sin(t.a) * t.r;
        const y = low(t.x, t.z);
        t.all.position.set(t.x, y, t.z);
        const dir = Math.sign(t.speed), dx = -Math.sin(t.a) * dir, dz = Math.cos(t.a) * dir;
        t.all.rotation.y = Math.atan2(dx, dz);
        t.all.rotation.x = Math.atan2(low(t.x - dx, t.z - dz) - low(t.x + dx, t.z + dz), 2);
        t.legs.forEach((l, i) => (l.rotation.x = Math.sin(time * 2.4 + (i % 3 ? Math.PI : 0)) * 0.35 * t.go));
        t.neck.rotation.x = -0.35 * (1 - t.go) + Math.sin(time * 1.1 + t.r) * 0.12;
      }
    },
  };
}

// ---------- Tortuga: a enseada dos piratas, com o navio e o tesouro ----------
function skullFlag(s: B.Scene, P: B.Mesh[], x: number, y: number, z: number, k: number) {
  P.push(paint(place(box(s, 2 * k, 1.3 * k, 0.06), x, y, z), "#1c1a20"));
  for (const e of [-1, 1]) {
    const f = z + e * 0.05;
    P.push(paint(place(ico(s, 0.27 * k), x, y + 0.14 * k, f, 1, 1, 0.15), WHITE), paint(place(box(s, 0.26 * k, 0.16 * k, 0.05), x, y - 0.12 * k, f), WHITE));
    for (const d of [-1, 1]) {
      P.push(paint(place(box(s, 0.95 * k, 0.09 * k, 0.05), x, y - 0.32 * k, f, 1, 1, 1, 0, 0, d * 0.4), WHITE));
      P.push(paint(place(ico(s, 0.075 * k, 0), x + d * 0.1 * k, y + 0.14 * k, f + e * 0.04, 1, 1, 0.4), "#1c1a20"));
    }
  }
}
export function pirateCove(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = lower(root, ground), P: B.Mesh[] = [];
  floorOval(s, root, mat, ground, 5.2, 4.4, ["#ecd9a0", "#e4cf92", "#f1e0ad"]);
  // o X, os barris, a pá e a bandeira
  for (const d of [-1, 1]) P.push(paint(place(box(s, 3, 0.08, 0.42), 0, low(0, 1.9) + 0.07, 1.9, 1, 1, 1, 0, d * 0.75), RED));
  for (const [x, z] of [[-2.9, -0.6], [-3.5, 0.5], [2.9, -1.2]]) {
    const y = low(x, z);
    P.push(paint(place(cyl(s, 1.2, 0.8, 0.8, 9), x, y + 0.6, z), WOOD));
    for (const h of [0.25, 0.95]) P.push(paint(place(cyl(s, 0.12, 0.88, 0.88, 9), x, y + h, z), "#3d3a3c"));
  }
  P.push(beam(s, v(2.2, low(2.2, 0.8) - 0.2, 0.8), v(2.5, low(2.2, 0.8) + 1.7, 0.9), 0.12, WOOD), paint(place(box(s, 0.55, 0.6, 0.1), 2.17, low(2.2, 0.8) + 0.1, 0.79), "#8b9099"));
  const fy = low(-1.9, -2.4);
  P.push(paint(place(cyl(s, 5.4, 0.14, 0.2), -1.9, fy + 2.5, -2.4), WOOD_DARK));
  skullFlag(s, P, -0.85, fy + 4.4, -2.4, 1);

  // a arca, cheia de moedas
  const cy = low(0, 0);
  P.push(paint(place(box(s, 2, 0.95, 1.25), 0, cy + 0.48, 0), WOOD));
  for (const x of [-0.8, 0, 0.8]) P.push(paint(place(box(s, 0.16, 1, 1.32), x, cy + 0.49, 0), GOLD));
  P.push(paint(place(box(s, 0.36, 0.36, 0.12), 0, cy + 0.72, 0.68), GOLD));
  merge("tesouro", P.splice(0), mat).parent = root;
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4, r = 0.18 * Math.sqrt(i);
    P.push(paint(place(cyl(s, 0.07, 0.3, 0.3, 8), Math.cos(a) * r * 0.95, 0.98 + 0.28 * (1 - r), Math.sin(a) * r * 0.55, 1, 1, 1, Math.sin(i) * 0.6, 0, Math.cos(i * 3) * 0.6), i % 4 ? GOLD : "#ffe07a"));
  }
  P.push(paint(place(ico(s, 0.16, 0), 0.35, 1.3, 0.1), "#e23b57"), paint(place(ico(s, 0.16, 0), -0.4, 1.28, 0.12), "#38b26b"), paint(place(ico(s, 0.14, 0), 0, 1.36, -0.12), "#3f7fe0"));
  const gold = merge("moedas", P.splice(0), mat);
  gold.parent = root; gold.position.y = cy;
  const lid = joint(s, root, 0, cy + 0.96, -0.62);
  P.push(paint(place(cyl(s, 2, 1.25, 1.25, 12), 0, 0, 0.62, 1, 1, 0.8, 0, 0, Math.PI / 2), WOOD));
  for (const x of [-0.8, 0, 0.8]) P.push(paint(place(cyl(s, 0.16, 1.32, 1.32, 12), x, 0, 0.62, 1, 1, 0.82, 0, 0, Math.PI / 2), GOLD));
  merge("tampa", P.splice(0), mat).parent = lid;

  // o navio, ancorado a sul da praia
  const ship = joint(s, root, 0.5, -root.position.y, -14.5);
  const hull: [number, number, number][] = [[-4.4, 1.5, 1.5], [-2.2, 2.6, 1.15], [0, 2.9, 1], [2.2, 2.5, 1.1], [4.2, 1.2, 1.5]];
  for (const [x, w, h] of hull) {
    P.push(paint(place(box(s, 2.3, h + 0.8, w), x, h / 2 - 0.1, 0), WOOD_DARK), paint(place(box(s, 2.34, 0.22, w + 0.16), x, h + 0.3, 0), GOLD));
    P.push(paint(place(box(s, 2.3, 0.1, w - 0.3), x, h + 0.4, 0), "#c79a62"));
  }
  P.push(paint(place(box(s, 2.2, 1.3, 2), -4.3, 2.3, 0), WOOD), paint(place(box(s, 2.4, 0.18, 2.2), -4.3, 3, 0), RED));
  P.push(beam(s, v(5, 1.8, 0), v(7.4, 2.9, 0), 0.2, WOOD));
  for (const x of [-1, 0.8]) for (const k of [-1, 1]) P.push(paint(place(cyl(s, 0.7, 0.26, 0.32, 7), x, 0.95, k * 1.5, 1, 1, 1, Math.PI / 2), "#26242a"));
  for (const [x, h, w] of [[-1.6, 8.4, 3.6], [2, 7.4, 3]]) {
    P.push(paint(place(cyl(s, h, 0.2, 0.32), x, h / 2 + 0.8, 0), WOOD));
    // velas enfunadas: três panos em ângulo
    for (const [y, kw] of [[h * 0.5, 1], [h * 0.82, 0.72]]) {
      P.push(paint(place(cyl(s, w * kw + 0.4, 0.14, 0.14), x, y + 1.35, 0, 1, 1, 1, Math.PI / 2), WOOD_DARK));
      for (const k of [-1, 0, 1]) P.push(paint(place(box(s, 0.08, 2 * (kw + 0.15), (w * kw) / 3 + 0.05), x + 0.28 - Math.abs(k) * 0.16, y + 0.25, k * (w * kw) / 3, 1, 1, 1, 0, k * 0.28), k ? "#f0e9d8" : "#e3dac4"));
    }
  }
  skullFlag(s, P, -0.6, 9.6, 0, 0.9);
  merge("navio", P.splice(0), mat).parent = ship;
  let open = 0;
  return {
    look: 1.6,
    solid: (x, z) => inBox(x, z, 0, 0, 2.6, 1.9) || inBox(x, z, 0.5, -14.5, 12, 3.6) || Math.hypot(x + 3.2, z) < 0.9 || Math.hypot(x - 2.9, z + 1.2) < 0.7,
    animate(time, dt, _px, _pz, since) {
      // a arca abre-se quando se descobre
      open += ((since >= 0 ? 1 : 0) - open) * Math.min(1, dt * 2);
      lid.rotation.x = -1.75 * open;
      gold.setEnabled(open > 0.05);
      ship.position.y = -root.position.y + Math.sin(time * 0.9) * 0.12;
      ship.rotation.x = Math.sin(time * 0.7) * 0.04; ship.rotation.z = Math.sin(time * 0.55) * 0.025;
    },
  };
}
