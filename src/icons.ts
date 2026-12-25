// Símbolos dos botões. No HTML, um botão pede o seu com data-icon="nome";
// os que mudam durante o jogo (Voar/Aterrar, a ação…) usam setButton.

const svg = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const line = (d: string, color = "currentColor", width = 2.4) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

const PAW = '<g fill="#8a5a34"><ellipse cx="5" cy="11" rx="2" ry="2.7"/><ellipse cx="9.6" cy="6.4" rx="2.1" ry="2.9"/><ellipse cx="14.9" cy="6.4" rx="2.1" ry="2.9"/><ellipse cx="19.4" cy="11" rx="2" ry="2.7"/><path d="M12.2 11c3 0 5.8 3.8 5.8 6.6 0 2-1.4 2.9-3 2.9-1.2 0-1.8-.5-2.8-.5s-1.6.5-2.8.5c-1.6 0-3-.9-3-2.9C6.4 14.8 9.2 11 12.2 11z"/></g>';
const CART = '<path d="M2 11h14v5H2z" fill="#a8743f"/><path d="M16 14h6" stroke="#6f4526" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="18" r="3.6" fill="#d9a86c" stroke="#6f4526" stroke-width="1.8"/>';
const PLANE = '<path d="M12 2c1.4 0 2 1.6 2 3.5V9l8 4.5V16l-8-2v4l2.5 2v1.5L12 20.5 7.5 21.5V20l2.5-2v-4l-8 2v-2.5L10 9V5.5C10 3.6 10.6 2 12 2z" fill="#d9573b"/>';

const HORSE = '<path d="M5 21c0-7 1-11.500 5-14.500L9.500 2.500 13 5c4 .6 6 3.500 8 7.500l-2.500 2.700c-2-.4-3.500-1.200-5-1.200 1.500 2.500 1.500 4.500 1 7z" fill="#a8622f"/><path d="M10 6.500C6 9.500 4 14 4 21H2.500C2.300 13 4.500 7.500 9.700 4z" fill="#3a241a"/><circle cx="14.200" cy="9" r="1.100" fill="#1a1412"/>';
const REX = '<path d="M2 21c0-8 2-15 9-16.500 4-.8 8 .3 11 3v4.500l-9 1.200 7.500 2-1 2.800-8.500-.8c-1.500 1-2 2.300-2 3.800z" fill="#6f7a45"/><path d="M14 13.200l1 2 1-2.200 1 2 1-2.300 1 2 1-2.300" fill="#fff8e6"/><circle cx="12.500" cy="8" r="1.500" fill="#ffcf3a"/><circle cx="12.800" cy="8" r=".7" fill="#1a1412"/>';

