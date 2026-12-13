/* quizkit runtime — MIT License */
(function () {
  'use strict';

  var CFG = window.QUIZ_CONFIG;
  var app = document.getElementById('app');
  var state = { variant: null, idx: 0, answers: [] };

  // ---------- helpers ----------
  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') el.className = attrs[k];
      else if (k === 'text') el.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else el.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function render(node) {
    app.innerHTML = '';
    app.appendChild(node);
    window.scrollTo(0, 0);
  }
  function dimByKey(k) { for (var i = 0; i < CFG.dimensions.length; i++) if (CFG.dimensions[i].key === k) return CFG.dimensions[i]; }

  function questionView(q) {
    var v = state.variant && q.variants && q.variants[state.variant];
    return {
      title: (v && v.title) || q.title,
      text: (v && v.text) || q.text,
      options: q.options.map(function (o, i) { return (v && v.options && v.options[i]) || o.text; })
    };
  }

  // ---------- scoring ----------
  function maxPossible() {
    var max = {};
    CFG.dimensions.forEach(function (d) { max[d.key] = 0; });
    CFG.questions.forEach(function (q) {
      CFG.dimensions.forEach(function (d) {
        var best = 0;
        q.options.forEach(function (o) { var s = (o.scores || {})[d.key] || 0; if (s > best) best = s; });
        max[d.key] += best;
      });
    });
    return max;
  }

  function score() {
    var total = {};
    CFG.dimensions.forEach(function (d) { total[d.key] = 0; });
    state.answers.forEach(function (oi, qi) {
      var s = CFG.questions[qi].options[oi].scores || {};
      for (var k in s) if (k in total) total[k] += s[k];
    });
    var max = maxPossible();
    var ranked = CFG.dimensions.map(function (d, order) {
      var pct = max[d.key] ? total[d.key] / max[d.key] : 0;
      return { key: d.key, name: d.name, color: d.color, raw: total[d.key], pct: pct, order: order };
    });
    // Rank by percentage so dimensions with fewer questions are not disadvantaged;
    // ties are broken by raw score, then by the order in config.
    ranked.sort(function (a, b) { return (b.pct - a.pct) || (b.raw - a.raw) || (a.order - b.order); });
    return ranked;
  }

  // ---------- screens ----------
  function startScreen() {
    var kids = [
      h('div', { class: 'qk-badge', text: CFG.badge || '性格测试' }),
      h('h1', { class: 'qk-title', text: CFG.title }),
      CFG.subtitle ? h('p', { class: 'qk-sub', text: CFG.subtitle }) : null,
      CFG.intro ? h('p', { class: 'qk-intro', text: CFG.intro }) : null,
      h('p', { class: 'qk-meta', text: '共 ' + CFG.questions.length + ' 题 · 约 ' + Math.max(1, Math.round(CFG.questions.length * 10 / 60)) + ' 分钟' })
    ];
    var btns = h('div', { class: 'qk-start-btns' });
    if (CFG.variants && CFG.variants.length) {
      CFG.variants.forEach(function (v) {
        btns.appendChild(h('button', { class: 'qk-btn', text: v.label, onclick: function () { begin(v.key); } }));
      });
    } else {
      btns.appendChild(h('button', { class: 'qk-btn', text: CFG.startText || '开始测试', onclick: function () { begin(null); } }));
    }
    kids.push(btns);
    if (CFG.disclaimer) kids.push(h('p', { class: 'qk-disclaimer', text: CFG.disclaimer }));
    render(h('section', { class: 'qk-card qk-start' }, kids));
  }

  function begin(variant) {
    state = { variant: variant, idx: 0, answers: [] };
    questionScreen();
  }

  function questionScreen() {
    var q = CFG.questions[state.idx];
    var view = questionView(q);
    var n = CFG.questions.length;
    var progress = h('div', { class: 'qk-progress' }, [h('div', { class: 'qk-progress-bar', style: 'width:' + (state.idx / n * 100) + '%' })]);
    var opts = h('div', { class: 'qk-options' });
    view.options.forEach(function (text, oi) {
      var cls = 'qk-option' + (state.answers[state.idx] === oi ? ' is-picked' : '');
      opts.appendChild(h('button', {
        class: cls,
        onclick: function (e) {
          e.currentTarget.classList.add('is-picked');
          state.answers[state.idx] = oi;
          setTimeout(next, 180);
        }
      }, [h('span', { class: 'qk-letter', text: String.fromCharCode(65 + oi) }), h('span', { text: text })]));
    });
    var nav = h('div', { class: 'qk-nav' }, [
      state.idx > 0 ? h('button', { class: 'qk-link', text: '← 上一题', onclick: function () { state.idx--; questionScreen(); } }) : h('span'),
      h('span', { class: 'qk-count', text: (state.idx + 1) + ' / ' + n })
    ]);
    render(h('section', { class: 'qk-card qk-question' }, [
      progress,
      view.title ? h('div', { class: 'qk-qtitle', text: view.title }) : null,
      h('p', { class: 'qk-qtext', text: view.text }),
      opts,
      nav
    ]));
  }

  function next() {
    if (state.idx < CFG.questions.length - 1) { state.idx++; questionScreen(); }
    else resultScreen();
  }

  function list(title, items) {
    if (!items || !items.length) return null;
    return h('div', { class: 'qk-block' }, [
      h('h3', { text: title }),
      h('ul', null, items.map(function (t) { return h('li', { text: t }); }))
    ]);
  }

  function resultScreen() {
    var ranked = score();
    var top = ranked[0];
    var r = CFG.results[top.key];
    var dim = dimByKey(top.key);
    var color = r.color || dim.color || '';

    var bars = h('div', { class: 'qk-bars' }, ranked.map(function (d) {
      var pct = Math.round(d.pct * 100);
      return h('div', { class: 'qk-bar-row' }, [
        h('span', { class: 'qk-bar-name', text: d.name }),
        h('div', { class: 'qk-bar' }, [h('div', { class: 'qk-bar-fill', style: 'width:' + pct + '%;' + (d.color ? 'background:' + d.color : '') })]),
        h('span', { class: 'qk-bar-pct', text: pct + '%' })
      ]);
    }));

    var card = h('section', { class: 'qk-card qk-result', style: color ? '--qk-accent:' + color : '' }, [
      h('div', { class: 'qk-badge', text: CFG.resultLabel || '你的测试结果' }),
      h('h1', { class: 'qk-title', text: r.title }),
      r.subtitle ? h('p', { class: 'qk-sub', text: r.subtitle }) : null,
      r.keywords && r.keywords.length ? h('div', { class: 'qk-tags' }, r.keywords.map(function (k) { return h('span', { class: 'qk-tag', text: k }); })) : null,
      r.desc ? h('p', { class: 'qk-desc', text: r.desc }) : null,
      r.quote ? h('blockquote', { class: 'qk-quote', text: r.quote }) : null,
      h('div', { class: 'qk-block' }, [h('h3', { text: CFG.barsLabel || '各维度占比' }), bars]),
      list(CFG.strengthsLabel || '你的优势', r.strengths),
      list(CFG.weaknessesLabel || '需要留意', r.weaknesses),
      list(CFG.adviceLabel || '给你的建议', r.advice),
      h('div', { class: 'qk-actions' }, [
        h('button', { class: 'qk-btn', text: '生成分享图', onclick: function () { poster(r, ranked, color); } }),
        h('button', { class: 'qk-btn qk-btn-ghost', text: '再测一次', onclick: startScreen })
      ]),
      CFG.disclaimer ? h('p', { class: 'qk-disclaimer', text: CFG.disclaimer }) : null
    ]);
    render(card);
  }

  // ---------- share poster ----------
  var NO_START = '，。、！？；：）》」』”’…—,.!?;:)';
  function wrap(ctx, text, maxW) {
    var lines = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      // keep closing punctuation on the previous line (no line may start with ，。！？ etc.)
      if (ctx.measureText(test).width > maxW && line && NO_START.indexOf(text[i]) < 0) { lines.push(line); line = text[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function poster(r, ranked, color) {
    var css = getComputedStyle(document.documentElement);
    var bg = css.getPropertyValue('--qk-bg').trim() || '#111';
    var fg = css.getPropertyValue('--qk-fg').trim() || '#fff';
    var accent = color || css.getPropertyValue('--qk-accent').trim() || '#f5a623';
    var font = css.getPropertyValue('--qk-font').trim() || 'sans-serif';
    var W = 750, P = 56, maxW = W - P * 2;

    var c = document.createElement('canvas');
    var ctx = c.getContext('2d');
    ctx.font = '28px ' + font;
    var descLines = r.desc ? wrap(ctx, r.desc, maxW) : [];
    var barRows = Math.min(ranked.length, 8);
    var H = 420 + descLines.length * 44 + barRows * 52;

    var dpr = 2;
    c.width = W * dpr; c.height = H * dpr;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 10);

    var y = 90;
    ctx.fillStyle = fg; ctx.globalAlpha = 0.6; ctx.font = '26px ' + font;
    ctx.fillText(CFG.title, P, y); ctx.globalAlpha = 1;
    y += 90;
    ctx.fillStyle = accent; ctx.font = 'bold 64px ' + font;
    ctx.fillText(r.title, P, y);
    y += 56;
    if (r.subtitle) { ctx.fillStyle = fg; ctx.font = '28px ' + font; ctx.fillText(r.subtitle, P, y); }
    y += 50;
    ctx.fillStyle = fg; ctx.font = '28px ' + font;
    descLines.forEach(function (l) { ctx.fillText(l, P, y); y += 44; });
    y += 20;
    ranked.slice(0, barRows).forEach(function (d) {
      var pct = Math.round(d.pct * 100);
      ctx.fillStyle = fg; ctx.font = '24px ' + font;
      ctx.fillText(d.name, P, y + 22);
      ctx.globalAlpha = 0.15; ctx.fillRect(P + 160, y + 6, maxW - 240, 20); ctx.globalAlpha = 1;
      ctx.fillStyle = d.color || accent; ctx.fillRect(P + 160, y + 6, (maxW - 240) * d.pct, 20);
      ctx.fillStyle = fg; ctx.fillText(pct + '%', W - P - 60, y + 24);
      y += 52;
    });
    y += 50;
    ctx.globalAlpha = 0.5; ctx.font = '22px ' + font; ctx.fillStyle = fg;
    ctx.fillText((CFG.share && CFG.share.footer) || (CFG.share && CFG.share.url) || '长按保存图片，分享给朋友', P, y);
    ctx.globalAlpha = 1;

    var url = c.toDataURL('image/png');
    var overlay = h('div', { class: 'qk-overlay', onclick: function (e) { if (e.target === overlay) overlay.remove(); } }, [
      h('div', { class: 'qk-overlay-inner' }, [
        h('img', { src: url, alt: r.title }),
        h('p', { text: '手机上长按图片保存；电脑上点下面的按钮下载' }),
        h('div', { class: 'qk-actions' }, [
          h('a', { class: 'qk-btn', style: color ? 'background:' + color : '', href: url, download: CFG.id + '-result.png', text: '下载图片' }),
          h('button', { class: 'qk-btn qk-btn-ghost', text: '关闭', onclick: function () { overlay.remove(); } })
        ])
      ])
    ]);
    document.body.appendChild(overlay);
  }

  // expose scoring for tests / customisation
  window.quizkit = { score: score, state: function () { return state; } };
  startScreen();
})();
