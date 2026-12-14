// One owner for active consultations and delayed rubric work across a studio mount.
export function createWorkspaceRequestLifecycle({
  getState,
  ai,
  reviews,
  rubrics,
  revisions,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
}) {
  let timer = null;
  let sequence = 0;
  function cancelScheduledRubric() {
    sequence++;
    if (timer !== null) clearTimer(timer);
    timer = null;
  }
  function scheduleRubric() {
    cancelScheduledRubric();
    const source = getState();
    const version = sequence;
    timer = setTimer(() => {
      if (version !== sequence) return;
      timer = null;
      if (source === getState()) void rubrics.ensure();
    }, 700);
  }
  function cancel() {
    cancelScheduledRubric();
    const request = ai.requestController;
    ai.requestController = null;
    ai.pending = false;
    request?.abort();
    revisions.cancel();
    reviews.cancel();
    rubrics.cancel();
  }
  return { scheduleRubric, cancel };
}
