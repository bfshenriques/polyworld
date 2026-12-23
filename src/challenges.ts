// Painel de desafios: o que há para descobrir no mundo e o que já foi visto.
// Não diz onde fica cada coisa: descobrir isso é que é o desafio. Quem quiser ajuda faz a bússola,
// que aponta para o desafio escolhido.

import { costHTML, RECIPES, TOOL_ICONS, type Inventory } from "./crafting";
import { setButton } from "./icons";

// Só entra aqui o que é mesmo especial: o que há nas outras ilhas é cenário e não conta como desafio.
// Os jogos gravam o id: não mudar os que já existem
export const CHALLENGES = [
  { id: "dragao", name: "Dragão", found: "Encontraste o dragão!" },
  { id: "viking", name: "Gigante viking", found: "Encontraste o gigante viking!" },
  { id: "natal", name: "Pai Natal", found: "Encontraste o Pai Natal!" },
  { id: "eiffel", name: "Torre Eiffel", found: "Encontraste a Torre Eiffel!" },
  { id: "coliseu", name: "Coliseu", found: "Encontraste o Coliseu!" },
  { id: "trex", name: "Bando de T-Rex", found: "Encontraste o bando de T-Rex!" },
  { id: "lua", name: "Volta à Lua", found: "Deste a volta à Lua e voltaste ao mesmo sítio!" },
] as const;
export type ChallengeId = (typeof CHALLENGES)[number]["id"];

const COMPASS = RECIPES.find(r => r.id === "bussola")!;

export function mountChallengesUI(seen: Set<string>, inv: Inventory, signal: AbortSignal, on: {
  open: () => void;
  made: () => void;                              // acabou de fazer a bússola
  target: () => ChallengeId | null;              // para onde a bússola aponta
  point: (id: ChallengeId | null) => void;       // escolheu um desafio, ou desligou-a
}) {
  const panel = document.getElementById("desafios")!;
  const button = document.getElementById("desafios-abrir")!;
  const compass = document.getElementById("bussola")!;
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
    document.getElementById("desafios-lista")!.replaceChildren(...CHALLENGES.map(c => {
      const li = document.createElement("li"), ok = seen.has(c.id);
      li.classList.toggle("visto", ok);
      const text = document.createElement("div");
      text.append(
        Object.assign(document.createElement("b"), { textContent: c.name }),
        Object.assign(document.createElement("span"), { textContent: c.id === "lua" ? (ok ? "Já feito" : "Por fazer") : ok ? "Já visto" : "Por ver" }),
      );
      li.append(Object.assign(document.createElement("i"), { textContent: ok ? "✓" : "?", ariaHidden: "true" }), text);
      if (inv.has("bussola")) {
        const aimed = on.target() === c.id;
        const b = Object.assign(document.createElement("button"), { type: "button", textContent: aimed ? "Desligar" : "Apontar" });
        b.setAttribute("aria-label", aimed ? `Desligar a bússola, que aponta para: ${c.name}` : `Apontar a bússola para: ${c.name}`);
        li.classList.toggle("apontado", aimed);
        b.addEventListener("click", () => {
          on.point(aimed ? null : c.id);
          if (aimed) refresh(); else show(false);   // fecha-se o painel para se ver a seta
        });
        li.append(b);
      }
      return li;
    }));
  };
  const show = (v: boolean) => {
    if (v) { on.open(); refresh(); }
    panel.hidden = !v;
  };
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
  return { refresh, close: () => show(false), isOpen: () => !panel.hidden };
}
