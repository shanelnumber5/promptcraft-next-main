// Reserve the app's actual bottom spacing so a fixed-height panel does not
// create a second page scrollbar at desktop sizes.
export function fitViewportPanel(app, selector, property, viewport = window) {
  const panel = app.querySelector(selector);
  if (!panel) return;
  const style = viewport.getComputedStyle(app);
  const bottom = (parseFloat(style.marginBottom) || 0) + (parseFloat(style.paddingBottom) || 0);
  const visual = viewport.visualViewport;
  const top =
    panel.getBoundingClientRect().top + (viewport.scrollY || 0) - (visual?.offsetTop || 0);
  const height = visual?.height ?? viewport.innerHeight;
  panel.style.setProperty(property, `${Math.max(0, Math.floor(height - top - bottom))}px`);
}

// Coalesce resize/orientation/keyboard changes and remove listeners on departure.
export function observeViewportLayout(app, fit, viewport = window) {
  let frame = null;
  let disposed = false;
  const schedule = () => {
    if (disposed || frame !== null) return;
    frame = viewport.requestAnimationFrame(() => {
      frame = null;
      if (!disposed) fit(app, viewport);
    });
  };
  const dispose = () => {
    disposed = true;
    if (frame !== null) viewport.cancelAnimationFrame(frame);
    viewport.removeEventListener('resize', schedule);
    viewport.visualViewport?.removeEventListener('resize', schedule);
    viewport.visualViewport?.removeEventListener('scroll', schedule);
    viewport.removeEventListener('pagehide', onPageHide);
    viewport.removeEventListener('pageshow', schedule);
  };
  const onPageHide = (event) => {
    if (!event.persisted) dispose();
  };
  viewport.addEventListener('resize', schedule);
  viewport.visualViewport?.addEventListener('resize', schedule);
  viewport.visualViewport?.addEventListener('scroll', schedule);
  viewport.addEventListener('pagehide', onPageHide);
  viewport.addEventListener('pageshow', schedule);
  app.ownerDocument.fonts?.ready.then(schedule);
  return dispose;
}
