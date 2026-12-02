import {publicSharing, saveGift} from './gift-api.js?v=approved-video1';

const byId = id => document.getElementById(id);
const text = (ru, en) => document.documentElement.lang === 'en' ? en : ru;

export function mountSenderReview({readGift, hasAudio, recording}) {
  const form = byId('giftForm');
  const submit = form.querySelector('[type=submit]');
  const empty = document.querySelector('#resultPanel .result-empty');
  const panel = byId('senderReview');
  const video = byId('senderVideo');
  const progress = byId('senderProgress');
  const bar = byId('senderProgressBar');
  const approve = byId('approveVideo');
  const download = byId('downloadSenderVideo');
  const linkPanel = byId('approvedLink');
  const link = linkPanel.querySelector('.share-url');
  const status = byId('giftSendMessage');
  let version = 0;
  let renderController = null;
  let prepared = null;
  let objectUrl = null;

  function showPanel() {
    empty.hidden = true;
    panel.hidden = false;
    panel.scrollIntoView({block:'start', behavior:'instant'});
  }

  function setPercent(value) {
    if (bar.value !== value) {
      bar.value = value;
      byId('senderPercent').textContent = value + '%';
    }
    if (value === 99) byId('senderProgressLabel').textContent = text('Проверяем файл…', 'Checking the file…');
  }

  function invalidate() {
    version++;
    renderController?.abort();
    renderController = null;
    prepared = null;
    if (objectUrl) {
      video.pause();
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
    submit.disabled = false;
    approve.disabled = false;
    approve.textContent = text('Утвердить и получить ссылку', 'Approve and get link');
    empty.hidden = false;
    panel.hidden = progress.hidden = video.hidden = approve.hidden = download.hidden = linkPanel.hidden = true;
    byId('editGift').hidden = byId('shareSenderVideo').hidden = true;
    download.removeAttribute('href');
    link.removeAttribute('href');
    link.textContent = '';
    status.textContent = '';
    setPercent(0);
  }

  function refresh() {
    submit.querySelector('span').textContent = text('Подготовить видео', 'Prepare video');
    empty.querySelector('h3').textContent = text('Предпросмотр видео', 'Video preview');
    empty.querySelector('p').textContent = text('Здесь можно посмотреть ролик перед отправкой.', 'Watch your video here before sending it.');
    byId('giftLimits').textContent = text('Сертификат и исходное аудио — до 25 МБ каждый.', 'Certificate and source audio up to 25 MB each.');
    byId('editGift').textContent = text('Изменить подарок', 'Edit gift');
    byId('copyLink').textContent = text('Копировать ссылку', 'Copy link');
    byId('sendGiftLink').textContent = text('Отправить подарок', 'Share gift');
    byId('shareSenderVideo').textContent = text('Поделиться видеофайлом', 'Share video file');
    download.textContent = text('Скачать видео', 'Download video');
    approve.textContent = text('Утвердить и получить ссылку', 'Approve and get link');
  }

  async function prepare(event) {
    event.preventDefault();
    if (recording()) {
      showPanel();
      status.textContent = text('Завершите запись звука.', 'Finish recording your audio first.');
      return;
    }
    if (renderController) return;
    if (prepared) { showPanel(); return; }
    invalidate();
    const revision = version;
    const controller = new AbortController();
    renderController = controller;
    submit.disabled = true;
    showPanel();
    progress.hidden = false;
    byId('senderProgressLabel').textContent = text('Готовим видео…', 'Preparing video…');
    let audioContext;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (hasAudio() && Context) {
        audioContext = new Context();
        await audioContext.resume();
      }
      const gift = await readGift();
      if (!gift.file?.blob?.size || !gift.title || !gift.message) {
        progress.hidden = true;
        status.textContent = !gift.file?.blob?.size ? text('Сначала добавьте сертификат.', 'Attach a certificate first.')
          : text('Заполните название и поздравление.', 'Enter a title and greeting.');
        return;
      }
      const {renderGiftVideo} = await import('./render-gift-video.js?v=approved-video1');
      controller.signal.throwIfAborted();
      const file = await renderGiftVideo({gift, canvas:document.createElement('canvas'), audioContext, signal:controller.signal,
        onProgress:percent => { if (revision === version) setPercent(percent); }});
      if (revision !== version) return;
      objectUrl = URL.createObjectURL(file);
      prepared = {gift, file};
      video.src = download.href = objectUrl;
      video.hidden = download.hidden = byId('editGift').hidden = false;
      download.download = file.name;
      byId('shareSenderVideo').hidden = !navigator.canShare?.({files:[file]});
      approve.hidden = !publicSharing;
      byId('senderProgressLabel').textContent = text('Видео готово', 'Video ready');
      setPercent(100);
      status.textContent = publicSharing
        ? text('Посмотрите ролик и утвердите его для отправки.', 'Review your video, then approve it to get a link.')
        : text('Скачайте видео, чтобы отправить его.', 'Download the video to send it.');
    } catch (error) {
      if (revision !== version) return;
      progress.hidden = true;
      status.textContent = error.userMessage ||
        text('Не удалось подготовить видео. Оставьте страницу открытой и попробуйте ещё раз.', 'Could not prepare the video. Keep the page open and try again.');
    } finally {
      if (revision === version) {
        renderController = null;
        submit.disabled = false;
      }
      if (audioContext && audioContext.state !== 'closed') await audioContext.close().catch(()=>{});
    }
  }

  approve.onclick = async () => {
    if (!prepared || approve.disabled || !linkPanel.hidden) return;
    const revision = version;
    const {gift, file} = prepared;
    approve.disabled = true;
    status.textContent = text('Загружаем утверждённое видео и сертификат…', 'Uploading the approved video and certificate…');
    try {
      const saved = await saveGift({...gift, audio:null, video:{name:file.name, type:file.type, blob:file}});
      if (revision !== version) return;
      const url = new URL('open.html', location.href);
      url.search = new URLSearchParams({id:saved.id, video:'1'});
      link.href = link.textContent = url.href;
      linkPanel.querySelector('.gift-expiry').textContent = text('Доступен до ', 'Available until ') +
        new Date(saved.expiresAt).toLocaleDateString(document.documentElement.lang);
      linkPanel.hidden = false;
      approve.hidden = true;
      status.textContent = text('Ссылка готова. Получатель увидит это видео.', 'Your link is ready. The recipient will see this video.');
      linkPanel.scrollIntoView({block:'nearest'});
    } catch (error) {
      if (revision !== version) return;
      approve.textContent = text('Повторить отправку', 'Retry upload');
      approve.disabled = false;
      status.textContent = (error.userMessage || text('Не удалось получить ссылку.', 'Could not get a link.')) + ' ' +
        text('Готовое видео сохранено на этой странице.', 'Your video is ready on this page.');
    }
  };
  byId('editGift').onclick = () => {
    byId('giftTitle').focus({preventScroll:true});
    byId('createStart').scrollIntoView({block:'start'});
  };
  byId('copyLink').onclick = async () => {
    if (linkPanel.hidden) return;
    try { await navigator.clipboard.writeText(link.href); status.textContent = text('Ссылка скопирована.', 'Link copied.'); }
    catch { const range = document.createRange(); range.selectNodeContents(link);
      const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
      status.textContent = text('Скопируйте выделенную ссылку.', 'Copy the selected link.'); }
  };
  byId('sendGiftLink').onclick = async () => {
    if (linkPanel.hidden) return;
    if (!navigator.share) { byId('copyLink').click(); return; }
    try { await navigator.share({url:link.href}); }
    catch (error) { if (error.name !== 'AbortError') status.textContent = text('Скопируйте ссылку для отправки.', 'Copy the link to send it.'); }
  };
  byId('shareSenderVideo').onclick = async () => {
    if (!prepared) return;
    try { await navigator.share({files:[prepared.file]}); }
    catch (error) { if (error.name !== 'AbortError') status.textContent = text('Скачайте видео и отправьте файл.', 'Download the video and send the file.'); }
  };
  form.onsubmit = prepare;
  for (const id of ['giftTitle','giftAmount','giftMessage']) byId(id).addEventListener('input', invalidate);
  window.addEventListener('pagehide', () => { if (renderController) invalidate(); });
  return {invalidate, refresh};
}
