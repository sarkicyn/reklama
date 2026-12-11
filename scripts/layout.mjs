import { profile } from '../content/profile.mjs';

export const escape = (value) => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export const link = (label, url, variant = '') => `<a href="${escape(url)}" class="button ${variant}">${escape(label)}</a>`;
export const source = (label, url) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
export const sectionHead = (heading, text = '', eyebrow = '') => `<div class="section-head">${eyebrow ? `<span class="overline">${eyebrow}</span>` : ''}<h2>${heading}</h2>${text ? `<p>${text}</p>` : ''}</div>`;
export const intro = (eyebrow, title, desc, actions = '') => `<section class="subhero"><div class="wrap"><p class="overline">${eyebrow}</p><h1>${title}</h1><p>${desc}</p>${actions ? `<div class="actions">${actions}</div>` : ''}</div></section>`;
export const section = (id, content, variant = '') => `<section class="section ${variant}" id="${id}"><div class="wrap">${content}</div></section>`;
export const steps = (data) => `<ol class="steps">${data.map(([title, copy]) => `<li><h3>${title}</h3><p>${copy}</p></li>`).join('')}</ol>`;
export const timeline = (items) => `<ol class="timeline" role="list">${items.map(([title,content,anchor],i) =>
  `<li${anchor ? ` id="${escape(anchor)}"` : ''}><span class="timeline-number" aria-hidden="true">${i+1}</span><div class="timeline-content"><h3>${escape(title)}</h3>${content}</div></li>`
).join('')}</ol>`;
export const cards = (data) => `<div class="cards">${data.map(([title, text, href, label]) => `<article class="card"><h3>${title}</h3><p>${text}</p>${href ? `<p class="card-link"><a href="${href}">${label ?? 'Подробнее'}</a></p>` : ''}</article>`).join('')}</div>`;
export const accordion = (data) => `<div class="accordion">${data.map(([label, content, initiallyOpen]) => `<details${initiallyOpen ? ' open' : ''}><summary>${label}</summary><div class="accordion-body">${content}</div></details>`).join('')}</div>`;
export const table = (headings, rows, label) => `<div class="table-scroll" tabindex="0" role="region" aria-label="${escape(label)}"><table><thead><tr>${headings.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((entry, i) => i === 0 ? `<th scope="row">${entry}</th>` : `<td>${entry}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export const diagram = (labels) => `<ol class="diagram">${labels.map((label) => `<li>${label}</li>`).join('')}</ol>`;
export const moneyFlow = (test = false) => `<div class="flow"><div class="flow-origin">Ваш бизнес</div><div class="flow-paths"><div><strong>Рекламной площадке</strong><span>Пополнение вашего кабинета</span></div><div><strong>Специалисту</strong><span>${test ? '0 ₽ за работу' : 'Оплата работ по согласованному тарифу'}</span></div></div></div>`;

const portfolioLink = ['Кейсы','/cases/'];
const mainNav = [['Услуги','/services/'],['Тестовый запуск','/test/'],['Стоимость','/pricing/'],portfolioLink,['База знаний','/knowledge/']];
const secondaryNav = [['Как я работаю','/about/'],['Контакты','/brief/#contacts'],['Примеры отчётов','/reports/'],['Частые вопросы','/faq/'],['Правовая информация','/legal/']];
const nav = (items, route) => items.map(([title, href]) => {
  const current = href === route ? ' aria-current="page"' : href === '/cases/' && route.startsWith(href) ? ' aria-current="location"' : '';
  return `<a href="${href}"${current}>${title}</a>`;
}).join('');
const brand = `<a class="brand" href="/" aria-label="Реклама для бизнеса, главная"><span class="brand-symbol" aria-hidden="true"></span><span>Реклама<span class="brand-secondary"> для бизнеса</span></span></a>`;

export function layout(route, title, description, body) {
  const name = profile.name ? profile.name + ' · ' : '';
  const fullTitle = title + ' · ' + name + 'Реклама для бизнеса';
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(fullTitle)}</title>
<meta name="description" content="${escape(description)}">
<meta property="og:title" content="${escape(fullTitle)}"><meta property="og:description" content="${escape(description)}"><meta property="og:type" content="website"><meta property="og:locale" content="ru_RU">
<meta name="theme-color" content="#10231d"><meta name="robots" content="noindex, nofollow">
<link rel="icon" href="/assets/favicon.png" type="image/png">
<link rel="stylesheet" href="/assets/site.css?v=5a37344f169f">
<script type="module" src="/assets/site.mjs"></script>
</head>
<body>
<a href="#main" class="skip">К содержанию</a>
<header class="site-header"><div class="wrap header-inner">
${brand}
<nav id="main-menu" class="main-nav" aria-label="Основная навигация">${nav(mainNav, route)}<div class="mobile-nav-links">${nav(secondaryNav, route)}</div></nav>
${link('Подготовить обращение','/brief/','header-action')}
<button type="button" class="menu-toggle" aria-label="Открыть меню" aria-expanded="false" aria-controls="main-menu"><span></span><span></span><span></span></button>
</div></header>
<main id="main"${route === '/services/' ? ' class="services-page"' : ''}>${body}</main>
<footer class="site-footer"><div class="wrap footer-inner">
<div>${brand}<p>Подготовка, запуск и анализ интернет-рекламы.</p></div>
<nav class="footer-nav" aria-label="Дополнительная навигация">${nav([portfolioLink,...secondaryNav], route)}</nav>
</div></footer>
</body></html>`;
}
