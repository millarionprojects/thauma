import {withDeadline} from './loading-deadline.js?v=20261002-loading1';
import { API_BASE } from './sharing-config.js?v=20261002-loading1';

const root = API_BASE.trim().replace(/\/$/, '');
export const publicSharing = Boolean(root);
const remoteId = /^[a-f0-9]{64}$/;
const localId = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const MAX_FILE = 25 * 1024 * 1024;
const MAX_TOTAL = 30 * 1024 * 1024;
const MAX_VIDEO = 40 * 1024 * 1024;
const MAX_APPROVED_TOTAL = 50 * 1024 * 1024;
const publicationKeys = new WeakMap();

function endpoint(path) {
  const url = new URL(root);
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))) {
    throw new Error('Invalid gift service configuration');
  }
  return root + path;
}


async function request(path, options, consume, milliseconds, parentSignal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (parentSignal?.aborted) abort();
  else parentSignal?.addEventListener('abort', abort, {once:true});
  
  try {
    return await withDeadline((async () => {
      const response = await fetch(endpoint(path), {...options, signal:controller.signal});
      return consume(response);
    })(), milliseconds, {onTimeout:abort});
  } finally {
    parentSignal?.removeEventListener('abort', abort);
  }
}

async function attachment(id, key, metadata, signal) {
  return request('/api/gifts/' + id + '/' + key, {
    credentials:'omit', cache:'no-store'
  }, async response => {
    if (!response.ok) throw new Error('Gift attachment unavailable');
    const blob = await response.blob();
    if (blob.size !== metadata.size) throw new Error('Incomplete gift attachment');
    return blob;
  }, 45000, signal);
}

export async function loadGiftAudio(gift, signal) {
  if (!gift.audio || gift.audio.blob) return gift.audio?.blob || null;
  if (!remoteId.test(gift.id)) throw new Error('Invalid gift ID');
  gift.audio.blob = await attachment(gift.id, 'audio', gift.audio, signal);
  return gift.audio.blob;
}

function fail(code) {
  const en = document.documentElement.lang === 'en';
  const messages = {
    certificate_required: ['Сначала добавьте сертификат.', 'Attach a certificate first.'],
    too_large: ['Каждый файл должен быть до 25 МБ, сертификат и аудио вместе — до 30 МБ.', 'Each file must be up to 25 MB; certificate and audio together up to 30 MB.'],
    approved_too_large: ['Для отправки сертификат должен быть до 25 МБ, видео до 40 МБ, оба файла вместе до 50 МБ.', 'Use a certificate up to 25 MB and a video up to 40 MB, up to 50 MB together.'],
    invalid_video: ['Не удалось прочитать видео. Подготовьте ролик ещё раз.', 'The video could not be read. Prepare it again.'],
    approval_expired: ['Срок ссылки истёк. Утвердите отправку ещё раз для получения новой ссылки.', 'This link has expired. Approve sending again to get a new link.'],
    rate_limited: ['Слишком много попыток. Подождите минуту и попробуйте снова.', 'Too many attempts. Wait a minute and try again.'],
    invalid_file: ['Не удалось прочитать файл. Выберите PDF, JPG, PNG или WEBP; для аудио — MP3, M4A, WAV, OGG, WEBM или AAC.', 'Could not read the file. Use PDF, JPG, PNG or WEBP; for audio use MP3, M4A, WAV, OGG, WEBM or AAC.'],
    invalid_metadata: ['Проверьте название и поздравление.', 'Check the title and greeting.'],
    network: ['Не удалось отправить подарок. Проверьте подключение к интернету и попробуйте снова.', 'Could not send the gift. Check your internet connection and try again.'],
    timeout: ['Сервис отправки не ответил вовремя. Ссылка на подарок не получена.', 'The gift service did not respond in time. No gift link was received.'],
    unavailable: ['Сервис отправки временно недоступен. Попробуйте чуть позже.', 'The gift service is temporarily unavailable. Try again later.'],
    invalid_response: ['Сервис отправки вернул неожиданный ответ. Ссылка на подарок не получена.', 'The gift service returned an unexpected response. No gift link was received.']
  };
  const reason = typeof code === 'string' && Object.hasOwn(messages, code) ? code : 'unavailable';
  const error = new Error(messages[reason][en ? 1 : 0]);
  error.code = reason;
  error.userMessage = error.message;
  return error;
}

