// Açores: a ilha do Pico com o vulcão a fumegar, e um dragão a dormir escondido.
import * as B from "@babylonjs/core";
import type { Placement, Terrain } from "./terrain";

// A ilha tem o relevo real do Pico, mas maior (para haver onde procurar) e muito mais perto do
// continente: a sério são uns 1500 km, aqui a travessia de jangada demora perto de 20 segundos.
const SCALE = 2.5;
const LISBON_COAST = { lat: 38.6, lon: -9.5 };
const CROSSING = 235;      // do Cabo da Roca ao centro da ilha
export const AZORES = {
  // calculado a partir do continente, para a ilha acompanhar se o mapa crescer
  place(mainland: Terrain): Placement {
    const p = mainland.fromLatLon(LISBON_COAST.lat, LISBON_COAST.lon);
    return { id: "acores_", x: p.x - CROSSING, z: p.z, scale: SCALE, flora: "ilha", moved: true };
  },
};

const TOWNS: [string, number, number][] = [
  ["da Madalena", 38.535, -28.527], ["de São Roque", 38.517, -28.32], ["das Lajes", 38.397, -28.253],
  ["da Piedade", 38.425, -28.06], ["de São Mateus", 38.425, -28.45], ["da Prainha", 38.475, -28.2],
];
export function describeAzores(lat: number, lon: number) {
  const km = (a: number, o: number) => Math.hypot((a - lat) * 111.32, (o - lon) * 87.2);
  if (km(38.4678, -28.4) < 4) return "Vulcão do Pico, Açores";
  const best = TOWNS.reduce((a, b) => (km(a[1], a[2]) <= km(b[1], b[2]) ? a : b));
  return `Ilha do Pico, perto ${best[0]}`;
}

// Esconderijos possíveis (latitude, longitude, distância a que se encontra), espalhados pela ilha.
// Os jogos gravam o número do esconderijo: acrescentar só no fim da lista.
export const HIDEOUTS: [number, number, number][] = [
  [38.4678, -28.4, 4.6],  // dentro da cratera: é preciso subir até ao rebordo
  [38.52, -28.47, 7],    // encosta noroeste
  [38.415, -28.39, 7],   // encosta sul
  [38.475, -28.29, 7],   // planalto do meio
  [38.415, -28.235, 7],  // perto das Lajes
  [38.45, -28.13, 7],    // leste
];

// Quente ou frio, conforme a distância ao dragão
export function heat(d: number) {
  if (d < 16) return { id: "ferver", label: "A ferver!" };
  if (d < 32) return { id: "quente", label: "Quente" };
  if (d < 55) return { id: "morno", label: "Morno" };
  return { id: "frio", label: "Frio" };
}

const M = B.MeshBuilder;
function flat(scene: B.Scene, name: string, hex: string, glow = false) {
  const m = new B.StandardMaterial(name, scene);
  const c = B.Color3.FromHexString(hex);
  m.specularColor = B.Color3.Black();
  if (glow) { m.emissiveColor = c; m.disableLighting = true; } else m.diffuseColor = c;
  return m;
}

// Baforadas que sobem, crescem e desaparecem, sempre em ciclo
export function puffs(scene: B.Scene, at: B.Vector3, hex: string, n: number, rise: number, size: number, drift: number) {
  const mat = flat(scene, "fumo", hex);
  mat.emissiveColor = B.Color3.FromHexString(hex).scale(0.45);
  const list = Array.from({ length: n }, () => {
    const p = M.CreateIcoSphere("fumo", { radius: 1, subdivisions: 1 }, scene);
    p.convertToFlatShadedMesh();
    p.material = mat; p.isPickable = false;
    return p;
  });
  return {
    animate(time: number, speed: number) {
      list.forEach((p, i) => {
        const k = (time * speed + i / n) % 1;
        p.position.set(at.x + k * k * drift + Math.sin(i * 2.4) * size * 0.4, at.y + k * rise, at.z + Math.cos(i * 1.7) * size * 0.4);
        p.scaling.setAll(size * (0.35 + k) * Math.min(1, (1 - k) * 4));
      });
    },
    show(on: boolean) { list.forEach(p => p.setEnabled(on)); },
  };
}

