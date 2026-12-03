import { mkdir, writeFile, rm, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { layout, intro, link } from './layout.mjs';
import { homePages } from './pages-home.mjs';
import { pricingPages } from './pages-pricing.mjs';
import { knowledgePages } from './pages-knowledge.mjs';
import { reportPages } from './pages-reports.mjs';
import { casePages } from './pages-cases.mjs';

const output = new URL('../dist/', import.meta.url);
await rm(output, { recursive:true, force:true });
await mkdir(output, { recursive:true });
await cp(new URL('../public/',import.meta.url),output,{recursive:true});
const pages = [...homePages,...pricingPages,...knowledgePages,...reportPages,...casePages];
for (const [route,title,description,body] of pages) {
  const dir = new URL(route.slice(1),output);
  await mkdir(dir,{recursive:true});
  await writeFile(new URL('index.html',dir),layout(route,title,description,body));
}
await writeFile(new URL('404.html',output),layout('/404','Страница не найдена','Проверьте адрес или вернитесь на главную.',intro('Ошибка 404','Страница не найдена','Проверьте адрес или вернитесь на главную.',link('На главную','/','dark'))));
await writeFile(new URL('robots.txt',output),'User-agent: *\nDisallow: /\n');
console.log('Готово страниц:',pages.length,'·',fileURLToPath(output));
