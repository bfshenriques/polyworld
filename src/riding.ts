// Montar: o jogador em cima do seu cavalo, ou do T-Rex que tirou do bando (trex.ts).
// O cavalo, a pé, é do Team ou do Flock; só está aqui enquanto vai montado. O T-Rex está sempre aqui e segue o jogador.
import * as B from "@babylonjs/core";
import { SPECIES, stand, turn, type Animal, type Footing } from "./animals";
import type { Seat } from "./characters";
import { isRex, TameRex } from "./trex";

export type SteedId = "cavalo" | "trex";
// "puxava": o cavalo montado era o que puxa a carroça, e volta a sê-lo quando se desce
export interface RideSave { montado: SteedId | null; puxava: boolean; trex: number | null }

const REX_SPEED = 2.8;           // vezes a velocidade a pé. É mais lento do que o cavalo, mas não abranda nas subidas
const LOST = 38;                 // mais longe do que isto, o T-Rex volta para junto do jogador
const SIDE = { cavalo: 1.3, trex: 2.6 }, AHEAD = { cavalo: 1.2, trex: 2.4 };

export class Riding {
  on: SteedId | null = null;
  last: SteedId = "trex";        // o que o botão propõe, quando há os dois
  horse: Animal | null = null;   // o cavalo montado
  pulled = false;
  private rex: TameRex | null = null;
  private x = 0; private z = 0; private heading = 0; private away = false;   // onde está o T-Rex
  private walkT = 0; private pace = 0;
  // foot: por onde passa um cavalo; rexFoot: por onde passa um T-Rex; hip: altura da anca do jogador
  constructor(private readonly scene: B.Scene, private readonly foot: Footing, private readonly rexFoot: Footing, private hip: number) {}
  setHip(hip: number) { this.hip = hip; }

  save(): RideSave { return { montado: this.on, puxava: this.pulled, trex: this.rex?.which ?? null }; }
  get hasRex() { return !!this.rex; }
  get speed() { return this.on === "trex" ? REX_SPEED : SPECIES.cavalo.ride!; }
  get climbs() { return this.on === "trex"; }
  get name() { return this.on === "trex" ? "o T-Rex" : "o cavalo"; }
  get seat(): Seat { return this.on ?? "banco"; }

  // O T-Rex passa a ser do jogador. "away": aparece ao pé dele logo que haja lugar
  addRex(which: number, x: number, z: number, heading: number, away = false) {
    if (this.rex || !isRex(which)) return false;
    this.rex = new TameRex(this.scene, which);
    this.x = x; this.z = z; this.heading = heading; this.away = away;
    return true;
  }
  dropRex() { this.rex?.dispose(); this.rex = null; if (this.on === "trex") this.on = null; }

  mountHorse(a: Animal, pulled: boolean) {
    a.root.setEnabled(true);
    this.horse = a; this.pulled = pulled; this.on = this.last = "cavalo"; this.pace = 0;
  }
  // Devolve o sítio onde se começa: o do T-Rex, se der para lá chegar, ou o do jogador
  mountRex(px: number, pz: number, heading: number) {
    if (!this.rex) return null;
    const here = !this.away && Math.hypot(this.x - px, this.z - pz) < 16 && this.foot.free(px, pz, this.x, this.z);
    // o jogador pode estar num sítio onde o T-Rex não cabe
    if (!here && ![0, 1, 2, 3].every(i => this.rexFoot.free(px, pz, px + Math.cos(i * 1.571) * 0.8, pz + Math.sin(i * 1.571) * 0.8))) return null;
    this.on = this.last = "trex"; this.away = false;
    this.rex.shout();
    return here ? { x: this.x, z: this.z, heading: this.heading } : { x: px, z: pz, heading };
  }
  // Descer para o lado onde houver lugar. O cavalo, se era ele, é devolvido a quem chamou.
  dismount(px: number, pz: number, heading: number) {
    const on = this.on!, horse = this.horse;
    this.on = null; this.horse = null;
    if (on === "trex") { this.x = px; this.z = pz; this.heading = heading; }
    const to = [1, -1].map(s => ({ x: px + Math.cos(heading) * SIDE[on] * s, z: pz - Math.sin(heading) * SIDE[on] * s }))
      .find(p => this.foot.free(px, pz, p.x, p.z)) ?? { x: px, z: pz };
    return { ...to, horse };
  }
  front(x: number, z: number, heading: number) {
    const d = AHEAD[this.on ?? "cavalo"];
    return { x: x + Math.sin(heading) * d, z: z + Math.cos(heading) * d };
  }
  fits(x0: number, z0: number, x1: number, z1: number) { return (this.on === "trex" ? this.rexFoot : this.foot).free(x0, z0, x1, z1); }
  shift(dx: number) { this.x += dx; }
  leaveBehind() { this.away = true; }

