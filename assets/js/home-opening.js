(() => {
  const dialog = document.querySelector('.opening-dialog');
  const intro = dialog.querySelector('plasmon-intro');
  const play = document.getElementById('play-opening');
  const name = document.getElementById('intro-name');
  if (typeof intro.start !== 'function' || typeof dialog.showModal !== 'function') return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const seenKey = 'plasmon-opening-seen';
  let returnFocus = name;

  function playOpening(focusAfter) {
    if (motion.matches || dialog.open) return;
    returnFocus = focusAfter;
    dialog.showModal();
    try {
      intro.start();
    } catch (error) {
      intro.dismiss();
      dialog.close();
      throw error;
    }
    try { sessionStorage.setItem(seenKey, '1'); } catch {}
  }

  function syncControl() {
    play.hidden = motion.matches;
  }
  syncControl();
  motion.addEventListener('change', syncControl);
  play.addEventListener('click', () => playOpening(play));
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    intro.skip();
  });
  intro.addEventListener('plasmon-intro-end', () => {
    dialog.close();
    (motion.matches ? name : returnFocus).focus({preventScroll:true});
  });
  window.addEventListener('pagehide', () => intro.dismiss());

  let seen = false;
  try { seen = sessionStorage.getItem(seenKey) === '1'; } catch {}
  if (!seen && !location.hash && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    playOpening(name);
  }
})();
