import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { profile } from '../content/profile.mjs';
import { cases } from '../content/cases.mjs';

const output = fileURLToPath(new URL('../dist/', import.meta.url));
const htmlPages = readdirSync(output,{recursive:true}).filter((file)=>file.endsWith('.html')).sort();

test('на каждой странице один заголовок первого уровня и основные метаданные', () => {
  assert.ok(htmlPages.length >= 15);
  for (const file of htmlPages) {
    const html = readFileSync(path.join(output,file),'utf8');
    assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length,1,file);
    assert.match(html,/<html lang="ru">/);
    assert.match(html,/<meta name="description" content="[^"]+"/);
  }
});

test('все внутренние страницы, якоря и ресурсы существуют', () => {
  for (const file of htmlPages) {
    const html = readFileSync(path.join(output,file),'utf8');
    const base = new URL(file,'https://local.test/');
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const url = new URL(match[1],base);
      if (url.origin !== base.origin) continue;
      const destination = path.join(output,url.pathname,url.pathname.endsWith('/') ? 'index.html' : '');
      assert.ok(existsSync(destination),file+' → '+match[1]);
      if (url.hash) {
        const next = readFileSync(destination,'utf8');
        assert.ok(next.includes('id="'+decodeURIComponent(url.hash.slice(1))+'"'),file+' → '+match[1]);
      }
    }
  }
});

test('онлайн-отправка в форме обращения отсутствует', () => {
  const brief = readFileSync(path.join(output,'brief/index.html'),'utf8');
  assert.match(brief,/<form class="brief-form" id="brief-form" inert>/);
  const form = brief.match(/<form\b[\s\S]*?<\/form>/)?.[0];
  assert.ok(form);
  assert.doesNotMatch(form,/mailto:|https:\/\/t\.me\/|<form[^>]+action=/);
});

test('кейсы доступны из меню и у каждого есть описание результатов со скриншотами', () => {
  const homepage = readFileSync(path.join(output,'index.html'),'utf8');
  const index = readFileSync(path.join(output,'cases/index.html'),'utf8');
  assert.match(homepage,/<a href="\/cases\/">Кейсы<\/a>/);
  assert.equal(cases.length, 6);
  for (const { slug, images } of cases) {
    assert.ok(index.includes('href="/cases/' + slug + '/"'), slug);
    const page = readFileSync(path.join(output,'cases',slug,'index.html'),'utf8');
    assert.match(page,/<h2>Ход работы<\/h2>/);
    assert.match(page,/<h2>Результаты<\/h2>/);
    assert.equal((page.match(/<figure(?:\s|>)/g) ?? []).length, images.length);
  }
  const agencyCase = readFileSync(path.join(output,'cases','vk-ads-agency-leads','index.html'),'utf8');
  assert.match(agencyCase,/49 672 ₽ ÷ 87/);
  assert.match(agencyCase,/60 599,84 ₽/);
  assert.match(agencyCase,/696,55 ₽/);
  assert.match(agencyCase,/данные о квалификации обращений и продажах/);
});

test('этапы работы включают создание кабинета и выдачу доступа с инструкциями', () => {
  const about = readFileSync(path.join(output,'about/index.html'),'utf8');
  const services = readFileSync(path.join(output,'services/index.html'),'utf8');
  assert.match(services,/<main id="main" class="services-page">/);
  assert.match(services,/href="\/about\/#process"/);
  assert.match(about,/<li id="create-account">[\s\S]+?<li id="grant-access">/);
  assert.match(about,/Ваши действия/);
  assert.match(about,/Что делаю я/);
  for (const platform of ['yandex','vk']) {
    for (const anchor of ['create','access']) assert.ok(about.includes('href="/knowledge/accounts/' + platform + '/#' + anchor + '"'));
  }
});

test('имя и контакты доступны на сайте, возраст исключён', () => {
  const home = readFileSync(path.join(output,'index.html'),'utf8');
  const about = readFileSync(path.join(output,'about/index.html'),'utf8');
  const brief = readFileSync(path.join(output,'brief/index.html'),'utf8');
  assert.ok(home.includes('<p class="overline">' + profile.name + '</p>'));
  assert.ok(about.includes('<h1>' + profile.name + '</h1>'));
  assert.match(brief,/<section[^>]+id="contacts"/);
  const hrefs = [
    'https://t.me/' + profile.telegram.slice(1),
    'tel:' + profile.phone.replace(/[^\d+]/g,''),
    'mailto:' + profile.email
  ];
  for (const href of hrefs) assert.ok(brief.includes('href="' + href + '"'));
  assert.doesNotMatch(home + about + brief,/\b24\s+год[а-я]?/iu);
});

test('калькуляторы, примеры и условия оплаты собраны на существующей странице', () => {
  const html = readFileSync(path.join(output,'pricing/index.html'),'utf8');
  assert.match(html,/<details class="settlement-panel" id="settlement-calculator">/);
  for (const field of ['advance','remaining','due','overpayment','unused']) {
    assert.ok(html.includes('data-value="' + field + '"'), field);
  }
  for (const anchor of ['payment','settlement','stage-values','early-stop']) {
    assert.ok(html.includes('id="' + anchor + '"'), anchor);
  }
  assert.match(html,/Подготовка · 50%/);
  assert.match(html,/Запуск, ведение и итог · 50%/);
  assert.match(html,/спенда \(фактических расходов на рекламу\)/);
  const partial = html.match(/<details open><summary>Неполное расходование бюджета<\/summary>(.*?)<\/details>/s)?.[1];
  assert.ok(partial);
  assert.match(partial,/19\s000 ₽ \+ \(75\s000 ₽ − 50\s000 ₽\) × 22% = <strong>24\s500 ₽<\/strong>/);
  const terms = partial.match(/<dl class="settlement-terms">(.*?)<\/dl>/s)?.[1];
  assert.ok(terms);
  for (const term of [/19\s000 ₽/, /75\s000 ₽/, /50\s000 ₽/, /22%/, /24\s500 ₽/]) {
    assert.match(terms,new RegExp('<dt>' + term.source + '</dt>'));
  }
  assert.match(terms,/25\s000 ₽ × 22% = <strong>5\s500 ₽<\/strong>/);
  assert.match(partial,/24\s500 ₽ − 15\s000 ₽ = <strong>9\s500 ₽<\/strong>/);
  assert.match(html,/фактически выполненным работам из списка, который согласовали до запуска/);
  assert.match(html,/Бесплатный тест · 3\s000 ₽ – 5\s000 ₽<\/th><td>0 ₽<\/td><td>0 ₽<\/td><td>0 ₽/);
});
