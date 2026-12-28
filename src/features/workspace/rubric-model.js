export const rubricLimits = Object.freeze({
  criteria: 8,
  name: 200,
  text: 2000,
  points: 10000,
  basis: 24000,
});

export const emptyRubric = () => ({
  title: 'Assignment rubric',
  requested: null,
  submission: '',
  criteria: '',
  total: '100',
  confirmed: false,
  basis: '',
  rows: [],
});

export function assignmentName(state) {
  const explicit = state.workspace?.assignmentTitle?.trim();
  if (explicit) return explicit;
  const legacy = state.creative?.rubric?.title?.trim();
  return legacy && legacy !== 'Assignment rubric'
    ? legacy.replace(/\s+rubric$/i, '')
    : 'Your activity';
}

export function rubricForState(state) {
  const rubric = state.creative?.rubric || emptyRubric();
  const name = assignmentName(state);
  return {
    ...rubric,
    title: name === 'Your activity' ? rubric.title : name + ' rubric',
    submission:
      state.workspace?.studentContribution?.trim() ||
      rubric.submission ||
      state.design.revision ||
      state.teacher.directions,
  };
}

export function restoreRubric(value) {
  const result = emptyRubric();
  if (!value || typeof value !== 'object') return result;
  for (const key of ['title', 'submission', 'criteria', 'total', 'basis'])
    if (typeof value[key] === 'string')
      result[key] = value[key].slice(0, key === 'basis' ? rubricLimits.basis : rubricLimits.text);
  result.confirmed = value.confirmed === true;
  result.requested = typeof value.requested === 'boolean' ? value.requested : null;
  if (Array.isArray(value.rows))
    result.rows = value.rows
      .slice(0, rubricLimits.criteria)
      .filter(
        (row) =>
          typeof row?.name === 'string' &&
          typeof row.description === 'string' &&
          Number.isFinite(row.points) &&
          row.points > 0 &&
          Array.isArray(row.ratings) &&
          row.ratings.length === 3 &&
          row.ratings.every((r) => typeof r === 'string'),
      )
      .map((row) => ({
        name: row.name.slice(0, rubricLimits.name),
        description: row.description.slice(0, rubricLimits.text),
        points: row.points,
        ratings: row.ratings.map((r) => r.slice(0, rubricLimits.text)),
      }));
  return result;
}

export function rubricCriteria(rubric) {
  return rubric.criteria
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, rubricLimits.criteria);
}

export function rubricIssue(rubric) {
  if (!rubric.title.trim()) return 'Give your rubric a title.';
  if (rubric.criteria.split('\n').filter((s) => s.trim()).length > rubricLimits.criteria)
    return 'Use no more than eight criteria.';
  if (!rubric.submission.trim()) return 'Describe what students will submit.';
  if (
    !Number.isInteger(Number(rubric.total)) ||
    Number(rubric.total) < 1 ||
    Number(rubric.total) > rubricLimits.points
  )
    return 'Enter a whole-number point total from 1 to 10,000.';
  const names = rubricCriteria(rubric);
  if (names.length > Number(rubric.total))
    return 'Add one to eight criteria, with at least one point per criterion.';
  return '';
}

export const ratingNames = ['Strong', 'Developing', 'Not yet demonstrated'];

export const rubricRatingPoints = (points, index) =>
  index === 0 ? points : index === 1 ? points / 2 : 0;
