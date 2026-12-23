// Painel de ajuda: o que há para desbloquear, os passos que pede e os que já estão feitos.
// Os custos e os requisitos vêm das receitas, das habilidades e das obras, para nunca ficarem desatualizados.
// Para outra linha basta acrescentá-la em ENTRIES, com os seus passos.

import { costHTML, RECIPES, TOOL_ICONS, type Inventory, type ItemId, type Theme } from "./crafting";
import type { BeanStage } from "./beanstalk";
import { EGG, EGG_EVERY } from "./hen";
import { FEATURES } from "./features";
import { FLAG_OPTION } from "./flags";
import { ICONS } from "./icons";
import { ROCKET_OPTION } from "./rocket";
import { SKILLS, type SkillId, type Skills } from "./skills";
import { TAME_COST } from "./cart";
import { MAX_FOLLOWERS } from "./flock";

type Cost = Inventory["res"] | Partial<Inventory["res"]>;
// O que o painel precisa de saber do jogo
export interface HelpState {
  inv: Inventory; skills: Skills;
  tamed: boolean; puller: boolean; horse: boolean;    // tem algum animal, um que puxe a carroça, um cavalo
  rex: boolean; packSeen: boolean;                    // tem um T-Rex, já encontrou o bando
  pen: boolean; penUsed: boolean;                     // tem uma cerca, e com animais lá dentro
  cow: boolean; bean: BeanStage; hen: boolean;        // tem uma vaca atrás de si, em que ponto está o pé de feijão, tem a galinha
  fire: boolean; flag: boolean; rocket: boolean; moon: boolean;
}
interface Step { text: string; done: boolean; cost?: Cost }   // cost: o que ainda há para pagar no menu Fabricar
interface Entry {
  id: string; group: string; icon: string; name: string; what: string; on?: boolean;
  got: (s: HelpState) => boolean;
  steps: (s: HelpState) => Step[];
  tip?: string;
  make?: Theme;         // o separador do menu Fabricar onde se faz
}

const TABS: Record<Theme, string> = { ferramentas: "Ferramentas", viagem: "Viagem", casas: "Casas", habilidades: "Habilidades" };
const recipe = (id: ItemId) => RECIPES.find(r => r.id === id)!;
const skill = (id: SkillId) => SKILLS.find(s => s.id === id)!;

const pay = (s: HelpState, cost: Cost, text = "Juntar os materiais"): Step => ({ text, cost, done: s.inv.canPay(cost) });
// o metal só sai das rochas com uma picareta
const pick = (s: HelpState, cost: Cost): Step[] =>
  cost.metal ? [{ text: "Ter uma picareta, para tirar metal das rochas da serra", done: s.inv.has("picareta") || s.inv.res.metal >= cost.metal }] : [];
const learn = (s: HelpState, id: SkillId): Step => ({ text: `Aprender a habilidade ${skill(id).name}`, done: s.skills.has(id), cost: s.skills.has(id) ? undefined : skill(id).cost });

const tool = (id: ItemId, group: string, on = true): Entry => {
  const { name, what, cost, theme } = recipe(id);
  return { id, group, icon: TOOL_ICONS[id], name, what, on, make: theme, got: s => s.inv.has(id), steps: s => [...pick(s, cost), pay(s, cost)] };
};
const ability = (id: SkillId, group: string, icon: string, extra: Partial<Entry> = {}): Entry => {
  const { name, what, cost, on } = skill(id);
  return {
    id, group, icon, name, what, on, make: "habilidades", got: s => s.skills.has(id),
    steps: s => [...(skill(id).needs?.(k => s.skills.has(k), s.skills.progress) ?? []), ...pick(s, cost), pay(s, cost)], ...extra,
  };
};

