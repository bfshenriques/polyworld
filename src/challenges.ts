// Painel de desafios: o que há para descobrir no mundo e o que já foi visto.
// Está arrumado por continente, mas não diz mais do que isso sobre onde fica cada coisa: descobrir é que é o desafio.
// Quem quiser ajuda tem o radar, que diz se está quente ou frio, e pode fazer a bússola, que aponta mesmo para o desafio
// escolhido mas lhe tira metade da Aura.

import { auraOf, auraText, DEEDS } from "./aura";
import { costHTML, RECIPES, TOOL_ICONS, type Inventory } from "./crafting";
import type { Deeds } from "./deeds";
import { FEATURES } from "./features";
import { radarHeat } from "./heat";
import { setButton } from "./icons";
import { isLegend, legendHours, legendOpen } from "./legends";

// Pela ordem em que aparecem no painel. Um continente ainda sem desafios não se mostra.
export const PLACES = {
  lendarios: "Lendários",      // os que só aparecem a certas horas (legends.ts), seja onde for
  europa: "Europa", africa: "África", asia: "Ásia", americaNorte: "América do Norte", americaSul: "América do Sul",
  oceania: "Oceânia", antartida: "Antártida", espaco: "Espaço",
};
type PlaceId = keyof typeof PLACES;

// Só entra aqui o que é mesmo especial: o que há nas outras ilhas é cenário e não conta como desafio.
// Os jogos gravam o id: não mudar os que já existem
const ALL = [
  { id: "atlantida", place: "lendarios", name: "Atlântida", found: "Desafio lendário! Encontraste a Atlântida!" },
  { id: "dragao", place: "europa", name: "Dragão", found: "Encontraste o dragão!" },
  { id: "viking", place: "europa", name: "Gigante viking", found: "Encontraste o gigante viking!" },
  { id: "natal", place: "europa", name: "Pai Natal", found: "Encontraste o Pai Natal!" },
  { id: "eiffel", place: "europa", name: "Torre Eiffel", found: "Encontraste a Torre Eiffel!" },
  { id: "coliseu", place: "europa", name: "Coliseu", found: "Encontraste o Coliseu!" },
  { id: "guimaraes", place: "europa", name: "Castelo de Guimarães", found: "Encontraste o Castelo de Guimarães!" },
  { id: "escolamagia", place: "europa", name: "Escola de Magia de Brumalva", found: "Encontraste a Escola de Magia de Brumalva!" },
  { id: "partenon", place: "europa", name: "Parténon", found: "Encontraste o Parténon, no alto da Acrópole!" },
  { id: "colosso", place: "europa", name: "Colosso de Rodes", found: "Encontraste o Colosso de Rodes!" },
  { id: "galinha", place: "europa", name: "Galinha dos ovos de ouro", found: "Trouxeste a galinha dos ovos de ouro!" },
  { id: "piramides", place: "africa", name: "Pirâmides e Esfinge", found: "Encontraste as pirâmides e a Esfinge!" },
  { id: "cavalotroia", place: "asia", name: "Cavalo de Troia", found: "Encontraste o Cavalo de Troia!" },
  { id: "muralha", place: "asia", name: "Muralha da China", found: "Encontraste a Muralha da China!" },
  { id: "godzilla", place: "asia", name: "Godzilla", found: "Encontraste o Godzilla!" },
  { id: "mexico", place: "americaNorte", name: "Pirâmides astecas e maias", found: "Encontraste as pirâmides do México!" },
  { id: "barcopirata", place: "americaNorte", name: "Barco pirata Malagueta Brava", found: "Encontraste o Malagueta Brava, o barco pirata!" },
  { id: "canaveral", place: "americaNorte", name: "Centro de lançamento de foguetões", found: "Descolagem! Encontraste o centro de lançamento do Cabo Canaveral!" },
  { id: "argentinossauros", place: "americaSul", name: "Argentinossauros", found: "Encontraste os argentinossauros!" },
  { id: "trex", place: "americaNorte", name: "Bando de T-Rex", found: "Encontraste o bando de T-Rex!" },
  { id: "mamutes", place: "antartida", name: "Mamutes gigantes", found: "Encontraste os mamutes gigantes!" },
  { id: "lua", place: "espaco", name: "Volta à Lua", found: "Deste a volta à Lua e voltaste ao mesmo sítio!" },
] as const satisfies readonly { id: string; place: PlaceId; name: string; found: string }[];
export const CHALLENGES = ALL.filter(c => c.id !== "galinha" || FEATURES.feijao);
export type ChallengeId = (typeof ALL)[number]["id"];

