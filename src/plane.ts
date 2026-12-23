// O avião: o modelo, o voo (à mão ou sozinho até um destino escolhido no mapa) e a aterragem. E o barco rápido.
import * as B from "@babylonjs/core";
import { turn } from "./animals";
import { box, cyl, merge, paint, place } from "./characters";
import type { World } from "./terrain";

const FLY_SPEED = 120, FLY_FAST = 220;          // km por segundo, a pilotar
const FLY_AUTO = 300;                           // e sozinho, nas viagens longas
const ABOVE = 16;                               // altura a que voa por cima do chão
const LOW = 7, HIGH = 55;                       // a pilotar, o mais baixo e o mais alto que se vai por cima do chão
const TURN = 1.5, CLIMB = 38;                   // a pilotar: radianos e unidades de altura por segundo, com o comando todo
const HIP = 1.07;                               // altura da anca do boneco, para ficar sentado

export interface Destination { x: number; z: number; name: string }
// O comando do piloto, de -1 a 1: x vira para os lados, y sobe e desce
export interface Steer { x: number; y: number; fast: boolean }

export function buildPlane(s: B.Scene) {
  const root = new B.TransformNode("aviao", s);
  const mat = new B.StandardMaterial("aviao", s);
  mat.specularColor = B.Color3.Black();
  const wood = "#b8814a", red = "#d9573b", dark = "#6e4a28", cloth = "#f0e3c4";
  const lying = Math.PI / 2;
  const parts = [
    paint(place(cyl(s, 2.6, 0.95, 1.05, 8), 0, 0, 0.5, 1, 1, 1, lying), red),                    // nariz
    paint(place(cyl(s, 3, 1, 0.35, 8), 0, 0.08, -2.2, 1, 1, 1, lying), red),                     // cauda
    paint(place(cyl(s, 0.4, 1.05, 0.7, 8), 0, 0, 1.95, 1, 1, 1, lying), "#8f979e"),
    paint(place(box(s, 0.72, 0.1, 0.9), 0, 0.47, -0.3), dark),                                   // buraco do piloto
    paint(place(box(s, 0.8, 0.34, 0.06), 0, 0.68, 0.32, 1, 1, 1, -0.4), "#bfe6f5"),              // para-brisas
    paint(place(box(s, 7.4, 0.1, 1.35), 0, -0.32, 0.55), cloth),                                 // asas
    paint(place(box(s, 7.4, 0.1, 1.35), 0, 1.75, 0.7), cloth),
    paint(place(box(s, 2.6, 0.08, 0.8), 0, 0.2, -3.4), cloth),
    paint(place(box(s, 0.08, 1.1, 0.8), 0, 0.7, -3.45), red),
    paint(place(cyl(s, 1.5, 0.12, 0.12), 0, -0.95, 0.9, 1, 1, 1, 0, 0, lying), dark),
  ];
  for (const x of [-1, 1]) {
    for (const z of [0.15, 1.05]) parts.push(paint(place(cyl(s, 2.1, 0.08, 0.08), x * 2.7, 0.7, z), wood));
    parts.push(paint(place(cyl(s, 1.5, 0.08, 0.08), x * 0.5, 1.05, 0.75), wood));
    parts.push(paint(place(box(s, 1.1, 0.12, 1.37), x * 3.2, 1.75, 0.7), red));
    parts.push(paint(place(cyl(s, 0.18, 0.62, 0.62, 10), x * 0.75, -0.95, 0.9, 1, 1, 1, 0, 0, lying), "#3b332f"));
    parts.push(paint(place(cyl(s, 0.8, 0.08, 0.08), x * 0.6, -0.62, 0.9), dark));
  }
  merge("aviaoCorpo", parts, mat).parent = root;
  const prop = merge("helice", [paint(place(box(s, 2.1, 0.2, 0.06), 0, 0, 0), wood), paint(place(cyl(s, 0.3, 0.1, 0.26), 0, 0, 0.05, 1, 1, 1, lying), dark)], mat);
  prop.parent = root; prop.position.z = 2.2;
  root.setEnabled(false);
  return { root, prop };
}

