# Graphene plasmon opening

Open `preview.html` directly in a browser for the portable, single-file preview. Open `index.html` while editing to use the adjacent `plasmon-intro.js` and `final-map.png` directly. Both versions start automatically and reveal Suheng Xu’s introduction at the end. Replay starts a new eight-second run.

## Homepage integration

Load the classic script and place the custom element beside the homepage content. Its styles live in a shadow root. The overlay fades to transparency over the actual page beneath it. The website controls when to start it.

```html
<plasmon-intro hidden></plasmon-intro>
<script src="/plasmon-intro/plasmon-intro.js"></script>
<script>
  const opening = document.querySelector('plasmon-intro');
  opening.addEventListener('plasmon-intro-end', (event) => {
    // The overlay is already hidden. Restore homepage interaction and focus here.
    console.log(event.detail.reason, event.detail.elapsedMs);
  });
  opening.start();
</script>
```

- `start()` begins a run. A second call during playback keeps the current run.
- `skip()`, the Skip intro button, and Escape close it immediately.
- `dismiss()` closes it from the host. The end event fires once per run and reports `complete`, `skipped`, `dismissed`, `reduced-motion`, or `removed`.
- Put `final-map.png` in the homepage for the reduced-motion presentation. When reduced motion is enabled, `start()` emits the end event immediately. Changing that preference during playback also closes the overlay.
- The working host example in `index.html` makes the page behind the overlay inert, locks background scrolling, restores interaction, and directs focus to the introduction.

## Editing the figure

The canvas renderer uses dimensionless illustrative position and delay. The same function, `field(r, delay)`, sets the signed color of the radial wave on the graphene, the sampled scan strip, and every pixel of the spacetime map. Along the rightward scan line the radius equals the position. The strip moves to its matching delay row, and the neighboring rows accumulate above and below it. Positive delay increases upward.

In `plasmon-intro.js`, edit `field` for the wavepacket, `geometry` for desktop and phone layouts, and `drawScene` and `map` for choreography. The timeline covers selection (0–1.5 s), launch (1.5–4 s), sampling (4–6.5 s), and the completed map with feedback (6.5–8 s). The homepage fade begins at 7.56 s.

After a field or palette change, open the editing preview and export the matching PNG from its browser console.

```js
const link = document.createElement('a');
link.href = customElements.get('plasmon-intro').finalMap();
link.download = 'final-map.png';
link.click();
```

To refresh the portable preview, run the following from this directory.

```sh
python3 - <<'PY'
from base64 import b64encode
from pathlib import Path
page = Path('index.html').read_text()
code = Path('plasmon-intro.js').read_text()
still = b64encode(Path('final-map.png').read_bytes()).decode('ascii')
page = page.replace('<script src="plasmon-intro.js"></script>', '<script>' + code + '</script>')
page = page.replace('src="final-map.png"', 'src="data:image/png;base64,' + still + '"')
Path('preview.html').write_text(page)
PY
```
