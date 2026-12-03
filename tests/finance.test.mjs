import assert from 'node:assert/strict';
import { test } from 'node:test';
import { quote, model, duration, periods, paymentPlan, settlePayment, illustratePreparation, workStages } from '../public/assets/finance.mjs';

const cases = [
  [5000,2500],[7000,3500],[10000,5000],[15000,7500],[19999,9999.50],
  [20000,10000],[20001,10000.30],[27000,12100],[43000,16900],[49999,18999.70],
  [50000,19000],[50001,19000.22],[61000,21420],[75000,24500],[99999,29999.78],
  [100000,30000],[100001,30000.30],[150000,45000],[200000,60000],[500000,150000],[1000000,300000]
];
test('стандартные тарифы на контрольных бюджетах и границах', () => {
  assert.match(quote(4999).error, /от 5 000/);
  for (const [budget, fee] of cases) {
    const result = quote(budget);
    assert.equal(result.fee,fee,String(budget));
    assert.equal(result.total,Math.round((budget+fee)*100)/100,String(budget));
  }
});

test('бесплатный тест допускает только 3 000–5 000 ₽', () => {
  for (const budget of [2999, 2999.99, 5000.01, 5001]) assert.ok(quote(budget,'test').error);
  for (const budget of [3000, 4000, 4199.25, 5000]) {
    const result = quote(budget,'test');
    assert.equal(result.fee,0);
    assert.equal(result.total,budget);
  }
  assert.equal(quote(20000).fee,10000);
});

test('вознаграждение не уменьшается при росте бюджета', () => {
  let previous = 0;
  for (let budget = 5000; budget <= 1000000; budget += 3) {
    const { fee } = quote(budget);
    assert.ok(fee >= previous);
    previous = fee;
  }
  for (const edge of [20000,50000,100000]) {
    const before = quote(edge - 0.01).fee;
    const at = quote(edge).fee;
    const after = quote(edge + 0.01).fee;
    assert.ok(before <= at && at <= after);
  }
});

test('оплата и расходы округляются до копеек', () => {
  assert.equal(quote(5000.01).fee,2500.01);
  assert.equal(quote(50000.07).fee,19000.02);
  assert.equal(quote(50000.07).total,69000.09);
  assert.ok(quote(4999.999).error);
  assert.ok(quote(5000.001,'test').error);
  for (const input of [-1,NaN,Infinity,Number.MAX_VALUE,'5000']) assert.ok(quote(input).error);
});

test('все строки таблицы сроков используют допустимые бюджеты', () => {
  for (const [budget, text, mode] of periods) {
    assert.ok(text);
    assert.equal(quote(budget,mode).error,undefined);
  }
});

const assumptions = {budget:20000,cpc:40,leadRate:8,saleRate:25,check:4000};
test('условная воронка из технического задания', () => {
  assert.deepEqual(model(assumptions),{clicks:500,leads:40,sales:10,revenue:40000,cpl:500,cpa:2000,total:30000,fee:10000});
  assert.equal(model({...assumptions,budget:5000,mode:'test'}).total,5000);
});
test('воронка обрабатывает нулевые события и ошибочные поля', () => {
  const result = model({...assumptions,leadRate:0});
  assert.equal(result.cpl,null);
  assert.equal(result.cpa,null);
  assert.equal(result.revenue,0);
  for (const change of [{cpc:0},{cpc:-1},{cpc:NaN},{leadRate:101},{saleRate:-1},{check:-1},{budget:0}]) {
    assert.ok(model({...assumptions,...change}).error);
  }
});

test('срок кампании и недопустимый дневной расход', () => {
  assert.equal(duration(20000,1000).days,20);
  assert.equal(duration(20000,2000).days,10);
  assert.equal(duration(5000,3000).days,5000/3000);
  for (const [budget,daily] of [[0,1000],[20000,0],[20000,-1],[NaN,1],[20000,Infinity]]) {
    assert.ok(duration(budget,daily).error);
  }
});

