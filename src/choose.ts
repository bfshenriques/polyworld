// O ecrã de novo jogo: os bonecos numa roda que gira, com um de cada vez à frente.
import * as B from "@babylonjs/core";
import { CHARACTERS, buildCharacter, ico, paint, place, type CharacterDef } from "./characters";
import { mountFaceUI, type Faces } from "./face-ui";
import { FEATURES } from "./features";
import type { Face } from "./head";

const N = CHARACTERS.length, STEP = Math.PI * 2 / N;
const RADIUS = 3.1;                  // da roda, do centro aos pés dos bonecos
const TALL = 3.75, WIDE = 2.5;       // o espaço que um boneco ocupa, com o cabelo e o chapéu
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const wrap = (i: number) => ((i % N) + N) % N;

// Começa no boneco "first" e espera pela escolha. Devolve o índice em CHARACTERS.
// "faces" são as caras tiradas de fotos; "onFace" avisa quando uma muda.
export function chooseCharacter(engine: B.Engine, first: number, faces: Faces, onFace: () => void): Promise<number> {
  const scene = new B.Scene(engine);
  scene.clearColor = B.Color4.FromHexString("#9fd3e6ff");
  const hemi = new B.HemisphericLight("ceu", new B.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.65; hemi.groundColor = B.Color3.FromHexString("#a8a294");
  const sun = new B.DirectionalLight("sol", new B.Vector3(-0.4, -0.45, -1), scene); // baixa e de frente, para não haver sombras escuras no queixo
  sun.intensity = 0.9; sun.diffuse = B.Color3.FromHexString("#fff1d6");

  // a roda: uma ilha de relva com um monte no meio
  const wheel = new B.TransformNode("roda", scene);
  wheel.position.z = -RADIUS;
  const grass = new B.StandardMaterial("relva", scene);
  grass.specularColor = B.Color3.Black();
  const island = B.MeshBuilder.CreateCylinder("ilha", { height: 0.6, diameterTop: RADIUS * 2 + 3.4, diameterBottom: RADIUS * 2 + 1.6, tessellation: 18 }, scene);
  for (const m of [paint(place(island, 0, -0.3, 0), "#7fae55"), paint(place(ico(scene, 2, 2), 0, 0, 0, 1, 1.15, 1), "#6d9c49")]) {
    m.material = grass; m.parent = wheel;
  }

  let turn = first, target = first;    // em bonecos; não dão a volta, para a roda ir sempre pelo lado mais curto
  let carried: Face | undefined;       // a última foto posta aqui, que vai atrás de boneco em boneco
  const faceOf = (d: CharacterDef) => FEATURES.foto ? faces[d.id] ?? carried : undefined;
  const chars = CHARACTERS.map(d => {
    const c = buildCharacter(scene, d, faceOf(d));
    c.shadow.scaling.setAll(d.size);
    return { d, c, worn: faceOf(d) };
  });
  const dress = () => {
    for (const x of chars) {
      const f = faceOf(x.d);
      if (f !== x.worn) x.c.setLook(x.d, x.worn = f);
    }
  };

  // A câmara põe o boneco da frente no espaço livre entre o título e o painel, seja qual for o ecrã
  const cam = new B.ArcRotateCamera("cam", Math.PI / 2, 1.4, 10, B.Vector3.Zero(), scene);
  cam.fov = 0.6;
  const stage = $("escolha-palco"), canvas = engine.getRenderingCanvas()!;
  const fit = () => {
    const all = canvas.getBoundingClientRect(), free = stage.getBoundingClientRect();
    const px = Math.max(TALL / Math.max(free.height, 120), WIDE / Math.max(free.width - 100, 120));   // unidades por píxel
    cam.radius = px * all.height / (2 * Math.tan(cam.fov / 2));
    cam.target.y = TALL / 2 - 0.2;
    cam.targetScreenOffset.set(
      (free.left + free.width / 2 - all.left - all.width / 2) * px,
      (free.top + free.height / 2 - all.top - all.height / 2) * -px);
  };

  const ac = new AbortController(), signal = ac.signal;
  const panel = $("escolha"), play = $<HTMLButtonElement>("escolha-jogar");
  const before = $<HTMLButtonElement>("escolha-antes"), after = $<HTMLButtonElement>("escolha-depois");
  panel.hidden = false;
  $("escolha-foto").hidden = !FEATURES.foto;
  const dots = CHARACTERS.map(() => document.createElement("i"));
  $("escolha-pontos").replaceChildren(...dots);
  const sizes = new ResizeObserver(() => { engine.resize(); fit(); });   // o painel cresce quando há uma foto
  sizes.observe(stage); sizes.observe(canvas);
  fit();

  let reading = false;     // enquanto se lê uma foto não se muda de boneco nem se começa a jogar
  const show = () => {
    const d = CHARACTERS[wrap(target)];
    $("escolha-qual").textContent = d.label;
    dots.forEach((dot, i) => dot.classList.toggle("este", i === wrap(target)));
    if (FEATURES.foto) mountFaceUI($("escolha-cara"), faceOf(d) ?? null, signal, f => {
      if (f) faces[d.id] = f; else delete faces[d.id];
      carried = f ?? undefined;
      dress();
      onFace();
    }, on => { reading = on; for (const b of [play, before, after]) b.disabled = on; });
  };
  const go = (by: number) => {
    if (reading || !by) return;
    target += by;
    show();
  };
  before.addEventListener("click", () => go(-1), { signal });
  after.addEventListener("click", () => go(1), { signal });
  window.addEventListener("keydown", e => {
    if (e.target instanceof HTMLInputElement) return;
    if (e.key === "ArrowLeft") go(-1); else if (e.key === "ArrowRight") go(1);
  }, { signal });

  // Arrastar roda a roda; um toque ao lado do boneco da frente traz o desse lado
  let drag: { id: number; x: number; by: number } | null = null;
  const reach = () => Math.min(260, stage.clientWidth * 0.6);    // píxeis para passar de um boneco ao seguinte
  canvas.addEventListener("pointerdown", e => {
    if (drag || reading) return;
    drag = { id: e.pointerId, x: e.clientX, by: 0 };
    canvas.setPointerCapture(e.pointerId);
  }, { signal });
  canvas.addEventListener("pointermove", e => { if (drag?.id === e.pointerId) drag.by = (drag.x - e.clientX) / reach(); }, { signal });
  const drop = (e: PointerEvent, tap: boolean) => {
    if (drag?.id !== e.pointerId) return;
    const by = drag.by;
    drag = null;
    if (Math.abs(by) > 0.04) { go(Math.round(by) || (Math.abs(by) > 0.15 ? Math.sign(by) : 0)); return; }
    const free = stage.getBoundingClientRect(), off = e.clientX - free.left - free.width / 2;
    if (tap && Math.abs(off) > free.width / 4) go(Math.sign(off));
  };
  canvas.addEventListener("pointerup", e => drop(e, true), { signal });
  canvas.addEventListener("pointercancel", e => drop(e, false), { signal });

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let t = 0;
  scene.onBeforeRenderObservable.add(() => {
    const dt = engine.getDeltaTime() / 1000, to = target + (drag?.by ?? 0);
    t += dt;
    turn = still ? to : turn + (to - turn) * (1 - Math.exp(-dt * 10));
    wheel.rotation.y = turn * STEP;
    chars.forEach(({ c }, i) => {
      // a câmara olha de frente, por isso o seguinte, à direita no ecrã, está do lado -x
      const a = (i - turn) * STEP, x = -Math.sin(a) * RADIUS, z = (Math.cos(a) - 1) * RADIUS;
      c.root.position.set(x, 0, z);
      c.root.rotation.y = -a;
      c.shadow.position.set(x, 0.01, z);
      // o do outro lado da roda não se vê: o cabelo dele parecia ser do da frente
      const seen = Math.cos(a) > -0.6;
      c.root.setEnabled(seen); c.shadow.setEnabled(seen);
      c.animate(0, 0, t + i);
    });
  });
  engine.runRenderLoop(() => scene.render());
  show();

  return new Promise(resolve => {
    play.addEventListener("click", () => {
      const i = wrap(target), d = CHARACTERS[i], face = faceOf(d);
      if (face && !faces[d.id]) { faces[d.id] = face; onFace(); }
      ac.abort();
      sizes.disconnect();
      panel.hidden = true;
      engine.stopRenderLoop();
      scene.dispose();
      resolve(i);
    }, { signal });
  });
}

// Um desenho simples do boneco, para os botões das Opções
export function drawing(d: CharacterDef) {
  const legs = d.trousers ?? d.shorts, sleeve = d.undersleeve ?? d.sleeve;
  const hair = {
    espetado: '<path d="M5 9 4 4l4 1 1-4 3 3 3-3 1 4 4-1-1 5z"/>',
    farto: '<path d="M4 17C2 7 6 2 12 2s10 5 8 15z"/>',
    trancas: '<path d="M5 9a7 7 0 0 1 14 0l2 8h-3L17 9H7l-1 8H3z"/>',
    rabo: '<path d="M5 10a7 7 0 0 1 14 0l3 6-4 1-2-7z"/>',
  }[d.hairStyle];
  const head = `<g fill="${d.hair}">${hair}</g><circle cx="12" cy="10" r="6" fill="${d.skin}"/>`
    + (d.hat ? `<path d="M6 7c0-7 12-7 12 0z" fill="${d.hat.color}"/><path d="M6 5h12v2H6z" fill="${d.hat.band}"/><path d="M2 6.500h20v2H2z" fill="${d.hat.color}"/>` : "");
  return `<svg viewBox="0 0 24 30" aria-hidden="true">${head}<path d="M5 17h14v7H5z" fill="${d.shirt}"/><path d="M10 17h4v7h-4z" fill="${d.bib ?? d.shirtPanel ?? d.shirt}"/>`
    + `<path d="M4 17h2.500v6H4zM17.500 17H20v6h-2.500z" fill="${sleeve}"/><path d="M6 24h12v5h-5v-3h-2v3H6z" fill="${legs}"/></svg>`;
}
