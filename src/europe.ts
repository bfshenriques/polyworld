// A Europa à volta de Portugal: relevo, zonas de natureza, cidades e nomes dos mares.
import { unzlibSync } from "fflate";
import { patches } from "./noise";
import { Terrain, type TerrainFile } from "./terrain";
import type { Kind } from "./vegetation";

export interface EuropeFile extends TerrainFile { offC: number; offR: number; top: number }

// Grelhas grandes, com zonas de natureza e neve nas serras
export abstract class Region extends Terrain {
  abstract zone(c: number, r: number): Zone;
  // altitude a partir da qual há neve todo o ano (no jogo é mais baixa do que a sério, para se ver)
  abstract snowLine(c: number, r: number): number;
  // usa as regras de Portugal em vez das zonas?
  likePortugal(_c: number, _r: number) { return false; }
  // Retângulos (em células) onde há uma ilha com relevo próprio: esta grelha não desenha lá nada
  protected readonly holes: [c0: number, r0: number, c1: number, r1: number][] = [];
  protected inHole(c: number, r: number) { return this.holes.some(([c0, r0, c1, r1]) => c >= c0 && c < c1 && r >= r0 && r < r1); }
  // valor de uma tabela [latitude, metros] numa linha da grelha
  protected line(table: [number, number][], r: number) {
    const lat = this.f.lat0 + (r / (this.h - 1)) * (this.f.lat1 - this.f.lat0);
    let i = 1;
    while (i < table.length - 1 && lat > table[i][0]) i++;
    const [a, ma] = table[i - 1], [b, mb] = table[i];
    return ma + (mb - ma) * Math.max(0, Math.min(1, (lat - a) / (b - a)));
  }
}

// A grelha da Europa é a de Portugal prolongada: mesmas células, mesmos vértices.
// No retângulo de Portugal vale o relevo de sempre, e o terreno dessa parte é desenhado por ele.
export class Europe extends Region {
  private readonly raw: Uint8Array;
  private readonly alt: Float32Array;
  private readonly offC: number; private readonly offR: number;
  constructor(f: EuropeFile, private readonly pt: Terrain) {
    super({ ...f, data: "" }, {
      id: "eu_", scale: 1, flora: "europa", dx: pt.dx, dz: pt.dz,
      x: pt.x((f.w - 1) / 2 - f.offC), z: pt.z((f.h - 1) / 2 - f.offR),
    });
    this.offC = f.offC; this.offR = f.offR;
    const raw = unzlibSync(Uint8Array.from(atob(f.data), c => c.charCodeAt(0)));
    // cada byte é a diferença para o da esquerda
    for (let i = 0; i < raw.length; i++) if (i % f.w) raw[i] += raw[i - 1];
    this.raw = raw;
    this.alt = Float32Array.from({ length: 256 }, (_, v) => (v === 0 ? -1 : f.top * ((v - 1) / 254) ** 2));
  }
  m(c: number, r: number) {
    const pc = c - this.offC, pr = r - this.offR;
    if (pc >= 0 && pr >= 0 && pc < this.pt.w && pr < this.pt.h) return this.pt.m(pc, pr);
    return this.alt[this.raw[r * this.w + c]];
  }
  cut(c0: number, r0: number, cols: number, rows: number) {
    this.holes.push([c0, r0, c0 + cols, r0 + rows]);
    for (let r = Math.max(0, r0); r <= Math.min(this.h - 1, r0 + rows); r++)
      for (let c = Math.max(0, c0); c <= Math.min(this.w - 1, c0 + cols); c++) this.raw[r * this.w + c] = 0;
  }
  hasCell(c: number, r: number) {
    if (this.inHole(c, r)) return false;
    const pc = c - this.offC, pr = r - this.offR;
    return !(pc >= 0 && pr >= 0 && pc < this.pt.w - 1 && pr < this.pt.h - 1);
  }
  // Junto à grelha de Portugal usam-se as regras de lá, com uma margem irregular, para não se notar a passagem
  likePortugal(c: number, r: number) {
    const pc = c - this.offC, pr = r - this.offR;
    const d = Math.hypot(Math.max(0, -pc, pc - this.pt.w + 1), Math.max(0, -pr, pr - this.pt.h + 1));
    return d < 24 && d < 3 + patches(c, r, 6, 21) * 20;
  }
  zone(c: number, r: number): Zone {
    const f = this.f;
    // fronteiras irregulares entre zonas
    const lat = f.lat0 + (r / (this.h - 1)) * (f.lat1 - f.lat0) + (patches(c, r, 14, 5) - 0.5) * 2.2;
    const lon = f.lon0 + (c / (this.w - 1)) * (f.lon1 - f.lon0) + (patches(c, r, 14, 6) - 0.5) * 3;
    return zoneOf(lat, lon);
  }
  snowLine(_c: number, r: number) { return this.line(SNOW, r); }
}
const SNOW: [number, number][] = [[35, 2300], [40, 1850], [46, 1950], [55, 1150], [62, 950], [71, 420]];

