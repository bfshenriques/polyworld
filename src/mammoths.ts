// Os mamutes gigantes da Antártida, no planalto gelado ao pé da estação Vostok. Estão vivos e são mansos.
// A matriarca e dois adultos andam em roda à volta de uns blocos de gelo, com duas crias por dentro, ao lado das mães.
// Passa-se por baixo dos grandes, entre as patas. Quando são descobertos levantam a tromba e chamam.
import * as B from "@babylonjs/core";
import { cyl, ico, merge, paint, place } from "./characters";
import { joint, v, type Ground, type Model } from "./landmark-parts";
import { limb } from "./world-landmarks";

interface Fur { coat: string; dark: string; light: string }
// tamanho, raio da roda, lugar na roda e cores. Com tamanho 1 já têm uns 11 de altura
const HERD: [k: number, r: number, at: number, fur: Fur][] = [
  [1.95, 31, 0, { coat: "#6b4026", dark: "#472818", light: "#8f5a34" }],
  [1.6, 31, 2.15, { coat: "#7d4d2c", dark: "#55321d", light: "#a36c3f" }],
  [1.5, 31, 4.2, { coat: "#5c3a2a", dark: "#3d251b", light: "#7e543c" }],
  [0.55, 17, 0.12, { coat: "#9a6338", dark: "#70452a", light: "#bd8450" }],
  [0.45, 18, 2.2, { coat: "#8d5a3a", dark: "#64402b", light: "#b27c54" }],
];
const TURN = 0.05;                              // velocidade da roda, em radianos por segundo
const BODY = 6.9, HIP = 5.6, STRIDE = 0.27;     // alturas do tronco e da anca, e ângulo da passada
const FEET: [x: number, z: number][] = [[-1.6, 2.7], [1.6, 2.7], [-1.5, -2.7], [1.5, -2.7]];
const IVORY = "#f3e8cb", SNOW = "#f4f8fc", DARK = "#1f1a1c", PINK = "#a9685c";
// presa, a partir da cabeça: desce, abre para fora e volta a subir com as pontas para dentro
const TUSK = [[0.75, -1.1, 1.1], [1.25, -2.5, 2], [1.85, -3.8, 3.4], [2.25, -4.3, 5.1], [2.15, -3.9, 6.7], [1.6, -2.8, 7.8], [0.95, -1.4, 8.1]];
const TUSK_R = [0.52, 0.5, 0.46, 0.4, 0.32, 0.21, 0.05];
const TRUNK_R = [0.92, 0.78, 0.66, 0.56, 0.47, 0.4, 0.34, 0.3];
// blocos de gelo no meio da roda: sítio, altura e largura
const ICE: [x: number, z: number, h: number, w: number][] = [[0, 0, 8.5, 3.4], [2.6, 1.2, 5.4, 2.5], [-2.2, 1.7, 6.2, 2.6], [-1.3, -2.4, 4.4, 2.3], [2.1, -2.1, 3.2, 2], [-4.2, -0.6, 2.4, 1.6]];

