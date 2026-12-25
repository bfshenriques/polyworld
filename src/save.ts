// Gravação do progresso neste browser, com IndexedDB.
// Dois armazéns:
//   "jogador": um registo com o nome, a personagem, a posição, o inventário e a fogueira,
//              outro com a parte do mapa por onde já se passou e outro com as caras feitas a partir de fotos
//   "mundo":   um registo por bloco (chunk) do mapa que mudou, com o que lá foi apanhado
//              e o que lá foi construído.
//              Os blocos que ninguém tocou não se guardam: são gerados sempre iguais.
// Se o browser não deixar usar IndexedDB (por exemplo, nalguns modos privados), o jogo
// continua a funcionar, só não guarda nada.

import type { DeedsSave } from "./deeds";
import type { Piece } from "./building";
import type { AnimalSave } from "./cart";
import type { SpeciesId } from "./animals";
import type { PenSave } from "./pens";
import type { RideSave } from "./riding";
import type { FlagSave } from "./flags";
import type { Faces } from "./face-ui";

const DB_NAME = "polyworld";
const DB_VERSION = 1;
const PLAYER = "jogador";
const WORLD = "mundo";
const PLAYER_KEY = "atual";
const EXPLORED_KEY = "explorado";
const FACES_KEY = "caras";
// Sobe este número se o formato mudar de forma que os jogos antigos deixem de fazer sentido
export const SAVE_FORMAT = 1;

export interface PlayerSave {
  formato: number;
  mapa: string;              // identifica o mapa (tamanho da grelha); outro mapa = jogo novo
  nome: string;
  personagem: number;        // índice em CHARACTERS (já não se usa para abrir o jogo)
  personagemId: string;      // id da personagem, que diz qual é
  pos: { x: number; y: number; z: number };
  direcao: number;
  percorrido: number;        // km
  inventario: { res: Record<string, number>; tools: string[] };
  fogueira: { x: number; z: number } | null;
  dragao?: { sitio: number; encontrado: boolean }; // desafio dos Açores (falta nos jogos mais antigos)
  vistos?: string[];         // marcos já descobertos, pelos ids de challenges.ts (o dragão fica em "dragao")
  bussola?: string | null;   // o desafio para onde a bússola aponta (falta nos jogos mais antigos); a bússola está nas ferramentas
  comBussola?: string[];     // os desafios a que se apontou a bússola antes de os descobrir: dão metade da Aura (falta nos jogos mais antigos)
  radar?: string | null;     // o desafio que o radar segue; sem nenhum, é o mais próximo
  bandeiras?: FlagSave[];    // bandeiras plantadas (falta nos jogos mais antigos)
  foguetao?: { x: number; z: number } | null; // o foguetão por usar (falta nos jogos mais antigos)
  animal?: AnimalSave;       // o animal que puxa a carroça (falta nos jogos mais antigos); a carroça está nas ferramentas
  seguem?: SpeciesId[];      // os outros animais domados que seguem o jogador
  cercas?: PenSave[];        // as cercas: que quadrados ocupam, que animais têm e a comida por recolher
  montada?: RideSave;        // o T-Rex que anda com o jogador e em que animal vai montado
  habilidades?: string[];    // o que já se aprendeu, pelos ids de skills.ts
  andouCarroca?: boolean;    // já andou de carroça, e quantas viagens de avião fez sozinho até ao destino:
  voos?: number;             // são precisas para aprender a pilotar (faltam nos jogos mais antigos)
  feitos?: DeedsSave;        // o que se fez que também dá Aura (falta nos jogos mais antigos)
  bola?: boolean;            // o futebol está ligado, com a bola ao pé do jogador
  feijao?: { fase: string; ovo: number | null };   // o pé de feijão (beanstalk.ts) e, se já tem a galinha, os segundos até ao próximo ovo
  atualizado: number;        // Date.now()
}

export interface ChunkSave {
  chunk: string;             // "linha_coluna" do canto do bloco na grelha
  removidos: number[];       // índices das coisas deste bloco que já foram apanhadas
  construcoes?: Piece[];     // paredes, portas e telhados construídos neste bloco
  relevo?: number;           // exagero vertical com que foram assentes (falta nos jogos mais antigos: era 6)
}

let dbP: Promise<IDBDatabase | null> | null = null;

function open(): Promise<IDBDatabase | null> {
  if (dbP) return dbP;
  dbP = new Promise(resolve => {
    try {
      if (!("indexedDB" in window)) return resolve(null);
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(PLAYER)) db.createObjectStore(PLAYER);
        if (!db.objectStoreNames.contains(WORLD)) db.createObjectStore(WORLD, { keyPath: "chunk" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { console.warn("Sem gravação:", req.error); resolve(null); };
      req.onblocked = () => resolve(null);
    } catch (err) {
      console.warn("Sem gravação:", err);
      resolve(null);
    }
  });
  return dbP;
}

// Corre uma operação num armazém e devolve o resultado (ou undefined se não houver gravação)
async function run<T>(store: string, mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open();
  if (!db) return undefined;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(store, mode);
      const req = op(tx.objectStore(store));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = tx.onabort = () => { console.warn("Erro a gravar:", tx.error); resolve(undefined); };
    } catch (err) {
      console.warn("Erro a gravar:", err);
      resolve(undefined);
    }
  });
}

export async function loadPlayer(mapa: string): Promise<PlayerSave | null> {
  const p = await run<PlayerSave>(PLAYER, "readonly", s => s.get(PLAYER_KEY));
  if (!p || p.formato !== SAVE_FORMAT || p.mapa !== mapa) return null;
  return p;
}

export function savePlayer(p: PlayerSave) {
  return run(PLAYER, "readwrite", s => { s.put(p, PLAYER_KEY); });
}

// A parte do mapa por onde já se passou (explored.ts). Falta nos jogos mais antigos.
export function loadExplored() {
  return run<Uint8Array | undefined>(PLAYER, "readonly", s => s.get(EXPLORED_KEY));
}

export function saveExplored(bits: Uint8Array) {
  return run(PLAYER, "readwrite", s => { s.put(bits, EXPLORED_KEY); });
}

// As caras feitas a partir de fotos (só triângulos e cores, nunca a foto). Falta nos jogos mais antigos.
export async function loadFaces(): Promise<Faces> {
  return (await run<Faces | undefined>(PLAYER, "readonly", s => s.get(FACES_KEY))) ?? {};
}

export function saveFaces(f: Faces) {
  return run(PLAYER, "readwrite", s => { s.put(f, FACES_KEY); });
}

export async function loadWorld(): Promise<ChunkSave[]> {
  return (await run<ChunkSave[]>(WORLD, "readonly", s => s.getAll())) ?? [];
}

export function saveChunk(c: ChunkSave) {
  return run(WORLD, "readwrite", s => { s.put(c); });
}

// "Recomeçar": apaga o jogador e todas as alterações ao mundo. As caras ficam, como o nome e o último boneco.
export async function clearSave() {
  const db = await open();
  if (!db) return;
  await new Promise<void>(resolve => {
    try {
      const tx = db.transaction([PLAYER, WORLD], "readwrite");
      for (const key of [PLAYER_KEY, EXPLORED_KEY]) tx.objectStore(PLAYER).delete(key);
      tx.objectStore(WORLD).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => resolve();
    } catch { resolve(); }
  });
}
