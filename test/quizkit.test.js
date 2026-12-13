'use strict';

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const { validate } = require('../src/validate');
const { buildHtml, safeJson, themeCss } = require('../src/build');

const example = () => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', 'coffee', 'quiz.json'), 'utf8'));

test('example config is valid', () => {
  assert.deepStrictEqual(validate(example()), []);
});

test('detects unknown dimension in scores', () => {
  const cfg = example();
  cfg.questions[0].options[0].scores = { nope: 1 };
  assert.ok(validate(cfg).some((e) => e.includes('nope')));
});

test('detects missing result for a dimension', () => {
  const cfg = example();
  delete cfg.results.latte;
  assert.ok(validate(cfg).some((e) => e.includes('latte')));
});

test('detects unreachable dimension', () => {
  const cfg = example();
  cfg.questions.forEach((q) => q.options.forEach((o) => { delete o.scores.coldbrew; }));
  assert.ok(validate(cfg).some((e) => e.includes('coldbrew')));
});

test('variant option count must match', () => {
  const cfg = example();
  cfg.variants = [{ key: 'm', label: '男生版' }, { key: 'f', label: '女生版' }];
  cfg.questions[0].variants = { f: { options: ['only one'] } };
  assert.ok(validate(cfg).some((e) => e.includes('variants.f.options')));
});

test('safeJson cannot break out of a script tag', () => {
  const s = safeJson({ x: '</script><script>alert(1)</script>' });
  assert.ok(!s.includes('</script'));
  assert.deepStrictEqual(JSON.parse(s), { x: '</script><script>alert(1)</script>' });
});

test('themeCss ignores unsafe values', () => {
  const css = themeCss({ accent: 'red; } body { display:none', bg: '#000' });
  assert.ok(!css.includes('display:none'));
  assert.ok(css.includes('--qk-bg: #000'));
});

test('buildHtml escapes title and embeds config', () => {
  const cfg = example();
  cfg.title = '<b>x</b> $& test';
  const html = buildHtml(cfg);
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt; $&amp; test'));
  assert.ok(html.includes('window.QUIZ_CONFIG = {'));
  assert.ok(!html.includes('/*__ENGINE__*/'));
});

test('buildHtml throws on invalid config', () => {
  assert.throws(() => buildHtml({}), /配置有误/);
});
