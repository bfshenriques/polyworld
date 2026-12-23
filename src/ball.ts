// Futebol: a bola que aparece ao pé do jogador enquanto o botão "Futebol" está ligado.
// Ao correr contra ela dá-se um toque; com o botão de ação dá-se um chuto a sério.
import * as B from "@babylonjs/core";
import { ico, paint } from "./characters";

const R = 0.34;              // raio. Maior do que a sério, para se ver ao longe
export const WALL_GAP = R + 0.13;   // folga até ao meio de uma parede
const GRAVITY = 22;
const BOUNCE = 0.55;         // quanto salta no chão
const WALL_BOUNCE = 0.6;     // e nas paredes, nas árvores e nos marcos
const GRASS = 10;            // travagem da relva: numa encosta suave, a bola fica quieta
const TOUCH = 0.8;           // a esta distância do boneco, a bola leva um toque
export const KICK_REACH = 2.6;
const KICK = 15, KICK_UP = 7;
const LOST = 45;             // mais longe do que isto, a bola volta para junto do jogador
const WET = 1.5;             // segundos dentro de água até voltar

export interface Pitch {
  height: (x: number, z: number) => number;
  isLand: (x: number, z: number) => boolean;
  free: (x0: number, z0: number, x1: number, z1: number) => boolean;   // paredes, marcos…
  trunk: (x: number, z: number) => { x: number; z: number; r: number } | null;   // a árvore ou rocha mais próxima
}

function buildBall(scene: B.Scene) {
  // os doze gomos pretos ficam à volta dos cantos de um icosaedro
  const base = ico(scene, 1, 1), at = base.getVerticesData(B.VertexBuffer.PositionKind)!;
  base.dispose();
  const mesh = ico(scene, R, 3);
  paint(mesh, "#fdfaf2");
  const p = mesh.getVerticesData(B.VertexBuffer.PositionKind)!, c = mesh.getVerticesData(B.VertexBuffer.ColorKind)!;
  for (let i = 0; i < p.length / 3; i += 3) {   // um triângulo de cada vez
    const m = new B.Vector3(p[i * 3] + p[i * 3 + 3] + p[i * 3 + 6], p[i * 3 + 1] + p[i * 3 + 4] + p[i * 3 + 7], p[i * 3 + 2] + p[i * 3 + 5] + p[i * 3 + 8]).normalize();
    let near = -1;
    for (let k = 0; k < at.length; k += 3) near = Math.max(near, (m.x * at[k] + m.y * at[k + 1] + m.z * at[k + 2]) / Math.hypot(at[k], at[k + 1], at[k + 2]));
    if (near > 0.955) for (let v = i; v < i + 3; v++) for (const [k, tone] of [0.13, 0.12, 0.17].entries()) c[v * 4 + k] = tone;
  }
  mesh.setVerticesData(B.VertexBuffer.ColorKind, c);
  const mat = new B.StandardMaterial("bolaMat", scene);
  mat.specularColor = B.Color3.Black();
  mat.emissiveColor = new B.Color3(0.12, 0.12, 0.12);
  mesh.name = "bola"; mesh.material = mat; mesh.isPickable = false;
  mesh.rotationQuaternion = new B.Quaternion();
  return mesh;
}