const smooth = (from: number, to: number, k: number) => from + (to - from) * Math.min(1, k);
const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// Um mamute virado para +z, com os pés em y = 0
function mammoth(s: B.Scene, root: B.TransformNode, mat: B.Material, { coat, dark, light }: Fur, calf: boolean) {
  const all = joint(s, root, 0, 0, 0), P: B.Mesh[] = [];
  const done = (name: string, parent: B.TransformNode) => { merge(name, P.splice(0), mat).parent = parent; };
  // madeixa de pelo pendurada, com a ponta para baixo; em cima também afunila, para sair do corpo sem fazer degrau
  const lock = (x: number, y: number, z: number, len: number, w: number, hex: string, rx = 0, rz = 0) => {
    const cap = len * 0.55, tip = cyl(s, len, w, 0, 5), top = cyl(s, cap, 0, w, 5);
    top.position.y = (len + cap) / 2;
    P.push(paint(place(B.Mesh.MergeMeshes([tip, top], true)!, x, y - len / 2, z, 1, 1, 1, rx, 0, rz), hex));
  };

  // tronco: bossa alta nos ombros e costas a descer para trás
  const body = joint(s, all, 0, BODY, 0);
  P.push(paint(place(ico(s, 3, 2), 0, 0, 0, 0.95, 1, 1.5), coat));
  P.push(paint(place(ico(s, 2.7, 2), 0, 1.25, 1.9, 0.98, 1.1, 1), coat));
  P.push(paint(place(ico(s, 2.5, 2), 0, 0.1, -2.4, 1, 1.02, 0.95), coat));
  P.push(paint(place(ico(s, 1.7, 2), 0, 3.1, 1.7, 0.95, 0.8, 1.15), dark));
  for (let i = 0; i < 4; i++) P.push(paint(place(ico(s, 1.3), 0, 2.75 - i * 0.28, 0.2 - i * 1.05, 0.95, 0.55, 0.75), i % 2 ? coat : dark));
  // neve nas costas
  for (const [x, y, z, r] of [[0.2, 4.2, 1.9, 0.95], [-0.45, 3.4, 0.4, 0.8], [0.35, 2.85, -1.3, 0.75]]) P.push(paint(place(ico(s, r), x, y, z, 1.15, 0.35, 1.2, 0, r * 7), SNOW));
  // o pelo comprido, em três voltas à roda do corpo
  for (const [y, rx, rz, len, n, off] of [[-1.5, 2.45, 3.95, 2.5, 26, 0], [-0.5, 2.8, 4.35, 2.1, 26, 0.5], [0.7, 2.85, 4.3, 1.8, 24, 0.25]]) {
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * Math.PI * 2, c = Math.cos(a), z = Math.sin(a);
      lock(c * rx, y + (z > 0 ? 0.35 * z : 0), z * rz, len * (0.85 + ((i * 7) % 5) * 0.08), 1.15, [coat, dark, light][(i * 5 + n) % 3], z * 0.12, c * -0.12);
    }
  }
  done("mamuteTronco", body);

  // cabeça: testa alta, orelhas pequenas e as presas enormes
  const head = joint(s, body, 0, 2.3, 4.1);
  P.push(paint(place(ico(s, 1.9, 2), 0, 0.35, 0.4, 0.92, 1.1, 0.95), coat));
  P.push(paint(place(ico(s, 1.25, 2), 0, 1.95, 0.15, 1, 1, 0.95), dark));
  P.push(paint(place(ico(s, 1.15, 2), 0, -0.75, 1.35, 1.05, 1.05, 0.9), coat));
  P.push(paint(place(ico(s, 0.75), 0, -1.75, 0.75, 0.9, 0.6, 1.2), dark));               // queixo
  for (let i = 0; i < 9; i++) lock(Math.sin(i * 2.4) * 0.75, 2.75, 0.3 + Math.cos(i * 2.4) * 0.7, 1.5, 0.7, i % 2 ? dark : light, Math.cos(i * 2.4) * -0.7, Math.sin(i * 2.4) * 0.7);
  P.push(paint(place(ico(s, 0.7), 0, 3, 0.1, 1, 0.35, 1), SNOW));
  for (let i = 0; i < 5; i++) lock((i - 2) * 0.35, -1.7, 0.6, 1.4 - Math.abs(i - 2) * 0.2, 0.55, i % 2 ? light : dark);
  for (const e of [-1, 1]) {
    P.push(paint(place(ico(s, 0.3), e * 1.42, 0.35, 1.5), "#fff6e4"), paint(place(ico(s, 0.19), e * 1.56, 0.34, 1.66), DARK));
    P.push(paint(place(ico(s, 0.45), e * 1.32, 0.78, 1.45, 0.8, 0.45, 1.1, 0, 0, e * -0.3), dark));
    // as crias só têm uns dentinhos
    const size = calf ? 0.35 : 1, at = TUSK.map(([x, y, z]) => v(e * (0.75 + (x - 0.75) * size), -1.1 + (y + 1.1) * size, 1.1 + (z - 1.1) * size));
    for (let i = 0; i + 1 < at.length; i++) limb(s, P, at[i], at[i + 1], TUSK_R[i] * (calf ? 0.5 : 1), TUSK_R[i + 1] * (calf ? 0.5 : 1), IVORY);
    P.push(paint(place(ico(s, 0.72), e * 0.8, -1.15, 1.15, 1, 1, 1), dark));
  }
  done("mamuteCabeca", head);
  const ears = [-1, 1].map(e => {
    const ear = joint(s, head, e * 1.6, 0.8, -0.1);
    P.push(paint(place(ico(s, 0.95), e * 0.5, -0.55, -0.1, 0.75, 1.1, 0.22), dark), paint(place(ico(s, 0.65), e * 0.5, -0.55, 0.06, 0.75, 1.1, 0.22), PINK));
    done("mamuteOrelha", ear);
    return ear;
  });

  // tromba em gomos encadeados
  const trunk: B.TransformNode[] = [];
  for (let i = 0; i + 1 < TRUNK_R.length; i++) {
    const t = i ? joint(s, trunk[i - 1], 0, -1, 0) : joint(s, head, 0, -0.65, 1.95);
    limb(s, P, v(0, 0.1, 0), v(0, -1.05, 0), TRUNK_R[i], TRUNK_R[i + 1], i % 2 ? light : coat);
    P.push(paint(place(ico(s, TRUNK_R[i] * 1.02), 0, 0, 0, 1, 0.5, 1), dark));
    if (i === TRUNK_R.length - 2) P.push(paint(place(ico(s, 0.34), 0, -1.08, 0, 1, 0.45, 1), PINK));
    done("mamuteTromba", t);
    trunk.push(t);
  }

  const legs = FEET.map(([x, z]) => {
    const hip = joint(s, all, x, HIP, z);
    P.push(paint(place(ico(s, 1.4, 2), 0, 0, 0, 0.72, 1.3, 1), coat));
    limb(s, P, v(0, 0, 0), v(0, -2.8, 0), 1.2, 0.95, coat);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; lock(Math.cos(a) * 0.95, -1.3, Math.sin(a) * 0.95, 1.9, 0.85, i % 2 ? dark : light); }
    done("mamuteCoxa", hip);
    const knee = joint(s, hip, 0, -2.7, 0);
    limb(s, P, v(0, 0.1, 0), v(0, -2.9, 0), 0.95, 1.05, dark);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; lock(Math.cos(a) * 0.9, -0.7, Math.sin(a) * 0.9, 1.75, 0.75, i % 2 ? coat : dark); }
    for (const t of [-1, 0, 1]) P.push(paint(place(ico(s, 0.3), t * 0.55, -2.65, 0.98 - Math.abs(t) * 0.2, 1, 0.9, 0.6), "#d9c7a4"));
    done("mamuteCanela", knee);
    return { hip, knee };
  });
  const tail = joint(s, body, 0, 0.9, -4.6);
  limb(s, P, v(0, 0, 0.3), v(0, -2.3, -0.5), 0.4, 0.18, coat);
  for (let i = 0; i < 4; i++) lock(Math.cos(i * 1.57) * 0.12, -2, -0.45 + Math.sin(i * 1.57) * 0.12, 1.4, 0.4, dark);
  done("mamuteCauda", tail);
  return { all, body, head, ears, trunk, legs, tail };
}

