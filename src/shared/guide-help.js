export function renderGuideHelp({ standalone = false } = {}) {
  const title=standalone ? '<h2>Using your downloaded guide</h2>' : '<h3>After downloading</h3>';
  return (standalone ? '' : '<div class="guide-download-help">')+title+'<ul><li>Open the HTML file in your browser. You can read it offline.</li><li>Use the contents to jump to a section. You’ll need internet to open the source links.</li><li>To make a PDF, choose <strong>Print → Save as PDF</strong>. You can also share the HTML file.</li><li>If you edit the activity in PromptCraft, download a fresh copy.</li></ul>'+(standalone ? '' : '</div>');
}