// A Aura do jogador: os desafios que já fez (em "aided", os que fez com a bússola) e o resto que também dá Aura
export const totalAura = (seen: Set<string>, aided: Set<string>, deeds: Deeds) =>
  deeds.points() + CHALLENGES.reduce((sum, c) => sum + (seen.has(c.id) ? auraOf(c.id, aided.has(c.id)) : 0), 0);

const COMPASS = RECIPES.find(r => r.id === "bussola")!;

export function mountChallengesUI(seen: Set<string>, aided: Set<string>, deeds: Deeds, inv: Inventory, signal: AbortSignal, on: {
  open: () => void;
  made: () => void;                              // acabou de fazer a bússola
  target: () => ChallengeId | null;              // para onde a bússola aponta
  point: (id: ChallengeId | null) => void;       // escolheu um desafio, ou desligou-a
  distance: (id: ChallengeId) => number | null;  // km até se encontrar, ou null se não estiver em sítio nenhum
  radar: () => ChallengeId | null;               // o que o radar segue, se se escolheu um
  track: (id: ChallengeId | null) => void;       // pôs o radar a seguir um desafio, ou desligou-o
}) {
  const panel = document.getElementById("desafios")!;
  const button = document.getElementById("desafios-abrir")!;
  const compass = document.getElementById("bussola")!;
  const list = document.getElementById("desafios-lista")!;
  // os continentes abertos continuam abertos quando a lista se refaz; começa pelos lendários e pela Europa, onde o jogo começa
  const opened = new Set<string>(["lendarios", "europa"]);
  let asking: ChallengeId | null = null;         // o desafio em que se está a avisar que a bússola tira Aura
  const warm = new Map<ChallengeId, HTMLElement>();   // as linhas que mostram se está quente ou frio
  const drawHeat = () => {
    for (const [id, li] of warm) {
      const km = on.distance(id);
      if (km === null) continue;
      const heat = radarHeat(km);
      li.style.setProperty("--calor", heat?.color ?? "#6b6880");
      li.style.setProperty("--tinta", heat?.ink ?? "#fff");
      li.querySelector(".calor")!.textContent = heat?.label ?? "Sem sinal";
    }
  };
  const drawCompass = () => {
    const has = inv.has("bussola");
    compass.innerHTML = `${TOOL_ICONS.bussola}<div><h3>${COMPASS.name}</h3><p>${has ? "Escolhe um desafio e segue a seta." : COMPASS.what}</p>${
      has ? "" : `<div class="custos">${costHTML(inv, COMPASS.cost)}</div>`}</div>${
      has ? "" : `<button type="button" class="sim" ${inv.canMake(COMPASS) ? "" : "disabled"}>Fazer</button>`}`;
  };
  const refresh = () => {
    const done = CHALLENGES.filter(c => seen.has(c.id)).length;
    setButton(button, "desafios", `Desafios ${done}/${CHALLENGES.length}`);
    document.getElementById("desafios-conta")!.textContent = done === CHALLENGES.length
      ? "Já viste tudo. Parabéns!" : `Já viste ${done} de ${CHALLENGES.length}. Explora o mundo para encontrares os outros.`;
    drawCompass();
    const top = panel.scrollTop;
    warm.clear();
    list.replaceChildren(...(DEEDS.length ? [deedGroup()] : []), ...(Object.keys(PLACES) as PlaceId[]).flatMap(place => {
      const here = CHALLENGES.filter(c => c.place === place);
      return here.length ? [group(place, here)] : [];
    }));
    panel.scrollTop = top;
    drawHeat();
  };
  // o que se pode repetir, para ganhar Aura sem depender dos desafios
  const deedGroup = () => {
    const box = document.createElement("details");
    box.open = opened.has("jogar");
    box.dataset.id = "jogar";
    box.innerHTML = `<summary><b>Aura a jogar</b><span>Podes repetir</span></summary><ul>${DEEDS.map(d => {
      const n = deeds.count(d.id);
      return `<li><i aria-hidden="true">↻</i><div><b>${d.name}</b><span>${n ? `${n} ${n === 1 ? "vez" : "vezes"}` : "Por fazer"}<em>+${d.points} Aura</em></span>${
        d.every ? `<small>Volta a contar ${auraText(d.every)} km depois.</small>` : ""}</div></li>`;
    }).join("")}</ul>`;
    return box;
  };
  const group = (place: PlaceId, here: (typeof CHALLENGES)[number][]) => {
    const box = document.createElement("details"), head = document.createElement("summary"), ul = document.createElement("ul");
    const done = here.filter(c => seen.has(c.id)).length;
    box.open = opened.has(place);
    box.dataset.id = place;
    box.classList.toggle("completo", done === here.length);
    box.classList.toggle("apontado", inv.has("bussola") && here.some(c => c.id === on.target()));
    head.append(
      Object.assign(document.createElement("b"), { textContent: PLACES[place] }),
      Object.assign(document.createElement("span"), { textContent: `${done === here.length ? "✓ " : ""}${done} de ${here.length}` }),
    );
    ul.append(...here.map(row));
    box.append(head, ul);
    return box;
  };
  const row = (c: (typeof CHALLENGES)[number]) => {
    const li = document.createElement("li"), ok = seen.has(c.id);
    li.classList.toggle("visto", ok);
    const text = document.createElement("div");
    const state = Object.assign(document.createElement("span"), { textContent: c.id === "lua" || c.id === "galinha" ? (ok ? "Já feito" : "Por fazer") : ok ? "Já visto" : "Por ver" });
    state.append(Object.assign(document.createElement("em"), { textContent: `+${auraOf(c.id, aided.has(c.id))} Aura` }));
    text.append(Object.assign(document.createElement("b"), { textContent: c.name }), state);
    if (isLegend(c.id)) text.append(Object.assign(document.createElement("small"), { textContent: legendOpen(c.id) ? `Está lá agora! Só aparece ${legendHours(c.id)}.` : `Só aparece ${legendHours(c.id)}.` }));
    if (aided.has(c.id)) text.append(Object.assign(document.createElement("small"), { textContent: "Com bússola: metade da Aura." }));
    li.append(Object.assign(document.createElement("i"), { textContent: ok ? "✓" : "?", ariaHidden: "true" }), text);
    const button = (label: string, name: string, click: () => void, cls = "") => {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: label, className: cls });
      b.setAttribute("aria-label", name);
      b.addEventListener("click", click);
      return b;
    };
    const buttons = Object.assign(document.createElement("div"), { className: "acoes" });
    const aimed = inv.has("bussola") && on.target() === c.id;
    li.classList.toggle("apontado", aimed);
    const point = () => { asking = null; on.point(c.id); show(false); };   // fecha-se o painel para se ver a seta
    if (asking === c.id) {
      li.classList.add("a-avisar");
      text.append(Object.assign(document.createElement("p"), {
        textContent: `Com a bússola, este desafio passa a dar ${auraOf(c.id, true)} Aura em vez de ${auraOf(c.id)}. Desligá-la depois não devolve os pontos.`,
      }));
      buttons.append(
        button("Apontar", `Apontar a bússola para: ${c.name}`, point, "sim"),
        button("Cancelar", "Não apontar a bússola", () => { asking = null; refresh(); }),
      );
    } else {
      if (!ok && on.distance(c.id) !== null) {
        const tracked = on.radar() === c.id;
        text.querySelector("span")!.prepend(Object.assign(document.createElement("strong"), { className: "calor" }));
        warm.set(c.id, li);
        buttons.append(button(tracked ? "Desligar radar" : "Ativar radar", `${tracked ? "Desligar o radar de" : "Ativar o radar para"}: ${c.name}`, () => {
          on.track(tracked ? null : c.id);
          if (tracked) refresh(); else show(false);
        }));
      }
      if (inv.has("bussola")) buttons.append(button(aimed ? "Desligar bússola" : "Apontar",
        aimed ? `Desligar a bússola, que aponta para: ${c.name}` : `Apontar a bússola para: ${c.name}`, () => {
          if (aimed) { on.point(null); refresh(); }
          else if (ok || aided.has(c.id)) point();
          else { asking = c.id; refresh(); }
        }));
    }
    if (buttons.childElementCount) li.append(buttons);
    return li;
  };
  const show = (v: boolean) => {
    asking = null;
    if (v) {
      on.open();
      const aimed = CHALLENGES.find(c => c.id === on.target());
      if (aimed) opened.add(aimed.place);
      refresh();
    }
    panel.hidden = !v;
  };
  // "toggle" não sobe na página: apanha-se na descida
  list.addEventListener("toggle", e => {
    const d = e.target as HTMLDetailsElement;
    if (!d.isConnected) return;
    if (d.open) opened.add(d.dataset.id!); else opened.delete(d.dataset.id!);
  }, { signal, capture: true });
  button.addEventListener("click", () => show(panel.hidden), { signal });
  document.getElementById("desafios-fechar")!.addEventListener("click", () => show(false), { signal });
  compass.addEventListener("click", e => {
    if (!(e.target as HTMLElement).closest("button") || !inv.make(COMPASS)) return;
    refresh();
    on.made();
  }, { signal });
  // com o painel aberto podem chegar materiais (a comida das cercas, por exemplo)
  inv.onChange(() => { if (!panel.hidden && !inv.has("bussola")) drawCompass(); });
  show(false);
  refresh();
  return { refresh, drawHeat, close: () => show(false), isOpen: () => !panel.hidden };
}
