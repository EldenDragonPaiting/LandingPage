import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

// Execute the real helpers without adding a test framework to this static site.
const source = await readFile(new URL('../src/lib/catalog.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
}).outputText;
const catalog = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const fixtures = [
  { id: 'brush', name: 'Pincel de precisão', description: 'Para detalhes', category: 'pinceis', url: 'https://meli.la/1qzLNpi' },
  { id: 'light', name: 'Luminária', description: 'Iluminação da bancada', category: 'equipamentos', url: 'https://meli.la/26mnJg4' },
];
let failed = 0;
let checked = 0;
function check(name, run) {
  checked++;
  try { run(); console.log(`PASS ${name}`); }
  catch (error) { failed++; console.error(`FAIL ${name}: ${error.message.slice(0, 300)}`); }
}

check('duplicate affiliate URLs produce one card and keep the original tracking query', () => {
  const items = [{ ...fixtures[0], url: 'https://example.com/product?tag=studio-20&ref=a%2Fb' }, { ...fixtures[0], id: 'duplicate', url: 'https://example.com/product?tag=studio-20&ref=a%2Fb' }];
  const result = catalog.uniqueMaterials?.(items);
  assert.equal(result?.length, 1);
  assert.equal(result?.[0].url, 'https://example.com/product?tag=studio-20&ref=a%2Fb');
});
check('invalid protocols and embedded credentials never become purchase links', () => {
  for (const value of ['javascript:alert(1)', 'data:text/html,hello', 'https://name:secret@example.com', 'not-a-url', 'http://example.com']) {
    assert.equal(catalog.isExternalUrl?.(value), false);
  }
});
check('original HTTPS affiliate short links remain allowed', () => {
  assert.equal(catalog.isExternalUrl?.('https://link.amazon/B0dtTFKsd'), true);
});
check('unsafe materials are omitted without losing safe items', () => {
  const result = catalog.uniqueMaterials?.([...fixtures, { ...fixtures[0], id: 'unsafe', url: 'javascript:alert(1)' }]);
  assert.deepEqual(result?.map(item => item.id), ['brush', 'light']);
});
check('category filters show only the requested material type', () => {
  assert.deepEqual(catalog.filterMaterials?.(fixtures, 'pinceis')?.map(item => item.id), ['brush']);
});
check('search ignores accents and combines with the category filter', () => {
  assert.deepEqual(catalog.filterMaterials?.(fixtures, 'equipamentos', 'iluminacao')?.map(item => item.id), ['light']);
  assert.deepEqual(catalog.filterMaterials?.(fixtures, 'pinceis', 'luminaria'), []);
});
check('a category with no matching items returns an empty list', () => {
  assert.deepEqual(catalog.filterMaterials?.(fixtures, 'unknown'), []);
});
check('all category with blank search returns every item in its original order', () => {
  assert.deepEqual(catalog.filterMaterials?.(fixtures, 'all', '  ')?.map(item => item.id), ['brush', 'light']);
});
check('civil dates keep the supplied day without timezone rollover', () => {
  assert.equal(catalog.formatCourseDate?.('2026-12-13'), '13 de dezembro de 2026');
});
check('invalid calendar dates never display a different event day', () => {
  assert.equal(catalog.formatCourseDate?.('2026-02-31'), 'Data a confirmar');
  assert.equal(catalog.formatCourseDate?.('invalid'), 'Data a confirmar');
});

check('date fields display day/month/year regardless of the browser locale', () => {
  assert.equal(catalog.formatDateInput?.('2026-12-25'), '25/12/2026');
  assert.equal(catalog.formatDateInput?.('2026-01-05'), '05/01/2026');
  assert.equal(catalog.formatDateInput?.(''), '');
});
check('Brazilian date input converts to the original ISO storage format', () => {
  assert.equal(catalog.parseDateInput?.('25/12/2026'), '2026-12-25');
  assert.equal(catalog.parseDateInput?.('05/01/2026'), '2026-01-05');
  assert.equal(catalog.parseDateInput?.('29/02/2028'), '2028-02-29');
});
check('date input rejects impossible, incomplete and US-formatted dates', () => {
  for (const value of ['', '25/12/26', '2026-12-25', '12/25/2026', '31/02/2026', '29/02/2026', '00/12/2026']) {
    assert.equal(catalog.parseDateInput?.(value), null, value);
  }
});