export type Zone = "temperado" | "mediterraneo" | "boreal" | "artico" | "estepe" | "deserto" | "tropical" | "savana" | "gelo";
function zoneOf(lat: number, lon: number): Zone {
  if (lat > 67.8 || (lon < -12 && lat > 62)) return "artico";
  if (lat > (lon > 22 ? 57 : 59.5)) return "boreal";
  if (lat < 34.9 && lon > -3 || lat < 36.8 && lon > 37.5) return "deserto";
  if (lat > 43.8 && lat < 49.5 && lon > 29) return "estepe";
  if (lat < 42 || (lat < 44.2 && lon > -1 && lon < 19)) return "mediterraneo";
  return "temperado";
}

// Cores do chão: baixo, médio e alto
export const ZONE_COLORS: Record<Zone, [string, string, string]> = {
  temperado: ["#9cc55f", "#6fa54f", "#8d8a55"],
  mediterraneo: ["#b7c264", "#92a653", "#9c8f58"],
  boreal: ["#7fb065", "#5b9156", "#7d885b"],
  artico: ["#a5b47c", "#929d74", "#8c8778"],
  estepe: ["#d2c76c", "#b5ae5a", "#9c8f58"],
  deserto: ["#e8cf8f", "#dab97a", "#ba986a"],
  tropical: ["#4f9f47", "#3d8b45", "#56804a"],
  savana: ["#c6bd5a", "#b3a94f", "#a39550"],
  gelo: ["#f4f6f7", "#f4f6f7", "#f4f6f7"],
};

// O que cresce numa célula (a "dry" é a planta do deserto). "forest" (0 a 1) diz se é bosque ou clareira
const TREES: Record<Zone, { density: number; mix: [Kind, number][] }> = {
  temperado: { density: 1.15, mix: [["carvalho", 0.68], ["betula", 0.8], ["pinheiro", 1]] },
  mediterraneo: { density: 0.75, mix: [["sobreiro", 0.5], ["pinheiro", 0.85], ["carvalho", 1]] },
  boreal: { density: 1.6, mix: [["pinheiro", 0.72], ["betula", 1]] },
  artico: { density: 0.3, mix: [["betula", 0.6], ["abeto", 1]] },
  estepe: { density: 0.22, mix: [["carvalho", 0.7], ["betula", 1]] },
  deserto: { density: 0.05, mix: [["sobreiro", 1]] },
  tropical: { density: 1.9, mix: [["selva", 0.6], ["palmeira", 0.82], ["carvalho", 1]] },
  savana: { density: 0.55, mix: [["acacia", 0.78], ["palmeira", 0.86], ["carvalho", 1]] },
  gelo: { density: 0, mix: [["abeto", 1]] },
};
export function europeBiome(zone: Zone, meters: number, snow: number, steep: number, forest: number, rand: () => number, dry?: Kind): Kind[] {
  if (zone === "gelo") return rand() < 0.012 ? ["rocha"] : [];
  // nos desertos fora da Europa: catos na América, palmeiras em África e na Ásia
  if (dry && zone === "deserto" && meters < snow - 350 && rand() < 0.05) return [dry];
  // por cima da neve só há rochas; logo abaixo, abetos nevados
  if (meters > snow + 250 || steep > 0.3) return rand() < 0.16 ? ["rocha"] : [];
  const out: Kind[] = [];
  const cold = meters > snow - 350;
  const { density, mix } = TREES[zone];
  if (forest >= 0.42 || rand() < 0.2) {
    for (let i = 0; i < 2; i++) {
      if (rand() > (cold ? Math.min(density, 0.8) : density) * 0.3) continue;
      const t = rand();
      out.push(cold ? "abeto" : meters > snow * 0.5 && rand() < 0.6 && zone !== "deserto" && zone !== "tropical" && zone !== "savana" ? "pinheiro" : mix.find(([, p]) => t <= p)![0]);
    }
  }
  if (rand() < (zone === "deserto" ? 0.05 : meters > 700 ? 0.06 : 0)) out.push("rocha");
  return out;
}

