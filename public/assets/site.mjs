import { paymentPlan, settlePayment, model, duration, testLaunch, standardMinimum, rub, number, percentage } from './finance.mjs';

const params = new URLSearchParams(location.search);

const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#main-menu');
function setMenu(open) {
  nav.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    toggle.focus();
  }
});
window.matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false));

const moneyFields = new Set(['budget','fee','total','fixed','extra','revenue','cpl','cpa','advance','remaining','due','overpayment','unused']);
const percentFields = new Set(['rate','effective']);
const plural = new Intl.PluralRules('ru-RU');
function displayDays(days) {
  if (days < 0.1) return 'Менее 0,1 дня';
  const rounded = Math.round(days * 10) / 10;
  const word = { one:'день', few:'дня', many:'дней', other:'дня' }[plural.select(rounded)];
  return number(rounded) + ' ' + word;
}
function connectCalculator(form) {
  const budget = form.elements.namedItem('budget');
  const mode = form.elements.namedItem('mode');
  const range = form.elements.namedItem('budgetRange');
  const quick = form.querySelector('[data-quick]');
  const modeMessage = form.querySelector('[data-mode-message]');
  const resultFields = form.nextElementSibling.querySelectorAll('[data-value]');
  const error = form.querySelector('[data-error]');
  const notice = form.querySelector('[data-notice]');
  const kind = form.dataset.tool;
  const settlementPanel = kind === 'quote' ? document.getElementById('settlement-calculator') : null;
  const quoteLabels = settlementPanel
    ? ['total','fee','advance','remaining'].map((key) => form.nextElementSibling.querySelector('.output-' + key + ' dt'))
    : [];
  const standardLabels = quoteLabels.map((label) => label?.textContent);
  const testLabels = ['Общие расходы на тест','Стоимость услуг','Предоплата за услуги','Окончательная оплата за услуги'];
  const read = (name) => form.elements.namedItem(name).valueAsNumber;
  const limits = (selected) => selected === 'test'
    ? { min:testLaunch.minimum, max:testLaunch.maximum, fallback:4000, presets:[3000,4000,5000] }
    : { min:standardMinimum, max:100000, fallback:20000, presets:[5000,10000,20000,50000,100000] };
  const budgets = { standard: budget.value, test: String(limits('test').fallback) };
  let activeMode = mode?.value;
  function update() {
    const budgetAmount = read('budget');
    if (range && Number.isFinite(budgetAmount)) {
      range.value = String(Math.max(Number(range.min), Math.min(Number(range.max), budgetAmount)));
      quick.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.budget) === budgetAmount)));
    }
    let result;
    if (kind === 'quote') {
      result = paymentPlan(budgetAmount, mode.value);
    } else if (kind === 'settlement') {
      result = settlePayment({ plannedBudget:budgetAmount, actualSpend:read('actual'), advancePaid:read('paid') });
    } else if (kind === 'funnel') {
      result = model({ budget:budgetAmount, mode:mode.value, cpc:read('cpc'), leadRate:read('leadRate'), saleRate:read('saleRate'), check:read('check') });
    } else {
      result = duration(budgetAmount, read('daily'));
      if (!result.error) result.total = displayDays(result.days);
    }
    error.textContent = result.error ?? '';
    if (notice) {
      notice.textContent = result.notice ?? '';
      notice.hidden = !result.notice;
    }
    for (const field of resultFields) {
      const key = field.dataset.value;
      const value = result[key];
      let text = '—';
      if (!result.error && typeof value === 'string') text = value;
      if (!result.error && typeof value === 'number') {
        text = moneyFields.has(key) ? rub(value) : percentFields.has(key) ? percentage(value) : number(value);
      }
      field.textContent = text;
    }
  }
  function chooseMode(selected) {
    budgets[activeMode] = budget.value;
    activeMode = selected;
    const {min,max,fallback,presets} = limits(selected);
    budget.value = budgets[selected] || String(fallback);
    if (settlementPanel) {
      const testing = selected === 'test';
      settlementPanel.hidden = testing;
      const labels = testing ? testLabels : standardLabels;
      quoteLabels.forEach((label, index) => { label.textContent = labels[index]; });
    }
    if (range) {
      range.min = String(min);
      range.max = String(max);
      quick.replaceChildren(...presets.map((value) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.budget = String(value);
        button.textContent = rub(value);
        return button;
      }));
      modeMessage.textContent = selected === 'test'
        ? 'Один тест для нового заказчика. Рекламный бюджет 3 000–5 000 ₽, оплата за работу 0 ₽.'
        : 'Стандартный запуск от 5 000 ₽. Для больших сумм используйте поле ввода.';
    }
    update();
  }
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', (event) => {
    if (event.target.name === 'mode') return;
    if (event.target === range) budget.value = range.value;
    update();
  });
  form.addEventListener('change', (event) => {
    if (event.target.name === 'mode') chooseMode(mode.value);
  });
  quick?.addEventListener('click', (event) => {
    const preset = event.target.closest('button[data-budget]');
    if (!preset) return;
    budget.value = preset.dataset.budget;
    update();
  });
  if (mode && params.get('mode') === 'test') {
    mode.value = 'test';
    chooseMode('test');
  } else {
    update();
  }
}
document.querySelectorAll('form[data-tool]').forEach(connectCalculator);

