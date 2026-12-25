// Inventário, receitas e a interface que os mostra.
// A lógica (o que se tem, o que custa) está separada do desenho no ecrã.

import { FEATURES } from "./features";

export type Res = "madeira" | "pedra" | "agua" | "comida" | "metal";
export const RESOURCES: { id: Res; label: string; icon: string }[] = [
  { id: "madeira", label: "Madeira", icon: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="8" rx="4" fill="#8a5a34"/><ellipse cx="19" cy="12" rx="3" ry="4" fill="#d9a86c"/><ellipse cx="19" cy="12" rx="1.3" ry="1.8" fill="#a8763f"/></svg>' },
  { id: "pedra", label: "Pedra", icon: '<svg viewBox="0 0 24 24"><path d="M4 17 7 8l6-3 6 4 1 8-7 3z" fill="#9a9288"/><path d="M7 8l6-3 6 4-6 2z" fill="#c2bbb1"/></svg>' },
  { id: "agua", label: "Água", icon: '<svg viewBox="0 0 24 24"><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="#3fa9d6"/><path d="M9 14a3 3 0 0 0 3 3" stroke="#bfe6f5" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>' },
  { id: "comida", label: "Comida", icon: '<svg viewBox="0 0 24 24"><circle cx="9" cy="14" r="4" fill="#d8343c"/><circle cx="15" cy="15" r="4" fill="#b92a33"/><circle cx="12" cy="9" r="3.6" fill="#e2444b"/><path d="M12 5.5c1-2 3-2.5 4-2" stroke="#3f7a35" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>' },
  { id: "metal", label: "Metal", icon: '<svg viewBox="0 0 24 24"><path d="M3 16 7 9h10l4 7z" fill="#7d8a96"/><path d="M7 9h10l-2 3H9z" fill="#c9d3dc"/></svg>' },
];

// Separadores do menu Fabricar. Para acrescentar um tema basta uma linha aqui e usá-lo nas receitas ou nas obras.
export type Theme = "ferramentas" | "viagem" | "casas" | "habilidades";
export const THEMES: { id: Theme; label: string; icon: string }[] = [
  { id: "ferramentas", label: "Ferramentas", icon: '<svg viewBox="0 0 24 24"><path d="M7 21 15 6" stroke="#8a5a34" stroke-width="3" stroke-linecap="round"/><path d="M11 3c4-1 8 1 9 6-3-1-5-1-8 0z" fill="#8b96a1"/></svg>' },
  { id: "viagem", label: "Viagem", icon: '<svg viewBox="0 0 24 24"><path d="M12 3v13" stroke="#8a5a34" stroke-width="2"/><path d="M13 4l7 9h-7z" fill="#d9573b"/><path d="M11 7 6 13h5z" fill="#e9a13b"/><path d="M3 16h18l-3 5H6z" fill="#8a5a34"/></svg>' },
  { id: "casas", label: "Casas", icon: '<svg viewBox="0 0 24 24"><path d="M5 11h14v10H5z" fill="#d9a86c"/><path d="M2 12 12 3l10 9z" fill="#b5482f"/><path d="M10 15h4v6h-4z" fill="#6f4526"/></svg>' },
  { id: "habilidades", label: "Habilidades", icon: '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.3 6.9 1-5 4.8 1.2 6.9L12 17.7 5.9 21l1.2-6.9-5-4.8 6.9-1z" fill="#e9b13b"/></svg>' },
];

export type ItemId = "machado" | "picareta" | "fogueira" | "jangada" | "carroca" | "barco" | "aviao" | "bussola";
export interface Recipe {
  id: ItemId; name: string; what: string;
  theme?: Theme;           // sem tema não aparece no menu Fabricar (a bússola faz-se no painel de desafios)
  cost: Partial<Record<Res, number>>;
  tool: boolean;           // ferramenta: faz-se uma vez e fica
}
export const RECIPES: Recipe[] = [
  { id: "machado", theme: "ferramentas", name: "Machado", what: "Cortas uma árvore com um só golpe.", cost: { madeira: 3, pedra: 2 }, tool: true },
  { id: "picareta", theme: "ferramentas", name: "Picareta", what: "Partes rochas de uma vez e tiras metal das rochas da serra.", cost: { madeira: 3, pedra: 3 }, tool: true },
  { id: "fogueira", theme: "viagem", name: "Fogueira", what: "Um acampamento onde estás. Podes voltar lá a qualquer momento.", cost: { madeira: 5, pedra: 3 }, tool: false },
  { id: "jangada", theme: "viagem", name: "Jangada", what: "Podes andar no mar e atravessar rios e estuários.", cost: { madeira: 12 }, tool: true },
  { id: "carroca", theme: "viagem", name: "Carroça", what: "Puxada por um cavalo, um boi ou um burro. Para domar um, dá-lhe 2 comida.", cost: { madeira: 10, pedra: 2 }, tool: true },
  { id: "barco", theme: "viagem", name: "Barco rápido", what: "Anda no mar três vezes mais depressa do que a jangada. O metal vem das rochas da serra, com uma picareta.", cost: { madeira: 25, metal: 1 }, tool: true },
  { id: "aviao", theme: "viagem", name: "Avião", what: "Voas para qualquer parte do mundo. Escolhes o destino no Mapa e ele vai sozinho.", cost: { madeira: 30, pedra: 5, metal: 3 }, tool: true },
  { id: "bussola", name: "Bússola", what: "Aponta para o desafio que escolheres, mas esse passa a dar só metade da Aura.", cost: { madeira: 50, pedra: 50, agua: 50, comida: 50, metal: 50 }, tool: true },
];
// desligadas em features.ts: não aparecem, mas quem já as fez não as perde
const shown = (id: ItemId) =>
  id === "carroca" ? FEATURES.animais && FEATURES.carrocas : id === "aviao" ? FEATURES.aviao : id === "barco" ? FEATURES.barco : true;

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
// O que já se fez e fica (ferramentas, jangada…) aparece no inventário com um desenho, como os materiais
export const TOOL_ICONS: Record<string, string> = {
  machado: '<svg viewBox="0 0 24 24"><path d="M7 21 15 6" stroke="#8a5a34" stroke-width="3" stroke-linecap="round"/><path d="M11 3c4-1 8 1 9 6-3-1-5-1-8 0z" fill="#8b96a1"/></svg>',
  picareta: '<svg viewBox="0 0 24 24"><path d="M6 21 14 8" stroke="#8a5a34" stroke-width="3" stroke-linecap="round"/><path d="M4 6c6-4 14-1 17 8-4-4-9-7-17-8z" fill="#7d8a96"/></svg>',
  jangada: '<svg viewBox="0 0 24 24"><path d="M12 3v12" stroke="#6f4526" stroke-width="2"/><path d="M13 4l7 9h-7z" fill="#d9573b"/><rect x="2" y="15" width="20" height="4" rx="2" fill="#a8743f"/><path d="M2 21c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0" stroke="#3fa9d6" stroke-width="1.8" fill="none"/></svg>',
  barco: '<svg viewBox="0 0 24 24"><path d="M2 12h20l-4 6H6z" fill="#d9573b"/><path d="M9 12V7h5l3 5z" fill="#bfe6f5"/><path d="M2 21c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0" stroke="#3fa9d6" stroke-width="1.8" fill="none"/></svg>',
  aviao: '<svg viewBox="0 0 24 24"><path d="M12 2c1.4 0 2 1.6 2 3.5V9l8 4.5V16l-8-2v4l2.5 2v1.5L12 20.5 7.5 21.5V20l2.5-2v-4l-8 2v-2.5L10 9V5.5C10 3.6 10.6 2 12 2z" fill="#d9573b"/></svg>',
  bussola: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#c98a2b"/><circle cx="12" cy="12" r="7.8" fill="#fffcf4"/><path d="M12 5.5 14.6 12H9.4z" fill="#d9573b"/><path d="M12 18.5 9.4 12h5.2z" fill="#4b475c"/><circle cx="12" cy="12" r="1.2" fill="#fffcf4"/></svg>',
  carroca: '<svg viewBox="0 0 24 24"><path d="M3 7h14v7H3z" fill="#a8743f"/><path d="M17 12h5" stroke="#6f4526" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="16" r="4.5" fill="#d9a86c" stroke="#6f4526" stroke-width="2"/><circle cx="9" cy="16" r="1.2" fill="#6f4526"/></svg>',
};
const esc = (v: string) => v.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Obras que também aparecem no menu (vêm de building.ts)
export interface BuildOption {
  id: string; theme: Theme; name: string; what: string; cost: Partial<Record<Res, number>>; verb?: string;
  shown?: () => boolean;   // só aparece no menu quando isto der true
  owned?: () => string;    // se já não se pode repetir, o que o botão diz ("Já sabes")
  requires?: () => { text: string; done: boolean }[];   // o que é preciso ter feito antes, além de pagar
}

// O que se tem e o que é preciso de cada material, a verde ou a vermelho
export const costHTML = (inv: Inventory, cost: Partial<Record<Res, number>>) => Object.entries(cost).map(([r, n]) => {
  const { icon, label } = RESOURCES.find(x => x.id === r)!, has = inv.res[r as Res];
  return `<span class="custo ${has >= (n as number) ? "ok" : "falta"}" title="${label}">${icon}${has}/${n}</span>`;
}).join("");

export function mountInventoryUI(inv: Inventory, signal: AbortSignal, onMake: (rc: Recipe) => void,
  builds: BuildOption[] = [], onBuild: (id: string) => void = () => {}) {
  const bar = document.getElementById("inv")!;
  const list = document.getElementById("receitas")!;
  const tabs = document.getElementById("temas")!;
  let theme: Theme = THEMES[0].id;
  const panel = document.getElementById("oficina")!;
  const needsHTML = (b: BuildOption) => {
    const needs = b.requires?.() ?? [];
    return needs.length ? `<div class="custos pede">${needs.map(n =>
      `<span class="custo ${n.done ? "ok" : "falta"}">${n.done ? "✓ " : ""}${n.text}</span>`).join("")}</div>` : "";
  };
  const render = () => {
    const tools = [...inv.tools].filter(shown);
    bar.innerHTML = RESOURCES.map(r =>
      `<div class="slot" title="${r.label}">${r.icon}<b>${inv.res[r.id]}</b><span>${r.label}</span></div>`).join("") +
      (tools.length ? `<div class="ferr">${tools.map(t => {
        const name = esc(RECIPES.find(r => r.id === t)!.name);
        return `<div class="slot" title="${name}">${TOOL_ICONS[t] ?? ""}<span>${name}</span></div>`;
      }).join("")}</div>` : "");
    tabs.querySelectorAll<HTMLButtonElement>("[role=tab]").forEach(t => {
      const on = t.dataset.tema === theme;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    list.setAttribute("aria-labelledby", "tema-" + theme);
    list.innerHTML = RECIPES.filter(rc => rc.theme === theme && shown(rc.id)).map(rc => {
      const owned = rc.tool && inv.has(rc.id);
      const cost = costHTML(inv, rc.cost);
      return `<li>
        <div class="rc-txt"><h3>${rc.name}</h3><p>${rc.what}</p><div class="custos">${cost}</div></div>
        <button type="button" data-id="${rc.id}" ${inv.canMake(rc) ? "" : "disabled"}>${owned ? "Já tens" : "Fazer"}</button>
      </li>`;
    }).join("") + builds.filter(b => b.theme === theme && (b.shown?.() ?? true)).map(b => `<li>
        <div class="rc-txt"><h3>${b.name}</h3><p>${b.what}</p>${needsHTML(b)}<div class="custos">${costHTML(inv, b.cost)}</div></div>
        <button type="button" data-obra="${b.id}" ${inv.canPay(b.cost) && !b.owned?.() && !b.requires?.().some(n => !n.done) ? "" : "disabled"}>${b.owned?.() || (b.verb ?? "Construir")}</button>
      </li>`).join("");
  };
  tabs.innerHTML = THEMES.filter(t => [...RECIPES, ...builds].some(r => r.theme === t.id)).map(t =>
    `<button type="button" role="tab" id="tema-${t.id}" data-tema="${t.id}" aria-controls="receitas">${t.icon}<span>${t.label}</span></button>`).join("");
  const showTheme = (id: Theme) => {
    theme = id;
    render();
    list.scrollTop = 0;
    document.getElementById("tema-" + id)!.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  tabs.addEventListener("click", e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-tema]");
    if (b) showTheme(b.dataset.tema as Theme);
  }, { signal });
  // Setas do teclado mudam de separador (sem fazer andar o boneco)
  tabs.addEventListener("keydown", e => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault(); e.stopPropagation();
    const ids = Array.from(tabs.querySelectorAll<HTMLElement>("[data-tema]")).map(t => t.dataset.tema as Theme);
    showTheme(ids[(ids.indexOf(theme) + step + ids.length) % ids.length]);
    document.getElementById("tema-" + theme)!.focus();
  }, { signal });
  list.addEventListener("click", e => {
    const b = (e.target as HTMLElement).closest("button") as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    if (b.dataset.obra) { open(false); onBuild(b.dataset.obra); return; }
    const rc = RECIPES.find(r => r.id === b.dataset.id)!;
    if (inv.make(rc)) onMake(rc);
  }, { signal });
  const open = (v: boolean) => { panel.hidden = !v; if (v) render(); };
  document.getElementById("fabricar")!.addEventListener("click", () => open(panel.hidden), { signal });
  document.getElementById("fechar")!.addEventListener("click", () => open(false), { signal });
  inv.onChange(render);
  render();
  return { toggle: () => open(panel.hidden), openAt: (id: Theme) => { open(true); showTheme(id); }, close: () => open(false), isOpen: () => !panel.hidden };
}