// ---------- Nomes ----------
const COUNTRIES: Record<string, [string, number, number][]> = {
  Espanha: [["Madrid", 40.42, -3.70], ["Barcelona", 41.39, 2.17], ["Valência", 39.47, -0.38], ["Bilbau", 43.26, -2.93],
    ["Saragoça", 41.65, -0.89], ["Málaga", 36.72, -4.42], ["Granada", 37.18, -3.60], ["Múrcia", 37.99, -1.13],
    ["Santander", 43.46, -3.81], ["Oviedo", 43.36, -5.85], ["Corunha", 43.37, -8.40], ["Santiago de Compostela", 42.88, -8.54],
    ["Leão", 42.60, -5.57], ["Burgos", 42.34, -3.70], ["Pamplona", 42.82, -1.64], ["Valhadolide", 41.65, -4.72],
    ["Toledo", 39.86, -4.03], ["Córdova", 37.89, -4.78], ["Cádis", 36.53, -6.29], ["Almeria", 36.84, -2.46],
    ["Alicante", 38.35, -0.48], ["Albacete", 38.99, -1.86], ["Teruel", 40.34, -1.11], ["Lérida", 41.62, 0.62],
    ["Palma de Maiorca", 39.57, 2.65], ["Ibiza", 38.91, 1.43]],
  Gibraltar: [["Gibraltar", 36.14, -5.35]],
  Andorra: [["Andorra-a-Velha", 42.51, 1.52]],
  França: [["Paris", 48.86, 2.35], ["Marselha", 43.30, 5.37], ["Lyon", 45.76, 4.84], ["Toulouse", 43.60, 1.44],
    ["Bordéus", 44.84, -0.58], ["Nantes", 47.22, -1.55], ["Nice", 43.70, 7.27], ["Estrasburgo", 48.57, 7.75],
    ["Lille", 50.63, 3.06], ["Brest", 48.39, -4.49], ["Rennes", 48.11, -1.68], ["Caen", 49.18, -0.37], ["Limoges", 45.83, 1.26],
    ["Clermont-Ferrand", 45.78, 3.08], ["Dijon", 47.32, 5.04], ["Reims", 49.26, 4.03], ["Tours", 47.39, 0.69],
    ["Grenoble", 45.19, 5.72], ["Montpellier", 43.61, 3.88], ["Biarritz", 43.48, -1.56], ["Chamonix", 45.92, 6.87],
    ["Ajácio", 41.92, 8.74], ["Bastia", 42.70, 9.45]],
  Irlanda: [["Dublin", 53.35, -6.26], ["Cork", 51.90, -8.47], ["Galway", 53.27, -9.05], ["Donegal", 54.65, -8.11]],
  "Reino Unido": [["Londres", 51.51, -0.13], ["Manchester", 53.48, -2.24], ["Liverpool", 53.41, -2.99], ["Birmingham", 52.48, -1.90],
    ["Edimburgo", 55.95, -3.19], ["Glasgow", 55.86, -4.25], ["Inverness", 57.48, -4.22], ["Aberdeen", 57.15, -2.09],
    ["Belfast", 54.60, -5.93], ["Cardiff", 51.48, -3.18], ["Plymouth", 50.38, -4.14], ["Newcastle", 54.98, -1.61],
    ["Norwich", 52.63, 1.30], ["Southampton", 50.91, -1.40], ["Aberystwyth", 52.42, -4.08], ["Stornoway", 58.21, -6.39],
    ["Kirkwall", 58.98, -2.96], ["Lerwick", 60.15, -1.15]],
  "Ilhas Faroé": [["Tórshavn", 62.01, -6.77]],
  Islândia: [["Reiquiavique", 64.15, -21.94], ["Akureyri", 65.68, -18.10], ["Höfn", 64.25, -15.21], ["Ísafjörður", 66.07, -23.13],
    ["Egilsstaðir", 65.26, -14.39], ["Vík", 63.42, -19.01]],
  Bélgica: [["Bruxelas", 50.85, 4.35], ["Antuérpia", 51.22, 4.40], ["Liège", 50.63, 5.57]],
  "Países Baixos": [["Amesterdão", 52.37, 4.90], ["Roterdão", 51.92, 4.48], ["Groningen", 53.22, 6.57], ["Eindhoven", 51.44, 5.47]],
  Luxemburgo: [["Luxemburgo", 49.61, 6.13]],
  Alemanha: [["Berlim", 52.52, 13.40], ["Hamburgo", 53.55, 9.99], ["Munique", 48.14, 11.58], ["Colónia", 50.94, 6.96],
    ["Frankfurt", 50.11, 8.68], ["Estugarda", 48.78, 9.18], ["Leipzig", 51.34, 12.37], ["Dresden", 51.05, 13.74],
    ["Hanôver", 52.38, 9.73], ["Bremen", 53.08, 8.80], ["Nuremberga", 49.45, 11.08], ["Rostock", 54.09, 12.10], ["Kassel", 51.31, 9.48],
    ["Friburgo", 47.99, 7.85]],
  Suíça: [["Zurique", 47.38, 8.54], ["Genebra", 46.20, 6.14], ["Berna", 46.95, 7.45], ["Lugano", 46.00, 8.95], ["Zermatt", 46.02, 7.75]],
  Áustria: [["Viena", 48.21, 16.37], ["Salzburgo", 47.81, 13.04], ["Innsbruck", 47.27, 11.39], ["Graz", 47.07, 15.44]],
  Itália: [["Roma", 41.90, 12.50], ["Milão", 45.46, 9.19], ["Nápoles", 40.85, 14.27], ["Turim", 45.07, 7.69], ["Veneza", 45.44, 12.32],
    ["Florença", 43.77, 11.26], ["Bolonha", 44.49, 11.34], ["Génova", 44.41, 8.93], ["Palermo", 38.12, 13.36], ["Catânia", 37.50, 15.09],
    ["Bari", 41.12, 16.87], ["Cagliari", 39.22, 9.12], ["Sassari", 40.73, 8.56], ["Reggio Calábria", 38.11, 15.65],
    ["Pescara", 42.46, 14.21], ["Ancona", 43.62, 13.52], ["Trento", 46.07, 11.12], ["Lecce", 40.35, 18.17], ["Potenza", 40.64, 15.80]],
  Malta: [["Valeta", 35.90, 14.51]],
  Dinamarca: [["Copenhaga", 55.68, 12.57], ["Aarhus", 56.16, 10.20], ["Aalborg", 57.05, 9.92], ["Esbjerg", 55.47, 8.45], ["Rønne", 55.10, 14.70]],
  Noruega: [["Oslo", 59.91, 10.75], ["Bergen", 60.39, 5.32], ["Trondheim", 63.43, 10.40], ["Stavanger", 58.97, 5.73], ["Tromsø", 69.65, 18.96],
    ["Bodø", 67.28, 14.40], ["Ålesund", 62.47, 6.15], ["Kristiansand", 58.15, 8.00], ["Lillehammer", 61.12, 10.47], ["Narvik", 68.44, 17.43],
    ["Alta", 69.97, 23.27], ["Cabo Norte", 71.17, 25.78], ["Kirkenes", 69.73, 30.05], ["Mo i Rana", 66.31, 14.14]],
  Suécia: [["Estocolmo", 59.33, 18.07], ["Gotemburgo", 57.71, 11.97], ["Malmö", 55.60, 13.00], ["Umeå", 63.83, 20.26], ["Kiruna", 67.86, 20.23],
    ["Luleå", 65.58, 22.15], ["Östersund", 63.18, 14.64], ["Sundsvall", 62.39, 17.31], ["Karlstad", 59.40, 13.51], ["Linköping", 58.41, 15.62],
    ["Visby", 57.64, 18.30], ["Mora", 61.00, 14.54], ["Kalmar", 56.66, 16.36]],
  Finlândia: [["Helsínquia", 60.17, 24.94], ["Tampere", 61.50, 23.76], ["Turku", 60.45, 22.27], ["Oulu", 65.01, 25.47], ["Rovaniemi", 66.50, 25.73],
    ["Kuopio", 62.89, 27.68], ["Vaasa", 63.10, 21.62], ["Ivalo", 68.66, 27.54]],
  Estónia: [["Tallinn", 59.44, 24.75], ["Tartu", 58.38, 26.72]],
  Letónia: [["Riga", 56.95, 24.11], ["Daugavpils", 55.87, 26.54]],
  Lituânia: [["Vílnius", 54.69, 25.28], ["Klaipėda", 55.70, 21.14]],
  Polónia: [["Varsóvia", 52.23, 21.01], ["Cracóvia", 50.06, 19.94], ["Gdansk", 54.35, 18.65], ["Wrocław", 51.11, 17.03], ["Poznań", 52.41, 16.93],
    ["Lublin", 51.25, 22.57], ["Białystok", 53.13, 23.16], ["Szczecin", 53.43, 14.55]],
  Chéquia: [["Praga", 50.08, 14.44], ["Brno", 49.20, 16.61], ["Ostrava", 49.82, 18.26]],
  Eslováquia: [["Bratislava", 48.15, 17.11], ["Košice", 48.72, 21.26]],
  Hungria: [["Budapeste", 47.50, 19.04], ["Debrecen", 47.53, 21.63], ["Szeged", 46.25, 20.15], ["Pécs", 46.07, 18.23]],
  Eslovénia: [["Liubliana", 46.06, 14.51]],
  Croácia: [["Zagreb", 45.81, 15.98], ["Split", 43.51, 16.44], ["Dubrovnik", 42.65, 18.09], ["Rijeka", 45.33, 14.44]],
  "Bósnia e Herzegovina": [["Sarajevo", 43.86, 18.41], ["Banja Luka", 44.77, 17.19]],
  Montenegro: [["Podgorica", 42.44, 19.26]],
  Sérvia: [["Belgrado", 44.79, 20.45], ["Niš", 43.32, 21.90]],
  Kosovo: [["Pristina", 42.66, 21.17]],
  Albânia: [["Tirana", 41.33, 19.82]],
  "Macedónia do Norte": [["Escópia", 41.99, 21.43]],
  Grécia: [["Atenas", 37.98, 23.73], ["Salonica", 40.64, 22.94], ["Patras", 38.25, 21.73], ["Heraclião", 35.34, 25.14], ["Rodes", 36.43, 28.22],
    ["Janina", 39.66, 20.85], ["Esparta", 37.07, 22.43], ["Santorini", 36.42, 25.43], ["Lárissa", 39.64, 22.42], ["Corfu", 39.62, 19.92]],
  Bulgária: [["Sófia", 42.70, 23.32], ["Varna", 43.21, 27.91], ["Plovdiv", 42.14, 24.75]],
  Roménia: [["Bucareste", 44.43, 26.10], ["Cluj", 46.77, 23.59], ["Timișoara", 45.75, 21.23], ["Iași", 47.16, 27.59], ["Constança", 44.18, 28.65],
    ["Brașov", 45.65, 25.61], ["Craiova", 44.32, 23.80]],
  Moldávia: [["Chisinau", 47.01, 28.86]],
  Ucrânia: [["Kiev", 50.45, 30.52], ["Lviv", 49.84, 24.03], ["Odessa", 46.48, 30.73], ["Kharkiv", 49.99, 36.23], ["Dnipro", 48.46, 35.05],
    ["Donetsk", 48.02, 37.80], ["Sebastopol", 44.62, 33.53], ["Vinnytsia", 49.23, 28.47], ["Chernihiv", 51.49, 31.29], ["Rivne", 50.62, 26.25],
    ["Zaporíjia", 47.84, 35.14], ["Kherson", 46.64, 32.62], ["Poltava", 49.59, 34.55]],
  Bielorrússia: [["Minsk", 53.90, 27.57], ["Brest", 52.10, 23.73], ["Gomel", 52.43, 30.98], ["Vitebsk", 55.19, 30.20]],
  Rússia: [["Moscovo", 55.76, 37.62], ["São Petersburgo", 59.94, 30.31], ["Kaliningrado", 54.71, 20.51], ["Murmansk", 68.97, 33.08],
    ["Arcangel", 64.54, 40.54], ["Petrozavodsk", 61.79, 34.36], ["Smolensk", 54.78, 32.05], ["Voronej", 51.67, 39.20], ["Rostov do Don", 47.24, 39.71],
    ["Volgogrado", 48.71, 44.51], ["Sóchi", 43.59, 39.73], ["Krasnodar", 45.04, 38.98], ["Novgorod", 58.52, 31.27], ["Vologda", 59.22, 39.88],
    ["Nijni Novgorod", 56.33, 44.00], ["Tula", 54.19, 37.62], ["Kursk", 51.73, 36.19], ["Bryansk", 53.24, 34.36], ["Pskov", 57.82, 28.33],
    ["Tver", 56.86, 35.90], ["Yaroslavl", 57.63, 39.87], ["Tambov", 52.72, 41.45], ["Kem", 64.95, 34.59], ["Kandalaksha", 67.16, 32.41],
    ["Elbrus", 43.35, 42.44], ["Stavropol", 45.04, 41.97], ["Mezen", 65.84, 44.24]],
  Geórgia: [["Tbilissi", 41.72, 44.79], ["Batumi", 41.64, 41.64]],
  Arménia: [["Erevan", 40.18, 44.51]],
  Turquia: [["Istambul", 41.01, 28.98], ["Ancara", 39.93, 32.86], ["Esmirna", 38.42, 27.14], ["Antália", 36.90, 30.70], ["Adana", 37.00, 35.32],
    ["Trebizonda", 41.00, 39.72], ["Cónia", 37.87, 32.48], ["Erzurum", 39.90, 41.27], ["Diyarbakır", 37.91, 40.24], ["Samsun", 41.29, 36.33],
    ["Van", 38.50, 43.37], ["Sivas", 39.75, 37.02], ["Göreme, Capadócia", 38.64, 34.83], ["Bursa", 40.19, 29.06]],
  Chipre: [["Nicósia", 35.17, 33.36]],
  Síria: [["Alepo", 36.20, 37.16], ["Deir ez-Zor", 35.34, 40.14], ["Homs", 34.73, 36.72]],
  Líbano: [["Beirute", 33.89, 35.50]],
  Iraque: [["Mossul", 36.34, 43.13], ["Quircuque", 35.47, 44.39]],
  Marrocos: [["Tânger", 35.76, -5.83], ["Fez", 34.03, -5.00], ["Rabat", 34.02, -6.84], ["Oujda", 34.68, -1.91], ["Al Hoceima", 35.25, -3.94]],
  Argélia: [["Argel", 36.75, 3.06], ["Orão", 35.70, -0.63], ["Constantina", 36.37, 6.61], ["Djelfa", 34.67, 3.25], ["Biskra", 34.85, 5.73]],
  Tunísia: [["Tunes", 36.81, 10.18], ["Sfax", 34.74, 10.76]],
};
// nome, latitude, longitude
export const EUROPE_PLACES: [string, number, number][] = Object.entries(COUNTRIES).flatMap(([country, towns]) =>
  towns.map(([name, lat, lon]): [string, number, number] => [name === country ? name : `${name}, ${country}`, lat, lon]));

