// Derive a white relief from the current brushwork once, before animating the mask.
function makeRelief(image, reference) {
  const layer = document.createElement('canvas');
  const scale = Math.min(1, 2048 / Math.max(image.naturalWidth, image.naturalHeight));
  const w = (layer.width = Math.round(image.naturalWidth * scale));
  const h = (layer.height = Math.round(image.naturalHeight * scale));
  const context = layer.getContext('2d');
  context.drawImage(image, 0, 0, w, h);
  const pixels = context.getImageData(0, 0, w, h);
  const data = pixels.data;
  const heights = new Uint8Array(w * h);
  for (let i = 0; i < heights.length; i++) {
    heights[i] = (data[i * 4] + 2 * data[i * 4 + 1] + data[i * 4 + 2]) / 4;
  }
  // Transfer only the main relief's color distribution, keeping the guide's shapes.
  const sample = document.createElement('canvas');
  sample.width = sample.height = 256;
  const brush = sample.getContext('2d');
  brush.drawImage(reference, 0, 0, 256, 256);
  const colors = brush.getImageData(0, 0, 256, 256).data;
  const shades = new Uint8ClampedArray(heights.length);
  const counts = new Uint32Array(256);
  for (let i = 0; i < heights.length; i++) {
    const slope =
      heights[Math.max(0, i - w - 1)] - heights[Math.min(heights.length - 1, i + w + 1)];
    shades[i] = 96 + heights[i] * 0.25 + Math.tanh(slope / 55) * 95;
    counts[shades[i]]++;
  }
  for (let channel = 0; channel < 3; channel++) {
    const tones = new Uint8Array(colors.length / 4);
    for (let i = 0; i < tones.length; i++) tones[i] = colors[4 * i + channel];
    tones.sort();
    let rank = 0;
    const palette = counts.map((count) => {
      const quantile = (rank + count / 2) / shades.length;
      rank += count;
      return tones[Math.round(quantile * (tones.length - 1))];
    });
    for (let i = 0; i < shades.length; i++) data[i * 4 + channel] = palette[shades[i]];
  }
  context.putImageData(pixels, 0, 0);
  return layer;
}
export function mountPaintingSurface(art = null) {
  const controller = new AbortController();
  const { signal } = controller;
  const host = art || document;
  const toggle = art || document.querySelector('.phone-reveal');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
    canvas = art ? art.querySelector('canvas') : document.querySelector('#water-scene'),
    ctx = canvas.getContext('2d'),
    colorImage = art ? art.querySelector('img') : document.querySelector('.color img');
  const reliefSource = art?.dataset.relief;
  let whiteImage = document.querySelector('.white img');
  if (reliefSource || !whiteImage) {
    whiteImage = new Image();
    whiteImage.src = reliefSource || 'assets/living-painting/relief.webp';
  }
  const rippleScale = art ? 0.45 : 1;
  const mask = document.createElement('canvas'),
    maskCtx = mask.getContext('2d'),
    softMask = document.createElement('canvas'),
    softCtx = softMask.getContext('2d');
  let guidePlacement;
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
    locked = false,
    ready = false;
  let ripples = [];
  function resize() {
    w = art ? art.clientWidth : innerWidth;
    h = art ? art.clientHeight : innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 1, Math.sqrt(1000000 / (w * h)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    // Only the soft edges need blurring. Use two mask pixels per blur radius.
    for (const c of [mask, softMask]) {
      c.width = Math.ceil(w / (6 * rippleScale));
      c.height = Math.ceil(h / (6 * rippleScale));
    }
    if (art && ready) guidePlacement = placement(colorImage);
    draw();
  }
  function placement(img) {
    if (art) {
      const scale = Math.max(w / colorImage.naturalWidth, h / colorImage.naturalHeight);
      const width = colorImage.naturalWidth * scale,
        height = colorImage.naturalHeight * scale;
      const [horizontal, vertical] = getComputedStyle(colorImage)
        .objectPosition.split(' ')
        .map(parseFloat);
      return {
        width,
        height,
        left: ((w - width) * horizontal) / 100,
        top: ((h - height) * vertical) / 100,
      };
    }
    const scale = Math.max(w / img.naturalWidth, (h * 1.5) / img.naturalHeight);
    return { scale, left: (w - img.naturalWidth * scale) / 2 + px, top: shift };
  }
  function imageLayer(c, img) {
    const p = guidePlacement || placement(img);
    if (art) return c.drawImage(img, p.left, p.top, p.width, p.height);
    c.drawImage(img, p.left, p.top, img.naturalWidth * p.scale, img.naturalHeight * p.scale);
  }
  function render(time) {
    raf = 0;
    if (
      !ready ||
      (!art && document.body.classList.contains('info-open')) ||
      document.hidden ||
      document.body.classList.contains('flying') ||
      document.body.classList.contains('section-list-open')
    )
      return;
    const ease = reduced.matches ? 1 : 0.14;
    x += (tx - x) * ease;
    y += (ty - y) * ease;
    r += (targetR - r) * ease;
    const desired = art ? 0 : -Math.min(h * 0.44, scrollY * 0.1);
    shift += (desired - shift) * ease;
    px += ((reduced.matches ? 0 : (tx / w - 0.5) * 10) - px) * ease;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ripples = ripples.filter((q) => time - q.t < 6500);
    if (locked) {
      ctx.clearRect(0, 0, w, h);
      imageLayer(ctx, whiteImage);
    } else if (ripples.length || (reduced.matches && r > 0.5)) {
      maskCtx.setTransform(mask.width / w, 0, 0, mask.height / h, 0, 0);
      maskCtx.clearRect(0, 0, w, h);
      if (reduced.matches) {
        const gradient = maskCtx.createRadialGradient(x, y, 0, x, y, r);
        gradient.addColorStop(0, '#fff');
        gradient.addColorStop(0.7, '#fff');
        gradient.addColorStop(1, 'transparent');
        maskCtx.fillStyle = gradient;
        maskCtx.fillRect(0, 0, w, h);
      } else {
        for (const q of ripples) {
          const life = (time - q.t) / 6500;
          if (life < 0) continue;
          for (let n = 0; n < 3; n++) {
            const progress = life - n * 0.09;
            if (progress < 0 || progress > 1) continue;
            const radius = (45 + progress * 850) * rippleScale,
              alpha = Math.pow(1 - progress, 0.7) * 0.98;
            maskCtx.strokeStyle = 'rgba(255,255,255,' + alpha + ')';
            maskCtx.lineWidth = (75 + 95 * (1 - progress)) * rippleScale;
            maskCtx.beginPath();
            maskCtx.ellipse(q.x, q.y, radius, radius * 0.72, 0, 0, Math.PI * 2);
            maskCtx.stroke();
          }
        }
        softCtx.clearRect(0, 0, mask.width, mask.height);
        softCtx.filter = 'blur(2px)';
        softCtx.drawImage(mask, 0, 0);
      }
      // Composite in place. The guide's color layer is already in the DOM.
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(reduced.matches ? mask : softMask, 0, 0, w, h);
      ctx.globalCompositeOperation = 'source-in';
      imageLayer(ctx, whiteImage);
      ctx.globalCompositeOperation = 'source-over';
      if (!reduced.matches) {
        for (const q of ripples) {
          const life = (time - q.t) / 6500;
          if (life < 0) continue;
          ctx.strokeStyle = 'rgba(248,243,232,' + (1 - life) * 0.12 + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.ellipse(
            q.x,
            q.y,
            (45 + life * 850) * rippleScale,
            (32 + life * 612) * rippleScale,
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
      }
    } else ctx.clearRect(0, 0, w, h);
    if (!art && !locked) {
      ctx.globalCompositeOperation = 'destination-over';
      imageLayer(ctx, colorImage);
      ctx.globalCompositeOperation = 'source-over';
    }
    const moving =
      Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(targetR - r) + Math.abs(desired - shift) > 0.3;
    if ((!art && moving) || (ripples.length && !reduced.matches && !locked))
      raf = requestAnimationFrame(render);
  }
  function draw() {
    if (!raf) raf = requestAnimationFrame(render);
  }
  if (!art)
    addEventListener('promptcraft-resume', () => {
      draw();
    });
  host.addEventListener(
    'pointermove',
    (e) => {
      if (
        e.pointerType === 'touch' ||
        (art && locked) ||
        (!art && document.body.classList.contains('info-open')) ||
        document.body.classList.contains('flying') ||
        document.body.classList.contains('section-list-open')
      )
        return;
      const rect = art?.getBoundingClientRect();
      tx = e.clientX - (rect?.left || 0);
      ty = e.clientY - (rect?.top || 0);
      const interactive =
        !art && e.target.closest('a,button,textarea,dialog,.reading,.welcome,header');
      targetR = interactive ? 0 : Math.min(w * 0.31, 330) * rippleScale;
      if (
        !interactive &&
        !reduced.matches &&
        (ripples.length === 0 || performance.now() - ripples[ripples.length - 1].t > 320)
      )
        ripples.push({ x: tx, y: ty, t: performance.now() });
      if (ripples.length > 6) ripples.shift();
      draw();
    },
    { signal },
  );
  host.addEventListener(
    art ? 'pointerleave' : 'pointerout',
    (e) => {
      if (art || !e.relatedTarget) {
        targetR = 0;
        draw();
      }
    },
    { signal },
  );
  if (!art)
    addEventListener(
      'scroll',
      () => {
        draw();
      },
      { passive: true },
    );
  const observer = art && new ResizeObserver(resize);
  if (observer) observer.observe(art);
  addEventListener('resize', resize, { signal });
  reduced.addEventListener('change', draw, { signal });
  document.addEventListener('visibilitychange', draw, { signal });
  toggle.onclick = () => {
    locked = !locked;
    if (art) {
      ripples = [];
      art.classList.toggle('show-texture', locked);
    }
    tx = w / 2;
    ty = h / 2;
    targetR = locked ? Math.hypot(w, h) : 0;
    if (!art) toggle.textContent = locked ? 'Show painting' : 'Reveal white';
    toggle.setAttribute('aria-pressed', locked);
    draw();
  };
  Promise.all([colorImage.decode(), whiteImage.decode()])
    .then(() => {
      if (signal.aborted) return;
      if (art && !reliefSource) whiteImage = makeRelief(colorImage, whiteImage);
      ready = true;
      resize();
    })
    .catch(() => {
      if (art) {
        art.disabled = true;
        return;
      }
      document.querySelectorAll('.world>.layer').forEach((n) => (n.style.display = 'block'));
      document.querySelector('.white').style.display = 'none';
      canvas.style.display = 'none';
    });
  return () => {
    controller.abort();
    observer?.disconnect();
    cancelAnimationFrame(raf);
  };
}
