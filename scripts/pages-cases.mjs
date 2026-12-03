import { cases } from '../content/cases.mjs';
import { escape, intro, link, section, sectionHead, table } from './layout.mjs';

const pathFor = ({ slug }) => '/cases/' + slug + '/';
const asset = (file) => '/assets/cases/' + file;
const highlights = (values) => `<dl class="case-highlights">${values.map(([value, name]) =>
  `<div><dt>${escape(name)}</dt><dd>${escape(value)}</dd></div>`
).join('')}</dl>`;

const caseCard = (item) => {
  const [file, width, height] = item.cover;
  return `<article class="case-card">
  <div class="case-card-media">
    <img class="case-cover" src="${asset(file)}" width="${width}" height="${height}" alt="" decoding="async">
  </div>
  <div class="case-card-content">
    <p class="case-context">${escape(item.context)}</p>
    <h2><a href="${pathFor(item)}">${escape(item.title)}</a></h2>
    ${highlights(item.highlights)}
  </div>
</article>`;
};

const evidence = ([file, width, height, caption]) => `<figure${width >= 850 && width > height ? ' class="case-evidence-wide"' : ''}>
  <a href="${asset(file)}" target="_blank" rel="noopener" aria-label="${escape('Открыть в полном размере. ' + caption)}">
    <img src="${asset(file)}" width="${width}" height="${height}" alt="${escape(caption)}" loading="lazy" decoding="async">
  </a>
  <figcaption>${escape(caption)}</figcaption>
</figure>`;

const caseDetail = (item) => {
  const { title, context, summary, role, work, results, metrics, images } = item;
  const page = intro(escape(context), escape(title), escape(summary),
    link('Все кейсы', '/cases/', 'outline') + link('Обсудить ваш проект', '/brief/', 'dark'))
    + section('results', `<div class="case-detail-grid">
        <div>${sectionHead('Ход работы')}${role ? `<p class="case-role">${escape(role)}</p>` : ''}${work.map((text) => `<p>${escape(text)}</p>`).join('')}</div>
        <div>${sectionHead('Результаты')}${highlights(item.highlights)}<p>${escape(results)}</p></div>
      </div>${table(['Показатель', 'Значение'], metrics.map((row) => row.map(escape)), 'Результаты кампании')}`)
    + section('evidence', sectionHead('Объявления и отчёты', 'Нажмите на изображение, чтобы открыть его в полном размере.')
      + `<div class="case-gallery">${images.map(evidence).join('')}</div>`, 'tinted');
  return [pathFor(item), title, summary, page];
};

export const casePages = [
  ['/cases/', 'Кейсы', 'Рекламные проекты с результатами, объявлениями и статистикой из отчётов.',
    intro('Портфолио', 'Кейсы по интернет-рекламе', 'Как запускали рекламу для доставки, туризма, мебели и магазинов. В каждом кейсе есть описание задачи, объявления и цифры из отчётов.')
    + section('projects', `<div class="case-grid">${cases.map(caseCard).join('')}</div>`)],
  ...cases.map(caseDetail)
];
