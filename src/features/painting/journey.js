import { readWorkspace } from '../workspace/storage.js';

export function mountPaintingJourney(menuBackground = null, openInfo = null) {
  function syncJourneyBackground(blocked) {
    document
      .querySelectorAll('main,body>header,.section-controls,.phone-reveal')
      .forEach((element) => {
        element.inert = blocked;
      });
  }

  const flight = menuBackground ?? document.querySelector('.flight'),
    motion = matchMedia('(prefers-reduced-motion: reduce)');
  const paintTexture = menuBackground
    ? flight.querySelector('img')
    : document.querySelector('.color img');
  const replacement = flight.querySelector('canvas');
  const panel = flight.querySelector('.flight-menu');
  const start = document.querySelector('.scenario-start');
  const alternate = document.querySelector('.alternate');
  const mock = new URLSearchParams(location.search).get('mockBabbage') === '1';
  if (panel && mock) alternate.href += '&mockBabbage=1';
  function closePanel() {
    panel.inert = true;
    flight.querySelector('.flight-hint').hidden = false;
  }
  const c = replacement.getContext('2d');
  const skyCanvas = document.createElement('canvas'),
    skyCache = {
      canvas: skyCanvas,
      ctx: skyCanvas.getContext('2d', { willReadFrequently: true }),
      frame: -1,
      input: null,
      output: null,
      radii: null,
      angles: null,
    };
  const groundTexture = document.createElement('canvas'),
    groundBrush = groundTexture.getContext('2d'),
    groundMapped = document.createElement('canvas'),
    groundMappedCtx = groundMapped.getContext('2d');
  let groundTextureReady = false;
  let lastFlightFrame = 0,
    renderAverage = 0,
    quality = 1;
  let active = false,
    begin = 0,
    af = 0,
    births = new Map(),
    view = menuBackground?.dataset.route === 'workspace' ? 'workspace' : 'scenario',
    focus = null;
  let destinationUrl = null;
  let returning = false,
    returnRevealing = false,
    returnBegin = 0,
    returnStartTravel = 0,
    returnRevealStart = 0,
    originScrollY = 0,
    currentTravel = 0,
    currentHorizon = 0.6,
    currentHeight = 2.8,
    returnStartHorizon = 0.08,
    returnStartHeight = 2.8;
  const routes = {
    scenario: {
      distance: 88,
      height: 2.8,
      name: 'Gentle garden curve',
      title: 'Guided Scenario',
      copy: 'Follow Maya and Pixel through a classroom example, then choose a response.',
      action: 'Start scenario',
    },
    workspace: {
      distance: 96,
      height: 3.05,
      name: 'Right-hand sweep',
      title: 'Workshop',
      copy: 'Rethink an activity you already use, or find a new starting point.',
      action: 'Bring my activity',
      colors: ['#ffbf55', '#ff855e', '#ffed95', '#ffad64', '#e77d47', '#ffe7bb'],
    },
    lab: {
      distance: 84,
      height: 2.35,
      name: 'Low violet bends',
      title: 'Babbage’s Idea Lab',
      copy: 'Browse ideas for getting students to build on one another’s thinking.',
      action: 'Browse ideas',
      colors: ['#d695ff', '#ff63c7', '#a79cff', '#f9bbff', '#9283ff', '#ff79ac'],
    },
    guide: {
      distance: 102,
      height: 4.1,
      name: 'High blue arc',
      title: 'Course Guide',
      copy: 'Review your activity, the choices behind it, and what you want to change next.',
      action: 'Open Course Guide',
      colors: ['#65d9ff', '#55ffed', '#86aaff', '#99fff4', '#559fff', '#c9faff'],
    },
    about: {
      distance: 78,
      height: 3.45,
      name: 'Green valley',
      title: 'About & how to play',
      copy: 'Explore how PromptCraft works and choose where to begin.',
      action: 'Open introduction',
      colors: ['#c6ff82', '#66e9ae', '#ffdf70', '#6adf94', '#b8f566', '#88ffe0'],
    },
  };
  function preparePanel() {
    const route = routes[view];
    panel.querySelector('h2').textContent = route.title;
    panel.querySelector('p').textContent = route.copy;
    start.textContent = route.action;
    alternate.hidden = view !== 'workspace';
    start.toggleAttribute('data-enter', view === 'workspace');
    if (view === 'workspace') {
      const saved = readWorkspace();
      if (saved.exists && !saved.error) start.textContent = 'Continue your activity';
      if (saved.error)
        panel.querySelector('p').textContent = 'Open the Workshop to check your saved work.';
    }
    const url = new URL(view === 'about' ? 'index.html?info=about' : 'studio.html', location.href);
    if (view !== 'about') {
      url.searchParams.set('view', view === 'scenario' ? 'play' : view);
      if (view === 'scenario') url.searchParams.set('story', '1');
      url.searchParams.set('paintingSection', view);
    }
    if (mock) url.searchParams.set('mockBabbage', '1');
    start.href = url.href;
  }
  const smooth = (u) => u * u * (3 - 2 * u);
  function routeX(distance) {
    switch (view) {
      case 'lab':
        return 2 - 3.2 * Math.sin(distance / 14) + 0.75 * Math.sin(distance / 7);
      case 'guide':
        return 2 - 6.4 * Math.sin(distance / 39);
      case 'about':
        return 2 + 2.8 * Math.sin(distance / 17) - 3.5 * Math.sin(distance / 32);
      case 'workspace':
        return 2 + 4.0 * Math.sin(distance / 31) + 0.65 * Math.sin(distance / 12);
      default:
        return 2 + 2.7 * Math.sin(distance / 23);
    }
  }
  function corridorClear(x, worldZ, a, b) {
    // Include pin banks and side components, plus clearance for the camera.
    const left = x - a - 0.32,
      right = x + Math.max(a + 0.32, 1.45),
      near = worldZ - b - 0.3,
      far = worldZ + Math.max(b + 0.3, 1.3);
    for (let d = near; d <= far + 0.15; d += 0.25) {
      const path = routeX(d);
      if (path + 0.55 >= left && path - 0.55 <= right) return false;
    }
    return true;
  }

  function draw(now) {
    if (!active || document.hidden) return;
    if (returnRevealing) {
      const fade = Math.min(1, (now - returnRevealStart) / 700);
      flight.style.opacity = String(1 - smooth(fade));
      if (fade >= 1) finishClose();
      else af = requestAnimationFrame(draw);
      return;
    }

    if (!menuBackground && document.querySelector('dialog').open) return;
    const interval = 1000 / 60;
    const elapsed = now - lastFlightFrame;
    if (!motion.matches && elapsed < interval - 1) {
      af = requestAnimationFrame(draw);
      return;
    }
    // Carry fractional refresh periods forward on high-refresh displays.
    lastFlightFrame = now - Math.max(0, Math.min(elapsed - interval, interval / 2));
    const frameStart = performance.now();
    const W = menuBackground ? flight.clientWidth : innerWidth,
      H = menuBackground ? flight.clientHeight : innerHeight;
    if (!W || !H) return;
    const renderScale = Math.min(1, 960 / W, 600 / H) * quality;
    const rw = Math.round(W * renderScale),
      rh = Math.round(H * renderScale);
    if (replacement.width !== rw || replacement.height !== rh) {
      replacement.width = rw;
      replacement.height = rh;
    }
    c.setTransform(renderScale, 0, 0, renderScale, 0, 0);
    c.globalAlpha = 1;
    c.shadowBlur = 0;
    c.clearRect(0, 0, W, H);
    const route = routes[view],
      journeyDestination =
        (returning ? Math.max(route.distance, returnStartTravel) : route.distance) + 70;
    let t = motion.matches ? 1 : Math.min(1, (now - begin) / 5800),
      ease = smooth(t),
      returnProgress = returning ? Math.min(1, (now - returnBegin) / 3200) : 0;
    let travel = returning
      ? returnStartTravel + (journeyDestination - 6 - returnStartTravel) * smooth(returnProgress)
      : ease * route.distance;
    // Ease into a slow cruise before the menu rises. Keep the beacon ahead.
    if (!returning && !motion.matches) {
      const cruise = Math.max(0, (now - begin - 4800) / 1000);
      travel += 2.25 * (cruise < 1 ? cruise * cruise : 2 * cruise - 1);
    }
    let camx = routeX(travel),
      camh = returning
        ? returnStartHeight + Math.pow(returnProgress, 2) * 0.9
        : route.height + Math.sin(ease * Math.PI) * 0.18;
    let horizonFraction = returning
      ? returnStartHorizon + (0.08 - returnStartHorizon) * smooth(returnProgress)
      : 0.08 + 0.52 * Math.pow(1 - Math.min(1, t / 0.65), 2);
    let horizon = H * horizonFraction,
      f = W * 0.73;
    currentTravel = travel;
    currentHorizon = horizonFraction;
    currentHeight = camh;
    flight.dataset.cameraMode = returning ? 'returning' : t < 1 ? 'entering' : 'arrived';
    flight.dataset.route = view;
    flight.dataset.cameraX = camx.toFixed(3);
    flight.dataset.travel = travel.toFixed(3);
    let sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#344a81');
    sky.addColorStop(0.3, '#ad9aaf');
    sky.addColorStop(1, '#31888d');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    const paintFrame = motion.matches ? 0 : Math.floor(now / 125),
      skyTime = motion.matches ? 0 : (now - begin) * 0.00012;
    if (paintTexture.complete && paintTexture.naturalWidth) {
      const sw = 240,
        sh = 135;
      if (!skyCache.input) {
        skyCache.canvas.width = sw;
        skyCache.canvas.height = sh;
        skyCache.ctx.drawImage(
          paintTexture,
          paintTexture.naturalWidth * 0.14,
          0,
          paintTexture.naturalWidth * 0.34,
          paintTexture.naturalHeight * 0.3,
          0,
          0,
          sw,
          sh,
        );
        skyCache.input = skyCache.ctx.getImageData(0, 0, sw, sh);
        skyCache.output = skyCache.ctx.createImageData(sw, sh);
        // Share rotation coefficients across rings one eighth of a pixel wide.
        skyCache.radii = new Uint16Array(sw * sh);
        const rings = Math.ceil(Math.hypot(sw, sh * 1.25) * 8) + 1;
        skyCache.sin = new Float32Array(rings);
        skyCache.cos = new Float32Array(rings);
        for (let yy = 0; yy < sh; yy++)
          for (let xx = 0; xx < sw; xx++) {
            const i = yy * sw + xx,
              dx = xx - sw * 0.58,
              dy = (yy - sh * 0.32) * 1.25;
            skyCache.radii[i] = Math.round(Math.hypot(dx, dy) * 8);
          }
      }
      const bucket = motion.matches ? 0 : Math.floor(now / 200);
      if (skyCache.frame !== bucket) {
        skyCache.frame = bucket;
        const input = skyCache.input.data,
          output = skyCache.output.data;
        const { sin, cos, radii } = skyCache;
        for (let ring = 0; ring < sin.length; ring++) {
          const angle = Math.sin(skyTime + (ring * 2) / sw) * 0.085 + skyTime * 0.04;
          sin[ring] = Math.sin(angle);
          cos[ring] = Math.cos(angle);
        }
        for (let yy = 0; yy < sh; yy++) {
          const sway = (Math.sin((yy * 0.03 * 640) / sw + skyTime) * 3 * sw) / 640;
          for (let xx = 0; xx < sw; xx++) {
            const i = yy * sw + xx,
              r = radii[i],
              dx = xx - sw * 0.58,
              dy = (yy - sh * 0.32) * 1.25;
            let sx = Math.round(sw * 0.58 + dx * cos[r] - dy * sin[r] + sway),
              sy = Math.round(sh * 0.32 + (dx * sin[r] + dy * cos[r]) / 1.25);
            sx = ((sx % sw) + sw) % sw;
            sy = ((sy % sh) + sh) % sh;
            const at = i * 4,
              from = (sy * sw + sx) * 4;
            output[at] = input[from];
            output[at + 1] = input[from + 1];
            output[at + 2] = input[from + 2];
            output[at + 3] = 255;
          }
        }
        skyCache.ctx.putImageData(skyCache.output, 0, 0);
      }
      c.save();
      c.globalAlpha = 1;
      c.drawImage(skyCache.canvas, 0, 0, W, H);
      c.restore();
    }

    const heading = Math.atan((routeX(travel + 6) - camx) / 6),
      commands = [],
      reflections = [],
      groundShadows = [],
      sinHeading = Math.sin(heading),
      cosHeading = Math.cos(heading);
    let currentGrowth = 1,
      collect = false;
    function depth(p) {
      return (p[0] - camx) * sinHeading + p[2] * cosHeading;
    }
    function project(x, y, z) {
      let dx = x - camx,
        d = dx * sinHeading + z * cosHeading,
        side = dx * cosHeading - z * sinHeading;
      d = Math.max(0.24, d);
      y = y * currentGrowth - (z * z) / 1050 - (dx * dx) / 1800;
      return [W * 0.5 + (side * f) / d, horizon + ((camh - y) * f) / d];
    }
    function clipped(points, closed = true) {
      let out = [];
      for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
        let a = points[i],
          b = points[(i + 1) % points.length],
          da = depth(a),
          db = depth(b),
          ia = da >= 0.35,
          ib = db >= 0.35;
        if (ia) out.push(a);
        if (ia !== ib) {
          let t = (0.35 - da) / (db - da);
          out.push(a.map((v, k) => v + (b[k] - v) * t));
        }
      }
      if (!closed && depth(points[points.length - 1]) >= 0.35) out.push(points[points.length - 1]);
      return out;
    }
    function enqueue(points, render, bias = 0) {
      let d = points.reduce((s, p) => s + depth(p), 0) / points.length + bias;
      if (collect) commands.push({ d, render });
      else render();
    }
    function poly(points, fill, stroke) {
      points = clipped(points);
      if (points.length < 3) return;
      let q = points.map((p) => project(...p)),
        alpha = c.globalAlpha,
        seed = points[0][0] * 3 + points[0][2] * 7;
      if (
        q.every((p) => p[0] < -12) ||
        q.every((p) => p[0] > W + 12) ||
        q.every((p) => p[1] < -12) ||
        q.every((p) => p[1] > H + 12)
      )
        return;
      enqueue(points, () => {
        c.save();
        c.globalAlpha = alpha;
        c.beginPath();
        q.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
        c.closePath();
        c.fillStyle = fill;
        c.fill();
        if (q.length === 4) {
          let A = q[0],
            B = q[1],
            D = q[3],
            area = Math.abs((B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]));
          if (area > 1800 && points[0][2] < 15) {
            c.save();
            c.clip();
            for (let mark = 0; mark < 4; mark++) {
              let u = ((mark * 37) % 101) / 101,
                v = ((mark * 61) % 103) / 103,
                px = A[0] + (B[0] - A[0]) * u + (D[0] - A[0]) * v,
                py = A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v;
              let along = [D[0] - A[0], D[1] - A[1]],
                len = Math.hypot(...along),
                k = Math.min(0.18, 18 / Math.max(1, len));
              c.strokeStyle = ['#9dd1cb55', '#f9cd8660', '#090e2f66'][mark % 3];
              c.lineWidth = 1.4;
              c.beginPath();
              c.moveTo(px, py);
              c.lineTo(px + along[0] * k, py + along[1] * k);
              c.stroke();
            }
            c.restore();
          }
        }
        c.beginPath();
        q.forEach((p, i) => {
          let j = motion.matches ? 0 : Math.sin(seed + i * 5 + paintFrame) * 0.28;
          i ? c.lineTo(p[0] + j, p[1] + j) : c.moveTo(p[0] + j, p[1] + j);
        });
        c.closePath();
        c.strokeStyle = '#080d1b';
        c.lineWidth = 2.2;
        c.lineJoin = 'round';
        c.stroke();
        if (stroke) {
          c.strokeStyle = stroke;
          c.lineWidth = 0.55;
          c.stroke();
        }
        c.restore();
      });
    }
    function line(points, color, width = 1, glow = 0) {
      const segments = [],
        worldPoints = [];
      let alpha = c.globalAlpha;
      for (let i = 0; i < points.length - 1; i++) {
        let seg = clipped([points[i], points[i + 1]], false);
        if (seg.length < 2) continue;
        let q = seg.map((p) => project(...p));
        if (
          q.every((p) => p[0] < -12) ||
          q.every((p) => p[0] > W + 12) ||
          q.every((p) => p[1] < -12) ||
          q.every((p) => p[1] > H + 12)
        )
          continue;
        segments.push(q);
        worldPoints.push(...seg);
      }
      if (!segments.length) return;
      enqueue(
        worldPoints,
        () => {
          c.save();
          c.globalAlpha = alpha;
          c.beginPath();
          for (const q of segments) {
            c.moveTo(...q[0]);
            c.lineTo(...q[1]);
          }
          c.strokeStyle = '#070d1cbb';
          c.lineWidth = width + 1.8;
          c.stroke();
          if (glow) {
            c.globalAlpha = alpha * 0.1;
            c.strokeStyle = color;
            c.lineWidth = width + glow * 2.2;
            c.stroke();
            c.globalAlpha = alpha * 0.4;
            c.lineWidth = width + glow;
            c.stroke();
            c.globalAlpha = alpha;
          }
          c.strokeStyle = color;
          c.lineWidth = width;
          c.stroke();
          if (glow) {
            c.globalAlpha = alpha * 0.62;
            c.strokeStyle = '#f2fcff';
            c.lineWidth = Math.max(0.35, width * 0.23);
            c.stroke();
          }
          c.restore();
        },
        -0.008,
      );
    }

    function block(x, z, a, b, y, h, hue) {
      const side = camx < x ? -1 : 1;
      poly(
        [
          [x + side * a, y, z - b],
          [x + side * a, y, z + b],
          [x + side * a, y + h, z + b],
          [x + side * a, y + h, z - b],
        ],
        side < 0 ? '#0a1225' : '#0c172d',
        hue,
      );
      let front = hue,
        top = '#587c91';
      if (z < 19) {
        front = c.createLinearGradient(0, project(x, y + h, z)[1], 0, project(x, y, z)[1]);
        front.addColorStop(0, '#e6f4ef');
        front.addColorStop(0.07, hue);
        front.addColorStop(0.3, '#325480');
        front.addColorStop(1, '#080f22');
        top = c.createLinearGradient(
          project(x - a, y + h, z)[0],
          0,
          project(x + a, y + h, z)[0],
          0,
        );
        top.addColorStop(0, '#46667c');
        top.addColorStop(0.28, '#e0ece5');
        top.addColorStop(0.4, '#afc8d1');
        top.addColorStop(1, '#0b192e');
      }
      poly(
        [
          [x - a, y, z - b],
          [x + a, y, z - b],
          [x + a, y + h, z - b],
          [x - a, y + h, z - b],
        ],
        front,
        '#85959d',
      );
      poly(
        [
          [x - a, y + h, z - b],
          [x + a, y + h, z - b],
          [x + a, y + h, z + b],
          [x - a, y + h, z + b],
        ],
        top,
        '#e5d9ac',
      );
      line(
        [
          [x - a, y + h, z - b],
          [x + a, y + h, z - b],
          [x + a, y + h, z + b],
        ],
        hue,
        Math.max(0.55, 6 / z),
        z < 15 ? 3 : 0,
      );
    }

    function cylinder(x, z, r, base, height, hue) {
      const facets = z > 16 ? 6 : 10;
      for (let face = 0; face < facets; face++) {
        let a = (face * Math.PI * 2) / facets,
          b = ((face + 1) * Math.PI * 2) / facets;
        let x1 = x + Math.cos(a) * r,
          z1 = z + Math.sin(a) * r,
          x2 = x + Math.cos(b) * r,
          z2 = z + Math.sin(b) * r;
        poly(
          [
            [x1, base, z1],
            [x2, base, z2],
            [x2, base + height, z2],
            [x1, base + height, z1],
          ],
          face % 3 === 0 ? hue : '#413e8f',
          '#c7b88c55',
        );
      }
      let top = [];
      for (let j = 0; j < facets; j++) {
        let a = (j * Math.PI * 2) / facets;
        top.push([x + Math.cos(a) * r, base + height, z + Math.sin(a) * r]);
      }
      poly(top, '#f1b74b', hue);
      let ring = [];
      for (let j = 0; j <= 12; j++) {
        let a = (j * Math.PI * 2) / 12;
        ring.push([x + Math.cos(a) * r * 0.7, base + height + 0.015, z + Math.sin(a) * r * 0.7]);
      }
      line(ring, '#ffe19c', Math.max(1, 8 / z), 3);
    }

    // Ground effects use the same projection and growth as each component.
    function groundEffect(points, fill, alpha, queue) {
      const shape = clipped(points);
      if (shape.length < 3) return;
      const q = shape.map((p) => project(...p));
      if (
        q.every((p) => p[0] < -20) ||
        q.every((p) => p[0] > W + 20) ||
        q.every((p) => p[1] > H + 30)
      )
        return;
      const d = shape.reduce((sum, p) => sum + depth(p), 0) / shape.length;
      queue.push({
        d,
        render: () => {
          c.save();
          c.globalAlpha = alpha;
          c.beginPath();
          q.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
          c.closePath();
          c.fillStyle = fill;
          c.fill();
          c.restore();
        },
      });
    }
    function surfaceLighting(x, z, a, b, height, hue) {
      if (currentGrowth < 0.02 || z > 19) return;
      const bottom = project(x, 0, z - b),
        mirrorEnd = project(x, -height, z - b);
      const reflection = c.createLinearGradient(
        0,
        bottom[1],
        0,
        Math.max(bottom[1] + 1, mirrorEnd[1]),
      );
      reflection.addColorStop(0, hue + '9c');
      reflection.addColorStop(0.18, hue + '60');
      reflection.addColorStop(0.55, hue + '1e');
      reflection.addColorStop(1, hue + '00');
      groundEffect(
        [
          [x - a, 0, z - b],
          [x + a, 0, z - b],
          [x + a, -height, z - b],
          [x - a, -height, z - b],
        ],
        reflection,
        0.62,
        reflections,
      );
      groundEffect(
        [
          [x + a, 0, z - b],
          [x + a, 0, z + b],
          [x + a, -height, z + b],
          [x + a, -height, z - b],
        ],
        reflection,
        0.24,
        reflections,
      );
      // A warm light at the far skyline casts shadows toward the foreground.
      const castX =
          Math.max(-1.5, Math.min(1.5, (x - routeX(journeyDestination)) * 0.12)) * height * 0.45,
        castZ = -height * 1.5;
      for (let edge = 0; edge < 1; edge++) {
        const spread = edge * 0.08,
          opacity = edge ? 0.16 : 0.31;
        groundEffect(
          [
            [x - a - spread, 0.001, z + b],
            [x + a + spread, 0.001, z + b],
            [x + a + castX + spread, 0.001, z - b + castZ],
            [x - a + castX - spread, 0.001, z - b + castZ],
          ],
          '#030916',
          opacity * currentGrowth,
          groundShadows,
        );
      }
      groundEffect(
        [
          [x - a - 0.18, 0.004, z - b - 0.13],
          [x + a + 0.18, 0.004, z - b - 0.13],
          [x + a + 0.18, 0.004, z + b + 0.13],
          [x - a - 0.18, 0.004, z + b + 0.13],
        ],
        '#020612',
        0.76 * currentGrowth,
        groundShadows,
      );
      // Short, broken light streaks retain the brushed finish of the surface.
      if (z < 13) {
        const q = project(x, 0, z - b - 0.12),
          edge = project(x + a, 0, z - b - 0.12),
          rw = Math.max(2, Math.abs(edge[0] - q[0]) * 0.8),
          rh = Math.min(95, Math.max(7, Math.abs(mirrorEnd[1] - bottom[1]) * 0.35));
        reflections.push({
          d: depth([x, 0, z]),
          render: () => {
            c.save();
            c.globalCompositeOperation = 'screen';
            ellipseGlow(q[0], q[1] + rh * 0.5, rw * 1.8, rh, [
              [0, hue + '48'],
              [0.4, hue + '20'],
              [1, hue + '00'],
            ]);
            c.restore();
          },
        });
      }
    }

    // Painted circuit substrate. Its perspective strokes follow the same curved plane as the towers.
    const crest = horizon + f * Math.sqrt((4 * camh) / 1050);
    const horizonYAt = (px) => crest + Math.pow((px - W * 0.5) / (W * 0.5), 2) * H * 0.065;
    const destination = returning ? journeyDestination : Math.max(journeyDestination, travel + 70),
      destX = routeX(destination),
      beaconZ = Math.max(8, destination - travel);
    const lightX = Math.max(W * 0.15, Math.min(W * 0.85, project(destX, 0, beaconZ)[0])),
      lightY = horizonYAt(lightX);
    function ellipseGlow(x, y, rx, ry, stops) {
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [at, color] of stops) glow.addColorStop(at, color);
      c.fillStyle = glow;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    // Soft illumination reaches into the sky, centered exactly on the curved horizon.
    ellipseGlow(lightX, lightY, W * 0.34, H * 0.22, [
      [0, '#fff3cfaa'],
      [0.2, '#f9dba369'],
      [0.55, '#eec4bb24'],
      [1, '#f3d5bb00'],
    ]);
    c.save();
    c.beginPath();
    c.moveTo(-40, H + 40);
    for (let px = -40; px <= W + 40; px += 20) c.lineTo(px, horizonYAt(px));
    c.lineTo(W + 40, H + 40);
    c.closePath();
    const floorPaint = c.createLinearGradient(0, crest, 0, H);
    floorPaint.addColorStop(0, '#8190aa');
    floorPaint.addColorStop(0.12, '#596987');
    floorPaint.addColorStop(0.45, '#35425e');
    floorPaint.addColorStop(1, '#1a2944');
    c.fillStyle = floorPaint;
    c.fill();
    c.clip();
    // A reflection belongs to the surface rather than to a second copy of the sky.
    ellipseGlow(lightX, lightY + H * 0.035, W * 0.23, H * 0.39, [
      [0, '#ffe3b06b'],
      [0.25, '#cab7cb30'],
      [1, '#8b8dad00'],
    ]);
    // Reuse only the painting's brush relief, converted to a quiet surface texture once.
    if (!groundTextureReady && paintTexture.complete && paintTexture.naturalWidth) {
      groundTexture.width = 768;
      groundTexture.height = 384;
      groundBrush.filter = 'grayscale(1) contrast(1.45)';
      groundBrush.drawImage(
        paintTexture,
        paintTexture.naturalWidth * 0.14,
        0,
        paintTexture.naturalWidth * 0.34,
        paintTexture.naturalHeight * 0.3,
        0,
        0,
        768,
        384,
      );
      groundBrush.filter = 'none';
      groundMapped.width = 1280;
      groundMapped.height = 768;
      for (let band = 0; band < 128; band++) {
        const v0 = band / 128,
          v1 = (band + 1) / 128,
          y0 = Math.floor(768 * v0 * v0),
          y1 = Math.ceil(768 * v1 * v1),
          width = 1280 * (0.6 + v1 * 1.6);
        groundMappedCtx.drawImage(
          groundTexture,
          0,
          band * 3,
          768,
          3,
          640 - width * 0.5,
          y0,
          width,
          Math.max(1, y1 - y0),
        );
      }
      groundTextureReady = true;
    }
    if (groundTextureReady) {
      c.save();
      c.globalCompositeOperation = 'soft-light';
      c.globalAlpha = 0.42;
      c.drawImage(groundMapped, 0, crest, W, H - crest);
      c.restore();
    }
    // Fine etched ridges follow the world plane, with larger marks only nearby.
    for (let gz = 32; gz > 3; gz -= 4) {
      for (let gx = -20; gx <= 20; gx += 3) {
        const seed = Math.sin(gx * 8.7 + gz * 5.3),
          q = project(gx + seed * 0.2, 0, gz),
          q2 = project(gx + 0.07 + seed * 0.2, 0.003, gz + 0.8);
        if (q[0] < -30 || q[0] > W + 30 || q[1] > H + 30) continue;
        c.strokeStyle = seed > 0 ? '#c2bfcd30' : '#16233e48';
        c.lineWidth = Math.max(0.4, 5 / gz);
        c.lineCap = 'butt';
        c.beginPath();
        c.moveTo(...q);
        c.lineTo(...q2);
        c.stroke();
      }
    }
    c.restore();
    for (let track = 0; track < 23; track++) {
      let offset = (track - 11) * 1.0,
        trace = [];
      for (let z = 1.8; z <= 39; z += 2.5) {
        let world = travel + z,
          spread = Math.max(0, (destination - world) / 110);
        trace.push([routeX(world) + offset * spread, 0.018, z]);
      }
      line(trace, ['#5bd8e8', '#dfb86d', '#b886d2'][track % 3], 1 + (track % 3) * 0.24, 2);
      let u = motion.matches ? 0.5 : (now * 0.00017 + track * 0.087) % 1,
        zz = 2 + u * 36,
        world = travel + zz,
        spread = Math.max(0, (destination - world) / 110),
        q = project(routeX(world) + offset * spread, 0.035, zz);
      c.fillStyle = ['#8ef6ef', '#ffe1a0', '#e6b3ef'][track % 3];
      c.shadowColor = c.fillStyle;
      c.shadowBlur = 7;
      c.beginPath();
      c.ellipse(q[0], q[1], Math.max(1, 10 / zz), Math.max(0.7, 5 / zz), 0, 0, Math.PI * 2);
      c.fill();
      c.shadowBlur = 0;
    }
    // A low horizontal bloom replaces the floating rings. The core stays on the skyline.
    const breathe = motion.matches ? 1 : 1 + Math.sin(now * 0.0007) * 0.035;
    ellipseGlow(lightX, lightY, W * 0.15 * breathe, H * 0.067, [
      [0, '#fff8e5ee'],
      [0.13, '#fff1cbca'],
      [0.4, '#ffd49b62'],
      [1, '#ffd49b00'],
    ]);
    ellipseGlow(lightX, lightY, W * 0.055, H * 0.013, [
      [0, '#fffdf3'],
      [0.15, '#fff6dbee'],
      [0.55, '#ffe5b170'],
      [1, '#ffe5b100'],
    ]);
    flight.dataset.horizonY = lightY.toFixed(1);
    flight.dataset.lightY = lightY.toFixed(1);

    collect = true;
    const colors = route.colors ?? [
      '#52eeff',
      '#ff5acb',
      '#ffbd49',
      '#9df76e',
      '#b08bff',
      '#50b7ff',
    ];
    for (let row = 7; row >= 0; row--) {
      let z = row * 4 + 4 - (travel % 4);
      if (z < 1.3 || z > 32) continue;
      for (let col = -5; col <= 5; col++) {
        let worldRow = Math.floor(travel / 4) + row,
          seed = (((col * 37 + worldRow * 13) % 19) + 19) % 19,
          x = col * 4,
          hue = colors[seed % colors.length],
          a = 0.45 + (seed % 3) * 0.16,
          b = 0.55 + (seed % 4) * 0.12;
        let tall = seed % 5 < 2,
          h = tall ? 1.65 + (seed % 5) * 0.42 : 0.22 + (seed % 5) * 0.16;
        if (z > 22 && seed % 3 === 0) continue;
        const bounds = [
          project(x - 2, 0, z - 2),
          project(x + 2, 0, z - 2),
          project(x - 2, 5, z + 2),
          project(x + 2, 5, z + 2),
        ];
        if (bounds.every((p) => p[0] < -80) || bounds.every((p) => p[0] > W + 80))
          continue;
        if (!corridorClear(x, (worldRow + 1) * 4, a, b)) continue;
        const key = col + ':' + worldRow;
        if (!births.has(key)) births.set(key, now + (seed % 5) * 115);
        let age = motion.matches ? 1 : Math.max(0, Math.min(1, (now - births.get(key)) / 1250));
        currentGrowth = motion.matches ? 1 : age * age * (3 - 2 * age);

        const nature = Math.max(0, 1 - t * 1.15),
          worldPhase = worldRow * 0.7 + col;
        if (nature > 0.02 && z < 35) {
          let stemX = x + 1.13,
            stemZ = z + 0.4;
          let tip = project(stemX, 0.9 * nature, stemZ),
            base = project(stemX, 0, stemZ);
          c.strokeStyle = '#214955';
          c.lineWidth = Math.max(0.8, 7 / z);
          c.beginPath();
          c.moveTo(...base);
          c.quadraticCurveTo(base[0] - 12 * nature, tip[1] + 12, tip[0], tip[1]);
          c.stroke();
          for (let leaf = 0; leaf < 3; leaf++) {
            let yy = (0.2 + leaf * 0.23) * nature;
            let q = project(stemX, yy, stemZ),
              size = Math.min(24, 110 / z) * nature,
              side = leaf % 2 ? 1 : -1,
              sway = motion.matches ? 0 : Math.sin(now * 0.0008 + worldPhase) * size * 0.09;
            c.beginPath();
            c.moveTo(q[0], q[1]);
            c.quadraticCurveTo(
              q[0] + side * size * 0.2,
              q[1] - size,
              q[0] + side * size + sway,
              q[1] - size * 0.7,
            );
            c.quadraticCurveTo(q[0] + side * size * 0.7, q[1] + size * 0.15, q[0], q[1]);
            c.fillStyle = ['#54aaa0', '#d4b36e', '#ba859e'][(seed + leaf) % 3];
            c.fill();
            c.strokeStyle = '#17374c';
            c.lineWidth = 0.9;
            c.stroke();
          }
        }
        // Parallel signal paths turn at right angles, with pulses traveling along them.
        for (let lane = 0; lane < (z < 16 ? 2 : 1); lane++) {
          let xx = x - 1.7 + lane * 0.17;
          const points = [
            [xx, 0.006, z],
            [xx, 0.006, z + 2.5],
            [xx + 0.4, 0.006, z + 2.5],
            [xx + 0.4, 0.006, z + 4],
          ];
          line(points, '#28485a', Math.max(0.6, 10 / z));
          line(points, hue, Math.max(0.8, 6 / z), 3);
          let v = ((now * 0.00045 + lane * 0.28 + seed * 0.13) % 1) * 4;
          let pulse =
            v < 2.5
              ? [xx, 0.02, z + v]
              : v < 2.9
                ? [xx + (v - 2.5), 0.02, z + 2.5]
                : [xx + 0.4, 0.02, z + v - 0.4];
          let q = project(...pulse);
          c.shadowColor = hue;
          c.shadowBlur = 8;
          c.fillStyle = hue;
          c.beginPath();
          c.ellipse(q[0], q[1], Math.max(0.8, 12 / z), Math.max(0.6, 5 / z), 0, 0, Math.PI * 2);
          c.fill();
          c.shadowBlur = 0;
        }
        // Socket, processor body, and a subtly moving upper assembly.
        surfaceLighting(x, z, a + 0.12, b + 0.1, h + 0.35, hue);
        block(x, z, a + 0.18, b + 0.15, 0, 0.12, '#dfb660');
        if (seed % 4 === 0) {
          cylinder(x, z, a * 0.95, 0.12, h, hue);
        } else if (seed % 6 === 1) {
          block(x, z, a * 1.1, b * 0.8, 0.12, h * 0.55, hue);
          block(x - 0.18, z, a * 0.72, b * 0.7, h * 0.55 + 0.12, h * 0.5, hue);
        } else {
          block(x, z, a, b, 0.12, h, hue);
        }
        let lift = motion.matches ? 0 : (0.5 + 0.5 * Math.sin(now * 0.0013 + seed)) * 0.11;
        if (z < 20) {
          if (tall) {
            block(x, z, a * 0.9, b * 0.9, h + 0.15, 0.15, hue);
            block(x, z, a * 0.65, b * 0.65, h + 0.32 + lift, 0.22, hue);
            for (let level = 0.35; level < h; level += 0.4) {
              let opacity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.002 + level * 2 + seed));
              c.globalAlpha = opacity;
              line(
                [
                  [x - a + 0.08, level, z - b - 0.003],
                  [x + a - 0.08, level, z - b - 0.003],
                ],
                hue,
                Math.max(0.6, 6 / z),
                3,
              );
              c.globalAlpha = 1;
            }
            for (let fin = -1; fin <= 1; fin++) {
              line(
                [
                  [x + (fin * a) / 3, 0.2, z - b - 0.005],
                  [x + (fin * a) / 3, h, z - b - 0.005],
                ],
                '#93b8c0',
                Math.max(0.5, 2 / z),
              );
            }
          } else if (seed % 3 === 0) {
            for (let fin = 0; fin < 3; fin++) {
              let xx = x - a + 0.06 + fin * a * 0.64;
              block(xx, z, 0.035, b * 0.9, h + 0.13, 0.16 + lift, '#7cdde6');
            }
          } else {
            poly(
              [
                [x - a * 0.7, h + 0.125, z - b * 0.7],
                [x + a * 0.7, h + 0.125, z - b * 0.7],
                [x + a * 0.7, h + 0.125, z + b * 0.7],
                [x - a * 0.7, h + 0.125, z + b * 0.7],
              ],
              '#ec8757',
              hue,
            );
            for (let k = 0; k < 3; k++) {
              let pos = x - a * 0.5 + k * a * 0.5;
              line(
                [
                  [pos, h + 0.13, z - b * 0.5],
                  [pos, h + 0.13, z + b * 0.45],
                ],
                hue,
                Math.max(0.6, 4 / z),
                4,
              );
            }
          }
          // Distinct mechanical silhouettes and close-range etched surfaces.
          if (tall && seed % 3 === 0) {
            block(x, z, a * 0.82, b * 0.84, h + 0.3, 0.36, hue);
            block(x, z, a * 0.5, b * 0.6, h + 0.7, 0.22, '#e8c881');
          }
          if (tall && seed % 3 === 1) {
            for (let rib = 0; rib < 3; rib++) {
              let yy = 0.3 + rib * h * 0.18;
              block(x, z, a * 1.08, b * 1.04, yy, 0.045, '#a8bec7');
            }
          }
          if (!tall && seed % 4 === 1) {
            block(x - 0.25, z, 0.16, b * 0.65, h + 0.13, 0.35, '#d7a85b');
            block(x + 0.25, z, 0.16, b * 0.65, h + 0.13, 0.24, hue);
          }
          if (z < 11) {
            // Face seams, staggered illuminated apertures, brushed machining marks.
            for (let seam = 0; seam < 5; seam++) {
              let yy = 0.18 + seam * h * 0.095;
              line(
                [
                  [x - a + 0.04, yy, z - b - 0.006],
                  [x + a - 0.04, yy, z - b - 0.006],
                ],
                seam % 3 === 0 ? '#7997a57a' : '#b2c0b52c',
                Math.max(0.35, 1.8 / z),
              );
            }
            for (let colFace = 0; colFace < 3; colFace++) {
              let xx = x - a + 0.1 + colFace * ((a * 1.8) / 4);
              for (let level = 0.35; level < h; level += 0.28) {
                let q = project(xx, level, z - b - 0.012);
                c.fillStyle = (level + colFace + seed) % 3 < 1 ? '#e2dfba' : hue;
                c.globalAlpha = 0.3 + 0.4 * Math.sin(now * 0.0015 + level + seed) ** 2;
                {
                  let color = c.fillStyle,
                    opacity = c.globalAlpha;
                  commands.push({
                    d: depth([xx, level, z - b - 0.02]) - 0.02,
                    render: () => {
                      c.save();
                      c.globalAlpha = opacity;
                      c.fillStyle = color;
                      c.fillRect(q[0], q[1], Math.max(0.6, 5 / z), Math.max(0.8, 8 / z));
                      c.restore();
                    },
                  });
                }
                c.globalAlpha = 1;
              }
            }
            for (let etch = 0; etch < 3; etch++) {
              let xx = x - a * 0.6 + etch * a * 0.2;
              line(
                [
                  [xx, h + 0.135, z - b * 0.55],
                  [xx, h + 0.135, z + b * 0.55],
                ],
                '#a9bfc44d',
                Math.max(0.4, 1.8 / z),
              );
            }
          }
          if (seed % 5 === 2) {
            for (let winding = 0; winding < (z > 12 ? 2 : 4); winding++) {
              let ring = [];
              for (let j = 0; j <= 10; j++) {
                let angle = (j * Math.PI * 2) / 10;
                ring.push([
                  x + Math.cos(angle) * a * 0.65,
                  h + 0.17 + winding * 0.027,
                  z + Math.sin(angle) * b * 0.65,
                ]);
              }
              line(ring, winding % 2 ? '#ffca69' : '#ff7855', Math.max(1, 12 / z), 2);
            }
          }
          if (seed % 3 === 2) {
            cylinder(x + 1.15, z + 0.6, 0.14, 0, 0.38, '#e99bcc');
            cylinder(x + 1.15, z + 1.1, 0.11, 0, 0.27, '#74ddcb');
          }
          // Copper pin banks and tiny ceramic capacitors around each socket.
          for (let j = 0; j < (z > 12 ? 2 : 3); j++) {
            let zz = z - b + 0.1 + j * b * 0.36;
            poly(
              [
                [x - a - 0.25, 0.1, zz],
                [x - a, 0.1, zz],
                [x - a, 0.17, zz + 0.1],
                [x - a - 0.25, 0.17, zz + 0.1],
              ],
              '#e4b968',
            );
            poly(
              [
                [x + a, 0.1, zz],
                [x + a + 0.25, 0.1, zz],
                [x + a + 0.25, 0.17, zz + 0.1],
                [x + a, 0.17, zz + 0.1],
              ],
              '#bd8f41',
            );
          }
          if (seed % 2 === 0) {
            block(x + 1.25, z + 0.5, 0.13, 0.14, 0, 0.3, '#ffb153');
            block(x + 1.25, z + 0.95, 0.13, 0.14, 0, 0.24, '#6be9ef');
          }
        }
      }
    }
    if (births.size > 400) {
      const earliest = Math.floor(travel / 4) - 3;
      for (const key of births.keys()) if (Number(key.split(':')[1]) < earliest) births.delete(key);
    }
    reflections.sort((a, b) => b.d - a.d);
    for (const effect of reflections) effect.render();
    groundShadows.sort((a, b) => b.d - a.d);
    for (const effect of groundShadows) effect.render();
    commands.sort((a, b) => b.d - a.d);
    for (const command of commands) command.render();
    collect = false;
    const frameCost = performance.now() - frameStart;
    renderAverage = renderAverage ? renderAverage * 0.9 + frameCost * 0.1 : frameCost;
    if (!flight.dataset.sampleAt || now - Number(flight.dataset.sampleAt) > 500) {
      flight.dataset.sampleAt = String(Math.round(now));
      flight.dataset.renderMs = renderAverage.toFixed(1);
      flight.dataset.drawCommands = String(commands.length);
      flight.dataset.resolution = rw + '×' + rh;
      if (now - begin > 1800 && renderAverage > interval && quality > 0.85)
        quality = Math.max(0.85, quality - 0.075);
    }
    if (menuBackground && !returning) {
      if (!motion.matches) af = requestAnimationFrame(draw);
      return;
    }
    if (returning) {
      const bloom = Math.max(0, (returnProgress - 0.45) / 0.55),
        radius = Math.max(1, Math.hypot(W, H) * bloom * bloom * 1.5);
      if (bloom > 0)
        ellipseGlow(lightX, lightY, radius, radius * 0.8, [
          [0, '#fff9ee'],
          [0.3, '#fff4d7ee'],
          [0.68, '#fff2db88'],
          [1, '#fff2db00'],
        ]);
      if (returnProgress > 0.84) {
        c.save();
        c.globalAlpha = smooth((returnProgress - 0.84) / 0.16);
        c.fillStyle = '#fff8ed';
        c.fillRect(0, 0, W, H);
        c.restore();
      }
      if (returnProgress >= 1) {
        if (destinationUrl) {
          if (view === 'about') {
            finishClose();
            openInfo();
            document.querySelector('dialog').animate([{ opacity: 0 }, { opacity: 1 }], {
              duration: 700,
              easing: 'cubic-bezier(.333,0,.667,1)',
            });
            return;
          }
          active = false;
          location.assign(destinationUrl + '#arrival-light');
          return;
        }
        returnRevealing = true;
        returnRevealStart = now;
        flight.dataset.cameraMode = 'revealing';
        flight.style.pointerEvents = 'none';
        document.body.classList.remove('flying');
        syncJourneyBackground(false);
        window.scrollTo({ top: originScrollY, behavior: 'instant' });
        window.dispatchEvent(new Event('promptcraft-resume'));
      }
    } else if (t >= 0.91) {
      if (panel.inert) {
        panel.inert = false;
        flight.querySelector('.flight-hint').hidden = true;
        start.focus({ preventScroll: true });
      }
    }
    if (!motion.matches || returnRevealing) af = requestAnimationFrame(draw);
  }
  function flyToLight() {
    returning = true;
    returnBegin = performance.now();
    returnStartTravel = currentTravel;
    returnStartHorizon = currentHorizon;
    returnStartHeight = currentHeight;
    cancelAnimationFrame(af);
    lastFlightFrame = 0;
    af = requestAnimationFrame(draw);
  }
  function enterDestination(event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (panel) {
      try {
        sessionStorage.setItem('promptcraft-painting-return-' + view, String(originScrollY));
      } catch {}
    }
    if (motion.matches) {
      if (view === 'about') {
        event.preventDefault();
        finishClose();
        openInfo();
      }
      return;
    }
    event.preventDefault();
    if (!active || returning || returnRevealing) return;
    destinationUrl = event.currentTarget.href;
    if (panel) {
      closePanel();
      flight.querySelector('.flight-home').disabled = true;
      flight.querySelector('.flight-hint').hidden = true;
      flight.focus({ preventScroll: true });
    } else {
      document.body.classList.add('starting-scenario');
    }
    flyToLight();
  }
  start.addEventListener('click', enterDestination);
  alternate?.addEventListener('click', enterDestination);
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || !destinationUrl) return;
    destinationUrl = null;
    returning = false;
    active = true;
    document.body.classList.remove('starting-scenario');
    if (panel) flight.querySelector('.flight-home').disabled = false;
    begin = performance.now() - 5800;
    cancelAnimationFrame(af);
    af = requestAnimationFrame(draw);
  });
  // Direct menu visits start at cruising speed, without replaying the approach.
  if (menuBackground) {
    active = true;
    begin = performance.now() - 5800;
    const render = () => {
      cancelAnimationFrame(af);
      af = requestAnimationFrame(draw);
    };
    new ResizeObserver(render).observe(flight);
    motion.addEventListener('change', render);
    paintTexture.addEventListener('load', render, { once: true });
    document.addEventListener('visibilitychange', render);
    return;
  }

  document.addEventListener('visibilitychange', () => {
    if (active && !document.hidden) {
      cancelAnimationFrame(af);
      af = requestAnimationFrame(draw);
    }
  });
  document.querySelector('dialog').addEventListener('close', () => {
    if (active) {
      cancelAnimationFrame(af);
      lastFlightFrame = 0;
      af = requestAnimationFrame(draw);
    }
  });
  function finishClose() {
    destinationUrl = null;
    closePanel();
    active = false;
    returning = false;
    returnRevealing = false;
    cancelAnimationFrame(af);
    flight.hidden = true;
    flight.classList.remove('on', 'returning');
    flight.style.opacity = '';
    flight.style.pointerEvents = '';
    flight.querySelector('.flight-home').disabled = false;
    document.body.classList.remove('flying');
    syncJourneyBackground(false);
    window.scrollTo({ top: originScrollY, behavior: 'instant' });
    window.dispatchEvent(new Event('promptcraft-resume'));
    flight.dataset.cameraMode = 'closed';
    focus?.focus({ preventScroll: true });
    // A quickly cancelled trip can leave the paper's action inside its opening
    // animation. Keep focus in the originating section even in that case.
    if (focus && document.activeElement !== focus)
      focus.closest('.reading')?.querySelector('.paper-title')?.focus({ preventScroll: true });
  }
  function returnToPainting() {
    if (!active || returning || returnRevealing) return;
    if (!panel.inert) focus = document.querySelector('#' + view + ' .paper-title') ?? focus;
    closePanel();
    if (motion.matches) {
      finishClose();
      return;
    }
    flyToLight();
    flight.classList.add('returning');
    flight.querySelector('.flight-home').disabled = true;
    flight.focus({ preventScroll: true });
    flight.querySelector('.flight-hint').textContent = 'Returning through the light';
  }
  window.addEventListener('pageshow', () => {
    if (!active && document.body.classList.contains('flying')) finishClose();
  });
  flight.querySelector('.flight-home').onclick = returnToPainting;
  // Introduction menus return through the same light, without another outward trip.
  const returnRequest = new URL(location.href).searchParams.get('returnToPainting');
  if (Object.hasOwn(routes, returnRequest))
    requestAnimationFrame(() => {
      view = returnRequest;
      focus = document.querySelector('#' + view + ' .paper-title');
      document.getElementById(view)?.scrollIntoView({ block: 'center', behavior: 'instant' });
      originScrollY = window.scrollY;
      try {
        const raw = sessionStorage.getItem('promptcraft-painting-return-' + view);
        const top = Number(raw);
        if (raw !== null && Number.isFinite(top) && top >= 0) {
          originScrollY = top;
          window.scrollTo({ top, behavior: 'instant' });
        }
      } catch {}
      currentTravel = routes[view].distance;
      currentHorizon = 0.08;
      currentHeight = routes[view].height;
      returning = false;
      returnRevealing = false;
      active = true;
      births.clear();
      lastFlightFrame = 0;
      quality = 1;
      begin = performance.now() - 5800;
      flight.hidden = false;
      flight.classList.remove('returning');
      flight.classList.add('on');
      flight.style.pointerEvents = '';
      flight.style.opacity = '';
      flight.dataset.routeName = routes[view].name;
      document.body.classList.add('flying');
      syncJourneyBackground(true);
      flight.querySelector('.flight-home').focus({ preventScroll: true });
      const clean = new URL(location.href);
      clean.searchParams.delete('returnToPainting');
      history.replaceState(history.state, '', clean.href);
      returnToPainting();
    });
  document.addEventListener('keydown', (e) => {
    if (active && e.key === 'Tab') {
      e.preventDefault();
      const back = flight.querySelector('.flight-home');
      const controls = panel.inert
        ? [back]
        : alternate.hidden
          ? [back, start]
          : [back, start, alternate];
      const next =
        controls[
          (controls.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + controls.length) %
            controls.length
        ];
      (back.disabled ? flight : next).focus({ preventScroll: true });
    }
    if (e.key === 'Escape' && active && !document.querySelector('dialog').open) finishClose();
  });
  document.addEventListener(
    'click',
    (e) => {
      let b = e.target.closest('[data-open]');
      if (!b || !Object.hasOwn(routes, b.dataset.open)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      view = b.dataset.open;
      preparePanel();
      focus = b;
      originScrollY = window.scrollY;
      returning = false;
      returnRevealing = false;
      currentTravel = 0;
      currentHorizon = 0.6;
      currentHeight = routes[view].height;
      flight.hidden = false;
      flight.style.opacity = '';
      flight.style.pointerEvents = '';
      flight.classList.remove('returning');
      flight.classList.add('on');
      flight.querySelector('.flight-home').disabled = false;
      flight.querySelector('.flight-hint').textContent = 'Traveling to your section';
      flight.dataset.routeName = routes[view].name;
      document.body.classList.add('flying');
      syncJourneyBackground(true);
      flight.querySelector('.flight-home').focus({ preventScroll: true });
      active = true;
      births.clear();
      lastFlightFrame = 0;
      renderAverage = 0;
      quality = 1;
      delete flight.dataset.sampleAt;
      begin = performance.now();
      cancelAnimationFrame(af);
      af = requestAnimationFrame(draw);
    },
    true,
  );
}