// Render the real React components to exercise the public output, without mocks.
const require = createRequire(import.meta.url);
const loaded = new Map();
function loadComponent(relativePath) {
  const filename = resolve(dirname(fileURLToPath(import.meta.url)), relativePath);
  if (loaded.has(filename)) return loaded.get(filename);
  const exports = {};
  loaded.set(filename, exports);
  const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(code, { exports, URL, require: id => id.startsWith('.')
    ? loadComponent(resolve(dirname(filename), id + (id.endsWith('.tsx') || id.endsWith('.ts') ? '' : existsSync(resolve(dirname(filename), `${id}.tsx`)) ? '.tsx' : '.ts')))
    : require(id),
  });
  return exports;
}
const { Materials } = loadComponent('../src/components/Materials.tsx');
const { Courses } = loadComponent('../src/components/Courses.tsx');
const { Hero } = loadComponent('../src/components/Hero.tsx');
const studio = JSON.parse(await readFile(new URL('../src/data/studio.json', import.meta.url), 'utf8'));
check('every product exposes WhatsApp and copy controls while keeping its original purchase link', () => {
  const html = renderToStaticMarkup(createElement(Materials, { content: studio.materials }));
  const count = catalog.uniqueMaterials(studio.materials.items).length;
  assert.equal((html.match(/<summary[\s\S]*?>[\s\S]*?Compartilhar[\s\S]*?<\/summary>/g) ?? []).length, count);
  assert.equal((html.match(/>Copiar link<\/button>/g) ?? []).length, count);
  assert.equal((html.match(/>WhatsApp<\/a>/g) ?? []).length, count);
  assert.equal((html.match(/class="store-link"/g) ?? []).length, count);
});
check('category filters appear only when a category has a material', () => {
  const content = { ...studio.materials, categories: [...studio.materials.categories, { id: 'empty', name: 'Sem materiais' }] };
  const html = renderToStaticMarkup(createElement(Materials, { content }));
  assert.doesNotMatch(html, /<button[^>]*>Sem materiais<\/button>/);
  assert.match(html, /<button[^>]*>Pincéis<\/button>/);
  const withMaterial = { ...content, items: [...content.items, { ...fixtures[0], category: 'empty', url: 'https://example.com/new-brush' }] };
  assert.match(renderToStaticMarkup(createElement(Materials, { content: withMaterial })), /<button[^>]*>Sem materiais<\/button>/);
});
check('included classroom paints are grouped under materials, not take-home gifts', () => {
  const html = renderToStaticMarkup(createElement(Courses, { courses: studio.courses }));
  assert.match(html, /<h4>Materiais inclusos<\/h4>/);
  assert.doesNotMatch(html, /Você leva para casa/);
});
check('Amazon affiliate URL is rendered exactly once without an unconfirmed program claim', () => {
  const html = renderToStaticMarkup(createElement(Materials, { content: studio.materials }));
  assert.equal((html.match(/href="https:\/\/link\.amazon\/B0dtTFKsd"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /Como associado da Amazon/);
});
check('material category text stays exposed to screen readers', () => {
  const html = renderToStaticMarkup(createElement(Materials, { content: studio.materials }));
  assert.doesNotMatch(html, /class="material-art" aria-hidden="true"/);
});
check('duplicate course IDs are rejected before rendering ambiguous headings', () => {
  const result = catalog.validateStudioContent?.({ ...studio, courses: [studio.courses[0], studio.courses[0]] });
  assert.equal(result?.some(message => message.includes('ID de curso repetido')), true);
});

check('São Paulo workshop keeps its own half-hour start, date, payment and enrollment', () => {
  const html = renderToStaticMarkup(createElement(Courses, { courses: studio.courses }));
  assert.equal(studio.courses.length, 2);
  assert.match(html, /20 de dezembro de 2026/);
  assert.match(html, /Das 14h30 às 19h/);
  assert.match(html, /Arena BG/);
  assert.match(html, /R\$\s*180/);
  assert.match(html, /R\$\s*70/);
  assert.equal((html.match(/class="button button-gold enrollment-button"/g) ?? []).length, 2);
});

check('top gallery offers each course poster while displaying one complete poster at a time', () => {
  const html = renderToStaticMarkup(createElement(Hero, { brand: studio.brand, hero: studio.hero, courses: studio.courses }));
  assert.equal((html.match(/<img /g) ?? []).length, 1);
  assert.match(html, /Sorocaba · 13\/12/);
  assert.match(html, /São Paulo · 20\/12/);
  assert.match(html, /aria-pressed="true"/);
});

const gallery = loadComponent('../src/lib/gallery.ts');
const sorocabaForm = 'https://docs.google.com/forms/d/e/1FAIpQLSdlketXroDLqijbhqzUBbjeNkKtvH9fit9c7W2gjDfBQ-9rfQ/viewform';
check('Sorocaba tab links to its course details and the course links to its Google Form', () => {
  const html = renderToStaticMarkup(createElement(Hero, { brand: studio.brand, hero: studio.hero, courses: studio.courses }));
  assert.ok(html.includes(`href="#title-${studio.courses[0].id}"`));
  const courseHtml = renderToStaticMarkup(createElement(Courses, { courses: [studio.courses[0]] }));
  assert.ok(courseHtml.includes(`href="${sorocabaForm}"`));
  assert.doesNotMatch(html, /Conhecer o workshop/);
});
check('São Paulo tab links to its own course details while course enrollment remains disabled', () => {
  const hero = { ...studio.hero, images: [studio.hero.images[1], studio.hero.images[0]] };
  const html = renderToStaticMarkup(createElement(Hero, { brand: studio.brand, hero, courses: studio.courses }));
  assert.ok(html.includes(`href="#title-${studio.courses[1].id}"`));
  const courseHtml = renderToStaticMarkup(createElement(Courses, { courses: [studio.courses[1]] }));
  assert.match(courseHtml, /<button[^>]*disabled[^>]*>[\s\S]*?Inscrições<\/button>/);
  assert.doesNotMatch(html, /Inscrições em breve/);
  assert.doesNotMatch(courseHtml, /Inscrições em breve/);
  assert.doesNotMatch(html, /href="https:\/\/docs\.google\.com\/forms/);
  assert.match(html, /20 de dezembro de 2026/);
});
check('a pending empty enrollment URL is valid content for an upcoming course', () => {
  const courses = studio.courses.map((course, index) => ({ ...course, enrollmentUrl: index ? '' : sorocabaForm }));
  const errors = catalog.validateStudioContent({ ...studio, courses });
  assert.deepEqual(errors.filter(error => error.includes('URL de inscrição inválida')), []);
});
check('carousel advances and returns to the first photo after the last', () => {
  assert.equal(gallery.nextGalleryIndex?.(0, 1, 5), 1);
  assert.equal(gallery.nextGalleryIndex?.(4, 1, 5), 0);
});
check('carousel goes back and wraps from the first photo to the last', () => {
  assert.equal(gallery.nextGalleryIndex?.(3, -1, 5), 2);
  assert.equal(gallery.nextGalleryIndex?.(0, -1, 5), 4);
});
check('empty and single-photo galleries never produce an invalid index', () => {
  assert.equal(gallery.nextGalleryIndex?.(0, 1, 0), 0);
  assert.equal(gallery.nextGalleryIndex?.(0, -1, 1), 0);
});

console.log(`\n${checked - failed}/${checked} checks passed`);
if (failed) process.exitCode = 1;
