// O Colosso de Rodes: Hélio, o deus do Sol, em bronze, com um pé de cada lado da entrada do porto. Os barcos passam-lhe por baixo.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { joint, loft, ring, v, type Ground, type Model } from "./landmark-parts";
import { limb } from "./world-landmarks";

const BRONZE = ["#c98a45", "#bd7f3d", "#d3964f"], DEEP = "#9c6431", GOLD = "#efc04a", GREEN = ["#5fa38f", "#4f917f", "#70b29d"];
const MARBLE = ["#efe9dc", "#e0d8c7", "#d2c9b6"], ROCK = ["#9c958a", "#8a8379", "#aaa397"];
const FOOT = 8.6;                    // distância de cada pé ao meio
const PLINTH = 4.4;                  // raio dos pedestais: entre eles ficam uns 8 de água
const DECK = 5;                      // altura dos pedestais acima da água

export function colossus(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const sea = -root.position.y;      // o nível do mar, a partir do centro
  const low = (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
  const P: B.Mesh[] = [];
  const metal = new B.StandardMaterial("colossoBronze", s);
  metal.backFaceCulling = false; metal.specularColor = new B.Color3(0.42, 0.33, 0.18); metal.specularPower = 28; metal.emissiveColor = new B.Color3(0.09, 0.06, 0.03);
  const shine = new B.StandardMaterial("colossoBrilho", s);
  shine.disableLighting = true; shine.fogEnabled = false; shine.backFaceCulling = false;
  const halo = new B.StandardMaterial("colossoHalo", s);
  halo.disableLighting = true; halo.fogEnabled = false; halo.emissiveColor = new B.Color3(1, 0.72, 0.25); halo.alpha = 0.22;
  const done = (name: string, parent: B.TransformNode, m: B.Material = metal) => { const all = merge(name, P.splice(0), m); all.parent = parent; return all; };

  // ---- pedestais de mármore, sobre rochas ----
  for (const e of [-1, 1]) {
    const x = e * FOOT, bottom = Math.min(low(x, 0), sea) - 1;
    for (const [r, y0, y1, tone] of [[PLINTH + 0.5, bottom, sea + 1.1, 2], [PLINTH, sea + 1.1, sea + 2, 0], [PLINTH - 0.45, sea + 2, sea + 4.2, 1], [PLINTH - 0.1, sea + 4.2, sea + DECK, 0]])
      P.push(paint(place(cyl(s, y1 - y0, r * 2, r * 2, 14), x, (y0 + y1) / 2, 0), MARBLE[tone]));
    for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * Math.PI * 2; P.push(paint(place(box(s, 0.42, 1.9, 0.3), x + Math.cos(a) * 3.95, sea + 3.1, Math.sin(a) * 3.95, 1, 1, 1, 0, -a + Math.PI / 2), MARBLE[0])); }
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + e, r = 5.1 + (i % 3) * 0.35;
      // do lado de dentro não há rochas, para os barcos passarem à vontade
      if (Math.cos(a) * -e > 0.35) continue;
      P.push(paint(place(ico(s, 0.9 + (i % 4) * 0.22), x + Math.cos(a) * r, sea - 0.05, Math.sin(a) * r, 1.2, 0.8, 1, i, i * 2), ROCK[i % 3]));
    }
  }
  // o molhe, para o lado do mar alto, com um farolim na ponta
  for (let i = 0; i < 13; i++) {
    const x = FOOT + 5 + i * 0.95, z = Math.sin(i * 0.22) * -1.5;
    P.push(paint(place(box(s, 1.2, 2.2, 2.6), x, sea - 0.1, z, 1, 1, 1, 0, i * 0.03), MARBLE[i % 3]));
    for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.85), x, sea - 0.1, z + e * 1.7, 1, 0.8, 1, i, i), ROCK[(i + e + 1) % 3]));
  }
  const lx = FOOT + 17.6, lz = -1.4;
  P.push(paint(place(cyl(s, 3.6, 1.5, 2.3, 8), lx, sea + 2.3, lz), MARBLE[0]), paint(place(cyl(s, 0.4, 2.2, 2.2, 8), lx, sea + 4.2, lz), MARBLE[2]), paint(place(cyl(s, 1, 0.1, 1.9, 8), lx, sea + 5.9, lz), GREEN[0]));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; P.push(paint(place(cyl(s, 1.1, 0.18, 0.18, 5), lx + Math.cos(a) * 0.7, sea + 4.9, lz + Math.sin(a) * 0.7), MARBLE[1])); }
  done("colossoPorto", root, mat);

  // ---- o corpo, virado a sul, para o Sol ----
  const all = joint(s, root, 0, sea + DECK, 0);
  all.rotation.y = Math.PI;
  const skin = (i: number, k: number) => BRONZE[(i * 2 + k) % 3];
  for (const e of [-1, 1]) {
    // perna: do tornozelo à anca, com a barriga da perna para trás e o joelho para a frente
    const LEG: [number, number, number, number, number][] = [[1.1, FOOT, -0.4, 1.05, 1.15], [3, 8.05, -0.45, 1.35, 1.5], [5.4, 7.35, -0.6, 1.75, 1.95], [7.8, 6.6, -0.35, 1.5, 1.6], [9.2, 6.15, 0.1, 1.45, 1.6], [11.5, 5.45, 0.05, 1.85, 2], [14.5, 4.5, -0.05, 2.25, 2.4], [18.5, 3.1, -0.1, 2.5, 2.6], [21, 2.3, 0, 2.4, 2.5]];
    P.push(loft(s, LEG.map(([y, x, z, a, b]) => ring(v(e * x, y, z), a, b, 11)), skin, DEEP));
    P.push(paint(place(ico(s, 1.05), e * 6.2, 9.1, 1.05, 1, 1.15, 0.7), BRONZE[2]));
    // grevas e sandálias
    P.push(loft(s, ([[2.3, 8.28, -0.42, 1.36, 1.5], [5.4, 7.36, -0.55, 1.86, 2.06], [7.6, 6.68, -0.3, 1.7, 1.85]] as typeof LEG).map(([y, x, z, a, b]) => ring(v(e * x, y, z), a, b, 11)), (i, k) => ((i + k) % 2 ? GOLD : "#dba93c")));
    P.push(paint(place(box(s, 2.6, 0.4, 5.4), e * FOOT, 0.2, 0.9), GOLD), paint(place(ico(s, 1.3), e * FOOT, 0.95, -0.7, 0.95, 0.85, 1.05), BRONZE[0]));
    P.push(loft(s, [[-0.5, 1.15, 0.95], [1.3, 1.2, 0.62], [2.6, 1.25, 0.4], [3.3, 1.05, 0.26]].map(([z, a, b]) => ring(v(e * FOOT, 0.4 + b, z), a, b, 9, v(1, 0, 0), v(0, 1, 0))), skin, BRONZE[1]));
    for (let i = 0; i < 5; i++) P.push(paint(place(ico(s, 0.29), e * FOOT - 0.92 + i * 0.46, 0.62, 3.35 - Math.abs(i - 1.5 - e * -0.5) * 0.12, 1, 0.9, 1.5), BRONZE[i % 3]));
    for (const z of [0.4, 1.5]) P.push(paint(place(cyl(s, 0.38, 2.5, 2.6, 10), e * FOOT, 1.02 - z * 0.22, z, 1, 1, 0.66, Math.PI / 2 - 0.2), GOLD));
  }
  // saiote de tiras, largo como as pernas pedem
  P.push(loft(s, [[25.2, 3.55, 2.55], [23, 4.3, 3.1], [19.8, 5.5, 3.6], [16.4, 6.7, 4.05]].map(([y, a, b]) => ring(v(0, y, 0), a, b, 26)), (i, k) => (i === 2 ? (k % 2 ? GREEN[0] : GOLD) : k % 2 ? GREEN[1] : GREEN[2])));
  P.push(loft(s, [[26, 3.6, 2.6], [24.7, 3.8, 2.75]].map(([y, a, b]) => ring(v(0, y, 0), a, b, 16)), (_, k) => (k % 2 ? GOLD : "#dba93c")));
  P.push(paint(place(cyl(s, 0.4, 1.7, 2, 12), 0, 25.35, 2.7, 1, 1, 1, Math.PI / 2), GOLD), paint(place(cyl(s, 0.5, 1, 1.2, 8), 0, 25.35, 2.75, 1, 1, 1, Math.PI / 2), "#d9573b"));
  // tronco
  P.push(loft(s, [[25, 3.4, 2.4], [27, 3.2, 2.25], [29.5, 3.75, 2.5], [32.4, 4.7, 2.85], [35, 5.1, 2.75], [36.6, 4.5, 2.3], [37.7, 2.6, 1.8], [38.4, 1.6, 1.5]].map(([y, a, b]) => ring(v(0, y, 0), a, b, 16)), skin));
  for (const e of [-1, 1]) {
    P.push(paint(place(ico(s, 2.15, 2), e * 2.15, 33.6, 2.2, 1.2, 0.72, 0.24, 0, 0, e * 0.12), BRONZE[2]));
    for (let i = 0; i < 3; i++) P.push(paint(place(ico(s, 0.92), e * 0.88, 31 - i * 1.65, 2.05 - i * 0.05, 1, 0.82, 0.5), BRONZE[(i + 1) % 3]));
    P.push(paint(place(ico(s, 1.95), e * 5, 35.3, 0, 1, 0.95, 0.95), BRONZE[2]));
  }
  // manto preso no ombro, a cair pelas costas
  const cape = [[36.9, 4.7, -1.1, 1.8], [33.5, 5.6, -2.3, 1.5], [28, 5.5, -3.1, 1.3], [21, 6, -4, 1.5], [14.5, 6.6, -4.9, 1.8], [11, 6.2, -5.5, 1.7]];
  const M = 13;
  P.push(loft(s, cape.map(([y, w, z, d], i) => Array.from({ length: M * 2 }, (_, k) => {
    // ida pelas dobras de fora e volta por dentro
    const j = k < M ? k : 2 * M - 1 - k, t = (j / (M - 1)) * 2 - 1;
    return v(t * w, y - (i === 5 ? Math.abs(Math.sin(j * 1.6)) * 0.8 : 0), z + t * t * d + (j % 2 ? -0.38 : 0.1) + (k < M ? 0 : 0.25));
  })), (_, k) => GREEN[k % 3]));
  // a faixa do manto, do ombro esquerdo à cintura
  for (let i = 0; i < 7; i++) {
    const at = (n: number) => { const t = n / 7; return v(4.1 - t * 7, 36.4 - t * 9.8, 2.2 + Math.sin(t * Math.PI) * 1.25); };
    limb(s, P, at(i), at(i + 1.05), 0.72, 0.72, GREEN[i % 3], 7);
  }
  P.push(paint(place(cyl(s, 0.6, 1.6, 1.9, 10), 4, 36.3, 1.9, 1, 1, 1, Math.PI / 2 - 0.3), GOLD));
  // braço esquerdo na anca
  limb(s, P, v(5.4, 35.2, 0), v(8.3, 30.6, -0.7), 1.5, 1.15, BRONZE[0], 9);
  P.push(paint(place(ico(s, 1.2), 8.3, 30.5, -0.7), BRONZE[2]));
  limb(s, P, v(8.3, 30.5, -0.7), v(4.7, 26.4, 0.9), 1.15, 0.8, BRONZE[1], 9);
  limb(s, P, v(6.4, 28.35, 0.13), v(5.35, 27.15, 0.6), 1.12, 1.02, GOLD, 9);
  P.push(paint(place(ico(s, 1), 4.3, 26, 1.2, 1.1, 0.8, 1), BRONZE[0]));
  // braço direito levantado, com a tocha
  limb(s, P, v(-5.3, 35.6, 0), v(-8, 40.4, 0.5), 1.5, 1.2, BRONZE[0], 9);
  P.push(paint(place(ico(s, 1.22), -8, 40.5, 0.5), BRONZE[2]));
  limb(s, P, v(-8, 40.5, 0.5), v(-7.1, 46, 1.3), 1.2, 0.8, BRONZE[1], 9);
  limb(s, P, v(-7.65, 42.6, 0.8), v(-7.35, 44.4, 1.07), 1.16, 1, GOLD, 9);
  P.push(paint(place(ico(s, 1.05), -7, 46.7, 1.4), BRONZE[0]));
  for (let i = 0; i < 4; i++) P.push(paint(place(ico(s, 0.42), -6.55 - i * 0.02, 46.15 + i * 0.42, 2.2, 1.5, 0.7, 1), BRONZE[(i + 1) % 3]));
  limb(s, P, v(-7, 44.3, 1.45), v(-7, 49.4, 1.45), 0.42, 0.62, GOLD, 8);
  P.push(paint(place(cyl(s, 1.5, 3.4, 1.4, 10), -7, 50, 1.45), GOLD), paint(place(cyl(s, 0.4, 3.8, 3.8, 10), -7, 50.8, 1.45), GREEN[0]));
  done("colossoCorpo", all);

  // ---- cabeça, com a coroa do Sol ----
  const head = joint(s, all, 0, 38.2, 0.1);
  limb(s, P, v(0, -0.8, -0.1), v(0, 1.6, 0.1), 1.65, 1.45, BRONZE[1], 10);
  P.push(loft(s, [[0.85, 0.9, 0.9, 0.7], [1.5, 1.6, 1.7, 0.45], [2.7, 2.05, 2.15, 0.2], [4, 2.15, 2.25, 0.1], [5.2, 1.9, 2.05, 0], [6, 1.1, 1.3, -0.1]].map(([y, a, b, z]) => ring(v(0, y, z), a, b, 12)), skin, BRONZE[0]));
  P.push(loft(s, [[4.15, 0.24, 0.2, 2.25], [3.1, 0.42, 0.55, 2.35], [2.75, 0.5, 0.3, 2.3]].map(([y, a, b, z]) => ring(v(0, y, z), a, b, 6)), () => BRONZE[2], BRONZE[1]));
  P.push(paint(place(box(s, 1.25, 0.2, 0.4), 0, 2.08, 2.2), DEEP), paint(place(ico(s, 0.45), 0, 1.75, 2.12, 1.3, 0.5, 0.6), BRONZE[2]), paint(place(ico(s, 0.62), 0, 1.1, 1.75, 1.1, 0.7, 0.7), BRONZE[2]));
  for (const e of [-1, 1]) {
    P.push(paint(place(box(s, 1.15, 0.26, 0.5), e * 0.92, 4.28, 2.05, 1, 1, 1, 0, e * 0.25, e * -0.08), DEEP), paint(place(ico(s, 0.45), e * 0.92, 3.75, 1.92, 1.1, 0.65, 0.5), "#6d4524"));
    P.push(paint(place(ico(s, 0.45), e * 2.12, 3.4, 0.1, 0.5, 1.1, 0.8), BRONZE[2]));
  }
  // caracóis
  for (let row = 0; row < 4; row++) for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + row * 0.24, front = Math.sin(a) > 0.35;
    if (front && row < 3) continue;
    P.push(paint(place(ico(s, 0.78 - row * 0.04), Math.cos(a) * 2.12, 1.9 + row * 1.12, Math.sin(a) * 2.15 - 0.1, 1, 1, 1, i, row), (i + row) % 2 ? "#dba93c" : "#c9922f"));
  }
  P.push(paint(place(ico(s, 2), 0, 5.3, -0.25, 1.02, 0.75, 1.05), "#c9922f"));
  P.push(loft(s, [[4.85, 2.5, 2.6], [5.7, 2.62, 2.72]].map(([y, a, b]) => ring(v(0, y, -0.02), a, b, 16)), () => GOLD), loft(s, [[4.85, 2.35, 2.45], [5.7, 2.45, 2.55]].map(([y, a, b]) => ring(v(0, y, -0.02), a, b, 16)), () => "#dba93c"));
  done("colossoCabeca", head);
  // raios, a abrir em leque
  const rays = joint(s, head, 0, 5.2, 0);
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 4) * 1.75 + Math.PI / 2, long = i % 2 ? 2.9 : 4.1, d = v(Math.cos(a), 0.62, Math.sin(a)).normalize();
    const from = v(Math.cos(a) * 2.4, 0.2, Math.sin(a) * 2.5);
    limb(s, P, from, from.add(d.scale(long)), 0.46, 0.03, "#ffffff", 4);
  }
  for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.27), e * 0.9, -1.45, 2.08, 1.1, 0.75, 0.5), "#ffffff"));
  done("colossoRaios", rays, shine);

  // ---- a chama da tocha ----
  const fire = joint(s, all, -7, 51, 1.45);
  const tongues = [["#ff8a2b", 3, 5.4, 0, 0], ["#ffb53a", 2.1, 4.2, 0.5, 0.4], ["#ffe07a", 1.35, 3, -0.35, 0.5]].map(([hex, w, h, x, z], i) => {
    const m = new B.StandardMaterial("colossoChama" + i, s);
    m.disableLighting = true; m.fogEnabled = false; m.emissiveColor = B.Color3.FromHexString(hex as string);
    P.push(loft(s, [[0, 0.7], [0.22, 1], [0.5, 0.72], [0.78, 0.3], [1, 0.02]].map(([k, r]) => ring(v((x as number) + k * k * 0.5, k * (h as number), z as number), (r * (w as number)) / 2, (r * (w as number)) / 2, 7)), () => "#ffffff"));
    return done("colossoChama", fire, m);
  });
  P.push(paint(place(ico(s, 4.2, 2), 0, 2, 0), "#ffffff"));
  const aura = done("colossoHalo", fire, halo);

  // espuma à volta dos pedestais
  const foam = [-1, 1].map(e => {
    const m = B.MeshBuilder.CreateTorus("colossoEspuma", { diameter: 10.6, thickness: 0.2, tessellation: 24 }, s);
    paint(m, "#f4fbfd");
    m.parent = root; m.material = mat; m.isPickable = false; m.position.set(e * FOOT, sea + 0.04, 0); m.scaling.y = 0.4;
    return m;
  });

  let light = 0;
  return {
    look: sea + 27, far: 74,
    solid: (x, z) => Math.hypot(Math.abs(x) - FOOT, z) < PLINTH + 0.9 || (x > FOOT && x < FOOT + 18.8 && Math.abs(z + 0.9) < 2.6),
    animate(time, dt, px, pz, since) {
      // acende-se todo quando é descoberto e sempre que alguém lhe passa por baixo
      const under = Math.abs(px) < 6 && Math.abs(pz) < 5, party = since >= 0 && since < 5;
      light += ((under || party ? 1 : 0) - light) * Math.min(1, dt * 3);
      const k = 0.82 + Math.sin(time * 2.2) * 0.06 + light * 0.18;
      shine.emissiveColor.set(k, k * (0.78 + light * 0.12), k * (0.3 + light * 0.4));
      const grow = 1 + light * 0.45;
      tongues.forEach((m, i) => { m.scaling.set(grow, grow * (1 + Math.sin(time * (9 + i * 2) + i) * 0.14), grow); m.rotation.y = time * (0.5 + i * 0.3); });
      aura.scaling.setAll(grow * (1 + Math.sin(time * 5) * 0.05));
      rays.scaling.setAll(1 + light * 0.12 + Math.sin(time * 2.2) * 0.015);
      // segue os barcos com o olhar
      const near = Math.hypot(px, pz) < 110, want = near ? Math.max(-0.95, Math.min(0.95, Math.atan2(-px, Math.max(-pz, 0.5 + Math.abs(px) * 0.4)))) : 0;
      const down = near ? 0.12 + 0.42 * Math.max(0, 1 - Math.hypot(px, pz) / 45) : 0.05;
      head.rotation.y += (want - head.rotation.y) * Math.min(1, dt * 1.2);
      head.rotation.x += (down - head.rotation.x) * Math.min(1, dt * 1.2);
      foam.forEach((m, i) => { const t = (time * 0.3 + i * 0.5) % 1; m.scaling.x = m.scaling.z = 0.97 + t * 0.2; m.visibility = 1 - t; });
    },
  };
}
