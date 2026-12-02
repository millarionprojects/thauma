import {loadGift} from './gift-api.js?v=approved-video1';

const words = {
  ru: {
    title: 'Для вас подарок', open: 'Открыть подарок', certificate: 'Скачать сертификат',
    video: 'Скачать видео', loading: 'Загружаем подарок…', buffering: 'Загружаем видео…',
    unavailable: 'Не удалось загрузить подарок. Проверьте соединение и попробуйте снова.',
    playbackError: 'Не удалось воспроизвести видео. Можно повторить попытку или скачать файл.',
    missing: 'Ссылка неверна или срок её действия истёк.', retry: 'Попробовать снова',
  },
  en: {
    title: 'A gift for you', open: 'Open your gift', certificate: 'Download certificate',
    video: 'Download video', loading: 'Loading your gift…', buffering: 'Loading the video…',
    unavailable: 'The gift could not load. Check your connection and try again.',
    playbackError: 'The video could not play. Try again or download the file.',
    missing: 'This link is invalid or has expired.', retry: 'Try again',
  },
};

export function openApprovedGift() {
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  const cover = document.getElementById('approvedCover');
  const button = document.getElementById('approvedOpen');
  const video = document.getElementById('approvedVideo');
  const status = document.getElementById('approvedStatus');
  const certificate = document.getElementById('approvedCertificate');
  const download = document.getElementById('approvedDownload');
  let copy;
  let playAttempt = 0;

  function setLanguage(language) {
    const lang = language === 'en' ? 'en' : 'ru';
    copy = words[lang];
    document.documentElement.lang = lang;
    document.title = 'Thauma — ' + copy.title;
    document.getElementById('approvedHeading').textContent = copy.title;
    video.setAttribute('aria-label', copy.title);
    certificate.textContent = copy.certificate;
    download.textContent = copy.video;
    button.textContent = copy.open;
  }
  function interactiveGift() {
    const url = new URL(location.href);
    url.searchParams.delete('video');
    location.replace(url.href);
  }
  function playbackFailed() {
    video.hidden = true;
    cover.hidden = false;
    button.hidden = false;
    button.disabled = false;
    button.textContent = copy.retry;
    download.hidden = false;
    status.textContent = copy.playbackError;
  }
  function play() {
    const attempt = ++playAttempt;
    if (video.error) video.load();
    cover.hidden = true;
    video.hidden = false;
    button.hidden = true;
    status.textContent = copy.buffering;
    // Keep play() in the click handler so Safari can start unmuted inline playback.
    video.play().then(() => {
      if (attempt === playAttempt && document.activeElement === document.body) video.focus({preventScroll:true});
    }).catch(() => {
      if (attempt === playAttempt && !video.hidden) playbackFailed();
    });
  }
  video.addEventListener('error', playbackFailed);
  video.addEventListener('waiting', () => { if (!video.hidden && !video.paused) status.textContent = copy.buffering; });
  video.addEventListener('playing', () => {
    status.textContent = '';
    download.hidden = true;
  });
  video.addEventListener('pause', () => { if (!video.hidden && !video.error) status.textContent = ''; });

  async function load() {
    button.disabled = true;
    button.textContent = copy.open;
    status.textContent = copy.loading;
    try {
      const gift = await loadGift(id, {metadataOnly:true});
      if (!gift) {
        status.textContent = copy.missing;
        button.hidden = true;
        return;
      }
      if (!gift.video) {
        interactiveGift();
        return;
      }
      setLanguage(gift.lang);
      document.documentElement.dataset.theme = gift.theme === 'dark' ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue('--thauma-sky').trim();
      certificate.href = gift.file.url;
      certificate.download = gift.file.name;
      certificate.hidden = false;
      download.href = gift.video.url + '?download=1';
      download.download = gift.video.name;
      video.src = gift.video.url;
      button.onclick = play;
      button.disabled = false;
      status.textContent = '';
    } catch {
      status.textContent = copy.unavailable;
      button.textContent = copy.retry;
      button.disabled = false;
      button.onclick = load;
    }
  }
  setLanguage(params.get('lang') || navigator.language.split('-')[0]);
  if (/^[a-f0-9-]{36}$/i.test(id)) interactiveGift();
  else load();
}