export async function checkSharing() {
  if (!publicSharing) return false;
  try {
    const config = await request('/api/config', {
      credentials:'omit', cache:'no-store'
    }, response => response.ok ? response.json() : null, 7000);
    return config?.publicSharing === true && config.audioSharing === true;
  } catch {
    return false;
  }
}

export async function saveGift(gift) {
  if (!publicSharing) {
    if (gift.video) throw fail('unavailable');
    await window.MagixDB.put(gift);
    return { id: gift.id, local: true };
  }
  // The config probe is advisory. Let the upload report its own availability.
  if (!gift.file?.blob?.size) throw fail('certificate_required');
  const {file, audio, video} = gift;
  const parts = video ? [['file', file], ['video', video]] : [['file', file], ['audio', audio]];
  if (video && !video.blob?.size) throw fail('invalid_video');
  const extraBytes = video?.blob?.size || audio?.blob?.size || 0;
  if (file.blob.size > MAX_FILE || extraBytes > (video ? MAX_VIDEO : MAX_FILE) ||
      file.blob.size + extraBytes > (video ? MAX_APPROVED_TOTAL : MAX_TOTAL)) {
    throw fail(video ? 'approved_too_large' : 'too_large');
  }
  if (!video && audio && !audio.blob?.size) throw fail('invalid_file');
  const { title, amount, message, design, lang, theme } = gift;
  const body = new FormData();
  body.set('metadata', JSON.stringify({ title, amount, message, design, lang, theme }));
  if (video) {
    if (!publicationKeys.has(video.blob)) publicationKeys.set(video.blob, crypto.randomUUID());
    body.set('publicationKey', publicationKeys.get(video.blob));
  }
  for (const [key, item] of parts) {
    if (item) {
      let blob = item.blob;
      if (key === 'audio' && (!blob.type || blob.type === 'application/octet-stream')) {
        const extension = item.name?.split('.').pop().toLowerCase();
        const mime = { mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', webm: 'audio/webm', aac: 'audio/aac' }[extension];
        if (mime) blob = new Blob([blob], { type: mime });
      }
      body.set(key, blob, item.name);
    }
  }
  try {
    const saved = await request('/api/gifts', {
      method:'POST', body, credentials:'omit'
    }, async response => {
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        if (video && response.status === 413) throw fail('approved_too_large');
        if (video && payload?.error === 'approval_expired') publicationKeys.delete(video.blob);
        throw fail(payload?.error);
      }
      return response.json().catch(() => { throw fail('invalid_response'); });
    }, video ? 300000 : 120000);
    if (!remoteId.test(saved?.id) || !Number.isFinite(saved.expiresAt) || (video && saved.videoReady !== true)) throw fail('invalid_response');
    return { id: saved.id, local: false, expiresAt: saved.expiresAt };
  } catch (error) {
    if (error?.userMessage) throw error;
    throw fail(error?.code === 'LOADING_TIMEOUT' ? 'timeout' : 'network');
  }
}

async function loadPhase(stage, work) {
  try { return await work; }
  catch (cause) {
    const error = new Error(cause?.message || 'Gift unavailable', {cause});
    error.stage = stage;
    throw error;
  }
}

export async function loadGift(id, {deferAudio = false, metadataOnly = false, signal, onProgress, onMetadata} = {}) {
  if (!id) return null;
  if (localId.test(id)) {
    const gift = await window.MagixDB.get(id);
    if (gift) onMetadata?.(gift);
    return gift;
  }
  if (!remoteId.test(id)) return null;
  if (!publicSharing) throw new Error('Gift sharing is not configured');
  onProgress?.('metadata');
  const gift = await loadPhase('metadata', request('/api/gifts/' + id, {
    credentials:'omit', cache:'no-store'
  }, async response => {
    if (response.status === 404 || response.status === 410) return null;
    if (!response.ok) throw new Error('Gift unavailable');
    return response.json();
  }, 15000, signal));
  if (!gift) return null;
  if (gift.id !== id) throw new Error('Invalid gift response');
  // These URLs are constructed locally; metadata cannot redirect downloads.
  for (const key of ['file', 'audio', 'video']) {
    if (gift[key]) gift[key].url = endpoint('/api/gifts/' + id + '/' + key);
  }
  onMetadata?.(gift);
  if (gift.video || metadataOnly) return gift;
  onProgress?.('certificate');
  await Promise.all(['file', 'audio'].map(async key => {
    if (!gift[key] || (key === 'audio' && deferAudio)) return;
    gift[key].blob = await loadPhase(key === 'file' ? 'certificate' : 'audio', attachment(id, key, gift[key], signal));
  }));
  return gift;
}
