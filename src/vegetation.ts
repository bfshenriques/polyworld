// Vegetação e rochas low poly, espalhadas pelo terreno conforme a região e a altitude.
// Usa "thin instances": cada tipo de árvore é uma só malha desenhada milhares de vezes.
// O mapa está dividido em blocos (chunks) e só se desenham os que estão perto do jogador.
import * as B from "@babylonjs/core";

// O que a vegetação precisa de saber do terreno (a classe Terrain cumpre isto)
export interface Ground {
  w: number; h: number;
  id: string;                                // prefixo dos blocos ("" no continente)
  flora?: "ilha";                            // ilhas: outra mistura de plantas
  m(c: number, r: number): number;           // metros, -1 = mar
  x(c: number): number; z(r: number): number; // grelha -> mundo
  heightAt(x: number, z: number): number;
  isLand(x: number, z: number): boolean;
  latLon(x: number, z: number): { lat: number; lon: number };
}

export type Kind = "pinheiro" | "carvalho" | "sobreiro" | "rocha" | "arbusto" | "nascente";
const KINDS: Kind[] = ["pinheiro", "carvalho", "sobreiro", "rocha", "arbusto", "nascente"];

// Uma coisa no mapa que se pode apanhar (árvore, rocha, arbusto) ou usar (nascente)
export interface Item {
  kind: Kind;
  x: number; z: number;
  hp: number;            // golpes que faltam (árvores e rochas)
  alive: boolean;
  mountain: boolean;     // rocha de serra: tem metal
  slot: Slot; idx: number;
  chunk: string;         // bloco a que pertence ("linha_coluna"), para gravar o que mudou
  n: number;             // posição dentro do bloco (a mesma em cada jogo: a floresta é sempre igual)
}
interface Slot { mesh: B.Mesh; data: Float32Array; ready: boolean }
export const CHUNK = 16; // células por bloco
const VIEW = 110;      // km: distância a que a vegetação é desenhada

