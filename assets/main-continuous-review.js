import {mountSenderReview} from './sender-review.js?v=approved-video1';
let review;
import {createAudioTrim} from './audio-trim.js?v=approved-video1';
import {prepareVoice} from './voice-level.js?v=20261002-loading1';
import {recordingOptions} from './microphone-recording.js?v=20261002-loading1';
import {renderEnvelopePreviews} from './envelope-scenes-continuous.js';
import {isEnvelope} from './envelope-art.js';
import {lockPlayback,unlockPlayback} from './recording-guard.js';
import{t as n,_ as J,l as p,s as K,r as C,a as H,b as Q,c as j}from"./copy-review.js?v=certificate-flight1";const b=["classic","envelope","envelope-gold","envelope-copper","scroll","jewelry","balloon","him","case"];async function Y(e="light"){await renderEnvelopePreviews(e,K);const t=document.createElement("canvas");let o;for(const l of b.filter(design=>!isEnvelope(design))){const i=document.querySelector('.design-card[data-design="'+l+'"] .design-preview');if(i){const r=document.createElement("p");r.textContent=n("loading"),i.replaceChildren(r)}}try{const{GiftScene:l}=await J(async()=>{const{GiftScene:i}=await import("./scene-engine-DthTCrw0.js").then(r=>r.s);return{GiftScene:i}},[],import.meta.url);o=new l(t,{thumbnail:!0,theme:e,gift:{lang:p}}),o.resize(600,470);for(const i of b.filter(design=>!isEnvelope(design))){const r=document.querySelector(`.design-card[data-design="${i}"] .design-preview`);if(!r)continue;o.setTheme(e),o.setDesign(i,{lang:p}),o.render(i==="scroll"?.8:i==="jewelry"?.72:0,0);const c=new Image;c.alt=K(i),c.width=600,c.height=470,c.src=t.toDataURL("image/webp",.92),r.replaceChildren(c),await new Promise(a=>setTimeout(a,0))}}catch(l){for(const i of b.filter(design=>!isEnvelope(design))){const r=document.querySelector('.design-card[data-design="'+i+'"] .design-preview');if(r&&!r.querySelector("img")){const c=document.createElement("p");c.textContent=p==="ru"?"Предпросмотр недоступен":"Preview unavailable",r.replaceChildren(c)}}throw l}finally{o==null||o.dispose()}}function ee(){const e=document.getElementById("audioFile"),t=document.getElementById("recordAudio"),o=document.getElementById("removeAudio"),l=document.getElementById("audioPreview"),i=document.getElementById("audioStatus"),mode=document.getElementById("recordingMode"),modeHint=document.getElementById("recordingModeHint");let r=null,c=null,a=null,h=null,q=null,P=null,k=!1,_=0,music=false;const trim=createAudioTrim(l,()=>k||a!==null,()=>review?.invalidate());function y(){clearTimeout(q),clearInterval(P),h==null||h.getTracks().forEach(s=>s.stop()),h=null;unlockPlayback()}function v(){t.textContent=n((a==null?void 0:a.state)==="recording"?"stopVoice":mode.value==="music"?"recordMusic":"recordVoice"),o.hidden=!r,l.hidden=!r,i.textContent=r?`${r.name} · ${(r.blob.size/1048576).toFixed(1)} ${n("megabytes")}`:n("audioHint");modeHint.textContent=n(mode.value==="music"?"musicRecordingHint":"voiceRecordingHint");trim.refresh()}function A(s){if(s){if(!s.size||s.size>25*1048576||!(/^(audio\/|video\/mp4)/.test(s.type)||/\.(mp3|m4a|wav|ogg|webm|aac)$/i.test(s.name))){i.textContent=n("audioInvalid"),e.value="";return}c&&URL.revokeObjectURL(c),r={name:s.name,type:s.type||"audio/mpeg",blob:s},c=URL.createObjectURL(s),l.src=c,trim.setSource(r),v()}}mode.onchange=v;return e.onchange=()=>A(e.files[0]),o.onclick=()=>{l.pause(),l.removeAttribute("src"),l.load(),c&&URL.revokeObjectURL(c),c=null,r=null,trim.setSource(null),e.value="",v()},t.onclick=async()=>{var s;if(a){a.state==="recording"&&a.stop();return}if(!k){review?.invalidate();if(!((s=navigator.mediaDevices)!=null&&s.getUserMedia)||!window.MediaRecorder){i.textContent=n("voiceUnsupported");return}k=!0,t.disabled=!0,mode.disabled=true,music=mode.value==="music",i.textContent=n("voicePermission");lockPlayback();try{if(h=await navigator.mediaDevices.getUserMedia(recordingOptions(music?"music":"voice").constraints),document.hidden){y();return}const S=["audio/mp4","audio/webm;codecs=opus","audio/webm","audio/ogg;codecs=opus"].find(d=>MediaRecorder.isTypeSupported(d));a=new MediaRecorder(h,{...recordingOptions(music?"music":"voice").recorder,...(S?{mimeType:S}:{})});const z=[];let F=0;a.ondataavailable=d=>{d.data.size&&(z.push(d.data),F+=d.data.size,F>25*1048576&&a.state==="recording"&&a.stop())},a.onerror=()=>{y(),i.textContent=n("voiceError")},a.onstop=async()=>{y();t.disabled=true;const d=a.mimeType||S||"audio/webm",M=new Blob(z,{type:d});try{if(!M.size)throw Error("Empty voice");i.textContent=document.documentElement.lang==="en"?"Processing recording…":"Обрабатываем запись…";let voice=M,processed=false;if(!music){try{voice=await prepareVoice(M);processed=true}catch{}}A(new File([voice],`thauma-${music?"music":"voice"}.${processed?"wav":d.includes("mp4")?"m4a":d.includes("ogg")?"ogg":"webm"}`,{type:voice.type}));if(!music&&!processed)i.textContent=document.documentElement.lang==="en"?"Recording saved; volume could not be adjusted. Listen before continuing.":"Запись сохранена, но выровнять громкость не удалось. Прослушайте её перед продолжением."}catch{i.textContent=n("voiceError")}finally{a=null;t.disabled=false;mode.disabled=false;e.disabled=false;o.disabled=false;v()}},a.start(300),_=Date.now(),e.disabled=!0,o.disabled=!0,v(),P=setInterval(()=>{i.textContent=`${n(music?"musicRecording":"voiceRecording")} ${Math.floor((Date.now()-_)/1e3)} / 180 ${n("seconds")}`},500),q=setTimeout(()=>{(a==null?void 0:a.state)==="recording"&&a.stop()},18e4)}catch{y(),i.textContent=n("voiceError")}finally{k=!1;t.disabled=false;if(!a)mode.disabled=false}}},document.addEventListener("visibilitychange",()=>{document.hidden&&(a==null?void 0:a.state)==="recording"&&a.stop()}),window.addEventListener("pagehide",()=>{(a==null?void 0:a.state)==="recording"&&a.stop(),y()}),e.closest("label").tabIndex=0,e.closest("label").setAttribute("role","button"),e.closest("label").onkeydown=s=>{(s.key==="Enter"||s.key===" ")&&(s.preventDefault(),e.disabled||e.click())},v(),{get value(){return trim.value()},get hasAudio(){return !!r},get busy(){return k||a!==null},refresh:v}}const g=document.documentElement;g.dataset.theme=C("magix-theme","light");let m=null,G="classic",B=!1,D=!1;const E=document.getElementById("giftFile"),f=document.getElementById("dropZone"),te=document.getElementById("fileStatus"),x=ee();for(const e of b)if(!document.querySelector(`#giftDesign option[value="${e}"]`)){const t=document.createElement("option");t.value=e,document.getElementById("giftDesign").append(t)}function u(e){const t=document.getElementById("toast");t.textContent=e,t.classList.add("show"),clearTimeout(window.__toast),window.__toast=setTimeout(()=>t.classList.remove("show"),3200)}function R(){te.textContent=m?`${m.name} · ${(m.size/1024/1024).toFixed(2)} ${p==="en"?"MB":"МБ"}`:n("noFile")}function O(e){if(e){if(!["application/pdf","image/jpeg","image/png","image/webp"].includes(e.type)){u(n("formatError")),E.value="";return}if(e.size>25*1024*1024){u(n("sizeError")),E.value="";return}review?.invalidate(),m=e,R(),f.classList.remove("dragging")}}E.onchange=()=>O(E.files[0]);["dragenter","dragover"].forEach(e=>f.addEventListener(e,t=>{t.preventDefault(),f.classList.add("dragging")}));["dragleave","drop"].forEach(e=>f.addEventListener(e,t=>{t.preventDefault(),f.classList.remove("dragging")}));f.addEventListener("drop",e=>O(e.dataTransfer.files[0]));f.addEventListener("keydown",e=>{(e.key==="Enter"||e.key===" ")&&(e.preventDefault(),E.click())});function T(e){if(G!==e)review?.invalidate();G=e,document.getElementById("giftDesign").value=e,document.querySelectorAll(".design-card").forEach(t=>{const o=t.dataset.design===e;t.classList.toggle("active",o),t.setAttribute("aria-pressed",String(o))})}function ne(e){const t=new URL("open.html",location.href);return t.search=new URLSearchParams({demo:"1",design:e,lang:p,theme:g.dataset.theme}),t.href}document.querySelectorAll(".design-card").forEach(e=>e.onclick=()=>{T(e.dataset.design),H("magix-design",e.dataset.design)});document.getElementById("giftDesign").onchange=e=>T(e.target.value);async function N(){return{id:crypto.randomUUID(),title:document.getElementById("giftTitle").value.trim(),amount:document.getElementById("giftAmount").value.trim(),message:document.getElementById("giftMessage").value.trim(),design:G,lang:p,theme:g.dataset.theme,file:m?{name:m.name,type:m.type,blob:m}:null,audio:await x.value,createdAt:Date.now()}}
const previewButton = document.getElementById("selectedDesignDemo");
const previewReady = document.getElementById("previewReady");
async function openGiftPreview(button, ready) {
  if (x.busy) {
    u(n("finishVoice"));
    return;
  }
  const link = ready.querySelector("a");
  button.disabled = true;
  ready.hidden = true;
  link.removeAttribute("href");
  // Keep the sender's draft in place, even when opening a tab is blocked.
  let popup;
  try {
    popup = window.open("about:blank", "_blank");
    const loadingBody = popup?.document.body;
    if (loadingBody) {
      popup.document.title = n("loading");
      loadingBody.textContent = n("loading");
    }
    const gift = await N();
    await window.MagixDB.put(gift);
    const url = new URL("open.html", location.href);
    url.search = new URLSearchParams({id: gift.id, preview: "1"});
    if (!popup) {
      link.href = url.href;
      ready.hidden = false;
      link.focus({preventScroll: true});
    } else if (!popup.closed) {
      popup.location.replace(url.href);
    }
  } catch {
    popup?.close();
    u(n("saveError"));
  } finally {
    button.disabled = false;
  }
}

