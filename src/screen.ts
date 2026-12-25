// O que se vê no ecrã durante o jogo: o cartão do sítio, o inventário e os nomes dos botões.
// Escolhe-se nas Opções ou nos botões, e fica guardado neste dispositivo.
// No telemóvel começa tudo recolhido; no computador começa tudo à vista.

import { setButton } from "./icons";

const KEY = "terra.ecra";
interface Shown {
  sitio: boolean;       // o cartão com o sítio onde se está
  posicao: boolean;     // nesse cartão: posição, altitude e km percorridos
  seta: boolean;        // nesse cartão: a seta para os Açores ou para casa
  radar: boolean;       // o radar de desafios
  inventario: boolean;
  nomes: boolean;       // os nomes dos botões, ao lado do símbolo
  limpo: boolean;       // esconder tudo, sem perder as escolhas de cima
}
const IDS: (keyof Shown)[] = ["sitio", "posicao", "seta", "radar", "inventario", "nomes", "limpo"];

function load(): Shown {
  const big = !matchMedia("(pointer:coarse)").matches;
  const s: Shown = { sitio: big, posicao: true, seta: true, radar: big, inventario: big, nomes: big, limpo: false };
  try {
    const old = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
    for (const id of IDS) if (typeof old[id] === "boolean") s[id] = old[id];
  } catch { /* sem armazenamento */ }
  return s;
}

export function mountScreenUI(signal: AbortSignal, on: { hide: () => void }) {
  const $ = (id: string) => document.getElementById(id)!;
  const shown = load();
  const eye = $("esconder"), place = $("sitio-abrir"), radar = $("radar-abrir"), bag = $("inv-abrir");
  const boxes = Array.from(document.querySelectorAll<HTMLInputElement>("#opcoes-ver input"));
  const apply = () => {
    for (const id of IDS) document.body.classList.toggle(id === "limpo" ? "limpo" : "sem-" + id, id === "limpo" ? shown.limpo : !shown[id]);
    setButton(eye, shown.limpo ? "olhoFechado" : "olho", shown.limpo ? "Mostrar tudo" : "Esconder tudo");
    place.setAttribute("aria-pressed", String(shown.sitio));
    radar.setAttribute("aria-pressed", String(shown.radar));
    bag.setAttribute("aria-pressed", String(shown.inventario));
    for (const b of boxes) {
      b.checked = shown[b.name as keyof Shown];
      // estas duas são partes do cartão: sem ele não há onde as mostrar
      if (b.name === "posicao" || b.name === "seta") b.disabled = !shown.sitio;
    }
  };
  const set = (id: keyof Shown, v: boolean) => {
    shown[id] = v;
    try { localStorage.setItem(KEY, JSON.stringify(shown)); } catch { /* sem armazenamento */ }
    apply();
  };
  const toggleAll = () => {
    if (!shown.limpo) on.hide();
    set("limpo", !shown.limpo);
  };
  // com tudo escondido, pedir o inventário (tecla I) mostra-o
  const toggleBag = () => {
    if (shown.limpo) { set("limpo", false); set("inventario", true); }
    else set("inventario", !shown.inventario);
  };
  // ligar o radar a um desafio, na lista, mostra-o
  const showRadar = () => { if (shown.limpo) set("limpo", false); set("radar", true); };
  eye.addEventListener("click", toggleAll, { signal });
  bag.addEventListener("click", toggleBag, { signal });
  place.addEventListener("click", () => set("sitio", !shown.sitio), { signal });
  radar.addEventListener("click", () => set("radar", !shown.radar), { signal });
  for (const b of boxes) b.addEventListener("change", () => set(b.name as keyof Shown, b.checked), { signal });
  apply();
  return { toggleAll, toggleBag, showRadar };
}
