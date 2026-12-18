// Проверка целостности данных РУП: часы, СРСП, банк тестов, конспекты.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ctx = { window: {} }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['program', 'lessons', 'tests', 'extra']) vm.runInContext(readFileSync(new URL(`../js/data/${f}.js`, import.meta.url), 'utf8'), ctx);
const N = ctx.NVP, sum = (a, k) => a.reduce((s, x) => s + x[k], 0);
const th = N.topics.filter(t => !t.field), fd = N.topics.filter(t => t.field);

assert.equal(th.length, 30, '30 тем теории');
assert.equal(sum(th, 'h'), 60, 'теория 60 ч');
assert.equal(sum(th, 't'), 36, 'теоретических 36 ч');
assert.equal(sum(th, 'srsp'), 24, 'СРСП 24 ч');
assert.equal(sum(th, 'srs'), 12, 'СРС 12 ч');
assert.equal(sum(fd, 'h'), 36, 'УПС 36 ч');
assert.equal(sum(fd, 'lab'), 36, 'практических 36 ч');
assert.equal(sum(N.topics, 'h'), N.meta.hours, 'всего 96 ч');
assert.equal(th.filter(t => t.n <= 17).reduce((s, t) => s + t.h, 0), N.meta.semesters[1], '1 семестр 34 ч');
assert.equal(sum(N.srsp, 'h'), 24, 'таблица СРСП 24 ч');
th.forEach(t => assert.equal(t.t + t.srsp, t.h, `часы темы ${t.code}`));
N.srsp.forEach(x => assert.ok(N.topics.find(t => t.id === x.topic)?.srsp, `СРСП ${x.topic} есть в плане`));
th.forEach(t => { const L = N.lessons[t.id]; assert.ok(L && L.body && L.key.length && L.q.length && L.hw, `конспект ${t.id}`); });
fd.forEach(t => assert.ok(N.fieldNotes[t.id], `методкарта ${t.id}`));
new Set(N.topics.map(t => t.id)).size === N.topics.length || assert.fail('дубли id');
let q = 0;
for (const [id, arr] of Object.entries(N.bank)) {
  assert.ok(N.topics.find(t => t.id === id), `тема банка ${id}`);
  arr.forEach(([text, opts, r], i) => { q++; assert.ok(text && opts.length >= 2 && opts[r] !== undefined, `${id}#${i}`); assert.equal(new Set(opts).size, opts.length, `дубли вариантов ${id}#${i}`); });
}
th.forEach(t => assert.ok(N.bank[t.id], `тест для ${t.id}`));
N.firstAid.concat(N.emergencies).forEach(s => s.steps.forEach(st => assert.ok(st.o.some(o => o[1]), `верный вариант: ${s.title}`)));
console.log(`OK: ${N.topics.length} тем, ${q} вопросов, ${N.srsp.length} заданий СРСП`);
