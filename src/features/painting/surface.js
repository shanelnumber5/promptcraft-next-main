export function mountPaintingSurface() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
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
    locked = false,
    ready = false;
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
      imageLayer(surfaceCtx, whiteImage);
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
      draw();
    }
  });
  addEventListener(
    'scroll',
    () => {
      draw();
    },
    { passive: true },
  );
  addEventListener('resize', resize);
  reduced.addEventListener('change', draw);
  document.addEventListener('visibilitychange', () => {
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
}
