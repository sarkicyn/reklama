export const testLaunch = { minimum: 3000, maximum: 5000, fee: 0 };
export const standardMinimum = 5000;
export const paymentPolicy = { advancePercent: 50, finalWorkingDays: 3, belowMinimumSpendPercent: 50 };
export const workStages = [
  { id: 'analysis', share: 10, group: 'preparation' },
  { id: 'strategy', share: 10, group: 'preparation' },
  { id: 'materials', share: 15, group: 'preparation' },
  { id: 'setup', share: 15, group: 'preparation' },
  { id: 'management', share: 40, group: 'delivery' },
  { id: 'report', share: 10, group: 'delivery' }
];
export const tiers = [
  { name: 'Старт', limit: 20000, base: 0, fixed: 0, rate: 0.50 },
  { name: 'Развитие', limit: 50000, base: 20000, fixed: 10000, rate: 0.30 },
  { name: 'Рост', limit: 100000, base: 50000, fixed: 19000, rate: 0.22 },
  { name: 'Масштаб', limit: Infinity, base: 100000, fixed: 30000, rate: 0.30 }
];
export const periods = [
  [3000,'2–5 дней','test'], [4000,'3–6 дней','test'], [5000,'3–7 дней','test'],
  [5000,'3–7 дней'], [10000,'5–10 дней'], [15000,'5–12 дней'], [20000,'7–14 дней'],
  [30000,'10–21 день'], [50000,'14–30 дней'], [75000,'21–30 дней'],
  [100000,'21–30 дней'], [150000,'30–45 дней'], [200000,'Индивидуально'],
  [300000,'Индивидуально'], [500000,'Индивидуально']
];
export const examples = [5000,10000,15000,20000,27000,30000,43000,50000,61000,75000,100000,150000,200000,300000,500000,1000000];
const currency = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const decimal = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
export const rub = (n) => Number.isFinite(n) ? currency.format(n) + ' ₽' : '—';
export const number = (n) => Number.isFinite(n) ? decimal.format(n) : '—';
export const percentage = (n) => Number.isFinite(n) ? number(n) + '%' : '—';
const safeMoney = (n) => Number.isFinite(n) && n >= 0 && n <= Number.MAX_SAFE_INTEGER / 200;
const cents = (n) => Math.round(n * 100);
const validPrecision = (value) => Math.abs(value - cents(value) / 100) <= 1e-9;
const shareInCents = (amount, percent) => Math.floor(amount / 100) * percent + Math.round((amount % 100) * percent / 100);

export function quote(budget, mode = 'standard') {
  if (!safeMoney(budget)) return { error: 'Введите корректную сумму в рублях.' };
  const spend = cents(budget);
  if (!validPrecision(budget)) return { error: 'Укажите сумму с точностью до копеек.' };
  if (mode === 'test') {
    if (spend < cents(testLaunch.minimum) || spend > cents(testLaunch.maximum)) {
      return { error: 'Бесплатный тест доступен при бюджете 3 000–5 000 ₽.' };
    }
    return { budget: spend / 100, fee: testLaunch.fee, total: spend / 100, fixed: 0, rate: 0, extra: 0, effective: 0, name: 'Бесплатный тест' };
  }
  if (spend < cents(standardMinimum)) return { error: 'Стандартный запуск доступен от 5 000 ₽. Для нового заказчика есть отдельный тест от 3 000 ₽.' };
  const tier = tiers.find(({ limit }) => spend <= cents(limit));
  const marginalCents = spend - cents(tier.base);
  const rate = Math.round(tier.rate * 100);
  const extra = shareInCents(marginalCents, rate);
  const fee = cents(tier.fixed) + extra;
  return { budget: spend / 100, fee: fee / 100, total: (spend + fee) / 100,
    base: tier.base, fixed: tier.fixed, rate, extra: extra / 100, effective: fee / spend * 100, name: tier.name };
}

function splitBalance(feeCents, paidCents) {
  const balance = feeCents - paidCents;
  return { due: Math.max(0, balance) / 100, overpayment: Math.max(0, -balance) / 100 };
}

