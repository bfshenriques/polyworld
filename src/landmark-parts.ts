// Peças e tipos comuns a todos os marcos (landmarks.ts e island-landmarks.ts).
import * as B from "@babylonjs/core";
import type { BeanStage } from "./beanstalk";
import { box, paint } from "./characters";

export type Ground = (x: number, z: number) => number;
export interface Mountable { which: number; x: number; z: number; heading: number }
// O que cada construtor devolve. As coordenadas são a partir do centro do marco.
export interface Model {
  look: number;                                  // altura para onde a câmara olha quando se descobre
  far?: number;                                  // a que distância fica a câmara nesse momento, para o que não cabe no ecrã
  star?(): { x: number; z: number };             // para onde olha, se o mais importante não estiver no centro
  solid(x: number, z: number): boolean;          // aqui não se passa
  // os T-Rex: o mais próximo que se pode montar, e o que está emprestado ao jogador (null: nenhum)
  pack?: { nearest(x: number, z: number, reach: number): Mountable | null; lend(which: number | null): void };
  bean?(stage: BeanStage, grow: boolean): void;  // o pé de feijão: em que ponto está, e se é para o ver crescer
  // para o que não está sempre lá, como a Atlântida: já se pode descobrir? E o chão que tem por cima do mar (null onde é água),
  // que passa a contar como terra. "news" é um aviso para o jogador, que só se entrega uma vez
  ready?(): boolean;
  deck?(x: number, z: number): number | null;
  news?(): string | null;
  // "since" são os segundos desde a descoberta (Infinity se já vem de um jogo gravado, -1 se falta descobrir)
  animate?(time: number, dt: number, px: number, pz: number, since: number): void;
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
