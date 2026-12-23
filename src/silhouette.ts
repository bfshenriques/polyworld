// Quando uma árvore, uma casa ou um monte tapa o boneco (ou a bola), ele vê-se através do que está à frente, meio transparente.
// Nada desaparece do mapa: são cópias do boneco que só se desenham nos pontos do ecrã onde ele está escondido.
import * as B from "@babylonjs/core";

const ALPHA = 0.72;     // quanto se vê do boneco por trás das coisas
const MARGIN = 0.9;     // só conta como tapado o que está pelo menos isto à frente dele (as botas no chão não contam)

export function showBehind(scene: B.Scene, meshes: B.AbstractMesh[]) {
  const C = B.Constants;
  const pass = (name: string, depth: number, set: (m: B.StandardMaterial) => void) => {
    const m = new B.StandardMaterial(name, scene);
    m.specularColor = B.Color3.Black();
    m.depthFunction = depth;
    m.stencil.enabled = true;
    set(m);
    return m;
  };
  const passes = [
    // 1) marca os pontos onde o boneco está tapado, e põe lá a distância dele em vez da do que o tapa
    pass("tapado", C.GREATER, m => { m.disableColorWrite = true; m.stencil.func = C.ALWAYS; m.stencil.funcRef = 1; m.stencil.opStencilDepthPass = C.REPLACE; }),
    // 2) nesses pontos, fica só a parte do boneco mais próxima da câmara
    pass("tapadoFrente", C.LEQUAL, m => { m.disableColorWrite = true; m.stencil.func = C.EQUAL; m.stencil.funcRef = 1; }),
    // 3) e pinta-a por cima, meio transparente
    pass("tapadoCor", C.LEQUAL, m => { m.alpha = ALPHA; m.stencil.func = C.EQUAL; m.stencil.funcRef = 1; m.emissiveColor = new B.Color3(0.25, 0.25, 0.25); }),
  ];
  const rank = new Map<B.AbstractMesh, number>();
  const copies = meshes.map(m => {
    rank.set(m, passes.length);
    const world = new B.Matrix();
    const all = passes.map((mat, i) => {
      const copy = new B.Mesh(mat.name, scene);
      (m as B.Mesh).geometry!.applyToMesh(copy);
      copy.material = mat;
      copy.isPickable = false;
      copy.alwaysSelectAsActiveMesh = true;
      copy.freezeWorldMatrix(world);
      rank.set(copy, i + 1);
      return copy;
    });
    return { m, all, world };
  });

  // Ordem de desenho: o mundo, os passos 1 e 2, e só então o boneco. O passo 3, transparente, vem no fim.
  const order = (s: B.SubMesh) => rank.get(s.getMesh()) ?? 0;
  scene.setRenderingOrder(0, (a, b) => order(a) - order(b) || B.RenderingGroup.PainterSortCompare(a, b));

  // As cópias encolhem em direção à câmara: no ecrã ficam iguais, mas um pouco mais perto
  scene.onBeforeActiveMeshesEvaluationObservable.add(() => {
    const eye = scene.activeCamera!.globalPosition;
    for (const { m, all, world } of copies) {
      const on = m.isEnabled();
      for (const copy of all) copy.setEnabled(on);
      if (!on) continue;
      const w = m.computeWorldMatrix(true);
      const k = Math.max(0.1, 1 - MARGIN / B.Vector3.Distance(eye, w.getTranslation()));
      w.multiplyToRef(B.Matrix.Scaling(k, k, k).setTranslation(eye.scale(1 - k)), world);
      for (const copy of all) copy.freezeWorldMatrix(world);
    }
  });
}
