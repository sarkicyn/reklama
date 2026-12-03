import { section, sectionHead, intro, table, accordion, link } from './layout.mjs';
import { rub, number, percentage, quote } from '../public/assets/finance.mjs';
import { term } from '../public/assets/terms.mjs';

const reports = [
  { id:'week', title:'Еженедельный', buttonLabel:'За неделю', budget:20000, days:7, data:[
    ['1–3-й дни',4600,10500,116,9,2,8000],['4–7-й дни',5400,15200,134,11,3,12000]],
    work:'Проверили учёт, сравнили два объявления, уменьшили расходы на слабый вариант.',
    finding:'До подтверждения качества заявок сохраняем дневной лимит.',
    next:'Сверить причины отказов с отделом продаж и протестировать новый заголовок.' },
  { id:'final', title:'Итоговый', budget:20000, days:14, data:[
    ['1-я неделя',10000,25700,250,20,5,20000],['2-я неделя',10000,24300,250,20,5,20000]],
    work:'Сохранили объявление с устойчивым результатом, проверили новый вариант и сверили оплаты с учётом магазина.',
    finding:'За весь период получено 40 заявок и 10 оплаченных покупок. Стоимость заявки рассчитывается по суммарным расходам.',
    next:'Проверить экономику магазина перед расширением. Условия следующего периода согласовать отдельно.' },
  { id:'test', title:'Бесплатный тест', buttonLabel:'Тестовый', budget:5000, days:5, data:[
    ['1–2-й дни',1850,6100,44,3,null,null],['3–5-й дни',3150,11300,81,5,null,null]],
    work:'Проверили два рекламных материала и корректность учёта заявок. Остановили расход на слабый вариант.',
    finding:'Есть первые заявки. Для выводов о продажах нужна сверка с учётом бизнеса.',
    next:'Сопоставить качество обращений с задачей и отдельно решить, нужен ли следующий запуск.' }
];
const axes = [
  ['spend','Расходы',1,rub],['clicks','Переходы',3,number],['leads','Заявки',4,number]
];
const ratio = (a,b,m=1) => b > 0 ? (a/b)*m : null;
const unavailable = 'Не отслеживается';
function renderReport(report) {
  const {id,budget,days,work,finding,next,data,title} = report;
  const totals = Array.from({length:6}, (_, i)=>{
    const values = data.map(row=>row[i+1]);
    return values.includes(null) ? null : values.reduce((sum,x)=>sum+x,0);
  });
  const [spend,impressions,clicks,leads,sales,revenue] = totals;
  const metrics = [
    ['Бюджет',rub(budget)],['Фактические расходы',rub(spend)],['Остаток бюджета',rub(budget-spend)],
    ['Показы',number(impressions)],['Переходы',number(clicks)], [term('CTR'),percentage(ratio(clicks,impressions,100))],
    [term('CPC'),rub(ratio(spend,clicks))],[term('CPM'),rub(ratio(spend,impressions,1000))],['Заявки',number(leads)],
    [term('CR'),percentage(ratio(leads,clicks,100))],[term('CPL'),rub(ratio(spend,leads))],
    ['Подтверждённые и оплаченные покупки',sales === null ? unavailable : number(sales)],
    [term('CPA')+' при цели «покупка»',sales === null ? unavailable : rub(ratio(spend,sales))],
    ['Выручка',revenue === null ? unavailable : rub(revenue)],
    [term('ROAS'),revenue === null ? unavailable : number(ratio(revenue,spend))+'×'],
    ['Оплата за работу',id === 'week' ? 'После сверки периода' : rub(quote(spend,id === 'test' ? 'test' : 'standard').fee)]
  ];
  const graph = axes.map(([metric,label,i,format],j)=>{
    const max = Math.max(1,...data.map(row=>row[i]));
    return `<div class="bars" data-chart="${metric}" ${j ? 'hidden' : ''} aria-label="${label} по периодам">${data.map(row=>`<div class="bar-row"><span>${row[0]}</span><span class="bar-track" aria-hidden="true"><span style="--width:${row[i]/max*100}%"></span></span><strong>${format(row[i])}</strong></div>`).join('')}</div>`;
  }).join('');
  return `<article class="report" data-report-panel="${id}" id="report-${id}" ${id === 'week' ? '' : 'hidden'}><div class="report-summary">
  <div><span class="overline">Демонстрация · условные данные</span><h2>${id === "test" ? "Отчёт о бесплатном тесте" : title + " отчёт"}</h2><p>Период: ${days} ${days === 14 || days === 7 || days === 5 ? 'дней' : 'дня'}</p></div>
  <dl class="mini-metrics"><div><dt>На рекламу</dt><dd>${rub(spend)}</dd></div><div><dt>Заявки</dt><dd>${number(leads)}</dd></div><div><dt>Цена заявки</dt><dd>${rub(ratio(spend,leads))}</dd></div></dl></div>
  <div class="report-chart"><div class="chart-head"><h3>Динамика по периодам</h3><label class="field"><span class="sr-only">Показатель графика</span><select data-chart-selector>${axes.map(([metric,label])=>`<option value="${metric}">${label}</option>`).join('')}</select></label></div>${graph}</div>
  ${accordion([
    ['Все показатели и методика',table(['Что измеряем','Значение'],metrics,'Показатели демонстрационного отчёта')+'<p>Доли и среднюю стоимость считаем по сумме за период. Например, стоимость заявки — расходы на рекламу, поделённые на число заявок.</p>'],
    ['Что менялось в кампании',`<p>${work}</p>`],
    ['Выводы и следующий шаг',`<p>${finding}</p><p>${next}</p>`]
  ])}</article>`;
}
const reportsPage = intro('Отчётность','Как выглядит отчёт','Промежуточный отчёт — каждые семь дней с запуска. Итоговый — после согласованного периода. Для короткой кампании достаточно итогового.')
 + section('demo',`<div class="quick report-switch" aria-label="Выбор примера отчёта">${reports.map(r=>`<button type="button" data-report="${r.id}" aria-controls="report-${r.id}" aria-pressed="${r.id==='week'}">${r.buttonLabel ?? r.title}</button>`).join('')}</div>${reports.map(renderReport).join('')}<noscript><p>Для смены отчёта и показателя графика включите JavaScript.</p></noscript>`)
 + section('tracking',sectionHead('Что влияет на состав отчёта','Покажу только показатели, которые можно сверить. Для продажи понадобятся данные о подтверждении и оплате из вашего учёта.')+link('Как отслеживаются обращения','/knowledge/analytics/','outline'),'tinted');
export const reportPages = [['/reports/','Примеры отчётов','Условные еженедельный, итоговый и тестовый отчёты с показателями.',reportsPage]];
