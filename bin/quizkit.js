#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { buildFile } = require('../src/build');
const { validate } = require('../src/validate');

const HELP = `quizkit — 用一个 JSON 配置文件生成单文件性格测试网页

用法:
  quizkit build <quiz.json> [-o 输出目录]   生成 HTML（默认输出到 ./dist）
  quizkit check <quiz.json>                 只检查配置，不生成
  quizkit new <名字>                        新建一个测试模板 <名字>/quiz.json
  quizkit help                              显示帮助
`;

function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); }
  catch (e) { fail(`读不了 ${p}：${e.message}`); }
}
function fail(msg) { console.error('✗ ' + msg); process.exit(1); }

const [cmd, arg, ...rest] = process.argv.slice(2);

switch (cmd) {
  case 'build': {
    if (!arg) fail('请指定配置文件，例如：quizkit build quiz.json');
    const oi = rest.indexOf('-o');
    const outDir = oi >= 0 ? rest[oi + 1] : undefined;
    try {
      const out = buildFile(arg, outDir);
      console.log('✓ 已生成 ' + path.relative(process.cwd(), out));
    } catch (e) { fail(e.message); }
    break;
  }
  case 'check': {
    if (!arg) fail('请指定配置文件');
    const errors = validate(readJson(arg));
    if (errors.length) fail('配置有误：\n  - ' + errors.join('\n  - '));
    console.log('✓ 配置没有问题');
    break;
  }
  case 'new': {
    if (!arg || !/^[a-z0-9][a-z0-9-]*$/.test(arg)) fail('名字只能用小写字母、数字和短横线，例如：quizkit new my-test');
    if (fs.existsSync(arg)) fail(`${arg} 已经存在`);
    const example = readJson(path.join(__dirname, '..', 'examples', 'coffee', 'quiz.json'));
    example.id = arg;
    fs.mkdirSync(arg, { recursive: true });
    fs.writeFileSync(path.join(arg, 'quiz.json'), JSON.stringify(example, null, 2) + '\n');
    console.log(`✓ 已创建 ${arg}/quiz.json，改好内容后运行：quizkit build ${arg}/quiz.json`);
    break;
  }
  case undefined:
  case 'help':
  case '-h':
  case '--help':
    console.log(HELP);
    break;
  default:
    fail(`不认识的命令 "${cmd}"\n\n${HELP}`);
}
