import {withDeadline} from './loading-deadline.js?v=20261002-loading1';
import {loadGift, loadGiftAudio} from './gift-api.js?v=approved-video1';
import {mountLocalGiftSharing,isLocalGiftId} from './local-gift-sharing.js?v=certificate-flight1';
import {isEnvelope} from './envelope-art-preview.js?v=certificate-flight1';
import {mountAudioExport} from './export-audio-preview.js?v=approved-video1';
import {t as o, b as W, l as q, r as ie} from './copy-review.js?v=certificate-flight1';
import {designSeconds as Y, giftDesigns as designs} from './gift-designs.js';
import {beginCertificateTransition, prepareEnvelopeFlight} from './certificate-presentation.js?v=certificate-flight1';
import {warmScene, makeScene, decodeCertificate} from './gift-scene.js?v=approved-video1';
import {shareVideoFile, saveMessage} from './export-save.js?v=20260922-rawstable2';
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
      a = await loadGift(b.get("id"), {
        deferAudio: true, signal: loadingAbort.signal, onProgress: loadingStatus,
        onMetadata: gift => {
          if (gift.lang) W(gift.lang, false);
          if (!gift.video) warmScene(gift.design);
        },
      });
    }
    if (a?.video?.url && b.get('video') !== '1') {
      const player = new URL(location.href);
      player.searchParams.set('video', '1');
      location.replace(player.href);
      return;
    }
    if (!a) {
      Q();
      return;
    }
    designs.includes(a.design) || (a.design = "classic"), a.lang && W(a.lang, false), a.lang = q, a.theme = a.theme === "dark" ? "dark" : "light", document.documentElement.dataset.theme = a.theme, ce(), (b.get('preview') !== '1' && mountLocalGiftSharing(a, g)), g.dataset.design = a.design, e("sceneName").hidden = true, e("giftMessage").textContent = a.message || o("defaultMessage"), document.title = q === "en" ? "Thauma \u2014 a gift for you" : "Thauma \u2014 \u043F\u043E\u0434\u0430\u0440\u043E\u043A \u0434\u043B\u044F \u0432\u0430\u0441", fe(), pe();
    const sky = getComputedStyle(document.documentElement).getPropertyValue('--thauma-sky').trim();
    if (sky) document.querySelector('meta[name="theme-color"]').content = sky;
    try {
      loadingStatus('preview');
      const previewAbort = new AbortController();
      a.certificateImage = await withDeadline(decodeCertificate(a.file, previewAbort.signal), 10000, {onTimeout:() => previewAbort.abort()});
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
const exportProgress = e('exportProgress');
const exportProgressBar = e('exportProgressBar');
const exportProgressValue = e('exportProgressValue');
function updateExportProgress(percent, label) {
  if (label) {
    e('exportProgressLabel').textContent = label;
    exportProgress.hidden = false;
  }
  if (percent !== exportProgressBar.value) {
    exportProgressBar.value = percent;
    exportProgressValue.textContent = percent + '%';
  }
}
function O() {
  exportProgress.hidden = true;
  updateExportProgress(0);
  m('');
  delete e('revealStatus').dataset.exportError;
  y = null, L && URL.revokeObjectURL(L), L = null, e("exportPreview").pause(), e("exportPreview").removeAttribute("src"), e("exportPreview").load(), e("exportPreview").hidden = true, e("saveVideo").hidden = true, e("saveHelp").hidden = true;
  e('downloadVideoFile').hidden=true;e('downloadVideoFile').removeAttribute('href');
}
e("personalVideo").onchange = () => {
  O(), e("privacyHint").textContent = o(e("personalVideo").checked ? "personalWarning" : "privacyHint"), e("privacyHint").classList.toggle("warning", e("personalVideo").checked), m("");
};
async function he() {
  if (T || g.dataset.renderError) return;
  if (!window.VideoEncoder && (!HTMLCanvasElement.prototype.captureStream || !window.MediaRecorder)) {
    m(o('recordUnsupported'));
    return;
  }
  O();
  T = true;
  g.classList.add('recording');
  const button = e('downloadVideo'), sound = e('soundVideo'), personal = e('personalVideo');
  const preview = e('exportPreview'), download = e('downloadVideoFile'), canvas = e('videoCanvas');
  button.disabled = sound.disabled = personal.disabled = true;
  e('giftAudio').pause();
  updateExportProgress(0, q === 'en' ? 'Preparing video…' : 'Готовим видео…');
  exportProgress.scrollIntoView({block:'nearest', behavior:'instant'});
  const withSound = sound.checked && !!a.audio;
  let phase = 'audio', audioContext;
  x = new AbortController();
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (withSound && Context) {
      audioContext = new Context();
      await audioContext.resume();
    }
    if (withSound && !a.audio.blob) await loadGiftAudio(a, x.signal);
    const gift = {...se(a,personal.checked),audio:withSound ? a.audio : null};
    canvas.hidden = false;
    const {renderGiftVideo} = await import('./render-gift-video.js?v=approved-video1');
    let timing;
    y = await renderGiftVideo({gift,canvas,signal:x.signal,audioContext,
      onProgress:percent => updateExportProgress(percent,percent===99 ? (q==='en' ? 'Checking video…' : 'Проверяем видео…') : undefined),
      onTiming:result => { timing = result; }});
    for (const [name,value] of Object.entries(timing)) preview.dataset[name] = String(value ?? '');
    L = URL.createObjectURL(y);
    preview.src = download.href = L;
    download.download = y.name;
    preview.hidden = download.hidden = e('saveVideo').hidden = e('saveHelp').hidden = false;
    updateExportProgress(100, q === 'en' ? 'Video ready' : 'Видео готово');
    e('saveHelp').textContent = q==='en'
      ? 'For Photos, choose Save / share → Save Video if offered. Download video saves the file to Downloads.'
      : 'Для «Фото»: «Сохранить / поделиться» → «Сохранить видео», если этот пункт доступен. «Скачать видео» сохраняет файл в «Загрузки».';
    const seconds=timing.actualDuration?.toFixed(1).replace('.',q==='en'?'.':',');
    const ready=seconds
      ? (q==='en' ? 'Video ready: '+seconds+' s. Choose how to save it.' : 'Видео готово: '+seconds+' с. Выберите способ сохранения.')
      : (q==='en' ? 'Video ready. Choose how to save it.' : 'Видео готово. Выберите способ сохранения.');
    m(ready + (y.type === 'video/mp4' ? '' : ' ' + o('videoNoMp4')));
    e('saveVideo').scrollIntoView({block:'center',behavior:F.matches?'instant':'smooth'});
  } catch (error) {
    phase = error.exportPhase || phase;
    console.warn('Video export failed',error.name,error.code || error.message);
    O();
    const stage = q==='en'
      ? {audio:'audio preparation',scene:'animation preparation',recording:'recording',checking:'checking the file'}[phase]
      : {audio:'подготовка звука',scene:'подготовка анимации',recording:'запись',checking:'проверка файла'}[phase];
    m(q==='en' ? 'Could not finish '+stage+'.' : 'Не удалось завершить этап «'+stage+'».');
    e('revealStatus').dataset.exportError = phase+':'+(error.code || error.name);
  } finally {
    if (audioContext && audioContext.state !== 'closed') await audioContext.close().catch(()=>{});
    canvas.hidden = true;
    sound.disabled = !(a.audio?.blob || a.audio?.url);
    button.disabled = personal.disabled = false;
    g.classList.remove('recording');
    T = false;
    x = null;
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
