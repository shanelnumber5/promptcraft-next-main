export const developmentSampleNames = ['test', 'good', 'bad', 'joke', 'dev'];

export function developmentSamplesEnabled(params, hostname) {
  return ['localhost', '127.0.0.1', '[::1]'].includes(hostname) && params.get('devSamples') === '1';
}

export function renderDevelopmentSamples(enabled) {
  if (!enabled) return '';
  return `<section aria-label="Development samples"><h3>Development samples</h3><p>Loading a sample replaces this activity. Download your project first to keep a copy.</p><label for="development-sample">Sample</label><select id="development-sample" data-development-sample>${developmentSampleNames.map((name) => `<option value="${name}">${name}</option>`).join('')}</select><button type="button" data-action="load-development-sample">Load development sample</button></section>`;
}