previewButton.onclick = () => openGiftPreview(previewButton, previewReady);


function $() {
  document.querySelector(".hero-actions a.secondary").href = ne("envelope-copper");
  const sky = getComputedStyle(g).getPropertyValue('--thauma-sky').trim();
  if (sky) document.querySelector('meta[name="theme-color"]').content = sky;
  const openInTab = p === "en"
    ? "Open preview in a new tab"
    : "Открыть предпросмотр в новой вкладке";
  previewReady.querySelector("a").textContent = openInTab;
}
async function I(){if(B){D=!0;return}B=!0;try{await Y(g.dataset.theme)}catch(e){console.warn("Preview rendering unavailable",e.message)}finally{B=!1,D&&(D=!1,I())}}
review = mountSenderReview({readGift:N, hasAudio:()=>x.hasAudio, recording:()=>x.busy});
document.getElementById("themeToggle").onclick = () => {
  review.invalidate();
  g.dataset.theme = g.dataset.theme === "dark" ? "light" : "dark";
  H("magix-theme", g.dataset.theme);
  $(); I();
};
document.getElementById("langToggle").onclick = () => {
  review.invalidate();
  Q(p === "ru" ? "en" : "ru"); j(); x.refresh(); U(); R(); $(); I();
};
function U() {
  const en = p === "en";
  document.querySelector(".hero-copy>p").textContent = en
    ? "Choose a design, add a greeting and send a link to the finished video and certificate."
    : "Выберите упаковку, добавьте поздравление и отправьте ссылку на готовое видео с сертификатом.";
  document.querySelector("#how .steps article:last-child h3").textContent = en ? "Approve your video" : "Утвердите видео";
  document.querySelector("#how .steps article:last-child p").textContent = en
    ? "Review the video and get a link for the recipient." : "Посмотрите ролик и получите ссылку для получателя.";
  document.querySelector("#create .section-head p").textContent = en
    ? "Upload your certificate and prepare the video. Review it before getting a link."
    : "Загрузите сертификат и подготовьте видео. Ссылку можно получить после просмотра.";
  review.refresh();
}
j(); U(); R();
T(b.includes(C("magix-design","envelope-gold")) ? C("magix-design","envelope-gold") : "envelope-gold");
$();
"requestIdleCallback" in window ? requestIdleCallback(I,{timeout:1000}) : setTimeout(I,50);