const TOOLS = "Ferramentas", TRAVEL = "Viagem", ANIMALS = "Animais", BUILDING = "Construção", FUN = "Diversão";
const CARTS = FEATURES.animais && FEATURES.carrocas;
const ENTRIES: Entry[] = [
  tool("machado", TOOLS),
  tool("picareta", TOOLS),
  ability("mineiro", TOOLS, ICONS.picareta),

  {
    id: "fogueira", group: TRAVEL, icon: ICONS.fogueira, name: "Fogueira", what: recipe("fogueira").what, make: "viagem",
    got: s => s.fire, steps: s => [pay(s, recipe("fogueira").cost)],
  },
  {
    id: "bandeira", group: TRAVEL, icon: ICONS.bandeira, name: "Bandeiras", what: FLAG_OPTION.what, make: "viagem", on: FEATURES.bandeiras,
    got: s => s.flag, steps: s => [pay(s, FLAG_OPTION.cost)],
  },
  tool("jangada", TRAVEL),
  tool("barco", TRAVEL, FEATURES.barco),
  tool("aviao", TRAVEL, FEATURES.aviao),
  { ...tool("bussola", TRAVEL), tip: "Faz-se no botão Desafios, e é lá que escolhes para onde aponta." },
  ability("pilotar", TRAVEL, ICONS.voar, {
    steps: s => [
      { text: "Ter um avião", done: s.inv.has("aviao") },
      ...skill("pilotar").needs!(k => s.skills.has(k), s.skills.progress),
      ...pick(s, skill("pilotar").cost), pay(s, skill("pilotar").cost),
    ],
    tip: "Só contam as viagens em que o avião chega sozinho ao destino do Mapa. Se carregares em Aterrar a meio, essa não conta.",
  }),
  {
    id: "foguetao", group: TRAVEL, icon: ICONS.foguetao, name: "Foguetão", what: ROCKET_OPTION.what, make: "viagem", on: FEATURES.foguetao,
    got: s => s.rocket || s.moon, steps: s => [...pick(s, ROCKET_OPTION.cost), pay(s, ROCKET_OPTION.cost)],
    tip: "Só aparece em Fabricar quando tiveres os materiais todos. Cada foguetão dá para uma viagem.",
  },

  {
    id: "domar", group: ANIMALS, icon: ICONS.animais, name: "Domar animais", what: `Seguem-te para todo o lado, até ${MAX_FOLLOWERS} de cada vez.`, on: CARTS,
    got: s => s.tamed,
    steps: s => [pay(s, TAME_COST, "Ter comida para lhe dar"), { text: "Chegar ao pé de um animal manso e carregar em Domar", done: false }],
    tip: "Os veados e as renas fogem e não se deixam domar.",
  },
  {
    id: "carroca", group: ANIMALS, icon: TOOL_ICONS.carroca, name: "Carroça", what: "Andas mais depressa do que a pé.", make: "viagem", on: CARTS,
    got: s => s.puller && s.inv.has("carroca"),
    steps: s => [
      { text: "Domar um cavalo, um boi ou um burro", done: s.puller },
      { text: "Fazer a carroça", done: s.inv.has("carroca"), cost: s.inv.has("carroca") ? undefined : recipe("carroca").cost },
    ],
    tip: "Depois carrega em Subir à carroça.",
  },
  {
    id: "cavalo", group: ANIMALS, icon: ICONS.cavalo, name: "Montar um cavalo", what: "É mais rápido do que a carroça.", make: "habilidades", on: skill("montar").on,
    got: s => s.skills.has("montar") && s.horse,
    steps: s => [learn(s, "montar"), { text: "Domar um cavalo", done: s.horse }],
    tip: "Depois carrega em Montar o cavalo.",
  },
  {
    id: "trex", group: ANIMALS, icon: ICONS.trex, name: "Montar um T-Rex", what: "Sobe as serras sem abrandar e vai contigo para todo o lado.", make: "habilidades", on: skill("montar").on,
    got: s => s.rex,
    steps: s => [learn(s, "montar"), { text: "Encontrar o bando de T-Rex, que é um dos Desafios", done: s.packSeen }, { text: "Chegar ao pé de um dos grandes e carregar em Montar o T-Rex", done: false }],
  },
  {
    id: "cerca", group: ANIMALS, icon: ICONS.cerca, name: "Cercas", what: "Os animais que lá deixares dão-te comida.", make: "habilidades", on: skill("pecuaria").on,
    got: s => s.penUsed,
    steps: s => [
      learn(s, "pecuaria"),
      { text: "Fechar um espaço com paredes de madeira e responder Sim à pergunta", done: s.pen },
      { text: "Levar lá os teus animais e carregar em Deixar os animais aqui", done: false },
    ],
    tip: "O animal que puxa a carroça não fica na cerca.",
  },

  ability("pedreiro", BUILDING, '<svg viewBox="0 0 24 24"><path d="M3 21V6h4v3h3V6h4v3h3V6h4v15z" fill="#9a9288"/><path d="M10 21v-5a2 2 0 0 1 4 0v5z" fill="#4b475c"/></svg>', {
    name: "Construir em pedra", what: "Muros, uma casa, uma torre e um castelo.",
    tip: "Depois de aprenderes Pedreiro, as construções em pedra aparecem em Fabricar, Casas.",
  }),

  {
    id: "galinha", group: FUN, icon: ICONS.galinha, name: "Galinha dos ovos de ouro", on: FEATURES.feijao && CARTS,
    what: `Vai contigo e põe um ovo de ouro a cada ${EGG_EVERY / 60} minutos. Cada ovo vale ${EGG.madeira} de cada material.`,
    got: s => s.hen,
    steps: s => [
      { text: "Levar uma vaca domada ao velhote dos feijões mágicos, que é um dos Desafios", done: s.bean !== "nada" },
      { text: "Plantar os feijões no canteiro ao lado dele", done: s.bean === "plantado" },
      { text: "Subir ao pé de feijão e trazer a galinha do castelo dos gigantes", done: false },
    ],
    tip: "Os gigantes estão a dormir. Quando um deixar de ressonar, para e fica quieto dentro do círculo dele. Se te apanharem, voltas ao chão sem perder nada.",
  },
  ability("futebol", FUN, ICONS.bola, { tip: "O botão Futebol faz aparecer a bola e guarda-a. Corre contra ela para a levares contigo e carrega em Chutar para um chuto forte." }),
];

