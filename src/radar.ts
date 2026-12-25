// O radar: diz se se está quente ou frio para o desafio mais próximo por descobrir, ou para um que se escolha.
// Do mais próximo não diz o nome nem a distância: descobrir é que é o desafio. As cores e as distâncias estão em heat.ts.
// Muito perto fica sem sinal, e nunca diz se se está a aquecer ou a arrefecer: isso vê-se pela cor.
import { CHALLENGES, PLACES, type ChallengeId } from "./challenges";
import { radarHeat, SILENT } from "./heat";
import { isLegend, legendHours, legendOpen } from "./legends";

const FARTHER = 1.5;     // só larga o desafio que segue quando ele está este número de vezes mais longe do que outro...
const MARGIN = 30;       // ...e mais estes km, para não andar a saltar entre dois
const BUZZ = [120, 80, 120];

export function mountRadarUI(seen: Set<string>, signal: AbortSignal, on: {
  distance: (id: ChallengeId) => number | null;   // km até se encontrar, ou null se não estiver em sítio nenhum
  chosen: () => ChallengeId | null;               // null: o mais próximo
  choose: (id: ChallengeId | null) => void;
}) {
  const $ = (id: string) => document.getElementById(id)!;
  const card = $("radar"), label = $("radar-calor"), note = $("radar-nota"), button = $("radar-abrir");
  const pick = $("radar-escolha") as HTMLSelectElement;
  let locked: ChallengeId | null = null;                 // o mais próximo que se está a seguir
  let was: { id: ChallengeId; step: number } | null = null;

  const nearest = () => {
    const open = CHALLENGES.flatMap(c => {
      const km = seen.has(c.id) || !legendOpen(c.id) ? null : on.distance(c.id);
      return km === null ? [] : [{ id: c.id, km }];
    });
    if (!open.length) return locked = null;
    const best = open.reduce((a, b) => (b.km < a.km ? b : a)), now = open.find(o => o.id === locked);
    if (!now || now.km > best.km * FARTHER + MARGIN) locked = best.id;
    return locked;
  };

  // os que ainda se podem procurar, por continente
  let listed = "";
  const list = () => {
    const left = CHALLENGES.filter(c => !seen.has(c.id) && on.distance(c.id) !== null);
    const sig = left.map(c => c.id).join();
    if (sig !== listed || !pick.options.length) {
      listed = sig;
      pick.replaceChildren(new Option("O mais próximo", ""), ...Object.entries(PLACES).flatMap(([place, name]) => {
        const here = left.filter(c => c.place === place);
        if (!here.length) return [];
        const group = Object.assign(document.createElement("optgroup"), { label: name });
        group.append(...here.map(c => new Option(c.name, c.id)));
        return [group];
      }));
    }
    const value = on.chosen() ?? "";
    if (pick.value !== value) pick.value = value;
  };

  const update = () => {
    list();
    const id = on.chosen() ?? nearest(), km = id && on.distance(id), heat = km === null ? null : radarHeat(km);
    card.classList.toggle("lendario", !!id && isLegend(id));
    card.classList.toggle("parado", !heat);
    for (const el of [card, button]) {
      if (heat) el.style.setProperty("--calor", heat.color); else el.style.removeProperty("--calor");
    }
    if (heat) card.style.setProperty("--pulso", `${heat.pulse}s`);
    if (heat?.step === 0 && was && was.id === id && was.step > 0 && card.offsetParent) navigator.vibrate?.(BUZZ);
    was = id && heat && { id, step: heat.step };
    write(label, heat?.label ?? (km === null ? "Nada por encontrar" : "Sem sinal"));
    write(note, id && !legendOpen(id) ? `Só aparece ${legendHours(id)}` : km !== null && !heat ? `Está a menos de ${SILENT} km. Procura!` : "");
  };
  const write = (el: HTMLElement, text: string) => { if (el.textContent !== text) el.textContent = text; };

  pick.addEventListener("change", () => {
    on.choose((pick.value || null) as ChallengeId | null);
    pick.blur();                                         // o teclado volta a ser do jogo
    update();
  }, { signal });
  return { update };
}
