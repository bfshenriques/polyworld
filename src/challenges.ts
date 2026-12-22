// Painel de desafios: o que há para descobrir no mundo e o que já foi visto.
// Não diz onde fica cada coisa: descobrir isso é que é o desafio.

// Os jogos gravam o id: não mudar os que já existem
export const CHALLENGES = [
  { id: "dragao", name: "Dragão", found: "Encontraste o dragão!" },
  { id: "viking", name: "Gigante viking", found: "Encontraste o gigante viking!" },
  { id: "natal", name: "Pai Natal", found: "Encontraste o Pai Natal!" },
  { id: "eiffel", name: "Torre Eiffel", found: "Encontraste a Torre Eiffel!" },
  { id: "coliseu", name: "Coliseu", found: "Encontraste o Coliseu!" },
  { id: "santana", name: "Casinhas de palha", found: "Encontraste as casinhas de Santana!" },
  { id: "teide", name: "Vulcão Teide", found: "Subiste ao vulcão Teide!" },
  { id: "santorini", name: "Cúpulas azuis", found: "Encontraste as cúpulas azuis de Santorini!" },
  { id: "moai", name: "Estátuas moai", found: "Encontraste as estátuas moai!" },
  { id: "tartarugas", name: "Tartarugas gigantes", found: "Encontraste as tartarugas gigantes!" },
  { id: "tesouro", name: "Tesouro dos piratas", found: "Encontraste o tesouro dos piratas!" },
  { id: "berlengas", name: "Forte no mar", found: "Encontraste o forte das Berlengas!" },
  { id: "cavaleiros", name: "Cavaleiros de Malta", found: "Encontraste os cavaleiros de Malta!" },
  { id: "monstro", name: "Monstro do lago", found: "Encontraste o monstro do lago!" },
  { id: "stromboli", name: "Vulcão em erupção", found: "Subiste ao Stromboli em erupção!" },
  { id: "liberdade", name: "Estátua da Liberdade", found: "Encontraste a Estátua da Liberdade!" },
  { id: "surf", name: "Onda gigante", found: "Encontraste a onda gigante do Havai!" },
  { id: "golfinhos", name: "Golfinhos", found: "Encontraste os golfinhos!" },
  { id: "cidadevelha", name: "Cidade Velha", found: "Encontraste a Cidade Velha!" },
  { id: "especiarias", name: "Mercado das especiarias", found: "Encontraste o mercado das especiarias!" },
  { id: "komodo", name: "Dragões-de-komodo", found: "Encontraste os dragões-de-komodo!" },
  { id: "torii", name: "Portal vermelho", found: "Encontraste o portal vermelho!" },
  { id: "lagoa", name: "Cabanas na lagoa", found: "Encontraste as cabanas de Bora Bora!" },
] as const;
export type ChallengeId = (typeof CHALLENGES)[number]["id"];

export function mountChallengesUI(seen: Set<string>, signal: AbortSignal, onOpen: () => void) {
  const panel = document.getElementById("desafios")!;
  const button = document.getElementById("desafios-abrir")!;
  const refresh = () => {
    const done = CHALLENGES.filter(c => seen.has(c.id)).length;
    button.textContent = `Desafios ${done}/${CHALLENGES.length}`;
    document.getElementById("desafios-conta")!.textContent = done === CHALLENGES.length
      ? "Já viste tudo. Parabéns!" : `Já viste ${done} de ${CHALLENGES.length}. Explora o mundo para encontrares os outros.`;
    document.getElementById("desafios-lista")!.replaceChildren(...CHALLENGES.map(c => {
      const li = document.createElement("li"), ok = seen.has(c.id);
      li.classList.toggle("visto", ok);
      li.append(
        Object.assign(document.createElement("i"), { textContent: ok ? "✓" : "?", ariaHidden: "true" }),
        Object.assign(document.createElement("b"), { textContent: c.name }),
        Object.assign(document.createElement("span"), { textContent: ok ? "Já visto" : "Por ver" }),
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
