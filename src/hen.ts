// A galinha dos ovos de ouro: o modelo, e a galinha que anda com o jogador depois de ele a trazer do castelo.
import * as B from "@babylonjs/core";
import { turn, type Footing } from "./animals";
import { cyl, ico, merge, paint, place } from "./characters";
import type { Res } from "./crafting";

export const EGG: Record<Res, number> = { madeira: 10, pedra: 10, agua: 10, comida: 10, metal: 10 };   // o que vale cada ovo
export const EGG_EVERY = 120;     // segundos de jogo entre dois ovos
const LOST = 30;                  // a galinha e o ovo que ficarem mais longe do que isto voltam para junto do jogador
const REACH = 1.6;                // distância a que se apanha o ovo

const GOLD = "#f2c230", GOLD_DARK = "#d99a1c", RED = "#d8343c";

function golden(s: B.Scene) {
  const mat = new B.StandardMaterial("galinha", s);
  mat.specularColor = new B.Color3(0.35, 0.3, 0.15);
  mat.emissiveColor = new B.Color3(0.16, 0.12, 0.02);
  return mat;
}

// Com as patas em y = 0, virada para +z. Tem pouco mais de 1 de altura.
export function buildHen(s: B.Scene) {
  const P = [
    paint(place(ico(s, 0.42), 0, 0.55, 0, 0.9, 0.85, 1.15), GOLD),
    paint(place(ico(s, 0.3), 0, 0.72, 0.28, 0.85, 1.1, 0.8), GOLD),
    paint(place(ico(s, 0.2), 0, 1.02, 0.4), GOLD),
    paint(place(cyl(s, 0.2, 0, 0.13, 4), 0, 1, 0.64, 1, 1, 1, Math.PI / 2), "#e8772e"),
    paint(place(ico(s, 0.07, 0), 0, 0.86, 0.6, 1, 1.4, 1), RED),
  ];
  for (const [y, z] of [[1.2, 0.48], [1.25, 0.37], [1.21, 0.26]]) P.push(paint(place(ico(s, 0.075, 0), 0, y, z, 0.7, 1.2, 1), RED));
  for (const x of [-1, 1]) {
    P.push(paint(place(ico(s, 0.035, 0), x * 0.16, 1.07, 0.5), "#1a1412"));
    P.push(paint(place(ico(s, 0.26), x * 0.34, 0.58, -0.05, 0.4, 0.8, 1.25), GOLD_DARK));
    P.push(paint(place(cyl(s, 0.28, 0.06, 0.06, 4), x * 0.14, 0.14, 0.02), "#e8772e"));
    P.push(paint(place(cyl(s, 0.05, 0.06, 0.2, 3), x * 0.14, 0.025, 0.08), "#e8772e"));
  }
  for (const [x, a] of [[-0.13, 0.3], [0, 0], [0.13, -0.3]]) P.push(paint(place(cyl(s, 0.5, 0.2, 0.08, 4), x, 0.88, -0.5, 1, 1, 0.5, -0.6, 0, a), GOLD_DARK));
  return merge("galinha", P, golden(s));
}
export function buildEgg(s: B.Scene, size = 1) {
  const m = merge("ovo", [paint(place(ico(s, 0.3, 2), 0, 0.38, 0, 1, 1.28, 1), "#ffd23a")], golden(s));
  m.scaling.setAll(size);
  return m;
}

export class GoldenHen {
  private readonly hen: B.Mesh;
  private readonly egg: B.Mesh;
  private x = 0; private z = 0; private heading = 0; private walkT = 0; private away = true;
  private laid: { x: number; z: number } | null = null;
  // "left": segundos até ao próximo ovo. Com 0 há um ovo à espera de ser apanhado.
  constructor(scene: B.Scene, private readonly foot: Footing, private left = EGG_EVERY) {
    this.hen = buildHen(scene);
    this.egg = buildEgg(scene);
    this.hen.setEnabled(false); this.egg.setEnabled(false);
  }
  save() { return Math.round(this.left); }
  shift(dx: number) { this.x += dx; if (this.laid) this.laid.x += dx; }

  // "out": o jogador está em terra e no chão. Devolve o que acabou de acontecer.
  update(px: number, pz: number, heading: number, out: boolean, dt: number, time: number): "posto" | "apanhado" | null {
    this.left = Math.max(0, this.left - dt);
    if (this.laid && Math.hypot(px - this.laid.x, pz - this.laid.z) > LOST) this.laid = null;
    if (!out) this.away = true;
    else if (this.away || Math.hypot(px - this.x, pz - this.z) > LOST) this.comeTo(px, pz, heading);
    this.hen.setEnabled(!this.away);
    let news: "posto" | "apanhado" | null = null;
    if (!this.away) {
      this.walk(px, pz, heading, dt, time);
      if (!this.laid && !this.left) { this.laid = this.nest(px, pz); news = "posto"; }
    }
    if (this.laid && news !== "posto" && out && Math.hypot(px - this.laid.x, pz - this.laid.z) < REACH) {
      this.laid = null; this.left = EGG_EVERY; news = "apanhado";
    }
    this.egg.setEnabled(!!this.laid);
    if (this.laid) {
      const { x, z } = this.laid;
      this.egg.position.set(x, this.foot.height(x, z) + 0.12 + Math.abs(Math.sin(time * 2.5)) * 0.18, z);
      this.egg.rotation.y = time;
    }
    return news;
  }
  // põe o ovo a uns passos do jogador, onde se possa ir buscar a pé
  private nest(px: number, pz: number) {
    const from = Math.random() * 8;
    for (let i = 0; i < 8; i++) {
      const a = (from + i) * 0.785, x = px + Math.sin(a) * 4, z = pz + Math.cos(a) * 4;
      if (this.foot.free(px, pz, x, z)) return { x, z };
    }
    return { x: this.x, z: this.z };
  }
  // anda ao lado do jogador, do lado de dentro das paredes
  private walk(px: number, pz: number, heading: number, dt: number, time: number) {
    let tx = px + Math.cos(heading) * 1.5 - Math.sin(heading) * 0.9, tz = pz - Math.sin(heading) * 1.5 - Math.cos(heading) * 0.9;
    if (!this.foot.free(px, pz, tx, tz)) { tx = px - Math.sin(heading) * 0.8; tz = pz - Math.cos(heading) * 0.8; }
    const d = Math.hypot(tx - this.x, tz - this.z), go = d > 0.7;
    if (go) {
      const want = Math.atan2(tx - this.x, tz - this.z), step = Math.min(d, Math.min(45, d * 5) * dt);
      this.x += Math.sin(want) * step; this.z += Math.cos(want) * step;
      this.heading = turn(this.heading, want, dt * 10);
      this.walkT += dt * 16;
    }
    this.hen.position.set(this.x, this.foot.height(this.x, this.z) + (go ? Math.abs(Math.sin(this.walkT)) * 0.14 : 0), this.z);
    // parada, debica o chão de vez em quando
    this.hen.rotation.set(!go && Math.sin(time * 0.9) > 0.55 ? 0.35 + Math.sin(time * 14) * 0.18 : 0, this.heading, go ? Math.sin(this.walkT) * 0.12 : 0);
  }
  private comeTo(px: number, pz: number, heading: number) {
    this.x = px - Math.sin(heading) * 1.2; this.z = pz - Math.cos(heading) * 1.2;
    if (!this.foot.free(px, pz, this.x, this.z)) { this.x = px; this.z = pz; }
    this.heading = heading; this.away = false;
  }
}
