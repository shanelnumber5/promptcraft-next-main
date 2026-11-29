// Brass toothed wheels sit over the engine's front axle. Their centers remain
// fixed while the wheel groups turn, so the artwork itself never wobbles.
let engineSerial = 0;
export function renderBabbageEngine() {
  const gradient = 'waiting-brass-' + ++engineSerial;
  const teeth = Array.from(
    { length: 18 },
    (_, i) => `<rect x="-3" y="-25" width="6" height="9" rx="1" transform="rotate(${i * 20})"/>`,
  ).join('');
  const wheel = (x, y, r, reverse = false) =>
    `<g transform="translate(${x} ${y}) scale(${(r / 25) * 0.62} ${r / 25})"><g class="engine-gear${reverse ? ' engine-gear--reverse' : ''}" fill="url(#${gradient})" stroke="#80501d" stroke-width="1">${teeth}<circle r="20" fill="none" stroke="url(#${gradient})" stroke-width="7"/>${[0, 60, 120].map((angle) => `<path d="M-17 0H17" transform="rotate(${angle})" stroke="url(#${gradient})" stroke-width="4"/>`).join('')}<circle r="5"/></g></g>`;
  return `<div class="babbage-engine babbage-engine--production" aria-hidden="true"><svg viewBox="0 0 480 430"><defs><linearGradient id="${gradient}" x2="1" y2="1"><stop stop-color="#725020"/><stop offset=".28" stop-color="#f3d283"/><stop offset=".55" stop-color="#b78030"/><stop offset=".8" stop-color="#f5db9c"/><stop offset="1" stop-color="#785024"/></linearGradient></defs><image href="assets/people/babbage-engine-repaired.webp" x="8" y="-110" width="464" height="657"/>${wheel(92, 314, 24)}${wheel(127, 323, 27, true)}${wheel(172, 333, 25)}${wheel(205, 341, 25, true)}${wheel(249, 351, 19)}</svg></div>`;
}
