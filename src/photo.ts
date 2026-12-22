// Lê uma foto e encontra nela a cara e o cabelo. Corre tudo neste aparelho: a foto não é enviada para lado nenhum,
// e depois de feito o boneco não fica guardada.
// A biblioteca (MediaPipe) e os dois modelos só se descarregam quando alguém escolhe uma foto.
// A versão está fixa de propósito: as mais recentes (a 1.5.0, por exemplo) enviam estatísticas de uso para a Google.
import wasmLoader from "../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url";
import wasmBinary from "../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url";
import { buildFace, turnOf, type Face } from "./head";

// O que correu mal, dito a quem joga
export class PhotoError extends Error { name = "PhotoError"; }

const MAX_TURN = 32;     // graus: mais virada do que isto, metade da cara não se vê
const CROP = 512;

async function loadTools() {
  const { FaceLandmarker, ImageSegmenter } = await import("@mediapipe/tasks-vision");
  const files = { wasmLoaderPath: wasmLoader, wasmBinaryPath: wasmBinary };
  const [marks, hair] = await Promise.all([
    FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: "cara/face_landmarker.task", delegate: "CPU" }, runningMode: "IMAGE", numFaces: 4 }),
    ImageSegmenter.createFromOptions(files, { baseOptions: { modelAssetPath: "cara/hair_segmenter.tflite", delegate: "CPU" }, runningMode: "IMAGE", outputCategoryMask: true, outputConfidenceMasks: false }),
  ]);
  return { marks, hair };
}
let tools: ReturnType<typeof loadTools> | null = null;

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return { c, g: c.getContext("2d", { willReadFrequently: true })! };
}

export async function faceFromPhoto(file: Blob): Promise<Face> {
  const image = await createImageBitmap(file).catch(() => { throw new PhotoError("Não consegui abrir essa imagem. Experimenta outra foto."); });
  try {
    tools ??= loadTools();
    const { marks, hair } = await tools.catch(err => {
      tools = null;      // para se poder tentar outra vez
      console.warn("Leitor de fotos:", err);
      throw new PhotoError("Não consegui preparar o leitor de fotos. Vê se tens internet e tenta outra vez.");
    });

    // 1) onde está a cara (a maior, se houver várias)
    const k = Math.min(1, 1024 / Math.max(image.width, image.height));
    const small = canvas(Math.max(1, Math.round(image.width * k)), Math.max(1, Math.round(image.height * k)));
    small.g.drawImage(image, 0, 0, small.c.width, small.c.height);
    const box = (l: { x: number; y: number }[]) => {
      const xs = l.map(p => p.x * image.width), ys = l.map(p => p.y * image.height);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, size: Math.max(x1 - x0, y1 - y0) };
    };
    const found = marks.detect(small.c).faceLandmarks.sort((a, b) => box(b).size - box(a).size)[0];
    if (!found) throw new PhotoError("Não encontrei uma cara nessa foto. Experimenta uma de frente, com boa luz.");

    // 2) recorta à volta da cara, com espaço para o cabelo, e procura aí o cabelo
    const b = box(found), size = b.size * 3.2, x0 = b.x - size / 2, y0 = b.y - size / 2, s = CROP / size;
    const cut = canvas(CROP, CROP);
    cut.g.fillStyle = "#888"; cut.g.fillRect(0, 0, CROP, CROP);
    cut.g.drawImage(image, -x0 * s, -y0 * s, image.width * s, image.height * s);
    const points = found.map(p => ({ x: (p.x * image.width - x0) * s, y: (p.y * image.height - y0) * s, z: p.z * image.width * s }));
    if (turnOf(points) > MAX_TURN) throw new PhotoError("A cara está muito de lado. Experimenta uma foto de frente.");
    const result = hair.segment(cut.c), mask = result.categoryMask!;
    const raw = mask.getAsUint8Array(), hairAt = new Uint8Array(CROP * CROP);
    for (let y = 0; y < CROP; y++) for (let x = 0; x < CROP; x++) {
      hairAt[y * CROP + x] = raw[Math.floor(y * mask.height / CROP) * mask.width + Math.floor(x * mask.width / CROP)] === 1 ? 1 : 0;
    }
    result.close();
    return buildFace({ w: CROP, h: CROP, rgba: cut.g.getImageData(0, 0, CROP, CROP).data, hair: hairAt, points });
  } finally { image.close(); }
}