// Números pseudo-aleatórios repetíveis: o mesmo mapa dá sempre a mesma floresta
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x: number, y: number, s: number) => rng(x * 73856093 ^ y * 19349663 ^ s * 83492791)();
// "manchas" suaves de 0 a 1, para haver bosques e clareiras
function patches(c: number, r: number, size: number, seed: number) {
  const fx = c / size, fy = r / size, x0 = Math.floor(fx), y0 = Math.floor(fy);
  const tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const a = hash(x0, y0, seed), b = hash(x0 + 1, y0, seed), d = hash(x0, y0 + 1, seed), e = hash(x0 + 1, y0 + 1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (d + (e - d) * sx) * sy;
}

// Quantas árvores por célula (0..2) e de que tipos, conforme a região de Portugal
function biome(lat: number, lon: number, meters: number, steep: number, rand: () => number): Kind[] {
  if (meters < 0) return [];
  if (meters > 1550 || steep > 0.22) return rand() < 0.35 ? ["rocha"] : [];
  if (meters < 35) return [];                       // praias e areais
  let density: number, mix: [Kind, number][];
  if (lat > 40.3) {                                   // Norte: pinhais e carvalhais
    density = 1.4; mix = [["pinheiro", meters > 500 ? 0.7 : 0.45], ["carvalho", 1]];
  } else if (lat > 38.8) {                            // Centro: muito pinhal
    density = 1.1; mix = [["pinheiro", 0.6], ["carvalho", 0.8], ["sobreiro", 1]];
  } else if (lat > 37.35) {                           // Alentejo: montado de sobro e azinho, espaçado
    density = lon < -8.6 ? 0.9 : 0.75; mix = [["sobreiro", 0.8], ["carvalho", 0.92], ["pinheiro", 1]];
  } else {                                            // Algarve
    density = 0.65; mix = [["sobreiro", 0.45], ["pinheiro", 0.75], ["carvalho", 1]];
  }
  if (meters > 1100) density *= 0.5;
  const out: Kind[] = [];
  for (let i = 0; i < 2; i++) {
    if (rand() > density * 0.3) continue;
    const t = rand();
    out.push(mix.find(([, p]) => t <= p)![0]);
  }
  if (meters > 700 && rand() < 0.08) out.push("rocha");
  return out;
}
// Açores: matas de criptoméria (conífera) e loureiros em baixo, pasto a meio, rocha negra no vulcão
function islandBiome(meters: number, rand: () => number): Kind[] {
  if (meters > 1300) return rand() < 0.12 ? ["rocha"] : [];
  const r = rand();
  if (r < 0.1) return ["pinheiro"];
  if (r < 0.17) return ["carvalho"];
  return r < 0.19 ? ["rocha"] : [];
}
// Coisas pequenas que aparecem também nas clareiras: arbustos com bagas, pedras soltas e nascentes
function extras(meters: number, rand: () => number): Kind[] {
  const out: Kind[] = [];
  if (meters < 35) return out;
  if (meters < 1200 && rand() < 0.12) out.push("arbusto");
  if (rand() < 0.03) out.push("rocha");
  if (meters < 900 && rand() < 0.006) out.push("nascente");
  return out;
}

// ---------- Modelos ----------
function part(mesh: B.Mesh, hex: string, y: number, sy = 1) {
  mesh.position.y = y; mesh.scaling.y = sy;
  mesh.bakeCurrentTransformIntoVertices();
  mesh.convertToFlatShadedMesh();
  const c = B.Color3.FromHexString(hex);
  const n = mesh.getTotalVertices();
  const colors = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b, 1], i * 4);
  mesh.setVerticesData(B.VertexBuffer.ColorKind, colors);
  return mesh;
}
function buildModels(scene: B.Scene) {
  const M = B.MeshBuilder;
  const trunk = (h: number, d: number) => part(M.CreateCylinder("t", { height: h, diameterTop: d * 0.7, diameterBottom: d, tessellation: 5 }, scene), "#7a5233", h / 2);
  const models: Record<Kind, B.Mesh> = {
    pinheiro: B.Mesh.MergeMeshes([
      trunk(0.7, 0.22),
      part(M.CreateCylinder("c1", { height: 1.5, diameterTop: 0, diameterBottom: 1.25, tessellation: 6 }, scene), "#2f6b3a", 1.2),
      part(M.CreateCylinder("c2", { height: 1.1, diameterTop: 0, diameterBottom: 0.9, tessellation: 6 }, scene), "#3a7d44", 1.9),
    ], true)!,
    carvalho: B.Mesh.MergeMeshes([
      trunk(0.8, 0.26),
      part(M.CreateIcoSphere("copa", { radius: 0.8, subdivisions: 1 }, scene), "#4f8f3a", 1.35),
    ], true)!,
    sobreiro: B.Mesh.MergeMeshes([
      part(M.CreateCylinder("t", { height: 0.7, diameterTop: 0.2, diameterBottom: 0.3, tessellation: 5 }, scene), "#a0522d", 0.35),
      part(M.CreateIcoSphere("copa", { radius: 0.95, subdivisions: 1 }, scene), "#6b8a3a", 1.0, 0.55),
    ], true)!,
    rocha: part(M.CreateIcoSphere("rocha", { radius: 0.55, subdivisions: 0 }, scene), "#8f877e", 0.15, 0.7),
    arbusto: B.Mesh.MergeMeshes([
      part(M.CreateIcoSphere("mato", { radius: 0.42, subdivisions: 1 }, scene), "#3f7a35", 0.3, 0.75),
      ...[[0.25, 0.42, 0.2], [-0.2, 0.36, 0.26], [0.05, 0.5, -0.25], [-0.28, 0.3, -0.1]].map(([x, y, z]) => {
        const b = M.CreateIcoSphere("baga", { radius: 0.08, subdivisions: 0 }, scene);
        b.position.set(x, 0, z);
        return part(b, "#d8343c", y);
      }),
    ], true)!,
    nascente: B.Mesh.MergeMeshes([
      part(M.CreateCylinder("agua", { height: 0.06, diameter: 1.5, tessellation: 9 }, scene), "#3fa9d6", 0.06),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        const r = M.CreateIcoSphere("pedra", { radius: 0.16, subdivisions: 0 }, scene);
        r.position.set(Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82);
        return part(r, "#9a9288", 0.08, 0.7);
      }),
    ], true)!,
  };
  const mat = new B.StandardMaterial("vegMat", scene);
  mat.specularColor = B.Color3.Black();
  for (const k of KINDS) {
    models[k].material = mat;
    models[k].isPickable = false;
  }
  return models;
}

