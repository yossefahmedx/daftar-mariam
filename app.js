/* ============================================================
   طشة ملوخية — التطبيق
   مسارات بالهاش، وكل زر في الصفحة بيستدعي go() اللي بيعمل route()
   بنفسه، وكمان في مستمع hashchange، فمفيش زرار بيحرك العنوان من غير
   ما الصفحة تتغير. مفيش مكتبات ومفيش أنيميشن خارجي.
   ============================================================ */
(function () {
  'use strict';

  var SITE = window.SITE;
  var I = window.I;
  var view = document.getElementById('view');
  var topEl = document.getElementById('top');
  var footEl = document.getElementById('foot');
  var railEl = document.getElementById('rail');

  /* ---------------- helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rich(s) {
    return esc(s).replace(/&lt;b&gt;/g, '<b>').replace(/&lt;\/b&gt;/g, '</b>');
  }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clock(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + pad(s);
  }
  function pkey() { return Array.prototype.join.call(arguments, ':'); }
  function subById(id) {
    for (var i = 0; i < SITE.subjects.length; i++) if (SITE.subjects[i].id === id) return SITE.subjects[i];
    return SITE.subjects[0];
  }
  function qById(s, id) {
    for (var i = 0; i < s.questions.length; i++) if (s.questions[i].id === id) return s.questions[i];
    return null;
  }
  function arPlural(n, few, many) { return (n >= 3 && n <= 10) ? few : many; }
  function optLabel(q, i) { return q.t === 'tf' ? (i === 0 ? 'صح' : 'خطأ') : (q.o && q.o[i] ? q.o[i].v : ''); }

  /* ---------------- state ---------------- */
  var KEY = 'tsha.v1';
  var ST = load();
  function load() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY));
      if (r && r.v === 1) { r.read = r.read || {}; r.sum = r.sum || {}; r.ops = r.ops || {}; r.results = r.results || {}; return r; }
    } catch (e) {}
    return { v: 1, read: {}, sum: {}, ops: {}, results: {} };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }

  var SESS = {};          /* امتحانات شغالة في الذاكرة */
  var tickId = null;
  var jstate = { key: null, rows: [], checked: false, solved: false, state: 'neutral' };

  /* ---------------- progress ---------------- */
  function statsOf(s) {
    var correct = {}, k, r, i;
    for (k in ST.results) {
      if (k.indexOf(s.id + ':') !== 0) continue;
      r = ST.results[k];
      (r.correct || []).forEach(function (id) { correct[id] = 1; });
    }
    var unitsDone = 0, sumDone = 0, examsDone = 0, opsDone = 0, opsTotal = 0;
    s.units.forEach(function (u) { if (ST.read[pkey(s.id, u.id)]) unitsDone++; });
    s.summary.forEach(function (x, ix) { if (ST.sum[pkey(s.id, 'sum' + ix)]) sumDone++; });
    s.exams.forEach(function (e) { if (ST.results[pkey(s.id, e.id)]) examsDone++; });
    s.practicals.forEach(function (p) {
      opsTotal += p.steps.length;
      p.steps.forEach(function (st, ix) { if (ST.ops[pkey(s.id, p.id, ix + 1)]) opsDone++; });
    });
    var qTotal = s.questions.length, nCorrect = Object.keys(correct).length;
    return {
      qTotal: qTotal, correct: nCorrect, pct: qTotal ? Math.round(nCorrect * 100 / qTotal) : 0,
      unitsDone: unitsDone, unitsTotal: s.units.length,
      sumDone: sumDone, sumTotal: s.summary.length,
      examsDone: examsDone, examsTotal: s.exams.length,
      opsDone: opsDone, opsTotal: opsTotal
    };
  }

  function nextStep(s) {
    var st = statsOf(s), i, u, e, p, k;
    if (st.unitsDone < st.unitsTotal) {
      i = -1; s.units.forEach(function (x, ix) { if (i < 0 && !ST.read[pkey(s.id, x.id)]) i = ix; });
      u = s.units[i];
      return { label: 'الوحدة ' + (i + 1) + ': ' + u.title, hint: 'الشرح · الوحدة ' + (i + 1) + ' من ' + st.unitsTotal,
               go: '#/s/' + s.id + '/unit/' + (i + 1), cta: 'كمّلي الوحدة ' + (i + 1), short: 'الوحدة ' + (i + 1) };
    }
    if (st.sumDone < st.sumTotal) {
      i = -1; s.summary.forEach(function (x, ix) { if (i < 0 && !ST.sum[pkey(s.id, 'sum' + ix)]) i = ix; });
      return { label: s.summary[i].h, hint: 'الملخص · قسم ' + (i + 1) + ' من ' + st.sumTotal,
               go: '#/s/' + s.id + '/summary', cta: 'راجعي الملخص', short: 'الملخص' };
    }
    if (st.examsDone < st.examsTotal) {
      e = null; s.exams.forEach(function (x) { if (!e && !ST.results[pkey(s.id, x.id)]) e = x; });
      return { label: e.title, hint: 'امتحان · ' + e.qs.length + ' سؤالاً في ' + e.mins + ' دقيقة',
               go: '#/s/' + s.id + '/exam/' + e.id, cta: 'ابدئي الامتحان', short: 'امتحان' };
    }
    if (st.opsDone < st.opsTotal) {
      p = null; i = -1;
      s.practicals.forEach(function (pr) {
        if (p) return;
        pr.steps.forEach(function (stp, ix) { if (!p && !ST.ops[pkey(s.id, pr.id, ix + 1)]) { p = pr; i = ix; } });
      });
      return { label: p.title + ' · العملية ' + (i + 1), hint: 'تدريب القيود · ' + (i + 1) + ' من ' + p.steps.length,
               go: '#/s/' + s.id + '/journal/' + p.id + '/' + (i + 1), cta: 'كمّلي القيود', short: 'القيود' };
    }
    return { label: 'كل حاجة خلصت', hint: 'راجعي الغلط أو أعيدي أي امتحان', go: '#/s/' + s.id, cta: 'افتحي المادة', short: 'المادة' };
  }

  /* ---------------- shell ---------------- */
  function paint(o) {
    if (tickId) { clearInterval(tickId); tickId = null; }
    topEl.innerHTML = o.top || '';
    view.innerHTML = o.body || '';
    footEl.innerHTML = o.foot || '';
    footEl.style.display = o.foot ? '' : 'none';
    railEl.innerHTML = o.rail || '';
    document.title = (o.title ? o.title + ' — ' : '') + SITE.name;
    window.scrollTo(0, 0);
  }

  function topbar(o) {
    var back = o.back ? '<button class="back" data-go="' + o.back + '">' + I('back', 14) + ' ' + esc(o.backLabel || 'الرئيسية') + '</button>' : '';
    var stacked = (o.brand === SITE.name && SITE.nameSub)
      ? '<span class="b1">' + esc(SITE.nameTop) + '</span><span class="b2">' + esc(SITE.nameSub) + '</span>'
      : esc(o.brand);
    var right = o.brand ? '<div class="brand' + (o.mark ? ' mark' : '') + '">' + stacked + '</div>' : '<div></div>';
    var who = o.who ? '<div class="who">' + esc(o.who) + '</div>' : '';
    var bar = o.pct == null ? '' : '<div class="bar"><i style="width:' + o.pct + '%"></i></div>';
    var meta = (o.right || o.left) ? '<div class="meta"><span>' + (o.right || '') + '</span><span>' + (o.left || '') + '</span></div>' : '';
    return '<div class="row">' + right + who + back + '</div>' + bar + meta;
  }

  function ringHTML(big, small, pct) {
    pct = (pct == null) ? big : pct;
    var off = 116.2 * (1 - Math.max(0, Math.min(100, pct)) / 100);
    return '<div class="ringwrap"><svg viewBox="0 0 44 44" aria-hidden="true">' +
      '<circle class="tr" cx="22" cy="22" r="18.5"></circle>' +
      '<circle class="fg" cx="22" cy="22" r="18.5" style="stroke-dashoffset:' + off.toFixed(1) + '"></circle></svg>' +
      '<div class="lbl">' + big + '<small>' + esc(small || '') + '</small></div></div>';
  }

  function railHTML(s, active) {
    if (!s) return '';
    var st = statsOf(s);
    var items = [
      ['#/', 'الرئيسية', 'home', ''],
      ['#/s/' + s.id + '/units', 'الشرح', 'book', st.unitsDone + '/' + st.unitsTotal],
      ['#/s/' + s.id + '/summary', 'الملخص', 'notes', st.sumDone + '/' + st.sumTotal],
      ['#/s/' + s.id + '/exams', 'الامتحانات', 'quiz', st.examsDone + '/' + st.examsTotal],
      ['#/s/' + s.id + '/journal', 'تدريب القيود', 'scale', st.opsDone + '/' + st.opsTotal]
    ];
    var nav = items.map(function (it) {
      var on = (active || '').indexOf(it[3] === '' ? '#/' : it[0]) === 0 && it[1] === active ? ' on' : '';
      return '<a href="' + it[0] + '" data-go="' + it[0] + '" class="' + (it[2] === active ? 'on' : '') + '">' +
        I(it[2], 17) + esc(it[1]) + (it[3] ? '<span class="cnt">' + it[3] + '</span>' : '') + '</a>';
    }).join('');
    return '<div><div class="rname">' + esc(SITE.name) + '</div><div class="rsub">' + esc(SITE.tagline) + ' · ' + esc(s.title) + '</div></div>' +
      '<nav>' + nav + '</nav>' +
      '<div class="rprog">أسئلة صح ' + st.correct + ' من ' + st.qTotal +
        '<div class="rb"><i style="width:' + st.pct + '%"></i></div></div>' +
      '<div class="rfoot">' + esc(SITE.dev) + '<br>' + esc(SITE.phone) + '</div>';
  }

  /* ---------------- router ---------------- */
  function go(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }
  window.addEventListener('hashchange', route);

  function route() {
    var raw = location.hash.replace(/^#\/?/, '');
    var p = raw.split('/').filter(Boolean);
    try {
      if (!p.length) return paintHome(SITE.subjects[0]);
      if (p[0] === 's' && p[1]) {
        var s = subById(p[1]), r = p.slice(2);
        if (!r.length) return paintSubject(s);
        if (r[0] === 'units') return paintUnits(s);
        if (r[0] === 'unit') return paintUnit(s, parseInt(r[1], 10) || 1);
        if (r[0] === 'summary') return paintSummary(s);
        if (r[0] === 'exams') return paintExams(s);
        if (r[0] === 'exam') return paintExam(s, r[1], r[2], r[3]);
        if (r[0] === 'journal') return r[1] ? paintOp(s, r[1], parseInt(r[2], 10) || 1) : paintJournalList(s);
      }
      return paintHome(SITE.subjects[0]);
    } catch (err) {
      paint({ top: topbar({ brand: SITE.name, mark: true }), body: '<div class="empty">حصلت مشكلة في تحميل الصفحة دي.<br><button class="ghost" data-go="#/">ارجعي للرئيسية</button></div>' });
      if (window.console) console.error(err);
    }
  }

  /* ---------------- 01 home ---------------- */
  function paintHome(s) {
    var st = statsOf(s), nx = nextStep(s);
    var fresh = (st.unitsDone + st.sumDone + st.examsDone + st.opsDone + st.correct) === 0;
    var heroP = fresh
      ? 'المحاسبة المالية أول مادة، وكل حاجة فيها جاهزة. والباقي بيتضاف هنا واحدة واحدة.'
      : 'المحاسبة المالية · ' + nx.label + '.';
    var lastR = null;
    for (var rk in ST.results) {
      if (rk.indexOf(s.id + ':') !== 0) continue;
      if (!lastR || ST.results[rk].at > lastR.at) lastR = ST.results[rk];
    }
    var last = lastR ? 'آخر نتيجة ' + Math.round(lastR.score * 100 / lastR.total) + '%'
             : (st.unitsDone ? 'آخر وقفة: الوحدة ' + st.unitsDone : 'لسه مبدتيش');

    var segs = [
      ['الشرح', st.unitsDone, st.unitsTotal, ''],
      ['الملخص', st.sumDone, st.sumTotal, ''],
      ['الامتحانات', st.examsDone, st.examsTotal, 'gold'],
      ['القيود', st.opsDone, st.opsTotal, '']
    ].map(function (g) {
      var pct = g[2] ? Math.round(g[1] * 100 / g[2]) : 0;
      return '<div class="seg"><em>' + g[0] + ' ' + g[1] + ' من ' + g[2] + '</em>' +
        '<div class="sb"><i class="' + g[3] + '" style="width:' + pct + '%"></i></div></div>';
    }).join('');

    var body = '' +
      '<div class="hero rise">' + ringHTML(st.correct, 'من ' + st.qTotal, st.pct) +
        '<div><h1>' + (fresh ? 'ابدئي بالمحاسبة' : 'كمّلي من مكانك') + '</h1>' +
        '<p>' + esc(heroP) + '</p>' +
        '<div class="nx">' + I('target', 13) + '<u>' + esc(nx.short) + '</u></div></div></div>' +

      '<div class="spine rise" style="--d:1"><div class="sh"><span>الطريق كله في سطر</span>' +
        '<span>' + st.correct + ' من ' + st.qTotal + '</span></div><div class="segs">' + segs + '</div></div>' +

      SITE.subjects.map(function (x, xi) { return subjectCard(x, xi + 2); }).join('') +

      '<div class="slot rise" style="--d:5">+ مواد تانية هتتضاف هنا</div>' +
      sitefoot();

    paint({
      title: 'المواد',
      rail: railHTML(s, 'الرئيسية'),
      top: topbar({ brand: SITE.name, mark: true, who: SITE.tagline, pct: st.pct,
                    right: 'أسئلة صح ' + st.correct + ' من ' + st.qTotal, left: last }),
      body: body,
      foot: '<button class="primary" data-go="' + nx.go + '">' + esc(fresh ? nx.cta.replace('كمّلي', 'ابدئي') : nx.cta) + '</button>' +
            '<button class="ghost" data-go="#/s/' + s.id + '/exam/mix1">' + I('timer', 15) + ' امتحان شامل</button>'
    });
  }

  function subjectCard(s, d) {
    var st = statsOf(s);
    var tiles = [
      ['الشرح', st.unitsDone + ' من ' + st.unitsTotal + ' وحدات', st.unitsTotal ? st.unitsDone * 100 / st.unitsTotal : 0, 'book', 'i1', '#/s/' + s.id + '/units', ''],
      ['الملخص', st.sumDone + ' من ' + st.sumTotal + ' أقسام', st.sumTotal ? st.sumDone * 100 / st.sumTotal : 0, 'notes', 'i7', '#/s/' + s.id + '/summary', ''],
      ['الامتحانات', st.examsDone + ' من ' + st.examsTotal + ' · ' + st.qTotal + ' سؤالاً', st.examsTotal ? st.examsDone * 100 / st.examsTotal : 0, 'quiz', 'i3', '#/s/' + s.id + '/exams', ' key'],
      ['تدريب القيود', st.opsDone + ' من ' + st.opsTotal + ' ' + arPlural(st.opsTotal, 'عمليات', 'عملية'), st.opsTotal ? st.opsDone * 100 / st.opsTotal : 0, 'scale', 'i2', '#/s/' + s.id + '/journal', ' key']
    ].map(function (t) {
      return '<button class="tile' + t[6] + '" data-go="' + t[5] + '">' +
        '<div class="r"><span class="si ' + t[4] + '">' + I(t[3], 14) + '</span><b>' + t[0] + '</b></div>' +
        '<em>' + esc(t[1]) + '</em><div class="sb"><i style="width:' + Math.round(t[2]) + '%"></i></div></button>';
    }).join('');
    return '<div class="subj rise" style="--d:' + d + '"><div class="sh">' +
      '<div class="ic i1 big">' + esc(s.glyph) + '</div>' +
      '<div><b>' + esc(s.title) + '</b><span class="sub">' + esc(s.grade) + ' · ' + st.unitsTotal + ' وحدات · ' +
      st.qTotal + ' سؤالاً · ' + s.practicals.length + ' تدريبات</span></div>' +
      '<button class="go" data-go="#/s/' + s.id + '" aria-label="افتحي المادة" style="background:none;border:0;cursor:pointer">' + I('next', 18) + '</button></div>' +
      '<div class="prow"><div class="bar2"><i style="width:' + st.pct + '%"></i></div><span class="pc">' + st.correct + ' من ' + st.qTotal + '</span></div>' +
      '<div class="tiles">' + tiles + '</div></div>';
  }

  function sitefoot() {
    return '<div class="sitefoot"><div class="name">' + esc(SITE.name) + '</div>' +
      '<div class="sub">' + esc(SITE.tagline) + ' — كل المواد في مكان واحد</div>' +
      '<div class="sub" style="margin-top:14px">مجاني، ومن غير تسجيل. الموقع بيشتغل من غير إنترنت بعد أول زيارة، وتقدري تضيفيه للشاشة الرئيسية.</div>' +
      '<div class="contact"><div class="ct">عندك سؤال أو ملاحظة؟</div>' +
      '<p>لو في أي استفسار أو أي مشكلة، تقدري تتواصلي معايا على واتساب ' +
      '<a href="https://wa.me/2' + esc(SITE.phone) + '" target="_blank" rel="noopener" dir="ltr">' + esc(SITE.phone) + '</a></p></div>' +
      '<div class="sep"></div><div class="dev">' + esc(SITE.dev) + '</div>' +
      '<div class="sub" style="margin-top:8px;opacity:.7" dir="ltr">© 2026</div></div>';
  }

  /* ---------------- subject ---------------- */
  function paintSubject(s) {
    var st = statsOf(s), nx = nextStep(s);
    var rows = [
      ['الشرح', 'ست وحدات بتشرح المنهج من الأول، كل وحدة بخطوات وجدول.', st.unitsDone + ' من ' + st.unitsTotal + ' وحدات', 'book', 'i1', '#/s/' + s.id + '/units'],
      ['الملخص', 'القواعد والمعادلات والمبادئ في ورقة واحدة تراجعيها قبل الامتحان.', st.sumDone + ' من ' + st.sumTotal + ' أقسام', 'notes', 'i7', '#/s/' + s.id + '/summary'],
      ['الامتحانات', 'صح/خطأ واختيار من متعدد، بدرجة لكل سؤال ووقت بيعد، ولكل إجابة سبب.', st.examsDone + ' من ' + st.examsTotal + ' امتحانات', 'quiz', 'i3', '#/s/' + s.id + '/exams'],
      ['تدريب القيود', 'تسجيل القيود خطوة بخطوة، والموقع بيوزن المدين والدائن معاكي.', st.opsDone + ' من ' + st.opsTotal + ' عملية', 'scale', 'i2', '#/s/' + s.id + '/journal']
    ].map(function (r, i) {
      return '<button class="card rise" style="--d:' + (i + 1) + '" data-go="' + r[5] + '">' +
        '<div class="ic ' + r[4] + '">' + I(r[3], 19) + '</div>' +
        '<div><b>' + r[0] + '</b><span>' + esc(r[1]) + '</span><div class="chips"><span class="chip">' + esc(r[2]) + '</span></div></div>' +
        '<div class="go">' + I('next', 17) + '</div></button>';
    }).join('');

    paint({
      title: s.title,
      rail: railHTML(s, ''),
      top: topbar({ brand: s.title, back: '#/', backLabel: 'المواد', pct: st.pct,
                    right: st.correct + ' من ' + st.qTotal + ' سؤالاً صح', left: s.grade }),
      body: '<p class="lead rise">الخطوة اللي بعدها: ' + esc(nx.label) + '.</p>' + rows + sitefoot(),
      foot: '<button class="primary" data-go="' + nx.go + '">' + esc(nx.cta) + '</button>' +
            '<button class="ghost" data-go="#/s/' + s.id + '/exams">' + I('quiz', 15) + ' الامتحانات</button>'
    });
  }

  /* ---------------- units ---------------- */
  function paintUnits(s) {
    var list = s.units.map(function (u, i) {
      var done = !!ST.read[pkey(s.id, u.id)];
      return '<button class="card rise" style="--d:' + (i + 1) + '" data-go="#/s/' + s.id + '/unit/' + (i + 1) + '">' +
        '<div class="ic ' + (done ? 'i1' : 'i4') + '">' + (done ? I('check', 18) : (i + 1)) + '</div>' +
        '<div><b>' + esc(u.title) + '</b><span>' + esc(u.d) + '</span>' +
        '<div class="chips"><span class="chip' + (done ? ' ok' : '') + '">' + (done ? 'خلصتيها' : 'الوحدة ' + (i + 1)) + '</span></div></div>' +
        '<div class="go">' + I('next', 17) + '</div></button>';
    }).join('');
    paint({
      title: 'الشرح',
      rail: railHTML(s, 'الشرح'),
      top: topbar({ brand: 'الشرح', back: '#/s/' + s.id, pct: statsOf(s).pct,
                    right: s.units.length + ' وحدات', left: statsOf(s).unitsDone + ' خلصتيها' }),
      body: '<p class="lead rise">ست وحدات بالترتيب. كل وحدة بتخلصيها بتتحسب لوحدها.</p>' + list,
      foot: ''
    });
  }

  function blockHTML(b, d) {
    if (b.t === 'step') {
      return '<div class="step rise" style="--d:' + d + '"><div class="sh"><div class="n">' + b.n + '</div><h2>' + esc(b.h) + '</h2></div>' +
        '<p>' + rich(b.p) + '</p>' + (b.tbl ? tblHTML(b.tbl, 0) : '') + '</div>';
    }
    if (b.t === 'tbl') return '<div class="rise" style="--d:' + d + '">' + tblHTML(b, 0) + '</div>';
    if (b.t === 'v' || b.v) return '<div class="rule rise" style="--d:' + d + '">' + rich(b.v || '') + '</div>';
    if (b.rows) return '<div class="rise" style="--d:' + d + '">' + tblHTML({ caption: b.caption, h: b.h, col: b.col, rows: b.rows }, 0) + '</div>';
    return '';
  }

  function tblHTML(t, d) {
    var head = t.h ? '<tr><th>' + esc(t.h) + '</th><th>' + esc(t.col || '') + '</th></tr>' : '';
    var rows = (t.rows || []).map(function (r) {
      return '<tr><td>' + esc(r.l) + '</td><td>' + esc(r.v) + '</td></tr>';
    }).join('');
    return '<div class="tbl">' + (t.caption ? '<div class="cap">' + esc(t.caption) + '</div>' : '') +
      '<table>' + head + rows + '</table></div>';
  }

  function paintUnit(s, n) {
    n = Math.max(1, Math.min(s.units.length, n));
    var u = s.units[n - 1], st = statsOf(s), done = !!ST.read[pkey(s.id, u.id)];
    var blocks = (u.blocks || []).map(function (b, i) { return blockHTML(b, i + 1); }).join('');
    var prev = n > 1 ? '#/s/' + s.id + '/unit/' + (n - 1) : '';
    paint({
      title: u.title,
      rail: railHTML(s, 'الشرح'),
      top: topbar({ brand: 'الشرح', back: '#/s/' + s.id, pct: Math.round(n * 100 / s.units.length),
                    right: 'الوحدة ' + n + ' من ' + s.units.length, left: done ? 'خلصتيها' : u.d }),
      body: '<h1 class="pt rise">' + esc(u.title) + '</h1><p class="lead rise">' + esc(u.lead || u.d) + '</p>' + blocks +
        '<div class="note rise">' + I('check', 15) + ' لما تخلصي، اضغطي «خلصت — اللي بعدها» عشان تتسجل في تقدمك.</div>',
      foot: (prev ? '<button class="ghost nav" data-go="' + prev + '" aria-label="الوحدة السابقة" title="السابق">' + I('next', 17) + '</button>' : '') +
            '<button class="primary" data-act="unitDone" data-n="' + n + '">' + (done ? 'خلصتيها · ' : 'خلصت — ') + 'اللي بعدها</button>'
    });
  }

  /* ---------------- summary ---------------- */
  function paintSummary(s) {
    var st = statsOf(s);
    var jump = s.summary.map(function (x, i) {
      return '<button class="jumpbtn" data-act="jump" data-i="' + i + '">' + esc(x.h) + '</button>';
    }).join('');
    var secs = s.summary.map(function (x, i) {
      var done = !!ST.sum[pkey(s.id, 'sum' + i)];
      return '<div class="sechead" id="sec' + i + '">' + esc(x.h) +
        '<button class="donebtn' + (done ? ' on' : '') + '" data-act="sumDone" data-i="' + i + '">' +
        I(done ? 'check' : 'plus', 13) + (done ? 'خلصتيه' : 'خلصت القسم') + '</button></div>' +
        tblHTML({ caption: '', h: x.hl, col: x.col, rows: x.rows }) +
        (x.rule ? '<div class="rule">' + x.rule + '</div>' : '');
    }).join('');
    paint({
      title: 'الملخص',
      rail: railHTML(s, 'الملخص'),
      top: topbar({ brand: 'الملخص', back: '#/s/' + s.id, pct: Math.round(st.sumDone * 100 / (st.sumTotal || 1)),
                    right: st.sumTotal + ' أقسام', left: 'ورقة واحدة' }),
      body: '<p class="lead rise">القواعد والخطوات في ورق قليل تراجعيها قبل الامتحان.</p>' +
        '<div class="jump rise">' + jump + '</div>' + secs + sitefoot(),
      foot: '<button class="primary" data-go="#/s/' + s.id + '/exams">' + I('quiz', 15) + ' راجعي نفسك بامتحان</button>'
    });
  }

  /* ---------------- exams ---------------- */
  function examDone(s, ex) { return ST.results[pkey(s.id, ex.id)]; }

  function paintExams(s) {
    var st = statsOf(s);
    var cards = s.exams.map(function (ex, i) {
      var r = examDone(s, ex);
      var chip = r ? '<span class="chip ok">' + Math.round(r.score * 100 / r.total) + '% آخر نتيجة</span>'
                   : '<span class="chip gold">لسه مابدأتيش</span>';
      return '<button class="card rise" style="--d:' + (i + 1) + '" data-go="#/s/' + s.id + '/exam/' + ex.id + '">' +
        '<div class="ic ' + (ex.id === 'mix1' ? 'i6' : (ex.qs[0] && qById(s, ex.qs[0]).t === 'tf' ? 'i2' : 'i3')) + '">' +
        I(ex.id === 'mix1' ? 'notes' : 'quiz', 18) + '</div>' +
        '<div><b>' + esc(ex.title) + '</b><span>' + esc(ex.d) + '</span>' +
        '<div class="chips"><span class="chip">' + ex.mins + ' دقيقة</span><span class="chip">' + ex.qs.length + ' سؤالاً</span>' + chip + '</div></div>' +
        '<div class="go">' + I('next', 17) + '</div></button>';
    }).join('');
    paint({
      title: 'الامتحانات',
      rail: railHTML(s, 'الامتحانات'),
      top: topbar({ brand: 'الامتحانات', back: '#/s/' + s.id, pct: st.pct,
                    right: st.examsTotal + ' امتحانات · ' + st.qTotal + ' سؤالاً', left: 'درجة لكل سؤال' }),
      body: '<p class="lead rise">كل امتحان بدرجة لكل سؤال، والوقت بيعد لوحده، ولكل إجابة سبب مكتوب — الصح والغلط.</p>' + cards +
        '<div class="note rise"><b>قبل ما تبدأي</b>الامتحان بيتصحح لوحده في الآخر، وبعدها بتشوفي كل سؤال غلط مع السبب، ونتيجتك بتتحفظ على جهازك.</div>',
      foot: '<button class="primary" data-go="#/s/' + s.id + '/exam/mix1">' + I('timer', 15) + ' ابدئي الامتحان الشامل · 12 سؤالاً</button>'
    });
  }

  function paintExam(s, eid, a, b) {
    var ex = null;
    s.exams.forEach(function (x) { if (x.id === eid) ex = x; });
    if (!ex) return paintExams(s);
    if (!a) return paintExamIntro(s, ex);
    if (a === 'result') return paintResult(s, ex);
    if (a === 'review') return paintReview(s, ex, parseInt(b, 10) || 1);
    return paintQuestion(s, ex, parseInt(a, 10) || 1);
  }

  function paintExamIntro(s, ex) {
    var r = examDone(s, ex);
    var resume = SESS[ex.id];
    var body = '<div class="qbox rise"><div class="qnum"><span>' + esc(ex.title) + '</span>' +
      '<span class="chip gold">' + ex.qs.length + ' سؤالاً</span></div>' +
      '<div class="qtext">' + esc(ex.d) + '</div>' +
      '<div class="chips" style="margin-top:12px"><span class="chip">' + ex.mins + ' دقيقة</span>' +
      '<span class="chip">درجة لكل سؤال</span><span class="chip">الوقت بيعد لوحده</span></div></div>' +
      '<div class="note rise" style="--d:1"><b>إزاي بيشتغل</b>بتختاري الإجابة وتكملي. لو الوقت خلص، الامتحان بيتسلم لوحده باللي جاوبتيه. وفي الآخر بتشوفي درجتك وكل سؤال غلط مع السبب.</div>' +
      (r ? '<div class="note rise" style="--d:2"><b>آخر محاولة</b>' + fmt(r.score) + ' من ' + fmt(r.total) +
           ' · ' + Math.round(r.score * 100 / r.total) + '%<br><button class="linkbtn" data-go="#/s/' + s.id + '/exam/' + ex.id + '/result">شوفي النتيجة</button></div>' : '');
    paint({
      title: ex.title,
      rail: railHTML(s, 'الامتحانات'),
      top: topbar({ brand: ex.title, back: '#/s/' + s.id + '/exams', backLabel: 'الامتحانات', pct: 0,
                    right: ex.qs.length + ' سؤالاً', left: ex.mins + ' دقيقة' }),
      body: body,
      foot: '<button class="primary" data-act="startExam" data-id="' + ex.id + '">' + I('timer', 15) +
            (resume ? ' كمّلي الامتحان' : (r ? ' جرّبي تاني' : ' ابدئي الامتحان')) + '</button>'
    });
  }

  function startExam(s, ex) {
    var keep = SESS[ex.id];
    if (!keep || Date.now() > keep.endsAt) {
      SESS[ex.id] = { answers: {}, startedAt: Date.now(), endsAt: Date.now() + ex.mins * 60000 };
    }
    go('#/s/' + s.id + '/exam/' + ex.id + '/1');
  }

  function paintQuestion(s, ex, n) {
    var sess = SESS[ex.id];
    if (!sess) {
      SESS[ex.id] = { answers: {}, startedAt: Date.now(), endsAt: Date.now() + ex.mins * 60000 };
      sess = SESS[ex.id];
    } else if (Date.now() > sess.endsAt) {
      return submitExam(s, ex, true);
    }
    n = Math.max(1, Math.min(ex.qs.length, n));
    var q = qById(s, ex.qs[n - 1]);
    var answered = Object.keys(sess.answers).length;
    var sel = sess.answers[q.id];

    var opts;
    if (q.t === 'tf') {
      opts = '<div class="tf">' + [0, 1].map(function (i) {
        return '<button class="' + (sel === i ? 'sel' : '') + '" data-act="pick" data-i="' + i + '">' +
          '<b>' + (i === 0 ? 'صح' : 'خطأ') + '</b><span>' + (i === 0 ? 'العبارة صحيحة' : 'العبارة غلط') + '</span></button>';
      }).join('') + '</div>';
    } else {
      opts = (q.o || []).map(function (o, i) {
        return '<button class="opt' + (sel === i ? ' sel' : '') + '" data-act="pick" data-i="' + i + '">' +
          '<i>' + 'أبجد'[i] + '</i><span class="body-txt">' + esc(o.v) + '</span></button>';
      }).join('');
    }

    var strip = ex.qs.map(function (id, i) {
      var cls = (i + 1) === n ? 'cur' : (sess.answers[id] != null ? 'done' : '');
      return '<button class="' + cls + '" data-go="#/s/' + s.id + '/exam/' + ex.id + '/' + (i + 1) + '">' + (i + 1) + '</button>';
    }).join('');

    var last = n === ex.qs.length;
    paint({
      title: q.t === 'tf' ? 'صح وخطأ' : 'اختيار من متعدد',
      rail: railHTML(s, 'الامتحانات'),
      top: topbar({ brand: ex.title, back: '#/s/' + s.id + '/exams', backLabel: 'خروج',
                    pct: Math.round(answered * 100 / ex.qs.length),
                    right: 'سؤال ' + n + ' من ' + ex.qs.length,
                    left: 'الوقت <span class="clk">' + clock((sess.endsAt - Date.now()) / 1000) + '</span>' }),
      body: '<div class="qbox rise"><div class="qnum"><span>سؤال ' + n + '</span>' +
        '<span class="chip gold">درجة واحدة</span><span class="chip">' + esc(q.src || '') + '</span></div>' +
        '<div class="qtext">' + esc(q.q) + '</div>' + opts + '</div>' +
        '<div class="qstrip rise" style="--d:1">' + strip + '</div>' +
        '<div class="note rise" style="--d:2">' + I('target', 14) + ' تقدري تنقلي بين الأسئلة من الشريط، والإجابة بتتحفظ أول ما تختاريها.</div>',
      foot: (n > 1 ? '<button class="ghost nav" data-go="#/s/' + s.id + '/exam/' + ex.id + '/' + (n - 1) + '" aria-label="السؤال السابق">' + I('next', 17) + '</button>' : '') +
            '<button class="primary" data-act="' + (last ? 'submit' : 'nextQ') + '">' +
            (last ? 'سلّمي الامتحان' : 'السؤال اللي بعده') + '</button>'
    });
    startTimer(s, ex);
    var cur = view.querySelector('.qstrip button.cur');
    if (cur && cur.scrollIntoView) {
      try { cur.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
    }
  }

  function startTimer(s, ex) {
    var sess = SESS[ex.id];
    if (!sess) return;
    var el = view.querySelector('.clk');
    tickId = setInterval(function () {
      var left = (sess.endsAt - Date.now()) / 1000;
      if (left <= 0) {
        clearInterval(tickId); tickId = null;
        submitExam(s, ex, true);
        return;
      }
      if (el && el.parentNode) el.textContent = clock(left);
    }, 500);
  }

  function pickAnswer(s, ex, i) {
    var sess = SESS[ex.id];
    if (!sess) return;
    var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    var n = parseInt(parts[parts.length - 1], 10) || 1;
    var q = qById(s, ex.qs[n - 1]);
    sess.answers[q.id] = i;
    /* تحديث في مكانه: مفيش إعادة رسم كاملة عشان التركيز ما يتهزش */
    var box = view.querySelector('.qbox');
    if (box) {
      Array.prototype.forEach.call(box.querySelectorAll('[data-act="pick"]'), function (b) {
        b.classList.toggle('sel', parseInt(b.getAttribute('data-i'), 10) === i);
      });
    }
    var answered = Object.keys(sess.answers).length;
    var bar = topEl.querySelector('.bar > i');
    if (bar) bar.style.width = Math.round(answered * 100 / ex.qs.length) + '%';
    var cur = view.querySelector('.qstrip button.cur');
    if (cur) cur.classList.add('done');
  }

  function submitExam(s, ex, timeUp) {
    var sess = SESS[ex.id];
    if (!sess) return;
    if (tickId) { clearInterval(tickId); tickId = null; }
    var correct = [], score = 0;
    ex.qs.forEach(function (id) {
      var q = qById(s, id), sel = sess.answers[id];
      if (sel != null && sel === q.a) { score++; correct.push(id); }
    });
    ST.results[pkey(s.id, ex.id)] = {
      score: score, total: ex.qs.length, correct: correct, answers: sess.answers,
      at: Date.now(), timeUp: !!timeUp, elapsed: Math.max(0, Math.round((Date.now() - sess.startedAt) / 1000))
    };
    save();
    delete SESS[ex.id];
    go('#/s/' + s.id + '/exam/' + ex.id + '/result');
  }

  function wrongList(s, ex, r) {
    var out = [];
    ex.qs.forEach(function (id, i) {
      var q = qById(s, id);
      if (r.answers[id] == null || r.answers[id] !== q.a) out.push({ q: q, n: i + 1, sel: r.answers[id] });
    });
    return out;
  }

  function paintResult(s, ex) {
    var r = ST.results[pkey(s.id, ex.id)];
    if (!r) {
      return paint({
        title: 'النتيجة',
        rail: railHTML(s, 'الامتحانات'),
        top: topbar({ brand: 'النتيجة', back: '#/s/' + s.id + '/exams', backLabel: 'الامتحانات' }),
        body: '<div class="empty rise">' + I('quiz', 30) + '<div style="margin-top:10px">مفيش نتيجة محفوظة للامتحان ده.<br>الامتحان بيتسلم الأول، وبعدها بتظهر النتيجة.</div></div>',
        foot: '<button class="primary" data-go="#/s/' + s.id + '/exam/' + ex.id + '">ابدئي الامتحان</button>'
      });
    }
    var pct = Math.round(r.score * 100 / r.total);
    var wrong = wrongList(s, ex, r);
    var avg = r.total ? Math.round(r.elapsed / r.total) : 0;
    var list = wrong.slice(0, 8).map(function (w, i) {
      return '<button class="wrow" data-go="#/s/' + s.id + '/exam/' + ex.id + '/review/' + (i + 1) + '" style="background:none;border:0;width:100%;text-align:right;font-family:inherit;cursor:pointer">' +
        '<span class="tag2">' + (w.q.t === 'tf' ? 'صح/خطأ' : 'اختيار') + ' ' + w.n + '</span>' +
        '<span class="wt">' + esc(w.q.q.length > 62 ? w.q.q.slice(0, 62) + '…' : w.q.q) + '</span></button>';
    }).join('');
    paint({
      title: 'النتيجة',
      rail: railHTML(s, 'الامتحانات'),
      top: topbar({ brand: 'نتيجتك', back: '#/s/' + s.id + '/exams', backLabel: 'الامتحانات',
                    pct: pct, right: 'خلصت ' + r.score + ' من ' + r.total, left: 'وقت ' + clock(r.elapsed) }),
      body: (r.timeUp ? '<div class="note rise" style="border-color:var(--warn-b);background:var(--warn-l);color:var(--warn)"><b>الوقت خلص</b>الامتحان اتسلم لوحده بالإجابات اللي كانت مسجلة.</div>' : '') +
        '<div class="score rise pop"><div class="pctbig" dir="ltr">' + pct + '%</div>' +
        '<b dir="ltr">' + r.score + ' / ' + r.total + '</b>' +
        '<span>' + (wrong.length ? 'غلطت في ' + wrong.length + ' ' + (wrong.length > 10 ? 'سؤال' : 'أسئلة') + ' — كلهم مستنيينك في مراجعة الغلط'
                                : 'كل الإجابات صح. جرّبي الامتحان اللي بعده.') + '</span>' +
        '<div class="stats"><div>متوسط السؤال<b dir="ltr">' + clock(avg) + '</b></div>' +
        '<div>الوقت<b dir="ltr">' + clock(r.elapsed) + '</b></div>' +
        '<div>أسئلة غلط<b dir="ltr">' + wrong.length + '</b></div></div></div>' +
        (wrong.length ? '<div class="wlist rise" style="--d:1"><b>الأسئلة اللي غلط (' + wrong.length + ')</b>' + list +
          (wrong.length > 8 ? '<div class="sub" style="font-size:11px;color:var(--mute);padding-top:8px">وفيه ' + (wrong.length - 8) + ' كمان في المراجعة.</div>' : '') + '</div>' : '') +
        '<div class="rowbtns rise" style="--d:2"><button class="ghost" data-go="#/s/' + s.id + '/exams">' + I('quiz', 15) + ' امتحان تاني</button></div>',
      foot: wrong.length
        ? '<button class="primary" data-go="#/s/' + s.id + '/exam/' + ex.id + '/review/1">راجعي الغلط بس (' + wrong.length + ')</button>'
        : '<button class="primary" data-go="#/s/' + s.id + '/exams">امتحان تاني</button>'
    });
  }

  function paintReview(s, ex, i) {
    var r = ST.results[pkey(s.id, ex.id)];
    if (!r) return paintResult(s, ex);
    var wrong = wrongList(s, ex, r);
    if (!wrong.length) {
      return paint({
        title: 'مراجعة الغلط', rail: railHTML(s, 'الامتحانات'),
        top: topbar({ brand: 'مراجعة الغلط', back: '#/s/' + s.id + '/exam/' + ex.id + '/result', backLabel: 'النتيجة' }),
        body: '<div class="empty rise">مفيش غلط في الامتحان ده.</div>',
        foot: '<button class="primary" data-go="#/s/' + s.id + '/exams">امتحان تاني</button>'
      });
    }
    i = Math.max(1, Math.min(wrong.length, i));
    var w = wrong[i - 1], q = w.q;
    var opts = (q.t === 'tf' ? [{ v: 'صح' }, { v: 'خطأ' }] : q.o).map(function (o, ix) {
      var cls = ix === q.a ? ' right' : (ix === w.sel ? ' wrong' : '');
      var why = (q.t === 'tf' || ix === q.a) ? '' : (o.w || '');
      return '<div class="opt static' + cls + '"><i>' + (q.t === 'tf' ? (ix === 0 ? '✓' : '✕') : 'أبجد'[ix]) + '</i>' +
        '<span class="body-txt">' + esc(o.v) + (why ? '<span class="why">' + esc(why) + '</span>' : '') + '</span></div>';
    }).join('');
    var prev = i > 1 ? '#/s/' + s.id + '/exam/' + ex.id + '/review/' + (i - 1) : '';
    var next = i < wrong.length ? '#/s/' + s.id + '/exam/' + ex.id + '/review/' + (i + 1) : '';
    paint({
      title: 'مراجعة الغلط',
      rail: railHTML(s, 'الامتحانات'),
      top: topbar({ brand: 'مراجعة الغلط', back: '#/s/' + s.id + '/exam/' + ex.id + '/result', backLabel: 'النتيجة',
                    pct: Math.round(i * 100 / wrong.length), right: 'غلط ' + i + ' من ' + wrong.length,
                    left: 'سؤال ' + w.n + ' في الامتحان' }),
      body: '<div class="qbox rise"><div class="qnum"><span>سؤال ' + w.n + '</span>' +
        '<span class="chip">' + esc(q.src || '') + '</span>' +
        '<span class="chip' + (w.sel == null ? '' : ' gold') + '">' + (w.sel == null ? 'سيبتيه' : 'إجابتك: ' + esc(optLabel(q, w.sel))) + '</span></div>' +
        '<div class="qtext">' + esc(q.q) + '</div>' + opts + '</div>' +
        '<div class="fb ok rise" style="--d:1"><b>الإجابة الصح: ' + esc(optLabel(q, q.a)) + '</b>' + esc(q.why || '') + '</div>' +
        (q.note ? '<div class="note rise" style="--d:2"><b>النقطة اللي فاتتك</b>' + esc(q.note) + '</div>' : ''),
      foot: (prev ? '<button class="ghost nav" data-go="' + prev + '" aria-label="السابق">' + I('next', 17) + '</button>' : '') +
            (next ? '<button class="primary" data-go="' + next + '">اللي بعده</button>'
                  : '<button class="primary" data-go="#/s/' + s.id + '/exams">خلصت المراجعة</button>')
    });
  }

  /* ---------------- journal ---------------- */
  function paintJournalList(s) {
    var st = statsOf(s);
    var cards = s.practicals.map(function (p, i) {
      var done = 0;
      p.steps.forEach(function (x, ix) { if (ST.ops[pkey(s.id, p.id, ix + 1)]) done++; });
      return '<button class="card rise" style="--d:' + (i + 1) + '" data-go="#/s/' + s.id + '/journal/' + p.id + '/1">' +
        '<div class="ic i2">' + I('scale', 18) + '</div>' +
        '<div><b>' + esc(p.title) + '</b><span>' + esc(p.d) + '</span>' +
        '<div class="chips"><span class="chip">' + p.steps.length + ' ' + arPlural(p.steps.length, 'عمليات', 'عملية') + '</span>' +
        '<span class="chip' + (done ? ' ok' : '') + '">' + (done ? done + ' حليتها' : 'لسه مابدأتيش') + '</span></div></div>' +
        '<div class="go">' + I('next', 17) + '</div></button>';
    }).join('');
    paint({
      title: 'تدريب القيود',
      rail: railHTML(s, 'تدريب القيود'),
      top: topbar({ brand: 'تدريب القيود', back: '#/s/' + s.id, pct: Math.round(st.opsDone * 100 / (st.opsTotal || 1)),
                    right: s.practicals.length + ' تدريبات · ' + st.opsTotal + ' عملية', left: st.opsDone + ' حليتها' }),
      body: '<p class="lead rise">اختاري الطرف والحساب والمبلغ، والموقع بيوزن المدين والدائن ويصحح معاكي. التوازن لوحده مش كفاية — الحسابات لازم تكون في مكانها.</p>' + cards,
      foot: ''
    });
  }

  function jInit(s, p, idx) {
    var k = pkey(s.id, p.id, idx + 1);
    if (jstate.key !== k) {
      var solved = !!ST.ops[k];
      var model = p.steps[idx].model || [];
      jstate = {
        key: k, checked: solved, solved: solved, revealed: solved, state: solved ? 'ok' : 'neutral',
        rows: solved ? model.map(function (m) { return { s: m.s, a: m.a, v: String(m.v) }; })
                     : [{ s: 'd', a: '', v: '' }, { s: 'c', a: '', v: '' }]
      };
    }
  }

  function cleanRows() {
    return jstate.rows.filter(function (r) { return r.a && parseInt(r.v || 0, 10) > 0; })
      .map(function (r) { return { a: r.a, s: r.s, v: parseInt(r.v, 10) }; });
  }
  function sumSide(rows, side) {
    return rows.reduce(function (a, r) { return a + (r.s === side ? r.v : 0); }, 0);
  }
  function sameEntry(rows, model) {
    if (rows.length !== model.length) return false;
    var a = rows.map(function (r) { return r.a + '|' + r.s + '|' + r.v; }).sort().join('#');
    var b = model.map(function (r) { return r.a + '|' + r.s + '|' + r.v; }).sort().join('#');
    return a === b;
  }

  function weighInfo() {
    var rows = cleanRows();
    var d = sumSide(rows, 'd'), c = sumSide(rows, 'c');
    var filled = jstate.rows.filter(function (r) { return r.a && parseInt(r.v || 0, 10) > 0; }).length;
    var complete = filled >= 2 && filled === jstate.rows.length;
    return { rows: rows, d: d, c: c, complete: complete, balanced: complete && d === c };
  }

  function weighHTML(p, idx) {
    var w = weighInfo(), cls = 'neutral', msg;
    if (!jstate.checked) {
      if (!w.complete) { msg = 'كمّلي الحساب والمبلغ في كل طرف'; }
      else if (!w.balanced) { cls = 'bad'; msg = 'مش متوازن — ناقص ' + fmt(Math.abs(w.d - w.c)) + ' على ' + (w.d > w.c ? 'الدائن' : 'المدين'); }
      else { msg = 'متوازن — اضغطي تحقق'; }
    } else {
      cls = jstate.state;
      if (jstate.state === 'ok') msg = 'القيد صح — الطرفان متساويان والحسابات في مكانها';
      else if (jstate.state === 'warn') msg = 'متوازن، بس فيه طرف مش زي ما في الكتاب';
      else if (!w.complete) msg = 'لسه فيه طرف ناقص';
      else msg = 'مش متوازن — ناقص ' + fmt(Math.abs(w.d - w.c)) + ' على ' + (w.d > w.c ? 'الدائن' : 'المدين');
    }
    var total = Math.max(w.d, w.c, 1);
    return '<div class="weigh ' + cls + '"><div class="wsum"><span>المدين</span><b class="nums">' + fmt(w.d) + '</b></div>' +
      '<div class="wsep">' + (!w.complete ? '·' : (w.d === w.c ? '=' : '≠')) + '</div>' +
      '<div class="wsum"><span>الدائن</span><b class="nums">' + fmt(w.c) + '</b></div></div>' +
      '<div class="wbar"><i class="bd" style="width:' + Math.round(w.d * 100 / total) + '%"></i>' +
      '<i class="bc" style="width:' + Math.round(w.c * 100 / total) + '%"></i></div>' +
      '<div class="wmsg ' + cls + '">' + esc(msg) + '</div>';
  }

  function acctOptions(sel) {
    return '<option value="">الحساب</option>' + CUR.s.accounts.map(function (a) {
      return '<option value="' + esc(a) + '"' + (a === sel ? ' selected' : '') + '>' + esc(a) + '</option>';
    }).join('');
  }

  function rowsHTML() {
    return jstate.rows.map(function (r, i) {
      return '<div class="jrow">' +
        '<button class="sidebtn ' + r.s + '" data-act="side" data-i="' + i + '">' + (r.s === 'd' ? 'مدين' : 'دائن') + '</button>' +
        '<select data-act="acc" data-i="' + i + '" aria-label="الحساب">' + acctOptions(r.a) + '</select>' +
        '<input data-act="amt" data-i="' + i + '" inputmode="numeric" autocomplete="off" placeholder="المبلغ" value="' + (r.v ? fmt(r.v) : '') + '" aria-label="المبلغ">' +
        '<button class="del" data-act="del" data-i="' + i + '" aria-label="امسحي الطرف">' + I('trash', 15) + '</button></div>';
    }).join('');
  }

  function modelHTML(p, idx) {
    var m = p.steps[idx].model || [];
    return '<div class="tbl"><div class="cap">القيد الصح</div><table>' +
      m.map(function (r) {
        return '<tr><td>' + esc(r.a) + '</td><td>' + (r.s === 'd' ? 'مدين' : 'دائن') + ' · ' + fmt(r.v) + '</td></tr>';
      }).join('') + '</table></div>';
  }

  function paintOp(s, pid, n) {
    var p = null;
    s.practicals.forEach(function (x) { if (x.id === pid) p = x; });
    if (!p) p = s.practicals[0];
    var idx = Math.max(1, Math.min(p.steps.length, n)) - 1;
    var step = p.steps[idx];
    CUR.s = s;
    jInit(s, p, idx);
    CUR.j = { s: s, p: p, idx: idx };

    var prev = idx > 0 ? '#/s/' + s.id + '/journal/' + p.id + '/' + idx : '#/s/' + s.id + '/journal';
    var next = idx + 1 < p.steps.length ? '#/s/' + s.id + '/journal/' + p.id + '/' + (idx + 2) : '';

    var fb = '';
    if (jstate.checked) {
      fb = '<div class="fb ' + (jstate.state === 'ok' ? 'ok' : (jstate.state === 'bad' ? 'bad' : '')) + ' rise" style="--d:1;' +
        (jstate.state === 'warn' ? 'background:var(--warn-l);border:1px solid var(--warn-b);color:var(--warn)' : '') + '">' +
        '<b>' + (jstate.state === 'ok' ? 'القيد صح' : (jstate.state === 'warn' ? 'متوازن، بس مش زي الكتاب' : 'مش متوازن')) + '</b>' +
        esc(step.why || '') + (step.note ? '<span class="sub">' + esc(step.note) + '</span>' : '') + '</div>';
    }
    if (jstate.revealed && jstate.state !== 'ok') fb += modelHTML(p, idx);
    else if (!jstate.revealed) fb += '<button class="linkbtn" data-act="reveal">' + I('eye', 14) + ' شوفي القيد الصح</button>';

    paint({
      title: 'العملية ' + (idx + 1),
      rail: railHTML(s, 'تدريب القيود'),
      top: topbar({ brand: p.title, back: '#/s/' + s.id + '/journal', backLabel: 'القيود',
                    pct: Math.round((idx + 1) * 100 / p.steps.length),
                    right: 'العملية ' + (idx + 1) + ' من ' + p.steps.length, left: 'تاريخ ' + esc(step.d) }),
      body: '<div class="qbox rise"><div class="qnum"><span>' + esc(p.src || 'دفتر اليومية') + '</span>' +
        '<span class="chip gold">' + (step.model && step.model.length > 2 ? 'قيد مركّب' : 'قيد بسيط') + '</span></div>' +
        '<div class="qtext">' + esc(step.text) + '</div></div>' +
        '<div class="entry rise" style="--d:1"><div class="side"><b>الأطراف</b><span>اختاري الطرف والحساب والمبلغ</span></div>' +
        '<div id="jrows">' + rowsHTML() + '</div>' +
        '<button class="addrow" data-act="addrow">' + I('plus', 14) + ' ضيفي طرف</button>' +
        '<div id="jweigh">' + weighHTML(p, idx) + '</div></div>' + fb,
      foot: (prev ? '<button class="ghost nav" data-go="' + prev + '" aria-label="السابق">' + I('next', 17) + '</button>' : '') +
            '<button class="primary" data-act="check">' + (jstate.checked && jstate.state === 'ok' ? 'تحقق تاني' : 'تحقق') + '</button>' +
            (next && jstate.solved ? '<button class="ghost nav" data-go="' + next + '" aria-label="العملية اللي بعدها">' + I('back', 17) + '</button>' : '')
    });
  }

  function refreshWeigh() {
    var box = document.getElementById('jweigh');
    if (box && CUR.j) box.innerHTML = weighHTML(CUR.j.p, CUR.j.idx);
  }

  function doCheck() {
    if (!CUR.j) return;
    var p = CUR.j.p, idx = CUR.j.idx, step = p.steps[idx];
    var w = weighInfo();
    jstate.checked = true;
    if (!w.complete) jstate.state = 'bad';
    else if (!w.balanced) jstate.state = 'bad';
    else if (!sameEntry(w.rows, step.model || [])) jstate.state = 'warn';
    else { jstate.state = 'ok'; jstate.solved = true; ST.ops[pkey(CUR.j.s.id, p.id, idx + 1)] = 1; save(); }
    route();
    var el = document.querySelector('.weigh');
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /* ---------------- interactions ---------------- */
  var CUR = { s: null, ex: null, j: null };

  document.addEventListener('click', function (e) {
    var t = e.target;
    var g = t.closest ? t.closest('[data-go]') : null;
    if (g) { e.preventDefault(); go(g.getAttribute('data-go')); return; }
    var a = t.closest ? t.closest('[data-act]') : null;
    if (!a) return;
    var act = a.getAttribute('data-act'), s = CUR.s, ex = CUR.ex;

    if (act === 'pick') { pickAnswer(s, ex, parseInt(a.getAttribute('data-i'), 10)); return; }
    if (act === 'nextQ') {
      var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
      var n = parseInt(parts[parts.length - 1], 10) || 1;
      go('#/s/' + s.id + '/exam/' + ex.id + '/' + (n + 1)); return;
    }
    if (act === 'submit') { submitExam(s, ex, false); return; }
    if (act === 'startExam') { startExam(s, ex); return; }
    if (act === 'unitDone') {
      var un = parseInt(a.getAttribute('data-n'), 10);
      var u = s.units[un - 1];
      ST.read[pkey(s.id, u.id)] = 1; save();
      go(un < s.units.length ? '#/s/' + s.id + '/unit/' + (un + 1) : '#/s/' + s.id + '/summary'); return;
    }
    if (act === 'sumDone') {
      var i = parseInt(a.getAttribute('data-i'), 10), k = pkey(s.id, 'sum' + i);
      if (ST.sum[k]) delete ST.sum[k]; else ST.sum[k] = 1;
      save(); route(); return;
    }
    if (act === 'jump') {
      var el = document.getElementById('sec' + a.getAttribute('data-i'));
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
    }
    if (act === 'resetProgress') {
      var pr = location.hash.replace(/^#\/?/, '').split('/');
      delete ST.results[pkey(s.id, pr[3])]; save(); go('#/s/' + s.id + '/exams'); return;
    }
    if (act === 'side') { var ri = parseInt(a.getAttribute('data-i'), 10); jstate.rows[ri].s = jstate.rows[ri].s === 'd' ? 'c' : 'd'; jstate.checked = false; route(); return; }
    if (act === 'del') { var di = parseInt(a.getAttribute('data-i'), 10); if (jstate.rows.length > 2) jstate.rows.splice(di, 1); else jstate.rows[di] = { s: jstate.rows[di].s, a: '', v: '' }; jstate.checked = false; route(); return; }
    if (act === 'addrow') { jstate.rows.push({ s: 'd', a: '', v: '' }); jstate.checked = false; route(); return; }
    if (act === 'check') { doCheck(); return; }
    if (act === 'reveal') { jstate.revealed = true; jstate.checked = true; route(); return; }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t.matches || !t.matches('[data-act="amt"]')) return;
    var i = parseInt(t.getAttribute('data-i'), 10);
    var digits = t.value.replace(/[^0-9]/g, '');
    jstate.rows[i].v = digits ? String(parseInt(digits, 10)) : '';
    t.value = digits ? fmt(digits) : '';
    jstate.checked = false;
    refreshWeigh();
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t.matches || !t.matches('[data-act="acc"]')) return;
    var i = parseInt(t.getAttribute('data-i'), 10);
    jstate.rows[i].a = t.value;
    jstate.checked = false;
    refreshWeigh();
  });

  /* ---------------- init ---------------- */
  var origPaint = paint;
  paint = function (o) {
    var h = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    CUR.s = (h[0] === 's' && h[1]) ? subById(h[1]) : SITE.subjects[0];
    CUR.ex = null;
    if (h[2] === 'exam' && h[3]) SITE.subjects.forEach(function (x) { if (x.id === CUR.s.id) x.exams.forEach(function (ex) { if (ex.id === h[3]) CUR.ex = ex; }); });
    origPaint(o);
  };

  if (location.search.indexOf('flat') > -1) document.documentElement.className += ' flat';


  route();

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
