import {withDeadline} from './loading-deadline.js?v=20261002-loading1';
import {loadGiftAudio} from './gift-api.js?v=certificate-flight1';
import {mountLocalGiftSharing,isLocalGiftId} from './local-gift-sharing.js?v=certificate-flight1';
import { createGiftScene } from "./envelope-scenes-continuous.js";
import { isEnvelope, prepareEnvelope } from './envelope-art-preview.js';
import { mountAudioExport, prepareSoundtrack, recordingLength } from "./export-audio.js";
import { _ as z, t as o, s as G, b as W, l as q, r as ie, g as oe } from "./copy-review.js?v=certificate-flight1";
import { designSeconds as Y, giftDesigns as designs } from './gift-designs.js';
import { beginCertificateTransition, drawExportPresentation, prepareEnvelopeFlight, PRESENTATION_SECONDS } from './certificate-presentation.js?v=certificate-flight1';
import { verifyVideo, waitForMedia } from './export-integrity.js?v=certificate-flight1';
import { normalizeMp4Timeline } from './mp4-integrity.js?v=certificate-flight1';
import { createExportPainter } from './export-render.js?v=20260921-video2';
import { shareVideoFile, saveMessage } from './export-save.js?v=20260922-rawstable2';

let engine;
function loadSceneEngine() {
  engine ??= import('./scene-engine-DthTCrw0.js').catch(error => {
    engine = undefined;
    throw error;
  });
  return engine;
}
function warmScene(design) {
  (isEnvelope(design) ? prepareEnvelope(design) : loadSceneEngine()).catch(() => {});
}
async function makeScene(canvas, options) {
  const envelope = isEnvelope(options.design);
  const OriginalScene = envelope ? null : (await loadSceneEngine()).G;
  return createGiftScene(canvas, { ...options, transparent: envelope }, OriginalScene);
}

