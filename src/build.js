'use strict';

const fs = require('fs');
const path = require('path');
const { validate } = require('./validate');

const SRC = __dirname;

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// JSON that is safe to embed inside a <script> tag.
function safeJson(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .split(String.fromCharCode(0x2028)).join('\\u2028')
    .split(String.fromCharCode(0x2029)).join('\\u2029');
}

const THEME_VARS = { bg: '--qk-bg', fg: '--qk-fg', card: '--qk-card', accent: '--qk-accent', muted: '--qk-muted', radius: '--qk-radius', font: '--qk-font' };

function themeCss(theme) {
  if (!theme || typeof theme !== 'object') return '';
  const lines = [];
  for (const [k, v] of Object.entries(theme)) {
    if (THEME_VARS[k] && typeof v === 'string' && !/[;{}<>]/.test(v)) lines.push(`  ${THEME_VARS[k]}: ${v};`);
  }
  let css = lines.length ? `:root {\n${lines.join('\n')}\n}\n` : '';
  if (typeof theme.customCss === 'string') css += theme.customCss.replace(/<\/style/gi, '<\\/style');
  return css;
}

/** Build a quiz config object into one self-contained HTML string. */
function buildHtml(cfg) {
  const errors = validate(cfg);
  if (errors.length) {
    const e = new Error('配置有误：\n  - ' + errors.join('\n  - '));
    e.errors = errors;
    throw e;
  }
  const tpl = fs.readFileSync(path.join(SRC, 'template.html'), 'utf8');
  const css = fs.readFileSync(path.join(SRC, 'style.css'), 'utf8');
  const engine = fs.readFileSync(path.join(SRC, 'engine.js'), 'utf8');
  const desc = cfg.description || cfg.subtitle || cfg.intro || cfg.title;

  // Use function replacers so "$" in user content is never treated as a pattern.
  return tpl
    .replace(/\{\{TITLE\}\}/g, () => escapeHtml(cfg.title))
    .replace(/\{\{DESCRIPTION\}\}/g, () => escapeHtml(String(desc).slice(0, 160)))
    .replace('/*__CSS__*/', () => css)
    .replace('/*__THEME__*/', () => themeCss(cfg.theme))
    .replace('/*__CONFIG__*/', () => safeJson(cfg))
    .replace('/*__ENGINE__*/', () => engine);
}

function buildFile(configPath, outDir) {
  const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const html = buildHtml(cfg);
  const dir = outDir || path.join(process.cwd(), 'dist');
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, `${cfg.id}.html`);
  fs.writeFileSync(out, html);
  return out;
}

module.exports = { buildHtml, buildFile, safeJson, themeCss };
