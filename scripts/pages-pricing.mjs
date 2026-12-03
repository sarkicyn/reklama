import { link, section, sectionHead, steps, intro, accordion, moneyFlow, table, diagram } from './layout.mjs';
import { tiers, testLaunch, standardMinimum, periods, examples, quote, rub, percentage, paymentPlan, paymentPolicy, settlePayment } from '../public/assets/finance.mjs';
import { term } from '../public/assets/terms.mjs';
import { feeFormula, paymentSection, settlementSection, stagesSection, stopSection } from './payment-content.mjs';

const amount = (name, label, value, min = 0, max = '', hint = '') => `<label class="field"><span>${label}</span><input type="number" inputmode="decimal" name="${name}" value="${value}" min="${min}" step="any" ${max ? `max="${max}"` : ''} required>${hint ? `<small>${hint}</small>` : ''}</label>`;
const mode = () => `<fieldset class="mode-set"><legend>Формат запуска</legend><div class="segmented"><label><input type="radio" name="mode" value="standard" checked><span>Стандартный</span></label><label><input type="radio" name="mode" value="test"><span>Бесплатный тест</span></label></div></fieldset>`;
const outputs = (pairs) => `<dl class="outputs" aria-live="polite" aria-atomic="true">${pairs.map(([key,title,value = '—']) => `<div class="output-${key}"><dt>${title}</dt><dd data-value="${key}">${value}</dd></div>`).join('')}</dl>`;
const standard = paymentPlan(20000);
const { advancePercent } = paymentPolicy;
const feeShareLabel = 'Моё вознаграждение, % от рекламных расходов';
const feeCalc = `<div class="calc-shell"><form class="calc-form" data-tool="quote">
${mode()}${amount('budget','Планируемый бюджет, ₽',20000)}
<label class="range-field"><span class="sr-only">Быстрый выбор бюджета</span><input name="budgetRange" type="range" min="${standardMinimum}" max="100000" value="20000" step="100"></label>
<div class="quick" aria-label="Примеры бюджета" data-quick>${[5000,10000,20000,50000,100000].map((n) => `<button type="button" data-budget="${n}">${rub(n)}</button>`).join('')}</div>
<p class="note" data-mode-message>Стандартный запуск от ${rub(standardMinimum)}. Для больших сумм используйте поле ввода.</p>
<p class="form-error" role="status" data-error></p>
</form>
<div class="calc-result">
<span class="overline">Ваш расчёт</span>
${outputs([
  ['total','Общие предварительные расходы',rub(standard.total)],
  ['budget','Планируемый рекламный бюджет',rub(standard.budget)],
  ['fee','Предварительная стоимость услуг',rub(standard.fee)],
  ['advance','Предоплата (' + advancePercent + '% от стоимости услуг)',rub(standard.advance)],
  ['remaining','Остаток при полном расходовании бюджета',rub(standard.remaining)],
  ['effective',feeShareLabel,percentage(standard.effective)],
  ['name','Тариф',standard.name],['fixed','Фиксированная часть',rub(standard.fixed)],
  ['rate','Ставка по тарифу',percentage(standard.rate)],['extra','Расчётная часть',rub(standard.extra)]
])}
<p class="note">Расчёт предполагает полное расходование указанного бюджета. Дополнительные услуги согласуем отдельно.</p>
</div></div><noscript><p>Для интерактивного расчёта включите JavaScript. Контрольные примеры приведены ниже.</p></noscript>`;

const sample = paymentPlan(50000);
const sampleSettlement = settlePayment({plannedBudget:sample.budget,actualSpend:sample.budget,advancePaid:sample.advance});
const finalCalc = `<details class="settlement-panel" id="settlement-calculator">
<summary>Окончательный расчёт</summary>
<div class="accordion-body">
<p class="note">Калькулятор предназначен для обычного завершения. При <a href="#early-stop">досрочной остановке</a> сверяем фактически выполненные этапы, расходы и согласованные условия.</p>
<div class="calc-shell"><form class="calc-form" data-tool="settlement">
${amount('budget','Первоначально согласованный рекламный бюджет, ₽',sample.budget,standardMinimum)}
${amount('actual','Фактически израсходованный рекламный бюджет, ₽',sample.budget)}
${amount('paid','Внесённая предоплата, ₽',sample.advance)}
<p class="form-error" role="status" data-error></p>
<p class="note" role="status" data-notice hidden></p>
</form><div class="calc-result"><span class="overline">Итог по фактическим расходам</span>
${outputs([
  ['fee','Окончательная стоимость услуг',rub(sampleSettlement.fee)],
  ['due','Остаток к оплате',rub(sampleSettlement.due)],
  ['overpayment','Возможная переплата',rub(sampleSettlement.overpayment)],
  ['unused','Неизрасходованный рекламный бюджет',rub(sampleSettlement.unused)]
])}
<p class="note">Сумма возврата или зачёта определяется после сверки работ и согласованных расходов.</p>
</div></div></div></details>`;