export function paymentPlan(budget, mode = 'standard') {
  const estimate = quote(budget, mode);
  if (estimate.error) return estimate;
  const feeCents = cents(estimate.fee);
  const advanceCents = shareInCents(feeCents, paymentPolicy.advancePercent);
  return { ...estimate, advance: advanceCents / 100, remaining: (feeCents - advanceCents) / 100 };
}

export function settlePayment({ plannedBudget, actualSpend, advancePaid }) {
  const plan = paymentPlan(plannedBudget);
  if (plan.error) return { error: 'Согласованный бюджет платной кампании должен быть от 5 000 ₽ с точностью до копеек.' };
  if (!safeMoney(actualSpend) || !validPrecision(actualSpend)) {
    return { error: 'Укажите фактические расходы на рекламу в рублях с точностью до копеек.' };
  }
  if (!safeMoney(advancePaid) || !validPrecision(advancePaid)) {
    return { error: 'Укажите внесённую предоплату в рублях с точностью до копеек.' };
  }
  const budgetBalance = cents(plan.budget) - cents(actualSpend);
  const unused = Math.max(0, budgetBalance) / 100;
  const belowMinimum = actualSpend < standardMinimum;
  const feeCents = belowMinimum
    ? shareInCents(cents(actualSpend), paymentPolicy.belowMinimumSpendPercent)
    : cents(quote(actualSpend).fee);
  let notice = '';
  if (belowMinimum) notice = 'Фактические расходы ниже ' + rub(standardMinimum) + '. Стоимость услуг при обычном завершении составляет ' + paymentPolicy.belowMinimumSpendPercent + '% от фактической суммы.';
  if (budgetBalance < 0) notice = 'Фактические расходы выше согласованного бюджета. Увеличение бюджета требует вашего согласия.';
  return { fee: feeCents / 100, unused, notice, ...splitBalance(feeCents, cents(advancePaid)) };
}

export function illustratePreparation(budget, completedCount) {
  const plan = paymentPlan(budget);
  const preparation = workStages.filter(({ group }) => group === 'preparation');
  if (plan.error) return plan;
  if (!Number.isInteger(completedCount) || completedCount < 0 || completedCount > preparation.length) {
    return { error: 'Укажите число полностью выполненных подготовительных этапов.' };
  }
  const share = preparation.slice(0, completedCount).reduce((sum, stage) => sum + stage.share, 0);
  const costCents = shareInCents(cents(plan.fee), share);
  return { fee: plan.fee, advance: plan.advance, cost: costCents / 100, ...splitBalance(costCents, cents(plan.advance)) };
}

export function model({ budget, cpc, leadRate, saleRate, check, mode = 'standard' }) {
  const estimate = quote(budget, mode);
  if (estimate.error) return estimate;
  if (!safeMoney(cpc) || cpc <= 0) return { error: 'Стоимость перехода должна быть больше нуля.' };
  if (![leadRate, saleRate].every((value) => Number.isFinite(value) && value >= 0 && value <= 100)) {
    return { error: 'Доля заявок и доля покупок должны быть от 0 до 100%.' };
  }
  if (!safeMoney(check)) return { error: 'Введите корректный средний чек.' };
  const clicks = estimate.budget / cpc;
  const leads = clicks * leadRate / 100;
  const sales = leads * saleRate / 100;
  const revenue = sales * check;
  if (![clicks, leads, sales, revenue].every(Number.isFinite)) return { error: 'Укажите значения в пределах расчётного диапазона.' };
  return { clicks, leads, sales, revenue, cpl: leads > 0 ? estimate.budget / leads : null,
    cpa: sales > 0 ? estimate.budget / sales : null, total: estimate.total, fee: estimate.fee };
}

export function duration(budget, daily) {
  if (!safeMoney(budget) || budget <= 0 || !safeMoney(daily) || daily <= 0) {
    return { error: 'Бюджет и средний расход в день должны быть больше нуля.' };
  }
  const days = budget / daily;
  if (!Number.isFinite(days)) return { error: 'Укажите значения в пределах расчётного диапазона.' };
  return { days };
}