export class Ball {
  readonly pos = new B.Vector3();
  readonly vel = new B.Vector3();
  out = false;                 // está no chão, para se jogar
  readonly mesh: B.Mesh;
  private readonly shadow: B.Mesh;
  private led = false;         // vai a ser conduzida: o último toque foi a correr
  private rest = 0;            // tempo até poder levar outro toque
  private wet = 0;
  constructor(scene: B.Scene, private readonly pitch: Pitch) {
    this.mesh = buildBall(scene);
    this.shadow = B.MeshBuilder.CreateDisc("bolaSombra", { radius: R, tessellation: 12 }, scene);
    this.shadow.rotation.x = Math.PI / 2;
    const m = new B.StandardMaterial("bolaSombraMat", scene);
    m.disableLighting = true; m.emissiveColor = B.Color3.FromHexString("#22301f"); m.alpha = 0.35;
    this.shadow.material = m; this.shadow.isPickable = false;
    this.hide();
  }
  hide() {
    this.out = false;
    this.mesh.setEnabled(false); this.shadow.setEnabled(false);
  }
  // Cai à frente do jogador ou, se aí não houver lugar, para o lado onde houver
  drop(px: number, pz: number, heading: number) {
    let x = px, z = pz;
    for (const turn of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.14]) {
      const tx = px + Math.sin(heading + turn) * 1.7, tz = pz + Math.cos(heading + turn) * 1.7;
      const t = this.pitch.trunk(tx, tz);
      if (!this.pitch.isLand(tx, tz) || !this.pitch.free(px, pz, tx, tz) || (t && Math.hypot(t.x - tx, t.z - tz) < t.r + R)) continue;
      x = tx; z = tz;
      break;
    }
    this.pos.set(x, this.pitch.height(x, z) + 1.4, z);
    this.vel.setAll(0);
    this.rest = 0; this.wet = 0; this.led = false; this.out = true;
    this.mesh.setEnabled(true); this.shadow.setEnabled(true);
    this.draw();
  }
  distance(px: number, pz: number) { return Math.hypot(this.pos.x - px, this.pos.z - pz); }
  shift(dx: number) { this.pos.x += dx; }

  // Um chuto para onde o boneco está virado ou, se a bola não estiver à frente dele, para o lado dela.
  // Devolve a direção, para o boneco se virar.
  kick(px: number, pz: number, heading: number, speed: number) {
    const dx = this.pos.x - px, dz = this.pos.z - pz, d = Math.hypot(dx, dz);
    const ahead = d < 0.3 || (dx * Math.sin(heading) + dz * Math.cos(heading)) / d > 0.3;
    const to = ahead ? heading : Math.atan2(dx, dz), power = KICK + speed * 0.5;
    this.vel.set(Math.sin(to) * power, KICK_UP, Math.cos(to) * power);
    this.rest = 0.35; this.led = false;
    return to;
  }

  // "speed": a que velocidade vai o boneco. Devolve porque é que a bola teve de voltar, se foi o caso.
  update(px: number, pz: number, heading: number, speed: number, dt: number): "agua" | "longe" | null {
    if (!this.out) return null;
    this.rest -= dt;
    this.touch(px, pz, heading, speed);
    this.lead(px, pz, heading, speed, dt);
    // aos bocadinhos, para não atravessar nada
    const steps = Math.max(1, Math.ceil(this.vel.length() * dt / 0.25));
    for (let i = 0; i < steps; i++) this.step(dt / steps);
    this.draw(dt);
    this.wet = this.pitch.isLand(this.pos.x, this.pos.z) ? 0 : this.wet + dt;
    const why = this.wet > WET ? "agua" : this.distance(px, pz) > LOST ? "longe" : null;
    if (why) this.drop(px, pz, heading);
    return why;
  }
  private touch(px: number, pz: number, heading: number, speed: number) {
    const d = this.distance(px, pz);
    if (this.rest > 0 || d > TOUCH || this.pos.y - this.pitch.height(px, pz) > 1.6) return;
    const ax = d > 0.05 ? (this.pos.x - px) / d : Math.sin(heading), az = d > 0.05 ? (this.pos.z - pz) / d : Math.cos(heading);
    if (speed < 0.5) {
      // parado: a bola bate no boneco e volta para trás
      const into = this.vel.x * ax + this.vel.z * az;
      if (into < 0) { this.vel.x -= 1.4 * into * ax; this.vel.z -= 1.4 * into * az; }
      return;
    }
    // vai sobretudo para onde se corre, para se conseguir conduzir
    const dir = new B.Vector3(Math.sin(heading) * 0.75 + ax * 0.25, 0, Math.cos(heading) * 0.75 + az * 0.25);
    if (dir.length() < 0.1) return;
    dir.normalize();
    const push = speed * 1.4 + 1;
    this.vel.set(dir.x * push, Math.max(this.vel.y, 1.5), dir.z * push);
    this.rest = 0.15; this.led = true;
  }
  // Uma ajuda a quem a conduz: nas curvas, a bola chega-se para a frente do boneco
  private lead(px: number, pz: number, heading: number, speed: number, dt: number) {
    const fx = Math.sin(heading), fz = Math.cos(heading), dx = this.pos.x - px, dz = this.pos.z - pz;
    if (Math.hypot(dx, dz) > 6) this.led = false;
    if (!this.led || speed < 0.5 || dx * fx + dz * fz < -0.5) return;
    const side = dx * fz - dz * fx, drift = this.vel.x * fz - this.vel.z * fx;
    const fix = (-side * 5 - drift) * Math.min(1, dt * 8);
    this.vel.x += fz * fix; this.vel.z -= fx * fix;
  }
  private ground(x: number, z: number) {
    const y = this.pitch.height(x, z);
    return this.pitch.isLand(x, z) ? y : Math.max(0.05, y) - R * 0.6;   // na água fica meio dentro
  }
  private step(dt: number) {
    const { pos, vel, pitch } = this;
    vel.y -= GRAVITY * dt;
    if (vel.x && !pitch.free(pos.x, pos.z, pos.x + vel.x * dt, pos.z)) vel.x *= -WALL_BOUNCE;
    else pos.x += vel.x * dt;
    if (vel.z && !pitch.free(pos.x, pos.z, pos.x, pos.z + vel.z * dt)) vel.z *= -WALL_BOUNCE;
    else pos.z += vel.z * dt;
    pos.y += vel.y * dt;
    const t = vel.x || vel.z ? pitch.trunk(pos.x, pos.z) : null;
    if (t) {
      const dx = pos.x - t.x, dz = pos.z - t.z, d = Math.hypot(dx, dz) || 1, into = (vel.x * dx + vel.z * dz) / d;
      if (d < t.r + R && into < 0) { vel.x -= (1 + WALL_BOUNCE) * into * dx / d; vel.z -= (1 + WALL_BOUNCE) * into * dz / d; }
    }
    const floor = this.ground(pos.x, pos.z) + R;
    if (pos.y > floor + 0.02) return;
    pos.y = Math.max(pos.y, floor);
    // salta na direção em que o chão está inclinado; devagar, rola
    const e = 0.3, n = new B.Vector3(this.ground(pos.x - e, pos.z) - this.ground(pos.x + e, pos.z), 2 * e, this.ground(pos.x, pos.z - e) - this.ground(pos.x, pos.z + e)).normalize();
    const into = B.Vector3.Dot(vel, n);
    if (into < 0) vel.subtractInPlace(n.scale(into * (into < -2.5 ? 1 + BOUNCE : 1)));
    const v = vel.length(), brake = (GRASS + v * (pitch.isLand(pos.x, pos.z) ? 0.4 : 4)) * dt;
    if (into > -2.5) vel.scaleInPlace(v > brake ? 1 - brake / v : 0);
  }
  private draw(dt = 0) {
    const { pos, vel, mesh } = this, v = Math.hypot(vel.x, vel.z);
    mesh.position.copyFrom(pos);
    if (v > 0.05) mesh.rotationQuaternion = B.Quaternion.RotationAxis(new B.Vector3(vel.z / v, 0, -vel.x / v), v * dt / R).multiply(mesh.rotationQuaternion!);
    this.shadow.position.set(pos.x, this.ground(pos.x, pos.z) + 0.04, pos.z);
  }
}
