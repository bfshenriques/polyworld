// Bandeiras: marcos que o jogador planta no mapa e para onde pode voltar depressa.
// Ligam-se e desligam-se em features.ts.
import * as B from "@babylonjs/core";
import type { BuildOption } from "./crafting";

export interface FlagSave { x: number; z: number; nome: string; cor: number } // cor: posição em COLORS

export const FLAG_OPTION: BuildOption = {
  id: "bandeira", theme: "viagem", name: "Bandeira", verb: "Plantar",
  what: "Marca este sítio, com um nome à tua escolha. Podes viajar depressa para qualquer bandeira.",
  cost: { madeira: 4, pedra: 1 },
};

// Os jogos gravam o número da cor: acrescentar só no fim da lista
const COLORS = ["#d9573b", "#2b6fb3", "#e0a21b", "#7a4bb0", "#2f8f5b", "#d6559a"];
const colorOf = (f: FlagSave) => COLORS[f.cor] ?? COLORS[0];
// a cor menos usada, para se distinguirem ao longe
export function nextColor(list: FlagSave[]) {
  const uses = COLORS.map((_, i) => list.filter(f => f.cor === i).length);
  return uses.indexOf(Math.min(...uses));
}

// ---------- No mapa ----------
export class FlagModels {
  private readonly nodes = new Map<FlagSave, { root: B.TransformNode; cloth: B.TransformNode }>();
  private readonly mats = new Map<string, B.StandardMaterial>();
  constructor(private readonly scene: B.Scene, private readonly groundY: (x: number, z: number) => number) {}

  private mat(hex: string) {
    let m = this.mats.get(hex);
    if (!m) {
      m = new B.StandardMaterial("bandeira" + hex, this.scene);
      m.diffuseColor = B.Color3.FromHexString(hex);
      m.emissiveColor = m.diffuseColor.scale(0.25);
      m.specularColor = B.Color3.Black();
      m.backFaceCulling = false;
      this.mats.set(hex, m);
    }
    return m;
  }
  add(f: FlagSave) {
    const M = B.MeshBuilder, scene = this.scene;
    const root = new B.TransformNode("bandeira", scene);
    root.position.set(f.x, this.groundY(f.x, f.z), f.z);
    const part = (m: B.Mesh, hex: string, y: number, parent = root) => {
      m.parent = parent; m.position.y = y; m.material = this.mat(hex); m.isPickable = false;
      return m;
    };
    part(M.CreateCylinder("mastro", { height: 5, diameter: 0.16, tessellation: 6 }, scene), "#8a5a34", 2.3);
    part(M.CreateIcoSphere("bola", { radius: 0.2, subdivisions: 1 }, scene), "#ffd23a", 4.9);
    part(M.CreateCylinder("base", { height: 0.5, diameterTop: 0.5, diameterBottom: 0.9, tessellation: 6 }, scene), "#9a9288", 0.05);
    // pano: prisma de três lados achatado, preso ao mastro por um lado
    const cloth = new B.TransformNode("panoEixo", scene);
    cloth.parent = root; cloth.position.y = 3.9;
    const pano = part(M.CreateCylinder("pano", { height: 0.08, diameter: 2, tessellation: 3 }, scene), colorOf(f), 0, cloth);
    pano.rotation.x = Math.PI / 2;
    pano.position.x = 0.5;
    pano.scaling.x = 1.25;
    this.nodes.set(f, { root, cloth });
  }
  // chegou mais relevo: as bandeiras longe assentam no chão, que antes não se conhecia
  settle() { for (const [f, { root }] of this.nodes) root.position.y = this.groundY(f.x, f.z); }
  remove(f: FlagSave) { this.nodes.get(f)?.root.dispose(); this.nodes.delete(f); }
  animate(time: number) {
    for (const { root, cloth } of this.nodes.values()) cloth.rotation.y = 0.5 + Math.sin(time * 2.2 + root.position.x) * 0.3;
  }
}

// ---------- Lista de bandeiras ----------
export function mountFlagsUI(list: FlagSave[], signal: AbortSignal, on: {
  open: () => void; travel: (f: FlagSave) => void; rename: () => void; remove: (f: FlagSave) => void; distance: (f: FlagSave) => number;
}) {
  const panel = document.getElementById("bandeiras")!;
  const ul = document.getElementById("bandeiras-lista")!;
  const button = document.getElementById("bandeiras-abrir")!;
  let rows: { f: FlagSave; far: HTMLElement }[] = [];

  const btn = (text: string, className = "") =>
    Object.assign(document.createElement("button"), { type: "button", textContent: text, className });
  const updateDistances = () => {
    if (!panel.hidden) for (const { f, far } of rows) far.textContent = `a ${Math.round(on.distance(f))} km`;
  };
  const row = (f: FlagSave) => {
    const li = document.createElement("li"), color = document.createElement("i"), far = document.createElement("span");
    color.style.background = colorOf(f);
    const name = Object.assign(document.createElement("input"), { value: f.nome, maxLength: 60, autocomplete: "off", ariaLabel: "Nome da bandeira" });
    name.addEventListener("input", () => { f.nome = name.value.trim() || "Bandeira"; on.rename(); });
    name.addEventListener("change", () => { name.value = f.nome; });
    name.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === "Escape") name.blur(); });
    // retirar pede um segundo toque, para não se perder uma bandeira sem querer
    const del = btn("Retirar");
    let sure = false;
    del.addEventListener("click", () => {
      if (sure) { on.remove(f); return; }
      sure = true; del.textContent = "A sério?";
      window.setTimeout(() => { sure = false; del.textContent = "Retirar"; }, 3000);
    });
    const go = btn("Viajar", "sim");
    go.addEventListener("click", () => { show(false); on.travel(f); });
    const foot = document.createElement("div");
    foot.append(far, del, go);
    li.append(color, name, foot);
    rows.push({ f, far });
    return li;
  };
  const refresh = () => {
    button.hidden = !list.length;
    if (!list.length) panel.hidden = true;
    rows = [];
    ul.replaceChildren(...list.map(row));
    updateDistances();
  };
  const show = (v: boolean) => {
    if (v) on.open();
    panel.hidden = !v;
    updateDistances();
  };
  button.addEventListener("click", () => show(panel.hidden), { signal });
  document.getElementById("bandeiras-fechar")!.addEventListener("click", () => show(false), { signal });
  refresh();
  return { refresh, updateDistances, close: () => show(false), isOpen: () => !panel.hidden };
}
