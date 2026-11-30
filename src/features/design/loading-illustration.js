// A photographic approximation of the museum engine's drive cycle. Axle wheels
// turn together; alternate columns index in two phases; levers rock at their pins.
// Only moving surfaces are layered. The chassis and column supports stay fixed.
let engineSerial = 0;
export function renderBabbageEngine() {
  const id = 'waiting-engine-' + ++engineSerial;
  const scale = 464 / 1054;
  const x = (value) => 8 + value * scale;
  const y = (value) => -110 + value * scale;
  const photo = `<image id="${id}-photo" href="assets/people/babbage-engine-repaired.webp" x="8" y="-110" width="464" height="657"/>`;
  const clips = [];

  // Normalize the photographed ellipses to circles before rotation, then restore
  // their perspective. All of these wheels belong to the same horizontal axle.
  const wheel = (cx, cy, rx, ry, index) => {
    const clip = `${id}-wheel-${index}`;
    const squash = rx / ry;
    clips.push(`<clipPath id="${clip}"><circle r="${ry * scale}"/></clipPath>`);
    return `<g transform="translate(${x(cx)} ${y(cy)}) scale(${squash} 1)"><g class="engine-gear"><g clip-path="url(#${clip})"><use href="#${id}-photo" transform="scale(${1 / squash} 1) translate(${-x(cx)} ${-y(cy)})"/></g></g></g>`;
  };
  const wheels = [
    [207, 979, 34, 58],
    [263, 997, 36, 62],
    [347, 1015, 31, 62],
    [402, 1028, 32, 62],
    [457, 1040, 30, 61],
    [536, 1058, 23, 38],
  ]
    .map((values, index) => wheel(...values, index))
    .join('');

  // Repeat each narrow surface inside a fixed aperture. One tile of travel is
  // seamless and gives the stacked wheels a short, stepped advance, then a dwell.
  const column = (left, top, width, height, index) => {
    const clip = `${id}-column-${index}`;
    clips.push(
      `<clipPath id="${clip}"><rect x="${x(left)}" y="${y(top)}" width="${width * scale}" height="${height * scale}"/></clipPath>`,
    );
    const tiles = [-1, 0, 1]
      .map(
        (offset) =>
          `<g transform="translate(${offset * width * scale} 0)"><g clip-path="url(#${clip})"><use href="#${id}-photo"/></g></g>`,
      )
      .join('');
    return `<g clip-path="url(#${clip})"><g class="engine-index${index % 2 ? ' engine-index--alternate' : ''}" style="--index-travel:${(index % 2 ? 1 : -1) * width * scale}px">${tiles}</g></g>`;
  };
  const columns = [
    [238, 506, 35, 226],
    [315, 506, 38, 252],
    [365, 506, 35, 252],
    [458, 520, 34, 245],
    [526, 522, 32, 251],
    [575, 525, 32, 250],
    [650, 530, 25, 242],
  ]
    .map((values, index) => column(...values, index))
    .join('');

  const rocker = (points, pivot, index) => {
    const clip = `${id}-lever-${index}`;
    const outline = points.map(([px, py]) => `${x(px)},${y(py)}`).join(' ');
    clips.push(`<clipPath id="${clip}"><polygon points="${outline}"/></clipPath>`);
    return `<polygon points="${outline}" fill="#33281c"/><g transform="translate(${x(pivot[0])} ${y(pivot[1])})"><g class="engine-rocker"><g transform="translate(${-x(pivot[0])} ${-y(pivot[1])})" clip-path="url(#${clip})"><use href="#${id}-photo"/></g></g></g>`;
  };
  const levers = [
    rocker(
      [
        [270, 849],
        [292, 845],
        [285, 924],
        [239, 1006],
        [211, 1007],
        [210, 985],
        [250, 927],
      ],
      [224, 993],
      0,
    ),
    rocker(
      [
        [589, 915],
        [629, 926],
        [607, 986],
        [594, 1057],
        [570, 1055],
        [569, 1030],
      ],
      [583, 1043],
      1,
    ),
  ].join('');

  return `<div class="babbage-engine babbage-engine--production" aria-hidden="true"><svg viewBox="0 0 480 430" focusable="false"><defs>${photo}${clips.join('')}</defs><use href="#${id}-photo"/>${columns}${wheels}${levers}</svg></div>`;
}