// Nuvens de neve onde os pés pousam, e o bafo quente quando chamam. São poucas e usam-se à vez
function clouds(s: B.Scene, root: B.TransformNode) {
  const mat = new B.StandardMaterial("mamuteNeve", s);
  mat.specularColor = B.Color3.Black(); mat.emissiveColor = new B.Color3(0.45, 0.48, 0.52);
  const pool = Array.from({ length: 14 }, () => {
    const parts = [0, 1, 2, 3, 4, 5, 6].map(i => paint(place(ico(s, 0.42 + (i % 3) * 0.1), Math.cos(i * 0.9) * 1.1, (i % 2) * 0.25, Math.sin(i * 0.9) * 1.1), SNOW));
    const m = merge("mamuteNuvem", parts, mat);
    m.parent = root; m.setEnabled(false);
    return { m, t: 1, life: 1, size: 1, rise: 0 };
  });
  let next = 0;
  return {
    puff(at: B.Vector3, size: number, rise: number, life: number) {
      const c = pool[next++ % pool.length];
      Object.assign(c, { t: 0, size, rise, life });
      c.m.position.copyFrom(at);
      c.m.setEnabled(true);
    },
    animate(dt: number) {
      for (const c of pool) {
        if (c.t >= 1) continue;
        c.t += dt / c.life;
        if (c.t >= 1) { c.m.setEnabled(false); continue; }
        c.m.scaling.setAll(c.size * (0.6 + c.t * 0.9));
        c.m.position.y += c.rise * dt;
        c.m.visibility = 0.75 * (1 - c.t);
      }
    },
  };
}

