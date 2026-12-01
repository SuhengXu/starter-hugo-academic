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
const figureLink = document.querySelector('a.zoom');
if (figureLink && typeof HTMLDialogElement !== 'undefined') {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Enlarged paper figure');
  const close = document.createElement('button');
  close.type = 'button'; close.className = 'button'; close.textContent = 'Close';
  const image = document.createElement('img');
  image.alt = figureLink.querySelector('img').alt;
  const caption = document.createElement('p');
  caption.textContent = figureLink.closest('figure').querySelector('figcaption').textContent;
  dialog.append(close,image,caption); document.body.append(dialog);
  figureLink.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); image.src = figureLink.href; dialog.showModal();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if(event.target===dialog) dialog.close(); });
}
