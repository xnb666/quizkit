# quizkit

> 用一个 JSON 配置文件，生成一个单文件、可离线、手机友好的性格测试网页。
> Build a self-contained, mobile-friendly personality quiz page from one JSON file.

小红书、抖音上那种「测测你是哪种 XX」的 H5 测试，结构几乎都一样：封面 → 一题一题选 → 按维度计分 → 出结果 → 生成分享图。quizkit 把这套流程做成了一个通用引擎，你只需要写题目和结果文案。

- **零依赖**：只要 Node.js 18+，不需要 npm install
- **单文件输出**：生成的 `xxx.html` 可以直接丢到任何静态托管（Cloudflare Pages、GitHub Pages、宝塔、OSS），也能直接双击打开
- **多维度计分**：每个选项可以同时给多个维度加分，按得分率排序，题目数量不均衡也公平
- **多版本题库**：支持「男生版 / 女生版」这类同一套计分、不同题面的版本
- **分享海报**：结果页一键生成 PNG 长图，手机长按即可保存
- **配置检查**：写错维度名、漏写结果、某个维度永远测不出来，都会在生成前报出来

## 快速开始

```bash
git clone https://github.com/xnb666/quizkit.git
cd quizkit

# 生成示例测试「你是哪种咖啡？」
node bin/quizkit.js build examples/coffee/quiz.json
# → dist/coffee.html，双击打开即可

# 新建你自己的测试
node bin/quizkit.js new my-test
# 编辑 my-test/quiz.json，然后：
node bin/quizkit.js build my-test/quiz.json
```

也可以全局安装：`npm install -g .`，之后直接用 `quizkit build ...`。

## 配置格式

```jsonc
{
  "id": "coffee",                    // 输出文件名，小写字母/数字/短横线
  "title": "你是哪种咖啡？",
  "subtitle": "8 道题，测出你的咖啡人格",
  "intro": "封面上的介绍文字",
  "disclaimer": "娱乐测试 · 不构成任何心理诊断",
  "theme": { "bg": "#1a1410", "card": "#241c16", "fg": "#f4ece2", "accent": "#d49a5a" },
  "share": { "footer": "海报底部的一行字" },

  "dimensions": [                    // 计分维度，至少 2 个
    { "key": "americano", "name": "美式", "color": "#c9853f" },
    { "key": "latte",     "name": "拿铁" }
  ],

  "questions": [
    {
      "title": "周末早晨",           // 可选，题目上方的小标题
      "text": "难得的周末早上，你最可能在做什么？",
      "options": [
        { "text": "按计划起床，处理没做完的事", "scores": { "americano": 2 } },
        { "text": "约朋友吃早午餐",             "scores": { "latte": 2, "americano": 1 } }
      ]
    }
  ],

  "results": {                       // 每个维度一份结果
    "americano": {
      "title": "美式",
      "subtitle": "清醒、直接、不加糖",
      "keywords": ["靠谱", "理性"],
      "desc": "结果描述……",
      "quote": "一句金句",
      "strengths": ["优势 1", "优势 2"],
      "weaknesses": ["需要留意 1"],
      "advice": ["建议 1"]
    }
  }
}
```

### 多版本题库（例如男生版 / 女生版）

计分规则共用，只是题面不同：

```jsonc
{
  "variants": [
    { "key": "m", "label": "男生版" },
    { "key": "f", "label": "女生版" }
  ],
  "questions": [
    {
      "text": "曾经和你条件差不多的兄弟，突然赚到了很多钱。",
      "options": [
        { "text": "替他高兴", "scores": { "envy": 0 } },
        { "text": "开始希望他的成功只是暂时的", "scores": { "envy": 3 } }
      ],
      "variants": {
        "f": {
          "text": "曾经和你条件差不多的闺蜜，突然赚到了很多钱。",
          "options": ["替她高兴", "开始希望她的成功只是暂时的"]
        }
      }
    }
  ]
}
```

没写 `variants` 的题目，所有版本都用默认题面。

### 结果怎么算

1. 把每道题所选选项的 `scores` 累加到对应维度
2. 每个维度的得分除以「该维度理论最高分」，得到得分率
3. 得分率最高的维度就是结果；如果并列，先比原始分，再按 `dimensions` 里的顺序

### 自定义样式

`theme` 支持 `bg`、`fg`、`card`、`accent`、`muted`、`radius`、`font`，还可以用 `customCss` 写任意 CSS 覆盖默认样式（所有类名都以 `qk-` 开头）。

## 命令

| 命令 | 作用 |
| --- | --- |
| `quizkit build <quiz.json> [-o 目录]` | 生成 HTML，默认输出到 `./dist` |
| `quizkit check <quiz.json>` | 只检查配置 |
| `quizkit new <名字>` | 用示例新建一个测试 |

## 开发

```bash
npm test          # 运行测试（node:test，无依赖）
npm run example   # 生成示例
```

欢迎提 Issue 和 PR。新功能请附带测试。

## License

MIT
