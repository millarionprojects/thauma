// Load the opener through a small independent script so module failures cannot
// leave a permanently disabled "Preparing your gift" screen.
(function () {
  var approved = document.documentElement.hasAttribute('data-approved-video');
  var stage = document.getElementById('giftStage'), panel = null;
  function unavailable() {
    if (panel || stage.dataset.state !== 'loading') return;
    var en = (new URLSearchParams(location.search).get('lang') || (approved ? navigator.language.split('-')[0] : document.documentElement.lang)) === 'en';
    if (approved) {
      document.getElementById('approvedStatus').textContent = en ? 'The gift could not load. Please try again.' : 'Не удалось загрузить подарок. Попробуйте ещё раз.';
      var open = document.getElementById('approvedOpen');
      open.disabled = false;
      open.textContent = en ? 'Try again' : 'Попробовать снова';
      open.onclick = function () { location.reload(); };
      return;
    }
    var status = document.getElementById('sceneLoading');
    status.textContent = en ? 'The opening could not load. Please try again.' : 'Не удалось загрузить открытие. Попробуйте ещё раз.';
    panel = document.createElement('aside');
    panel.className = 'local-gift-sharing';
    panel.setAttribute('role', 'alert');
    var message = document.createElement('p');
    message.textContent = status.textContent;
    var retry = document.createElement('button');
    retry.type = 'button'; retry.className = 'action primary';
    retry.textContent = en ? 'Try again' : 'Попробовать снова';
    retry.onclick = function () { location.reload(); };
    var back = document.createElement('a');
    back.className = 'action secondary'; back.href = 'index.html';
    back.textContent = en ? 'Back to Thauma' : 'Вернуться в Thauma';
    panel.append(message, retry, back); stage.before(panel);
  }
  var timer = setTimeout(unavailable, 15000);
  var opener = approved ? import('./approved-player.js?v=approved-video1') : import('./open-continuous-review.js?v=approved-video1');
  opener.then(function (module) {
    clearTimeout(timer);
    if (panel) { panel.remove(); panel = null; }
    if (approved) module.openApprovedGift();
  }).catch(function () {
    clearTimeout(timer); unavailable();
  });
})();
