// Vegetação e rochas low poly, espalhadas pelo terreno conforme a região e a altitude.
// Usa "thin instances": cada tipo de árvore é uma só malha desenhada milhares de vezes.
// O mapa está dividido em blocos (chunks) e só existem os que estão perto do jogador: são gerados
// quando ele se aproxima (sempre iguais) e deitados fora quando se afasta.
import * as B from "@babylonjs/core";
import { Region, europeBiome } from "./europe";
import { Island } from "./islands";
import { patches, rng } from "./noise";
import type { Terrain } from "./terrain";

export type Kind = "pinheiro" | "carvalho" | "sobreiro" | "rocha" | "arbusto" | "nascente" | "abeto" | "betula"
  | "palmeira" | "acacia" | "selva" | "cato";
const KINDS: Kind[] = ["pinheiro", "carvalho", "sobreiro", "rocha", "arbusto", "nascente", "abeto", "betula", "palmeira", "acacia", "selva", "cato"];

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
interface Chunk { x: number; z: number; slots: Slot[]; items: Item[]; on: boolean }
interface Slot { mesh: B.Mesh; data: Float32Array; ready: boolean }
export const CHUNK = 16; // células por bloco
const VIEW = 110;      // km: distância a que a vegetação é desenhada
const FORGET = 190;    // km: distância a que um bloco é deitado fora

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
// quanto se aumenta cada árvore em relação ao modelo: largura e altura
const TREE_SIZE: [Kind, number, number][] = [
  ["pinheiro", 1.7, 2.1], ["carvalho", 1.7, 2.3], ["sobreiro", 1.4, 2.7], ["abeto", 1.7, 2.3], ["betula", 1.7, 2.1],
  ["palmeira", 1.6, 1.9], ["acacia", 1.6, 2], ["selva", 1.7, 2.4], ["cato", 1.3, 1.5],
];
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
  const trunk = (h: number, d: number, hex = "#7a5233") => part(M.CreateCylinder("t", { height: h, diameterTop: d * 0.7, diameterBottom: d, tessellation: 5 }, scene), hex, h / 2);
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
    // abeto com neve, para as serras altas e o Ártico
    abeto: B.Mesh.MergeMeshes([
      trunk(0.6, 0.22),
      part(M.CreateCylinder("c1", { height: 1.3, diameterTop: 0, diameterBottom: 1.2, tessellation: 6 }, scene), "#3d6f5c", 1.05),
      part(M.CreateCylinder("c2", { height: 1.1, diameterTop: 0, diameterBottom: 0.95, tessellation: 6 }, scene), "#eef3f4", 1.65),
    ], true)!,
    betula: B.Mesh.MergeMeshes([
      trunk(1.1, 0.17, "#ece7dc"),
      part(M.CreateIcoSphere("copa", { radius: 0.62, subdivisions: 1 }, scene), "#8fb84a", 1.65, 1.35),
    ], true)!,
    palmeira: B.Mesh.MergeMeshes([
      trunk(1.9, 0.2, "#a07a4c"),
      ...Array.from({ length: 7 }, (_, i) => {
        // folhas em leque, a cair para fora
        const a = (i / 7) * Math.PI * 2;
        const f = M.CreateCylinder("folha", { height: 1, diameterTop: 0, diameterBottom: 0.42, tessellation: 4 }, scene);
        f.scaling.z = 0.3;
        f.bakeCurrentTransformIntoVertices();
        f.rotation.set(0, a, i % 2 ? -1.9 : -1.5);
        f.position.set(Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45);
        return part(f, i % 2 ? "#4d9a45" : "#5cab4d", i % 2 ? 1.78 : 1.92);
      }),
    ], true)!,
    acacia: B.Mesh.MergeMeshes([
      trunk(1.3, 0.2, "#7b5a3c"),
      part(M.CreateCylinder("copa", { height: 0.3, diameterTop: 1.5, diameterBottom: 2.1, tessellation: 8 }, scene), "#8a9a3e", 1.4),
      part(M.CreateCylinder("copa2", { height: 0.22, diameterTop: 0.7, diameterBottom: 1.3, tessellation: 7 }, scene), "#99a846", 1.62),
    ], true)!,
    selva: B.Mesh.MergeMeshes([
      trunk(1.7, 0.24, "#8b735a"),
      part(M.CreateIcoSphere("copa", { radius: 0.95, subdivisions: 1 }, scene), "#2f7d3c", 1.9, 0.6),
      part(M.CreateIcoSphere("copa2", { radius: 0.62, subdivisions: 1 }, scene), "#43954a", 2.3, 0.6),
    ], true)!,
    cato: B.Mesh.MergeMeshes([
      part(M.CreateCylinder("tronco", { height: 1.7, diameterTop: 0.34, diameterBottom: 0.38, tessellation: 7 }, scene), "#5b8f4a", 0.85),
      ...[[-1, 0.75], [1, 1]].flatMap(([side, y]) => {
        const arm = M.CreateCylinder("braco", { height: 0.45, diameter: 0.22, tessellation: 6 }, scene);
        arm.rotation.z = Math.PI / 2; arm.position.x = side * 0.32;
        const up = M.CreateCylinder("bracoCima", { height: 0.6, diameter: 0.22, tessellation: 6 }, scene);
        up.position.x = side * 0.5;
        return [part(arm, "#548545", y), part(up, "#65994f", y + 0.25)];
      }),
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
  // As árvores ficam, em média, com o dobro da altura do boneco; alargam menos do que crescem, para se ver por entre elas
  for (const [k, wide, tall] of TREE_SIZE) {
    models[k].scaling.set(wide, tall, wide);
    models[k].bakeCurrentTransformIntoVertices();
  }
  const mat = new B.StandardMaterial("vegMat", scene);
  mat.specularColor = B.Color3.Black();
  for (const k of KINDS) {
    models[k].material = mat;
    models[k].isPickable = false;
  }
  return models;
}

// ---------- Espalhar pelo mapa ----------
// "removedFor" diz o que já foi apanhado num bloco, segundo o jogo gravado
export function buildVegetation(grounds: Terrain[], scene: B.Scene, removedFor: (key: string) => number[]) {
  const models = buildModels(scene);
  for (const k of KINDS) models[k].setEnabled(false); // os modelos só servem de molde
  const live = new Map<string, Chunk>();
  const cleared: [number, number, number, number, boolean][] = [];
  const mat = new B.Matrix(), q = new B.Quaternion(), s = new B.Vector3(), p = new B.Vector3();
  const up = new B.Vector3(), tilt = new B.Quaternion();

  const generate = (t: Terrain, c0: number, r0: number, x: number, z: number): Chunk => {
    const lists = Object.fromEntries(KINDS.map(k => [k, [] as number[]])) as Record<Kind, number[]>;
    const found: { kind: Kind; x: number; z: number; mountain: boolean; idx: number }[] = [];
    // a planta do deserto muda de continente (na Europa fica como estava)
    const dry = t.flora !== "mundo" && !(t instanceof Island) ? undefined : t.latLon(x, z).lon < -30 ? "cato" : "palmeira";
    const rand = rng(r0 * (t.flora === "europa" ? 4096 : t.flora === "mundo" ? 16384 : 1000) + t.wrap(c0));
    const put = (kind: Kind, x: number, z: number, meters: number) => {
      if (!t.isLand(x, z)) return;
      const size = kind === "rocha" ? 0.7 + rand() * 1.6 : kind === "nascente" ? 1 : 0.6 + rand() * 0.5;
      s.set(size, kind === "nascente" ? 1 : size * (0.85 + rand() * 0.35), size);
      B.Quaternion.RotationYawPitchRollToRef(rand() * Math.PI * 2, 0, 0, q);
      if (kind === "nascente") {
        // a água acompanha a encosta, para não ficar metade enterrada
        up.set(t.heightAt(x - 0.7, z) - t.heightAt(x + 0.7, z), 1.4, t.heightAt(x, z - 0.7) - t.heightAt(x, z + 0.7)).normalize();
        B.Quaternion.FromUnitVectorsToRef(B.Vector3.UpReadOnly, up, tilt);
        tilt.multiplyToRef(q, q);
      }
      p.set(x, t.heightAt(x, z) - (kind === "nascente" ? 0.02 : 0.15), z);
      B.Matrix.ComposeToRef(s, q, p, mat);
      found.push({ kind, x, z, mountain: kind === "rocha" && meters > 600, idx: lists[kind].length / 16 });
      lists[kind].push(...mat.asArray());
    };
    for (let r = r0; r < Math.min(r0 + CHUNK, t.h - 1); r++) {
      for (let c = c0; c < Math.min(c0 + CHUNK, t.lastCol); c++) {
        const m = t.m(c, r);
        if (m < 0 || !t.hasCell(c, r)) continue;
        if (t instanceof Region && !t.likePortugal(c, r)) {
          // aqui há planícies muito baixas longe do mar: só as praias ficam sem nada
          if (t.coastal(c, r)) continue;
          const slope = Math.max(Math.abs(t.m(c + 1, r) - m), Math.abs(t.m(c, r + 1) - m)) / 2300;
          const snow = t.snowLine(c, r), zone = t.zone(c, r);
          if (m < snow && zone !== "deserto" && zone !== "gelo") for (const kind of extras(Math.max(m, 35), rand)) put(kind, t.x(c + rand()), t.z(r + rand()), m);
          for (const kind of europeBiome(zone, m, snow, slope, patches(t.wrap(c), r, 7, 11), rand, dry)) put(kind, t.x(c + rand()), t.z(r + rand()), m);
          continue;
        }
        const zone = t instanceof Island ? t.zoneAt(m) : null;
        if (zone) {
          // as células das ilhas são quatro vezes mais pequenas do que as do planeta: só uma parte tem alguma coisa
          if (t.coastal(c, r) || rand() > 0.38) continue;
          const slope = Math.max(Math.abs(t.m(c + 1, r) - m), Math.abs(t.m(c, r + 1) - m)) / 1200;
          if (zone !== "deserto") for (const kind of extras(Math.max(m, 35), rand)) put(kind, t.x(c + rand()), t.z(r + rand()), m);
          for (const kind of europeBiome(zone, m, (t as Island).snow, slope, patches(c, r, 9, 11), rand, dry)) put(kind, t.x(c + rand()), t.z(r + rand()), m);
          continue;
        }
        // à volta das lagoas não há árvores, para se verem ao longe
        if (t instanceof Island && t.nearLake(c, r)) continue;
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
      const mesh = models[k].clone(`${k}_${t.id}${r0}_${t.wrap(c0)}`);
      // Cada bloco precisa da sua própria geometria: as posições das instâncias ficam
      // guardadas na geometria, e clones que a partilham desenhariam todos as mesmas árvores.
      mesh.makeGeometryUnique();
      mesh.setEnabled(false);
      slotOf[k] = { mesh, data: new Float32Array(arr), ready: false };
      slots.push(slotOf[k]);
    }
    const key = `${t.id}${r0}_${t.wrap(c0)}`;
    const items: Item[] = found.map((f, n) => ({
      kind: f.kind, x: f.x, z: f.z, mountain: f.mountain, idx: f.idx, slot: slotOf[f.kind],
      hp: f.kind === "rocha" ? 3 : 3, alive: true, chunk: key, n,
    }));
    for (const n of removedFor(key)) if (items[n]) remove(items[n]);
    for (const [ax, az, bx, bz, water] of cleared) for (const it of items) if ((water || it.kind !== "nascente") && it.x >= ax && it.x <= bx && it.z >= az && it.z <= bz) remove(it);
    return { x, z, slots, items, on: false };
  };
  // Tira uma coisa do mapa (encolhe a instância para tamanho zero)
  const gone = B.Matrix.Scaling(0, 0, 0);
  const remove = (it: Item) => {
    it.alive = false;
    gone.copyToArray(it.slot.data, it.idx * 16);
    if (it.slot.ready) it.slot.mesh.thinInstanceSetMatrixAt(it.idx, gone, true);
  };

  // Mostra os blocos perto do jogador. Os que faltam são gerados um por imagem, a começar pelos mais próximos
  // (com "force", todos de uma vez, para quando se cai num sítio novo).
  const last = new B.Vector3(1e9, 0, 1e9);
  let todo: { key: string; t: Terrain; c0: number; r0: number; x: number; z: number; d: number }[] = [];
  const show = (ch: Chunk, on: boolean) => {
    if (ch.on === on) return;
    ch.on = on;
    for (const it of ch.slots) {
      it.mesh.setEnabled(on);
      if (on && !it.ready) {
        it.mesh.thinInstanceSetBuffer("matrix", it.data, 16, false);
        it.mesh.thinInstanceRefreshBoundingInfo(false);
        it.ready = true;
      }
    }
  };
  const update = (player: B.Vector3, force = false) => {
    if (force || B.Vector3.DistanceSquared(last, player) >= 25) {
      last.copyFrom(player);
      for (const [key, ch] of live) {
        const d = Math.hypot(ch.x - player.x, ch.z - player.z);
        if (d < FORGET) { show(ch, d < VIEW); continue; }
        for (const it of ch.slots) { it.ready = false; it.mesh.dispose(); }
        live.delete(key);
      }
      todo = [];
      for (const t of grounds) t.blocksNear(player.x, player.z, VIEW, CHUNK, (c0, r0, x, z, d) => {
        const key = `${t.id}${r0}_${t.wrap(c0)}`;
        if (!live.has(key) && t.ready(c0, r0, CHUNK)) todo.push({ key, t, c0, r0, x, z, d });
      });
      todo.sort((a, b) => b.d - a.d);
    }
    for (let n = force ? Infinity : 1; n > 0 && todo.length; n--) {
      const b = todo.pop()!;
      const ch = generate(b.t, b.c0, b.r0, b.x, b.z);
      live.set(b.key, ch);
      show(ch, true);
    }
  };

  // chegou mais relevo: volta a ver o que falta
  const recheck = () => { last.x = 1e9; };

  // A coisa mais próxima do jogador (dentro de "reach"), para a apanhar
  const nearest = (x: number, z: number, reach: number): Item | null => {
    let best: Item | null = null, bd = reach;
    for (const ch of live.values()) {
      if (Math.abs(ch.x - x) > 30 || Math.abs(ch.z - z) > 30) continue;
      for (const it of ch.items) {
        if (!it.alive) continue;
        const d = Math.hypot(it.x - x, it.z - z) - (it.kind === "nascente" ? 0.6 : 0);
        if (d < bd) { bd = d; best = it; }
      }
    }
    return best;
  };

  // Pequeno abanão quando se bate numa árvore ou rocha
  const shake = (it: Item, amount: number) => {
    if (!it.slot.ready) return;
    const m = B.Matrix.FromArray(it.slot.data, it.idx * 16);
    const sc = new B.Vector3(), rq = new B.Quaternion(), tr = new B.Vector3();
    m.decompose(sc, rq, tr);
    const tilt = B.Quaternion.RotationYawPitchRoll(0, amount, 0).multiply(rq);
    it.slot.mesh.thinInstanceSetMatrixAt(it.idx, B.Matrix.Compose(sc, tilt, tr), true);
    setTimeout(() => { if (it.alive && it.slot.ready) it.slot.mesh.thinInstanceSetMatrixAt(it.idx, m, true); }, 140);
  };

  // Para gravar: o que já foi apanhado num bloco
  const removedIn = (key: string) => live.get(key)?.items.filter(it => !it.alive).map(it => it.n) ?? removedFor(key);
  // Um sítio onde não pode haver nada (o esconderijo do dragão). Chama-se antes de gerar os blocos.
  // "water" a false deixa ficar as nascentes.
  const clear = (x0: number, z0: number, x1: number, z1: number, water = true) => { cleared.push([x0, z0, x1, z1, water]); };

  // Tudo o que ainda está de pé dentro de um retângulo (para limpar o terreno antes de construir)
  const inside = (x0: number, z0: number, x1: number, z1: number): Item[] => {
    const out: Item[] = [];
    for (const ch of live.values()) {
      if (ch.x < x0 - 30 || ch.x > x1 + 30 || ch.z < z0 - 30 || ch.z > z1 + 30) continue;
      for (const it of ch.items) if (it.alive && it.x >= x0 && it.x <= x1 && it.z >= z0 && it.z <= z1) out.push(it);
    }
    return out;
  };

  return { update, recheck, nearest, remove, shake, removedIn, clear, inside };
}