// Mares: a primeira caixa que servir (sul, norte, oeste, leste)
export const SEAS: [string, number, number, number, number][] = [
  ["Lago Ladoga", 59.8, 61.9, 30.7, 33.2], ["Lago Onega", 60.7, 63, 34, 36.7], ["Lago Vänern", 58.3, 59.5, 12.2, 14.2],
  ["Lago Peipus", 57.8, 59.1, 26.8, 28.3], ["Lago de Rybinsk", 57.9, 59.3, 37, 39.3],
  ["Mar de Azov", 45.3, 47.4, 34.7, 39.4], ["Mar Negro", 40.9, 47, 27.8, 42], ["Mar de Mármara", 40.2, 41.1, 26.7, 30],
  ["Mar Egeu", 35.6, 41.1, 22.8, 28.3], ["Mar Adriático", 40.2, 46, 12, 20],
  ["Golfo da Biscaia", 43.2, 48, -8, 0], ["Mar Mediterrâneo", 33, 46, -5.6, 37],
  ["Canal da Mancha", 48.4, 51.1, -5.2, 1.8], ["Mar da Irlanda", 51.8, 55, -6.6, -2.7],
  ["Mar Branco", 63.5, 68, 31.5, 45], ["Mar Báltico", 53.5, 66, 10.6, 30.6], ["Mar do Norte", 50.9, 61, -3.4, 12],
  ["Mar de Barents", 68, 73, 18, 46], ["Mar da Noruega", 61, 73, -6, 18], ["Mar da Gronelândia", 67, 73, -26, -6],
];
