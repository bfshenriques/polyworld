// Painel de desafios: o que há para descobrir no mundo e o que já foi visto.
// Não diz onde fica cada coisa: descobrir isso é que é o desafio.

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

export function mountChallengesUI(seen: Set<string>, signal: AbortSignal, onOpen: () => void) {
  const panel = document.getElementById("desafios")!;
  const button = document.getElementById("desafios-abrir")!;
  const refresh = () => {
    const done = CHALLENGES.filter(c => seen.has(c.id)).length;
    setButton(button, "desafios", `Desafios ${done}/${CHALLENGES.length}`);
    document.getElementById("desafios-conta")!.textContent = done === CHALLENGES.length
      ? "Já viste tudo. Parabéns!" : `Já viste ${done} de ${CHALLENGES.length}. Explora o mundo para encontrares os outros.`;
    document.getElementById("desafios-lista")!.replaceChildren(...CHALLENGES.map(c => {
      const li = document.createElement("li"), ok = seen.has(c.id);
      li.classList.toggle("visto", ok);
      li.append(
        Object.assign(document.createElement("i"), { textContent: ok ? "✓" : "?", ariaHidden: "true" }),
        Object.assign(document.createElement("b"), { textContent: c.name }),
        Object.assign(document.createElement("span"), { textContent: c.id === "lua" ? (ok ? "Já feito" : "Por fazer") : ok ? "Já visto" : "Por ver" }),
      );
      return li;
    }));
  };
  const show = (v: boolean) => {
    if (v) { onOpen(); refresh(); }
    panel.hidden = !v;
  };
  button.addEventListener("click", () => show(panel.hidden), { signal });
  document.getElementById("desafios-fechar")!.addEventListener("click", () => show(false), { signal });
  show(false);
  refresh();
  return { refresh, close: () => show(false), isOpen: () => !panel.hidden };
}
