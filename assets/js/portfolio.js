'use strict';
const theme = document.querySelector('.theme-button');
if (theme) {
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  function setTheme(choice) {
    if (choice === 'light' || choice === 'dark') root.dataset.theme = choice;
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : system.matches;
    theme.textContent = dark ? 'Light mode' : 'Dark mode';
  }
  try { setTheme(localStorage.getItem('portfolio-theme')); } catch { setTheme(null); }
  theme.hidden = false;
  theme.addEventListener('click', () => {
    const choice = theme.textContent === 'Dark mode' ? 'dark' : 'light';
    setTheme(choice);
    try { localStorage.setItem('portfolio-theme', choice); } catch {}
  });
  system.addEventListener('change', () => setTheme(root.dataset.theme));
}
document.querySelectorAll('[data-viewer]').forEach(viewer => {
  const controls = viewer.querySelector('.frame-controls');
  const choices = Array.from(controls.querySelectorAll('button'));
  const frames = Array.from(viewer.querySelectorAll('[data-frame]'));
  controls.hidden = false;
  choices.forEach((button, index) => button.addEventListener('click', () => {
    choices.forEach((option, i) => option.setAttribute('aria-pressed', String(i === index)));
    frames.forEach((frame, i) => { frame.hidden = i !== index; });
    viewer.querySelector('[role=status]').textContent = frames[index].querySelector('.frame-caption').textContent;
  }));
});
const filters = document.querySelector('[data-filters]');
if (filters) {
  const search = document.querySelector('#search-works');
  const topic = document.querySelector('#filter-topic');
  const year = document.querySelector('#filter-year');
  const kind = document.querySelector('#filter-kind');
  const clear = document.querySelector('#clear-filters');
  const params = new URLSearchParams(location.search);
  const fields = { q: search, topic, year, kind };
  Object.entries(fields).forEach(([name, field]) => {field.value = params.get(name) || '';});
  const normalize = text => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const entries = Array.from(document.querySelectorAll('#all-works .paper-row'), row => ({
    row, text: normalize(row.textContent + ' ' + row.dataset.authors)
  }));
  function filter(updateURL) {
    const words = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    let count = 0;
    entries.forEach(({row, text}) => {
      const data = row.dataset;
      row.hidden = (topic.value && data.topic !== topic.value) ||
        (year.value && data.year !== year.value) || (kind.value && data.kind !== kind.value) ||
        !words.every(word => text.includes(word));
      if (!row.hidden) count++;
    });
    document.querySelector('#result-count').textContent = count ? count + (count === 1 ? ' work' : ' works') : 'No matching works';
    clear.hidden = !Object.values(fields).some(field => field.value);
    if (updateURL) {
      const url = new URL(location.href);
      Object.entries(fields).forEach(([name, field]) => field.value ? url.searchParams.set(name, field.value) : url.searchParams.delete(name));
      history.replaceState(null, '', url);
    }
  }
  filters.hidden = false;
  filter(false);
  filters.addEventListener('input', () => filter(true));
  clear.addEventListener('click', () => {
    Object.values(fields).forEach(field => {field.value='';});
    filter(true); search.focus();
  });
}
document.querySelectorAll('[data-topic-browser]').forEach(browser => {
  const buttons = [...browser.querySelectorAll('.preview-toggle')];
  if (!buttons.length) return;
  const wide = matchMedia('(min-width: 900px)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let pending;
  let rotation;
  function stopRotation() {
    clearTimeout(pending);
    clearInterval(rotation);
  }
  window.addEventListener('blur', stopRotation);
  document.addEventListener('visibilitychange', stopRotation);
  reducedMotion.addEventListener('change', stopRotation);
  function select(selected) {
    for (const button of buttons) {
      const open = button === selected;
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open && !wide.matches ? 'Hide preview' : 'Preview';
      document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
    }
  }
  for (const button of buttons) {
    const choice = button.closest('.topic-choice');
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    const papers = [...panel.querySelectorAll('.preview-paper')];
    const stops = [...panel.querySelectorAll('.paper-stops button')];
    const number = panel.querySelector('[data-paper-number]');
    let current = 0;

    function showPaper(index) {
      if (index === current) return;
      papers[current].hidden = true;
      stops[current].setAttribute('aria-pressed', 'false');
      current = index;
      papers[current].hidden = false;
      stops[current].setAttribute('aria-pressed', 'true');
      number.textContent = String(current + 1);
    }
    stops.forEach((stop, index) => {
      stop.addEventListener('pointerenter', event => {
        if (hover.matches && event.pointerType !== 'touch') showPaper(index);
      });
      stop.addEventListener('click', () => showPaper(index));
    });

    button.hidden = false;
    choice.addEventListener('pointerenter', event => {
      if (!wide.matches || !hover.matches || event.pointerType === 'touch') return;
      stopRotation();
      pending = setTimeout(() => {
        select(button);
        if (papers.length > 1 && !reducedMotion.matches) {
          rotation = setInterval(() => showPaper((current + 1) % papers.length), 3500);
        }
      }, 100);
    });
    choice.addEventListener('pointerleave', stopRotation);
    choice.addEventListener('focusin', () => {
      stopRotation();
      if (wide.matches) select(button);
    });
    panel.addEventListener('focusin', stopRotation);
    button.addEventListener('click', () => {
      stopRotation();
      select(!wide.matches && button.getAttribute('aria-expanded') === 'true' ? null : button);
    });
  }
  browser.style.setProperty('--topic-count', buttons.length);
  browser.classList.add('topic-browser-ready');
  function setLayout() {
    stopRotation();
    select(wide.matches ? buttons[0] : null);
  }
  setLayout();
  wide.addEventListener('change', setLayout);
});

const figureLinks = document.querySelectorAll('a.zoom, a.panel-enlarge');
if (figureLinks.length && typeof HTMLDialogElement !== 'undefined') {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Enlarged figure');
  const tools = document.createElement('div');
  tools.className = 'figure-tools';
  const zoom = document.createElement('button');
  const close = document.createElement('button');
  for (const button of [zoom, close]) {
    button.type = 'button';
    button.className = 'button';
    tools.append(button);
  }
  close.textContent = 'Close';
  const viewport = document.createElement('div');
  viewport.className = 'figure-viewport';
  viewport.tabIndex = 0;
  viewport.setAttribute('role', 'region');
  viewport.setAttribute('aria-label', 'Figure detail. Use the arrow keys to pan when zoomed.');
  const image = document.createElement('img');
  const caption = document.createElement('p');
  viewport.append(image);
  dialog.append(tools, viewport, caption);
  document.body.append(dialog);
  function fit() {
    viewport.classList.remove('is-zoomed');
    zoom.textContent = 'Zoom 2×';
    zoom.setAttribute('aria-pressed', 'false');
    viewport.scrollTo(0, 0);
  }
  zoom.addEventListener('click', () => {
    if (viewport.classList.contains('is-zoomed')) return fit();
    if (!image.naturalWidth) return;
    const width = Math.min(image.clientWidth, image.clientHeight * image.naturalWidth / image.naturalHeight);
    viewport.style.setProperty('--zoom-width', (2 * width) + 'px');
    viewport.classList.add('is-zoomed');
    zoom.textContent = 'Fit figure';
    zoom.setAttribute('aria-pressed', 'true');
    viewport.scrollTo((viewport.scrollWidth - viewport.clientWidth) / 2, (viewport.scrollHeight - viewport.clientHeight) / 2);
    viewport.focus({preventScroll:true});
  });
  for (const link of figureLinks) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      fit();
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      caption.textContent = link.dataset.caption || link.closest('figure').querySelector('figcaption').textContent;
      dialog.showModal();
    });
  }
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