const reportButtons = [...document.querySelectorAll('[data-report]')];
const reportPanels = [...document.querySelectorAll('[data-report-panel]')];
function showReport(id) {
  for (const button of reportButtons) button.setAttribute('aria-pressed', String(button.dataset.report === id));
  for (const panel of reportPanels) panel.hidden = panel.dataset.reportPanel !== id;
}
for (const button of reportButtons) button.addEventListener('click', () => showReport(button.dataset.report));
if (reportButtons.some((button) => button.dataset.report === params.get('view'))) showReport(params.get('view'));
for (const select of document.querySelectorAll('[data-chart-selector]')) {
  select.addEventListener('change', () => {
    for (const chart of select.closest('.report-chart').querySelectorAll('[data-chart]')) chart.hidden = chart.dataset.chart !== select.value;
  });
}

const search = document.querySelector('[data-glossary]');
if (search) {
  const dictionary = [...document.querySelectorAll('.glossary>div')];
  const empty = document.querySelector('[data-empty]');
  const normalized = (text) => text.toLocaleLowerCase('ru-RU').replaceAll('ё','е').trim();
  search.addEventListener('input', () => {
    const keys = normalized(search.value).split(/\s+/);
    let matchCount = 0;
    for (const item of dictionary) {
      const haystack = normalized(item.textContent);
      item.hidden = !keys.every((key) => haystack.includes(key));
      if (!item.hidden) matchCount++;
    }
    empty.hidden = matchCount > 0;
  });
}

const brief = document.querySelector('#brief-form');
if (brief) {
  const formats = { consultation:'Бесплатная консультация', test:'Бесплатный тестовый запуск',
    standard:'Разовый стандартный запуск', ongoing:'Регулярное сопровождение' };
  const fields = [
    ['name','Имя'],['business','Бизнес'],['industry','Сфера'],['region','Регион'],['site','Сайт'],
    ['contact','Контакт'],['budget','Бюджет'],['accounts','Кабинеты'],['experience','Опыт'],['task','Задача']
  ];
  const format = params.get('format');
  if (Object.hasOwn(formats,format)) brief.elements.namedItem('format').value = format;
  const status = brief.querySelector('[data-brief-status]');
  const preview = brief.querySelector('[data-brief-preview]');
  const plainText = preview.querySelector('textarea');
  brief.addEventListener('submit', (event) => event.preventDefault());
  brief.removeAttribute('inert');
  brief.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-brief]');
    if (!button) return;
    const task = brief.elements.namedItem('task');
    task.setCustomValidity(task.value.trim() ? '' : 'Опишите задачу.');
    if (!brief.reportValidity()) return;
    const data = new FormData(brief);
    const lines = ['Формат: ' + formats[data.get('format')]];
    for (const [field,label] of fields) {
      const value = data.get(field).trim();
      if (!value) continue;
      lines.push(label + ': ' + (field === 'budget' ? rub(Number(value)) : value));
    }
    const output = lines.join('\n');
    preview.hidden = false;
    plainText.value = output;
    if (button.dataset.brief === 'copy') {
      try {
        await navigator.clipboard.writeText(output);
        status.textContent = 'Текст скопирован.';
      } catch {
        plainText.focus();
        plainText.select();
        status.textContent = 'Текст выделен. Скопируйте его через меню браузера.';
      }
      return;
    }
    const href = URL.createObjectURL(new Blob([output], {type:'text/plain;charset=utf-8'}));
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = 'brief.txt';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    status.textContent = 'Файл подготовлен.';
  });
  brief.elements.namedItem('task').addEventListener('input', (event) => event.target.setCustomValidity(''));
}
