'use strict';

/**
 * Validate a quizkit config object.
 * Returns an array of human-readable error strings (empty = valid).
 */
function validate(cfg) {
  const errors = [];
  const err = (m) => errors.push(m);

  if (!cfg || typeof cfg !== 'object') return ['配置必须是一个 JSON 对象 / config must be an object'];

  if (!isStr(cfg.id) || !/^[a-z0-9][a-z0-9-]*$/.test(cfg.id)) {
    err('id 必填，只能用小写字母、数字和短横线，例如 "coffee-test"');
  }
  if (!isStr(cfg.title)) err('title 必填');

  // dimensions
  const dims = Array.isArray(cfg.dimensions) ? cfg.dimensions : null;
  if (!dims || dims.length < 2) err('dimensions 至少要有 2 个维度');
  const dimKeys = new Set();
  (dims || []).forEach((d, i) => {
    if (!d || !isStr(d.key)) return err(`dimensions[${i}].key 必填`);
    if (dimKeys.has(d.key)) err(`dimensions 里 key 重复：${d.key}`);
    dimKeys.add(d.key);
    if (!isStr(d.name)) err(`dimensions[${i}].name 必填`);
  });

  // variants (optional)
  const variantKeys = new Set();
  if (cfg.variants !== undefined) {
    if (!Array.isArray(cfg.variants) || cfg.variants.length < 2) {
      err('variants 如果填写，至少要有 2 个版本（例如男生版 / 女生版）');
    } else {
      cfg.variants.forEach((v, i) => {
        if (!v || !isStr(v.key) || !isStr(v.label)) err(`variants[${i}] 需要 key 和 label`);
        else variantKeys.add(v.key);
      });
    }
  }

  // questions
  const qs = Array.isArray(cfg.questions) ? cfg.questions : null;
  if (!qs || qs.length === 0) err('questions 至少要有 1 道题');
  (qs || []).forEach((q, qi) => {
    const p = `questions[${qi}]`;
    if (!q || typeof q !== 'object') return err(`${p} 必须是对象`);
    if (!isStr(q.text)) err(`${p}.text 必填`);
    if (!Array.isArray(q.options) || q.options.length < 2) return err(`${p}.options 至少要 2 个选项`);
    q.options.forEach((o, oi) => {
      const op = `${p}.options[${oi}]`;
      if (!o || !isStr(o.text)) err(`${op}.text 必填`);
      if (o && o.scores !== undefined) {
        if (typeof o.scores !== 'object' || Array.isArray(o.scores)) return err(`${op}.scores 必须是 {维度key: 分数}`);
        for (const [k, v] of Object.entries(o.scores)) {
          if (!dimKeys.has(k)) err(`${op}.scores 里的维度 "${k}" 没有在 dimensions 中定义`);
          if (typeof v !== 'number' || !isFinite(v)) err(`${op}.scores.${k} 必须是数字`);
        }
      }
    });
    if (q.variants !== undefined) {
      if (typeof q.variants !== 'object') return err(`${p}.variants 必须是对象`);
      for (const [vk, vv] of Object.entries(q.variants)) {
        if (!variantKeys.has(vk)) err(`${p}.variants 里的版本 "${vk}" 没有在顶层 variants 中定义`);
        if (vv && vv.options !== undefined) {
          if (!Array.isArray(vv.options) || vv.options.length !== q.options.length) {
            err(`${p}.variants.${vk}.options 数量必须和 options 一致（${q.options.length} 个）`);
          } else if (vv.options.some((t) => !isStr(t))) {
            err(`${p}.variants.${vk}.options 里只能放选项文字`);
          }
        }
      }
    }
  });

  // results
  if (!cfg.results || typeof cfg.results !== 'object') {
    err('results 必填：每个维度一份结果文案');
  } else {
    for (const k of dimKeys) {
      const r = cfg.results[k];
      if (!r) { err(`results 缺少维度 "${k}" 的结果`); continue; }
      if (!isStr(r.title)) err(`results.${k}.title 必填`);
    }
    for (const k of Object.keys(cfg.results)) {
      if (!dimKeys.has(k)) err(`results 里的 "${k}" 没有在 dimensions 中定义`);
    }
  }

  // every dimension should be reachable
  if (qs && dimKeys.size) {
    const reach = new Set();
    qs.forEach((q) => (q.options || []).forEach((o) => Object.entries((o && o.scores) || {}).forEach(([k, v]) => { if (v > 0) reach.add(k); })));
    for (const k of dimKeys) if (!reach.has(k)) err(`维度 "${k}" 没有任何选项给它加分，永远不会被测出来`);
  }

  return errors;
}

function isStr(s) { return typeof s === 'string' && s.trim().length > 0; }

module.exports = { validate };
