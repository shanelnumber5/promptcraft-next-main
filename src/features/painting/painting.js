function syncJourneyBackground(blocked) {
  document
    .querySelectorAll('main,body>header,.section-controls,.phone-reveal')
    .forEach((element) => {
      element.inert = blocked;
    });
}

const world = document.querySelector('.world'),
  hint = document.querySelector('.hint'),
  reduced = matchMedia('(prefers-reduced-motion: reduce)'),
  canvas = document.querySelector('#water-scene'),
  ctx = canvas.getContext('2d'),
  colorImage = document.querySelector('.color img'),
  whiteImage = document.querySelector('.white img');
const surface = document.createElement('canvas'),
  surfaceCtx = surface.getContext('2d'),
  mask = document.createElement('canvas'),
  maskCtx = mask.getContext('2d');
let w = innerWidth,
  h = innerHeight,
  dpr = 1,
  tx = w / 2,
  ty = h / 3,
  x = tx,
  y = ty,
  r = 0,
  targetR = 0,
  shift = 0,
  px = 0,
  raf = 0,
  scrolled = false,
  locked = false,
  ready = false,
  lastTime = 0;
let ripples = [];
function resize() {
  w = innerWidth;
  h = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 1, Math.sqrt(1000000 / (w * h)));
  for (const c of [canvas, surface, mask]) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  draw();
}
function placement(img) {
  const scale = Math.max(w / img.naturalWidth, (h * 1.5) / img.naturalHeight);
  return { scale, left: (w - img.naturalWidth * scale) / 2 + px, top: shift };
}
function imageLayer(c, img) {
  const p = placement(img);
  c.drawImage(img, p.left, p.top, img.naturalWidth * p.scale, img.naturalHeight * p.scale);
  return p;
}
function render(time) {
  raf = 0;
  if (
    !ready ||
    document.hidden ||
    document.body.classList.contains('flying') ||
    document.body.classList.contains('section-list-open')
  )
    return;
  const dt = lastTime ? Math.min(60, time - lastTime) : 16;
  lastTime = time;
  const ease = reduced.matches ? 1 : 0.14;
  x += (tx - x) * ease;
  y += (ty - y) * ease;
  r += (targetR - r) * ease;
  const desired = -Math.min(h * 0.44, scrollY * 0.1);
  shift += (desired - shift) * ease;
  px += ((reduced.matches ? 0 : (tx / w - 0.5) * 10) - px) * ease;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  imageLayer(ctx, colorImage);
  if (r > 0.5 || ripples.length || locked) {
    surfaceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    surfaceCtx.globalCompositeOperation = 'source-over';
    surfaceCtx.clearRect(0, 0, w, h);
    const p = imageLayer(surfaceCtx, whiteImage);
    maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    maskCtx.clearRect(0, 0, w, h);
    ripples = ripples.filter((q) => time - q.t < 6500);
    maskCtx.save();
    maskCtx.filter = reduced.matches ? 'none' : 'blur(12px)';
    if (reduced.matches && r > 0.5 && !locked) {
      const gradient = maskCtx.createRadialGradient(x, y, 0, x, y, r);
      gradient.addColorStop(0, '#fff');
      gradient.addColorStop(0.7, '#fff');
      gradient.addColorStop(1, 'transparent');
      maskCtx.fillStyle = gradient;
      maskCtx.fillRect(0, 0, w, h);
    }
    if (locked) {
      maskCtx.fillStyle = '#fff';
      maskCtx.fillRect(0, 0, w, h);
    } else {
      for (const q of ripples) {
        const life = (time - q.t) / 6500;
        if (life < 0) continue;
        for (let n = 0; n < 3; n++) {
          const progress = life - n * 0.09;
          if (progress < 0 || progress > 1) continue;
          const radius = 45 + progress * 850,
            alpha = Math.pow(1 - progress, 0.7) * 0.98;
          maskCtx.strokeStyle = 'rgba(255,255,255,' + alpha + ')';
          maskCtx.lineWidth = 75 + 95 * (1 - progress);
          maskCtx.beginPath();
          maskCtx.ellipse(q.x, q.y, radius, radius * 0.72, 0, 0, Math.PI * 2);
          maskCtx.stroke();
        }
      }
    }
    maskCtx.restore();
    surfaceCtx.setTransform(1, 0, 0, 1, 0, 0);
    surfaceCtx.globalCompositeOperation = 'destination-in';
    surfaceCtx.drawImage(mask, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(surface, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!reduced.matches) {
      ripples = ripples.filter((q) => time - q.t < 6500);
      for (const q of ripples) {
        const life = (time - q.t) / 6500;
        if (life < 0) continue;
        ctx.strokeStyle = 'rgba(248,243,232,' + (1 - life) * 0.12 + ')';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(q.x, q.y, 45 + life * 850, 32 + life * 612, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  const moving =
    Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(targetR - r) + Math.abs(desired - shift) > 0.3;
  if (moving || (ripples.length && !reduced.matches)) raf = requestAnimationFrame(render);
}
function draw() {
  if (!raf) raf = requestAnimationFrame(render);
}
addEventListener('promptcraft-resume', () => {
  lastTime = 0;
  draw();
});
document.addEventListener('pointermove', (e) => {
  if (
    e.pointerType === 'touch' ||
    document.body.classList.contains('flying') ||
    document.body.classList.contains('section-list-open')
  )
    return;
  tx = e.clientX;
  ty = e.clientY;
  const interactive =
    e.target.closest('.info-art') && !e.target.closest('button')
      ? null
      : e.target.closest('a,button,textarea,dialog,.reading,.welcome,header');
  targetR = interactive ? 0 : Math.min(w * 0.31, 330);
  hint.classList.toggle('visible', !interactive && !scrolled);
  hint.style.transform =
    'translate(' +
    Math.max(8, Math.min(w - 155, e.clientX + 22)) +
    'px,' +
    Math.min(h - 40, e.clientY + 22) +
    'px)';
  if (
    !interactive &&
    !reduced.matches &&
    (ripples.length === 0 || performance.now() - ripples[ripples.length - 1].t > 320)
  )
    ripples.push({ x: tx, y: ty, t: performance.now() });
  if (ripples.length > 6) ripples.shift();
  draw();
});
document.addEventListener('pointerout', (e) => {
  if (!e.relatedTarget) {
    targetR = 0;
    hint.classList.remove('visible');
    draw();
  }
});
addEventListener(
  'scroll',
  () => {
    scrolled = scrollY > 8 || scrolled;
    hint.classList.remove('visible');
    draw();
  },
  { passive: true },
);
addEventListener('resize', resize);
reduced.addEventListener('change', draw);
document.addEventListener('visibilitychange', () => {
  lastTime = 0;
  draw();
});
document.querySelector('.phone-reveal').onclick = (e) => {
  locked = !locked;
  tx = w / 2;
  ty = h / 2;
  targetR = locked ? Math.hypot(w, h) : 0;
  e.target.textContent = locked ? 'Show painting' : 'Reveal white';
  e.target.setAttribute('aria-pressed', locked);
  draw();
};
Promise.all([colorImage.decode(), whiteImage.decode()])
  .then(() => {
    ready = true;
    resize();
  })
  .catch(() => {
    document.querySelectorAll('.world>.layer').forEach((n) => (n.style.display = 'block'));
    document.querySelector('.white').style.display = 'none';
    canvas.style.display = 'none';
  });
const dialog = document.querySelector('dialog'),
  body = document.querySelector('#dialog-body');
const reviewRoutes = { scenario: 'play', workspace: 'workspace', lab: 'lab', guide: 'guide' };
function openReview(view) {
  const target = reviewRoutes[view];
  if (!target) {
    openInfo();
    return;
  }
  const link = new URL('studio.html', location.href);
  link.searchParams.set('view', target);
  if (new URLSearchParams(location.search).get('mockBabbage') === '1')
    link.searchParams.set('mockBabbage', '1');
  link.searchParams.set('paintingSection', view);
  location.assign(link.href);
}
document
  .querySelectorAll('[data-open]')
  .forEach((b) => (b.onclick = () => openReview(b.dataset.open)));
dialog.querySelector('.close').onclick = () => dialog.close();

const sectionControls = document.querySelector('.section-controls'),
  pageSections = [...document.querySelectorAll('main>.section')];
let navigated = false;
function updatePageNavigation() {
  const welcome = document.querySelector('.welcome');
  sectionControls.hidden = welcome.getBoundingClientRect().bottom > 90;
  let current = null;
  pageSections.forEach((section) => {
    const rect = section.getBoundingClientRect();
    if (rect.top <= innerHeight * 0.5 && rect.bottom > innerHeight * 0.5) current = section.id;
  });
  sectionControls.querySelectorAll('#sticky-links a').forEach((link) => {
    if (link.hash === '#' + current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
const navToggle = document.querySelector('.nav-toggle'),
  navLinks = document.querySelector('#sticky-links');
function setSectionList(open, restoreFocus = false) {
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.textContent = open ? 'Close' : 'Sections';
  sectionControls.classList.toggle('expanded', open);
  document.body.classList.toggle('section-list-open', open);
  document.querySelector('main').inert = open;
  document.querySelector('header').inert = open;
  document.querySelector('.phone-reveal').inert = open;
  if (restoreFocus) navToggle.focus({ preventScroll: true });
  if (!open) window.dispatchEvent(new Event('promptcraft-resume'));
}
navToggle.onclick = () => setSectionList(navToggle.getAttribute('aria-expanded') !== 'true');
sectionControls.addEventListener('keydown', (event) => {
  if (navToggle.getAttribute('aria-expanded') !== 'true') return;
  if (event.key === 'Escape') {
    event.preventDefault();
    setSectionList(false, true);
    return;
  }
  if (event.key === 'Tab') {
    const items = [
        sectionControls.querySelector('.nav-home'),
        navToggle,
        ...navLinks.querySelectorAll('a'),
      ],
      first = items[0],
      last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
function jump(id) {
  const target = document.getElementById(id);
  if (!target) return;
  const keyboard = document.activeElement?.matches(':focus-visible'),
    wasOpen = navToggle.getAttribute('aria-expanded') === 'true';
  document.body.classList.add('interface-visible');
  navigated = true;
  setSectionList(false);
  const top = id === 'top' ? 0 : target.getBoundingClientRect().top + window.scrollY - 74;
  window.scrollTo({ top, behavior: reduced.matches ? 'instant' : 'smooth' });
  try {
    history.replaceState(null, '', '#' + id);
  } catch {}
  updatePageNavigation();
  if (keyboard && wasOpen) {
    const label = target.querySelector('.ink-title-trigger');
    if (label) {
      const el = label.closest('.reading');
      el.dataset.focusLanding = 'true';
      label.focus({ preventScroll: true });
      delete el.dataset.focusLanding;
    } else navToggle.focus({ preventScroll: true });
  }
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-jump]');
  if (button) {
    event.preventDefault();
    jump(button.dataset.jump);
    return;
  }
  const link = event.target.closest('a[href^="#"]');
  if (link) {
    event.preventDefault();
    jump(link.getAttribute('href').slice(1));
  }
});
addEventListener('scroll', updatePageNavigation, { passive: true });
addEventListener('resize', updatePageNavigation);
updatePageNavigation();
function revealInterface() {
  document.body.classList.add('interface-visible');
}
document.addEventListener('pointermove', revealInterface, { passive: true });
document.addEventListener('pointerdown', revealInterface, { passive: true });
document.addEventListener('keydown', (e) => {
  if (['Tab', 'Enter', ' ', 'PageDown', 'ArrowDown'].includes(e.key)) revealInterface();
});
document.documentElement.addEventListener('pointerleave', () => {
  if (scrollY < innerHeight * 0.3 && !navigated)
    document.body.classList.remove('interface-visible');
});
const scrollCue = document.querySelector('.hint');
document.addEventListener('pointermove', (e) => {
  if (scrollY < innerHeight * 0.3 && !e.target.closest('a,button,dialog,.welcome')) {
    scrollCue.textContent = 'Scroll to explore · choose a section below';
    scrollCue.classList.add('visible');
  }
});

(() => {
  const flight = document.querySelector('.flight'),
    screen = flight.querySelector('canvas'),
    gl = null,
    arrival = flight.querySelector('.arrival'),
    motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!gl) {
    const paintTexture = colorImage;
    const replacement = document.createElement('canvas');
    screen.replaceWith(replacement);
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
      frameCost = 0,
      renderScale = 1,
      renderAverage = 0,
      quality = 1;
    let active = false,
      begin = 0,
      af = 0,
      births = new Map(),
      view = 'scenario',
      focus = null;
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
      scenario: { distance: 88, height: 2.8, name: 'Gentle garden curve' },
      workspace: { distance: 96, height: 3.05, name: 'Right-hand sweep' },
      lab: { distance: 104, height: 3.25, name: 'Winding S-curve' },
      guide: { distance: 92, height: 2.9, name: 'Wide left arc' },
    };
    const smooth = (u) => u * u * (3 - 2 * u);
    const info = {
      scenario: [
        'Guided Scenario',
        'Meet Maya and Pixel. Try a teaching challenge and consider what you would change.',
      ],
      workspace: [
        'Workshop',
        'Bring your activity or a rough idea. Shape something that fits your learners.',
      ],
      lab: ['Babbage’s Idea Lab', 'Find a starting point. Make it your own.'],
      guide: ['Course Guide', 'Keep your activity and the choices behind it.'],
    };
    function routeX(distance) {
      switch (view) {
        case 'workspace':
          return 2 + 4.0 * Math.sin(distance / 31) + 0.65 * Math.sin(distance / 12);
        case 'lab':
          return 2 + 3.2 * Math.sin(distance / 18) - 1.1 * Math.sin(distance / 9);
        case 'guide':
          return 2 - 4.4 * Math.sin(distance / 39) + 0.45 * Math.sin(distance / 15);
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

      if (document.querySelector('dialog').open) return;
      const interval = !returning && flight.classList.contains('settled') ? 1000 / 12 : 1000 / 30;
      if (!motion.matches && now - lastFlightFrame < interval - 1) {
        af = requestAnimationFrame(draw);
        return;
      }
      lastFlightFrame = now;
      const frameStart = performance.now();
      let W = innerWidth,
        H = innerHeight;
      renderScale = Math.min(1, 960 / W, 600 / H) * quality;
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
        journeyDestination = route.distance + 70;
      let t = motion.matches ? 1 : Math.min(1, (now - begin) / 5800),
        ease = smooth(t),
        returnProgress = returning ? Math.min(1, (now - returnBegin) / 3200) : 0;
      let travel = returning
        ? returnStartTravel + (journeyDestination - 6 - returnStartTravel) * smooth(returnProgress)
        : ease * route.distance;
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
          skyCache.radii = new Float32Array(sw * sh);
          skyCache.angles = new Float32Array(sw * sh);
          for (let yy = 0; yy < sh; yy++)
            for (let xx = 0; xx < sw; xx++) {
              const i = yy * sw + xx,
                dx = xx - sw * 0.58,
                dy = (yy - sh * 0.32) * 1.25;
              skyCache.radii[i] = Math.hypot(dx, dy);
              skyCache.angles[i] = Math.atan2(dy, dx);
            }
        }
        const bucket = motion.matches ? 0 : Math.floor(now / 200);
        if (skyCache.frame !== bucket) {
          skyCache.frame = bucket;
          const input = skyCache.input.data,
            output = skyCache.output.data;
          for (let yy = 0; yy < sh; yy++) {
            const sway = (Math.sin((yy * 0.03 * 640) / sw + skyTime) * 3 * sw) / 640;
            for (let xx = 0; xx < sw; xx++) {
              const i = yy * sw + xx,
                r = skyCache.radii[i],
                ang =
                  skyCache.angles[i] +
                  Math.sin(skyTime + (r * 0.025 * 640) / sw) * 0.085 +
                  skyTime * 0.04;
              let sx = Math.round(sw * 0.58 + Math.cos(ang) * r + sway),
                sy = Math.round(sh * 0.32 + (Math.sin(ang) * r) / 1.25);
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
          d = depth([x, y, z]),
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
        if (!closed && depth(points[points.length - 1]) >= 0.35)
          out.push(points[points.length - 1]);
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
      const destination = journeyDestination,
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
      const colors = ['#52eeff', '#ff5acb', '#ffbd49', '#9df76e', '#b08bff', '#50b7ff'];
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
          if (!corridorClear(x, (worldRow + 1) * 4, a, b)) continue;
          const bounds = [
            project(x - 2, 0, z - 2),
            project(x + 2, 0, z - 2),
            project(x - 2, 5, z + 2),
            project(x + 2, 5, z + 2),
          ];
          if (z > 4 && (bounds.every((p) => p[0] < -80) || bounds.every((p) => p[0] > W + 80)))
            continue;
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
        for (const key of births.keys())
          if (Number(key.split(':')[1]) < earliest) births.delete(key);
      }
      reflections.sort((a, b) => b.d - a.d);
      for (const effect of reflections) effect.render();
      groundShadows.sort((a, b) => b.d - a.d);
      for (const effect of groundShadows) effect.render();
      commands.sort((a, b) => b.d - a.d);
      for (const command of commands) command.render();
      collect = false;
      frameCost = performance.now() - frameStart;
      renderAverage = renderAverage ? renderAverage * 0.9 + frameCost * 0.1 : frameCost;
      if (!flight.dataset.sampleAt || now - Number(flight.dataset.sampleAt) > 500) {
        flight.dataset.sampleAt = String(Math.round(now));
        flight.dataset.renderMs = renderAverage.toFixed(1);
        flight.dataset.drawCommands = String(commands.length);
        flight.dataset.resolution = rw + '×' + rh;
        if (now - begin > 1800 && renderAverage > 32 && quality > 0.85)
          quality = Math.max(0.85, quality - 0.075);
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
          returnRevealing = true;
          returnRevealStart = now;
          flight.dataset.cameraMode = 'revealing';
          flight.style.pointerEvents = 'none';
          document.body.classList.remove('flying');
          syncJourneyBackground(false);
          window.scrollTo({ top: originScrollY, behavior: 'instant' });
          window.dispatchEvent(new Event('promptcraft-resume'));
        }
      } else if (t >= 1 && !flight.classList.contains('settled')) {
        flight.classList.add('settled');
        const menu = view === 'workspace' ? 'workshop.html' : 'scenario-menu.html';
        try {
          sessionStorage.setItem('promptcraft-painting-return-' + view, String(originScrollY));
        } catch {}
        active = false;
        const destination = new URL(menu, location.href);
        if (new URLSearchParams(location.search).get('mockBabbage') === '1')
          destination.searchParams.set('mockBabbage', '1');
        location.assign(destination.href);
        return;
      }
      if (!motion.matches || returnRevealing) af = requestAnimationFrame(draw);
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
      active = false;
      returning = false;
      returnRevealing = false;
      cancelAnimationFrame(af);
      flight.hidden = true;
      flight.classList.remove('on', 'settled', 'returning');
      flight.style.opacity = '';
      flight.style.pointerEvents = '';
      flight.querySelector('.flight-home').disabled = false;
      document.body.classList.remove('flying');
      syncJourneyBackground(false);
      window.scrollTo({ top: originScrollY, behavior: 'instant' });
      window.dispatchEvent(new Event('promptcraft-resume'));
      flight.dataset.cameraMode = 'closed';
      focus?.focus({ preventScroll: true });
    }
    function returnToPainting() {
      if (!active || returning || returnRevealing) return;
      if (motion.matches) {
        finishClose();
        return;
      }
      returning = true;
      returnBegin = performance.now();
      returnStartTravel = currentTravel;
      returnStartHorizon = currentHorizon;
      returnStartHeight = currentHeight;
      flight.classList.remove('settled');
      flight.classList.add('returning');
      flight.querySelector('.flight-home').disabled = true;
      flight.focus({ preventScroll: true });
      flight.querySelector('.flight-hint').textContent = 'Returning through the light';
      cancelAnimationFrame(af);
      lastFlightFrame = 0;
      af = requestAnimationFrame(draw);
    }
    window.addEventListener('pageshow', () => {
      if (!active && document.body.classList.contains('flying')) finishClose();
    });
    flight.querySelector('.flight-home').onclick = returnToPainting;
    // Introduction menus return through the same light, without another outward trip.
    const returnRequest = new URL(location.href).searchParams.get('returnToPainting');
    if (['scenario', 'workspace'].includes(returnRequest))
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
        flight.classList.remove('settled', 'returning');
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
    arrival.querySelector('button').onclick = () => openReview(view);
    document.addEventListener('keydown', (e) => {
      if (active && e.key === 'Tab') {
        e.preventDefault();
        const back = flight.querySelector('.flight-home');
        (back.disabled ? flight : back).focus({ preventScroll: true });
      }
      if (e.key === 'Escape' && active && !document.querySelector('dialog').open) finishClose();
    });
    document.addEventListener(
      'click',
      (e) => {
        let b = e.target.closest('[data-open]');
        if (!b || !['scenario', 'workspace'].includes(b.dataset.open)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        view = b.dataset.open;
        focus = b;
        originScrollY = window.scrollY;
        returning = false;
        returnRevealing = false;
        currentTravel = 0;
        currentHorizon = 0.6;
        currentHeight = routes[view].height;
        arrival.dispatchEvent(new Event('promptcraft-ink-reset'));
        (arrival.querySelector('h2 .ink-title-text') || arrival.querySelector('h2')).textContent =
          info[view][0];
        arrival.querySelector('p').textContent = info[view][1];
        flight.hidden = false;
        flight.style.opacity = '';
        flight.style.pointerEvents = '';
        flight.classList.remove('settled', 'returning');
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
    return;
  }
})();

// A paper note opens on hover, touch, or keyboard. No ink renderer or animation loop.
(() => {
  document.querySelectorAll('.reading,.arrival').forEach((el, index) => {
    el.classList.add('paper-note');
    el.style.setProperty('--paper-turn', [-0.35, 0.4, -0.2, 0.3, -0.3, 0][index] + 'deg');
    const title = el.querySelector('h2');
    if (!title) return;
    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'ink-title-text ink-title-trigger paper-title';
    label.textContent = title.textContent;
    label.setAttribute('aria-expanded', 'false');
    title.textContent = '';
    title.append(label);
    const detail = document.createElement('div');
    detail.className = 'menu-detail';
    detail.id = 'menu-detail-' + index;
    label.setAttribute('aria-controls', detail.id);
    const inner = document.createElement('div');
    inner.className = 'paper-detail-content';
    for (const child of [...el.children]) if (child !== title) inner.append(child);
    detail.append(inner);
    el.append(detail);
    function open() {
      el.classList.add('paper-open');
      label.setAttribute('aria-expanded', 'true');
      detail.inert = false;
      detail.setAttribute('aria-hidden', 'false');
    }
    function reset() {
      el.classList.remove('paper-open');
      label.setAttribute('aria-expanded', 'false');
      detail.inert = true;
      detail.setAttribute('aria-hidden', 'true');
    }
    reset();
    el.addEventListener('pointerenter', open);
    if (el.classList.contains('arrival')) el.addEventListener('pointermove', open);
    label.addEventListener('click', open);
    el.addEventListener('focusin', (e) => {
      if (el.dataset.focusLanding !== 'true' && e.target.matches(':focus-visible')) open();
    });
    el.addEventListener('promptcraft-ink-reset', reset);
  });
})();

// Information shares the original painting. Only the two main branches enter the circuit journey.
(() => {
  const dialog = document.querySelector('dialog'),
    body = document.querySelector('#dialog-body');
  let lastInfoFocus = null,
    launchPath = null,
    tab = 'about',
    indices = { about: 0, play: 0 };
  const pages = {
    about: [
      [
        'About PromptCraft',
        'A creative instructional-design playground for online higher education instructors. Rethink a familiar activity, try another approach, and explain the choices behind your design. Pixel guides, Babbage offers possibilities, and Maya brings a simulated student perspective. You make the decisions.',
      ],
      [
        'Meet the developer',
        'Shanel Lara Locke, MFA, is an instructional designer in the Teaching & Learning Center at Great Falls College Montana State University. PromptCraft brings together her work in faculty development, online course design, digital accessibility, and thoughtful AI use.',
      ],
      [
        'Graduate work',
        'PromptCraft is connected to Shanel’s Education Specialist work at Montana State University. The proposed study examines educators’ instructional-design reasoning through choices, explanations, revisions, and reflections. Playing or testing does not enroll you in research. Effectiveness has not been established.',
      ],
      [
        'An independent project',
        'PromptCraft is Shanel’s educational and scholarly project. Its content does not necessarily represent official positions of Great Falls College MSU, Montana State University, or the Montana University System. The painting opens the same working design studio, Idea Lab, and Course Guide.',
      ],
    ],
    play: [
      [
        'Choose your path',
        'Guided Scenario begins with Pixel’s example. Read the dialogue, consider Maya’s experience, and make a teaching choice. Creative Workspace starts with your own activity or rough idea. Both paths use Explore, Build, and Review. Idea Lab offers sample starting points.',
      ],
      [
        'Shape your activity',
        'Compare Babbage’s sketches with your learning goal and constraints. Keep, combine, revise, or reject suggestions. In Build, write student directions and plan timing, access, workload, and feedback. Maya’s optional simulated student perspective can help you spot unclear expectations.',
      ],
      [
        'Review and save',
        'Explain what you kept or changed and why. Review your activity and download its Course Guide. Each path saves separately in your browser. Download a project backup before changing devices. AI feedback uses Chat MT AI. Keep identifying student information out of requests.',
      ],
    ],
  };
  window.openInfo = function () {
    lastInfoFocus = document.activeElement;
    launchPath = null;
    tab = new URLSearchParams(location.search).get('info') === 'play' ? 'play' : 'about';
    indices = { about: 0, play: 0 };
    dialog.classList.add('info-dialog');
    dialog.setAttribute('aria-labelledby', 'info-title');
    dialog.querySelector('.close').setAttribute('aria-label', 'Close information');
    document.body.classList.add('info-open');
    body.innerHTML =
      '<div class="info-layout"><div class="info-art" aria-label="Interactive painting"><img class="info-painting" alt="" src="assets/living-painting/guide-painting.webp"><span class="info-art-help" aria-hidden="true">Move across the painting to reveal</span><button class="info-white" aria-pressed="false">Reveal white</button></div><div class="info-copy"><nav class="info-tabs" role="tablist" aria-label="Information"><button class="info-tab" id="info-tab-about" role="tab" aria-controls="info-panel" data-info-tab="about">About PromptCraft</button><button class="info-tab" id="info-tab-play" role="tab" aria-controls="info-panel" data-info-tab="play">How to play</button></nav><div class="info-pane" id="info-panel" role="tabpanel"><nav class="info-topics" aria-label="About topics"></nav><section class="info-page" aria-labelledby="info-title"></section></div></div></div>';
    body.querySelector('.info-copy').append(dialog.querySelector('.close'));
    const tabButtons = [...body.querySelectorAll('[data-info-tab]')];
    tabButtons.forEach((b, i) => {
      b.onclick = () => {
        tab = b.dataset.infoTab;
        renderInfo(true);
      };
      b.onkeydown = (e) => {
        let next = i;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') next = 1 - i;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = 1;
        else return;
        e.preventDefault();
        tab = tabButtons[next].dataset.infoTab;
        renderInfo(false);
        tabButtons[next].focus();
      };
    });
    const white = body.querySelector('.info-white');
    white.onclick = () => {
      document.querySelector('.phone-reveal').click();
      syncWhite();
    };
    function syncWhite() {
      const control = document.querySelector('.phone-reveal'),
        on = control.getAttribute('aria-pressed') === 'true';
      white.setAttribute('aria-pressed', String(on));
      white.textContent = on ? 'Show painting' : 'Reveal white';
      white.parentElement.classList.toggle('guide-live-art', on);
    }
    syncWhite();
    renderInfo(false);
    dialog.showModal();
    body.querySelector('h2').focus({ preventScroll: true });
    window.dispatchEvent(new Event('promptcraft-resume'));
  };
  function renderInfo(focus) {
    const page = body.querySelector('.info-page');
    if (!page) return;
    const index = indices[tab],
      items = pages[tab],
      item = items[index],
      last = index === items.length - 1;
    const labels =
      tab === 'about'
        ? ['Purpose', 'Creator', 'Research', 'Project status']
        : ['Choose a path', 'Shape an activity', 'Review and save'];
    const topics = body.querySelector('.info-topics');
    topics.setAttribute('aria-label', tab === 'about' ? 'About topics' : 'How to play topics');
    topics.innerHTML = labels
      .map(
        (label, i) =>
          '<button type="button" data-info-topic="' +
          i +
          '"' +
          (i === index ? ' aria-current="step"' : '') +
          '>' +
          label +
          '</button>',
      )
      .join('');
    topics.querySelectorAll('button').forEach(
      (b) =>
        (b.onclick = () => {
          indices[tab] = Number(b.dataset.infoTopic);
          renderInfo(true);
        }),
    );
    body.querySelector('.info-pane').setAttribute('aria-labelledby', 'info-tab-' + tab);
    body.querySelectorAll('[data-info-tab]').forEach((b) => {
      const selected = tab === b.dataset.infoTab;
      b.setAttribute('aria-selected', String(selected));
      b.tabIndex = selected ? 0 : -1;
      if (selected) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    page.innerHTML =
      '<h2 id="info-title" tabindex="-1"></h2><div class="info-description"></div><div class="info-actions"><button class="info-back" data-info-back' +
      (index === 0 ? ' disabled' : '') +
      '>Back</button><span class="info-position" aria-label="Page ' +
      (index + 1) +
      ' of ' +
      items.length +
      '">' +
      (index + 1) +
      ' of ' +
      items.length +
      '</span><button class="info-primary" data-info-next' +
      (last && tab === 'play' ? ' hidden' : '') +
      '>' +
      (last ? (tab === 'about' ? 'How to play' : 'Return to menu') : 'Next') +
      '</button></div>';
    const intro = tab === 'about' && index === 0;
    page.classList.toggle('guide-introduction', intro);
    page.querySelector('h2').textContent = intro
      ? 'Good teaching leaves room to rethink.'
      : item[0];
    const sentences = item[1].match(/[^.!?]+[.!?]+(?:[’”])?|[^.!?]+$/g) || [item[1]],
      lead =
        tab === 'about' && index === 1
          ? sentences.splice(0, 1).join('')
          : sentences.splice(0, Math.min(2, sentences.length - 1)).join('');
    for (const text of [lead, sentences.join('')].filter(Boolean)) {
      const p = document.createElement('p');
      p.textContent = text.trim();
      page.querySelector('.info-description').append(p);
    }
    if (intro) {
      const introText =
        'PromptCraft is a place to try a different approach to an online activity. Test an idea, consider a student’s experience, and decide what fits your course.';
      const description = page.querySelector('.info-description');
      description.replaceChildren(
        Object.assign(document.createElement('p'), { textContent: introText }),
      );
      const choices = document.createElement('div');
      choices.className = 'guide-choices';
      choices.innerHTML =
        '<section><h3>Try a scenario</h3><p>Meet Maya and Pixel. Make a choice and see what changes.</p><button type="button" class="info-primary" data-guide-start="scenario">Try a scenario</button></section><section><h3>Bring your activity</h3><p>Start with an assignment you know and shape another possibility.</p><button type="button" class="guide-secondary" data-guide-start="workspace">Open the workspace</button></section>';
      description.after(choices);
      choices.querySelectorAll('[data-guide-start]').forEach(
        (b) =>
          (b.onclick = () => {
            launchPath = b.dataset.guideStart;
            dialog.close();
          }),
      );
      page.querySelector('.info-actions').hidden = true;
    }
    page.querySelector('[data-info-next]').onclick = () => {
      if (last) {
        if (tab === 'play') {
          dialog.close();
          return;
        }
        tab = 'play';
        indices.play = 0;
      } else indices[tab]++;
      renderInfo(true);
    };
    page.querySelector('[data-info-back]').onclick = () => {
      if (indices[tab] > 0) {
        indices[tab]--;
        renderInfo(true);
      }
    };
    if (focus) page.querySelector('h2').focus({ preventScroll: true });
  }
  dialog.addEventListener('close', () => {
    if (!dialog.classList.contains('info-dialog')) return;
    dialog.classList.remove('info-dialog');
    dialog.removeAttribute('aria-labelledby');
    dialog.querySelector('.close').setAttribute('aria-label', 'Close preview');
    document.body.classList.remove('info-open');
    dialog.prepend(dialog.querySelector('.close'));
    body.innerHTML = '';
    lastInfoFocus?.focus({ preventScroll: true });
    window.dispatchEvent(new Event('promptcraft-resume'));
    const path = launchPath;
    launchPath = null;
    if (path) {
      const trigger = document.querySelector('main [data-open=' + path + ']');
      if (trigger) trigger.click();
      else openReview(path);
    }
  });
})();

if (new URLSearchParams(location.search).get('info')) {
  openInfo();
}
