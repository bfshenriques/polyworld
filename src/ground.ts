// O chão: malha low poly do relevo, aos blocos. Só existem os blocos à volta do jogador;
// o nevoeiro tapa o resto, por isso não se nota onde o terreno acaba.
import * as B from "@babylonjs/core";
import { Region, ZONE_COLORS, type Zone } from "./europe";
import { Island } from "./islands";
import { EXAG, type Terrain } from "./terrain";

const BLOCK = 32;     // células por bloco
const VIEW = 330;     // distância a que se fazem os blocos
const FORGET = 420;   // distância a que se deitam fora

// Cores por altitude (metros): areia, prados, floresta, mato, rocha, neve
const hex = B.Color3.FromHexString;
export const SEA_FLOOR = hex("#2f7f8c");
const SAND = hex("#e9d59b"), SHINGLE = hex("#b5ab98"), STONE = hex("#9c9086"), SNOW = hex("#f4f3ee");
type Bands = [number, B.Color3][];
const BANDS: Bands = [
  [-1, SEA_FLOOR], [45, SAND], [260, hex("#9cc55f")], [700, hex("#6fa54f")],
  [1100, hex("#8d8a55")], [1550, STONE], [99999, SNOW],
];
// Na ilha: pasto muito verde e, no alto do vulcão, lava antiga escura em vez de neve
const ISLAND_BANDS: Bands = [
  [-1, SEA_FLOOR], [40, hex("#6b6262")], [420, hex("#7fc04f")], [850, hex("#5f9f48")],
  [1250, hex("#77754f")], [1750, hex("#66595a")], [99999, hex("#4b4148")],
];
const LAKE = hex("#4fa8c6"), LAKE_BLUE = hex("#2f74c0"), LAKE_GREEN = hex("#3f9a63");
const ROCK = hex("#9a8e80");
const ROCK_DARK = hex("#7d7268");
const ZONES = Object.fromEntries(Object.entries(ZONE_COLORS).map(([z, cs]) => [z, cs.map(c => hex(c))])) as Record<Zone, B.Color3[]>;

const band = (meters: number, bands: Bands) => (bands.find(([max]) => meters <= max) ?? bands[bands.length - 1])[1];

function europeColor(zone: Zone, avg: number, beach: boolean, snow: number) {
  if (zone === "gelo") return SNOW;
  if (beach && avg < 60) return zone === "artico" || zone === "boreal" ? SHINGLE : SAND;
  if (avg > snow) return SNOW;
  if (avg > snow * 0.8) return STONE;
  const [low, mid, high] = ZONES[zone];
  return avg < 260 ? low : avg < 700 ? mid : high;
}