async function de(t, signal) {
  if (!(t != null && t.blob)) return null;
  if (t.type === "application/pdf") {
    const [{ getDocument: n, GlobalWorkerOptions: d }, { default: l }] = await Promise.all([z(async () => {
      const { getDocument: u, GlobalWorkerOptions: r } = await import("./pdf-DCt7qnim.js");
      return { getDocument: u, GlobalWorkerOptions: r };
    }, [], import.meta.url), z(async () => {
      const { default: u } = await import("./pdf.worker.min-B8x2eVDF.js");
      return { default: u };
    }, [], import.meta.url)]);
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
function se(t, i = false) {
  return i ? { ...t } : { design: t.design, theme: t.theme, lang: t.lang, title: t.lang === "en" ? "A gift for you" : "\u041F\u043E\u0434\u0430\u0440\u043E\u043A \u0434\u043B\u044F \u0432\u0430\u0441", amount: "", message: t.lang === "en" ? "A moment to remember." : "\u041C\u043E\u043C\u0435\u043D\u0442, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0445\u043E\u0447\u0435\u0442\u0441\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C." };
}
const e = (t) => document.getElementById(t), b = new URLSearchParams(location.search), g = e("giftStage"), h = e("openingScene"), C = e("revealScene"), le = e("sceneCanvas"), F = matchMedia("(prefers-reduced-motion: reduce)");
let a = null, s = null, k = "loading", V = null, J = null, L = null, y = null, T = false, x = null, K = null, _ = null;
let certificateTransition = null;
const loadingAbort = new AbortController();
function loadingStatus(phase) {
  const labels = {
    metadata: ["Загружаем подарок…", "Loading your gift…"],
    certificate: ["Загружаем сертификат…", "Loading the certificate…"],
    preview: ["Готовим изображение…", "Preparing the image…"],
    scene: ["Готовим анимацию…", "Preparing the animation…"]
  };
  if (labels[phase]) e("sceneLoading").textContent = labels[phase][q === "en" ? 1 : 0];
  performance.mark('thauma:' + phase);
}
function m(t) {
  e("revealStatus").textContent = t;
}
function v(t) {
  k = t, g.dataset.state = t, e("openingTitle").setAttribute("aria-hidden", String(t !== "idle" && t !== "loading"));
}
function ce() {
  const t = { openingEyebrow: "forYou", openButton: "open", sceneLoading: "loading", yourGiftLabel: "yourGift", downloadCertificate: "certificate", downloadVideo: "video", saveVideo: "saveVideo", replayButton: "replay", privacyHint: "privacyHint", saveHelp: "saveHint" };
  for (const [i, n] of Object.entries(t)) e(i).textContent = o(n);
  e('downloadVideoFile').textContent=q==='en'?'Download video':'Скачать видео';
  e("openingTitle").innerHTML = o("tap"), e("closeButton").setAttribute("aria-label", o("close")), e("giftButton").setAttribute("aria-label", o("openGift")), document.querySelectorAll("[data-i18n]").forEach((i) => {
    i.textContent = o(i.dataset.i18n);
  });
}
async function ue() {
  try {
    if (b.has("lang")) W(b.get("lang"), false);
    if (b.has("demo")) {
      const design = designs.includes(b.get("design")) ? b.get("design") : "envelope-gold";
      a = { title: o("defaultTitle"), amount: "", message: o("defaultMessage"), design, lang: q, theme: b.get("theme") || ie("magix-theme", "light"), file: null };
      warmScene(design);
    } else {
      a = await oe(b.get("id"), {
        deferAudio: true, signal: loadingAbort.signal, onProgress: loadingStatus,
        onMetadata: gift => {
          if (gift.lang) W(gift.lang, false);
          warmScene(gift.design);
        },
      });
    }
    if (!a) {
      Q();
      return;
    }
    designs.includes(a.design) || (a.design = "classic"), a.lang && W(a.lang, false), a.lang = q, a.theme = a.theme === "dark" ? "dark" : "light", document.documentElement.dataset.theme = a.theme, ce(), mountLocalGiftSharing(a, g), g.dataset.design = a.design, e("sceneName").hidden = true, e("giftMessage").textContent = a.message || o("defaultMessage"), document.title = q === "en" ? "Thauma \u2014 a gift for you" : "Thauma \u2014 \u043F\u043E\u0434\u0430\u0440\u043E\u043A \u0434\u043B\u044F \u0432\u0430\u0441", fe(), pe();
    const sky = getComputedStyle(document.documentElement).getPropertyValue('--thauma-sky').trim();
    if (sky) document.querySelector('meta[name="theme-color"]').content = sky;
    try {
      loadingStatus('preview');
      const previewAbort = new AbortController();
      a.certificateImage = await withDeadline(de(a.file, previewAbort.signal), 10000, {onTimeout:() => previewAbort.abort()});
      if (a.certificateImage) {
        if (a.file?.type === 'application/pdf') a.certificateImage.dataset.pdfFirstPage = '1';
        a.certificateImage.dataset.certificatePreview = '1';
        a.certificateImage.setAttribute('role', 'img');
        a.certificateImage.setAttribute('aria-label', a.title || o('defaultTitle'));
        a.certificateImage.style.cssText = 'display:block;max-width:100%;max-height:100%;width:auto;height:auto;margin:auto';
        e('certificatePreview').replaceChildren(a.certificateImage);
        if (isEnvelope(a.design)) g.setAttribute('data-envelope-certificate', '');
      }
    } catch {
      const hint = q === "en" ? "The preview could not be prepared. The original certificate is available to download." : "Предпросмотр подготовить не удалось. Исходный сертификат доступен для скачивания.";
      m(hint);
      if (a.file?.type?.startsWith('image/')) e('certificatePreview').textContent = hint;
    }
    try {
      loadingStatus("scene");
      s = await withDeadline(makeScene(le, { design: a.design, theme: a.theme, gift: a }), 10000, {onLate:scene => scene?.dispose()}), s.onError = X;
      const t = () => {
        const i = e("giftButton").getBoundingClientRect();
        if (!i.width || !i.height) return;
        const width = Math.max(240, i.width), height = Math.max(180, i.height);
        if (s.width === width && s.height === height) return;
        s.resize(width, height);
        s.render();
      };
      t(), K = new ResizeObserver(t), K.observe(e("giftButton")), s.render(0), e("sceneLoading").hidden = true, v("idle"), syncMotionPreference(), e("openButton").disabled = false, e("giftButton").disabled = false;
      performance.mark('thauma:ready');
    } catch {
      X();
    }
  } catch (error) {
    Q(true, error.stage);
  }
}
function Q(t = false, stage) {
  v("missing");
  const i = document.createElement("div");
  i.className = "error-panel";
  const n = document.createElement("h1");
  n.textContent = o(t ? "loadErrorTitle" : "notFound");
  const d = document.createElement("p");
  const loadHint = stage === 'certificate'
    ? (q === 'en' ? 'The gift loaded, but the certificate could not be downloaded. Try again.' : 'Данные подарка получены, но сертификат не загрузился. Попробуйте ещё раз.')
    : o('loadErrorHint');
  if (d.textContent = !t && isLocalGiftId(b.get('id')) ? (q === 'en' ? 'This gift is saved only in the sender’s browser. Ask the sender to open the original link on their device, then choose “Get a link to send”.' : 'Этот подарок сохранён только в браузере отправителя. Попросите отправителя открыть исходную ссылку на своём устройстве и нажать «Получить ссылку для отправки».') : t ? loadHint : o("notFoundHint"), i.append(n, d), t) {
    const c = document.createElement("button");
    c.className = "action primary", c.textContent = o("retry"), c.onclick = () => location.reload(), i.append(c);
  }
  const l = document.createElement("a");
  l.href = "index.html", l.textContent = o("back"), i.append(l), g.replaceChildren(i);
}
function X() {
  s == null || s.stop(), g.dataset.renderError = "true", e("sceneLoading").hidden = false, e("sceneLoading").textContent = o("sceneError"), e("openButton").textContent = o("viewGift"), e("openButton").disabled = false, e("giftButton").disabled = false, e("downloadVideo").disabled = true, k === "opening" ? P() : v("idle");
}
function fe() {
  const t = e("certificatePreview"), i = e("downloadCertificate");
  if (!a.file) {
    const n = document.createElement("div");
    n.className = "demo-certificate";
    for (const [d, l] of [["span", "Thauma"], ["h3", a.title || o("defaultTitle")], ["strong", a.amount || ""], ["small", o("demoCertificate")]]) {
      const c = document.createElement(d);
      c.textContent = l, n.append(c);
    }
    t.replaceChildren(n), i.setAttribute("aria-disabled", "true"), i.onclick = (d) => {
      d.preventDefault(), m(o("demoFile"));
    };
    return;
  }
  if (V = URL.createObjectURL(a.file.blob), i.href = V, i.download = a.file.name, i.onclick = async (n) => {
    var l;
    const d = new File([a.file.blob], a.file.name, { type: a.file.type });
    if (!U && ((l = navigator.canShare) != null && l.call(navigator, { files: [d] }))) {
      n.preventDefault();
      try {
        await navigator.share({ files: [d] });
      } catch (c) {
        c.name !== "AbortError" && (U = true, m(o("shareFallback")));
      }
    }
  }, a.file.type.startsWith("image/")) {
    const n = document.createElement('p');
    n.textContent = q === 'en' ? 'Preparing the certificate preview…' : 'Готовим предпросмотр сертификата…';
    t.replaceChildren(n);
  } else {
    const n = document.createElement("object");
    n.data = V, n.type = "application/pdf", n.title = a.title || o("defaultTitle");
    const d = document.createElement("p");
    d.textContent = o("pdfHint"), n.append(d), t.replaceChildren(n);
  }
}
function pe() {
  var t;
  (t = a.audio) != null && (t.blob || t.url) && (J = t.blob ? URL.createObjectURL(t.blob) : null, e("giftAudio").src = J || t.url, e("giftAudioPanel").hidden = false);
  mountAudioExport(a, O);
}

const giftAudio = e('giftAudio');
const retryAudio = e('retryGiftAudio');
const audioStatus = e('giftAudioStatus');
function showAudioFailure() {
  audioStatus.textContent = q === 'en' ? 'The audio could not play. It may help to reload it.' : 'Аудио не воспроизвелось. Попробуйте загрузить его ещё раз.';
  retryAudio.textContent = q === 'en' ? 'Reload audio' : 'Загрузить аудио ещё раз';
  retryAudio.hidden = false;
}
giftAudio.addEventListener('error', showAudioFailure);
giftAudio.addEventListener('canplay', () => {
  performance.mark('thauma:audio-ready');
  audioStatus.textContent = '';
  retryAudio.hidden = true;
});
retryAudio.onclick = async () => {
  retryAudio.disabled = true;
  try {
    giftAudio.load();
    await giftAudio.play();
  } catch {
    showAudioFailure();
  } finally {
    retryAudio.disabled = false;
  }
};
function me() {
  if (a.design !== "scroll") {
    P();
    return;
  }
  s.stop();
  h.style.setProperty('--scroll-canvas-height', `${e("giftButton").getBoundingClientRect().height}px`);
  v("reading");
  h.classList.remove("opening");
  h.classList.add("reading");
  e("scrollText").textContent = a.message || o("defaultMessage");
  e("scrollText").hidden = false;
  e("openButton").textContent = o("showCertificate");
  e("openButton").disabled = false;
  e("giftButton").disabled = false;
  e("sceneStatus").textContent = o("scrollGreeting");
  e("openButton").focus({ preventScroll: true });
}
function clearEnvelopeFlight() {
  if (!s?.certificateFlight) return;
  s.certificateFlight.dispose();
  s.certificateFlight = null;
}
function revealGift() {
  h.hidden = true; h.inert = true; C.inert = false;
  C.classList.add('visible'); C.setAttribute('aria-hidden', 'false');
  clearEnvelopeFlight();
  v('revealed'); e('downloadCertificate').focus({preventScroll: true});
  certificateTransition = null;
}
function P() {
  s?.stop();
  certificateTransition?.cancel();
  if (s?.certificateFlight) {
    revealGift();
    return;
  }
  v('transition'); h.inert = true;
  certificateTransition = beginCertificateTransition({
    scene: g.dataset.renderError ? null : s,
    opening: h, reveal: C, preview: e('certificatePreview'), reducedMotion: F.matches,
  });
  certificateTransition.finished.then(completed => {
    if (!completed || k !== 'transition') return;
    revealGift();
  });
}
function syncMotionPreference() {
  if (!s || g.dataset.renderError) return;
  s.reducedMotion = F.matches;
  if (k === "idle") {
    if (F.matches) s.stop();
    else s.start();
  }
  if (!F.matches) return;
  if (k === "opening") {
    s.stop();
    if (a.design === "scroll") s.render(1, Y[a.design]);
    me();
  } else if (k === "transition") {
    certificateTransition?.finish();
  }
}
function te() {
  if (T) return;
  if (k === "reading" || (k === "idle" && g.dataset.renderError)) {
    P();
    return;
  }
  if (k !== "idle") return;
  v("opening");
  h.classList.add("opening");
  e("openButton").disabled = true;
  e("giftButton").disabled = true;
  e("sceneStatus").textContent = o("opening");
  if (F.matches) {
    syncMotionPreference();
    return;
  }
  if (s.continuousCertificate && a.certificateImage) {
    s.certificateFlight = prepareEnvelopeFlight({scene:s, opening:h, reveal:C, preview:e('certificatePreview')});
  }
  s.play({ onComplete: me });
}
function ge() {
  if (T) return;
  certificateTransition?.cancel(); certificateTransition = null;
  clearEnvelopeFlight();
  clearTimeout(_);
  e("giftAudio").pause();
  C.inert = true;
  C.classList.remove("visible");
  C.setAttribute("aria-hidden", "true");
  h.hidden = false;
  h.inert = false;
  h.classList.remove("opening", "exit", "reading");
  h.style.removeProperty('--scroll-canvas-height');
  e("scrollText").hidden = true;
  e("sceneStatus").textContent = "";
  e("openButton").textContent = o(g.dataset.renderError ? "viewGift" : "open");
  e("openButton").disabled = false;
  e("giftButton").disabled = false;
  v("idle");
  if (!g.dataset.renderError) s?.reset();
  syncMotionPreference();
  e("openButton").focus({ preventScroll: true });
  window.scrollTo({top: 0, behavior: 'instant'});
}
function O() {
  delete e('revealStatus').dataset.exportError;
  y = null, L && URL.revokeObjectURL(L), L = null, e("exportPreview").pause(), e("exportPreview").removeAttribute("src"), e("exportPreview").load(), e("exportPreview").hidden = true, e("saveVideo").hidden = true, e("saveHelp").hidden = true;
  e('downloadVideoFile').hidden=true;e('downloadVideoFile').removeAttribute('href');
}
e("personalVideo").onchange = () => {
  O(), e("privacyHint").textContent = o(e("personalVideo").checked ? "personalWarning" : "privacyHint"), e("privacyHint").classList.toggle("warning", e("personalVideo").checked), m("");
};
function Z(t, i, n, d, l) {
  const c = [];
  let u = "";
  for (const r of String(i).split(/\s+/)) {
    const f = u ? u + " " + r : r;
    t.measureText(f).width > 620 && u ? (c.push(u), u = r) : u = f;
  }
  u && c.push(u), c.slice(0, l).forEach((r, f) => t.fillText(r, 360, n + f * d, 620));
}
async function he() {
  if (T || g.dataset.renderError) return;
  if (!HTMLCanvasElement.prototype.captureStream || !window.MediaRecorder) {
    m(o("recordUnsupported"));
    return;
  }
  O(), T = true, g.classList.add("recording"), e("downloadVideo").disabled = true, e("downloadVideo").textContent = o("recording"), e("personalVideo").disabled = true, e("giftAudio").pause(), m("");
  let t = null, i = null, n = null, d = null, soundtrack = null, painter = null, phase='audio';
  x = new AbortController();
  e("soundVideo").disabled = true;
  try {
    if (e("soundVideo").checked && a.audio && !a.audio.blob) await loadGiftAudio(a, x.signal);
    soundtrack = await prepareSoundtrack(a.audio?.blob, e("soundVideo").checked, x.signal);
    const audioSeconds=soundtrack?.duration||0;
    phase='scene';
    if (x.signal.aborted) throw Error("Aborted");
    const colors = getComputedStyle(document.documentElement);
    const background = colors.getPropertyValue('--thauma-sky').trim();
    const ink = colors.getPropertyValue('--text').trim();
    const mark = new Path2D(document.querySelector('.open-brand path').getAttribute('d'));
    let E = function(p, elapsed = 0) {
      t.render(p, p * Y[a.design]);
      r.fillStyle = background || (f ? '#0b191b' : '#e8f3ef'); r.fillRect(0, 0, 720, 1280);
      drawExportPresentation(r, t, {left:0, top:155, width:720, height:800}, (elapsed-Y[a.design])/PRESENTATION_SECONDS);
      r.textAlign = 'center'; r.fillStyle = ink || (f ? '#eef9f4' : '#153e36');
      r.font = '700 32px Arial'; r.fillText('Thauma', 379, 82);
      r.save(); r.translate(277, 50); r.scale(36 / 88, 36 / 96); r.fill(mark); r.restore();
      r.font = '28px Arial'; Z(r, l.title || '', 992, 34, 2);
      r.font = '34px Georgia'; r.fillText(l.amount || '', 360, 1080, 620);
      r.font = '24px Arial'; Z(r, l.message || '', 1130, 32, 4);
    };
    const l = se(a, e("personalVideo").checked), c = document.createElement("canvas");
    t = await makeScene(c, { design: a.design, theme: a.theme, gift: l });
    if (x.signal.aborted) throw Error("Aborted");
    t.renderer.setPixelRatio(1), t.resize(720, 800);
    const u = e("videoCanvas"), r = u.getContext("2d"), f = a.theme === "dark";
    u.width = 720; u.height = 1280;
    // A normal inline preview, with progress on the prepare button. No floating
    // window covering the controls, and no second encoded video while recording.
    u.hidden = false;
    painter = createExportPainter({canvas:u, draw:E, sceneSeconds:Y[a.design], presentationSeconds:t.continuousCertificate ? 0 : PRESENTATION_SECONDS,
      onStill:()=>{t?.dispose();t=null;c.width=1;c.height=1;}});
    const totalDuration = recordingLength(Y[a.design], audioSeconds) * 1000;
    let recordedDuration = totalDuration / 1000, R, N;
    phase = 'recording';
    let fixed = null;
    if (t.continuousCertificate && (!soundtrack || soundtrack.buffer)) {
      const { encodeEnvelopeVideo } = await import('./encode-envelope-video.js');
      let lastPercent = -1;
      fixed = await encodeEnvelopeVideo({canvas:u, painter, duration:recordedDuration, audio:soundtrack?.buffer,
        signal:x.signal, onProgress:percent => {
          if (percent === lastPercent) return;
          lastPercent = percent;
          e('downloadVideo').textContent = o('recording') + ' ' + percent + '%';
        }});
    }
    if (fixed) {
      R = fixed.type;
      N = fixed;
    } else {
      E(0);
      const isIOS = /iP(?:hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      // Hand each freshly painted frame to the recorder instead of relying on an
      // automatic capture rate, which can skip the start of a slow canvas move.
      i = u.captureStream(0);
      let videoTrack = i.getVideoTracks()[0] || null;
      const manualFrames = !!videoTrack && typeof videoTrack.requestFrame === 'function';
      if (!manualFrames) {
        i.getTracks().forEach(track=>track.stop());
        i = u.captureStream(30);
        videoTrack = i.getVideoTracks()[0] || null;
      }
      if (soundtrack) i.addTrack(soundtrack.track);
      // H.264 level 3.1 accommodates 720x1280 at 30 fps; level 3.0 does not.
      const w = (soundtrack ? ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"] : ["video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp8", "video/webm"]).find((p) => MediaRecorder.isTypeSupported(p));
      if (!w) throw Error("No recording format");
      n = new MediaRecorder(i, { mimeType: w, videoBitsPerSecond: 5e6, ...(soundtrack ? {audioBitsPerSecond:192000} : {}) });
      const I = [];
      n.ondataavailable = (p) => {
        p.data.size && I.push(p.data);
      };
      let complete = false;
      const D = new Promise((p, A) => {
        n.onstop = () => complete ? p() : A(Error('Recording stopped early'));
        n.onerror = () => { A(Error('Recording failed')); x?.abort(); };
      });
      D.catch(() => {
      });
      const started = w.includes('webm') ? null : waitForMedia(n, 'start', x.signal);
      phase='recording';
      // Avoid one-second fragments on short MP4 exports. Some recorders publish
      // discontinuous audio and video timestamps at those boundaries.
      const captureStarted=performance.now();
      if (w.includes('mp4') && totalDuration <= 60000) n.start();
      else n.start(1000);
      // Keep feeding the stream while the first encoded frame is being prepared.
      // Waiting for the asynchronous start event can insert a frozen first frame.
      painter.paint(0);
      if(manualFrames)videoTrack.requestFrame();
      soundtrack?.start();
      const capture = new Promise((p, A) => {
        let lastPercent = -1;
        const ne = performance.now(), ae = setTimeout(() => A(Error("Recording timeout")), totalDuration + 15e3), B = (S) => {
          clearTimeout(ae), S ? A(S) : p();
        };
        x.signal.addEventListener("abort", () => B(Error("Recording interrupted")), { once: true });
        function j(S) {
          if (!x.signal.aborted) {
            if (document.hidden || n.state !== 'recording') {
              B(Error("Recording hidden"));
              return;
            }
            try {
              const M = S - ne;
              const painted = painter.paint(M / 1000);
              if (painted && manualFrames) videoTrack.requestFrame();
              const percent = Math.min(99, Math.floor(M / totalDuration * 100));
              if (percent !== lastPercent) {
                lastPercent = percent;
                e('downloadVideo').textContent = o('recording') + ' ' + percent + '%';
              }
              if (M >= totalDuration) {
                B();
                return;
              }
              d = requestAnimationFrame(j);
            } catch (M) {
              B(M);
            }
          }
        }
        d = requestAnimationFrame(j);
      });
      await Promise.all([started, capture]);
      // Push one explicit final still and give WebKit a brief turn to hand it to
      // the encoder before stop(), preventing the last frame from being stranded.
      if (manualFrames) {
        videoTrack.requestFrame();
        await new Promise(resolve=>setTimeout(resolve,isIOS?180:60));
      }
      complete = true;
      phase='finishing';
      const stopped = waitForMedia(n, 'stop', x.signal);
      recordedDuration=Math.max(totalDuration/1000,(performance.now()-captureStarted)/1000);
      n.stop();
      await stopped;
      await D;
      R = n.mimeType || w;
      N = new Blob(I, { type: R });
    }
    if (!N.size) throw Error("Empty recording");
    // Release the encoder, audio graph and scene surfaces before a decoder is
    // created to validate the result. Mobile must not keep both pipelines live.
    i?.getTracks().forEach(track=>track.stop()); i=null;
    await soundtrack?.close(); soundtrack=null;
    painter.dispose(); painter=null;
    t?.dispose(); t=null; c.width=1; c.height=1;
    u.hidden=true; u.width=1; u.height=1;
    if (n) { n.ondataavailable=null; n.onstop=null; n.onerror=null; n=null; }
    phase='checking';
    m(q === 'en' ? 'Checking the video file…' : 'Проверяем видеофайл…');
    e('downloadVideo').textContent=q==='en'?'Checking video…':'Проверяем видео…';
    const videoSeconds=Math.min(totalDuration/1000,Y[a.design]+PRESENTATION_SECONDS);
    let prepared=N,verified=null;
    try {
      prepared=await normalizeMp4Timeline(N,x.signal,{expectedDuration:recordedDuration,videoSeconds});
      verified=await verifyVideo(prepared,recordedDuration,x.signal,{audioSeconds,videoSeconds});
    } catch (checkingError) {
      if(x.signal.aborted||checkingError?.name==='AbortError')throw checkingError;
      // Offer a completed recording even when browser timing or local decoding
      // cannot be checked. Preserve the original recording in that case.
      prepared=N;verified=null;
      console.warn('Video timing could not be checked',checkingError.code||checkingError.name);
    }
    e('exportPreview').dataset.expectedDuration = String(recordedDuration);
    e('exportPreview').dataset.plannedDuration = String(totalDuration/1000);
    e('exportPreview').dataset.minimumDuration = String(Math.max(videoSeconds,audioSeconds));
    e('exportPreview').dataset.actualDuration = verified?String(verified.duration):'';
    e('exportPreview').dataset.durationVerified = String(!!verified);
    y = new File([prepared], "thauma-" + a.design + "-opening." + (R.includes("mp4") ? "mp4" : "webm"), { type: R.split(";")[0] }), L = URL.createObjectURL(y), e("exportPreview").src = L, e("exportPreview").hidden = false, e("saveVideo").hidden = false, e("saveHelp").hidden = false, m(o("videoReady") + (R.includes("mp4") ? "" : " " + o("videoNoMp4")));
    e('downloadVideoFile').href=L;e('downloadVideoFile').download=y.name;e('downloadVideoFile').hidden=false;
    e('saveHelp').textContent=q==='en'
      ? 'For Photos, choose Save / share → Save Video if offered. Download video saves the file to Downloads.'
      : 'Для «Фото»: «Сохранить / поделиться» → «Сохранить видео», если этот пункт доступен. «Скачать видео» сохраняет файл в «Загрузки».';
    const seconds=verified?.duration.toFixed(1).replace('.',q==='en'?'.':',');
    const ready=seconds
      ?(q==='en'?`Video ready: ${seconds} s. Choose how to save it.`:`Видео готово: ${seconds} с. Выберите способ сохранения.`)
      :(q==='en'?'Video ready. Choose how to save it.':'Видео готово. Выберите способ сохранения.');
    m(ready+(R.includes('mp4')?'':' '+o('videoNoMp4')));
    e('saveVideo').scrollIntoView({block:'center',behavior:F.matches?'instant':'smooth'});
  } catch (error) {
    console.warn('Video export failed', error.name, error.code || error.message);
    O();
    const incomplete = error.code === 'INCOMPLETE_VIDEO';
    const stage=q==='en'?{audio:'audio preparation',scene:'animation preparation',recording:'recording',finishing:'finishing the file',checking:'checking the file'}[phase]:{audio:'подготовка звука',scene:'подготовка анимации',recording:'запись',finishing:'завершение файла',checking:'проверка файла'}[phase];
    const actual=Number.isFinite(error.actualDuration)?error.actualDuration.toFixed(1).replace('.',q==='en'?'.':','):null;
    const expected=Number.isFinite(error.expectedDuration)?error.expectedDuration.toFixed(1).replace('.',q==='en'?'.':','):null;
    const durationDetail=actual&&expected?(q==='en'?` (${actual} of ${expected} s)`:` (${actual} из ${expected} с)`):'';
    m(incomplete ? (q === 'en' ? `The video or audio is incomplete${durationDetail}. Keep the page open and try again.` : `Видео или звук записались не целиком${durationDetail}. Не сворачивайте страницу и попробуйте ещё раз.`) : (q==='en'?`Could not finish ${stage}.`:`Не удалось завершить этап «${stage}».`));
    e('revealStatus').dataset.exportError=phase+':'+(error.code||error.name);
  } finally {
    e('videoCanvas').hidden = true;
    await soundtrack?.close();
    e("soundVideo").disabled = !(a.audio?.blob || a.audio?.url);
    cancelAnimationFrame(d), n && n.state !== "inactive" && n.stop(), i == null || i.getTracks().forEach((l) => l.stop()), t == null || t.dispose(), x = null, T = false, g.classList.remove("recording"), e("downloadVideo").disabled = false, e("downloadVideo").textContent = o("video"), e("personalVideo").disabled = false;
    painter?.dispose();
    e('videoCanvas').width=1;e('videoCanvas').height=1;
  }
}
async function we() {
  if(!y||e('saveVideo').disabled)return;
  e('saveVideo').disabled=true;
  try {m(saveMessage(await shareVideoFile(y),q));}
  catch(error){m(saveMessage(error,q));console.warn('Video share failed',error.name);}
  finally {e('saveVideo').disabled=false;}
}
e("giftButton").onclick = te;
e("openButton").onclick = te;
e("replayButton").onclick = ge;
e("downloadVideo").onclick = he;
e("saveVideo").onclick = we;
// A persistent, user-clicked download link is independent of the share promise.
// Do not replace/remove it immediately after clicking: keep the Blob URL alive.
e('downloadVideoFile').onclick=()=>{m(o('downloadStarted'));};
e("closeButton").onclick = () => {
  T || (window.opener ? window.close() : location.href = "index.html");
};
window.addEventListener("pagehide", () => {
  var t;
  certificateTransition?.finish();
  clearTimeout(_), s == null || s.stop(), (t = e("giftAudio")) == null || t.pause(), x == null || x.abort();
});
window.addEventListener("pageshow", () => {
  if (k === "opening" && !F.matches) s?.start();
  else syncMotionPreference();
});
F.addEventListener('change', syncMotionPreference);
ue();