// ---------- Espalhar pelo mapa ----------
export function buildVegetation(grounds: Ground[], scene: B.Scene) {
  const models = buildModels(scene);
  const chunks: { key: string; center: B.Vector3; slots: Slot[]; items: Item[] }[] = [];
  const byKey = new Map<string, Item[]>();
  const mat = new B.Matrix(), q = new B.Quaternion(), s = new B.Vector3(), p = new B.Vector3();
  let total = 0;

  for (const t of grounds) for (let r0 = 0; r0 < t.h - 1; r0 += CHUNK) {
    for (let c0 = 0; c0 < t.w - 1; c0 += CHUNK) {
      const lists = Object.fromEntries(KINDS.map(k => [k, [] as number[]])) as Record<Kind, number[]>;
      const found: { kind: Kind; x: number; z: number; mountain: boolean; idx: number }[] = [];
      const rand = rng(r0 * 1000 + c0);
      const put = (kind: Kind, x: number, z: number, meters: number) => {
        if (!t.isLand(x, z)) return;
        const size = kind === "rocha" ? 0.7 + rand() * 1.6 : kind === "nascente" ? 1 : 0.6 + rand() * 0.5;
        s.set(size, kind === "nascente" ? 1 : size * (0.85 + rand() * 0.35), size);
        B.Quaternion.RotationYawPitchRollToRef(rand() * Math.PI * 2, 0, 0, q);
        p.set(x, t.heightAt(x, z) - (kind === "nascente" ? 0.02 : 0.05), z);
        B.Matrix.ComposeToRef(s, q, p, mat);
        found.push({ kind, x, z, mountain: kind === "rocha" && meters > 600, idx: lists[kind].length / 16 });
        lists[kind].push(...mat.asArray());
      };
      for (let r = r0; r < Math.min(r0 + CHUNK, t.h - 1); r++) {
        for (let c = c0; c < Math.min(c0 + CHUNK, t.w - 1); c++) {
          const m = t.m(c, r);
          if (m < 0) continue;
          for (const kind of extras(m, rand)) put(kind, t.x(c + rand()), t.z(r + rand()), m);
          if (t.flora === "ilha") {
            for (const kind of islandBiome(m, rand)) put(kind, t.x(c + rand()), t.z(r + rand()), m);
            continue;
          }
          const steep = Math.abs(t.m(c + 1, r) - m) / 2200 + Math.abs(t.m(c, r + 1) - m) / 2500;
          const { lat, lon } = t.latLon(t.x(c), t.z(r));
          // bosques e clareiras: abaixo de 0,42 é quase tudo campo aberto
          const forest = patches(c, r, 7, 11);
          if (forest < 0.42 && rand() < 0.8) continue;
          for (const kind of biome(lat, lon, m, steep, rand)) put(kind, t.x(c + rand()), t.z(r + rand()), m);
        }
      }
      const slots: Slot[] = [];
      const slotOf = {} as Record<Kind, Slot>;
      for (const k of KINDS) {
        const arr = lists[k];
        if (!arr.length) continue;
        const mesh = models[k].clone(`${k}_${t.id}${r0}_${c0}`);
        // Cada bloco precisa da sua própria geometria: as posições das instâncias ficam
        // guardadas na geometria, e clones que a partilham desenhariam todos as mesmas árvores.
        mesh.makeGeometryUnique();
        mesh.setEnabled(false);
        slotOf[k] = { mesh, data: new Float32Array(arr), ready: false };
        slots.push(slotOf[k]);
        total += arr.length / 16;
      }
      const key = `${t.id}${r0}_${c0}`;
      const items: Item[] = found.map((f, n) => ({
        kind: f.kind, x: f.x, z: f.z, mountain: f.mountain, idx: f.idx, slot: slotOf[f.kind],
        hp: f.kind === "rocha" ? 3 : 3, alive: true, chunk: key, n,
      }));
      byKey.set(key, items);
      const cx = t.x(Math.min(c0 + CHUNK / 2, t.w - 1)), cz = t.z(Math.min(r0 + CHUNK / 2, t.h - 1));
      chunks.push({ key, center: new B.Vector3(cx, 0, cz), slots, items });
    }
  }
  for (const k of KINDS) models[k].setEnabled(false); // os modelos só servem de molde

  // Liga só os blocos perto do jogador. As posições das árvores só vão para a placa
  // gráfica na primeira vez que um bloco aparece.
  let last = new B.Vector3(1e9, 0, 1e9);
  const update = (player: B.Vector3, force = false) => {
    if (!force && B.Vector3.DistanceSquared(last, player) < 25) return;
    last = player.clone();
    for (const ch of chunks) {
      const on = Math.hypot(ch.center.x - player.x, ch.center.z - player.z) < VIEW;
      for (const it of ch.slots) {
        if (it.mesh.isEnabled() !== on) it.mesh.setEnabled(on);
        if (on && !it.ready) {
          it.mesh.thinInstanceSetBuffer("matrix", it.data, 16, false);
          it.mesh.thinInstanceRefreshBoundingInfo(false);
          it.ready = true;
        }
      }
    }
  };

  // A coisa mais próxima do jogador (dentro de "reach"), para a apanhar
  const nearest = (x: number, z: number, reach: number): Item | null => {
    let best: Item | null = null, bd = reach;
    for (const ch of chunks) {
      if (Math.abs(ch.center.x - x) > 30 || Math.abs(ch.center.z - z) > 30) continue;
      for (const it of ch.items) {
        if (!it.alive) continue;
        const d = Math.hypot(it.x - x, it.z - z) - (it.kind === "nascente" ? 0.6 : 0);
        if (d < bd) { bd = d; best = it; }
      }
    }
    return best;
  };

  // Tira uma coisa do mapa (encolhe a instância para tamanho zero)
  const gone = B.Matrix.Scaling(0, 0, 0);
  const remove = (it: Item) => {
    it.alive = false;
    gone.copyToArray(it.slot.data, it.idx * 16);
    if (it.slot.ready) it.slot.mesh.thinInstanceSetMatrixAt(it.idx, gone, true);
  };
  // Pequeno abanão quando se bate numa árvore ou rocha
  const shake = (it: Item, amount: number) => {
    if (!it.slot.ready) return;
    const m = B.Matrix.FromArray(it.slot.data, it.idx * 16);
    const sc = new B.Vector3(), rq = new B.Quaternion(), tr = new B.Vector3();
    m.decompose(sc, rq, tr);
    const tilt = B.Quaternion.RotationYawPitchRoll(0, amount, 0).multiply(rq);
    it.slot.mesh.thinInstanceSetMatrixAt(it.idx, B.Matrix.Compose(sc, tilt, tr), true);
    setTimeout(() => { if (it.alive) it.slot.mesh.thinInstanceSetMatrixAt(it.idx, m, true); }, 140);
  };

  // Para gravar: o que já foi apanhado num bloco
  const removedIn = (key: string) => (byKey.get(key) ?? []).filter(it => !it.alive).map(it => it.n);
  // Ao carregar um jogo: volta a tirar do mapa o que já tinha sido apanhado
  const applyRemoved = (key: string, list: number[]) => {
    const items = byKey.get(key);
    if (!items) return;
    for (const n of list) if (items[n]?.alive) remove(items[n]);
  };

  // Tudo o que ainda está de pé dentro de um retângulo (para limpar o terreno antes de construir)
  const inside = (x0: number, z0: number, x1: number, z1: number): Item[] => {
    const out: Item[] = [];
    for (const ch of chunks) {
      if (ch.center.x < x0 - 30 || ch.center.x > x1 + 30 || ch.center.z < z0 - 30 || ch.center.z > z1 + 30) continue;
      for (const it of ch.items) if (it.alive && it.x >= x0 && it.x <= x1 && it.z >= z0 && it.z <= z1) out.push(it);
    }
    return out;
  };

  return { update, total, nearest, remove, shake, removedIn, applyRemoved, inside };
}
