import { emptyRubric, rubricLimits } from './rubric-model.js';

const validIndex = (index, count) => Number.isInteger(index) && index >= 0 && index < count;

// State-only edits can be reused by any rubric UI without DOM or save ownership.
export function editRubric(state, edit) {
  const rubric = (state.creative.rubric ||= emptyRubric());
  if (edit.kind === 'criterion') {
    const names = rubric.criteria.split('\n');
    if (!validIndex(edit.index, names.length)) return false;
    names[edit.index] = edit.value.slice(0, rubricLimits.name);
    rubric.criteria = names.join('\n');
    rubric.confirmed = false;
  } else if (edit.kind === 'parameter') {
    if (!['title', 'submission', 'total', 'criteria'].includes(edit.field)) return false;
    rubric[edit.field] = edit.value.slice(0, rubricLimits.text);
    rubric.confirmed = false;
  } else if (edit.kind === 'row') {
    if (!validIndex(edit.index, rubric.rows.length)) return false;
    const row = rubric.rows[edit.index];
    if (edit.field === 'ratings') {
      if (!validIndex(edit.rating, row.ratings.length)) return false;
      row.ratings[edit.rating] = edit.value.slice(0, rubricLimits.text);
    } else if (['name', 'description'].includes(edit.field))
      row[edit.field] = edit.value.slice(0, rubricLimits.text);
    else if (edit.field === 'points' && Number.isInteger(edit.value) && edit.value > 0) {
      row.points = Math.min(rubricLimits.points, edit.value);
      rubric.total = String(rubric.rows.reduce((sum, item) => sum + item.points, 0));
    } else return false;
  } else if (edit.kind === 'add' || edit.kind === 'remove') {
    const names = rubric.criteria.split('\n');
    if (edit.kind === 'remove') {
      if (!validIndex(edit.index, names.length)) return false;
      names.splice(edit.index, 1);
    } else {
      if (names.length >= rubricLimits.criteria) return false;
      names.push('');
    }
    rubric.criteria = names.join('\n');
    rubric.confirmed = false;
  } else return false;
  return true;
}