function iceField(s: B.Scene, root: B.TransformNode, mat: B.Material, low: Ground) {
  const P: B.Mesh[] = [], TONES = ["#a9d8ee", "#8cc6e6", "#c6e7f5"];
  ICE.forEach(([x, z, h, w], i) => {
    const y = low(x, z);
    P.push(paint(place(cyl(s, h, w * 0.62, w, 6), x, y + h / 2 - 0.5, z, 1, 1, 0.9, 0, i * 1.3, (i % 2 ? 1 : -1) * 0.07), TONES[i % 3]));
    P.push(paint(place(cyl(s, w * 0.8, 0, w * 0.62, 6), x, y + h - 0.5 + w * 0.38, z, 1, 1, 0.9, 0, i * 1.3, (i % 2 ? 1 : -1) * 0.07), TONES[(i + 2) % 3]));
    P.push(paint(place(ico(s, w * 0.75), x + w * 0.35, y, z + w * 0.3, 1.2, 0.4, 1.1, 0, i), SNOW));
  });
  merge("mamuteGelo", P, mat).parent = root;
}

export function mammothHerd(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
  iceField(s, root, mat, low);
  const snow = clouds(s, root);
  const herd = HERD.map(([k, r, at, fur], i) => {
    const m = mammoth(s, root, mat, fur, k < 1);
    m.all.scaling.setAll(k);
    return { ...m, meshes: m.all.getChildMeshes(), fade: 1, i, k, r, at, x: Math.cos(at) * r, z: Math.sin(at) * r, heading: -at, step: i * 1.3, up: 0, blow: 0, watch: 0, down: [true, true, true, true] };
  });
  type Beast = (typeof herd)[number];
  // de um ponto do mamute (de lado, para a frente) para o terreno
  const spot = (p: Beast, side: number, fwd: number) => {
    const c = Math.cos(p.heading) * p.k, n = Math.sin(p.heading) * p.k;
    return { x: p.x + side * c + fwd * n, z: p.z - side * n + fwd * c };
  };
  const gap = (p: Beast, side: number, fwd: number, x: number, z: number) => { const at = spot(p, side, fwd); return Math.hypot(x - at.x, z - at.z); };
  let ring = 0, go = 1;             // quanto já rodaram, e se andam (1) ou estão parados (0)
  return {
    look: 11,
    far: 58,
    star: () => herd[0],
    // debaixo dos grandes passa-se, entre as patas; as crias são baixas demais para isso
    solid: (x, z) => ICE.some(([ix, iz, , w]) => Math.hypot(x - ix, z - iz) < w * 0.6 + 0.4)
      || herd.some(p => (p.k > 1 ? FEET.some(([fx, fz]) => gap(p, fx, fz, x, z) < 1.1 * p.k + 0.3) : [-2.6, 0, 2.6, 5].some(d => gap(p, 0, d, x, z) < 3 * p.k + 0.3))),
    animate(time, dt, px, pz, since) {
      const party = since >= 0 && since < 5;
      // param para não pisar ninguém
      const close = herd.some(p => [-3, 0, 3, 7].some(d => gap(p, 0, d, px, pz) < 4.5 * p.k + 2));
      go = smooth(go, close || party ? 0 : 1, dt * 2);
      ring += TURN * go * dt;
      for (const p of herd) {
        const a = p.at + ring;
        p.x = Math.cos(a) * p.r; p.z = Math.sin(a) * p.r;
        p.heading = -a;
        const f = spot(p, 0, 2.7), b = spot(p, 0, -2.7), front = low(f.x, f.z), rear = low(b.x, b.z);
        p.all.position.set(p.x, (front + rear) / 2, p.z);
        p.all.rotation.set(-Math.atan2(front - rear, 5.4 * p.k), p.heading, 0);

        // quem passa por baixo leva a câmara atrás: com ela dentro do corpo, o mamute fica quase transparente
        const eye = s.activeCamera?.globalPosition;
        if (eye && p.k > 1) {
          const ex = eye.x - root.position.x - p.x, ez = eye.z - root.position.z - p.z, c = Math.cos(p.heading), n = Math.sin(p.heading);
          const side = (ex * c - ez * n) / p.k, fwd = (ex * n + ez * c) / p.k, up = (eye.y - root.position.y - p.all.position.y) / p.k;
          const fade = smooth(p.fade, Math.abs(side) < 4 && fwd > -6.5 && fwd < 8 && up < 13 ? 0.12 : 1, dt * 8);
          if (Math.abs(fade - p.fade) > 0.001) { p.fade = fade > 0.98 ? 1 : fade; for (const m of p.meshes) m.visibility = p.fade; }
        }

        // a passada acompanha o caminho andado; cada pé que pousa levanta neve
        p.step += (TURN * p.r * go * dt * Math.PI) / 2 / (STRIDE * HIP * p.k);
        p.legs.forEach((l, i) => {
          const w = p.step + [0, Math.PI, Math.PI * 1.25, Math.PI * 0.25][i], lift = Math.max(0, -Math.cos(w)) * go;
          l.hip.rotation.x = Math.sin(w) * STRIDE * go - lift * 0.2;
          l.knee.rotation.x = lift * 0.55;
          const down = Math.cos(w) > 0;
          if (down && !p.down[i] && go > 0.5 && p.k > 1) {
            const at = spot(p, FEET[i][0], FEET[i][1] + STRIDE * HIP);
            snow.puff(v(at.x, low(at.x, at.z) + 0.2, at.z), p.k * 1.1, 0.5, 1.3);
          }
          p.down[i] = down;
        });
        const sway = Math.sin(p.step) * go, breath = Math.sin(time * 1.1 + p.i);
        p.body.position.y = BODY + breath * 0.05 - Math.abs(sway) * 0.1;
        p.body.rotation.z = sway * 0.025;

        // chamam uns a seguir aos outros quando são descobertos, a matriarca primeiro, e depois de vez em quando
        const call = party ? since > 0.4 + p.i * 0.4 && since < 4 + p.i * 0.2 : Math.sin(time * 0.23 + p.i * 1.9) > 0.93;
        p.up = smooth(p.up, call ? 1 : 0, dt * 2.5);
        // quem está perto é olhado de cima, com a tromba a cheirar
        const dir = turnTo(p.heading, Math.atan2(px - p.x, pz - p.z)), near = Math.hypot(px - p.x, pz - p.z) < 14 * p.k && Math.abs(dir) < 1.9;
        p.watch = smooth(p.watch, near ? 1 : 0, dt * 2);
        const aim = Math.max(-0.45, Math.min(0.45, dir)) * p.watch;
        p.head.rotation.y = smooth(p.head.rotation.y, aim + Math.sin(time * 0.4 + p.i * 1.7) * 0.12 * (1 - p.watch), dt * 2);
        p.head.rotation.x = 0.05 + breath * 0.02 + p.watch * 0.12 * (1 - p.up) - p.up * 0.38;
        p.trunk.forEach((t, i) => {
          const rest = i === 0 ? -0.3 : i < 4 ? 0.07 : -0.2, sniff = i === 0 ? -0.65 : i < 4 ? 0.02 : -0.12, high = i === 0 ? -1.5 : i < 4 ? -0.3 : 0.12;
          const low = rest + (sniff - rest) * p.watch;
          t.rotation.x = low + (high - low) * p.up + Math.sin(time * 1.2 + p.i - i * 0.5) * 0.045;
          t.rotation.z = Math.sin(time * 0.8 + p.i * 2 - i * 0.45) * 0.07 * (1 - p.up * 0.6);
        });
        p.ears.forEach((e, i) => { e.rotation.y = (i ? 1 : -1) * (0.25 + Math.sin(time * (p.up > 0.5 ? 9 : 1.6) + p.i) * (0.12 + p.up * 0.25)); });
        p.tail.rotation.set(0.15 + breath * 0.05, 0, Math.sin(time * 1.7 + p.i) * 0.22);
        p.blow -= dt;
        if (p.up > 0.8 && p.blow <= 0) {
          p.blow = 0.55;
          const tip = B.Vector3.TransformCoordinates(v(0, -1.6, 0), p.trunk[p.trunk.length - 1].computeWorldMatrix(true));
          snow.puff(tip.subtract(root.position), p.k * 0.55, 2.2, 1.4);
        }
      }
      snow.animate(dt);
    },
  };
}
