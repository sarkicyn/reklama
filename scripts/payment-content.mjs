import { accordion, link, moneyFlow, section, sectionHead, steps, table } from './layout.mjs';
import { illustratePreparation, paymentPlan, paymentPolicy, quote, rub, settlePayment, standardMinimum, testLaunch, workStages } from '../public/assets/finance.mjs';

const { advancePercent, finalWorkingDays, belowMinimumSpendPercent } = paymentPolicy;
const referenceBudget = 50000;
const referencePlan = paymentPlan(referenceBudget);
const testBudget = rub(testLaunch.minimum) + ' – ' + rub(testLaunch.maximum);
const examples = [5000,10000,15000,20000,27000,30000,50000,75000,100000,150000,200000,300000,500000];
const equation = (expression, amount) => `${expression} = <strong>${rub(amount)}</strong>`;
const difference = (minuend, subtrahend, result) => equation(`${rub(minuend)} − ${rub(subtrahend)}`, result);
const advanceFormula = (plan) => equation(`${rub(plan.fee)} × ${advancePercent}%`, plan.advance);

export function feeFormula({budget, fee, fixed, base, rate}) {
  const expression = base
    ? `${rub(fixed)} + (${rub(budget)} − ${rub(base)}) × ${rate}%`
    : `${rub(budget)} × ${rate}%`;
  return equation(expression, fee);
}

const paymentRow = (budget, mode) => {
  const plan = paymentPlan(budget, mode);
  return [mode === 'test' ? 'Бесплатный тест · ' + testBudget : rub(budget),rub(plan.fee),rub(plan.advance),rub(plan.remaining)];
};

const stepsBeforePayment = [
  ['До начала работы', 'Согласуем задачу, материалы, бюджет, сроки и порядок приёмки (подтверждения оказанных услуг). Затем вы вносите предоплату за услуги. Рекламный бюджет пополняете напрямую в своём кабинете.'],
  ['Подготовка кампании', 'Изучаю ваш бизнес, конкурентов и покупателей. Составляю план, формулирую идеи для проверки, готовлю тексты, согласую материалы и проверяю настройки кампаний и учёта обращений.'],
  ['Итоговый отчёт и оплата', 'После согласованного периода отправляю итоговый отчёт. Рассчитываю стоимость услуг по фактическим расходам на рекламу и вычитаю предоплату. Остаток оплачивается в течение ' + finalWorkingDays + ' рабочих дней после предоставления отчёта с учётом согласованного порядка приёмки.']
];
export const paymentSection = section('payment',
  sectionHead('Как устроена оплата', 'Для стандартной платной кампании предоплата составляет ' + advancePercent + '% от предварительной стоимости услуг и засчитывается в эту стоимость.') +
  '<p class="body-copy"><strong>При обычном завершении стоимость услуг рассчитывается по тарифу от фактических расходов на рекламу.</strong> Количество заявок и продаж, цена заявки и конверсия (доля посетителей, совершивших нужное действие) не меняют сумму оплаты. Эти показатели помогают оценивать и корректировать кампанию.</p>' +
  moneyFlow() + steps(stepsBeforePayment) +
  `<p class="body-copy">Предоплата позволяет начать подготовку до запуска показов. Для первого бесплатного теста оплата услуг и предоплата составляют ${rub(testLaunch.fee)}. По долгосрочным и крупным кампаниям можем отдельно согласовать промежуточные платежи. Следующий период регулярного сопровождения согласуем отдельно.</p>` +
  accordion([['Примеры предоплаты по бюджетам',
    `<p class="note">Примеры предполагают полное расходование первоначально согласованного бюджета и выполнение согласованного объёма работ.</p>` +
    `<dl class="settlement-formulas">
      <div><dt>Стоимость услуг при бюджете ${rub(referenceBudget)}</dt><dd>${feeFormula(referencePlan)}</dd></div>
      <div><dt>Предоплата за услуги</dt><dd>${advanceFormula(referencePlan)}</dd></div>
    </dl>` +
    table(['Рекламный бюджет','Стоимость услуг','Предоплата','Оставшаяся оплата'],
      [paymentRow(testLaunch.maximum,'test'), ...examples.map((budget) => paymentRow(budget))],
      'Примеры расчёта предоплаты и оставшейся оплаты')]
  ]) +
  '<p class="note">Порядок учёта налогов и комиссий и объём дополнительных работ согласуем до запуска.</p>', 'tinted');

const settlementScenarios = [
  ['Полное расходование бюджета',50000,50000],
  ['Неполное расходование бюджета',100000,75000,true],
  ['Возникновение переплаты',100000,20000]
];

