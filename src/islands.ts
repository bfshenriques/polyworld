// Ilhas com relevo próprio, mais detalhado: os Açores (menos o Pico, em azores.ts) e outras pelo mundo.
// O relevo e o sítio de cada uma vêm de public/ilhas.json (tools/build_islands.py); aqui está o resto: nomes, natureza e animais.
import type { SpeciesId } from "./animals";
import type { Zone } from "./europe";
import type { Planet } from "./planet";
import { Terrain, type TerrainFile } from "./terrain";

export interface IslandFile extends TerrainFile {
  col: number; row: number; cols: number; rows: number;     // as células do planeta que ocupa
  erase?: [col: number, row: number, cells: number][];      // terra do planeta que sai, porque a ilha não ficou por cima dela
  lakes?: { name: string; color: "azul" | "verde"; cells: number[] }[];
}
export interface IslandsFile { fine: number; islands: Record<string, IslandFile> }

interface Info {
  name: string;                                // "Ilha das Flores"
  azores?: boolean;
  towns: [string, number, number][];           // com a preposição: "de Angra do Heroísmo"
  // Natureza conforme a altitude: [até quantos metros, zona]. Sem isto, é como nos Açores
  zones?: [number, Zone][];
  snow?: number;
  herds?: [SpeciesId, number][];               // sem isto, os animais da zona
}
// O id é o prefixo dos blocos gravados: não mudar os que já existem
const INFO: Record<string, Info> = {
  faial: { name: "Ilha do Faial", azores: true, towns: [["da Horta", 38.535, -28.63], ["dos Capelinhos", 38.595, -28.82], ["dos Cedros", 38.63, -28.7]] },
  saojorge: { name: "Ilha de São Jorge", azores: true, towns: [["das Velas", 38.68, -28.21], ["da Calheta", 38.6, -28.01], ["do Topo", 38.545, -27.77], ["dos Rosais", 38.725, -28.27]] },
  graciosa: { name: "Ilha Graciosa", azores: true, towns: [["de Santa Cruz da Graciosa", 39.085, -28.01], ["da Praia", 39.05, -27.975], ["da Furna do Enxofre", 39.025, -27.97]] },
  terceira: { name: "Ilha Terceira", azores: true, towns: [["de Angra do Heroísmo", 38.66, -27.22], ["da Praia da Vitória", 38.73, -27.07], ["dos Biscoitos", 38.79, -27.26], ["da Serreta", 38.76, -27.36]] },
  saomiguel: { name: "Ilha de São Miguel", azores: true, towns: [["de Ponta Delgada", 37.75, -25.67], ["das Sete Cidades", 37.865, -25.8], ["da Ribeira Grande", 37.815, -25.52],
    ["das Furnas", 37.77, -25.31], ["do Nordeste", 37.83, -25.15], ["de Vila Franca do Campo", 37.72, -25.435], ["da Povoação", 37.75, -25.245]] },
  santamaria: { name: "Ilha de Santa Maria", azores: true, towns: [["de Vila do Porto", 36.955, -25.145], ["da Praia Formosa", 36.955, -25.095], ["de Santa Bárbara", 36.985, -25.055]] },
  flores: { name: "Ilha das Flores", azores: true, towns: [["de Santa Cruz das Flores", 39.455, -31.135], ["das Lajes das Flores", 39.385, -31.175], ["da Fajã Grande", 39.455, -31.25], ["de Ponta Delgada das Flores", 39.51, -31.21]] },
  corvo: { name: "Ilha do Corvo", azores: true, towns: [["da Vila do Corvo", 39.675, -31.11], ["do Caldeirão", 39.71, -31.11]] },
  madeira: { name: "Ilha da Madeira", zones: [[99999, "temperado"]], herds: [["vaca", 1], ["boi", 1], ["ovelha", 2], ["burro", 1]], towns: [["do Funchal", 32.66, -16.92], ["de Santana", 32.782, -16.885], ["de Machico", 32.725, -16.78],
    ["do Porto Moniz", 32.86, -17.17], ["da Calheta", 32.73, -17.175], ["do Pico Ruivo", 32.76, -16.94], ["da Ribeira Brava", 32.68, -17.06]] },
  tenerife: { name: "Tenerife, Canárias", zones: [[900, "mediterraneo"], [1900, "boreal"], [99999, "deserto"]], snow: 3300, herds: [["burro", 3], ["camelo", 2], ["ovelha", 2]],
    towns: [["de Santa Cruz de Tenerife", 28.475, -16.27], ["do vulcão Teide", 28.2751, -16.639], ["de Los Cristianos", 28.07, -16.7], ["de Puerto de la Cruz", 28.4, -16.54]] },
  santorini: { name: "Santorini, Grécia", zones: [[99999, "mediterraneo"]], herds: [["burro", 1]], towns: [["de Fira", 36.42, 25.435], ["de Oia", 36.46, 25.38], ["de Pyrgos", 36.385, 25.45], ["de Akrotiri", 36.36, 25.405]] },
  pascoa: { name: "Ilha da Páscoa", zones: [[99999, "estepe"]], herds: [["cavalo", 1]], towns: [["de Hanga Roa", -27.145, -109.42], ["de Tongariki", -27.122, -109.285], ["de Anakena", -27.08, -109.325], ["do vulcão Rano Kau", -27.18, -109.43]] },
  galapagos: { name: "Ilhas Galápagos", zones: [[180, "deserto"], [99999, "tropical"]], herds: [],
    towns: [["da ilha de Santa Cruz", -0.65, -90.35], ["da ilha Isabela", -0.8, -91.1], ["da ilha Isabela", -0.1, -91.3], ["da ilha Fernandina", -0.37, -91.52], ["da ilha de Santiago", -0.26, -90.7], ["da ilha de São Cristóvão", -0.83, -89.45],
      ["da ilha Floreana", -1.29, -90.43], ["da ilha Espanhola", -1.38, -89.68], ["da ilha Pinta", 0.59, -90.75], ["da ilha Marchena", 0.33, -90.47], ["da ilha Genovesa", 0.32, -89.95]] },
  berlengas: { name: "Berlengas", zones: [[99999, "mediterraneo"]], herds: [], towns: [["do forte", 39.4148, -9.5073]] },
  malta: { name: "Malta", zones: [[99999, "mediterraneo"]], herds: [["burro", 1], ["ovelha", 1]], towns: [["de Valeta", 35.885, 14.49], ["de Mdina", 35.885, 14.4], ["da ilha de Gozo", 36.05, 14.25]] },
  skye: { name: "Ilha de Skye, Escócia", zones: [[99999, "temperado"]], herds: [["ovelha", 3], ["veado", 2], ["vaca", 1], ["boi", 1]], towns: [["do lago do monstro", 57.3, -6.3], ["de Portree", 57.41, -6.2], ["de Dunvegan", 57.44, -6.58], ["de Armadale", 57.07, -5.9]] },
  stromboli: { name: "Stromboli, Itália", zones: [[99999, "mediterraneo"]], herds: [], towns: [["da vila de Stromboli", 38.803, 15.235], ["do vulcão", 38.7925, 15.212], ["de Ginostra", 38.784, 15.193]] },
  liberdade: { name: "Ilha da Liberdade, Nova Iorque", zones: [[99999, "temperado"]], herds: [], towns: [["da Estátua da Liberdade", 40.69, -74.045]] },
  havai: { name: "Ilha do Havai", zones: [[1100, "tropical"], [2300, "savana"], [99999, "deserto"]], snow: 3700, herds: [["vaca", 1], ["boi", 1], ["porco", 2], ["cavalo", 1]],
    towns: [["de Hilo", 19.7, -155.04], ["de Kona", 19.64, -155.98], ["do vulcão Kilauea", 19.41, -155.28], ["do Mauna Loa", 19.47, -155.6], ["do Mauna Kea", 19.82, -155.47], ["de Waimea", 20.02, -155.67]] },
  noronha: { name: "Fernando de Noronha, Brasil", zones: [[99999, "tropical"]], herds: [], towns: [["da baía dos Golfinhos", -3.849, -32.424], ["da ponta da Sapata", -3.873, -32.465]] },
  santiago: { name: "Ilha de Santiago, Cabo Verde", zones: [[350, "savana"], [99999, "temperado"]], herds: [["burro", 2], ["boi", 1], ["porco", 1]],
    towns: [["da Cidade Velha", 14.935, -23.6], ["da Praia", 14.93, -23.51], ["do Tarrafal", 15.27, -23.74], ["da Assomada", 15.1, -23.67]] },
  zanzibar: { name: "Zanzibar, Tanzânia", zones: [[99999, "tropical"]], herds: [["boi", 2], ["burro", 1]], towns: [["da Cidade de Pedra", -6.16, 39.24], ["de Nungwi", -5.74, 39.3], ["de Paje", -6.26, 39.53]] },
  komodo: { name: "Ilha de Komodo, Indonésia", zones: [[99999, "savana"]], herds: [["veado", 2], ["porco", 1]], towns: [["do vale dos dragões", -8.562, 119.468], ["do sul da ilha", -8.7, 119.43]] },
  miyajima: { name: "Miyajima, Japão", zones: [[99999, "temperado"]], herds: [["veado", 1]], towns: [["do portal vermelho", 34.298, 132.325], ["do monte Misen", 34.275, 132.32]] },
  borabora: { name: "Bora Bora, Polinésia Francesa", zones: [[99999, "tropical"]], herds: [], towns: [["da lagoa", -16.495, -151.757], ["do monte Otemanu", -16.507, -151.733]] },
  tortuga: { name: "Ilha da Tortuga, Haiti", zones: [[99999, "tropical"]], herds: [["porco", 3], ["burro", 1]], towns: [["de Basse-Terre", 20.022, -72.74], ["da Pointe Ouest", 20.07, -72.93]] },
};