// Barco rápido: toma o lugar da jangada, debaixo do boneco
export function buildBoat(s: B.Scene) {
  const mat = new B.StandardMaterial("barco", s);
  mat.specularColor = B.Color3.Black();
  const white = "#f4efe2", red = "#d9573b", dark = "#6e4a28";
  const parts = [
    paint(place(box(s, 1.9, 0.62, 3), 0, 0, -0.4), white),
    paint(place(cyl(s, 1.9, 0, 1.9, 4), 0, 0, 1.75, 0.71, 1, 0.62 / 1.9 * 1.41, Math.PI / 2, 0, 0), white),
    paint(place(box(s, 2, 0.14, 3.05), 0, 0.34, -0.4), red),
    paint(place(box(s, 1.5, 0.06, 2.4), 0, 0.43, -0.4), dark),
    paint(place(box(s, 1.5, 0.5, 0.08), 0, 0.72, 0.85, 1, 1, 1, -0.45), "#bfe6f5"),
    paint(place(box(s, 0.5, 0.75, 0.45), 0, 0.5, -2.05), "#3b4650"),
  ];
  const boat = merge("barco", parts, mat);
  boat.setEnabled(false);
  return boat;
}

export class Flight {
  active = false;
  dest: Destination | null = null;
  heading = 0; speed = 0;
  from = { x: 0, z: 0 };                        // de onde se levantou voo: é o que fica gravado durante a viagem
  private landing: { x: number; z: number } | null = null;
  arrived = false;                              // chegou sozinho ao destino: a aterragem conta como viagem
  private bank = 0; private pitch = 0; private yaw = 0;
  private alt: number | null = null;            // a altura que o piloto escolheu
  private readonly model: ReturnType<typeof buildPlane>;
  constructor(scene: B.Scene, private readonly world: World, private readonly free: (x: number, z: number) => boolean, public size: number) {
    this.model = buildPlane(scene);
  }
  takeOff(pos: B.Vector3, heading: number, dest: Destination | null) {
    if (!this.active) { this.from = { x: pos.x, z: pos.z }; this.speed = 12; this.heading = heading; this.bank = this.pitch = 0; pos.y += 1; }
    this.active = true; this.landing = null; this.arrived = false;
    this.dest = dest; this.alt = null; this.yaw = 0;
    this.model.root.setEnabled(true);
  }
  // Começa a descer para a terra livre mais próxima. Devolve false se não houver nenhuma perto.
  land(pos: B.Vector3) {
    const spot = this.world.shore(pos.x, pos.z, 60, this.free);
    if (!spot) return false;
    this.landing = spot; this.dest = null;
    return true;
  }
  get descending() { return !!this.landing; }
  stop() { this.active = false; this.landing = null; this.dest = null; this.model.root.setEnabled(false); }

