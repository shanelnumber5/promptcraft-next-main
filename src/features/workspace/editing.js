import { assignmentContext } from '../design/babbage-client.js';
import { syncDraftAssignment } from '../design/content.js';
import { invalidateWorkspaceApproval } from './approval.js';
import { aiUseOptions, MAX_WORKSPACE_TEXT, workspacePlanningFields } from './config.js';
import { rubricForState } from './rubric-model.js';

// Apply a known field edit without owning DOM controls, persistence or rendering.
export function editWorkspaceField(state, { scope, field, value }) {
  const previousContext = assignmentContext(state);
  let movedDraft = false;
  let preserveAnswers = false;
  if (scope === 'workspace') {
    if (!['sourceKind', ...workspacePlanningFields, 'studentNeeds'].includes(field)) return null;
    state.workspace[field] = String(value).slice(0, MAX_WORKSPACE_TEXT);
    if (field === 'assignmentTitle') state.creative.rubric.title = rubricForState(state).title;
    preserveAnswers = workspacePlanningFields.includes(field);
    if (preserveAnswers) state.babbage.context = assignmentContext(state);
  } else if (scope === 'design' && Object.hasOwn(state.design, field)) state.design[field] = value;
  else if (scope === 'teacher' && Object.hasOwn(state.teacher, field)) {
    const previousAI = state.teacher.aiUse;
    state.teacher[field] = value;
    if (field === 'aiUse') {
      const oldChoice =
        state.workspace.aiUseChoice ||
        aiUseOptions.find(
          ([choice]) => previousAI === choice || previousAI.startsWith(choice + '\n'),
        )?.[0] ||
        '';
      state.workspace.aiUseChoice = value;
      const detail =
        oldChoice && previousAI.startsWith(oldChoice)
          ? previousAI.slice(oldChoice.length).trim()
          : previousAI;
      if (detail) state.teacher.aiUse = value + '\n' + detail;
    }
    if (typeof value === 'string' && value.trim() && Object.hasOwn(state.teacher, field + 'Unsure'))
      state.teacher[field + 'Unsure'] = false;
    movedDraft = Boolean(
      state.design.revision.trim() && state.design.sourceDirections !== state.teacher.directions,
    );
    syncDraftAssignment(state.teacher, state.design);
  } else return null;
  invalidateWorkspaceApproval(state, previousContext);
  return {
    movedDraft,
    preserveAnswers,
    rerender: movedDraft || (scope === 'workspace' && field === 'sourceKind'),
  };
}
