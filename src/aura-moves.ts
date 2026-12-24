// O que o boneco faz no "Ver Aura". Cada movimento diz, para cada instante, onde estão as mãos e como se inclina o corpo;
// os cotovelos dobram-se sozinhos (pose, em characters.ts).
// Para outro truque: uma função em MOVES, e o nome dela no nível, em aura.ts.

type Point = [x: number, y: number, z: number];
export interface Pose {
  hands: [Point, Point];   // a mão do lado -x e a do lado +x. O boneco olha para +z, tem os ombros a 1,84 de altura e 0,46 para cada lado
  lean: number;            // inclina o corpo para o lado
  turn: number;            // roda o corpo
  bob: number;             // sobe e desce
}

const mix = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const flip = ([x, y, z]: Point): Point => [-x, y, z];
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

// Passa de uma figura para a seguinte, em roda. "change" são os segundos que leva a trocar.
type Step = { time: number; at: (t: number) => Pose };
function sequence(steps: Step[], change: number) {
  const total = steps.reduce((sum, s) => sum + s.time, 0);
  return (t: number): Pose => {
    let left = t % total, i = 0;
    while (left >= steps[i].time) left -= steps[i++].time;
    const now = steps[i].at(t);
    const before = t < change ? REST : steps[(i + steps.length - 1) % steps.length].at(t);
    const k = smooth(left / change);
    return {
      hands: [mix(before.hands[0], now.hands[0], k), mix(before.hands[1], now.hands[1], k)],
      lean: before.lean + (now.lean - before.lean) * k, turn: before.turn + (now.turn - before.turn) * k, bob: before.bob + (now.bob - before.bob) * k,
    };
  };
}

const REST: Pose = { hands: [[-0.55, 1.05, 0.05], [0.55, 1.05, 0.05]], lean: 0, turn: 0, bob: 0 };
const BEAT = Math.PI * 2 / 0.9;    // um compasso a cada 0,9 segundos
const bob = (t: number) => -0.03 + Math.cos(t * BEAT) * 0.03;

// Os punhos rodam um à volta do outro, à frente do peito
const roll = (t: number): Pose => {
  const a = t * BEAT * 1.25, r = 0.17;
  const fist = (x: number, p: number): Point => [x + Math.sin(t * BEAT / 2) * 0.06, 1.55 + Math.sin(p) * r, 0.52 + Math.cos(p) * r];
  return { hands: [fist(-0.1, a), fist(0.1, a + Math.PI)], lean: Math.sin(t * BEAT / 2) * 0.07, turn: Math.sin(t * BEAT / 2) * 0.12, bob: bob(t) };
};
// Um braço esticado para o lado a ondular, a outra mão ao peito
const sweep = (side: 1 | -1) => (t: number): Pose => {
  const w = Math.sin(t * BEAT);
  const far: Point = [1.16, 1.86 + w * 0.13, 0.26], chest: Point = [-0.08, 1.5 - w * 0.05, 0.46];
  return { hands: side > 0 ? [chest, far] : [flip(far), flip(chest)], lean: -side * 0.09, turn: side * 0.2, bob: bob(t) };
};
// Os dois braços abertos, com as mãos a subir e a descer à vez
const open = (t: number): Pose => {
  const w = Math.sin(t * BEAT) * 0.2;
  return { hands: [[-0.92, 1.56 + w, 0.48], [0.92, 1.56 - w, 0.48]], lean: Math.sin(t * BEAT) * 0.06, turn: 0, bob: bob(t) };
};

export const MOVES = {
  // a dança da Aura: mãos a rodar, um braço para cada lado, e os dois abertos
  maos: sequence([{ time: 2.7, at: roll }, { time: 1.35, at: sweep(1) }, { time: 1.35, at: sweep(-1) }, { time: 1.8, at: open }], 0.35),
} satisfies Record<string, (t: number) => Pose>;
export type MoveId = keyof typeof MOVES;