  // "behind": distância a que o T-Rex segue o jogador, atrás dos outros animais; "speed": a que se anda montado.
  // Devolve onde vai sentado o jogador, se for montado.
  update(px: number, pz: number, heading: number, speed: number, behind: number, onLand: boolean, dt: number, time: number) {
    let seat: { at: B.Vector3; pitch: number } | null = null;
    if (this.on === "cavalo" && this.horse) {
      const a = this.horse;
      this.pace += ((speed > 0.3 ? 2 : 0) - this.pace) * Math.min(1, dt * 8);
      this.walkT += dt * 15 * Math.min(1, this.pace);
      stand(a.root, this.foot, px, pz, heading, 0.6);
      a.animate(this.walkT, this.pace, 0, time);
      const { leg, body } = SPECIES.cavalo;
      a.root.computeWorldMatrix(true);
      const back = B.Vector3.TransformCoordinates(new B.Vector3(0, leg + body[1] * 0.95 + Math.abs(Math.sin(this.walkT)) * 0.07 * this.pace, 0), a.root.getWorldMatrix());
      seat = { at: back.addInPlaceFromFloats(0, -this.hip, 0), pitch: a.root.rotation.x };
    }
    const r = this.rex;
    if (!r) return seat;
    if (this.on === "trex") {
      this.x = px; this.z = pz; this.heading = heading;
      this.put(r, speed, dt, time);
      return { at: r.saddle().addInPlaceFromFloats(0, -this.hip, 0), pitch: r.root.rotation.x };
    }
    const d = Math.hypot(px - this.x, pz - this.z);
    if (onLand && (this.away || d > LOST + behind)) this.comeTo(px, pz);
    r.root.setEnabled(!this.away);
    if (this.away) return seat;
    let pace = 0;
    if (onLand && d > behind) {
      this.heading = turn(this.heading, Math.atan2(px - this.x, pz - this.z), dt * 4);
      const v = Math.min(40, (d - behind) * 4 + 1), nx = this.x + Math.sin(this.heading) * v * dt, nz = this.z + Math.cos(this.heading) * v * dt;
      if (this.rexFoot.free(this.x, this.z, nx, nz)) { this.x = nx; this.z = nz; pace = v; }
    }
    this.put(r, pace, dt, time);
    return seat;
  }
  private put(r: TameRex, speed: number, dt: number, time: number) {
    r.root.setEnabled(true);
    stand(r.root, this.rexFoot, this.x, this.z, this.heading, 1.6);
    r.root.rotation.x *= 0.5;    // é pesado: inclina-se menos do que os outros
    r.animate(speed, dt, time);
  }
  private comeTo(px: number, pz: number) {
    for (const far of [6, 4]) for (let i = 0; i < 8; i++) {
      const a = this.heading + i * 0.785, x = px - Math.sin(a) * far, z = pz - Math.cos(a) * far;
      if (!this.rexFoot.free(px, pz, x, z)) continue;
      this.x = x; this.z = z; this.heading = a; this.away = false;
      return;
    }
    this.away = true;
  }
}
