import {makeScene, decodeCertificate} from './gift-scene.js?v=approved-video1';
import {designSeconds} from './gift-designs.js';
import {prepareSoundtrack, recordingLength} from './export-audio-preview.js?v=approved-video1';
import {drawExportPresentation, ease, fitRect, PRESENTATION_SECONDS} from './certificate-presentation.js?v=certificate-flight1';
import {createExportPainter} from './export-render.js?v=20260921-video2';
import {normalizeMp4Timeline} from './mp4-integrity.js?v=certificate-flight1';
import {verifyVideo, waitForMedia} from './export-integrity.js?v=certificate-flight1';

const width = 720, height = 1280;
const stage = {left:0, top:155, width, height:800};
const mark = new Path2D('M7 29C14 9 27 12 38 15C53 19 67 20 80 8C78 23 69 31 53 27L31 24C20 21 13 23 7 29ZM47 24L60 25C51 37 42 57 45 69C47 78 57 75 65 67C61 86 41 93 32 80C23 66 35 39 47 24Z');

function wrappedText(ctx, text, y, leading, limit) {
  const lines = [];
  let line = '';
  for (const word of String(text || '').split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > 620) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  lines.slice(0,limit).forEach((value, index) => ctx.fillText(value, width / 2, y + index * leading, 620));
}

function recorderType(withAudio) {
  const formats = withAudio
    ? ['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4;codecs=avc1,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm']
    : ['video/mp4;codecs=avc1.42E01F','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp8','video/webm'];
  return formats.find(type => MediaRecorder.isTypeSupported(type));
}

async function captureVideo({canvas, painter, soundtrack, duration, signal, onProgress}) {
  if (!canvas.captureStream || !window.MediaRecorder) throw new Error('Recording unavailable');
  const type = recorderType(!!soundtrack);
  if (!type) throw new Error('No recording format');
  let stream = canvas.captureStream(0), recorder, nextFrame, timer, onAbort;
  try {
    let track = stream.getVideoTracks()[0];
    const manual = typeof track?.requestFrame === 'function';
    if (!manual) {
      stream.getTracks().forEach(track => track.stop());
      stream = canvas.captureStream(30);
      track = stream.getVideoTracks()[0];
    }
    if (soundtrack) stream.addTrack(soundtrack.track);
    recorder = new MediaRecorder(stream, {mimeType:type, videoBitsPerSecond:5e6, ...(soundtrack && {audioBitsPerSecond:192000})});
    const chunks = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    let complete = false;
    const stopped = new Promise((resolve, reject) => {
      recorder.onstop = () => complete ? resolve() : reject(new Error('Recording stopped early'));
      recorder.onerror = () => reject(new Error('Recording failed'));
      onAbort = () => reject(new DOMException('Recording interrupted', 'AbortError'));
      signal.addEventListener('abort', onAbort, {once:true});
    });
    stopped.catch(() => {});
    signal.throwIfAborted();
    const started = type.includes('webm') ? Promise.resolve() : waitForMedia(recorder, 'start', signal);
    started.catch(() => {});
    const start = performance.now();
    if (type.includes('mp4') && duration <= 60) recorder.start();
    else recorder.start(1000);
    painter.paint(0);
    if (manual) track.requestFrame();
    soundtrack?.start();
    const capture = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Recording timeout')), duration*1000 + 15000);
      const tick = now => {
        try {
          signal.throwIfAborted();
          if (document.hidden || recorder.state !== 'recording') throw new Error('Recording hidden');
          const elapsed = Math.max(0, (now - start) / 1000);
          const painted = painter.paint(elapsed);
          if (painted && manual) track.requestFrame();
          onProgress(Math.floor(98 * Math.min(1, elapsed / duration)));
          if (elapsed >= duration) resolve();
          else nextFrame = requestAnimationFrame(tick);
        } catch (error) { reject(error); }
      };
      nextFrame = requestAnimationFrame(tick);
    });
    await Promise.race([Promise.all([started,capture]), stopped]);
    if (manual) {
      track.requestFrame();
      const iOS = /iP(?:hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      await new Promise(resolve => setTimeout(resolve, iOS ? 180 : 60));
    }
    signal.throwIfAborted();
    complete = true;
    const finish = waitForMedia(recorder, 'stop', signal);
    const actualDuration = Math.max(duration, (performance.now() - start) / 1000);
    recorder.stop();
    await Promise.all([finish,stopped]);
    return {blob:new Blob(chunks, {type:recorder.mimeType || type}), duration:actualDuration};
  } finally {
    clearTimeout(timer);
    cancelAnimationFrame(nextFrame);
    signal.removeEventListener('abort',onAbort);
    if (recorder) {
      recorder.onstop = recorder.onerror = recorder.ondataavailable = null;
      if (recorder.state !== 'inactive') recorder.stop();
    }
    stream.getTracks().forEach(track => track.stop());
  }
}

