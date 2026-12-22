// O inventário de animais: os que seguem o jogador e os que estão nas cercas.
import { SPECIES, type SpeciesId } from "./animals";
import type { Pen } from "./pens";

export interface FollowerRow { id: SpeciesId; pulls: boolean; ridden: boolean; canPull: boolean; canRide: boolean; ref: unknown }   // ref: só para o main.ts saber qual é

export function mountAnimalsUI(signal: AbortSignal, on: {
  open: () => void;
  followers: () => FollowerRow[]; max: number;
  pens: () => { pen: Pen; place: string; far: number; capacity: number; rate: number; full: boolean }[];
  nearPen: () => boolean;            // há uma cerca com lugar aqui ao pé?
  leave: (f: FollowerRow) => void; release: (f: FollowerRow) => void; pull: (f: FollowerRow) => void;
  ride: (f: FollowerRow) => void;
  rex: () => { ridden: boolean; canRide: boolean } | null;      // o T-Rex do jogador, se tiver um
  rideRex: () => void; releaseRex: () => void;
  bring: (pen: Pen, id: SpeciesId) => void;
}) {
  const $ = (id: string) => document.getElementById(id)!;
  const panel = $("animais"), button = $("animais-abrir"), body = $("animais-lista");
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = "", className = "") =>
    Object.assign(document.createElement(tag), { textContent: text, className });
  const btn = (text: string, run: () => void, className = "") => {
    const b = Object.assign(el("button", text, className), { type: "button" as const });
    b.addEventListener("click", run);
    return b;
  };
  const row = (name: string, note: string, buttons: HTMLElement[]) => {
    const li = el("li"), txt = el("p"), acts = el("div");
    txt.append(el("b", name), el("span", note));
    acts.append(...buttons);
    li.append(txt, acts);
    return li;
  };
  const refresh = () => {
    const mine = on.followers(), pens = on.pens(), rex = on.rex();
    button.hidden = !mine.length && !pens.length && !rex;
    if (button.hidden) panel.hidden = true;
    if (panel.hidden) return;
    const out: HTMLElement[] = [el("h3", `Contigo: ${mine.length} de ${on.max}`)];
    if (!mine.length) out.push(el("p", "Nenhum animal te segue. Aproxima-te de um e doma-o com 2 comida."));
    const list = el("ul");
    // soltar pede um segundo toque, para não se perder um animal sem querer
    const freeBtn = (run: () => void) => {
      let sure = false;
      const free = btn("Soltar", () => {
        if (sure) { run(); return; }
        sure = true; free.textContent = "A sério?";
        window.setTimeout(() => { sure = false; free.textContent = "Soltar"; }, 3000);
      });
      return free;
    };
    const ride = (run: () => void) => btn("Montar", () => { show(false); run(); });
    if (rex) list.append(row("T-Rex", rex.ridden ? "Vais montado nele" : "Não conta para os " + on.max, [
      ...(rex.canRide ? [ride(on.rideRex)] : []), ...(rex.ridden ? [] : [freeBtn(on.releaseRex)]),
    ]));
    for (const f of mine) {
      if (f.ridden) { list.append(row(SPECIES[f.id].name, "Vais montado nele", [])); continue; }
      const free = freeBtn(() => on.release(f));
      list.append(row(SPECIES[f.id].name, f.pulls ? "Puxa a carroça" : "", [
        ...(f.canRide ? [ride(() => on.ride(f))] : []),
        ...(f.canPull ? [btn("Pôr a puxar", () => on.pull(f))] : []), free,
        ...(on.nearPen() ? [btn("Pôr na cerca", () => on.leave(f), "sim")] : []),
      ]));
    }
    out.push(list);
    for (const { pen, place, far, capacity, rate, full } of pens) {
      out.push(el("h3", `Cerca ${place}`));
      out.push(el("p", `${pen.residents.length} de ${capacity} animais, a ${Math.round(far)} km. ` + (!pen.residents.length ? "Leva para lá os teus animais."
        : `Dá ${rate} comida por minuto e tem ${Math.floor(pen.food)} à tua espera${full ? ": está cheia, vai buscá-la" : ""}.`)));
      const ul = el("ul");
      for (const id of new Set(pen.residents.map(r => r.id))) {
        const n = pen.residents.filter(r => r.id === id).length, { food, what } = SPECIES[id].gives!;
        const go = btn(n > 1 ? "Levar um comigo" : "Levar comigo", () => on.bring(pen, id));
        if (n > 1 && SPECIES[id].fem) go.textContent = "Levar uma comigo";
        go.disabled = mine.length >= on.max;
        ul.append(row(SPECIES[id].name + (n > 1 ? ` × ${n}` : ""), `${food * n} por minuto: ${what}`, [go]));
      }
      out.push(ul);
    }
    body.replaceChildren(...out);
  };
  const show = (v: boolean) => {
    if (v) on.open();
    panel.hidden = !v;
    refresh();
  };
  button.addEventListener("click", () => show(panel.hidden), { signal });
  $("animais-fechar").addEventListener("click", () => show(false), { signal });
  panel.hidden = true;
  return { refresh, close: () => { panel.hidden = true; }, isOpen: () => !panel.hidden };
}