export class Island extends Terrain {
  readonly info: Info;
  private readonly lakeOf: Uint8Array;         // 0: não é lago; senão, o número do lago mais 1
  constructor(id: string, private readonly file: IslandFile, fine: number, planet: Planet) {
    const info = INFO[id];
    super(file, {
      id: `${id}_`, scale: 1, flora: "ilha", moved: info.azores, dx: planet.dx / fine, dz: planet.dz / fine,
      x: planet.x(file.col + file.cols / 2), z: planet.z(file.row + file.rows / 2),
    });
    this.info = info;
    this.lakeOf = new Uint8Array(file.w * file.h);
    file.lakes?.forEach((l, i) => l.cells.forEach(k => (this.lakeOf[k] = i + 1)));
  }
  isLake(c: number, r: number) { return this.lakeOf[r * this.w + c] > 0; }
  lakeGreen(c: number, r: number) { return this.file.lakes?.[this.lakeOf[r * this.w + c] - 1]?.color === "verde"; }
  nearLake(c: number, r: number) {
    if (!this.file.lakes) return false;
    for (let j = Math.max(0, r - 3); j <= Math.min(this.h - 1, r + 3); j++)
      for (let i = Math.max(0, c - 3); i <= Math.min(this.w - 1, c + 3); i++) if (this.isLake(i, j)) return true;
    return false;
  }
  zoneAt(meters: number): Zone | null { return this.info.zones?.find(([max]) => meters <= max)?.[1] ?? null; }
  get snow() { return this.info.snow ?? 99999; }
  // onde se está, para o cartão do canto
  describe(x: number, z: number) {
    const { lat, lon } = this.latLon(x, z), { c, r } = this.toGrid(x, z), { name, towns } = this.info;
    const lake = this.file.lakes?.[this.lakeOf[Math.round(r) * this.w + Math.round(c)] - 1];
    if (lake) return `${lake.name}, ${name}`;
    if (!this.isLand(x, z)) return `Mar ao pé de: ${name}`;
    const kx = Math.cos(lat * Math.PI / 180), far = (t: Info["towns"][number]) => Math.hypot(t[1] - lat, (t[2] - lon) * kx);
    return `${name}, perto ${towns.reduce((a, b) => (far(a) <= far(b) ? a : b))[0]}`;
  }
  // para onde se viaja quando se escolhe a ilha no mapa
  get door() {
    const [, lat, lon] = this.info.towns[0];
    return { name: this.info.azores ? `${this.info.name}, Açores` : this.info.name, ...this.fromLatLon(lat, lon) };
  }
}

// Cria as ilhas e tira do planeta (e da Europa) o que lá havia no sítio delas
export function buildIslands(f: IslandsFile, planet: Planet) {
  return Object.entries(f.islands).map(([id, file]) => {
    planet.cut(file.col, file.row, file.cols, file.rows);
    file.erase?.forEach(([c, r, n]) => planet.blank(c, r, n, 1));
    return new Island(id, file, f.fine, planet);
  });
}