// Cada triângulo tem os seus vértices e uma só cor (facetas nítidas). Devolve null se for tudo mar.
function buildBlock(t: Terrain, c0: number, r0: number, scene: B.Scene, mat: B.Material) {
  const c1 = Math.min(c0 + BLOCK, t.lastCol), r1 = Math.min(r0 + BLOCK, t.h - 1);
  const cells: [number, number][] = [];
  let land = false;
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
    if (!t.hasCell(c, r)) continue;
    const dry = t.m(c, r) >= 0 || t.m(c + 1, r) >= 0 || t.m(c, r + 1) >= 0 || t.m(c + 1, r + 1) >= 0;
    // à volta das ilhas o fundo do mar é só um, para não se ver o retângulo da grelha
    if (dry || t.flora !== "ilha") cells.push([c, r]);
    land ||= dry;
  }
  if (!land) return null;
  const tris = cells.length * 2;
  const pos = new Float32Array(tris * 9), col = new Float32Array(tris * 12);
  let p = 0, k = 0;
  const face = (n: number, zone: Zone | null, snow: number, pts: [number, number][]) => {
    const a = p;
    for (const [i, j] of pts) { pos[p++] = t.x(i); pos[p++] = t.y(t.m(i, j)); pos[p++] = t.z(j); }
    const ms = pts.map(([i, j]) => t.m(i, j));
    const sea = ms.every(v => v < 0), lake = pts.every(([i, j]) => t.isLake(i, j));
    const avg = sea ? -1 : Math.max(...ms.filter(v => v >= 0)) * 0.6 + (ms.reduce((s, b) => s + Math.max(b, 0), 0) / 3) * 0.4;
    const jitter = Math.abs((Math.sin(n * 12.9898) * 43758.5453) % 1);
    // inclinação da faceta: encostas íngremes ficam em rocha, como nas serras a sério
    const ux = pos[a + 3] - pos[a], uy = pos[a + 4] - pos[a + 1], uz = pos[a + 5] - pos[a + 2];
    const vx = pos[a + 6] - pos[a], vy = pos[a + 7] - pos[a + 1], vz = pos[a + 8] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    // (medida com o relevo a 6x, para que aumentar a altura não transforme os montes todos em rocha)
    const flatness = Math.abs(ny) / (Math.hypot(nx * 6 / EXAG, ny, nz * 6 / EXAG) || 1);
    let base: B.Color3;
    if (sea) base = SEA_FLOOR;
    else if (lake) base = t instanceof Island ? (t.lakeGreen(...pts[0]) ? LAKE_GREEN : LAKE_BLUE) : LAKE;
    else if (zone) base = europeColor(zone, avg, ms.some(v => v < 0), snow);
    else base = band(avg, t.flora === "ilha" ? ISLAND_BANDS : BANDS);
    let cc = base.scale(lake ? 0.98 + jitter * 0.04 : 0.93 + jitter * 0.14);
    // (as ilhas são mais íngremes, e só as falésias ficam em rocha)
    const isle = t.flora === "ilha", steep = isle ? 0.5 : 0.9;
    if (!sea && !lake && zone !== "gelo" && (zone || !isle) && avg > 220 && avg < snow && flatness < steep) {
      cc = (flatness < steep - 0.12 ? ROCK_DARK : ROCK).scale(0.94 + jitter * 0.12);
    }
    for (let i = 0; i < 3; i++) { col[k++] = cc.r; col[k++] = cc.g; col[k++] = cc.b; col[k++] = 1; }
  };
  for (const [c, r] of cells) {
    // mesma divisão que Terrain.heightAt
    const n = (r * (t.w - 1) + c) * 2;
    const zone = t instanceof Island ? t.zoneAt(t.m(c, r)) : t instanceof Region && !t.likePortugal(c, r) ? t.zone(c, r) : null;
    const snow = t instanceof Island ? t.snow : zone ? (t as Region).snowLine(c, r) : 1550;
    face(n, zone, snow, [[c, r], [c + 1, r], [c, r + 1]]);
    face(n + 1, zone, snow, [[c + 1, r + 1], [c, r + 1], [c + 1, r]]);
  }
  const idx = new Uint32Array(tris * 3).map((_, i) => i);
  const normals = new Float32Array(pos.length);
  B.VertexData.ComputeNormals(pos, idx, normals);
  const vd = new B.VertexData();
  vd.positions = pos; vd.indices = idx; vd.normals = normals; vd.colors = col;
  const mesh = new B.Mesh(`terreno_${t.id}${r0}_${t.wrap(c0)}`, scene);
  vd.applyToMesh(mesh);
  mesh.material = mat;
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  return mesh;
}

export function buildGround(grounds: Terrain[], scene: B.Scene) {
  const mat = new B.StandardMaterial("terrenoMat", scene);
  mat.specularColor = B.Color3.Black();
  const live = new Map<string, { mesh: B.Mesh | null; x: number; z: number }>();
  const last = new B.Vector3(1e9, 0, 1e9);
  let todo: { key: string; t: Terrain; c0: number; r0: number; x: number; z: number; d: number }[] = [];

  const plan = (x: number, z: number) => {
    for (const [key, b] of live) {
      if (Math.hypot(b.x - x, b.z - z) < FORGET) continue;
      b.mesh?.dispose();
      live.delete(key);
    }
    todo = [];
    for (const t of grounds) t.blocksNear(x, z, VIEW, BLOCK, (c0, r0, bx, bz, d) => {
      const key = `${t.id}${r0}_${t.wrap(c0)}`;
      if (!live.has(key) && t.ready(c0, r0, BLOCK)) todo.push({ key, t, c0, r0, x: bx, z: bz, d });
    });
    todo.sort((a, b) => b.d - a.d); // os mais próximos ficam no fim, de onde se tiram
  };
  // Chamado em cada imagem: faz "count" blocos de cada vez, para não haver soluços. Com "force" faz todos.
  const update = (at: B.Vector3, force = false, count = 1) => {
    if (force || Math.hypot(at.x - last.x, at.z - last.z) > 12) { last.copyFrom(at); plan(at.x, at.z); }
    let n = force ? Infinity : count;
    while (n > 0 && todo.length) {
      const b = todo.pop()!;
      const mesh = buildBlock(b.t, b.c0, b.r0, scene, mat);
      live.set(b.key, { mesh, x: b.x, z: b.z });
      if (mesh) n--;
    }
  };
  // chegou mais relevo: volta a ver o que falta
  const recheck = () => { last.x = 1e9; };
  return { update, recheck };
}