export const ICONS = {
  olho: svg(line("M2 12c2.5-4.5 6-6.5 10-6.5s7.5 2 10 6.5c-2.5 4.5-6 6.5-10 6.5S4.5 16.5 2 12z", "currentColor", 2.2) + '<circle cx="12" cy="12" r="3.2" fill="currentColor"/>'),
  olhoFechado: svg(line("M2 12c2.5-4.5 6-6.5 10-6.5s7.5 2 10 6.5c-2.5 4.5-6 6.5-10 6.5S4.5 16.5 2 12z", "currentColor", 2.2) + '<circle cx="12" cy="12" r="3.2" fill="currentColor"/>' + line("M4 20.5 20 3.5", "#fffcf4", 6) + line("M4 20.5 20 3.5", "currentColor", 2.4)),
  opcoes: svg('<g fill="none" stroke="currentColor" stroke-linecap="round"><circle cx="12" cy="12" r="5" stroke-width="3.4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" stroke-width="3"/></g>'),
  sitio: svg('<path d="M12 2a7.5 7.5 0 0 1 7.5 7.5C19.5 15 12 22 12 22S4.5 15 4.5 9.5A7.5 7.5 0 0 1 12 2z" fill="#d9573b"/><circle cx="12" cy="9.5" r="2.9" fill="#fffcf4"/>'),
  radar: svg('<circle cx="12" cy="12" r="10" fill="#1e3a4c"/><g fill="none" stroke="#8fd0ea" stroke-width="1.3"><circle cx="12" cy="12" r="7.4"/><path d="M12 12 18.500 5.500" stroke-linecap="round" stroke-width="2"/></g><circle cx="12" cy="12" r="4" fill="var(--calor,#a39d8c)" stroke="#fffcf4" stroke-width="1.2"/>'),
  fabricar: svg('<path d="M12 9v12" stroke="#f3d3a4" stroke-width="3.4" stroke-linecap="round"/><path d="M4 4h12c2.5 0 4 1.5 5 4h-5v2H4z" fill="#fffcf4"/>'),
  mochila: svg(line("M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6", "#6f4526", 2) + '<path d="M5 11a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#a8743f"/><path d="M7.5 14h9v5h-9z" fill="#d9a86c"/><path d="M10.5 13h3v3h-3z" fill="#6f4526"/>'),
  ajuda: svg('<circle cx="12" cy="12" r="10" fill="#2b8fb3"/>' + line("M8.8 9.3a3.3 3.3 0 1 1 4.9 2.9c-1.1.6-1.7 1.2-1.7 2.3", "#fffcf4", 2.6) + '<circle cx="12" cy="17.8" r="1.6" fill="#fffcf4"/>'),
  mapa: svg('<path d="M2.5 6 9 3.5v14.5L2.5 20.5z" fill="#8fbf6a"/><path d="M9 3.5 15 6v14.5L9 18z" fill="#bfe0a0"/><path d="M15 6l6.5-2.5V18L15 20.5z" fill="#3fa9d6"/>' + line("M5 14c3-4 5 1 8-3", "#d9573b", 1.8)),
  desafios: svg(line("M7 5H3.5c0 4 1.5 6 4.5 6M17 5h3.5c0 4-1.5 6-4.5 6", "#b9801a", 2) + '<path d="M6.5 3h11v6c0 3.5-2.3 6-5.5 6S6.5 12.5 6.5 9z" fill="#e9b13b"/><path d="M10.8 14h2.4v4h-2.4z" fill="#b9801a"/><path d="M7.5 18h9v3h-9z" fill="#8a5a34"/>'),
  aura: svg('<path d="M12 1.5l2.6 7.9L22.5 12l-7.9 2.6L12 22.5l-2.6-7.9L1.5 12l7.9-2.6z" fill="#7a4bb0"/><path d="M12 7l1.4 3.6L17 12l-3.6 1.4L12 17l-1.4-3.6L7 12l3.6-1.4z" fill="#ffd23a"/><path d="M19.5 2l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="#e889a8"/>'),
  fogueira: svg('<path d="M12 2c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.5-6.5C10 7.5 11 9 11 9c1-2 1.5-4 1-7z" fill="#e2622b"/><path d="M12 10c.5 2 3 3 3 5.5a3 3 0 0 1-6 0c0-2 2-3 3-5.5z" fill="#ffd23a"/>' + line("M4 21.5 20 18M4 18l16 3.5", "#8a5a34", 2.4)),
  bandeira: svg(line("M5.5 3v18.5", "#8a5a34", 2.4) + '<path d="M6.5 3.5 20 8 6.5 13z" fill="#7a4bb0"/>'),
  subir: svg(CART + line("M9 8.5v-6M6.3 5 9 2.3 11.7 5", "#2f6b2a", 2.2)),
  descer: svg(CART + line("M9 2v6M6.3 5.5 9 8.2l2.7-2.7", "#a1321f", 2.2)),
  cavalo: svg(HORSE),
  trex: svg(REX),
  apear: svg(`<g transform="scale(.8)">${HORSE}</g>` + line("M19 9v11M15.5 17l3.5 3.5 3.5-3.5", "#a1321f", 2.4)),
  apearTrex: svg(`<g transform="scale(.8)">${REX}</g>` + line("M19 11v9M15.5 17l3.5 3.5 3.5-3.5", "#a1321f", 2.4)),
  foguetao: svg('<path d="M8 13 4.5 17v3.5L9 18zM16 13l3.5 4v3.5L15 18z" fill="#d9573b"/><path d="M12 1.5c3.5 3 4.5 6.5 4.5 10 0 3-1 5.5-1.5 7H9c-.5-1.5-1.5-4-1.5-7 0-3.5 1-7 4.5-10z" fill="#c9d3dc"/><circle cx="12" cy="10" r="2.3" fill="#2b8fb3"/><path d="M10 19.5h4L12 23z" fill="#ffb02e"/>'),
  foto: svg('<path d="M8.5 4h7l1.5 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3z" fill="#4b475c"/><circle cx="12" cy="13" r="4.4" fill="#fffcf4"/><circle cx="12" cy="13" r="2.6" fill="#2b8fb3"/>'),
  barba: svg('<circle cx="12" cy="10" r="8" fill="#e6ad84"/><path d="M4 10.5c1.5 1.5 3 2 4.5 1.5 1.5-1 5.5-1 7 0 1.5.5 3 0 4.5-1.5 0 6-3 11.5-8 11.500S4 16.5 4 10.500z" fill="#5a3a24"/><path d="M9.5 14.500h5" stroke="#e6ad84" stroke-width="1.6" stroke-linecap="round"/><circle cx="9" cy="8" r="1.2" fill="#2a1a14"/><circle cx="15" cy="8" r="1.2" fill="#2a1a14"/>'),
  tirar: svg(line("M6 6l12 12M18 6 6 18", "#a1321f", 3)),
  voar: svg(PLANE),
  aterrar: svg(`<g transform="translate(-1.5 -.5) scale(.74)">${PLANE}</g>` + line("M19 9v11M15.5 17l3.5 3.5 3.5-3.5", "#2f6b2a", 2.4)),
  acelerar: svg(line("M5 12l7-7 7 7M5 19l7-7 7 7", "#ffd23a", 3)),
  abrandar: svg(line("M5 5l7 7 7-7M5 12l7 7 7-7", "#8fd0ea", 3)),
  machado: svg('<path d="M7 21 15 6" stroke="#b27a48" stroke-width="3" stroke-linecap="round"/><path d="M11 3c4-1 8 1 9 6-3-1-5-1-8 0z" fill="#b9c4cd"/>'),
  picareta: svg('<path d="M6 21 14 8" stroke="#b27a48" stroke-width="3" stroke-linecap="round"/><path d="M4 6c6-4 14-1 17 8-4-4-9-7-17-8z" fill="#b9c4cd"/>'),
  bagas: svg('<circle cx="8.5" cy="15" r="4.3" fill="#e2444b"/><circle cx="15.5" cy="16" r="4.3" fill="#c9303a"/><circle cx="12" cy="9.5" r="3.9" fill="#f0595f"/>' + line("M12 5.5c1-2 3-2.5 4-2", "#7cc267", 2)),
  agua: svg('<path d="M12 2.5c4.5 5.5 6.5 8.5 6.5 11.8a6.5 6.5 0 0 1-13 0c0-3.3 2-6.3 6.5-11.8z" fill="#3fa9d6"/>' + line("M8.7 14.5A3.4 3.4 0 0 0 12 17.8", "#bfe6f5", 1.8)),
  bola: svg('<circle cx="12" cy="12" r="9.5" fill="#fffcf4" stroke="#1e1b2a" stroke-width="1.6"/><path d="M12 7.8l4 2.9-1.5 4.7h-5L8 10.7z" fill="#1e1b2a"/>' + line("M12 7.8V3M16 10.7l4.7-1.6M14.5 15.4l2.9 4M9.5 15.4l-2.9 4M8 10.7 3.3 9.1", "#1e1b2a", 1.5)),
  chutar: svg('<circle cx="16" cy="13" r="6" fill="#fffcf4"/><path d="M16 10.3l2.6 1.9-1 3h-3.2l-1-3z" fill="#1e1b2a"/>' + line("M2 8h6M1.5 13h5.5M2 18h6", "#ffd23a", 2.2)),
  feijao: svg(line("M12 22C8 17 16 14 12 9S10 4 14 2", "#4f9a3f", 2.8) + '<path d="M11 15c-4 1-7-1-8-4 4-1 7 0 8 4zM13.500 11c1-4 4-5 8-4-1 3-4 5-8 4z" fill="#79bf55"/>'),
  descerFeijao: svg(line("M8 22C4 17 12 14 8 9S6 4 10 2", "#4f9a3f", 2.8) + '<path d="M7 15c-3 .5-5-1-6-3.500 3-.500 5.500.500 6 3.500z" fill="#79bf55"/>' + line("M18 6v12M14.500 14.500 18 18l3.500-3.500", "#ffd23a", 2.4)),
  galinha: svg('<path d="M3 9c2 0 3 2 5 2.500 3 .5 4-1 5-4C13.500 5 15 4 16.500 4 19 4 20 6 20 8c0 6-2 11-8.500 11C6 19 3 14 3 9z" fill="#f2c230"/><path d="M20 7l3 1.500-3 1.500z" fill="#e8772e"/><path d="M14.500 4.500c0-2 1.500-2 2-1 .5-1.500 2.500-1 2 1z" fill="#d8343c"/><circle cx="17.500" cy="7" r="1" fill="#1a1412"/>' + line("M10 19v3M13.500 19v3", "#e8772e", 1.6)),
  falar: svg('<path d="M3 4h18v12h-9l-5 5v-5H3z" fill="#fffcf4"/><path d="M7 8.500h10M7 11.500h7" stroke="#4b475c" stroke-width="1.800" stroke-linecap="round"/>'),
  domar: svg(PAW.replace("#8a5a34", "#f3d3a4")),
  animais: svg(PAW),
  cerca: svg(line("M2 10h20M2 16h20", "#d9a86c", 2.6) + '<path d="M4 20.5V7l2-2.5L8 7v13.5zM16 20.5V7l2-2.5L20 7v13.5z" fill="#a8743f"/>'),
};
export type IconId = keyof typeof ICONS;

// Símbolo e nome. O nome fica sempre lá para os leitores de ecrã, mesmo quando só se vê o símbolo (ver screen.ts).
export function setButton(button: HTMLElement, icon: IconId, label: string, key = "") {
  const sig = `${icon}|${label}`;
  if (button.dataset.sig === sig) return;
  button.dataset.sig = sig;
  button.title = label;
  button.innerHTML = (key ? `<kbd>${key}</kbd>` : "") + ICONS[icon];
  button.append(Object.assign(document.createElement("span"), { className: "nome", textContent: label }));
}

// Os botões que vêm do HTML com data-icon
export function drawIcons() {
  document.querySelectorAll<HTMLElement>("button[data-icon]").forEach(b => setButton(b, b.dataset.icon as IconId, b.textContent!.trim()));
}