  // Um passo do voo: mexe em "pos". "steer" é null para quem não sabe pilotar: sem destino, o avião fica à espera no ar.
  // Diz quando aterrou, ou quando chegou e não há terra para aterrar.
  step(pos: B.Vector3, steer: Steer | null, dt: number): "landed" | "noland" | null {
    const w = this.world, old = this.heading, oldY = pos.y;
    let want = 0, out: "landed" | "noland" | null = null;
    const ground = (x: number, z: number) => Math.max(0.05, w.heightAt(x, z));
    if (steer && !this.landing && Math.hypot(steer.x, steer.y) > 0.15) this.dest = null;   // quem pega no comando passa a conduzir
    const flying = !this.landing && !this.dest ? steer : null;
    if (!flying) { this.alt = null; this.yaw = 0; }
    if (this.landing) {
      const dx = w.gap(pos.x, this.landing.x), dz = this.landing.z - pos.z, d = Math.hypot(dx, dz);
      const go = Math.min(1, dt * 2.2);
      pos.x += dx * go; pos.z += dz * go;
      if (d > 2) this.heading = turn(this.heading, Math.atan2(dx, dz), dt * 4);
      const y = ground(pos.x, pos.z) + this.size * 1.3 + Math.min(d, 20) * 0.5;
      pos.y += (y - pos.y) * Math.min(1, dt * 2.6);
      this.speed *= Math.max(0, 1 - dt * 2);
      if (d < 0.6 && pos.y - y < 0.4) { pos.x = this.landing.x; pos.z = this.landing.z; this.stop(); return "landed"; }
    } else {
      if (this.dest) {
        const dx = w.gap(pos.x, this.dest.x), dz = this.dest.z - pos.z, d = Math.hypot(dx, dz);
        want = Math.max(14, Math.min(FLY_AUTO, d * 0.7));
        this.heading = turn(this.heading, Math.atan2(dx, dz), dt * (d < 60 ? 6 : 1.8));
        if (d < 6 && w.ready(pos.x, pos.z)) {
          if (this.land(pos)) this.arrived = true;
          else { this.dest = null; out = "noland"; }
        }
      } else if (flying) {
        // sem mexer no comando, segue em frente à mesma altura
        want = flying.fast ? FLY_FAST : FLY_SPEED;
        this.yaw += (flying.x * TURN - this.yaw) * Math.min(1, dt * 5);
        this.heading += this.yaw * dt;
      }
      this.speed += (want - this.speed) * Math.min(1, dt * (want > this.speed ? 0.8 : 1.8));
      const sx = Math.sin(this.heading), sz = Math.cos(this.heading), go = this.speed * dt;
      if (w.inMap(pos.x + sx * go, pos.z + sz * go)) { pos.x += sx * go; pos.z += sz * go; }
      // sobe a tempo de passar por cima das serras que vêm à frente
      let floor = 0;
      for (let i = 0; i <= 8; i++) { const a = (this.speed * 1.6 + 8) * i / 8; floor = Math.max(floor, ground(pos.x + sx * a, pos.z + sz * a)); }
      let y = floor + ABOVE + Math.min(this.speed, 120) * 0.1;
      if (flying) {
        this.alt = Math.max(floor + LOW, Math.min(floor + HIGH, (this.alt ?? Math.max(pos.y, y)) + flying.y * CLIMB * dt));
        y = this.alt;
      }
      pos.y += (y - pos.y) * Math.min(1, dt * (y > pos.y || flying ? 2 : 0.8));
      pos.y = Math.max(pos.y, ground(pos.x, pos.z) + 2);
    }
    const spin = Math.atan2(Math.sin(this.heading - old), Math.cos(this.heading - old)) / Math.max(dt, 0.001);
    this.bank += (Math.max(-0.7, Math.min(0.7, -spin * 0.6)) - this.bank) * Math.min(1, dt * 4);
    // a pilotar, o nariz aponta para onde se sobe ou desce
    const nose = flying ? Math.max(-0.45, Math.min(0.45, (oldY - pos.y) / Math.max(dt, 0.001) / 60)) : 0;
    this.pitch += (nose - this.pitch) * Math.min(1, dt * 5);
    return out;
  }
  // põe o avião no sítio e devolve onde fica o piloto
  draw(pos: B.Vector3, time: number, dt: number) {
    const { root, prop } = this.model;
    root.position.copyFrom(pos);
    root.position.y += Math.sin(time * 1.7) * 0.15;
    root.scaling.setAll(this.size);
    root.rotation.set(this.pitch, this.heading, this.bank);
    prop.rotation.z += dt * (14 + this.speed * 0.2);
    root.computeWorldMatrix(true);
    return { at: B.Vector3.TransformCoordinates(new B.Vector3(0, 0.62 - HIP, -0.35), root.getWorldMatrix()), bank: this.bank, pitch: this.pitch };
  }
}
