// Keep the original engine intact; magnified rotating photo crops distort its parts.
const engine = 'assets/people/babbage-engine-repaired.webp';
export function machineArtwork(id = 'engine') {
  return `<svg viewBox="0 0 480 430" aria-hidden="true" class="reference-machine">
    <image href="${engine}" x="8" y="-110" width="464" height="657"/>
  </svg>`;
}