function partialFeeExplanation(actualQuote) {
  const { budget, base, fixed, rate, extra, fee } = actualQuote;
  const previous = quote(base);
  const start = quote(previous.base);
  return `<div class="settlement-breakdown">
    <h3>Как получилась стоимость услуг</h3>
    <p class="settlement-equation">${feeFormula(actualQuote)}</p>
    <dl class="settlement-terms">
      <dt>${rub(fixed)}</dt>
      <dd>Фиксированная часть за первые ${rub(base)} рекламных расходов. Первые ${rub(start.budget)} × ${start.rate}% дают ${rub(start.fee)}, следующие ${rub(previous.budget - previous.base)} × ${previous.rate}% дают ${rub(previous.extra)}.</dd>
      <dt>${rub(budget)}</dt>
      <dd>Фактические расходы на рекламу за весь согласованный период. Эту сумму берём из отчёта рекламного кабинета.</dd>
      <dt>${rub(base)}</dt>
      <dd>Порог тарифа «${actualQuote.name}». Из фактических расходов вычитаем этот порог, чтобы получить сумму сверх него — ${rub(budget - base)}.</dd>
      <dt>${rate}%</dt>
      <dd>Ставка на сумму сверх порога. В этом примере ${equation(`${rub(budget - base)} × ${rate}%`, extra)}.</dd>
      <dt>${rub(fee)}</dt>
      <dd>Итоговая стоимость услуг за период. Складываем фиксированную часть и начисление на сумму сверх порога.</dd>
    </dl>
  </div>`;
}

const settlementExamples = settlementScenarios.map(([title,budget,actualSpend,initiallyOpen]) => {
  const plan = paymentPlan(budget);
  const result = settlePayment({ plannedBudget: budget, actualSpend, advancePaid: plan.advance });
  const actualQuote = quote(actualSpend);
  const rows = [
    ['Согласованный рекламный бюджет',rub(budget)],
    [`Предварительная стоимость услуг · тариф «${plan.name}»`,feeFormula(plan)],
    ['Предоплата',advanceFormula(plan)],
    ['Фактические расходы на рекламу',rub(actualSpend)]
  ];
  if (result.unused > 0) rows.push(['Остаток рекламного бюджета',difference(budget,actualSpend,result.unused)]);
  rows.push([`Окончательная стоимость услуг · тариф «${actualQuote.name}»`,initiallyOpen ? rub(result.fee) : feeFormula(actualQuote)]);
  rows.push(result.overpayment > 0
    ? ['Расчётная переплата',difference(plan.advance,result.fee,result.overpayment)]
    : ['Остаётся оплатить',difference(result.fee,plan.advance,result.due)]);
  const intro = initiallyOpen
    ? `<p class="settlement-example-intro">Согласовали ${rub(budget)} на рекламу. К концу согласованного периода площадка израсходовала ${rub(actualSpend)}.</p>` +
      partialFeeExplanation(actualQuote)
    : '';
  const note = result.overpayment > 0
    ? '<p class="note">Окончательную сумму возврата определяем после сверки выполненных работ, отдельно согласованных расходов и условий завершения.</p>'
    : '';
  return [title, intro + table(['Показатель','Расчёт'],rows,title) + note, initiallyOpen];
});

export const settlementSection = section('settlement',
  sectionHead('Окончательный расчёт по расходам на рекламу', 'При обычном завершении я пересчитываю стоимость услуг по утверждённому тарифу от спенда (фактических расходов на рекламу). Учитываю только средства, которые площадка израсходовала на эту кампанию.') +
  `<dl class="settlement-formulas">
  <div><dt>Предварительная стоимость услуг</dt><dd>Тариф по согласованному рекламному бюджету.</dd></div>
  <div><dt>Предоплата</dt><dd>Предварительная стоимость услуг × ${advancePercent}%.</dd></div>
  <div><dt>Окончательная стоимость услуг</dt><dd>Тариф по фактическим расходам. Если они ниже ${rub(standardMinimum)}, стоимость услуг равна ${belowMinimumSpendPercent}% от фактической суммы.</dd></div>
  <div><dt>Остаток к оплате</dt><dd>Окончательная стоимость услуг за вычетом внесённой предоплаты.</dd></div>
  </dl>` +
  '<p class="body-copy">Если предоплата выше окончательной стоимости услуг, разница образует переплату. При обычном завершении я возвращаю её после сверки. Отдельно согласованные расходы и другие обоснованные корректировки отражаю в расчёте. По вашему согласованию переплату можно учесть в оплате следующей кампании.</p>' +
  '<p class="note">Примеры показывают расчёт после обычного завершения согласованного периода. При <a href="#early-stop">досрочном завершении</a> стоимость определяем по выполненным этапам.</p>' +
  accordion(settlementExamples) + '<div class="actions">' + link('Открыть калькулятор','/pricing/#calculator','outline') + '</div>');

const stageDetails = {
  analysis: ['Анализ бизнеса, конкурентов и целевой аудитории', 'Изучаю ваш продукт, цены, покупателей и предложения конкурентов. Фиксирую задачу кампании и доступные данные для оценки.'],
  strategy: ['Разработка рекламной стратегии', 'Выбираю площадки, способы показа, аудитории и действия, которые будем отслеживать. Планирую бюджет и порядок проверки рекламных идей.'],
  materials: ['Создание рекламных материалов', 'Готовлю тексты и креативы (изображения, видео и другие материалы для объявлений) в согласованном объёме. Передаю варианты на согласование.'],
  setup: ['Настройка кампаний и аналитики', 'Настраиваю объявления, аудитории, ограничения расходов и доступный учёт переходов и заявок. Проверяю настройки перед стартом.'],
  management: ['Закупка трафика, тестирование и оптимизация', 'Запускаю показы, привлекаю трафик (поток посетителей из рекламы), слежу за расходами, проверяю варианты объявлений и оптимизирую кампании (корректирую их по результатам).'],
  report: ['Итоговая аналитика и отчётность', 'Сверяю расходы и результаты. Передаю итоговый отчёт с перечнем работ и доступными данными для расчёта.']
};
const preparation = workStages.filter(({group}) => group === 'preparation');
const delivery = workStages.filter(({group}) => group === 'delivery');
const shareTotal = (stages) => stages.reduce((sum, stage) => sum + stage.share, 0);

