// Protótipo: relevo real do planeta em low poly e um boneco que anda por cima.
// Mundo: 1 unidade = 1 km na horizontal; a altura é exagerada (EXAG, em terrain.ts) para se ver o relevo.
import * as B from "@babylonjs/core";
import { buildVegetation, CHUNK } from "./vegetation";
import { Builds, BLUEPRINTS, type Blueprint, isFlat, pieceName, pieceRes, wallCost, S as CELL, H as LEVEL, buildPiece, corners, facingOf, footprint, layout, makeMats, pieceKey, reseat, wallGround, type Piece } from "./building";
import { showBehind } from "./silhouette";
import { CHARACTERS, buildCharacter, chooseCharacter } from "./characters";
import { Inventory, mountInventoryUI, type Recipe } from "./crafting";
import { mountFaceUI } from "./face-ui";
import { drawIcons, setButton, type IconId } from "./icons";
import { mountScreenUI } from "./screen";
import type { Item } from "./vegetation";
import { Terrain, World, EXAG, SEABED, type TerrainFile } from "./terrain";
import { Europe, type EuropeFile } from "./europe";
import { mountHelpUI } from "./help";
import { Explored } from "./explored";
import { Planet, type PlanetFile } from "./planet";
import { isRex } from "./trex";
import { nearestPlace, waterName, WORLD_PLACES } from "./places";
import { buildBoat, Flight, type Destination } from "./plane";
import { mountMapUI } from "./map";
import { buildGround, SEA_FLOOR } from "./ground";
import { buildIslands, Island, type IslandsFile } from "./islands";
import { AZORES, HIDEOUTS, buildCrater, buildDragon, describeAzores } from "./azores";
import { AnimalModels, Herds, SPECIES, stand, theSpecies, turn, type Animal, type Beast, type SpeciesId } from "./animals";
import { mountAnimalsUI, type FollowerRow } from "./animals-ui";
import { Flock, MAX_FOLLOWERS, type Follower } from "./flock";
import { canChange, findEnclosure, Pens, type Enclosure, type Pen } from "./pens";
import { Ball, KICK_REACH, WALL_GAP } from "./ball";
import { Riding, type SteedId } from "./riding";
import { PILOT_TRIPS, rockYield, Skills, SKILLS } from "./skills";
import { TAME_COST, Team } from "./cart";
import { FEATURES } from "./features";
import { FLAG_OPTION, FlagModels, mountFlagsUI, nextColor, type FlagSave } from "./flags";
import { Rocket, ROCKET_OPTION } from "./rocket";
import { buildSpace } from "./space";
import { BEAN_STAGES, COW, GROW, TRADER, type BeanStage } from "./beanstalk";
import { buildRealm, type Exit, type Realm } from "./giants";
import { EGG, GoldenHen } from "./hen";
import { buildLandmarks } from "./landmarks";
import type { Mountable } from "./landmark-parts";
import { auraLevel, auraOf, DEEDS, type DeedId } from "./aura";
import { deedsFrom } from "./deeds";
import { MOVES } from "./aura-moves";
import { mountAuraUI } from "./aura-ui";
import { CHALLENGES, mountChallengesUI, totalAura, type ChallengeId } from "./challenges";
import { BUILD, keepUpdated } from "./update";
import { heatOf } from "./heat";
import { legendHours } from "./legends";
import { mountRadarUI } from "./radar";
import { loadFaces, loadPlayer, saveFaces, savePlayer, loadWorld, saveChunk, loadExplored, saveExplored, clearSave, SAVE_FORMAT, type PlayerSave, type ChunkSave } from "./save";

const BOAT = 3.5;          // vezes mais depressa no barco rápido
const SPEED = 9;           // km por segundo de jogo
const PLAYER_SCALE = 0.7;  // o boneco é um gigante simpático, para se ver no mapa

// ---------- Lugares para o "perto de" ----------
const PLACES: [string, number, number][] = [
  ["Lisboa", 38.72, -9.14], ["Porto", 41.15, -8.61], ["Coimbra", 40.21, -8.43], ["Braga", 41.55, -8.42],
  ["Faro", 37.02, -7.93], ["Évora", 38.57, -7.91], ["Guarda", 40.54, -7.27], ["Bragança", 41.81, -6.76],
  ["Viseu", 40.66, -7.91], ["Beja", 38.02, -7.86], ["Leiria", 39.74, -8.81], ["Castelo Branco", 39.82, -7.49],
  ["Viana do Castelo", 41.69, -8.83], ["Vila Real", 41.30, -7.74], ["Setúbal", 38.52, -8.89],
  ["Portalegre", 39.29, -7.43], ["Santarém", 39.24, -8.69], ["Aveiro", 40.64, -8.65], ["Sagres", 37.01, -8.94],
  ["Torre, Serra da Estrela", 40.32, -7.61], ["Sines", 37.95, -8.87], ["Peniche", 39.36, -9.38],
  ["Badajoz", 38.88, -6.97], ["Salamanca", 40.97, -5.66], ["Sevilha", 37.39, -5.98], ["Vigo", 42.24, -8.72],
  ["Ourense", 42.34, -7.86], ["Huelva", 37.26, -6.95], ["Cáceres", 39.47, -6.37], ["Mérida", 38.92, -6.34],
  ["Zamora", 41.50, -5.75], ["Ciudad Rodrigo", 40.60, -6.53], ["Puebla de Sanabria", 42.05, -6.63],
  ["Alcántara", 39.72, -6.88], ["Ayamonte", 37.21, -7.40], ["Tui", 42.05, -8.64], ["Verín", 41.94, -7.44],
  ["Jerez de los Caballeros", 38.32, -6.77], ["Aracena", 37.89, -6.56], ["Valencia de Alcántara", 39.41, -7.24],
  ["Mirandela", 41.49, -7.18], ["Lamego", 41.10, -7.81], ["Vila Nova de Foz Côa", 41.08, -7.14],
  ["Covilhã", 40.28, -7.50], ["Abrantes", 39.46, -8.20], ["Elvas", 38.88, -7.16], ["Odemira", 37.60, -8.64],
  ["Mértola", 37.64, -7.66], ["Tavira", 37.13, -7.65], ["Portimão", 37.14, -8.54], ["Figueira da Foz", 40.15, -8.86],
  ["Tomar", 39.60, -8.41], ["Estremoz", 38.84, -7.59], ["Miranda do Douro", 41.50, -6.27], ["Chaves", 41.74, -7.47],
  ["Sabugal", 40.35, -7.09], ["Moura", 38.14, -7.45], ["Alcácer do Sal", 38.37, -8.51],
];
const SPAIN = new Set(["Badajoz", "Salamanca", "Sevilha", "Vigo", "Ourense", "Huelva", "Cáceres", "Mérida", "Zamora",
  "Ciudad Rodrigo", "Puebla de Sanabria", "Alcántara", "Ayamonte", "Tui", "Verín", "Jerez de los Caballeros", "Aracena",
  "Valencia de Alcántara"]);