// Match the lens to the visible bitmap, including any margins from object-fit: contain.
const canMagnify = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
document.querySelectorAll('.paper-story a.zoom, .paper-story a.panel-enlarge').forEach(link => {
  const image = link.querySelector('img');
  const lens = document.createElement('i');
  lens.className = 'figure-lens';
  lens.setAttribute('aria-hidden', 'true');
  lens.hidden = true;
  link.append(lens);
  let pointer;
  function hideLens() { lens.hidden = true; }
  link.addEventListener('pointerleave', () => { pointer = null; hideLens(); });
  link.addEventListener('click', hideLens);
  canMagnify.addEventListener('change', hideLens);
  function positionLens(event) {
    if (!canMagnify.matches || event.pointerType !== 'mouse') return;
    pointer = event;
    if (!image.naturalWidth) return;
    const box = image.getBoundingClientRect();
    const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
    const width = scale * image.naturalWidth;
    const height = scale * image.naturalHeight;
    const x = event.clientX - box.left - (box.width - width) / 2;
    const y = event.clientY - box.top - (box.height - height) / 2;
    if (x < 0 || x > width || y < 0 || y > height) return hideLens();
    const area = link.getBoundingClientRect();
    const diameter = Math.min(164, area.width, area.height);
    const radius = diameter / 2;
    lens.style.width = lens.style.height = diameter + 'px';
    lens.style.left = Math.max(0, Math.min(area.width - diameter, event.clientX - area.left - radius)) + 'px';
    lens.style.top = Math.max(0, Math.min(area.height - diameter, event.clientY - area.top - radius)) + 'px';
    if (!lens.style.backgroundImage) lens.style.backgroundImage = 'url("' + link.href + '")';
    lens.style.backgroundSize = (width * 2.5) + 'px ' + (height * 2.5) + 'px';
    lens.style.backgroundPosition = (radius - x * 2.5) + 'px ' + (radius - y * 2.5) + 'px';
    lens.hidden = false;
  }
  link.addEventListener('pointerenter', positionLens);
  link.addEventListener('pointermove', positionLens);
  image.addEventListener('load', () => {
    if (pointer && link.matches(':hover')) positionLens(pointer);
  });
});

document.querySelectorAll('[data-film]').forEach(figure => {
  const player = figure.querySelector('video');
  const play = figure.querySelector('.film-play');
  const chapters = figure.querySelector('.film-chapters');
  if (!player.canPlayType('video/mp4')) return;
  player.controls = false;
  play.hidden = false;
  function start(time) {
    play.hidden = true;
    player.controls = true;
    if (time || player.currentTime) player.currentTime = time;
    player.play().catch(() => { player.controls = true; });
    player.focus({ preventScroll: true });
  }
  play.addEventListener('click', () => start(0));
  const cues = [...figure.querySelectorAll('[data-at]')];
  const buttons = [...figure.querySelectorAll('[data-time]')];
  if (chapters) chapters.hidden = false;
  buttons.forEach(button => button.addEventListener('click', () => start(Number(button.dataset.time))));
  player.addEventListener('timeupdate', () => {
    const t = player.currentTime;
    cues.forEach((cue, i) => {
      cue.hidden = t < Number(cue.dataset.at) || (i + 1 < cues.length && t >= Number(cues[i+1].dataset.at));
    });
    buttons.forEach((button, i) => {
      const active = t >= Number(button.dataset.time) &&
        (i + 1 === buttons.length || t < Number(buttons[i+1].dataset.time));
      if (active) button.setAttribute('aria-current', 'time');
      else button.removeAttribute('aria-current');
    });
  });
});
