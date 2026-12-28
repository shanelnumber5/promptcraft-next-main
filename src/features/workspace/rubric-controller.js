import { generateRubric } from './rubric-service.js';
import { rubricForState } from './rubric-model.js';

const fingerprint = (state) =>
  JSON.stringify([
    state.design.revision,
    state.teacher.learningGoal,
    state.teacher.mustStay,
    state.workspace.studentContribution,
    state.creative.rubric.title,
    state.creative.rubric.submission,
    state.creative.rubric.criteria,
    state.creative.rubric.total,
    state.creative.rubric.rows,
  ]);

// Rubrics update independently of the editor and never install a stale response.
export function createRubricController({ getState, save, render, generate = generateRubric }) {
  let request = null,
    sequence = 0,
    status = '',
    error = '';
  const cancel = () => {
    sequence++;
    request?.abort();
    request = null;
    status = '';
    error = '';
  };
  async function ensure(force = false) {
    const source = getState(),
      rubric = source.creative.rubric;
    if (!source.design.revision.trim()) return;
    if (!force && rubric.rows.length && rubric.basis === source.design.revision) return;
    const context = fingerprint(source);
    if (request?.context === context) return;
    cancel();
    const abort = new AbortController(),
      version = ++sequence;
    abort.context = context;
    request = abort;
    status = 'Updating rubric…';
    error = '';
    const snapshot = structuredClone(source);
    render();
    try {
      const rows = await generate(snapshot, {
        signal: AbortSignal.any([abort.signal, AbortSignal.timeout(180000)]),
      });
      if (
        abort.signal.aborted ||
        version !== sequence ||
        source !== getState() ||
        context !== fingerprint(source)
      )
        return;
      Object.assign(rubric, {
        rows,
        basis: source.design.revision,
        confirmed: true,
        requested: true,
        title: rubricForState(snapshot).title,
        submission: rubricForState(snapshot).submission,
      });
      if (!snapshot.creative.rubric.criteria.trim())
        rubric.criteria = rows.map((row) => row.name).join('\n');
      if (!source.workspace.assignmentTitle?.trim() && rows.assignmentTitle)
        source.workspace.assignmentTitle = rows.assignmentTitle;
      rubric.title = rubricForState(source).title;
      save();
    } catch (failure) {
      if (
        !abort.signal.aborted &&
        version === sequence &&
        source === getState() &&
        context === fingerprint(source)
      )
        error = failure.message || 'Rubric unavailable. Your activity is saved.';
    } finally {
      if (version === sequence) {
        request = null;
        status = '';
        if (source === getState()) render();
      }
    }
  }
  return {
    ensure,
    cancel,
    get pending() {
      return Boolean(request);
    },
    get status() {
      return status;
    },
    get error() {
      return error;
    },
  };
}
