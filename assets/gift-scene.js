import {createGiftScene} from './envelope-scenes-preview.js?v=certificate-flight1';
import {isEnvelope, prepareEnvelope} from './envelope-art-preview.js?v=certificate-flight1';

let engine;
function loadSceneEngine() {
  engine ??= import('./scene-engine-preview.js?v=certificate-flight1').catch(error => {
    engine = undefined;
    throw error;
  });
  return engine;
}
export function warmScene(design) {
  (isEnvelope(design) ? prepareEnvelope(design) : loadSceneEngine()).catch(() => {});
}
export async function makeScene(canvas, options) {
  const envelope = isEnvelope(options.design);
  const OriginalScene = envelope ? null : (await loadSceneEngine()).G;
  return createGiftScene(canvas, { ...options, transparent: envelope }, OriginalScene);
}

export async function decodeCertificate(t, signal) {
  if (!(t != null && t.blob)) return null;
  if (t.type === "application/pdf") {
    const [{getDocument: n, GlobalWorkerOptions: d}, {default: l}] = await Promise.all([
      import('./pdf-DCt7qnim.js'), import('./pdf.worker.min-B8x2eVDF.js'),
    ]);
    if (signal?.aborted) throw new Error("Preview cancelled");
    d.workerSrc = l;
    const c = n({ data: new Uint8Array(await t.blob.arrayBuffer()), isEvalSupported: false });
    c.onPassword = () => c.destroy();
    const cancel = () => { c.destroy().catch(() => {}); };
    signal?.addEventListener("abort", cancel, {once:true});
    try {
      const u = await c.promise, r = await u.getPage(1), f = r.getViewport({ scale: 1 }), E = r.getViewport({ scale: Math.min(2, 1600 / Math.max(f.width, f.height)) }), w = document.createElement("canvas");
      return w.width = Math.ceil(E.width), w.height = Math.ceil(E.height), await r.render({ canvasContext: w.getContext("2d"), viewport: E }).promise, w;
    } finally {
      signal?.removeEventListener("abort", cancel);
      await c.destroy();
    }
  }
  const i = URL.createObjectURL(t.blob);
  try {
    const n = new Image();
    await new Promise((resolve, reject) => {
      const cleanup = () => {
        n.onload = null; n.onerror = null;
        signal?.removeEventListener('abort', cancel);
      };
      const cancel = () => { cleanup(); n.src = ''; reject(new Error('Preview cancelled')); };
      n.onload = () => { cleanup(); resolve(); };
      n.onerror = () => { cleanup(); reject(new Error('Image preview unavailable')); };
      if (signal?.aborted) { cancel(); return; }
      signal?.addEventListener('abort', cancel, {once:true});
      n.src = i;
    });
    const d = document.createElement("canvas"), l = Math.min(1, 1600 / Math.max(n.naturalWidth, n.naturalHeight));
    return d.width = Math.max(1, Math.round(n.naturalWidth * l)), d.height = Math.max(1, Math.round(n.naturalHeight * l)), d.getContext("2d").drawImage(n, 0, 0, d.width, d.height), d;
  } finally {
    URL.revokeObjectURL(i);
  }
}