test('предоплата и остаток во всех тарифах берутся только из стоимости услуг', () => {
  const cases = [[5000,1250],[10000,2500],[15000,3750],[20000,5000],
    [27000,6050],[30000,6500],[50000,9500],[75000,12250],[100000,15000],
    [150000,22500],[200000,30000],[300000,45000],[500000,75000]];
  for (const [budget, advance] of cases) {
    const plan = paymentPlan(budget);
    assert.equal(plan.fee, quote(budget).fee);
    assert.equal(plan.advance, advance, String(budget));
    assert.equal(plan.remaining, advance, String(budget));
    assert.equal(plan.total, budget + plan.fee);
  }
  const oddCent = paymentPlan(5000.01);
  assert.equal(oddCent.advance, 1250.01);
  assert.equal(oddCent.remaining, 1250);
});

test('первый бесплатный тест даёт нулевую предоплату и нулевой остаток', () => {
  for (const budget of [3000, 4500, 5000]) {
    const {fee, total, advance, remaining} = paymentPlan(budget, 'test');
    assert.deepEqual([fee, total, advance, remaining], [0, budget, 0, 0]);
  }
  assert.ok(paymentPlan(2999, 'test').error);
  assert.ok(paymentPlan(5001, 'test').error);
});

test('обычное завершение при полном бюджете, неполном бюджете и переплате', () => {
  const cases = [
    [50000,50000,9500,19000,9500,0,0],
    [100000,75000,15000,24500,9500,0,25000],
    [100000,20000,15000,10000,0,5000,80000],
    [20000,20000,10000,10000,0,0,0],
    [100000,75000,14000,24500,10500,0,25000]
  ];
  for (const [plannedBudget,actualSpend,advancePaid,fee,due,overpayment,unused] of cases) {
    assert.deepEqual(settlePayment({ plannedBudget, actualSpend, advancePaid }),
      { fee,due,overpayment,unused,notice:'' });
  }
});

test('при обычном завершении фактические расходы ниже порога идут по ставке 50%', () => {
  const cases = [[4999.99,2500,1250,0,0.01],[4000,2000,750,0,1000],[2000.01,1000.01,0,249.99,2999.99],[0,0,0,1250,5000]];
  for (const [actualSpend,fee,due,overpayment,unused] of cases) {
    const result = settlePayment({ plannedBudget:5000, actualSpend, advancePaid:1250 });
    assert.deepEqual([result.fee,result.due,result.overpayment,result.unused],[fee,due,overpayment,unused]);
    assert.match(result.notice,/50%/);
  }
  assert.ok(paymentPlan(4999.99).error);
});

test('окончательный расчёт валидирует суммы и предупреждает о превышении бюджета', () => {
  const data = { plannedBudget:5000, actualSpend:5000, advancePaid:1250 };
  for (const changes of [{plannedBudget:4999}, {actualSpend:-1}, {actualSpend:NaN}, {actualSpend:5000.001}, {advancePaid:-10}, {advancePaid:Infinity}, {advancePaid:100.001}]) {
    assert.ok(settlePayment({ ...data, ...changes }).error);
  }
  const abovePlan = settlePayment({ ...data, actualSpend:10000 });
  assert.equal(abovePlan.unused, 0);
  assert.equal(abovePlan.due, 3750);
  assert.match(abovePlan.notice,/выше согласованного бюджета/);
});

test('досрочные примеры берут только выполненные этапы без повторного тарифа', () => {
  assert.deepEqual(workStages.map(({share}) => share), [10,10,15,15,40,10]);
  assert.equal(workStages.reduce((sum, {share}) => sum + share, 0), 100);
  const examples = [[1,1900,7600],[2,3800,5700],[4,9500,0]];
  for (const [completedCount,cost,overpayment] of examples) {
    assert.deepEqual(illustratePreparation(50000,completedCount),{fee:19000,advance:9500,cost,due:0,overpayment});
  }
  assert.ok(illustratePreparation(50000,5).error);
});
