// Decorative cutaway inspired by the museum demonstration. The gears are drawn
// around fixed hubs, so rotating them never warps the photograph or its chassis.
let engineSerial = 0;
export function renderBabbageEngine() {
  const id = 'waiting-engine-' + ++engineSerial;
  const brass = `url(#${id}-brass)`;
  const steel = `url(#${id}-steel)`;
  const gearPath =
    Array.from({ length: 24 * 4 }, (_, index) => {
      const radius = index % 4 === 0 || index % 4 === 3 ? 25 : 30;
      const angle = (index / 96) * Math.PI * 2;
      return `${index ? 'L' : 'M'}${(Math.cos(angle) * radius).toFixed(3)},${(Math.sin(angle) * radius).toFixed(3)}`;
    }).join(' ') + 'Z';
  const gear = (cx, reverse = false) =>
    `<g transform="translate(${cx} 330) rotate(${reverse ? 7.5 : 0})"><g class="engine-gear${reverse ? ' engine-gear--meshed' : ''}"><path d="${gearPath}" fill="${brass}" stroke="#66481e" stroke-width="1.5"/><circle r="21" fill="#273140" stroke="#edcf89" stroke-width="2"/>${[0, 60, 120].map((angle) => `<path d="M-20 0H20" transform="rotate(${angle})" stroke="${brass}" stroke-width="5"/>`).join('')}<circle cx="13" r="3.5" fill="#f7e6b6"/></g><circle r="6" fill="${steel}" stroke="#58421f" stroke-width="1.5"/></g>`;
  const clips = [];
  const columns = [102, 168, 234, 300, 366]
    .map((cx, index) => {
      const rows = Array.from({ length: 17 }, (_, row) => {
        const cy = 101 + row * 11;
        return `<g><path d="M${cx - 19} ${cy}v5a19 5 0 0 0 38 0v-5" fill="${brass}" stroke="#62461e" stroke-width="1"/><ellipse cx="${cx}" cy="${cy}" rx="19" ry="5" fill="#dab96e" stroke="#8b6830" stroke-width="1"/></g>`;
      }).join('');
      const windows = Array.from({ length: 4 }, (_, row) => {
        const cy = 124 + row * 44,
          clip = `${id}-digits-${index}-${row}`;
        clips.push(
          `<clipPath id="${clip}"><rect x="${cx - 16}" y="${cy}" width="32" height="9"/></clipPath>`,
        );
        const digits = Array.from(
          { length: 12 },
          (_, digit) =>
            `<text x="${cx - 14 + digit * 12}" y="${cy + 8}" font-size="8" font-family="monospace" fill="#382b1a">${[0, 3, 7, 9][digit % 4]}</text>`,
        ).join('');
        return `<g clip-path="url(#${clip})"><g class="engine-index${index % 2 ? ' engine-index--alternate' : ''}" style="--index-travel:-48px">${digits}</g></g>`;
      }).join('');
      return `<g><path d="M${cx} 73V307" stroke="${steel}" stroke-width="7"/>${rows}${windows}<path d="M${cx - 25} 87V302" stroke="${brass}" stroke-width="4"/><circle cx="${cx}" cy="78" r="7" fill="${brass}"/></g>`;
    })
    .join('');
  const gears = [102, 158, 214, 270, 326].map((cx, index) => gear(cx, index % 2 === 1)).join('');
  return `<div class="babbage-engine babbage-engine--production" aria-hidden="true"><svg viewBox="0 0 480 430" focusable="false"><defs><linearGradient id="${id}-brass"><stop stop-color="#8c612d"/><stop offset=".24" stop-color="#d8b875"/><stop offset=".48" stop-color="#f2d99e"/><stop offset=".72" stop-color="#bb8d47"/><stop offset="1" stop-color="#765026"/></linearGradient><linearGradient id="${id}-steel"><stop stop-color="#44484d"/><stop offset=".45" stop-color="#c2c0ac"/><stop offset=".6" stop-color="#f2e1b9"/><stop offset="1" stop-color="#5a5a52"/></linearGradient>${clips.join('')}</defs><path d="M46 363 82 341H432L400 363Z" fill="#947344"/><path d="M46 363H400V397H46Z" fill="#67493a"/><path d="M400 363 432 341V375L400 397Z" fill="#45362e"/><path d="M46 397H400" stroke="#bf985c" stroke-width="5"/><path d="M68 75 98 51H431L403 75Z" fill="#caa263"/><path d="M68 75H403V88H68Z" fill="${brass}" stroke="#62461e" stroke-width="2"/>${columns}<path d="M68 303H403" stroke="${brass}" stroke-width="12"/><path d="M76 309V360M394 309V360" stroke="${steel}" stroke-width="10"/>${gears}<g transform="translate(416 260)"><circle r="5" fill="${steel}"/><g class="engine-rocker"><path d="M0 0 7 50" stroke="${brass}" stroke-width="8" stroke-linecap="round"/><circle cx="7" cy="50" r="5" fill="${steel}"/></g></g><path d="M68 80V361M403 80V361" stroke="#62461e" stroke-width="17"/><path d="M68 80V361M403 80V361" stroke="${brass}" stroke-width="13"/><path d="M60 78H411M60 361H411" stroke="${brass}" stroke-width="10"/><g fill="${steel}"><circle cx="68" cy="80" r="4"/><circle cx="403" cy="80" r="4"/><circle cx="68" cy="361" r="4"/><circle cx="403" cy="361" r="4"/></g></svg></div>`;
}