const tierRows = tiers.map((tier, i) => [
  tier.name,
  i === 0 ? rub(standardMinimum) + ' – ' + rub(tier.limit) : 'Свыше ' + rub(tier.base) + (Number.isFinite(tier.limit) ? ' до ' + rub(tier.limit) : ''),
  tier.fixed ? rub(tier.fixed) : '—',
  percentage(tier.rate * 100) + (tier.base ? ' от суммы свыше ' + rub(tier.base) : ' от всей суммы')
]);
const periodRows = periods.map(([budget, length, mode]) => {
  const result = quote(budget, mode);
  const top = budget === periods.at(-1)[0];
  return [(top ? 'От ' : '') + rub(budget) + (mode === 'test' ? ' · тест' : budget === standardMinimum ? ' · стандартный' : ''),
    length, top ? percentage(result.rate) + ' от расходов' : rub(result.fee), top ? 'Бюджет + ' + percentage(result.rate) : rub(result.total)];
});

const pricing = intro('Стоимость','Сколько стоит запуск рекламы','Рекламный бюджет вы перечисляете площадке. Стоимость услуг рассчитывается отдельно по фактическим расходам за согласованный период.',
  link('Расчёт цены','#calculator','dark') + link('Условия оплаты','#payment','outline') + link('Как прервать','#early-stop','outline'))
  + section('calculator', sectionHead('Калькулятор стоимости','Выберите формат запуска и укажите предполагаемый рекламный бюджет.') + feeCalc + finalCalc)
  + section('rates', sectionHead('Тарифы стандартного запуска','Спенд (фактические расходы на рекламу) определяет тариф и сумму оплаты за работу.') +
    table(['Тариф','Расходы на рекламу','Фиксированная часть','Расчётная часть'],tierRows,'Тарифы стандартного запуска') +
    accordion([['Примеры расчёта по бюджету',table(['Расходы на рекламу','Расчёт услуг',feeShareLabel,'Всего'], examples.map((x) => {const r = quote(x); return [rub(x),feeFormula(r),percentage(r.effective),rub(r.total)];}),'Примеры стоимости')]]) +
    `<p class="note">При росте бюджета с 20 000 до 100 000 ₽ доля оплаты за работу снижается до 30%. От 100 000 ₽ она составляет 30% фактических расходов.</p>`, 'tinted')
  + section('periods', sectionHead('Сколько дней работает реклама','Срок зависит от задачи, аудитории, спроса, площадки, стоимости перехода, дневного расхода и объёма данных.') +
    table(['Рекламный бюджет','Ориентир по сроку','Услуги','Всего'],periodRows,'Ориентиры по сроку и стоимости') +
    `<p class="note">Таблица показывает ориентиры для активной рекламы. Подготовку, обработку обращений и итоговую сверку планируем отдельно. При бюджете 20 000 ₽ средний расход 1 000 ₽ в день даёт 20 дней, а 2 000 ₽ в день — 10 дней.</p>` +
    link('Рассчитать срок по дневному расходу','/tools/#duration','outline'))
  + paymentSection + settlementSection + stagesSection + stopSection;

