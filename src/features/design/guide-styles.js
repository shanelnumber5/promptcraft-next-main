// One stylesheet for exported HTML, preview, and print. Fonts are embedded offline.
export const guideFontStyles = ([fraunces, manrope]) =>
  `@font-face{font-family:Fraunces;src:url('${fraunces}') format('truetype');font-weight:100 900;font-display:swap}@font-face{font-family:Manrope;src:url('${manrope}') format('truetype');font-weight:200 800;font-display:swap}`;
export const guideStyles = `
*{box-sizing:border-box}
html{scroll-behavior:auto}
body{--gutter:clamp(20px,4vw,64px);margin:0;background:#f6f1e7;color:#1e2d59;font:18px/1.5 Manrope,Arial,sans-serif}
main{width:100%;margin:0}
h1,h2,h3,h4,h5,h6{font-family:Fraunces,Georgia,serif;font-weight:700;line-height:1.15;letter-spacing:-.025em;overflow-wrap:anywhere}
h1{font-size:clamp(40px,5.2vw,76px);margin:12px 0 20px;max-width:24ch}
h2{font-size:32px;margin:0}
h3{font-size:24px;margin:24px 0 12px}
h4{font-size:22px;margin:20px 0 10px}
p{margin:0 0 16px;overflow-wrap:anywhere}
ul,ol{margin:12px 0 20px;padding-left:24px}
li{margin:8px 0;overflow-wrap:anywhere}
a{display:inline;color:inherit;background:transparent;padding:0;text-decoration:underline;text-decoration-color:#d98f06;text-decoration-thickness:2px;text-underline-offset:5px;overflow-wrap:anywhere}
a:focus-visible{outline:3px solid #1e2d59;outline-offset:5px}
.guide-brand,.guide-heading{background:#1e2d59;color:#fff;padding:20px var(--gutter)}
.guide-brand{display:flex;align-items:center;gap:16px}
.guide-brand img{width:44px;height:44px}
.wordmark{font-size:24px;font-weight:700}
.guide-brand small{font-size:18px}
.guide-heading{padding-block:12px 36px}
.guide-heading p{max-width:70ch}
.guide-label{font-size:18px;margin:0}
.guide-version{font-weight:600}
.guide-status{display:block;margin:12px 0 20px;font:600 18px/1.5 Manrope,Arial,sans-serif}
.toc{padding:24px var(--gutter)}
.toc h2{font-size:24px;margin-bottom:12px}
.toc ul{display:flex;flex-wrap:wrap;gap:12px 28px;list-style:none;margin:0;padding:0}
.toc li{margin:0}
.guide-section{scroll-margin-top:20px}
.guide-section-grid{display:grid;grid-template-columns:minmax(160px,.7fr) minmax(0,2.3fr);gap:32px;padding:30px var(--gutter);max-width:1440px;margin-inline:auto}
.guide-section-navigation{display:flex;justify-content:space-between;flex-wrap:wrap;gap:16px 24px;margin-top:28px;padding-top:16px;border-top:1px solid #1e2d5930}
.guide-section-navigation a{min-height:44px;display:inline-flex;align-items:center}
.guide-section-body{min-width:0}
.guide-section-body>section{margin:0;padding:0}
.guide-section-body>section>:first-child{margin-top:0}
.assignment-banner{padding:0}
.assignment-content{padding:0}
.assignment-directions p{margin:0 0 14px}
.assignment-directions h4:first-child{margin-top:0}
.assignment-steps{padding-left:24px}
.rationale{margin-top:24px}
blockquote{font:400 24px/1.4 Fraunces,Georgia,serif;margin:20px 0}
.example-situation{display:grid;grid-template-columns:140px minmax(0,1fr);gap:24px;align-items:center;margin:24px 0}
.example-situation h3{margin-top:0}
.lemonade-visual{display:block;width:140px;max-width:100%;height:120px;margin:0 auto}
.plans{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin:24px 0}
.plans article{min-width:0}
.plans:has(>article:only-child){grid-template-columns:minmax(0,1fr)}
.plans article>h3{margin:0 0 12px}
.flow{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;list-style:none;padding:0;margin:12px 0}
.flow li{min-width:0;margin:0}
.flow strong{display:block;margin:12px 0 8px;font-size:18px}
.flow p{margin:0}
.practice-title{margin-top:24px}
.teaching-moves,.guide-sources ul{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;list-style:none;padding:0;margin:20px 0}
.teaching-moves{grid-template-columns:minmax(0,1fr)}
.teaching-moves article{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:12px 24px}
.teaching-moves article h3{grid-column:1/-1}
.teaching-moves article :is(blockquote,p){margin:0}
.teaching-moves h3{margin-top:0}
.teaching-moves blockquote{font:18px/1.5 Manrope,Arial,sans-serif}
.guide-sources li{margin:0;display:grid;grid-template-rows:subgrid;grid-row:span 3;gap:12px}
.guide-sources li>a{font-weight:700}
.guide-sources li span{display:block;margin:12px 0}
.assignment-rubric{width:100%;table-layout:fixed;border-collapse:collapse;font:18px/1.5 Manrope,Arial,sans-serif}
.assignment-rubric caption{text-align:left;font:700 24px/1.2 Fraunces,Georgia,serif;margin:16px 0}
.assignment-rubric th,.assignment-rubric td{width:25%;padding:12px;vertical-align:top;text-align:left;border:0;overflow-wrap:anywhere}
.assignment-rubric thead th{background:#1e2d59;color:#fff;border-bottom:2px solid #d98f06}
.assignment-rubric tbody :is(th,td){border-bottom:1px solid #1e2d5930}
.rubric-score{display:block;font-weight:700;margin-bottom:12px}
.rubric-download{margin:16px 0}
body[data-guide-preview]{background:#f6f1e7}
body[data-guide-preview] .guide-section-grid{display:block;padding:24px var(--gutter);max-width:1100px}
body[data-guide-preview] .guide-section-navigation{display:none}
body[data-guide-preview] .guide-section-grid>header{margin-bottom:24px}
body[data-guide-preview] .guide-section-grid>header h2{font-size:36px}
@media(max-width:1100px){.plans{grid-template-columns:1fr}.guide-sources ul{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:760px){.guide-section-grid{grid-template-columns:minmax(0,1fr);gap:20px;padding-block:24px}.guide-section-grid>header h2{font-size:32px}body[data-guide-preview] .guide-section-grid>header h2{font-size:28px}.guide-brand small{display:block}.teaching-moves article,.guide-sources ul{grid-template-columns:1fr}.plans{gap:20px}.plans .flow{grid-template-columns:1fr}.plans .flow li{display:grid;grid-template-columns:92px minmax(0,1fr);gap:0 12px;align-items:center}.plans .flow .lemonade-visual{grid-row:span 2;width:92px;height:80px}.plans .flow strong{margin-top:0}.practice-steps{display:block;list-style:decimal;padding-left:24px}.practice-steps li{margin:16px 0}.assignment-rubric th,.assignment-rubric td{padding:8px;font-size:18px}.example-situation{grid-template-columns:1fr}.guide-help-section ol{padding-left:24px}}
@media screen and (max-width:760px){.assignment-rubric,.assignment-rubric tbody,.assignment-rubric tr,.assignment-rubric th,.assignment-rubric td{display:block;width:100%}.assignment-rubric thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.assignment-rubric tbody tr{margin-bottom:28px}.assignment-rubric td::before{content:attr(data-label);display:block;font-weight:700;margin-bottom:8px}.assignment-rubric th,.assignment-rubric td{padding:8px 0}.assignment-rubric caption{display:block}}
@media print{body{--gutter:0px;background:#fff;font-size:18px}.guide-brand,.guide-heading{background:#fff;color:#1e2d59;padding:12px 0}.guide-heading h1{font-size:36pt}.toc{padding:16px 0}.guide-section-grid{display:block;padding:20px 0}.guide-section-grid>header{margin-bottom:16px}.plans,.flow,.teaching-moves,.teaching-moves article,.guide-sources ul{display:block}.plans article,.flow li{margin-bottom:16px}.guide-section-body>section{display:block}.guide-section{break-before:auto}h1,h2,h3,h4{break-after:avoid}figure,article,tr,.flow li{break-inside:avoid}thead{display:table-header-group}.assignment-rubric{table-layout:auto}.rubric-download,.guide-section-navigation{display:none}}
`;
