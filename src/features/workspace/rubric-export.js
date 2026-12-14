import { escapeHTML as e } from '../../shared/html.js';
import { guideStyles } from '../design/guide-styles.js';
import { downloadFile } from '../../shared/download.js';
import { ratingNames, rubricRatingPoints } from './rubric-model.js';
import { renderRubricTable } from './rubric-view.js';

const csvCell = (value) => '"' + String(value).replaceAll('"', '""') + '"';

export function rubricCSV(rubric) {
  const header = [
    'Rubric Name',
    'Criteria Name',
    'Criteria Description',
    'Criteria Enable Range',
    ...ratingNames.flatMap(() => ['Rating Name', 'Rating Description', 'Rating Points']),
  ];
  return (
    [
      header,
      ...rubric.rows.map((row) => [
        rubric.title,
        row.name,
        row.description,
        'false',
        ...row.ratings.flatMap((text, i) => [
          ratingNames[i],
          text,
          rubricRatingPoints(row.points, i),
        ]),
      ]),
    ]
      .map((row) => row.map(csvCell).join(','))
      .join('\r\n') + '\r\n'
  );
}

export const rubricDocument = (rubric) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(rubric.title)}</title><style>${guideStyles}</style></head><body><main>${renderRubricTable(rubric)}</main></body></html>`;

export function downloadRubric(rubric, format) {
  const csv = format === 'csv';
  downloadFile(
    csv ? rubricCSV(rubric) : rubricDocument(rubric),
    csv ? 'assignment-rubric-canvas.csv' : 'assignment-rubric.html',
    csv ? 'text/csv;charset=utf-8' : 'text/html;charset=utf-8',
  );
}