const testPage = intro('Первый запуск','Попробуйте рекламу без оплаты услуг специалиста',
  'Один тест для нового заказчика. Рекламный бюджет 3 000–5 000 ₽ вы пополняете в собственном кабинете. Предоплата и окончательная оплата за работу составляют 0 ₽.',
  link('Подготовить обращение о тесте','/brief/?format=test','dark') + link('Рассчитать тест','/pricing/?mode=test#calculator','outline'))
  + section('scope', sectionHead('Что входит в тест') + steps([
    ['План', 'Консультация, анализ бизнеса, конкурентов и аудитории. Выбираем площадку, предложение и измеримое действие.'],
    ['Подготовка', 'Готовлю тексты и согласованные объявления, настраиваю кампанию, доступный учёт заявок и ограничения расходов.'],
    ['Ведение', 'Слежу за расходами и откликом, корректирую в пределах бюджета, сообщаю о проблемах.'],
    ['Итоги', 'Сверяю доступную статистику, отмечаю ограничения и предлагаю варианты дальнейших действий.']
  ]) + `<p class="note">Количество материалов, площадок и кампаний фиксируем заранее. Съёмка, подрядчики, платные сервисы, разработка сайта и сложные интеграции обсуждаются отдельно.</p>`)
  + section('budget', sectionHead('Бюджет и сроки') +
    table(['Бюджет','Работа рекламы','Услуги','Всего'],periodRows.slice(0,3),'Бюджеты бесплатного теста') + moneyFlow(true) +
    `<p class="note">Срок работы рекламы указан ориентировочно. Подготовку планируем отдельно. Если бюджет слишком мал для задачи или площадки, обсудим это до запуска.</p>`, 'tinted')
  + section('after', sectionHead('Что вы узнаете после теста','На коротком тесте оцениваем первые показы, переходы, стоимость клика и реакцию на объявления. Для устойчивых выводов о заявках и покупках часто требуется больше данных.') +
    accordion([
      ['Что будет в отчёте?', 'Расходы, показы, переходы, доступные целевые действия, результаты проверки объявлений, сделанные изменения и следующие шаги. Если кампания длится семь дней или дольше, промежуточный отчёт приходит каждые семь дней.'],
      ['Что, если заявок окажется мало?', 'У тестового запуска нет гарантии по числу заявок. Проверим учёт, стоимость перехода, реакцию на объявления и путь до заявки. Если данных мало, обсудим, что стоит проверить дальше.'],
      ['Как перейти к платному запуску?', `Платный период согласуем отдельно. Расходы теста из его расчёта исключаются. Например, после теста на ${rub(testLaunch.maximum)} платная кампания с расходами ${rub(standard.budget)} обойдётся в ${rub(standard.fee)} за работу.`]
    ]) + `<div class="actions">${link('Пример отчёта','/reports/?view=test','outline')}${link('Платный запуск','/pricing/#payment','outline')}${link('К брифу','/brief/?format=test','dark')}</div>`);

const funnel = `<div class="calc-shell"><form class="calc-form" data-tool="funnel">${mode()}
<div class="field-grid">${amount('budget','Рекламный бюджет, ₽',20000)}${amount('cpc','Стоимость перехода, ₽',40,0,'','Сколько в среднем стоит переход по объявлению.') }${amount('leadRate','Конверсия перехода в заявку, %',8,0,100,'Сколько посетителей из 100 оставляют заявку.') }${amount('saleRate','Конверсия заявки в покупку, %',25,0,100,'Сколько заявок из 100 становятся покупками.') }${amount('check','Средний чек, ₽',4000,0,'','Средняя сумма одной покупки.') }</div>
<p class="form-error" role="status" data-error></p></form>
<div class="calc-result"><span class="overline">Условный расчёт</span>${outputs([
  ['total','Реклама и услуги',rub(30000)],['clicks','Переходы','500'],['leads','Заявки','40'],['sales','Покупки','10'],
  ['revenue','Выручка',rub(40000)],['cpl',term('CPL'),rub(500)],['cpa',term('CPA') + ' при цели «покупка»',rub(2000)]
])}<p class="note">Количество действий может быть дробным в модели. Выручка показана до вычета расходов.</p></div></div>`;
const timeCalc = `<div class="calc-shell"><form class="calc-form" data-tool="duration"><div class="field-grid">${amount('budget','Рекламный бюджет, ₽',20000)}${amount('daily','Средний расход в день, ₽',1000,0,'','Укажите предполагаемую сумму на один день показов.')}</div><p class="form-error" role="status" data-error></p></form>
<div class="calc-result"><span class="overline">Период показов</span>${outputs([['total','Ориентир','20 дней']])}<p class="note">Бюджет делится на средний дневной расход. Фактическая скорость расходов может меняться.</p></div></div>`;
const toolsPage = intro('Инструменты','Воронка и сроки рекламы','Проверьте, как отличаются расчёты при разных исходных данных. Используйте оценки для обсуждения условий кампании.')
  + section('funnel',sectionHead('Калькулятор рекламной воронки','Рекламная воронка (шаги от показа до покупки) показывает, где меняется результат при новом бюджете или отклике.') + diagram(['Показы','Переходы','Заявки','Оплаченные покупки']) + funnel + `<p class="note">Это арифметическая модель. Фактические переходы, заявки, покупки и выручка зависят от кампании и обработки обращений.</p>`)
  + section('duration',sectionHead('Калькулятор продолжительности','Сравните дневные расходы, чтобы оценить, на сколько дней показов хватит бюджета.') + timeCalc,'tinted');

export const pricingPages = [
  ['/pricing/','Стоимость и оплата','Тарифы, условия оплаты, ориентиры по срокам и интерактивный калькулятор.',pricing],
  ['/test/','Бесплатный тестовый запуск','Бюджет 3 000–5 000 ₽. Один тест для нового заказчика без оплаты работы специалиста.',testPage],
  ['/tools/','Калькуляторы воронки и сроков','Рассчитайте условные переходы, заявки, выручку и длительность кампании.',toolsPage]
];
