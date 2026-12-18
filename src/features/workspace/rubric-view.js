import { escapeHTML as e } from '../../shared/html.js';
import {
  assignmentName,
  rubricForState,
  ratingNames,
  rubricRatingPoints,
  rubricLimits,
} from './rubric-model.js';

export function renderAssessmentSetup(state) {
  const rubric = rubricForState(state);
  const criteria = rubric.criteria
    ? rubric.criteria.split('\n').slice(0, rubricLimits.criteria)
    : [''];
  return `<section class="assessment-setup"><p>A criterion is one part of the work you will assess, such as explaining a choice or using course evidence. Babbage can draft these from your directions and learning goal.</p><button type="button" class="primary" data-action="draft-rubric-criteria">${rubric.criteria.trim() ? 'Suggest different criteria' : 'Not sure? Draft criteria with Babbage'}</button><p data-rubric-notice role="status"></p><div class="assessment-point-total"><label for="rubric-total">Total assignment points</label><input id="rubric-total" type="number" min="1" max="${rubricLimits.points}" step="1" data-rubric-param="total" value="${e(rubric.total)}"></div><section class="assessment-criteria-list" aria-label="Your assessment criteria"><h3>What will you assess?</h3><p>Edit a suggested criterion or add your own. Each box holds one criterion.</p>${criteria.map((name, i) => `<div class="assessment-criterion"><label for="criterion-${i}">Criterion ${i + 1}</label><input id="criterion-${i}" data-rubric-criterion="${i}" maxlength="${rubricLimits.name}" value="${e(name)}" placeholder="For example: Explain a choice using course evidence"><button type="button" data-remove-rubric-criterion="${i}" aria-label="Remove criterion ${i + 1}">Remove</button></div>`).join('')}<button type="button" data-action="add-rubric-criterion"${criteria.length >= rubricLimits.criteria ? ' disabled' : ''}>Add a criterion</button></section><section class="assessment-levels" aria-label="Rubric performance levels"><h3>How the performance levels work</h3><div class="assessment-level-grid"><article><h4>Strong</h4><strong>Full points</strong><p>The work clearly demonstrates the criterion.</p></article><article><h4>Developing</h4><strong>Half points</strong><p>The work demonstrates part of the criterion, with gaps to address.</p></article><article><h4>Not yet demonstrated</h4><strong>Zero points</strong><p>The required evidence of this criterion is missing.</p></article></div><p>Babbage writes specific descriptions for each criterion. The total points are shared evenly across criteria.</p></section></section>`;
}

export function renderRubricTable(rubric) {
  return `<div class="rubric-table-scroll"><table class="assignment-rubric"><caption>${e(rubric.title)} · ${rubric.rows.reduce((n, r) => n + r.points, 0)} points</caption><thead><tr><th scope="col">Criterion</th>${ratingNames.map((name) => `<th scope="col">${name}</th>`).join('')}</tr></thead><tbody>${rubric.rows.map((row) => `<tr><th scope="row">${e(row.name)}<p>${e(row.description)}</p><div class="rubric-score">Maximum: ${row.points} points</div></th>${row.ratings.map((text, j) => `<td data-label="${e(ratingNames[j])}"><div class="rubric-score">${rubricRatingPoints(row.points, j)} points</div><div class="rubric-descriptor">${e(text)}</div></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function renderRubric(state, pending = false, { page = 0 } = {}) {
  const rubric = rubricForState(state);
  const retry =
    !pending &&
    state.design.revision.trim() &&
    (!rubric.rows.length || rubric.basis !== state.design.revision);
  return `<section class="rubric-builder"><div class="rubric-introduction"><p>Rubric for <strong>${e(assignmentName(state))}</strong>. Edit the criteria and scoring levels below.</p><button type="button" class="text-link" data-action="rubric-edit-criteria">Customize criteria</button></div><p data-rubric-notice role="status">${!state.design.revision.trim() ? 'Build your activity first. Its rubric will be created automatically.' : ''}</p>${retry ? '<button type="button" data-action="generate-rubric">Retry rubric</button>' : ''}${rubric.rows.length ? renderRubricEditor(rubric, page) : ''}</section>`;
}

export function renderRubricEditor(rubric, page = 0) {
  const i = Math.max(0, Math.min(page, rubric.rows.length - 1)),
    row = rubric.rows[i];
  if (!row) return '';
  const field = (name, text, rating = '') =>
    `<textarea rows="2" aria-label="${e(name === 'ratings' ? ratingNames[rating] + ' rating' : name)}" data-rubric-row="${i}" data-rubric-field="${name}" data-rubric-rating="${rating}">${e(text)}</textarea>`;
  return `<nav class="rubric-criterion-nav"><button type="button" data-rubric-criterion-page="${i - 1}" ${i === 0 ? 'disabled' : ''}>Previous criterion</button><strong>Criterion ${i + 1} of ${rubric.rows.length}</strong><button type="button" data-rubric-criterion-page="${i + 1}" ${i === rubric.rows.length - 1 ? 'disabled' : ''}>Next criterion</button></nav><section class="rubric-criterion-editor"><div class="rubric-criterion-details"><label>Criterion name${field('name', row.name)}</label><label>Points<input type="number" min="1" max="${rubricLimits.points}" data-rubric-row="${i}" data-rubric-field="points" value="${row.points}"></label><label>What this assesses${field('description', row.description)}</label></div><div class="rubric-criterion-ratings">${row.ratings.map((text, j) => `<label class="rubric-rating"><span>${ratingNames[j]} · ${rubricRatingPoints(row.points, j)} points</span>${field('ratings', text, j)}</label>`).join('')}</div></section>`;
}
