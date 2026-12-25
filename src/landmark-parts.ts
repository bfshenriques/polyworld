// Peças e tipos comuns a todos os marcos (landmarks.ts e island-landmarks.ts).
import * as B from "@babylonjs/core";
import type { BeanStage } from "./beanstalk";
import { box, paint } from "./characters";

export type Ground = (x: number, z: number) => number;
// Para onde a câmara olha, a partir do centro do marco: a que distância fica e de que lado (o ângulo dela)
export interface Gaze { x: number; y: number; z: number; far: number; side: number }
export interface Mountable { which: number; x: number; z: number; heading: number }
// O que cada construtor devolve. As coordenadas são a partir do centro do marco.
export interface Model {
  look: number;                                  // altura para onde a câmara olha quando se descobre
  far?: number;                                  // a que distância fica a câmara nesse momento, para o que não cabe no ecrã
  star?(): { x: number; z: number };             // para onde olha, se o mais importante não estiver no centro
  gaze?(): Gaze | null;                          // o que a câmara deve seguir agora, para o que tem de se ver acontecer (null: nada)
  solid(x: number, z: number, y: number): boolean;   // aqui não se passa ("y": altura de quem passa, a partir do centro do marco)
  // chãos por cima do terreno onde se anda (rampas, escadas, andares): as alturas deles neste ponto. As beiras não se saltam.
  floors?(x: number, z: number): number[];
  hill?: boolean;                                // é um monte: o chão dele vale para todos. Sem isto, os animais ficam cá em baixo
  // os T-Rex: o mais próximo que se pode montar, e o que está emprestado ao jogador (null: nenhum)
  pack?: { nearest(x: number, z: number, reach: number): Mountable | null; lend(which: number | null): void };
  bean?(stage: BeanStage, grow: boolean): void;  // o pé de feijão: em que ponto está, e se é para o ver crescer
  // para o que não está sempre lá, como a Atlântida: já se pode descobrir? E o chão que tem por cima do mar (null onde é água),
  // que passa a contar como terra. "news" é um aviso para o jogador, que só se entrega uma vez
  ready?(): boolean;
  deck?(x: number, z: number): number | null;
  news?(): string | null;
  // "since" são os segundos desde a descoberta (Infinity se já vem de um jogo gravado, -1 se falta descobrir)
  animate?(time: number, dt: number, px: number, pz: number, since: number, py: number): void;
}

export const v = (x: number, y: number, z: number) => new B.Vector3(x, y, z);

// Barrote entre dois pontos
export function beam(s: B.Scene, a: B.Vector3, b: B.Vector3, thick: number, hex: string) {
  const d = b.subtract(a), len = d.length();
  const m = box(s, thick, len, thick);
  m.rotationQuaternion = new B.Quaternion();
  B.Quaternion.FromUnitVectorsToRef(B.Vector3.Up(), d.scale(1 / len), m.rotationQuaternion);
  m.position.copyFrom(a).addInPlace(b).scaleInPlace(0.5);
  return paint(m, hex);
}
// Pele por cima de anéis de pontos (todos com o mesmo número): cada quadrado é uma peça, com a cor que "tone" disser; null deixa um buraco
export function loft(s: B.Scene, rings: B.Vector3[][], tone: (i: number, k: number) => string | null, caps?: string) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const mid = (r: B.Vector3[]) => r.reduce((a, b) => a.add(b), B.Vector3.Zero()).scale(1 / r.length);
  const tri = (a: B.Vector3, b: B.Vector3, c: B.Vector3, from: B.Vector3, hex: string) => {
    const n = B.Vector3.Cross(b.subtract(a), c.subtract(a));
    if (n.lengthSquared() < 1e-9) return;
    n.normalize();
    // virada para fora
    if (B.Vector3.Dot(n, a.add(b).add(c).scale(1 / 3).subtract(from)) < 0) n.scaleInPlace(-1);
    const { r, g, b: blue } = B.Color3.FromHexString(hex);
    for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(r, g, blue, 1); }
  };
  for (let i = 0; i + 1 < rings.length; i++) {
    const lo = rings[i], hi = rings[i + 1], from = mid(lo).add(mid(hi)).scale(0.5);
    for (let k = 0; k < lo.length; k++) {
      const hex = tone(i, k), n = (k + 1) % lo.length;
      if (!hex) continue;
      tri(lo[k], lo[n], hi[n], from, hex); tri(lo[k], hi[n], hi[k], from, hex);
    }
  }
  if (caps) for (const [end, next] of [[rings[0], rings[1]], [rings[rings.length - 1], rings[rings.length - 2]]]) {
    const c = mid(end), from = mid(next);
    for (let k = 0; k < end.length; k++) tri(c, end[k], end[(k + 1) % end.length], from, caps);
  }
  const vd = new B.VertexData();
  vd.positions = pos; vd.normals = nor; vd.colors = col;
  vd.uvs = new Array((pos.length / 3) * 2).fill(0);
  vd.indices = Array.from({ length: pos.length / 3 }, (_, i) => i);
  const m = new B.Mesh("p", s);
  vd.applyToMesh(m);
  return m;
}
// Anel de "n" pontos à volta de "c", nas direções "u" e "w" (horizontal, se não se disser)
export function ring(c: B.Vector3, ru: number, rw: number, n: number, u = v(1, 0, 0), w = v(0, 0, 1)) {
  return Array.from({ length: n }, (_, k) => {
    const a = ((k + 0.5) / n) * Math.PI * 2;
    return c.add(u.scale(Math.cos(a) * ru)).addInPlace(w.scale(Math.sin(a) * rw));
  });
}
// Chão pintado num oval, assente no terreno, para não esconder os pés de quem lá anda
export function floorOval(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground, rx: number, rz: number, tones: string[]) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const colors = tones.map(h => B.Color3.FromHexString(h)), N = 30;
  const reach = (x: number) => rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2));
  for (let i = 0; i < N; i++) {
    const x0 = -rx + (2 * rx * i) / N, x1 = -rx + (2 * rx * (i + 1)) / N, tone = colors[(i * 7) % colors.length];
    for (let j = 0; j < N; j++) {
      const n = pos.length / 3;
      for (const [x, e] of [[x0, j], [x1, j], [x1, j + 1], [x0, j + 1]]) {
        const z = reach(x) * ((2 * e) / N - 1);
        pos.push(x, ground(root.position.x + x, root.position.z + z) - root.position.y + 0.05, z);
        col.push(tone.r, tone.g, tone.b, 1);
      }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  }
  const vd = new B.VertexData();
  vd.positions = pos; vd.indices = idx; vd.colors = col;
  vd.normals = pos.map((_, i) => (i % 3 === 1 ? 1 : 0));
  const m = new B.Mesh("chaoMarco", s);
  vd.applyToMesh(m);
  m.parent = root; m.material = mat; m.isPickable = false;
}
export const joint = (s: B.Scene, parent: B.TransformNode, x: number, y: number, z: number) => {
  const n = new B.TransformNode("junta", s);
  n.parent = parent; n.position.set(x, y, z);
  return n;
};
// Roda devagar para o jogador
export function face(node: B.TransformNode, px: number, pz: number, k: number) {
  const d = Math.atan2(px, pz) - node.rotation.y;
  node.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, k);
}