const stageChart = `<div class="stage-chart">
  <div class="stage-chart-groups"><span>Подготовка · ${shareTotal(preparation)}%</span><span>Запуск, ведение и итог · ${shareTotal(delivery)}%</span></div>
  <div class="stage-chart-bar" aria-hidden="true">${workStages.map(({share,group}) =>
    `<span class="stage-segment stage-${group}" style="flex:${share}">${share}%</span>`).join('')}</div>
  </div>`;
const stageRows = workStages.map(({id,share}) => {
  const [title, description] = stageDetails[id];
  return [`${title}<span class="stage-description">${description}</span>`,share + '%'];
});
stageRows.push(['Всего', shareTotal(workStages) + '%']);
export const stagesSection = section('stage-values',
  sectionHead('Стоимость по этапам работы', 'Эти доли помогают оценить фактически выполненную работу, если кампания завершается досрочно. Они считаются от предварительно согласованной стоимости услуг.') +
  stageChart +
  table(['Этап работы','Доля стоимости'],stageRows,'Распределение стоимости услуг по этапам') +
  '<p class="note">При обычном завершении применяется тариф по фактическим расходам на рекламу. При досрочной остановке стоимость одних и тех же работ учитывается один раз.</p>', 'tinted');

const stopSteps = [
  ['Уведомление', 'Вы сообщаете о прекращении сотрудничества в согласованном рабочем чате. Если договор предусматривает отдельный способ уведомления, используем и его. Я останавливаю кампании в согласованный срок.'],
  ['Сверка работ и расходов', 'Фиксирую фактические расходы на рекламу, перечень работ и степень выполнения каждого согласованного этапа. В итоговом отчёте показываю расчёт и отдельно согласованные, подтверждённые расходы, если они подлежат оплате.'],
  ['Взаиморасчёт и доступы', 'После сверки возвращаю неотработанную часть предоплаты или по вашему согласованию учитываю её в оплате будущих услуг. Кабинет, кампании и статистика остаются у вас.']
];
const preparationScenarios = [
  ['После анализа бизнеса',1],
  ['После разработки стратегии',2],
  ['Перед запуском, когда подготовка выполнена',preparation.length]
];
const stopExamples = preparationScenarios.map(([label,count]) => {
  const example = illustratePreparation(referenceBudget,count);
  const completedShare = shareTotal(preparation.slice(0, count));
  const rows = [['Предварительная стоимость услуг',feeFormula(referencePlan)],['Полученная предоплата',advanceFormula(referencePlan)]];
  if (count === 2) {
    const analysis = illustratePreparation(referenceBudget,1).cost;
    rows.push(['Анализ бизнеса',rub(analysis)],['Разработка стратегии',rub(example.cost - analysis)]);
  }
  rows.push(['Стоимость выполненных работ',equation(`${rub(example.fee)} × ${completedShare}%`, example.cost)]);
  if (count === preparation.length) rows.push(['Дополнительная оплата',rub(example.due)]);
  rows.push(['Возврат неотработанной части предоплаты',difference(example.advance,example.cost,example.overpayment)]);
  return [label, table(['Показатель','Расчёт'],rows,label)];
});
stopExamples.push(['После запуска рекламы',
  '<p>В итоговом отчёте фиксирую подготовку, фактические расходы на рекламу, выполненные работы по ведению, проверенные варианты объявлений, изменения настроек и переданные отчёты. Отдельно сверяем согласованные и подтверждённые расходы. Долю ведения определяем по фактически выполненным работам из списка, который согласовали до запуска. В расчёт входят выполненные пункты списка. Сам запуск подтверждает только работу по запуску.</p>'
]);

export const stopSection = section('early-stop',
  sectionHead('Досрочное завершение сотрудничества', 'Вы можете завершить кампанию до окончания согласованного периода. Стоимость услуг и сумму возврата сверяем по фактически выполненной работе и применимым условиям.') +
  steps(stopSteps) +
  '<p class="body-copy">Неизрасходованные средства остаются в рекламном кабинете. Возможность возврата на банковский счёт и его порядок определяет рекламная площадка.</p>' +
  `<p class="note">Примеры иллюстрируют взаиморасчёт. В первых трёх сценариях согласованный бюджет составляет ${rub(referenceBudget)}, указанные этапы выполнены полностью и дополнительных расходов нет.</p>` +
  accordion(stopExamples) + '<div class="actions">' + link('Правила прекращения договора','/legal/#ending','outline') + '</div>');