export async function renderGiftVideo({gift, canvas, signal = new AbortController().signal, onProgress = () => {}, audioContext, onTiming}) {
  const {design, theme, audio} = gift;
  const seconds = designSeconds[design];
  if (!seconds) throw new Error('Unknown gift design');
  let phase = 'audio', soundtrack, scene, painter, lastPercent = -1;
  const report = value => {
    if (value > lastPercent) { lastPercent = value; onProgress(value); }
  };
  const sceneCanvas = document.createElement('canvas');
  try {
    signal.throwIfAborted();
    report(0);
    soundtrack = await prepareSoundtrack(audio?.blob, !!audio?.blob, signal, audioContext);
    const audioSeconds = soundtrack?.duration || 0;
    phase = 'scene';
    const image = gift.certificateImage || await decodeCertificate(gift.file, signal);
    signal.throwIfAborted();
    // The scroll geometry prints its message into the paper texture. Its original
    // certificate and private message are presented together after the unroll.
    const scroll = design === 'scroll';
    const sceneGift = {...gift, certificateImage:image, ...(scroll && {message:' '})};
    scene = await makeScene(sceneCanvas, {design, theme, gift:sceneGift});
    signal.throwIfAborted();
    scene.renderer.setPixelRatio(1);
    scene.resize(width, stage.height);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const style = getComputedStyle(document.documentElement);
    const background = style.getPropertyValue('--thauma-sky').trim() || (theme === 'dark' ? '#0b191b' : '#e5f4ff');
    const ink = style.getPropertyValue('--text').trim() || (theme === 'dark' ? '#eef9f4' : '#15263c');
    const continuous = !!scene.continuousCertificate;
    const target = scroll && image && fitRect({left:36,top:203,width:648,height:704},image.width/image.height);
    const draw = (progress, elapsed) => {
      scene.render(progress, progress * seconds);
      ctx.fillStyle = background;
      ctx.fillRect(0,0,width,height);
      const handoff = (elapsed - seconds) / PRESENTATION_SECONDS;
      if (target) {
        const alpha = ease(handoff);
        ctx.save();
        ctx.globalAlpha = 1 - alpha;
        ctx.drawImage(scene.canvas,stage.left,stage.top,stage.width,stage.height);
        ctx.globalAlpha = alpha;
        ctx.drawImage(image,target.left,target.top,target.width,target.height);
        ctx.restore();
      } else drawExportPresentation(ctx,scene,stage,handoff);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '700 32px Arial'; ctx.fillText('Thauma',379,82);
      ctx.save(); ctx.translate(277,50); ctx.scale(36/88,36/96); ctx.fill(mark); ctx.restore();
      // The physical card is above the open packaging by this point in all
      // box models. The envelope has its own, earlier emergence.
      const alpha = scroll ? ease(handoff) : ease((progress - (continuous ? .48 : .75)) / .18);
      if (!alpha) return;
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.font = '28px Arial'; wrappedText(ctx,gift.title,992,34,2);
      ctx.font = '34px Georgia'; ctx.fillText(gift.amount || '',360,1080,620);
      ctx.font = '24px Arial'; wrappedText(ctx,gift.message,1130,32,4);
      ctx.restore();
    };
    painter = createExportPainter({canvas,draw,sceneSeconds:seconds,presentationSeconds:continuous ? 0 : PRESENTATION_SECONDS,
      onStill:() => { scene.dispose(); scene = null; sceneCanvas.width = sceneCanvas.height = 1; }});
    phase = 'recording';
    const plannedDuration = recordingLength(seconds, audioSeconds);
    let duration = plannedDuration, blob;
    if (continuous && (!soundtrack || soundtrack.buffer)) {
      const {encodeEnvelopeVideo} = await import('./encode-envelope-video.js?v=export-progress1');
      blob = await encodeEnvelopeVideo({canvas,painter,duration,audio:soundtrack?.buffer,signal,onProgress:report});
    }
    if (!blob) {
      draw(0,0);
      ({blob,duration} = await captureVideo({canvas,painter,soundtrack,duration,signal,onProgress:report}));
    }
    if (!blob.size) throw new Error('Empty recording');
    await soundtrack?.close(); soundtrack = null;
    painter.dispose(); painter = null;
    scene?.dispose(); scene = null;
    sceneCanvas.width = sceneCanvas.height = canvas.width = canvas.height = 1;
    phase = 'checking';
    report(99);
    const videoSeconds = Math.min(plannedDuration, seconds + PRESENTATION_SECONDS);
    let prepared = blob, verified;
    try {
      prepared = await normalizeMp4Timeline(blob, signal, {expectedDuration:duration,videoSeconds});
      verified = await verifyVideo(prepared,duration,signal,{audioSeconds,videoSeconds});
    } catch (error) {
      if (signal.aborted || error.name === 'AbortError') throw error;
      // Some recorders omit verifiable timing metadata. The original completed
      // recording stays available for preview and saving.
      prepared = blob;
      console.warn('Video timing could not be checked',error.code || error.name);
    }
    signal.throwIfAborted();
    onTiming?.({expectedDuration:duration,plannedDuration,minimumDuration:Math.max(audioSeconds,videoSeconds),actualDuration:verified?.duration,durationVerified:!!verified});
    const type = blob.type.split(';')[0];
    return new File([prepared],'thauma-' + design + '-opening.' + (type === 'video/mp4' ? 'mp4' : 'webm'),{type});
  } catch (error) {
    error.exportPhase = phase;
    throw error;
  } finally {
    await soundtrack?.close();
    painter?.dispose();
    scene?.dispose();
    sceneCanvas.width = sceneCanvas.height = canvas.width = canvas.height = 1;
  }
}

