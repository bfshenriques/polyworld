// Inventário, receitas e a interface que os mostra.
// A lógica (o que se tem, o que custa) está separada do desenho no ecrã.

export type Res = "madeira" | "pedra" | "agua" | "comida" | "metal";
export const RESOURCES: { id: Res; label: string; icon: string }[] = [
  { id: "madeira", label: "Madeira", icon: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="8" rx="4" fill="#8a5a34"/><ellipse cx="19" cy="12" rx="3" ry="4" fill="#d9a86c"/><ellipse cx="19" cy="12" rx="1.3" ry="1.8" fill="#a8763f"/></svg>' },
  { id: "pedra", label: "Pedra", icon: '<svg viewBox="0 0 24 24"><path d="M4 17 7 8l6-3 6 4 1 8-7 3z" fill="#9a9288"/><path d="M7 8l6-3 6 4-6 2z" fill="#c2bbb1"/></svg>' },
  { id: "agua", label: "Água", icon: '<svg viewBox="0 0 24 24"><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#3fa9d6"/><path d="M9 14a3 3 0 0 0 3 3" stroke="#bfe6f5" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>' },
  { id: "comida", label: "Comida", icon: '<svg viewBox="0 0 24 24"><circle cx="9" cy="14" r="4" fill="#d8343c"/><circle cx="15" cy="15" r="4" fill="#b92a33"/><circle cx="12" cy="9" r="3.6" fill="#e2444b"/><path d="M12 5.5c1-2 3-2.5 4-2" stroke="#3f7a35" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>' },
  { id: "metal", label: "Metal", icon: '<svg viewBox="0 0 24 24"><path d="M3 16 7 9h10l4 7z" fill="#7d8a96"/><path d="M7 9h10l-2 3H9z" fill="#c9d3dc"/></svg>' },
];

export type ItemId = "machado" | "picareta" | "fogueira" | "jangada";
export interface Recipe {
  id: ItemId; name: string; what: string;
  cost: Partial<Record<Res, number>>;
  tool: boolean;           // ferramenta: faz-se uma vez e fica
}
export const RECIPES: Recipe[] = [
  { id: "machado", name: "Machado", what: "Cortas uma árvore com um só golpe.", cost: { madeira: 3, pedra: 2 }, tool: true },
  { id: "picareta", name: "Picareta", what: "Partes rochas de uma vez e tiras metal das rochas da serra.", cost: { madeira: 3, pedra: 3 }, tool: true },
  { id: "fogueira", name: "Fogueira", what: "Um acampamento onde estás. Podes voltar lá a qualquer momento.", cost: { madeira: 5, pedra: 3 }, tool: false },
  { id: "jangada", name: "Jangada", what: "Podes andar no mar e atravessar rios e estuários.", cost: { madeira: 12 }, tool: true },
];

export class Inventory {
  res: Record<Res, number> = { madeira: 0, pedra: 0, agua: 0, comida: 0, metal: 0 };
  tools = new Set<ItemId>();
  private listeners: (() => void)[] = [];
  onChange(f: () => void) { this.listeners.push(f); }
  private changed() { this.listeners.forEach(f => f()); }

  add(r: Res, n: number) { this.res[r] += n; this.changed(); }
  has(id: ItemId) { return this.tools.has(id); }
  canMake(rc: Recipe) {
    if (rc.tool && this.tools.has(rc.id)) return false;
    return Object.entries(rc.cost).every(([r, n]) => this.res[r as Res] >= (n as number));
  }
  // Custos de construção (pagam-se só quando a obra fica posta)
  canPay(cost: Partial<Record<Res, number>>) { return Object.entries(cost).every(([r, n]) => this.res[r as Res] >= (n as number)); }
  pay(cost: Partial<Record<Res, number>>) {
    if (!this.canPay(cost)) return false;
    for (const [r, n] of Object.entries(cost)) this.res[r as Res] -= n as number;
    this.changed();
    return true;
  }
  // Para gravar e carregar o jogo
  toJSON() { return { res: { ...this.res }, tools: [...this.tools] }; }
  load(d: { res: Record<string, number>; tools: string[] }) {
    for (const r of RESOURCES) this.res[r.id] = Math.max(0, Math.floor(Number(d.res?.[r.id]) || 0));
    this.tools = new Set((d.tools ?? []).filter((t): t is ItemId => RECIPES.some(rc => rc.id === t)));
    this.changed();
  }
  make(rc: Recipe) {
    if (!this.canMake(rc)) return false;
    for (const [r, n] of Object.entries(rc.cost)) this.res[r as Res] -= n as number;
    if (rc.tool) this.tools.add(rc.id);
    this.changed();
    return true;
  }
}

// ---------- Interface ----------
const esc = (v: string) => v.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// O que aparece na secção "Construir" do menu (vem de building.ts)
export interface BuildOption { id: string; name: string; what: string; cost: Partial<Record<Res, number>> }

export function mountInventoryUI(inv: Inventory, signal: AbortSignal, onMake: (rc: Recipe) => void,
  builds: BuildOption[] = [], onBuild: (id: string) => void = () => {}) {
  const bar = document.getElementById("inv")!;
  const list = document.getElementById("receitas")!;
  const buildList = document.getElementById("obras")!;
  const panel = document.getElementById("oficina")!;
  const icon = (r: Res) => RESOURCES.find(x => x.id === r)!.icon;

  const costHTML = (cost: Partial<Record<Res, number>>) => Object.entries(cost).map(([r, n]) => {
    const ok = inv.res[r as Res] >= (n as number);
    return `<span class="custo ${ok ? "ok" : "falta"}">${icon(r as Res)}${inv.res[r as Res]}/${n}</span>`;
  }).join("");
  const render = () => {
    bar.innerHTML = RESOURCES.map(r =>
      `<div class="slot" title="${r.label}">${r.icon}<b>${inv.res[r.id]}</b><span>${r.label}</span></div>`).join("") +
      (inv.tools.size ? `<div class="ferr">${[...inv.tools].map(t => `<span>${esc(RECIPES.find(r => r.id === t)!.name)}</span>`).join("")}</div>` : "");
    list.innerHTML = RECIPES.map(rc => {
      const owned = rc.tool && inv.has(rc.id);
      const cost = costHTML(rc.cost);
      return `<li>
        <div class="rc-txt"><h3>${rc.name}</h3><p>${rc.what}</p><div class="custos">${cost}</div></div>
        <button type="button" data-id="${rc.id}" ${inv.canMake(rc) ? "" : "disabled"}>${owned ? "Já tens" : "Fazer"}</button>
      </li>`;
    }).join("");
    buildList.innerHTML = builds.map(b => `<li>
        <div class="rc-txt"><h3>${b.name}</h3><p>${b.what}</p><div class="custos">${costHTML(b.cost)}</div></div>
        <button type="button" data-obra="${b.id}" ${inv.canPay(b.cost) ? "" : "disabled"}>Construir</button>
      </li>`).join("");
  };
  buildList.addEventListener("click", e => {
    const b = (e.target as HTMLElement).closest("button[data-obra]") as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    open(false);
    onBuild(b.dataset.obra!);
  }, { signal });
  list.addEventListener("click", e => {
    const b = (e.target as HTMLElement).closest("button[data-id]") as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    const rc = RECIPES.find(r => r.id === b.dataset.id)!;
    if (inv.make(rc)) onMake(rc);
  }, { signal });
  const open = (v: boolean) => { panel.hidden = !v; if (v) render(); };
  document.getElementById("fabricar")!.addEventListener("click", () => open(panel.hidden), { signal });
  document.getElementById("fechar")!.addEventListener("click", () => open(false), { signal });
  inv.onChange(render);
  render();
  return { toggle: () => open(panel.hidden), close: () => open(false), isOpen: () => !panel.hidden };
}