function nearest(lat: number, lon: number) {
  let best = PLACES[0], bd = Infinity;
  for (const p of PLACES) {
    const dy = (p[1] - lat) * 111.32, dx = (p[2] - lon) * 111.32 * Math.cos(lat * Math.PI / 180);
    const d = Math.hypot(dx, dy);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
const ALL_PLACES = [...PLACES, ...WORLD_PLACES];
// "water": o nome da água, se for o caso; vale quando não há nenhuma terra conhecida perto
function describe(lat: number, lon: number, water = "") {
  const { name, far, dir } = nearestPlace(lat, lon, ALL_PLACES);
  if (water && far > 60) return water;
  return far < 4 ? `Em ${name}` : `${Math.round(far)} km a ${dir} de ${name}`;
}

// ---------- Interface ----------
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

class Joystick {
  x = 0; y = 0;
  private id: number | null = null;
  constructor(base: HTMLElement, knob: HTMLElement) {
    const R = 46;
    const move = (e: PointerEvent) => {
      const b = base.getBoundingClientRect();
      let dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      const l = Math.hypot(dx, dy);
      if (l > R) { dx *= R / l; dy *= R / l; }
      this.x = dx / R; this.y = -dy / R;
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    base.addEventListener("pointerdown", e => { this.id = e.pointerId; base.setPointerCapture(e.pointerId); move(e); });
    base.addEventListener("pointermove", e => { if (e.pointerId === this.id) move(e); });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== this.id) return;
      this.id = null; this.x = this.y = 0; knob.style.transform = "";
    };
    base.addEventListener("pointerup", end);
    base.addEventListener("pointercancel", end);
    base.addEventListener("lostpointercapture", end);   // o joystick escondeu-se com o dedo lá em cima
  }
}

// ---------- Jogo ----------
// nomes das personagens, guardados neste browser (se der)
function loadNames() {
  return CHARACTERS.map((c, i) => {
    try { return localStorage.getItem("terra.nome" + i) || c.defaultName; } catch { return c.defaultName; }
  });
}
function saveName(i: number, v: string) { try { localStorage.setItem("terra.nome" + i, v); } catch { /* sem armazenamento */ } }

const speciesName = (id: SpeciesId) => SPECIES[id].name.toLowerCase();
const capital = (t: string) => t[0].toUpperCase() + t.slice(1);
let saveGame: () => Promise<unknown> = async () => {}; // grava a ronda que estiver a decorrer

async function start() {
  keepUpdated(() => saveGame());
  const status = $("estado");
  drawIcons();
  document.body.classList.add("a-escolher");
  const mapFile = (name: string) => fetch(BUILD ? `${name}?v=${BUILD}` : name).then(r => r.json());
  const terrainFiles: Promise<[TerrainFile, TerrainFile, EuropeFile, PlanetFile, IslandsFile]> =
    Promise.all([mapFile("terrain.json"), mapFile("acores.json"), mapFile("europa.json"), mapFile("mundo/indice.json"), mapFile("ilhas.json")]);
  const mapPiece = (name: string) => fetch(name).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); });

  const canvas = $<HTMLCanvasElement>("mundo");
  const engine = new B.Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true });
  engine.setHardwareScalingLevel(1 / Math.min(window.devicePixelRatio || 1, 2));

  // 1) escolher a personagem
  const names = loadNames();
  names.forEach((n, i) => {
    const input = $<HTMLInputElement>("nome" + i);
    input.value = n;
    input.addEventListener("input", () => saveName(i, input.value.trim() || CHARACTERS[i].defaultName));
  });
  const terrainP = terrainFiles.then(([main, azores, europe, planetFile, islands]) => {
    const mainland = new Terrain(main);
    const eu = new Europe(europe, mainland);
    const planet = new Planet(planetFile, eu, mapPiece);
    return new World(mainland, [new Terrain(azores, AZORES.place(mainland)), ...buildIslands(islands, planet)], eu, planet);
  });

  // Cada volta do ciclo é um jogo novo: escolher personagem, jogar até "Recomeçar"
  for (;;) {
    document.body.classList.add("a-escolher");
    await playRound();
  }

  async function playRound() {
  // tudo o que é ligado nesta ronda é desligado de uma vez no fim (ac.abort)
  const ac = new AbortController();
  const signal = ac.signal;
  // Há um jogo guardado neste browser? Então retoma-se sem passar pela escolha.
  const terrain = await terrainP;
  const azores = terrain.islands[0];   // o Pico, onde está o dragão
  // só conta a grelha de Portugal: acrescentar ilhas ou o resto do mundo não estraga os jogos já gravados
  const mapId = `${terrain.main.w}x${terrain.main.h}`;
  let saved = await loadPlayer(mapId);
  if (saved && CHARACTERS[saved.personagem]?.id !== saved.personagemId) saved = null;
  status.hidden = true;
  const faces = await loadFaces();
  let pick = saved ? saved.personagem : await chooseCharacter(engine, names, faces, () => void saveFaces(faces));
  let def = CHARACTERS[pick];
  let name = saved ? saved.nome : $<HTMLInputElement>("nome" + pick).value.trim() || def.defaultName;
  status.hidden = false;
  status.textContent = "A construir o terreno…";
  await new Promise(r => setTimeout(r, 30));

  // 2) construir o mundo
  const scene = new B.Scene(engine);
  const sky = B.Color3.FromHexString("#9fd3e6");
  scene.clearColor = B.Color4.FromColor3(sky);
  scene.fogMode = B.Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.0062;
  scene.fogColor = sky;
  scene.ambientColor = new B.Color3(0.3, 0.3, 0.3);

  const hemi = new B.HemisphericLight("ceu", new B.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.55;
  hemi.groundColor = B.Color3.FromHexString("#5a6b78");
  const sun = new B.DirectionalLight("sol", new B.Vector3(-0.55, -1, 0.35), scene);
  sun.intensity = 0.95;
  sun.diffuse = B.Color3.FromHexString("#fff1d6");

  const ground3d = buildGround(terrain.all, scene);
  const veg = buildVegetation(terrain.all, scene, key => chunks.get(key)?.removidos ?? []);
  // ao cair ou mudar de sítio, tudo o que está à volta é feito logo
  const settle = () => { ground3d.update(pos, true); veg.update(pos, true); };

  // Pede o relevo à volta de um sítio e espera por ele, mas não para sempre: sem rede, joga-se com o que há
  const arrive = (x: number, z: number, reach = 450) =>
    Promise.race([terrain.planet.need(x, z, reach), new Promise(r => setTimeout(r, 8000))]);
  terrain.planet.onLoad = () => {
    if (ended) return;
    ground3d.recheck(); veg.recheck();
    flagModels.settle();
    rocket.settle();
    fire?.node.position.set(fire.x, landmarks.level(fire.x, fire.z), fire.z);
  };

  const water = B.MeshBuilder.CreateGround("mar", { width: 3000, height: 3000 }, scene);
  const wm = new B.StandardMaterial("marMat", scene);
  wm.diffuseColor = B.Color3.FromHexString("#2b8fb3");
  wm.specularColor = new B.Color3(0.35, 0.35, 0.3);
  wm.specularPower = 48;
  wm.alpha = 0.82;
  water.material = wm;
  water.isPickable = false;
  // fundo do mar, para a água ter a mesma cor fora das zonas com relevo
  const seabed = B.MeshBuilder.CreateGround("fundo", { width: 3000, height: 3000 }, scene);
  const bm = new B.StandardMaterial("fundoMat", scene);
  bm.diffuseColor = SEA_FLOOR;
  bm.specularColor = B.Color3.Black();
  seabed.material = bm;
  seabed.position.y = SEABED - 0.25;
  seabed.isPickable = false;

  // o foguetão, e onde está pousado enquanto não se usa
  let rocketSite = saved?.foguetao ?? null;
  const rocket = new Rocket(scene, (x, z) => terrain.heightAt(x, z), { say: msg => say(msg), landed: () => rocketLanded() });

  const player = buildCharacter(scene, def, FEATURES.foto ? faces[def.id] : undefined);
  player.root.scaling.setAll(def.size * PLAYER_SCALE);
  player.shadow.scaling.setAll(PLAYER_SCALE * def.size);
  $("quem").textContent = name;

  // Jangada: aparece debaixo do boneco quando está no mar
  const raft = B.MeshBuilder.CreateBox("jangada", { width: 2.2, height: 0.25, depth: 2.8 }, scene);
  const raftMat = new B.StandardMaterial("jangadaMat", scene);
  raftMat.diffuseColor = B.Color3.FromHexString("#9a6b3c"); raftMat.specularColor = B.Color3.Black();
  raft.material = raftMat; raft.parent = player.root; raft.position.y = -0.05; raft.setEnabled(false);
  for (const x of [-0.75, 0, 0.75]) {
    const log = B.MeshBuilder.CreateCylinder("tronco", { height: 2.9, diameter: 0.6, tessellation: 6 }, scene);
    log.rotation.x = Math.PI / 2; log.position.set(x, 0.05, 0); log.material = raftMat; log.parent = raft;
  }

  const boat = buildBoat(scene);
  boat.parent = player.root; boat.position.y = -0.1;

  // Fogueira: só existe uma, muda de sítio quando se faz outra
  let fire: { node: B.TransformNode; flames: B.Mesh[]; x: number; z: number } | null = null;
  const placeFire = (x: number, z: number) => {
    fire?.node.dispose();
    const node = new B.TransformNode("fogueira", scene);
    node.position.set(x, landmarks.level(x, z), z);
    node.scaling.setAll(PLAYER_SCALE * 1.2);
    const stoneMat = new B.StandardMaterial("pedraFogo", scene);
    stoneMat.diffuseColor = B.Color3.FromHexString("#8f877e"); stoneMat.specularColor = B.Color3.Black();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = B.MeshBuilder.CreateIcoSphere("pedra", { radius: 0.22, subdivisions: 0 }, scene);
      st.position.set(Math.cos(a) * 0.7, 0.1, Math.sin(a) * 0.7); st.material = stoneMat; st.parent = node;
    }
    const wood = B.MeshBuilder.CreateCylinder("lenha", { height: 1.1, diameter: 0.18, tessellation: 5 }, scene);
    wood.rotation.z = Math.PI / 2; wood.position.y = 0.15; wood.material = raftMat; wood.parent = node;
    const flames = ["#ff9a1f", "#ffcf3a", "#ff6a1a"].map((hex, i) => {
      const f = B.MeshBuilder.CreateCylinder("chama", { height: 1.0 - i * 0.2, diameterTop: 0, diameterBottom: 0.55 - i * 0.12, tessellation: 5 }, scene);
      const m = new B.StandardMaterial("chama" + i, scene);
      m.emissiveColor = B.Color3.FromHexString(hex); m.disableLighting = true;
      f.material = m; f.parent = node; f.position.set((i - 1) * 0.12, 0.5 - i * 0.05, (i % 2) * 0.1);
      return f;
    });
    fire = { node, flames, x, z };
    $("fogo").hidden = false;
    saveSoon();
  };

  const camera = new B.ArcRotateCamera("camara", -Math.PI / 2, 1.18, 30, B.Vector3.Zero(), scene);
  camera.lowerRadiusLimit = 6;
  camera.upperRadiusLimit = 260;
  camera.lowerBetaLimit = 0.35;
  camera.upperBetaLimit = 1.45;
  camera.wheelDeltaPercentage = 0.01;
  camera.pinchDeltaPercentage = 0.004;
  camera.panningSensibility = 0;
  camera.minZ = 0.5;
  camera.maxZ = 2500;
  camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
  camera.attachControl(canvas, true);

  // A câmara nunca fica dentro de um monte nem com um monte à frente do boneco: sobe o que for preciso
  // e, passado o monte, volta ao ângulo que o jogador escolheu.
  let wantBeta = camera.beta, setBeta = camera.beta;
  const clearView = (dt: number) => {
    wantBeta = Math.min(camera.upperBetaLimit!, Math.max(camera.lowerBetaLimit!, wantBeta + camera.beta - setBeta));
    const t = camera.target, flat = camera.radius * Math.sin(wantBeta);
    let free = wantBeta;
    for (let i = 1; i <= 16; i++) {
      const d = (flat * i) / 16;
      const over = landmarks.level(t.x + Math.cos(camera.alpha) * d, t.z + Math.sin(camera.alpha) * d) + Math.min(1.5, d * 0.2) - t.y;
      free = Math.min(free, Math.atan2(d, over));
    }
    free = Math.max(camera.lowerBetaLimit!, free);
    camera.beta += (free - camera.beta) * Math.min(1, dt * (free < camera.beta ? 8 : 2));
    setBeta = camera.beta;
  };

  let zoomBack: number | null = null;   // a distância da câmara antes de se afastar para mostrar um marco

  // Estado do jogador
  const pos = new B.Vector3();
  let heading = 0, walkT = 0, fallV = 0, airborne = 0, distance = 0;

  const toast = $("aviso");
  let toastTimer = 0;
  const say = (msg: string, party = false, ms = party ? 5000 : 2600) => {
    toast.textContent = msg; toast.hidden = false;
    toast.classList.toggle("festa", party);
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (toast.hidden = true), ms);
  };

  const whereIs = (x: number, z: number) => {
    if (terrain.deck(x, z) !== null) return "Atlântida";
    const ll = terrain.latLon(x, z);
    const patch = terrain.patchAt(x, z);
    if (patch instanceof Island) return patch.describe(x, z);
    if (patch === azores) return describeAzores(ll!.lat, ll!.lon);
    return ll ? describe(ll.lat, ll.lon, terrain.isLand(x, z) ? "" : waterName(ll.lat, ll.lon, terrain.metersAt(x, z) >= 0)) : "Oceano Atlântico";
  };

  const drop = () => {
    for (let i = 0; i < 500; i++) {
      const lat = 37 + Math.random() * 5;
      const lon = -9.5 + Math.random() * 3.3;
      const p = terrain.main.fromLatLon(lat, lon);
      if (!terrain.isLand(p.x, p.z) || !terrain.isLand(p.x + 4, p.z) || !terrain.isLand(p.x - 4, p.z)) continue;
      if (SPAIN.has(nearest(lat, lon)[0])) continue; // por agora, cai-se sempre em Portugal
      pos.set(p.x, terrain.heightAt(p.x, p.z) + 14, p.z);
      fallV = 0; airborne = 1; distance = 0;
      camera.target.copyFrom(pos);
      settle();
      say(`Caíste: ${describe(lat, lon)}`);
      return;
    }
  };

  // Teclado
  const keys = new Set<string>();
  window.addEventListener("keydown", e => {
    const k = e.key.toLowerCase(), field = e.target as HTMLInputElement;
    // depois de escolher no radar, as letras de andar voltam a ser do jogo; as setas ainda são da lista
    if (field.tagName === "SELECT") { if (!"wasd".includes(k)) return; e.preventDefault(); field.blur(); }
    // a escrever um nome não se joga; num interruptor das Opções só o espaço é que é dele
    if ((field.tagName === "INPUT" && (field.type !== "checkbox" || k === " ")) || rocket.flying) return;
    if (climb || realm) {   // no pé de feijão ou no castelo dos gigantes só se anda e age
      if (!e.repeat && (k === "e" || k === " ")) { e.preventDefault(); realm?.act(); }
      keys.add(k);
      return;
    }
    if (aura) {             // a ver a Aura só se sai: com U ou Esc, ou começando a andar
      if (!e.repeat && (k === "u" || k === "escape")) closeAura();
      keys.add(k);
      return;
    }
    if (placing) {
      if (!e.repeat && k === "r") spinPlacing();
      if (!e.repeat && (k === "enter" || k === "e")) { e.preventDefault(); confirmPlacing(); return; }
      if (k === "escape") { stopPlacing(); return; }
    }
    if (!e.repeat && (k === "e" || k === " ")) { e.preventDefault(); act(); }
    if (!e.repeat && k === "c") { showOptions(false); flagsUI?.close(); questsUI.close(); helpUI.close(); animalsUI?.close(); mapUI.close(); craftUI.toggle(); }
    if (!e.repeat && k === "m") mapUI.toggle();
    if (!e.repeat && k === "?") helpUI.toggle();
    if (!e.repeat && k === "i") screenUI.toggleBag();
    if (!e.repeat && k === "h") screenUI.toggleAll();
    if (!e.repeat && k === "v" && !flyBtn.hidden) toggleFlight();
    if (!e.repeat && k === "f" && !cartBtn.hidden) toggleCart();
    if (!e.repeat && k === "g" && !rideBtn.hidden) toggleRide();
    if (!e.repeat && k === "u") openAura();
    if (!e.repeat && k === "b" && !ballBtn.hidden) toggleBall();
    if (k === "escape") { askLaunch(false); craftUI.close(); showOptions(false); flagsUI?.close(); questsUI.close(); helpUI.close(); animalsUI?.close(); mapUI.close(); select(null); }
    keys.add(k);
  }, { signal });
  window.addEventListener("keyup", e => { keys.delete(e.key.toLowerCase()); }, { signal });
  window.addEventListener("blur", () => keys.clear(), { signal });
  const joy = new Joystick($("joy"), $("knob"));
  const walkInput = () => {
    let x = joy.x, y = joy.y;
    if (keys.has("w") || keys.has("arrowup")) y += 1;
    if (keys.has("s") || keys.has("arrowdown")) y -= 1;
    if (keys.has("a") || keys.has("arrowleft")) x -= 1;
    if (keys.has("d") || keys.has("arrowright")) x += 1;
    return { x, y };
  };

  const hudPlace = $("lugar"), hudCoord = $("coords"), hudAlt = $("alt"), hudDist = $("dist");
  let hudT = 0, seaWarned = 0;

  // ---------- Inventário e apanhar coisas ----------
  const inv = new Inventory();
  inv.onChange(() => saveSoon());
  const skills = new Skills(saved?.habilidades, { carroca: saved?.andouCarroca ?? saved?.animal?.naCarroca ?? false, voos: saved?.voos ?? 0 });
  const craftUI = mountInventoryUI(inv, signal, (rc: Recipe) => {
    if (rc.id === "fogueira") { placeFire(pos.x + Math.sin(heading) * 1.6, pos.z + Math.cos(heading) * 1.6); say("Fizeste uma fogueira. Podes voltar aqui quando quiseres."); }
    else if (rc.id === "carroca") {
      team?.addCart(); refreshCart();
      say(team?.animal ? `Carroça pronta! ${capital(theSpecies(team.animal.id))} já a puxa. Podes subir.` : "Carroça pronta! Agora doma um cavalo, um boi ou um burro para a puxar.");
    }
    else say(`Fizeste: ${rc.name}!`);
  }, [
    ...(FEATURES.bandeiras ? [FLAG_OPTION] : []),
    // surpresa: só aparece no menu quando já há materiais que cheguem (e não há outro à espera)
    ...(FEATURES.foguetao ? [{ ...ROCKET_OPTION, shown: () => inv.canPay(ROCKET_OPTION.cost) && !rocketSite }] : []),
    ...BLUEPRINTS.map(b => ({ ...b, shown: () => !b.needs || skills.has(b.needs) })),
    ...skills.options(),
  ], id => (SKILLS.some(k => k.id === id) ? learn(id) : id === FLAG_OPTION.id ? plantFlag() : id === ROCKET_OPTION.id ? placeRocket() : startPlacing(id)));
  function learn(id: string) {
    const msg = skills.learn(id, inv);
    if (msg) { refreshCart(); saveNow(); say(msg, true); }
  }
  // Painel de opções: abre sempre no início, nunca já na confirmação
  const showOptions = (v: boolean) => {
    $("opcoes").hidden = !v;
    $("opcoes-inicio").hidden = false;
    $("opcoes-certeza").hidden = true;
  };
  const screenUI = mountScreenUI(signal, {
    hide: () => { craftUI.close(); showOptions(false); flagsUI?.close(); questsUI.close(); helpUI.close(); animalsUI?.close(); mapUI.close(); },
  });
  $("fabricar").addEventListener("click", () => { showOptions(false); flagsUI?.close(); questsUI.close(); helpUI.close(); animalsUI?.close(); mapUI.close(); }, { signal });
  // viajar depressa: o boneco cai do céu no sítio
  const jumpTo = async (x: number, z: number) => {
    say("A viajar…");
    await arrive(x, z);
    if (ended || rocket.flying || climb || realm) return;
    flight.stop(); refreshFlight();
    leaveAnimals();   // vão lá ter
    pos.set(x, terrain.heightAt(x, z) + 6, z);
    fallV = 0; airborne = 1;
    camera.target.copyFrom(pos); settle();
  };
  $("fogo").addEventListener("click", async () => {
    if (!fire) return;
    await jumpTo(fire.x + 1.5, fire.z);
    say("De volta à fogueira.");
  }, { signal });
  const REACH = 2.6;
  type Target = { item: Item } | { beast: Beast } | { coast: true } | { rocket: true } | { pen: Pen } | { rex: Mountable } | { throttle: true } | { ball: true } | { bean: BeanAction } | null;
  type BeanAction = "falar" | "trocar" | "plantar" | "subir";
  let target: Target = null;
  let fullSpeed = false;        // a pilotar: o avião vai a toda a velocidade
  const actionBtn = $<HTMLButtonElement>("acao"), rocketBtn = $("foguetao"), launchBar = $("partida");
  const touch = matchMedia("(pointer:coarse)").matches;
  const LABEL: Record<string, string> = {
    pinheiro: "Cortar pinheiro", carvalho: "Cortar carvalho", sobreiro: "Cortar sobreiro", abeto: "Cortar abeto", betula: "Cortar bétula",
    palmeira: "Cortar palmeira", acacia: "Cortar acácia", selva: "Cortar árvore da selva", cato: "Cortar cato",
    rocha: "Partir rocha", arbusto: "Apanhar bagas", nascente: "Encher água",
  };
  const BEAN_LABEL: Record<BeanAction, string> = { falar: "Falar com o velhote", trocar: "Trocar a vaca pelos feijões", plantar: "Plantar os feijões", subir: "Subir ao pé de feijão" };
  // o resto são árvores: machado
  const ACTION_ICON: Record<string, IconId> = { rocha: "picareta", arbusto: "bagas", nascente: "agua" };
  const findTarget = () => {
    const onLand = terrain.isLand(pos.x, pos.z);
    const it = onLand && !airborne ? veg.nearest(pos.x, pos.z, REACH) : null;
    const beast = onLand && !airborne && team && !team.riding && !riding?.on ? herds!.nearestTame(pos.x, pos.z, 3.4) : null;
    const pen = onLand && !airborne && pens && toLeave().length ? pens.at(pos.x, pos.z, 1.5) : null;
    const rex = onLand && !airborne && riding && !riding.on && !riding.hasRex && !team!.riding && skills.has("montar") ? landmarks.rexNear(pos.x, pos.z, 3) : null;
    if (flight.active && skills.canPilot && !flight.dest && !flight.descending) target = { throttle: true };
    // quem ligou o futebol quer jogar: a bola passa à frente das árvores e dos animais
    else if (ball?.out && !airborne && ball.distance(pos.x, pos.z) < KICK_REACH) target = { ball: true };
    else if (onLand && !airborne && rocket.near(pos.x, pos.z, 2.8)) target = { rocket: true };
    else if (onLand && !airborne && beanAction()) target = { bean: beanAction()! };
    else if (rex) target = { rex };
    else if (pen) target = { pen };
    // um animal é maior do que uma árvore: conta como estando mais perto
    else if (beast && (!it || Math.hypot(beast.x - pos.x, beast.z - pos.z) - 1.5 < Math.hypot(it.x - pos.x, it.z - pos.z))) target = { beast };
    else if (it) target = { item: it };
    else if (onLand && !airborne && [0, 1, 2, 3, 4, 5, 6, 7].some(i => !terrain.isLand(pos.x + Math.cos(i * 0.785) * 2.2, pos.z + Math.sin(i * 0.785) * 2.2))) target = { coast: true };
    else target = null;
    const byRocket = !!target && "rocket" in target;
    if (!byRocket) askLaunch(false);
    rocketBtn.hidden = !rocketSite || byRocket;
    const label = !target ? "" : "throttle" in target ? (fullSpeed ? "Abrandar" : "Acelerar") : "ball" in target ? "Chutar" : "bean" in target ? BEAN_LABEL[target.bean] : "rocket" in target ? "Entrar no foguetão" : "rex" in target ? "Montar o T-Rex" : "coast" in target ? "Encher água"
      : "beast" in target ? `Domar ${speciesName(target.beast.a.id)}` : "pen" in target ? (toLeave().length > 1 ? "Deixar os animais aqui" : "Deixar o animal aqui") : LABEL[target.item.kind];
    actionBtn.hidden = !target || !!placing || !launchBar.hidden;
    if (!target) return;
    const icon: IconId = "throttle" in target ? (fullSpeed ? "abrandar" : "acelerar") : "ball" in target ? "chutar" : "bean" in target ? (target.bean === "falar" ? "falar" : "feijao") : "rocket" in target ? "foguetao" : "rex" in target ? "trex" : "coast" in target ? "agua" : "beast" in target ? "domar" : "pen" in target ? "cerca"
      : ACTION_ICON[target.item.kind] ?? "machado";
    setButton(actionBtn, icon, label, touch ? "" : "E");
  };
  // tirar uma coisa do mapa e gravar o bloco onde estava
  const take = (it: Item) => {
    veg.remove(it);
    const rec = chunkRec(it.chunk);
    rec.removidos = veg.removedIn(it.chunk);
    writeChunk(rec);
  };
  const act = () => {
    if (realm) { realm.act(); return; }
    if (!target || craftUI.isOpen() || !$("opcoes").hidden || flagsUI?.isOpen() || questsUI.isOpen() || helpUI.isOpen() || animalsUI?.isOpen() || mapUI.isOpen() || placing) return;
    if ("throttle" in target) { fullSpeed = !fullSpeed; findTarget(); return; }
    if ("ball" in target) { kickBall(); return; }
    if ("rocket" in target) { askLaunch(true); return; }
    if ("bean" in target) { useBean(target.bean); return; }
    if ("rex" in target) { rideRexFromPack(target.rex); return; }
    if ("coast" in target) { inv.add("agua", 1); say("+1 água"); return; }
    if ("beast" in target) { tame(target.beast); return; }
    if ("pen" in target) { leaveInPen(target.pen, toLeave()); return; }
    const it = target.item;
    if (it.kind === "nascente") { inv.add("agua", 1); say("+1 água"); return; }
    if (it.kind === "arbusto") { take(it); inv.add("comida", 2); say("+2 comida"); findTarget(); return; }
    const isRock = it.kind === "rocha";
    const strong = isRock ? inv.has("picareta") : inv.has("machado");
    it.hp -= strong ? 3 : 1;
    veg.shake(it, isRock ? 0.08 : 0.22);
    if (it.hp > 0) { say(isRock ? "Toc! Mais umas pancadas…" : "Toc! Mais uns golpes…"); return; }
    take(it);
    if (it.kind === "cato") { inv.add("agua", 2); say("+2 água, de dentro do cato"); findTarget(); return; }
    // as rochas da serra dão mais do que as outras, e um mineiro tira mais de todas
    const { pedra: base, metal } = rockYield(it.mountain, skills.has("mineiro"));
    // com um boi e a carroça traz-se mais de cada vez
    const extra = team?.ready ? team.pull?.load : undefined;
    const wood = 3 + (extra?.madeira ?? 0), stone = base + (extra?.pedra ?? 0);
    if (!isRock) { inv.add("madeira", wood); say(`+${wood} madeira`); }
    else {
      inv.add("pedra", stone);
      if (metal && inv.has("picareta")) { inv.add("metal", metal); say(`+${stone} pedra e +${metal} metal`); }
      else if (metal) say(`+${stone} pedra. Esta rocha tem metal: precisas de uma picareta.`);
      else say(`+${stone} pedra`);
    }
    findTarget();
  };
  actionBtn.addEventListener("click", act, { signal });

  // ---------- Construção ----------
  const groundY = (x: number, z: number) => terrain.heightAt(x, z);
  const builds = new Builds(scene, groundY);
  const onLandPiece = (p: Piece) => corners(p).every(([x, z]) => terrain.isLand(x, z));
  // o que já se descobriu (o dragão tem o seu próprio registo) e os marcos no mapa
  const seen = new Set<string>(saved?.vistos ?? []);
  if (saved?.dragao?.encontrado) seen.add("dragao");
  const landmarks = buildLandmarks(scene, terrain, groundY, seen);
  // o chão onde se anda: o do terreno ou, na Acrópole, o do cimo do rochedo
  const floorY = (x: number, z: number) => landmarks.level(x, z);
  // terra firme: o terreno ou um chão de um marco, mesmo que por baixo haja mar
  const firm = (x: number, z: number, y?: number) => terrain.isLand(x, z) || landmarks.level(x, z, y) > Math.max(0, terrain.heightAt(x, z)) + 0.01;
  for (const box of landmarks.clearings) veg.clear(...box);
  // o pé de feijão: onde fica, em que ponto está, e a subida ou a visita ao castelo dos gigantes
  const beanAt = landmarks.list.find(l => l.id === "feijao") ?? null;
  let beanStage: BeanStage = "nada", growing = 0, greeted = false;
  let soldCow: Animal | null = null, hen: GoldenHen | null = null;
  let climb: { t: number; up: boolean; angle: number; done: () => void } | null = null, realm: Realm | null = null;
  const byLandmark = (p: Piece) => corners(p).some(([x, z]) => landmarks.occupied(x, z) || rocket.near(x, z));

  // Registos do armazém "mundo", um por bloco: o que foi apanhado e o que foi construído
  const chunks = new Map<string, ChunkSave>();
  const chunkRec = (key: string) => {
    let rec = chunks.get(key);
    if (!rec) { rec = { chunk: key, removidos: [] }; chunks.set(key, rec); }
    return rec;
  };
  const writeChunk = (rec: ChunkSave) => { if (!ended) void saveChunk(rec); };
  const pieceChunk = (p: Piece) => {
    const [x, z] = corners(p)[0];
    return terrain.chunkAt(x + 0.01, z + 0.01, CHUNK);
  };
  // o que estiver no sítio da obra (árvores, rochas, arbustos) sai do mapa, sem dar material
  const clearGround = (pieces: Piece[]) => {
    for (const p of pieces) if (p.l === 0 || p.t === "telhado") for (const it of veg.inside(...footprint(p, 0.8))) if (it.kind !== "nascente") take(it);
  };
  const saveBuilds = (keys: Iterable<string>) => {
    for (const k of new Set(keys)) {
      const rec = chunkRec(k);
      rec.construcoes = builds.all().filter(p => pieceChunk(p) === k);
      rec.relevo = EXAG;
      writeChunk(rec);
    }
  };

  // Pôr uma obra: aparece uma sombra transparente à frente do boneco, que o segue até se confirmar
  const ghostMats = makeMats(scene, true);
  const badMats = makeMats(scene, true);
  for (const m of [...badMats.planks, badMats.dark, badMats.roof, badMats.stone]) m.diffuseColor = B.Color3.FromHexString("#e0442f");
  let placing: { bp: Blueprint; spin: number; pieces: Piece[]; sig: string; node: B.TransformNode | null; ok: boolean } | null = null;
  const obraBar = $("obra"), obraTxt = $("obra-txt"), obraOk = $<HTMLButtonElement>("obra-ok");
  function startPlacing(id: string) {
    const bp = BLUEPRINTS.find(b => b.id === id);
    if (!bp) return;
    select(null);
    offerPen(null);
    stopPlacing();
    placing = { bp, spin: 0, pieces: [], sig: "", node: null, ok: false };
    obraBar.hidden = false;
    actionBtn.hidden = true;
    updatePlacing();
  }
  function stopPlacing() {
    placing?.node?.dispose();
    placing = null;
    obraBar.hidden = true;
  }
  function spinPlacing() {
    if (!placing) return;
    placing.spin = (placing.spin + 1) % 4;
    updatePlacing();
  }
  function updatePlacing() {
    if (!placing) return;
    const pieces = layout(placing.bp, Math.floor(pos.x / CELL), Math.floor(pos.z / CELL), facingOf(heading), placing.spin, groundY);
    const flat = !placing.bp.flat || isFlat(pieces, groundY);
    const clash = pieces.some(p => builds.has(pieceKey(p)) || byLandmark(p) || pens?.crossed(p));
    const land = pieces.every(onLandPiece);
    const afford = inv.canPay(placing.bp.cost);
    const ok = !clash && land && flat && afford && !airborne;
    placing.pieces = pieces;
    const sig = pieces.map(pieceKey).join(";") + ok;
    if (sig === placing.sig) return;
    placing.sig = sig; placing.ok = ok;
    placing.node?.dispose();
    const node = new B.TransformNode("sombraObra", scene);
    for (const p of pieces) buildPiece(p, scene, ok ? ghostMats : badMats, false, groundY).parent = node;
    placing.node = node;
    obraTxt.textContent = `${placing.bp.name}: ` + (!afford ? "falta material." : !land ? "tem de ficar em terra." : !flat ? "precisa de um sítio mais plano."
      : clash ? "já há uma construção aí." : touch ? "anda e roda até ficar onde queres." : "anda e roda (R) até ficar onde queres.");
    obraOk.disabled = !ok;
  }
  function confirmPlacing() {
    if (!placing) return;
    placing.sig = "";
    updatePlacing();
    if (!placing.ok || !inv.pay(placing.bp.cost)) return;
    clearGround(placing.pieces);
    if (placing.bp.stone && placing.pieces.length > 1) {   // e também o que ficaria no pátio
      const at = placing.pieces.map(p => footprint(p));
      const [x0, z0] = [0, 1].map(k => Math.min(...at.map(f => f[k]))), [x1, z1] = [2, 3].map(k => Math.max(...at.map(f => f[k])));
      for (const it of veg.inside(x0, z0, x1, z1)) if (it.kind !== "nascente") take(it);
    }
    for (const p of placing.pieces) builds.add(p);
    saveBuilds(placing.pieces.map(pieceChunk));
    const walls = placing.pieces;
    const { id, name: what } = placing.bp, single = walls.length === 1;
    stopPlacing();
    say(id === "parede" ? "Parede posta. Toca nela para acrescentar mais." : id === "muro" ? "Muro posto. Toca nele para acrescentar mais." : `${what} ${id === "castelo" ? "construído" : "construída"}!`, !single && id === "castelo");
    if (single) lookForPen(walls[0]);
  }
  $("obra-rodar").addEventListener("click", spinPlacing, { signal });
  $("obra-ok").addEventListener("click", confirmPlacing, { signal });
  $("obra-nao").addEventListener("click", stopPlacing, { signal });

  // Tocar numa parede: setas para acrescentar outra em cima, a cada lado ou à frente (a fazer um canto)
  const arrowMat = new B.StandardMaterial("seta", scene);
  arrowMat.emissiveColor = B.Color3.FromHexString("#ffd23a");
  arrowMat.disableLighting = true;
  const selBar = $("sel"), selTxt = $("sel-txt");
  let selected: { key: string; arrows: B.TransformNode; opts: Piece[] } | null = null;
  const highlight = (key: string, on: boolean) => {
    for (const m of scene.meshes) if (m.metadata?.build === key) {
      m.renderOverlay = on; m.overlayColor = B.Color3.FromHexString("#ffd23a"); m.overlayAlpha = 0.35;
    }
  };
  const UP = new B.Vector3(0, 1, 0);
  const makeArrow = (parent: B.TransformNode, dir: B.Vector3, at: B.Vector3, n: number) => {
    const node = new B.TransformNode("seta", scene);
    node.parent = parent;
    node.position.copyFrom(at);
    node.rotationQuaternion = new B.Quaternion();
    B.Quaternion.FromUnitVectorsToRef(UP, dir, node.rotationQuaternion);
    const cone = B.MeshBuilder.CreateCylinder("setaPonta", { height: 0.7, diameterTop: 0, diameterBottom: 0.8, tessellation: 8 }, scene);
    const stem = B.MeshBuilder.CreateCylinder("setaPau", { height: 0.6, diameter: 0.32, tessellation: 8 }, scene);
    cone.position.y = 0.35; stem.position.y = -0.3;
    for (const m of [cone, stem]) { m.parent = node; m.material = arrowMat; m.renderingGroupId = 1; m.metadata = { arrow: n }; }
  };
  function select(key: string | null, hint?: B.Vector3) {
    if (selected) { selected.arrows.dispose(); highlight(selected.key, false); }
    selected = null;
    selBar.hidden = true;
    if (!key) return;
    offerPen(null);
    const p = builds.get(key);
    if (!p) return;
    const arrows = new B.TransformNode("setas", scene);
    const opts: Piece[] = [];
    const isFence = p.t === "cerca" || p.t === "portao";
    if (p.t !== "telhado" && p.t !== "ameias") {
      const [[ax, az], [bx, bz]] = corners(p);
      const cx = (ax + bx) / 2, cz = (az + bz) / 2;
      const u = p.o === "x" ? new B.Vector3(1, 0, 0) : new B.Vector3(0, 0, 1);
      const nrm = p.o === "x" ? new B.Vector3(0, 0, 1) : new B.Vector3(1, 0, 0);
      const sgn = Math.sign((camera.position.x - cx) * nrm.x + (camera.position.z - cz) * nrm.z) || 1;
      const h = hint ?? new B.Vector3(bx, 0, bz);
      const nearB = Math.hypot(h.x - bx, h.z - bz) < Math.hypot(h.x - ax, h.z - az);
      const base = p.y + p.l * LEVEL, mid = base + LEVEL / 2;
      const cand: [Piece, B.Vector3, B.Vector3][] = [];
      if (p.l < 5 && !isFence) cand.push([{ ...p, t: "parede", l: p.l + 1 }, UP, new B.Vector3(cx, base + LEVEL + 0.6, cz)]);
      const along = (s: number): Piece => ({ ...p, t: "parede", e: undefined, i: p.i + (p.o === "x" ? s : 0), j: p.j + (p.o === "z" ? s : 0) });
      cand.push([along(-1), u.scale(-1), new B.Vector3(ax - u.x * 0.7, mid, az - u.z * 0.7)]);
      cand.push([along(1), u, new B.Vector3(bx + u.x * 0.7, mid, bz + u.z * 0.7)]);
      const [ex, ez] = nearB ? [bx, bz] : [ax, az];
      const ei = Math.round(ex / CELL), ej = Math.round(ez / CELL);
      const front: Piece = p.o === "x"
        ? { ...p, t: "parede", e: undefined, o: "z", i: ei, j: sgn > 0 ? ej : ej - 1 }
        : { ...p, t: "parede", e: undefined, o: "x", i: sgn > 0 ? ei : ei - 1, j: ej };
      cand.push([front, nrm.scale(sgn), new B.Vector3(ex + nrm.x * sgn * 0.9, mid, ez + nrm.z * sgn * 0.9)]);
      for (const [np, dir, at] of cand) {
        if (np.l === 0) np.y = wallGround(np, groundY);  // no chão, cada parede assenta no terreno
        if (builds.has(pieceKey(np)) || !onLandPiece(np) || byLandmark(np) || pens?.crossed(np)) continue;
        makeArrow(arrows, dir, at, opts.length);
        opts.push(np);
      }
    }
    selected = { key, arrows, opts };
    highlight(key, true);
    const what = pieceName(p);
    selTxt.textContent = p.t === "telhado" || p.t === "ameias" ? `${what}.`
      : opts.length ? `${what}: toca numa seta para acrescentar ${p.m ? "um muro (2 pedra)" : "uma parede (2 madeira)"}.` : `${what}: não há onde acrescentar.`;
    // quem disse que não, ou só aprendeu depois, ainda pode fazer a cerca a partir daqui
    $("sel-cerca").hidden = !enclosureOf(p);
    selBar.hidden = false;
  }
  $("sel-cerca").addEventListener("click", () => {
    const p = selected && builds.get(selected.key);
    select(null);
    if (p) offerPen(p);
  }, { signal });
  const addFromArrow = (n: number) => {
    const np = selected?.opts[n];
    if (!np) return;
    if (!inv.pay(wallCost(np))) { say(np.m ? "Precisas de 2 pedra para mais um muro." : "Precisas de 2 madeira para mais uma parede."); return; }
    clearGround([np]);
    builds.add(np);
    saveBuilds([pieceChunk(np)]);
    const [[ax, az], [bx, bz]] = corners(np);
    // a nova parede fica escolhida, para se continuar a construir; o canto segue para a ponta mais afastada
    const old = corners(builds.get(selected!.key)!);
    const farB = Math.min(...old.map(([x, z]) => Math.hypot(x - bx, z - bz))) > Math.min(...old.map(([x, z]) => Math.hypot(x - ax, z - az)));
    select(pieceKey(np), farB ? new B.Vector3(bx, 0, bz) : new B.Vector3(ax, 0, az));
    lookForPen(np);
  };
  $("sel-tirar").addEventListener("click", () => {
    if (!selected) return;
    const wall = builds.get(selected.key), open = wall && pens ? pens.ofWall(wall) : [];
    if (open.some(pen => pen.residents.length)) { say("Há animais nesta cerca. Leva-os contigo primeiro, no botão Animais."); return; }
    const p = builds.remove(selected.key);
    selected.arrows.dispose();
    selected = null;
    selBar.hidden = true;
    if (!p) return;
    const back = p.t === "telhado" ? 4 : p.t === "portao" ? 0 : 1;   // o portão foi de graça
    const res = pieceRes(p);
    inv.add(res, back);
    for (const pen of open) { inv.add("comida", pens!.collect(pen)); pens!.dissolve(pen); }
    animalsUI?.refresh();
    saveBuilds([pieceChunk(p)]);
    say((back ? `Retiraste a peça: +${back} ${res}.` : "Retiraste o portão.") + (open.length ? " Deixou de ser uma cerca." : ""));
  }, { signal });
  $("sel-fechar").addEventListener("click", () => select(null), { signal });
  scene.onPointerObservable.add(pi => {
    if (pi.type !== B.PointerEventTypes.POINTERTAP || placing || climb || realm) return;
    const hit = scene.pick(scene.pointerX, scene.pointerY, m => m.isEnabled() && m.metadata && (m.metadata.build || m.metadata.arrow !== undefined));
    const md = hit?.pickedMesh?.metadata;
    if (md?.arrow !== undefined) addFromArrow(md.arrow);
    else if (md?.build) select(md.build, hit!.pickedPoint ?? undefined);
    else select(null);
  });

  // ---------- Bandeiras ----------
  // A lista vem do jogo gravado e volta a gravar-se mesmo com as bandeiras desligadas, para não se perderem
  const flags: FlagSave[] = [...(saved?.bandeiras ?? [])];
  const flagModels = new FlagModels(scene, floorY);
  landmarks.onHill = () => { flagModels.settle(); if (fire) fire.node.position.y = floorY(fire.x, fire.z); };
  if (FEATURES.bandeiras) flags.forEach(f => flagModels.add(f));
  $("perde-bandeiras").hidden = !FEATURES.bandeiras;
  const flagsUI = !FEATURES.bandeiras ? null : mountFlagsUI(flags, signal, {
    open: () => { craftUI.close(); showOptions(false); questsUI.close(); helpUI.close(); animalsUI?.close(); mapUI.close(); stopPlacing(); select(null); },
    distance: f => Math.hypot(terrain.gap(pos.x, f.x), f.z - pos.z),
    rename: () => saveSoon(),
    travel: async f => {
      say("A viajar…");
      await arrive(f.x, f.z);
      // cai ao lado da bandeira, em terra e do mesmo lado das paredes que ela
      const spots = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [f.x + Math.cos(i * 0.785) * 1.5, f.z + Math.sin(i * 0.785) * 1.5]);
      const [x, z] = spots.find(([sx, sz]) => terrain.isLand(sx, sz) && !builds.blocks(f.x, f.z, sx, sz, 0.45)) ?? [f.x, f.z];
      await jumpTo(x, z);
      say(`Chegaste à bandeira: ${f.nome}`);
    },
    remove: f => {
      flags.splice(flags.indexOf(f), 1);
      flagModels.remove(f);
      flagsUI?.refresh();
      inv.add("madeira", 2);
      say("Retiraste a bandeira: +2 madeira");
    },
  });
  function plantFlag() {
    let x = pos.x + Math.sin(heading) * 1.6, z = pos.z + Math.cos(heading) * 1.6;
    if (!firm(x, z) || rocket.near(x, z) || builds.blocks(pos.x, pos.z, x, z, 0.45)) { x = pos.x; z = pos.z; }
    if (airborne || !firm(x, z)) { say("As bandeiras plantam-se em terra firme."); return; }
    if (terrain.deck(x, z) !== null) { say("Aqui não: esta cidade volta para o fundo do mar."); return; }
    if (flags.some(f => Math.hypot(f.x - x, f.z - z) < 3)) { say("Já tens uma bandeira aqui."); return; }
    if (!inv.pay(FLAG_OPTION.cost)) return;
    for (const it of veg.inside(x - 0.6, z - 0.6, x + 0.6, z + 0.6)) if (it.kind !== "nascente") take(it);
    const f: FlagSave = { x, z, nome: whereIs(x, z).replace(/^Em /, ""), cor: nextColor(flags) };
    flags.push(f);
    flagModels.add(f);
    flagsUI?.refresh();
    saveSoon();
    say(`Bandeira plantada: ${f.nome}`);
  }

  // ---------- O que já se conhece do mapa ----------
  const known = saved ? await loadExplored() : null;
  const explored = new Explored(terrain, known);

  // ---------- Painel de desafios ----------
  // O esconderijo do dragão é sorteado em cada jogo novo (e também num jogo gravado antes de haver dragão)
  const dragonSpot = saved?.dragao && HIDEOUTS[saved.dragao.sitio] ? saved.dragao.sitio : Math.floor(Math.random() * HIDEOUTS.length);
  const [lairLat, lairLon, findAt] = HIDEOUTS[dragonSpot];
  const lair = azores.fromLatLon(lairLat, lairLon);
  let aim: ChallengeId | null = CHALLENGES.find(c => c.id === saved?.bussola)?.id ?? null;   // para onde aponta a bússola
  // Os desafios a que se apontou a bússola antes de os descobrir. Num jogo de antes desta regra, o que já estava apontado não perde nada.
  const aided = new Set<string>(saved?.comBussola ?? []);
  let tracked: ChallengeId | null = CHALLENGES.find(c => c.id === saved?.radar && !seen.has(c.id))?.id ?? null;   // o que o radar segue; null é o mais próximo
  const deeds = deedsFrom(saved);
  const auraNow = () => totalAura(seen, aided, deeds);
  // km até um desafio contar como encontrado. A Lua não fica em sítio nenhum.
  const questDistance = (id: ChallengeId) => id === "dragao"
    ? Math.max(0, Math.hypot(terrain.gap(pos.x, lair.x), lair.z - pos.z) - findAt) : landmarks.distance(id, pos.x, pos.z);
  const track = (id: ChallengeId | null) => { tracked = id; saveSoon(); };
  const questsUI = mountChallengesUI(seen, aided, deeds, inv, signal, {
    open: () => { craftUI.close(); showOptions(false); flagsUI?.close(); animalsUI?.close(); helpUI.close(); mapUI.close(); stopPlacing(); select(null); },
    made: () => say("Bússola pronta! Agora escolhe um desafio."),
    target: () => aim,
    point: id => {
      aim = id;
      if (id && !seen.has(id)) aided.add(id);
      saveSoon();
      if (id) say(`A bússola aponta para: ${CHALLENGES.find(c => c.id === id)!.name}`);
    },
    distance: questDistance,
    radar: () => tracked,
    track: id => {
      track(id);
      radarUI.update();
      if (id) { screenUI.showRadar(); say(`O radar procura: ${CHALLENGES.find(c => c.id === id)!.name}`); }
    },
  });
  const radarUI = mountRadarUI(seen, signal, { distance: questDistance, chosen: () => tracked, choose: track });
  const discover = (id: ChallengeId) => {
    const got = gain(auraOf(id, aided.has(id)), () => { seen.add(id); if (tracked === id) tracked = null; });
    saveNow();
    say(CHALLENGES.find(c => c.id === id)!.found + got, true);
  };
  // Faz o que dá Aura e devolve o que acrescentar ao aviso
  function gain(points: number, change: () => void) {
    const before = auraLevel(auraNow()).level;
    change();
    questsUI.refresh();
    auraUI.refresh(auraNow());
    const { level } = auraLevel(auraNow());
    return ` +${points} Aura` + (level === before ? "" : `. Subiste de nível: ${level.name}!`);
  }
  function didDeed(id: DeedId) {
    const deed = DEEDS.find(d => d.id === id);
    if (!deed || !deeds.due(id)) return "";
    saveSoon();
    return gain(deed.points, () => deeds.add(id));
  }

  // ---------- Ver Aura ----------
  // A câmara chega-se ao boneco, de frente, e ele faz o movimento do nível em que está. Ao sair, volta tudo ao que era.
  const auraUI = mountAuraUI(signal, { toggle: () => (aura ? closeAura() : openAura()), close: () => closeAura() });
  auraUI.refresh(auraNow());
  let aura: { t: number; alpha: number; radius: number; height: number; was: { alpha: number; beta: number; radius: number } } | null = null;
  function openAura() {
    if (aura || airborne && !flight.active) return;
    if (flight.active) { say("Primeiro aterra o avião."); return; }
    if (team?.riding) { say("Desce primeiro da carroça."); return; }
    if (riding?.on) { say(`Desce primeiro d${riding.name}.`); return; }
    craftUI.close(); showOptions(false); flagsUI?.close(); questsUI.close(); helpUI.close(); animalsUI?.close(); mapUI.close(); stopPlacing(); select(null);
    toast.hidden = true;
    const tall = 3.3 * def.size * PLAYER_SCALE, tan = Math.tan(camera.fov / 2);
    // o boneco ocupa pouco mais de metade da altura, e os braços abertos cabem num telemóvel de pé
    const radius = Math.max(tall / (2 * tan * 0.55), tall * 0.95 / (2 * tan * engine.getAspectRatio(camera)));
    aura = { t: 0, radius, height: tall * 0.42, alpha: camera.alpha + freeSide(radius), was: { alpha: camera.alpha, beta: wantBeta, radius: camera.radius } };
    camera.lowerRadiusLimit = 2;
    auraUI.show(true);
  }
  function closeAura() {
    if (!aura) return;
    camera.lowerRadiusLimit = 6;
    camera.alpha = aura.was.alpha; camera.radius = aura.was.radius;
    camera.beta = wantBeta = setBeta = aura.was.beta;
    aura = null;
    auraUI.show(false);
  }
  // Quanto é preciso rodar a câmara para não ficar nada entre ela e o boneco. Sem nenhum lado livre, vai para o mais desafogado.
  function freeSide(radius: number) {
    const beasts = [team?.animal ? { x: team.x, z: team.z } : null, ...(flock?.list ?? [])].filter(b => !!b);
    const reach = (a: number) => {
      const cx = Math.cos(a), cz = Math.sin(a), end = radius + 0.5;
      let x = pos.x, z = pos.z;
      for (let d = 0.4; d <= end; d += 0.4) {
        const px = pos.x + cx * d, pz = pos.z + cz * d;
        if (terrain.heightAt(px, pz) - pos.y > 0.5 || beasts.some(b => Math.hypot(b.x - px, b.z - pz) < 1.6)
          || builds.blocks(x, z, px, pz, 0.4) || landmarks.blocks(x, z, px, pz) || dragon.blocks(x, z, px, pz) || rocket.blocks(x, z, px, pz)
          || (d > 0.7 && veg.inside(px - 0.8, pz - 0.8, px + 0.8, pz + 0.8).some(it => it.kind !== "nascente"))) return d;
        x = px; z = pz;
      }
      return Infinity;
    };
    let best = 0, far = 0;
    for (let i = 0; i < 16 && far < Infinity; i++) {
      const by = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 8, d = reach(camera.alpha + by);
      if (d > far) { far = d; best = by; }
    }
    return best;
  }
  function stepAura(a: NonNullable<typeof aura>, dt: number) {
    a.t += dt;
    if (a.t > 1.5) return;       // depois de chegar, o jogador pode rodar e aproximar a câmara
    const k = Math.min(1, dt * 6);
    camera.alpha += (a.alpha - camera.alpha) * k;
    camera.radius += (a.radius - camera.radius) * k;
    wantBeta += (1.4 - wantBeta) * k;
    heading = turn(heading, Math.atan2(Math.cos(a.alpha), Math.sin(a.alpha)), dt * 8);
  }

  // ---------- Gravar e retomar ----------
  let ended = false;          // depois de "Recomeçar" já não se grava nada desta ronda
  let saveTimer = 0;
  const snapshot = (): PlayerSave => ({
    formato: SAVE_FORMAT, mapa: mapId, nome: name, personagem: pick, personagemId: def.id,
    // a voar grava-se o sítio de onde se levantou, para nunca se retomar o jogo no meio do mar
    pos: flight.active ? { x: flight.from.x, y: 0, z: flight.from.z } : { x: pos.x, y: pos.y, z: pos.z }, direcao: heading, percorrido: distance,
    inventario: inv.toJSON(), fogueira: fire ? { x: fire.x, z: fire.z } : null,
    dragao: { sitio: dragonSpot, encontrado: dragon.awake },
    vistos: [...seen].filter(id => id !== "dragao"),
    bussola: aim,
    comBussola: [...aided],
    radar: tracked,
    bandeiras: flags,
    foguetao: rocketSite,
    animal: team ? team.save() : saved?.animal,
    seguem: flock ? flock.save() : saved?.seguem,
    cercas: pens ? pens.save() : saved?.cercas,
    montada: riding ? riding.save() : saved?.montada && { ...saved.montada, montado: null },
    habilidades: skills.toJSON(), andouCarroca: skills.progress.carroca, voos: skills.progress.voos,
    feitos: deeds.save(),
    bola: ballOn,
    feijao: FEATURES.feijao ? { fase: beanStage, ovo: hen ? hen.save() : null } : saved?.feijao,
    atualizado: Date.now(),
  });
  const saveMap = () => { const bits = ended ? null : explored.pending(); if (bits) void saveExplored(bits); };
  const saveNow = () => {
    clearTimeout(saveTimer); saveTimer = 0;
    saveMap();
    return ended ? Promise.resolve() : savePlayer(snapshot());
  };
  // junta várias mudanças seguidas (por exemplo, fabricar gasta e ganha coisas) numa só gravação
  function saveSoon() {
    if (ended || saveTimer) return;
    saveTimer = window.setTimeout(saveNow, 400);
  }
  // quando se sai da página ou se muda de separador, grava logo
  document.addEventListener("visibilitychange", () => { if (document.hidden) saveNow(); }, { signal });
  window.addEventListener("pagehide", saveNow, { signal });

  // ---------- Desafios: o dragão dos Açores e os marcos do mundo ----------
  const crater = buildCrater(scene, azores);
  const dragon = buildDragon(scene, lair.x, lair.z, groundY, !!saved?.dragao?.encontrado);
  veg.clear(lair.x - 4, lair.z - 4, lair.x + 4, lair.z + 4);

  // ---------- Animais e carroça ----------
  // As manadas nascem sempre nos mesmos sítios; não se gravam. Não entram no mar, nas paredes, nos marcos nem no covil do dragão.
  type Free = (x0: number, z0: number, x1: number, z1: number) => boolean;
  const clearPath = (x0: number, z0: number, x1: number, z1: number, gates = false) => firm(x1, z1) && !builds.blocks(x0, z0, x1, z1, 0.6, gates) && !rocket.near(x1, z1);
  const herdFree: Free = (x0, z0, x1, z1) => clearPath(x0, z0, x1, z1, true) && !landmarks.occupied(x1, z1);
  // o animal do jogador vai com ele até aos marcos, só não os atravessa
  const teamFree: Free = (x0, z0, x1, z1) => clearPath(x0, z0, x1, z1) && !landmarks.blocks(x0, z0, x1, z1) && !dragon.blocks(x0, z0, x1, z1);
  const animals = new AnimalModels(scene);
  const herds = FEATURES.animais ? new Herds(terrain, animals, { height: groundY, free: herdFree }, { x: lair.x, z: lair.z, r: 16 }) : null;
  // o animal que puxa a carroça, os outros que seguem o jogador e as cercas
  const team = herds && FEATURES.carrocas ? new Team(scene, animals, { height: floorY, free: teamFree }, 1.07 * def.size * PLAYER_SCALE) : null;
  const flock = team ? new Flock(animals, { height: floorY, free: teamFree }) : null;
  // dentro de uma cerca os animais não passam o portão
  const penFree: Free = (x0, z0, x1, z1) => terrain.isLand(x1, z1) && !builds.blocks(x0, z0, x1, z1, 0.6, true);
  const pens = team && FEATURES.cercas ? new Pens(animals, { height: groundY, free: penFree }) : null;
  // o cavalo ou o T-Rex em que o jogador vai montado. O T-Rex não cabe nas portas nem nos portões.
  const rexFree: Free = (x0, z0, x1, z1) => firm(x1, z1) && !builds.blocks(x0, z0, x1, z1, 1.3, "tudo") && !rocket.near(x1, z1, 1.6)
    && !landmarks.blocks(x0, z0, x1, z1) && !dragon.blocks(x0, z0, x1, z1);
  const riding = team && FEATURES.montar ? new Riding(scene, { height: floorY, free: teamFree }, { height: floorY, free: rexFree }, 1.07 * def.size * PLAYER_SCALE) : null;
  const cartBtn = $("carroca"), rideBtn = $("montar");
  $("perde-animal").hidden = !team;
  function refreshCart() {
    cartBtn.hidden = !team?.ready || !!riding?.on;
    setButton(cartBtn, team?.riding ? "descer" : "subir", team?.riding ? "Descer" : "Subir à carroça");
    const steed = riding?.on ?? nextSteed();
    rideBtn.hidden = !steed || !!team?.riding;
    if (steed) setButton(rideBtn, riding!.on ? (steed === "trex" ? "apearTrex" : "apear") : steed, riding!.on ? "Descer" : steed === "trex" ? "Montar o T-Rex" : "Montar o cavalo");
  }
  const following = () => (team?.animal ? 1 : 0) + (flock?.list.length ?? 0) + (riding?.horse ? 1 : 0);
  const freed = new WeakSet<Animal>();         // os que já foram do jogador e ele soltou
  function tame(b: Beast) {
    if (!team || !flock || !herds) return;
    const the = capital(theSpecies(b.a.id));
    if (following() >= MAX_FOLLOWERS) { say(`Já levas ${MAX_FOLLOWERS} animais. Deixa-os numa cerca ou solta um, no botão Animais.`); return; }
    if (!inv.pay(TAME_COST)) { say(`${the} quer comida: apanha bagas num arbusto e volta cá.`); return; }
    herds.take(b);
    const pull = SPECIES[b.a.id].pull, puller = pull && !team.animal;
    if (puller) team.setAnimal(b.a, b.x, b.z, b.heading);
    else flock.add(b.a, b.x, b.z, b.heading);
    // um animal que já foi domado e solto não volta a contar
    const got = freed.has(b.a) ? "" : didDeed("domar");
    herdChanged();
    say(`${the} vai seguir-te! ` + (!puller ? `Levas ${following()} de ${MAX_FOLLOWERS} animais.` : team.ready ? `Na carroça, ${pull.what}.` : "Faz uma carroça (em Fabricar, Viagem) para ser puxada.")
      + (riding && b.a.id === "cavalo" && skills.has("montar") ? " E podes montá-lo." : "") + got);
  }
  function herdChanged() { refreshCart(); findTarget(); animalsUI?.refresh(); saveSoon(); }

  // ---------- Cercas ----------
  // Só para quem tem a habilidade de pecuária: sem ela o jogo nem repara que as paredes fecham um espaço
  const enclosureOf = (p: Piece): Enclosure | null => !pens || !skills.has("pecuaria") ? null
    : findEnclosure(builds, p, (i, j) => pens.holds(i, j), e => {
      const gap: Piece = { ...e, t: "parede", l: 0, y: 0 };
      return onLandPiece(gap) && !byLandmark(gap);
    });
  let offered: Piece | null = null;
  const refused = new Set<string>();             // espaços a que já se disse que não, para não insistir
  function offerPen(p: Piece | null) {
    offered = p;
    $("cerca").hidden = !p;
  }
  function lookForPen(p: Piece) {
    const enc = enclosureOf(p);
    if (!enc || refused.has(enc.id)) return;
    select(null);
    toast.hidden = true;   // no telemóvel tapava a pergunta
    offerPen(p);
  }
  $("cerca-nao").addEventListener("click", () => {
    const enc = offered && enclosureOf(offered);
    if (enc) refused.add(enc.id);
    offerPen(null);
  }, { signal });
  $("cerca-sim").addEventListener("click", () => {
    const enc = offered && enclosureOf(offered);
    offerPen(null);
    if (!enc || !pens) return;
    const walls = [...enc.walls];
    const gate = enc.gate && pieceKey({ ...enc.gate, t: "parede", l: 0, y: 0 });
    if (enc.gate && !builds.has(gate!)) {
      const p: Piece = { t: "parede", o: enc.gate.o, i: enc.gate.i, j: enc.gate.j, l: 0, y: 0 };
      p.y = wallGround(p, groundY);
      clearGround([p]);
      builds.add(p); walls.push(p);
    }
    for (const w of walls.filter(w => canChange(builds, w))) builds.change(pieceKey(w), pieceKey(w) === gate ? "portao" : "cerca");
    for (const [i, j] of enc.cells) for (const it of veg.inside(i * CELL, j * CELL, (i + 1) * CELL, (j + 1) * CELL)) if (it.kind !== "nascente") take(it);
    saveBuilds(walls.map(pieceChunk));
    const pen = pens.create(enc.cells);
    const got = deeds.fence(enc.cells) ? didDeed("cerca") : "";
    herdChanged();
    say(`Agora é uma cerca! Traz até ${pens.capacity(pen)} animais: aqui dentro dão-te comida.${got}`, true);
  }, { signal });

  // Os que se deixam na cerca com o botão de ação: todos, menos o que puxa a carroça
  const toLeave = (): FollowerRow[] => followers().filter(f => !f.pulls && !f.ridden);
  const canRide = (id: SpeciesId) => !!riding && !riding.on && !team!.riding && skills.has("montar") && !!SPECIES[id].ride;
  const followers = (): FollowerRow[] => [
    ...(riding?.horse ? [{ id: riding.horse.id, pulls: false, ridden: true, canPull: false, canRide: false, ref: null }] : []),
    ...(team?.animal ? [{ id: team.animal.id, pulls: !!team.ready, ridden: false, canPull: false, canRide: canRide(team.animal.id), ref: null }] : []),
    ...(flock?.list ?? []).map(f => ({ id: f.a.id, pulls: false, ridden: false, canPull: !!team?.hasCart && !!SPECIES[f.a.id].pull, canRide: canRide(f.a.id), ref: f })),
  ];
  // tira um animal da fila (ref null: o que puxa a carroça) e diz onde ele está
  function detach(row: FollowerRow) {
    const f = row.ref as Follower | null;
    if (!f) return team!.letGo(pos.x, pos.z)!;
    flock!.remove(f);
    f.a.root.setEnabled(true);
    return f.away ? { a: f.a, x: pos.x, z: pos.z, heading } : f;
  }
  const busyRiding = (row: FollowerRow) => {
    if (row.ridden) { say("Desce primeiro do cavalo."); return true; }
    if (!team?.riding || row.ref) return false;
    say("Desce primeiro da carroça.");
    return true;
  };
  function leaveInPen(pen: Pen, rows: FollowerRow[]) {
    if (!pens) return;
    const go = rows.slice(0, pens.room(pen));
    if (!go.length) { say(`Esta cerca está cheia: leva ${pens.capacity(pen)} animais. Faz outra ou uma maior.`); return; }
    if (go.some(busyRiding)) return;
    for (const row of go) { const f = detach(row); pens.put(pen, row.id, f); }
    herdChanged();
    say(`${go.length > 1 ? `${go.length} animais ficaram` : `${capital(theSpecies(go[0].id))} ficou`} na cerca. Dá ${pens.rate(pen)} comida por minuto.`
      + (go.length < rows.length ? " Os outros já não cabem." : ""));
  }

  // ---------- Montar ----------
  // O que o botão propõe: o último em que se montou, se ainda cá estiver
  function nextSteed(): SteedId | null {
    if (!riding || !skills.has("montar")) return null;
    const horse = followers().some(f => SPECIES[f.id].ride);
    return riding.hasRex && (riding.last === "trex" || !horse) ? "trex" : horse ? "cavalo" : null;
  }
  function rideHorse(row?: FollowerRow) {
    row ??= followers().find(f => f.canRide);
    if (!row || !canStartRide()) return;
    const pulled = !row.ref, { a, x, z, heading: h } = detach(row);
    riding!.mountHorse(a, pulled);
    if (Math.hypot(x - pos.x, z - pos.z) < 16 && teamFree(pos.x, pos.z, x, z)) { pos.set(x, groundY(x, z), z); heading = h; }
    stopPlacing(); herdChanged();
  }
  function rideRex(news = "") {
    if (!canStartRide()) return;
    const at = riding!.mountRex(pos.x, pos.z, heading);
    if (!at) { say("Não há espaço para o T-Rex aqui."); return; }
    pos.set(at.x, groundY(at.x, at.z), at.z);
    heading = at.heading;
    stopPlacing(); herdChanged();
    const got = didDeed("trex");
    if (news || got) say((news || "Montaste o T-Rex!") + got, !!news);
  }
  function rideRexFromPack(r: Mountable) {
    if (!riding?.addRex(r.which, r.x, r.z, r.heading)) return;
    landmarks.lendRex(r.which);
    rideRex("Montaste um T-Rex! Agora vai contigo para todo o lado.");
    saveNow();
  }
  function canStartRide() {
    if (!riding || riding.on || team!.riding || airborne) return false;
    if (terrain.isLand(pos.x, pos.z)) return true;
    say("Volta para terra para montares.");
    return false;
  }
  function getOff() {
    if (!riding?.on) return;
    const { x, z, horse } = riding.dismount(pos.x, pos.z, heading);
    if (horse) {
      if (riding.pulled && !team!.animal) team!.setAnimal(horse, pos.x, pos.z, heading);
      else flock!.add(horse, pos.x, pos.z, heading);
    }
    pos.set(x, groundY(x, z), z);
    stopPlacing(); herdChanged();
  }
  function toggleRide() {
    if (riding?.on) getOff();
    else if (nextSteed() === "trex") rideRex();
    else rideHorse();
  }
  rideBtn.addEventListener("click", toggleRide, { signal });
  // ao viajar depressa ou a voar, os animais ficam para trás e aparecem onde se chegar
  function leaveAnimals() {
    getOff();
    team?.leaveBehind(); flock?.leaveBehind(); riding?.leaveBehind();
    refreshCart();
  }

  const animalsUI = !team || !flock ? null : mountAnimalsUI(signal, {
    open: () => { craftUI.close(); showOptions(false); flagsUI?.close(); questsUI.close(); helpUI.close(); mapUI.close(); stopPlacing(); select(null); offerPen(null); },
    followers, max: MAX_FOLLOWERS,
    ride: rideHorse,
    rex: () => (riding?.hasRex ? { ridden: riding.on === "trex", canRide: !riding.on && !team.riding } : null),
    rideRex,
    releaseRex: () => {
      if (riding!.on === "trex") { say("Desce primeiro do T-Rex."); return; }
      riding!.dropRex(); landmarks.lendRex(null);
      herdChanged();
      say("O T-Rex voltou para o bando.");
    },
    pens: () => (pens?.list ?? []).map(pen => ({
      pen, place: whereIs(pen.x, pen.z).replace(/^Em /, "em ").replace(/^(\d)/, "a $1"), far: Math.hypot(terrain.gap(pos.x, pen.x), pen.z - pos.z),
      capacity: pens!.capacity(pen), rate: pens!.rate(pen), full: pens!.isFull(pen),
    })),
    nearPen: () => { const pen = pens?.at(pos.x, pos.z, 1.5); return !!pen && pens!.room(pen) > 0; },
    leave: row => { const pen = pens?.at(pos.x, pos.z, 1.5); if (pen) leaveInPen(pen, [row]); },
    release: row => {
      if (busyRiding(row)) return;
      const f = detach(row);
      freed.add(f.a);
      herds!.release(f.a, f.x, f.z, f.heading);
      herdChanged();
      say(`Soltaste ${theSpecies(row.id)}.`);
    },
    pull: row => {
      if (team.riding) { say("Desce primeiro da carroça."); return; }
      const f = detach(row), old = team.letGo(pos.x, pos.z);
      team.setAnimal(f.a, f.x, f.z, f.heading);
      if (old) flock.add(old.a, old.x, old.z, old.heading);
      herdChanged();
      say(`Agora é ${theSpecies(row.id)} que puxa a carroça.`);
    },
    bring: (pen, id) => {
      if (following() >= MAX_FOLLOWERS) return;
      const r = pens!.take(pen, id);
      if (!r) return;
      // se a cerca for longe, aparece ao pé do jogador
      if (SPECIES[id].pull && !team.animal) team.setAnimal(r.a, r.x, r.z, r.heading);
      else flock.add(r.a, r.x, r.z, r.heading);
      herdChanged();
      say(`${capital(theSpecies(id))} vai contigo.`);
    },
  });
  // ---------- Painel de ajuda ----------
  const helpUI = mountHelpUI(inv, signal, {
    open: () => { craftUI.close(); showOptions(false); flagsUI?.close(); questsUI.close(); animalsUI?.close(); mapUI.close(); stopPlacing(); select(null); offerPen(null); },
    state: () => {
      const mine = followers(), penned = !!pens?.list.some(p => p.residents.length);
      return {
        inv, skills, tamed: mine.length > 0 || penned, puller: mine.some(f => !!SPECIES[f.id].pull), horse: mine.some(f => f.id === "cavalo"),
        rex: !!riding?.hasRex, packSeen: seen.has("trex"), pen: !!pens?.list.length, penUsed: penned,
        cow: !!cowBehind(), bean: beanStage, hen: !!hen,
        fire: !!fire, flag: flags.length > 0, rocket: !!rocketSite, moon: seen.has("lua"),
      };
    },
    make: theme => craftUI.openAt(theme),
  });

  // Ao chegar a uma cerca recolhe-se a comida que lá está; quem lá fica recebe-a de vez em quando
  let lastPen: Pen | null = null, collected = 0;
  const collectFood = () => {
    const pen = pens && !airborne ? pens.at(pos.x, pos.z, 2.5) : null;
    if (pen && pen.food >= 1 && (pen !== lastPen || performance.now() - collected > 15000)) {
      const n = pens!.collect(pen);
      collected = performance.now();
      inv.add("comida", n);
      say(`+${n} comida, dos teus animais`);
    }
    lastPen = pen;
  };
  function toggleCart() {
    if (!team?.ready || airborne) return;
    if (!team.riding && !terrain.isLand(pos.x, pos.z)) { say("A carroça ficou em terra. Volta para a margem para subires."); return; }
    stopPlacing();
    let to: { x: number; z: number };
    if (team.riding) to = team.dismount(pos.x, pos.z);
    else {
      const seat = team.mount(pos.x, pos.z, heading);
      if (!seat) { say("Não há espaço para a carroça aqui."); return; }
      to = seat; heading = seat.heading;
      skills.progress.carroca = true;
    }
    pos.set(to.x, groundY(to.x, to.z), to.z);
    refreshCart(); findTarget(); saveSoon();
  }
  cartBtn.addEventListener("click", toggleCart, { signal });
  refreshCart();

  // ---------- Futebol ----------
  // O botão liga e desliga. Ligado, a bola está ao pé do jogador sempre que ele anda a pé em terra.
  const TRUNK: Partial<Record<Item["kind"], number>> = { rocha: 0.8, arbusto: 0, nascente: 0 };   // o resto são troncos
  const ball = !FEATURES.futebol ? null : new Ball(scene, {
    height: floorY, isLand: firm,
    free: (x0, z0, x1, z1) => !builds.blocks(x0, z0, x1, z1, WALL_GAP) && !landmarks.blocks(x0, z0, x1, z1) && !dragon.blocks(x0, z0, x1, z1) && !rocket.blocks(x0, z0, x1, z1),
    trunk: (x, z) => {
      const it = veg.nearest(x, z, 1.4), r = it ? TRUNK[it.kind] ?? 0.35 : 0;
      return it && r ? { x: it.x, z: it.z, r } : null;
    },
  });
  showBehind(scene, [...player.root.getChildMeshes(), ...(ball ? [ball.mesh] : [])]);
  let ballOn = !!saved?.bola;
  const ballBtn = $("futebol");
  const onFoot = () => !flight.active && !team?.riding && !riding?.on;
  const refreshBall = () => {
    ballBtn.hidden = !ball || !skills.has("futebol") || !onFoot();
    ballBtn.setAttribute("aria-pressed", String(ballOn));
  };
  function toggleBall() {
    if (!ball) return;
    ballOn = !ballOn;
    if (!ballOn) ball.hide();
    say(!ballOn ? "Guardaste a bola." : !terrain.isLand(pos.x, pos.z) ? "A bola aparece quando chegares a terra."
      : `Corre contra a bola para a levares. ${touch ? "O botão Chutar" : "A tecla E"} dá um chuto forte.`, false, ballOn ? 4000 : 2600);
    refreshBall(); findTarget(); saveSoon();
  }
  let kickSpeed = 0;            // a velocidade do boneco, que dá mais força ao chuto
  function kickBall() {
    if (!ball?.out) return;
    heading = ball.kick(pos.x, pos.z, heading, kickSpeed);
    player.kick(performance.now() / 1000);
    findTarget();
  }
  function updateBall(speed: number, dt: number) {
    if (!ball) return;
    kickSpeed = speed;
    const play = ballOn && skills.has("futebol") && onFoot() && !airborne && terrain.isLand(pos.x, pos.z);
    if (!play) { if (ball.out) ball.hide(); return; }
    if (!ball.out) ball.drop(pos.x, pos.z, heading);
    const back = ball.update(pos.x, pos.z, heading, speed, dt);
    if (back) say(back === "agua" ? "A bola caiu à água. Aqui tens outra vez." : "A bola ficou longe. Aqui tens outra vez.");
  }
  ballBtn.addEventListener("click", toggleBall, { signal });

  // ---------- Avião e mapa-mundo ----------
  const hasPlane = () => FEATURES.aviao && inv.has("aviao");
  const hasBoat = () => FEATURES.barco && inv.has("barco");
  const canSail = () => inv.has("jangada") || hasBoat();
  // aterra-se em terra, longe das paredes, dos marcos e do covil do dragão
  const flight = new Flight(scene, terrain, (x, z) => (!landmarks.occupied(x, z) || landmarks.canLand(x, z)) && !rocket.near(x, z, 3) && Math.hypot(x - lair.x, z - lair.z) > 6
    && ![[2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dz]) => builds.blocks(x - dx, z - dz, x + dx, z + dz, 0.6)), def.size * PLAYER_SCALE);
  const flyBtn = $("voar");
  let walkRadius = 0;           // a distância da câmara antes de levantar voo
  function refreshFlight() {
    flyBtn.hidden = !hasPlane() && !flight.active;
    setButton(flyBtn, flight.active ? "aterrar" : "voar", flight.active ? "Aterrar" : "Voar");
    if (!flight.active && walkRadius) { camera.radius = walkRadius; walkRadius = 0; }
  }
  inv.onChange(refreshFlight);
  function fly(dest: Destination | null) {
    if (!hasPlane()) return;
    stopPlacing(); select(null);
    if (!flight.active) { leaveAnimals(); walkRadius = camera.radius; }
    if (dest) void terrain.planet.need(dest.x, dest.z, 500);
    flight.takeOff(pos, heading, dest);
    airborne = 1; fallV = 0; fullSpeed = false;
    refreshFlight(); findTarget();
    if (dest) say(`Destino: ${dest.name}`);
    else say(`A voar! ${touch ? "O joystick vira" : "As setas viram"} para os lados e, para cima e para baixo, ${touch ? "sobe e desce" : "sobem e descem"}.${didDeed("pilotar")}`, false, 5000);
  }
  const findLand = () => (skills.canPilot ? "Procura terra para aterrar." : "Escolhe outro sítio no Mapa.");
  function toggleFlight() {
    if (!flight.active) {
      if (airborne) return;
      // quem não sabe pilotar escolhe para onde vai no mapa, e o avião leva-o
      if (skills.canPilot) fly(null); else mapUI.toggle();
      return;
    }
    if (!flight.descending && !flight.land(pos)) say(`Aqui só há água. ${findLand()}`);
  }
  flyBtn.addEventListener("click", toggleFlight, { signal });
  const mapUI = mountMapUI(terrain, explored, () => (FEATURES.bandeiras ? flags : []), signal, {
    open: () => { craftUI.close(); showOptions(false); flagsUI?.close(); questsUI.close(); helpUI.close(); animalsUI?.close(); stopPlacing(); select(null); },
    me: () => pos, hasPlane, fly,
  });
  refreshFlight();

  // ---------- Foguetão ----------
  // Fica pousado onde se fez até ser usado. Durante a viagem o jogador conta como estando ao pé dele:
  // quem recarregar a página a meio volta a encontrá-lo por usar.
  function askLaunch(v: boolean) {
    if (v && team?.riding) { say("Desce primeiro da carroça."); return; }
    if (v && riding?.on) { say(`Desce primeiro d${riding.name}.`); return; }
    launchBar.hidden = !v;
    if (v) actionBtn.hidden = true;
  }
  function placeRocket() {
    if (rocketSite || !inv.canPay(ROCKET_OPTION.cost)) return;
    const site = airborne ? null : rocket.findSite(pos.x, pos.z, heading, (x, z) => terrain.isLand(x, z) && !landmarks.occupied(x, z)
      && Math.hypot(x - lair.x, z - lair.z) > 6 && !builds.blocks(pos.x, pos.z, x, z, 0.6)
      && !flags.some(f => Math.hypot(f.x - x, f.z - z) < 1.5) && !(fire && Math.hypot(fire.x - x, fire.z - z) < 2));
    if (!site) { say("O foguetão precisa de um sítio plano e livre, em terra."); return; }
    rocketSite = site;
    inv.pay(ROCKET_OPTION.cost);
    for (const it of veg.inside(site.x - 3, site.z - 3, site.x + 3, site.z + 3)) if (it.kind !== "nascente") take(it);
    rocket.put(site);
    findTarget(); saveNow();
    say("Foguetão pronto! Quando quiseres, entra.");
  }
  const cameraWas = { radius: 0, alpha: 0, beta: 0 };
  function launchRocket() {
    if (!rocketSite || rocket.flying || !target || !("rocket" in target)) return;
    const { x, z } = rocketSite;
    askLaunch(false); stopPlacing(); select(null);
    craftUI.close(); showOptions(false); flagsUI?.close(); questsUI.close(); helpUI.close(); animalsUI?.close(); mapUI.close();
    keys.clear();
    cameraWas.radius = camera.radius; cameraWas.alpha = camera.alpha; cameraWas.beta = camera.beta;
    player.root.scaling.setAll(0.0001);   // está lá dentro
    player.shadow.setEnabled(false);
    document.body.classList.add("a-viajar");
    saveNow();
    rocket.launch(() => buildSpace(engine, terrain.planet, $("mapa-img").dataset.src!, x, z));
  }
  function rocketLanded() {
    rocketSite = null;
    player.root.scaling.setAll(def.size * PLAYER_SCALE);
    player.shadow.setEnabled(true);
    camera.radius = cameraWas.radius; camera.alpha = cameraWas.alpha; camera.beta = cameraWas.beta;
    scene.fogColor = sky; scene.clearColor = B.Color4.FromColor3(sky);
    document.body.classList.remove("a-viajar");
    findTarget();
    discover("lua");
  }
  // um passo da viagem, enquanto se vê a Terra: a câmara segue o foguetão e o céu escurece com a altura
  function rideRocket(dt: number) {
    camera.radius += (30 - camera.radius) * Math.min(1, dt * 1.5);
    camera.target.copyFrom(rocket.center);
    clearView(dt);
    const c = B.Color3.Lerp(sky, B.Color3.FromHexString("#070b1d"), rocket.dark);
    scene.fogColor = c; scene.clearColor = B.Color4.FromColor3(c);
    ground3d.update(pos); veg.update(pos);
  }
  $("partida-sim").addEventListener("click", launchRocket, { signal });
  $("partida-nao").addEventListener("click", () => { askLaunch(false); findTarget(); }, { signal });
  rocketBtn.addEventListener("click", async () => {
    if (!rocketSite) return;
    const { x, z } = rocketSite;
    await arrive(x, z);
    const spots = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + Math.cos(i * 0.785) * 3.2, z + Math.sin(i * 0.785) * 3.2]);
    const [sx, sz] = spots.find(([a, b]) => terrain.isLand(a, b) && !builds.blocks(x, z, a, b, 0.45)) ?? spots[0];
    await jumpTo(sx, sz);
    say("De volta ao foguetão.");
  }, { signal });

  // ---------- Pé de feijão e castelo dos gigantes ----------
  // Troca-se uma vaca pelos feijões, plantam-se no canteiro ao lado e sobe-se. Enquanto se está lá em cima o jogador
  // conta como estando ao pé do canteiro: quem recarregar a página volta a encontrar-se cá em baixo.
  function beanAction(): BeanAction | null {
    if (!beanAt || performance.now() < growing) return null;
    const x = pos.x - beanAt.x, z = pos.z - beanAt.z;
    if (beanStage !== "nada" && Math.hypot(x, z) < 4) return beanStage === "feijoes" ? "plantar" : "subir";
    if (Math.hypot(x - TRADER.x, z - TRADER.z) > 3.4) return null;
    return beanStage === "nada" && cowBehind() ? "trocar" : "falar";
  }
  function cowBehind() { return followers().find(f => f.id === "vaca"); }
  function setBeanStage(stage: BeanStage, grow = false) {
    beanStage = stage;
    landmarks.setBean(stage, grow);
    if (stage !== "nada" && beanAt && !soldCow) {        // a vaca da troca fica a pastar ao pé do velhote
      soldCow = animals.create("vaca");
      stand(soldCow.root, { height: groundY, free: () => true }, beanAt.x + COW.x, beanAt.z + COW.z, COW.heading, 0.6);
    }
  }
  function useBean(what: BeanAction) {
    if (what === "falar") {
      say(beanStage === "nada" ? "Troco estes feijões mágicos por uma vaca! Doma uma e traz-ma cá." : beanStage === "feijoes" ? "Planta os feijões ali no canteiro, e vais ver!"
        : hen ? "Que rica galinha! E a tua vaca está ótima, como vês." : "Lá em cima vivem gigantes. Quando um deixar de ressonar, fica quieto!", false, 5000);
    } else if (what === "trocar") {
      const cow = cowBehind();
      if (!cow || busyRiding(cow)) return;
      detach(cow).a.dispose();
      setBeanStage("feijoes");
      herdChanged(); saveNow();
      say("Trocaste a vaca por feijões mágicos! Planta-os no canteiro.", true);
    } else if (what === "plantar") {
      setBeanStage("plantado", true);
      growing = performance.now() + GROW * 1000;
      // cresce onde se está: um passo atrás
      const a = Math.atan2(pos.x - beanAt!.x, pos.z - beanAt!.z);
      pos.x = beanAt!.x + Math.sin(a) * 3.4; pos.z = beanAt!.z + Math.cos(a) * 3.4;
      findTarget(); saveNow();
      say("Está a crescer… até ao céu!", true);
    } else climbUp();
  }
  const CLIMB_TOP = 60;
  function climbUp() {
    if (team?.riding) { say("Desce primeiro da carroça."); return; }
    if (riding?.on) { say(`Desce primeiro d${riding.name}.`); return; }
    askLaunch(false); stopPlacing(); select(null); offerPen(null);
    craftUI.close(); showOptions(false); flagsUI?.close(); questsUI.close(); helpUI.close(); animalsUI?.close(); mapUI.close();
    keys.clear();
    document.body.classList.add("nos-gigantes", "a-subir");
    player.shadow.setEnabled(false);
    toast.hidden = true;
    saveNow();
    climb = { t: 0, up: true, angle: Math.atan2(pos.z - beanAt!.z, pos.x - beanAt!.x), done: () => {} };
  }
  // um passo da subida ou da descida, à volta do pé de feijão
  function stepClimb(c: NonNullable<typeof climb>, dt: number) {
    const { x, z } = beanAt!, base = terrain.heightAt(pos.x, pos.z), curtain = $("cortina"), LONG = c.up ? 4 : 2.6;
    c.t = Math.min(LONG, c.t + dt);
    const k = c.t / LONG, h = CLIMB_TOP * (c.up ? k ** 1.5 : (1 - k) ** 1.6), a = c.angle + h * 0.13;
    const r = 1.9 + Math.max(0, 1 - h / 3) * 1.5;
    player.root.position.set(x + Math.cos(a) * r, base + h, z + Math.sin(a) * r);
    player.root.rotation.set(0, Math.atan2(-Math.cos(a), -Math.sin(a)), 0);
    player.animate(h * 2.2, 1, performance.now() / 1000);
    camera.target.copyFrom(B.Vector3.Lerp(camera.target, player.root.position.add(new B.Vector3(0, 1, 0)), Math.min(1, dt * 8)));
    clearView(dt);
    landmarks.animate(performance.now() / 1000, dt, pos.x, pos.z, pos.y);
    if (c.up && c.t > LONG - 0.7) curtain.classList.add("fechada");
    if (c.t < LONG) return;
    climb = null;
    if (c.up) setTimeout(openRealm); else { player.shadow.setEnabled(true); backOnGround(); c.done(); }
  }
  function openRealm() {
    try {
      const face = FEATURES.foto ? faces[def.id] : undefined;
      realm = buildRealm(engine, {
        def, face, scale: def.size * PLAYER_SCALE, hasHen: !!hen, touch,
        input: () => ({ ...walkInput(), run: keys.has("shift") ? 2 : 1 }),
        say: (msg, ms) => say(msg, false, ms), leave: leaveRealm,
      });
      document.body.classList.remove("a-subir");
    } catch (err) {
      console.error("Sem castelo dos gigantes:", err);
      leaveRealm("desceu");
    }
    $("cortina").classList.remove("fechada");
  }
  function leaveRealm(how: Exit) {
    $("cortina").classList.add("fechada");
    setTimeout(() => {
      realm?.dispose(); realm = null;
      keys.clear();
      $("cortina").classList.remove("fechada");
      if (how === "apanhado") {
        // o gigante pousa-o cá em baixo: cai do céu, como no início do jogo
        const { x, z } = beanAt!;
        pos.x = x - 1; pos.z = z - 5;
        pos.y = terrain.heightAt(pos.x, pos.z) + 14;
        fallV = 0; airborne = 1;
        player.shadow.setEnabled(true);
        camera.target.copyFrom(pos);
        backOnGround();
        say("O gigante acordou e pousou-te cá em baixo. Não perdeste nada: podes subir outra vez!", false, 5500);
        return;
      }
      document.body.classList.add("a-subir");
      const { x, z } = beanAt!, a = Math.atan2(pos.z - z, pos.x - x);
      camera.target.set(x, terrain.heightAt(x, z) + CLIMB_TOP, z);
      climb = { t: 0, up: false, angle: a, done: () => { if (how === "galinha") gotHen(); } };
    }, 650);
  }
  function backOnGround() {
    document.body.classList.remove("nos-gigantes", "a-subir");
    findTarget(); saveNow();
  }
  function gotHen() {
    addHen();
    discover("galinha");
    setTimeout(() => { if (!ended) say(`A galinha vai contigo. De vez em quando põe um ovo de ouro, que vale ${EGG.madeira} de cada material.`, false, 6000); }, 5000);
  }
  function addHen(left?: number) { hen ??= new GoldenHen(scene, { height: floorY, free: teamFree }, left); }
  function updateHen(onLand: boolean, dt: number) {
    const news = hen?.update(pos.x, pos.z, heading, onLand && !flight.active, dt, performance.now() / 1000);
    if (news === "posto") say("A galinha pôs um ovo de ouro! Vai apanhá-lo.");
    else if (news === "apanhado") {
      for (const [r, n] of Object.entries(EGG)) inv.add(r as keyof typeof EGG, n);
      say(`Ovo de ouro: +${EGG.madeira} de cada material!`);
    }
    // quem chega sem saber de nada fica a saber o que o velhote quer
    if (beanAt && !greeted && beanStage === "nada" && !airborne && Math.hypot(pos.x - beanAt.x, pos.z - beanAt.z) < 14) { 
      greeted = true;
      if (cowBehind()) say("Que bela vaca! Troco-a por feijões mágicos. Chega aqui!", false, 5000); else useBean("falar");
    }
  }
  if (FEATURES.feijao && beanAt) {
    setBeanStage(BEAN_STAGES.find(f => f === saved?.feijao?.fase) ?? "nada");
    if (typeof saved?.feijao?.ovo === "number") addHen(saved.feijao.ovo);
  }

  const home = terrain.main.fromLatLon(38.72, -9.14);
  const quest = $("desafio"), questTitle = $("desafio-titulo"), questTip = $("desafio-dica"), questArrow = $("desafio-seta");
  // O sítio do desafio que se escolheu na bússola. A Lua não fica em sítio nenhum: vai-se lá de foguetão.
  // Quando um desafio tem vários sítios, serve o mais próximo.
  const aimAt = (id: ChallengeId): { x: number; z: number } | null => {
    if (id === "dragao") return lair;
    if (id === "lua") return rocketSite;
    const far = (l: { x: number; z: number }) => Math.hypot(terrain.gap(pos.x, l.x), l.z - pos.z);
    return landmarks.list.filter(l => l.quest === id).sort((a, b) => far(a) - far(b))[0] ?? null;
  };
  const updateQuest = () => {
    const here = terrain.patchAt(pos.x, pos.z);
    const onIsland = here === azores && terrain.isLand(pos.x, pos.z);
    const d = Math.hypot(lair.x - pos.x, lair.z - pos.z);
    if (!dragon.awake && !airborne && d < findAt) {
      dragon.wake();
      discover("dragao");
    }
    const mark = airborne ? null : landmarks.near(pos.x, pos.z);
    if (mark) { landmarks.find(mark, pos.x, pos.z); discover(mark); }
    // O cartão é uma placa: um lugar, a seta e a distância, sem dizer o que lá está. Aponta para os Açores;
    // depois de descobertos, a quem anda fora de Portugal aponta Lisboa, para voltar a casa.
    // Com a bússola, aponta para o desafio escolhido.
    let to: { x: number; z: number } | null = null, title = "Açores", tip = "", warmth: ReturnType<typeof heatOf> | null = null;
    const compass = inv.has("bussola") ? aim : null;
    document.body.classList.toggle("com-bussola", !!compass);
    if (compass) {
      to = aimAt(compass);
      title = CHALLENGES.find(c => c.id === compass)!.name;
      const far = to && Math.round(Math.hypot(terrain.gap(pos.x, to.x), to.z - pos.z));
      tip = far === null ? "Precisas de um foguetão." : (compass === "lua" ? "Foguetão " : "") + (far > 2 ? `a ${far} km` : "mesmo aqui") + (legendHours(compass) && `, ${legendHours(compass)}`);
    } else if (dragon.awake && here !== terrain.main) {
      to = home; title = "Lisboa";
      tip = `a ${Math.round(Math.hypot(terrain.gap(pos.x, home.x), home.z - pos.z))} km`;
    } else if (onIsland) {
      warmth = heatOf("dragao", Math.max(0, d - findAt));
      tip = warmth.label;
    } else {
      to = { x: azores.cx, z: azores.cz };
      if (here instanceof Island && here.info.azores) title = "Ilha do Pico";   // já se está nos Açores
      const far = Math.round(azores.distance(azores.cx - terrain.gap(pos.x, azores.cx), pos.z));
      tip = (far ? `a ${far} km` : "mesmo aqui") + (canSail() || hasPlane() ? "" : ". Precisas de uma jangada.");
    }
    questTitle.textContent = title;
    questTip.textContent = tip;
    quest.classList.toggle("com-calor", !!warmth);
    if (warmth) { quest.style.setProperty("--calor", warmth.color); quest.style.setProperty("--tinta", warmth.ink); }
    questArrow.toggleAttribute("hidden", !to);
    if (!to) return;
    // a contar com o lado para onde a câmara está virada
    const dx = terrain.gap(pos.x, to.x), dz = to.z - pos.z, a = camera.alpha;
    const ahead = -dx * Math.cos(a) - dz * Math.sin(a), side = -dx * Math.sin(a) + dz * Math.cos(a);
    questArrow.style.transform = `rotate(${Math.atan2(side, ahead)}rad)`;
  };

  if (saved) {
    inv.load(saved.inventario);
    for (const c of await loadWorld()) chunks.set(c.chunk, c);
    const built = [...chunks.values()].filter(c => c.construcoes?.length);
    const pieces = built.flatMap(c => c.construcoes!);
    const old = built.filter(c => (c.relevo ?? 6) !== EXAG);
    if (old.length) {
      const was = old[0].relevo ?? 6;
      await Promise.all(old.map(c => { const [[x, z]] = corners(c.construcoes![0]); return arrive(x, z, 60); }));
      // da altura antiga tira-se a altitude em metros, e dela a altura que esse chão tem agora
      const raise = (y: number, x: number, z: number) => (terrain.patchAt(x, z) ?? terrain.main).y(Math.max(0, (y - 0.04) / was * 1000));
      reseat(old.flatMap(c => c.construcoes!), raise, groundY);
      for (const c of old) { c.relevo = EXAG; void saveChunk(c); }
    }
    for (const p of pieces) {
      builds.add(p);
      // as árvores são mais altas do que as casas: nenhuma pode ficar lá dentro
      if (p.t === "telhado") veg.clear(...footprint(p, 0.8), false);
    }
    // Os jogos mais antigos não gravavam o caminho: começa-se pelos sítios onde se sabe que o jogador esteve
    if (!known) {
      const been = [saved.pos, saved.fogueira, ...flags, ...landmarks.list.filter(l => l.quest && seen.has(l.quest)), dragon.awake ? lair : null,
        ...[...chunks.keys()].map(k => terrain.chunkCenter(k, CHUNK))];
      for (const p of been) if (p) explored.visit(p.x, p.z);
    }
    if (team && inv.has("carroca")) team.addCart();
    if (team && saved.animal && SPECIES[saved.animal.especie]?.pull) team.restore(saved.animal.especie, saved.pos.x, saved.pos.z, saved.direcao || 0, saved.animal.naCarroca);
    if (flock) flock.restore((saved.seguem ?? []).filter(id => SPECIES[id]?.gives));
    if (pens) pens.restore(saved.cercas ?? []);
    const was = saved.montada;
    if (riding && was && isRex(was.trex) && riding.addRex(was.trex, saved.pos.x, saved.pos.z, saved.direcao || 0, true)) landmarks.lendRex(was.trex);
    if (flock && was?.montado === "cavalo") {
      const horse = animals.create("cavalo");
      horse.setHarness(true);
      if (riding) riding.mountHorse(horse, was.puxava);
      else flock.add(horse, 0, 0, 0, true);
    } else if (riding?.hasRex && was?.montado === "trex") riding.on = "trex";
    refreshCart(); animalsUI?.refresh();
    if (saved.foguetao && FEATURES.foguetao) rocket.put(saved.foguetao);
    await arrive(saved.pos.x, saved.pos.z);
    if (saved.fogueira) placeFire(saved.fogueira.x, saved.fogueira.z);
    pos.set(saved.pos.x, terrain.heightAt(saved.pos.x, saved.pos.z), saved.pos.z);
    heading = saved.direcao || 0;
    distance = saved.percorrido || 0;
    // o relevo pode ter mudado desde que se gravou: ninguém fica no mar sem ter como sair
    if (!terrain.isLand(pos.x, pos.z) && !canSail() && !landmarks.occupied(pos.x, pos.z)) {
      const dry = terrain.shore(pos.x, pos.z, 80);
      if (dry) pos.set(dry.x, terrain.heightAt(dry.x, dry.z), dry.z);
    }
    fallV = 0; airborne = 0;
    camera.target.copyFrom(pos);
    settle();
    say(`Bem-vindo de volta, ${name}! ${whereIs(pos.x, pos.z)}.`);
  } else {
    drop();
  }
  saveNow();
  saveGame = saveNow;
  let lastSaved = pos.clone(), saveT = 0;
  const camp = { x: pos.x, z: pos.z };
  let targetT = 0, needT = 0, penT = performance.now();

  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    rocket.animate(dt, performance.now() / 1000);
    if (rocket.flying) { rideRocket(dt); return; }
    if (climb) { stepClimb(climb, dt); return; }
    const { x: ix, y: iy } = walkInput();
    const mag = Math.min(1, Math.hypot(ix, iy));
    const run = keys.has("shift") ? 2 : 1;
    if (aura) { if (mag > 0.05 || airborne || !onFoot()) closeAura(); else stepAura(aura, dt); }
    let went = 0;                 // a que velocidade se andou, em unidades por segundo

    // o relevo vai-se pedindo com avanço, na direção em que se anda
    needT -= dt;
    if (needT <= 0) {
      needT = 0.5;
      const lead = flight.active ? flight.speed * 3 : 0;
      void terrain.planet.need(pos.x, pos.z, 700);
      if (lead > 100) void terrain.planet.need(pos.x + Math.sin(flight.heading) * lead, pos.z + Math.cos(flight.heading) * lead, 600);
    }

    if (flight.active) {
      const pilots = skills.canPilot, auto = !!flight.dest;
      const cap = (v: number) => Math.max(-1, Math.min(1, v));
      const x = pos.x, y = pos.y, z = pos.z;
      const news = flight.step(pos, pilots ? { x: cap(ix), y: cap(iy), fast: fullSpeed || run > 1 } : null, dt);
      camera.target.addInPlaceFromFloats(pos.x - x, pos.y - y, pos.z - z);
      const flown = Math.hypot(pos.x - x, pos.z - z);
      distance += flown;
      heading = flight.heading;
      const piloting = pilots && !flight.dest && !flight.descending;
      if (piloting) deeds.travel("pilotar", flown);
      if (flight.dest || piloting) camera.alpha = turn(camera.alpha, Math.atan2(-Math.cos(heading), -Math.sin(heading)), dt * (piloting ? 1.8 : 1.2));
      if (auto && piloting && !news) say(`Agora guias tu!${didDeed("pilotar")}`);
      else if (!pilots && mag > 0.15 && !flight.descending && performance.now() - seaWarned > 6000) {
        seaWarned = performance.now();
        say("O avião vai sozinho. Para o guiares tu, aprende a pilotar em Fabricar, Habilidades.", false, 4000);
      }
      if (walkRadius < 38) camera.radius += (38 - camera.radius) * Math.min(1, dt * 1.5) * (flight.descending ? 0 : 1);
      if (news === "landed") {
        airborne = 0;
        if (flight.arrived) skills.progress.voos++;
        refreshFlight(); saveNow();
        const { voos } = skills.progress, count = flight.arrived && !pilots && voos <= PILOT_TRIPS;
        say(`Aterraste: ${whereIs(pos.x, pos.z)}.` + (!count ? "" : voos < PILOT_TRIPS ? ` Viagem ${voos} de ${PILOT_TRIPS} para poderes pilotar.` : " Já fizeste as viagens que faltavam para pilotar!"), false, count ? 4500 : 2600);
      } else if (news === "noland") say(`Chegaste, mas aqui só há água. ${findLand()}`);
    } else if (mag > 0.05 && !airborne) {
      // direção relativa à câmara
      const fwd = new B.Vector3(-Math.cos(camera.alpha), 0, -Math.sin(camera.alpha));
      const right = new B.Vector3(fwd.z, 0, -fwd.x);
      const dir = fwd.scale(iy).add(right.scale(ix)).normalize();
      let step = SPEED * run * mag * dt;
      const target = Math.atan2(dir.x, dir.z);
      const cart = !!team?.riding, steed = !!riding?.on;
      const pull = cart ? team!.pull : steed ? { speed: riding!.speed, climbs: riding!.climbs } : null;
      if (pull) {
        // a carroça e os animais montados viram aos poucos e só andam para a frente
        heading = turn(heading, target, dt * 4);
        step = SPEED * pull.speed * (run > 1 ? 1.4 : 1) * mag * Math.max(0.05, Math.cos(target - heading)) * dt;
        dir.set(Math.sin(heading), 0, Math.cos(heading));
      }
      if (hasBoat() && !firm(pos.x, pos.z, pos.y)) step *= BOAT;
      const nx = pos.x + dir.x * step, nz = pos.z + dir.z * step;
      const inMap = terrain.inMap(nx, nz);
      const walled = builds.blocks(pos.x, pos.z, nx, nz, 0.45) // as paredes não se atravessam
        || dragon.blocks(pos.x, pos.z, nx, nz) || landmarks.blocks(pos.x, pos.z, nx, nz, pos.y) || rocket.blocks(pos.x, pos.z, nx, nz);
      const front = cart ? team!.front(nx, nz, heading) : steed ? riding!.front(nx, nz, heading) : null;
      if (inMap && !terrain.ready(nx, nz)) {
        if (performance.now() - seaWarned > 4000) { seaWarned = performance.now(); say("Este bocado do mundo ainda está a chegar…"); }
      }
      else if (walled) { /* fica parado, mas pode rodar */ }
      else if (front && inMap && !(firm(nx, nz) && firm(front.x, front.z))) {
        if (performance.now() - seaWarned > 4000) {
          seaWarned = performance.now();
          say(`${cart ? "A carroça" : capital(riding!.name)} não anda na água. Se quiseres ir de jangada, desce primeiro.`);
        }
      }
      else if (front && !(cart ? teamFree(pos.x, pos.z, front.x, front.z) : riding!.fits(pos.x, pos.z, front.x, front.z))) { /* o animal tem uma parede ou um marco à frente */ }
      else if (inMap && (firm(nx, nz, pos.y) || canSail())) {
        // subir custa: abranda em encostas
        const rise = landmarks.level(nx, nz, pos.y) - pos.y;
        const slow = rise > 0 && !pull?.climbs ? 1 / (1 + (rise / step) * 1.2) : 1;
        pos.x += dir.x * step * slow; pos.z += dir.z * step * slow;
        distance += step * slow;
        if (riding?.on === "trex") deeds.travel("trex", step * slow);
        went = step * slow / dt;
        walkT += dt * 12 * mag * run;
      } else if (performance.now() - seaWarned > 4000) {
        seaWarned = performance.now();
        say(inMap ? "Mar à vista. Faz uma jangada (12 madeira) para ires aos Açores e a outras terras." : "Aqui acaba o mapa: só há gelo até ao polo.");
      }
      if (!pull) heading = turn(heading, target, dt * 10);
    }

    // passou a borda do mapa: aparece do outro lado, com tudo à volta igual
    const lap = terrain.lap(pos.x);
    if (lap) { pos.x += lap; camera.target.x += lap; team?.shift(lap); flock?.shift(lap); riding?.shift(lap); ball?.shift(lap); hen?.shift(lap); settle(); }

    const onSea = !firm(pos.x, pos.z, pos.y);
    const under = landmarks.level(pos.x, pos.z, pos.y), ground = onSea ? Math.max(0.05, under) : under;
    // os animais não sobem a andares: esperam no sítio de onde o jogador subiu
    if (under - floorY(pos.x, pos.z) < 0.5) { camp.x = pos.x; camp.z = pos.z; }
    raft.setEnabled(onSea && !airborne && !hasBoat());
    boat.setEnabled(onSea && !airborne && hasBoat());
    if (flight.active) { /* a altura é a do voo */ }
    else if (airborne) {
      fallV -= 40 * dt;
      pos.y += fallV * dt;
      if (pos.y <= ground) { pos.y = ground; airborne = 0; }
    } else {
      pos.y = ground;
    }

    const moving = mag > 0.05 && !airborne ? Math.min(1, mag * run) : 0;
    const cartSeat = team?.update(camp.x, camp.z, heading, moving, !onSea && !airborne, dt, performance.now() / 1000);
    flock?.update(camp.x, camp.z, team!.tail, !onSea && !airborne, dt, performance.now() / 1000);
    const behind = team ? team.tail + flock!.list.length * 2.2 + 2.5 : 0;
    const rideSeat = riding?.update(camp.x, camp.z, heading, went, behind, !onSea && !airborne, dt, performance.now() / 1000);
    const seat = cartSeat ?? rideSeat;
    // com a página escondida o jogo para, e as cercas também
    pens?.update(pos.x, pos.z, dt, Math.min(1, (performance.now() - penT) / 1000), performance.now() / 1000);
    penT = performance.now();
    builds.swing(pos.x, pos.z, dt);
    updateBall(went, dt);
    updateHen(!onSea && !airborne, dt);
    const pilot = flight.active ? flight.draw(pos, performance.now() / 1000, dt) : null;
    if (pilot) player.root.position.copyFrom(pilot.at);
    else if (seat) player.root.position.copyFrom(seat.at);
    else player.root.position.set(pos.x, pos.y, pos.z);
    player.root.rotation.set(seat?.pitch ?? pilot?.pitch ?? 0, heading, pilot?.bank ?? 0);
    player.animate(walkT, moving, performance.now() / 1000, seat && riding?.on ? riding.seat : seat || pilot ? "banco" : null);
    if (aura) player.pose(MOVES[auraLevel(auraNow()).level.move](aura.t));
    player.shadow.setEnabled(!seat && !pilot);
    player.shadow.position.set(pos.x, ground + 0.03, pos.z);
    ground3d.update(pos, false, flight.active ? 3 : 1);
    veg.update(pos);
    landmarks.animate(performance.now() / 1000, dt, pos.x, pos.z, pos.y);
    const news = landmarks.news();
    if (news) say(news, false, 5000);
    // o mar acompanha o jogador, para nunca acabar
    water.position.x = seabed.position.x = pos.x;
    water.position.z = seabed.position.z = pos.z;
    updateQuest();
    crater.animate(performance.now() / 1000);
    dragon.animate(performance.now() / 1000, dt, pos.x, pos.z);
    if (!flight.active) herds?.update(pos.x, pos.z, dt, performance.now() / 1000);
    flagModels.animate(performance.now() / 1000);
    if (placing) updatePlacing();
    targetT -= dt;
    if (targetT <= 0) { targetT = 0.12; findTarget(); refreshBall(); collectFood(); }
    if (fire) fire.node.position.y = floorY(fire.x, fire.z);   // na Atlântida o chão sobe e desce
    if (fire) fire.flames.forEach((f, i) => (f.scaling.y = 0.85 + Math.sin(performance.now() / 90 + i * 2) * 0.15));
    // quando se descobre alguma coisa, a câmara mostra-a durante uns segundos
    const reveal = aura ? null : dragon.waking ? dragon.center : landmarks.showing ?? (performance.now() < growing ? new B.Vector3(beanAt!.x, terrain.heightAt(beanAt!.x, beanAt!.z) + 12, beanAt!.z) : null);
    const look = reveal ?? pos.add(new B.Vector3(0, aura ? aura.height : riding?.on === "trex" ? 4 : riding?.on ? 1.8 : 1, 0));
    // mexer no alvo "no sítio": atribuir camera.target = ... mantém a câmara parada e só a roda
    camera.target.copyFrom(B.Vector3.Lerp(camera.target, look, Math.min(1, dt * (reveal ? 3 : 8))));
    // o que é mesmo enorme vê-se de mais longe; depois a câmara volta à distância que tinha
    const wide = reveal ? landmarks.showingFrom : 0;
    const side = reveal ? landmarks.showingSide : null;
    if (side !== null) camera.alpha += Math.atan2(Math.sin(side - camera.alpha), Math.cos(side - camera.alpha)) * Math.min(1, dt * 1.6);
    if (wide > camera.radius && zoomBack === null) zoomBack = camera.radius;
    if (zoomBack !== null && !aura) {
      const to = wide || zoomBack;
      camera.radius += (to - camera.radius) * Math.min(1, dt * 2.5);
      if (!wide && Math.abs(camera.radius - to) < 0.3) zoomBack = null;
    }
    clearView(dt);

    // grava a posição de vez em quando, se o boneco se mexeu
    saveT -= dt;
    if (saveT <= 0) {
      saveT = 3;
      if (!airborne && (B.Vector3.DistanceSquared(lastSaved, pos) > 0.25 || pens?.list.some(p => p.residents.length))) { lastSaved = pos.clone(); saveNow(); }
      else saveMap();   // a voar só se grava o que se foi descobrindo
    }

    hudT -= dt;
    if (hudT <= 0) {
      hudT = 0.25;
      explored.visit(pos.x, pos.z);
      flagsUI?.updateDistances();
      radarUI.update();
      if (questsUI.isOpen()) questsUI.drawHeat();
      hudPlace.textContent = whereIs(pos.x, pos.z);
      const ll = terrain.latLon(pos.x, pos.z);
      hudCoord.textContent = ll ? `${Math.abs(ll.lat).toFixed(2)}° ${ll.lat < 0 ? "S" : "N"}  ${Math.abs(ll.lon).toFixed(2)}° ${ll.lon < 0 ? "O" : "E"}` : "Mar alto";
      const m = flight.active ? pos.y / EXAG * 1000 : terrain.metersAt(pos.x, pos.z);
      hudAlt.textContent = `${Math.max(0, Math.round(m / 10) * 10)} m`;
      hudDist.textContent = `${distance.toFixed(0)} km`;
    }
  });

  engine.runRenderLoop(() => (realm?.scene ?? rocket.space?.scene ?? scene).render());
  window.addEventListener("resize", () => engine.resize(), { signal });
  status.hidden = true;
  document.body.classList.remove("a-escolher");
  $("ajuda").hidden = false;

  // ---------- O boneco: nome, personagem e cara, nas Opções ----------
  const nameBox = $<HTMLInputElement>("boneco-nome");
  nameBox.value = name;
  nameBox.addEventListener("input", () => {
    name = nameBox.value.trim() || def.defaultName;
    $("quem").textContent = name;
    saveName(pick, name);
    saveSoon();
  }, { signal });
  nameBox.addEventListener("change", () => { nameBox.value = name; }, { signal });   // não fica em branco
  // "Enter" acaba de escrever e, no telemóvel, fecha o teclado
  nameBox.addEventListener("keydown", e => { if (e.key === "Enter") nameBox.blur(); }, { signal });

  // Fecha o painel e mostra o boneco de perto, virado para a câmara
  const showOff = () => {
    showOptions(false);
    if (flight.active || team?.riding || riding?.on) return;
    heading = Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z);
    const far = camera.radius, near = Math.min(far, 11);
    camera.radius = near;
    setTimeout(() => { if (!ended && camera.radius === near) camera.radius = far; }, 4000);
  };
  const bodies = CHARACTERS.map((c, i) => {
    const b = Object.assign(document.createElement("button"), { type: "button" });
    // um desenho simples: cabelo, cara, camisola e calções nas cores de cada um
    b.innerHTML = `<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M5 9 4 4l4 1 1-4 3 3 3-3 1 4 4-1-1 5z" fill="${c.hair}"/><circle cx="12" cy="10" r="6" fill="${c.skin}"/><path d="M5 17h14v7H5z" fill="${c.shirt}"/><path d="M10 17h4v7h-4z" fill="${c.shirtPanel ?? c.shirt}"/><path d="M4 17h2.5v6H4zM17.5 17H20v6h-2.5z" fill="${c.undersleeve ?? c.sleeve}"/><path d="M6 24h12v5h-5v-3h-2v3H6z" fill="${c.shorts}"/></svg>`;
    b.append(`Boneco ${i + 1}`);
    b.addEventListener("click", () => { if (i !== pick) changeBody(i); }, { signal });
    return b;
  });
  $("boneco-corpo").replaceChildren(...bodies);
  const showLook = () => {
    bodies.forEach((b, i) => b.setAttribute("aria-pressed", String(i === pick)));
    if (FEATURES.foto) mountFaceUI($("cara"), faces[def.id] ?? null, signal, f => {
      if (f) faces[def.id] = f; else delete faces[def.id];
      void saveFaces(faces);
      player.setLook(def, faces[def.id]);
      showOff();
    }, on => { for (const b of bodies) b.disabled = on; });   // a foto que se está a ler é para este boneco
  };
  // O nome e tudo o que se tem ficam. A cara da foto também, se o outro boneco não tiver já uma sua.
  function changeBody(i: number) {
    const face = faces[def.id];
    pick = i; def = CHARACTERS[i];
    if (FEATURES.foto && face && !faces[def.id]) { faces[def.id] = face; void saveFaces(faces); }
    player.setLook(def, FEATURES.foto ? faces[def.id] : undefined);
    const size = def.size * PLAYER_SCALE;
    player.root.scaling.setAll(size);
    player.shadow.scaling.setAll(size);
    team?.setHip(1.07 * size);
    riding?.setHip(1.07 * size);
    flight.size = size;
    saveName(pick, name);
    saveNow();
    showLook();
    showOff();
  }
  $("opcoes-foto").hidden = !FEATURES.foto;
  showLook();

  // "Recomeçar" está nas Opções, longe do Fabricar. Pede confirmação e só depois apaga o mundo e volta à escolha.
  // O "Sim" só fica ativo ao fim de um segundo, para dois toques seguidos no mesmo sítio nunca apagarem o jogo.
  const yes = $<HTMLButtonElement>("cair-sim");
  let yesTimer = 0;
  $("opcoes-abrir").addEventListener("click", () => { craftUI.close(); flagsUI?.close(); questsUI.close(); helpUI.close(); animalsUI?.close(); mapUI.close(); showOptions($("opcoes").hidden); }, { signal });
  $("opcoes-fechar").addEventListener("click", () => showOptions(false), { signal });
  $("cair").addEventListener("click", () => {
    $("opcoes-inicio").hidden = true; $("opcoes-certeza").hidden = false;
    yes.disabled = true;
    clearTimeout(yesTimer);
    yesTimer = window.setTimeout(() => { yes.disabled = false; }, 1000);
  }, { signal });
  $("cair-nao").addEventListener("click", () => showOptions(false), { signal });
  return new Promise<void>(resolve => {
    yes.addEventListener("click", () => {
      if (ended) return;
      showOptions(false);
      ended = true;
      clearTimeout(saveTimer);
      craftUI.close();
      ac.abort();
      engine.stopRenderLoop();
      scene.dispose();
      for (const id of ["fogo", "voar", "mapa", "bandeiras-abrir", "bandeiras", "carroca", "montar", "futebol", "foguetao", "partida", "desafios", "guia", "animais", "animais-abrir", "cerca", "acao", "aviso", "ajuda", "obra", "sel"]) $(id).hidden = true;
      void clearSave().then(() => resolve());
    }, { signal });
  });
  }
}

start().catch(err => {
  $("estado").textContent = "Não foi possível arrancar: " + (err?.message ?? err);
  console.error(err);
});
