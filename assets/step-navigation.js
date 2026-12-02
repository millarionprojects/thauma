const steps = document.querySelectorAll('#how .steps article');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function moveTo(target, block = 'start') {
  if (!target) return;
  if (target.tabIndex < 0) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

function showGiftLink() {
  const copyLink = document.getElementById('copyLink');
  if (copyLink && !copyLink.closest('[hidden]')) {
    moveTo(copyLink, 'center');
    return;
  }

  moveTo(document.getElementById('createStart'));
  const toast = document.getElementById('toast');
  toast.textContent = document.documentElement.lang === 'en'
    ? 'Prepare and approve the video to get its link.'
    : 'Подготовьте и утвердите видео, чтобы получить ссылку.';
  toast.classList.add('show');
  clearTimeout(window.__toast);
  window.__toast = setTimeout(() => toast.classList.remove('show'), 4500);
}

const actions = [
  () => moveTo(document.getElementById('dropZone')),
  () => moveTo(document.getElementById('designs')),
  showGiftLink,
];

steps.forEach((step, index) => {
  const activate = actions[index];
  step.tabIndex = 0;
  step.setAttribute('role', 'link');
  step.addEventListener('click', activate);
  step.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  });
});