// Lava na cratera e a coluna de fumo que se vê do mar
export function buildCrater(scene: B.Scene, t: Terrain) {
  const at = t.fromLatLon(t.f.crater!.lat, t.f.crater!.lon);
  const y = t.heightAt(at.x, at.z);
  const lava = M.CreateCylinder("lava", { height: 0.1, diameter: 6.6, tessellation: 11 }, scene);
  const mat = flat(scene, "lava", "#ff6a1a", true);
  lava.material = mat; lava.isPickable = false;
  lava.position.set(at.x, y + 0.12, at.z);
  const smoke = puffs(scene, new B.Vector3(at.x, y + 1, at.z), "#8d8790", 9, 20, 2.6, 9);
  const cold = B.Color3.FromHexString("#e2470f"), hot = B.Color3.FromHexString("#ff9a2a");
  return {
    animate(time: number) {
      B.Color3.LerpToRef(cold, hot, 0.5 + Math.sin(time * 1.6) * 0.5, mat.emissiveColor);
      smoke.animate(time, 0.07);
    },
  };
}

const ease = (k: number) => k * k * (3 - 2 * k);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

// Dragão low poly, virado para +z. A dormir fica deitado, de asas fechadas; acordado levanta-se.
export function buildDragon(scene: B.Scene, x: number, z: number, groundY: (x: number, z: number) => number, found: boolean) {
  const skin = flat(scene, "dragao", "#b8322c"), belly = flat(scene, "dragaoBarriga", "#eeb45c");
  const horn = flat(scene, "dragaoChifre", "#f3e6c8"), wing = flat(scene, "dragaoAsa", "#7d1f2c");
  const white = flat(scene, "dragaoOlho", "#fff6d8"), dark = flat(scene, "dragaoPupila", "#1e1b2a");
  const fireMats = [flat(scene, "dragaoFogo0", "#ff6a1a", true), flat(scene, "dragaoFogo1", "#ffcf3a", true)];
  wing.backFaceCulling = false;

  // assenta no ponto mais alto debaixo dele, para as patas não ficarem enterradas na encosta
  const y = Math.max(...[[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].map(([dx, dz]) => groundY(x + dx, z + dz)));
  // numa encosta fica em cima de um rochedo, que desce até ao chão do lado de baixo
  const low = Math.min(...Array.from({ length: 12 }, (_, i) => groundY(x + Math.cos(i * 0.52) * 2.4, z + Math.sin(i * 0.52) * 2.4)));
  if (y - low > 0.4) {
    const h = y - low + 0.6;
    const ledge = M.CreateCylinder("rochedo", { height: h, diameterTop: 4.2, diameterBottom: 4.8 + h * 0.6, tessellation: 7 }, scene);
    ledge.convertToFlatShadedMesh();
    ledge.material = flat(scene, "rochedo", "#6b6262"); ledge.isPickable = false;
    ledge.position.set(x, y + 0.03 - h / 2, z);
  }
  const root = new B.TransformNode("dragao", scene);
  root.position.set(x, y, z);
  root.rotation.y = 0.6;
  const node = (parent: B.TransformNode, px: number, py: number, pz: number) => {
    const n = new B.TransformNode("dragaoParte", scene);
    n.parent = parent; n.position.set(px, py, pz);
    return n;
  };
  const add = (m: B.Mesh, parent: B.TransformNode, mat: B.Material, p: [number, number, number], s: [number, number, number] = [1, 1, 1], r: [number, number, number] = [0, 0, 0]) => {
    m.convertToFlatShadedMesh();
    m.parent = parent; m.material = mat; m.isPickable = false;
    m.position.set(...p); m.scaling.set(...s); m.rotation.set(...r);
    return m;
  };
  const ico = (r: number) => M.CreateIcoSphere("p", { radius: r, subdivisions: 1 }, scene);
  const cone = (h: number, d: number, top = 0, tess = 5) => M.CreateCylinder("p", { height: h, diameterTop: top, diameterBottom: d, tessellation: tess }, scene);

  // corpo
  const body = node(root, 0, 0.8, 0);
  add(ico(1), body, skin, [0, 0, 0], [0.95, 0.85, 1.5]);
  add(ico(0.9), body, belly, [0, -0.16, 0.16], [0.82, 0.8, 1.45]);
  for (let i = 0; i < 4; i++) add(cone(0.5, 0.36, 0, 4), body, horn, [0, 0.92 - Math.abs(i - 1.3) * 0.09, 0.75 - i * 0.5], [0.5, 1, 1], [-0.35, 0, 0]);

  // patas
  const legs = [[0.72, 0.8], [-0.72, 0.8], [0.76, -0.75], [-0.76, -0.75]].map(([lx, lz]) => {
    const l = node(root, lx, 0, lz);
    add(cone(1, 0.5, 0.62), l, skin, [0, 0.5, 0]);
    add(ico(0.34), l, skin, [0, 0.12, 0.14], [1, 0.5, 1.3]);
    return l;
  });

  // cauda e pescoço em gomos encadeados
  const chain = (start: B.TransformNode, n: number, len: number, r0: number, r1: number, dir: number) => {
    const out: B.TransformNode[] = [];
    let parent = start;
    for (let i = 0; i < n; i++) {
      const j = node(parent, 0, 0, i ? len * dir : 0);
      add(ico(mix(r0, r1, i / (n - 1))), j, skin, [0, 0, (len * dir) / 2], [1, 1, 1.25]);
      out.push(j); parent = j;
    }
    return out;
  };
  const tail = chain(node(body, 0, -0.1, -1.25), 6, 0.62, 0.55, 0.17, -1);
  add(cone(0.7, 0.7, 0, 4), tail[5], horn, [0, 0, -0.85], [1, 1, 0.35], [-Math.PI / 2, 0, 0]);
  const neck = chain(node(body, 0, 0.2, 1.15), 4, 0.48, 0.52, 0.38, 1);

  // cabeça
  const head = node(neck[3], 0, 0, 0.6);
  add(ico(0.55), head, skin, [0, 0.1, 0.1], [1, 0.85, 1.05]);
  add(ico(0.4), head, skin, [0, 0, 0.62], [0.95, 0.62, 1.15]);
  const jaw = node(head, 0, -0.16, 0.25);
  add(ico(0.34), jaw, belly, [0, -0.06, 0.32], [0.95, 0.35, 1.35]);
  const lids: B.Mesh[] = [];
  for (const s of [-1, 1]) {
    add(cone(0.7, 0.24), head, horn, [s * 0.3, 0.62, -0.25], [1, 1, 1], [-0.6, 0, -s * 0.25]);
    add(ico(0.06), head, dark, [s * 0.14, 0.14, 1.02]);
    add(ico(0.17), head, white, [s * 0.36, 0.3, 0.42]);
    add(ico(0.09), head, dark, [s * 0.4, 0.31, 0.54]);
    lids.push(add(ico(0.2), head, skin, [s * 0.36, 0.3, 0.42]));
  }

  // asas: três dedos e a pele entre eles
  const wings = [-1, 1].map(s => {
    const w = node(body, s * 0.6, 0.55, 0.35);
    const pts = [[0, 0, 0], [1.5, 0.1, 0.75], [3.1, 0, 0.25], [2.7, 0, -0.8], [1.6, 0, -1.25], [0.35, 0, -1.3]];
    const vd = new B.VertexData();
    vd.positions = pts.flatMap(([px, py, pz]) => [px * s, py, pz]);
    vd.indices = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5];
    vd.normals = pts.flatMap(() => [0, 1, 0]);
    const skinMesh = new B.Mesh("asa", scene);
    vd.applyToMesh(skinMesh);
    skinMesh.parent = w; skinMesh.material = wing; skinMesh.isPickable = false;
    for (const [a, b] of [[0, 1], [1, 2], [0, 3], [0, 4]]) {
      const p0 = new B.Vector3(pts[a][0] * s, pts[a][1], pts[a][2]), p1 = new B.Vector3(pts[b][0] * s, pts[b][1], pts[b][2]);
      const bone = M.CreateTube("osso", { path: [p0, p1], radius: 0.07, tessellation: 4 }, scene);
      bone.parent = w; bone.material = skin; bone.isPickable = false;
    }
    return { w, s };
  });

  // fogo que sai da boca durante uns segundos quando acorda
  const fire = node(head, 0, -0.05, 1.05);
  const flames = [0, 1, 2].map(i => add(cone(2.4 - i * 0.6, 0.15, 1 - i * 0.25, 6), fire, fireMats[i ? 1 : 0], [0, 0, 1.2 - i * 0.3], [1, 1, 1], [Math.PI / 2, 0, 0]));
  fire.setEnabled(false);

  const snore = puffs(scene, new B.Vector3(x + Math.sin(0.6) * 3, y + 0.9, z + Math.cos(0.6) * 3), "#d9d4dc", 3, 3.2, 0.42, 0.6);

  let awake = found, k = found ? 1 : 0, since = found ? 99 : 0;
  snore.show(!awake);
  const RADIUS = 2.1;
  return {
    get awake() { return awake; },
    get waking() { return awake && since < 5; },  // os segundos da festa: levanta-se e cospe fogo
    center: new B.Vector3(x, y + 1.6, z),
    wake() { awake = true; since = 0; snore.show(false); },
    // o dragão não se atravessa, mas deixa sempre sair quem estiver em cima dele
    blocks(x0: number, z0: number, x1: number, z1: number) {
      const d1 = Math.hypot(x1 - x, z1 - z);
      return d1 < RADIUS && d1 < Math.hypot(x0 - x, z0 - z);
    },
    animate(time: number, dt: number, px: number, pz: number) {
      if (Math.hypot(px - x, pz - z) > 150) return;
      since += dt;
      k = Math.min(1, awake ? k + dt / 1.4 : 0);
      const e = ease(k), breath = Math.sin(time * (awake ? 2.4 : 1.3));
      if (awake) {
        // vira-se para o jogador
        let d = Math.atan2(px - x, pz - z) - root.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        root.rotation.y += d * Math.min(1, dt * 2.5);
      } else snore.animate(time, 0.22);
      const breathing = awake && since > 1.4 && since < 4.2;
      body.position.y = mix(0.62, 1.35, e) + breath * 0.04;
      legs.forEach(l => (l.scaling.y = mix(0.35, 1.05, e)));
      neck.forEach((n, i) => {
        n.rotation.x = mix(i === 0 ? 0.25 : 0.02, i === 0 ? -0.95 : i === 3 ? 0.5 : -0.1, e);
        n.rotation.y = mix(0.32, 0, e);
      });
      head.rotation.x = mix(-0.1, 0.5, e) + breath * 0.03;
      jaw.rotation.x = breathing ? 0.55 : mix(0, 0.12, e);
      tail.forEach((n, i) => {
        n.rotation.x = mix(i === 0 ? -0.2 : 0, i === 0 ? -0.35 : 0.06, e);
        n.rotation.y = mix(-0.42, Math.sin(time * 1.8 - i * 0.6) * 0.18, e);
      });
      const flap = since < 5 ? Math.sin(time * 9) * 0.55 : Math.sin(time * 1.6) * 0.1;
      for (const { w, s } of wings) {
        w.rotation.z = s * mix(-0.75, 0.5 + flap, e);
        w.rotation.y = s * mix(1.15, 0.1, e);
      }
      lids.forEach(l => l.setEnabled(e < 0.5 || Math.sin(time * 0.9) > 0.995));
      fire.setEnabled(breathing);
      if (breathing) flames.forEach((f, i) => f.scaling.set(1, 0.85 + Math.sin(time * 23 + i * 2) * 0.15, 1));
    },
  };
}