const MATERIALS: [string, string][] = [
  ["Madeira", "Corta árvores. Com um machado basta um golpe."],
  ["Pedra", "Parte rochas. As da serra, acima dos 600 m, dão mais."],
  ["Metal", "Parte rochas da serra, com uma picareta."],
  ["Água", "Enche à beira do mar ou numa nascente, ou corta um cato."],
  ["Comida", "Apanha bagas nos arbustos" + (skill("pecuaria").on ? ", ou põe animais numa cerca." : ".")],
];

export function mountHelpUI(inv: Inventory, signal: AbortSignal, on: { open: () => void; state: () => HelpState; make: (theme: Theme) => void }) {
  const $ = (id: string) => document.getElementById(id)!;
  const panel = $("guia"), list = $("guia-lista");
  const opened = new Set<string>();     // as linhas abertas continuam abertas quando a lista se refaz
  const row = (id: string, icon: string, name: string, status: string, kind: string, body: string) =>
    `<details data-id="${id}" class="${kind}"${opened.has(id) ? " open" : ""}><summary>${icon}<b>${name}</b><span>${status}</span></summary><div>${body}</div></details>`;
  const entryHTML = (e: Entry, s: HelpState) => {
    if (e.got(s)) return row(e.id, e.icon, e.name, "✓ Já tens", "tens", `<p>${e.what}</p>${e.tip ? `<p>${e.tip}</p>` : ""}`);
    const steps = e.steps(s), left = steps.filter(x => !x.done).length;
    // só quando ainda há o que fazer no menu; o foguetão só lá está quando se pode pagar
    const make = e.make && steps.some(x => x.cost) && (e.id !== "foguetao" || !left)
      ? `<button type="button" data-tema="${e.make}">Abrir Fabricar, ${TABS[e.make]}</button>` : "";
    return row(e.id, e.icon, e.name, !left ? "Já podes!" : left === 1 ? "Falta 1 passo" : `Faltam ${left} passos`, left ? "" : "podes",
      `<p>${e.what}</p><ol>${steps.map(x => `<li class="${x.done ? "feito" : ""}"><i>${x.done ? "✓" : ""}</i><div>${x.text}${x.done ? '<span class="so-leitor"> (feito)</span>' : ""}${
        x.cost ? `<div class="custos">${costHTML(inv, x.cost)}</div>` : ""}</div></li>`).join("")}</ol>${e.tip ? `<p>${e.tip}</p>` : ""}${make}`);
  };
  const render = () => {
    const s = on.state(), shown = ENTRIES.filter(e => e.on !== false);
    $("guia-conta").textContent = `Já tens ${shown.filter(e => e.got(s)).length} de ${shown.length}. Toca numa linha para veres o que falta.`;
    list.innerHTML = row("materiais", ICONS.mochila, "Onde arranjar materiais", "", "", `<dl>${MATERIALS.map(([n, t]) => `<dt>${n}</dt><dd>${t}</dd>`).join("")}</dl>`)
      + [...new Set(shown.map(e => e.group))].map(g => `<h3>${g}</h3>` + shown.filter(e => e.group === g).map(e => entryHTML(e, s)).join("")).join("");
  };
  const show = (v: boolean) => {
    if (v) { on.open(); render(); }
    panel.hidden = !v;
  };
  const toggle = () => show(panel.hidden);
  // "toggle" não sobe na página: apanha-se na descida
  list.addEventListener("toggle", e => {
    const d = e.target as HTMLDetailsElement;
    if (d.open) opened.add(d.dataset.id!); else opened.delete(d.dataset.id!);
  }, { signal, capture: true });
  list.addEventListener("click", e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-tema]");
    if (b) { show(false); on.make(b.dataset.tema as Theme); }
  }, { signal });
  $("guia-abrir").addEventListener("click", toggle, { signal });
  $("guia-fechar").addEventListener("click", () => show(false), { signal });
  inv.onChange(() => { if (!panel.hidden) render(); });
  panel.hidden = true;
  return { toggle, close: () => show(false), isOpen: () => !panel.hidden };
}
