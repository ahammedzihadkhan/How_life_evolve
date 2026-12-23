// Checks the diagram maths and that the English and Bangla lessons line up. Run: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { breed, calendarDate, CODONS, driftRun, mutateOnce } from '../src/components/diagrams/model.ts';

const read = (p) => JSON.parse(fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const text = (v) => assert.ok(typeof v === 'string' && v.trim(), `empty text: ${v}`);

// Diagram maths
assert.equal(Object.keys(CODONS).length, 64);
assert.deepEqual([CODONS.ATG, CODONS.TGG, CODONS.TAA, CODONS.GGG], ['Met', 'Trp', 'STOP', 'Gly']);
assert.ok(breed([true], 30, Math.random).every(Boolean));
assert.equal(breed([], 30, Math.random).length, 30);
assert.deepEqual(driftRun(5, 3, () => 0), [0.5, 1, 1, 1]);
for (let i = 0; i < 500; i++) {
  const dna = 'ATGGAACGTTCAGGA';
  const m = mutateOnce(dna, Math.random);
  assert.equal([...m.dna].filter((b, k) => b !== dna[k]).length, 1);
  assert.equal(m.dna.slice(0, 3), 'ATG');
}
assert.equal(calendarDate(4540).toISOString().slice(5, 10), '01-01');
assert.equal(calendarDate(66).toISOString().slice(5, 10), '12-26');

// Lessons and myths: same shape in both languages, sane answers, existing images
const visuals = fs.readFileSync(new URL('../src/components/diagrams/index.tsx', import.meta.url), 'utf8');
const hasVisual = (id) => assert.match(visuals, new RegExp(`['"]?${id}['"]?:`), `unknown diagram ${id}`);
const checkQuestion = (en, bn) => {
  assert.equal(en.options.length, bn.options.length);
  assert.ok(en.options[en.answer], `bad answer in: ${en.q}`);
  [en.q, bn.q, en.why, bn.why, ...en.options, ...bn.options].forEach(text);
};
const en = read('content/en/evo101-course.json').units;
const bn = read('content/bn/evo101-course.json').units;
assert.equal(en.length, bn.length);
en.forEach((u, i) => {
  assert.equal(u.sections.length, bn[i].sections.length, u.id);
  assert.equal(u.check.length, bn[i].check.length, u.id);
  assert.equal(u.keyWords.length, bn[i].keyWords.length, u.id);
  u.check.forEach((q, k) => checkQuestion(q, bn[i].check[k]));
  u.sections.forEach((s) => s.visual && hasVisual(s.visual));
  if (u.photo) assert.ok(fs.existsSync(new URL(`../public/${u.photo.src}`, import.meta.url)), u.photo.src);
});
const mythsEn = read('content/en/evolution-proof.json').myths;
const mythsBn = read('content/bn/evolution-proof.json').myths;
assert.equal(mythsEn.length, mythsBn.length);
mythsEn.forEach((m, i) => {
  hasVisual(m.visual);
  checkQuestion(m.check, mythsBn[i].check);
});
console.log(`OK: ${en.length} lessons, ${mythsEn.length} myths`);
