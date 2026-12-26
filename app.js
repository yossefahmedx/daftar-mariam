/* دفتر مريم — محرّك الموقع */
(function () {
  'use strict';

  var KEY = 'mariam.daftar.v2';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var nf = function (n) { return Number(n || 0).toLocaleString('en-US'); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var qs = function (k) {
    try {
      var a = new URLSearchParams((location.search || '').replace(/^\?/, ''));
      if (a.get(k) != null) return a.get(k);
      var b = new URLSearchParams((location.hash || '').replace(/^#/, ''));
      return b.get(k);
    } catch (e) { return null; }
  };

  var QB = {};
  (window.QUESTIONS || []).forEach(function (q) { QB[q.id] = q; });
  var EXAMS = window.EXAMS || [];
  var UNITS = window.UNITS || [];
  var SUMMARY = window.SUMMARY || [];
  var PRACT = window.PRACTICALS || [];
  var ACCOUNTS = window.ACCOUNTS || [];

  /* ---------------- storage ---------------- */
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function db() { var s = read(); s.prog = s.prog || {}; s.jr = s.jr || {}; s.hist = s.hist || []; return s; }
  function exState(id) {
    var s = db();
    if (!s.prog[id]) { s.prog[id] = { ans: {}, done: false, started: 0, elapsed: 0 }; write(s); }
    return s.prog[id];
  }
  function marks(q) { return q && q.m ? q.m : 1; }
  function examTotal(ex) { return ex.qs.reduce(function (t, id) { return t + marks(QB[id]); }, 0); }
  function examScore(ex, ans) {
    var got = 0;
    ex.qs.forEach(function (id) {
      var q = QB[id], a = ans[id];
      if (!q || !a) return;
      if (a.ok) got += marks(q);
    });
    return got;
  }

  /* ---------------- chrome ---------------- */
  var NAV = [
    { k: 'home', t: 'الرئيسية', h: 'index.html', d: 'M3 10.5 12 3l9 7.5V21H3z' },
    { k: 'units', t: 'الشرح', h: 'units.html', d: 'M4 4h7v16H4zM13 4h7v16h-7z' },
    { k: 'exams', t: 'الامتحانات', h: 'exams.html', d: 'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5' },
    { k: 'journal', t: 'القيود', h: 'journal.html', d: 'M4 20l3-1 11-11-2-2L5 17zM15 6l3 3' }
  ];

  function shell(o) {
    var navHtml = '<div class="nav">' + NAV.map(function (n) {
      var on = (o.page === n.k) ? ' on' : '';
      return '<a class="it' + on + '" href="' + n.h + '">' +
        '<svg viewBox="0 0 24 24"><path d="' + n.d + '"/></svg><span>' + n.t + '</span></a>';
    }).join('') + '</div>';

    var menu = '<div id="menu" class="menu hidden">' +
      ['index.html|الرئيسية', 'units.html|الشرح', 'summary.html|الملخص', 'exams.html|الامتحانات',
        'journal.html|تدريب القيود', 'progress.html|تقدمي'].map(function (x) {
          var p = x.split('|');
          return '<a href="' + p[0] + '">' + p[1] + '</a>';
        }).join('') + '</div>';

    document.body.innerHTML =
      '<div class="screen">' +
        '<div class="bar">' +
          '<div class="seal">م</div>' +
          '<div><div class="name">دفتر مريم</div><div class="sub">' + esc(o.sub) + '</div></div>' +
          '<div class="spacer"></div>' +
          '<div class="burger" id="burger"><i></i><i></i><i></i></div>' +
        '</div>' + menu +
        (o.head || '') +
        '<div class="body">' + o.body + '</div>' +
        (o.foot ? '<div class="foot">' + o.foot + '</div>' : '') +
        navHtml +
      '</div>';

    var b = $('#burger'), m = $('#menu');
    if (b) b.addEventListener('click', function () { m.classList.toggle('hidden'); });
  }

  /* ---------------- home ---------------- */
  function mountHome() {
    var s = db(), ansCount = 0, total = 0, doneExams = 0;
    EXAMS.forEach(function (ex) {
      total += ex.qs.length;
      ansCount += Object.keys(s.prog[ex.id] ? s.prog[ex.id].ans : {}).length;
      if (s.prog[ex.id] && s.prog[ex.id].done) doneExams++;
    });
    var pct = total ? Math.round(ansCount / total * 100) : 0;
    var last = s.hist.length ? s.hist[s.hist.length - 1] : null;

    var resumeTxt = last
      ? 'آخر امتحان · ' + last.title + ' · ' + last.score + ' من ' + last.total
      : 'لسه ما بدأتيش — ابدئي من الوحدة الأولى';

    var body =
      '<div class="eyebrow">كل المنهج في مكان واحد</div>' +
      '<h1>المحاسبة من أول قيد<br>لآخر ميزانية</h1>' +
      '<div class="lead">شرح مبني على دفترك وكتاب الدكتور، وملخص ورقة واحدة، وامتحانات بدرجات، وتدريب على القيود يوزن المدين والدائن بنفسه.</div>' +
      '<a href="progress.html" style="display:block">' +
        '<div class="resume">' +
          '<div><div class="k">آخر وقفة</div><div class="v">' + esc(resumeTxt) + '</div>' +
          '<div class="bar-thin"><i style="width:' + pct + '%"></i></div></div>' +
          '<div class="pct">' + pct + '٪</div>' +
        '</div>' +
      '</a>' +
      '<div class="list">' +
        card('1', 'الشرح', 'الوحدات مشروحة خطوة خطوة، بنفس ترتيب المنهج.', UNITS.length + ' وحدات', 'units.html') +
        card('2', 'الملخص', 'القواعد والخطوات في ورق قليل تراجعيه قبل الامتحان.', SUMMARY.length + ' أقسام', 'summary.html') +
        card('3', 'الامتحانات', 'صح/خطأ واختيار من متعدد وعملي، بدرجات، ولكل خطأ سبب مكتوب.', countQ('mcq') + countQ('tf') + ' سؤالاً', 'exams.html') +
        card('4', 'تدريب القيود', 'تسجّلي القيد بنفسك، والموقع يوزن المدين والدائن.', PRACT.length + ' تدريبات', 'journal.html') +
      '</div>' +
      '<div class="tagline">الامتحانات بتتحفظ لوحدها، وتقدري ترجعي لأي سؤال بعد التسليم.</div>';

    shell({ page: 'home', sub: 'محاسبة مالية · الفرقة الأولى', body: body });
  }
  function countQ(t) { return (window.QUESTIONS || []).filter(function (q) { return q.t === t; }).length; }
  function card(n, t, d, m, href) {
    return '<a class="item" href="' + href + '"><div class="n">' + n + '</div>' +
      '<div><div class="t">' + t + '</div><div class="d">' + d + '</div><div class="m">' + m + '</div></div>' +
      '<div class="arrow">‹</div></a>';
  }

  /* ---------------- units ---------------- */
  function mountUnits() {
    var body = '<div class="eyebrow">الشرح</div><h1>الوحدات</h1>' +
      '<div class="lead">كل وحدة شرح قصير، وجدول من دفترك، وقاعدة تتحفظ.</div><div class="list">' +
      UNITS.map(function (u, i) {
        return '<a class="item" href="unit.html#u=' + u.id + '"><div class="n">' + (i + 1) + '</div>' +
          '<div><div class="t">' + esc(u.title) + '</div><div class="d">' + esc(u.d) + '</div>' +
          '<div class="m">' + u.blocks.length + ' أجزاء</div></div><div class="arrow">‹</div></a>';
      }).join('') + '</div>';
    shell({ page: 'units', sub: 'الشرح', body: body });
  }

  function mountUnit() {
    var u = UNITS.filter(function (x) { return x.id === qs('u'); })[0];
    if (!u) { location.replace('units.html'); return; }
    var idx = UNITS.indexOf(u), next = UNITS[idx + 1];
    var body = '<div class="eyebrow">الوحدة ' + (idx + 1) + ' من ' + UNITS.length + '</div>' +
      '<h1>' + esc(u.title) + '</h1><div class="lead">' + esc(u.lead || u.d) + '</div>' +
      u.blocks.map(renderBlock).join('');
    var foot = next
      ? '<a class="btn" href="unit.html#u=' + next.id + '">التالي: ' + esc(next.title) + '</a>'
      : '<a class="btn" href="exams.html">روحي للامتحانات</a>';
    shell({ page: 'units', sub: 'الشرح · ' + u.title, body: body, foot: foot });
  }

  function renderBlock(b) {
    if (b.t === 'step') {
      return '<div class="step"><div class="h"><div class="num">' + b.n + '</div>' +
        '<div class="ttl">' + esc(b.h) + '</div></div>' +
        (b.p ? '<p>' + esc(b.p) + '</p>' : '') +
        (b.tbl ? renderTbl(b.tbl) : '') + '</div>';
    }
    if (b.t === 'tbl') return renderTbl(b);
    if (b.t === 'rule') return '<div class="rule">' + b.v + '</div>';
    if (b.t === 'note') return '<div class="note"><div class="h">' + esc(b.h) + '</div><p>' + b.v + '</p></div>';
    if (b.t === 'eq') {
      return '<div class="eq" style="margin-top:12px">' + b.rows.map(function (r) {
        return '<div class="r"><span class="k">' + esc(r[0]) + '</span><span class="v">' + r[1] + '</span></div>';
      }).join('') + '</div>';
    }
    if (b.t === 'list') {
      return '<div class="tbl" style="margin-top:10px">' + b.items.map(function (x) {
        return '<div class="r" style="padding:8px 0;border-bottom:1px solid var(--rule);font-size:13px;line-height:1.85">' + x + '</div>';
      }).join('') + '</div>';
    }
    return '<p style="font-size:13px;line-height:1.9;color:var(--ink2);margin-top:12px">' + b.v + '</p>';
  }

  function renderTbl(t) {
    var numeric = t.col === 'المبلغ' || (!t.h && !t.col);
    var rows = t.rows.map(function (r) {
      var cls = r.c === 'sum' ? ' class="sum"' : (r.c === 'sub' ? ' class="sub"' : '');
      var ncls = numeric ? ' class="n"' : '';
      return '<tr' + cls + '><td>' + r.l + '</td><td' + ncls + '>' + (r.v == null ? '' : r.v) + '</td></tr>';
    }).join('');
    return '<table class="tbl' + (numeric ? ' num' : '') + '">' + (t.caption ? '<caption>' + esc(t.caption) + '</caption>' : '') +
      '<tr><th>' + esc(t.h || 'البيان') + '</th><th' + (numeric ? ' class="n"' : '') + '>' + esc(t.col || 'المبلغ') + '</th></tr>' + rows + '</table>';
  }

  /* ---------------- summary ---------------- */
  function mountSummary() {
    var body = '<div class="eyebrow">الملخص</div><h1>ورقة واحدة</h1>' +
      '<div class="lead">القواعد اللي بتتسأل في الامتحان، من غير كلام.</div>' +
      SUMMARY.map(function (s) {
        return '<div class="sec">' + esc(s.h) + '</div>' + renderTbl({ rows: s.rows, h: s.hl, col: s.col }) +
          (s.rule ? '<div class="rule">' + s.rule + '</div>' : '');
      }).join('');
    shell({ page: 'units', sub: 'الملخص', body: body, foot: '<a class="btn" href="exams.html">امتحني نفسي</a>' });
  }

  /* ---------------- exams list ---------------- */
  function mountExams() {
    var s = db();
    var body = '<div class="eyebrow">الامتحانات</div><h1>امتحانات بدرجات</h1>' +
      '<div class="lead">كل سؤال بدرجته، والتصحيح فوري بسبب مكتوب لكل اختيار غلط.</div><div class="list">' +
      EXAMS.map(function (ex, i) {
        var st = s.prog[ex.id] || { ans: {}, done: false };
        var got = examScore(ex, st.ans), tot = examTotal(ex);
        var answered = Object.keys(st.ans).length;
        var state = st.done
          ? '<span class="pill g">خلصت · ' + got + ' / ' + tot + '</span>'
          : (answered ? '<span class="pill">بدأت · ' + answered + ' من ' + ex.qs.length + '</span>' : '<span class="pill">لسه</span>');
        return '<a class="item" href="exam.html#e=' + ex.id + '"><div class="n">' + (i + 1) + '</div>' +
          '<div><div class="t">' + esc(ex.title) + '</div><div class="d">' + esc(ex.d) + '</div>' +
          '<div class="m">' + ex.qs.length + ' سؤالاً · ' + tot + ' درجة · ' + ex.mins + ' دقيقة ' + state + '</div></div>' +
          '<div class="arrow">‹</div></a>';
      }).join('') + '</div>';
    shell({ page: 'exams', sub: 'الامتحانات', body: body });
  }

  /* ---------------- exam runner ---------------- */
  function mountExam() {
    var ex = EXAMS.filter(function (x) { return x.id === qs('e'); })[0];
    if (!ex) { location.replace('exams.html'); return; }

    var s = db();
    var st = s.prog[ex.id] || (s.prog[ex.id] = { ans: {}, done: false, started: 0, elapsed: 0 });
    if (!st.started) { st.started = Date.now(); write(s); }

    if (qs('r') === '1') return renderResult(ex, st);

    var i = parseInt(qs('i') || '0', 10);
    if (isNaN(i) || i < 0) i = 0;
    if (i >= ex.qs.length) return renderResult(ex, st);

    var q = QB[ex.qs[i]];
    if (!q) { location.replace('exams.html'); return; }

    var answered = st.ans[q.id] || null;
    var pick = null;

    function head() {
      var left = ex.mins * 60 - Math.floor((Date.now() - st.started) / 1000);
      if (left < 0) left = 0;
      var mm = Math.floor(left / 60), ss = left % 60;
      var got = examScore(ex, st.ans), tot = examTotal(ex);
      return '<div class="examhead"><div class="title">' + esc(ex.title) + '</div><div class="row">' +
        '<div class="cell"><div class="k">المادة</div><div class="v">محاسبة مالية</div></div>' +
        '<div class="cell"><div class="k">الزمن الباقي</div><div class="v" id="clock">' +
          (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss + '</div></div>' +
        '<div class="cell"><div class="k">الدرجة</div><div class="v" dir="ltr">' + got + ' / ' + tot + '</div></div>' +
        '</div></div>';
    }

    function dots() {
      if (ex.qs.length > 12) {
        return '<div class="bar-thin" style="margin-top:22px"><i style="width:' +
          Math.round(i / ex.qs.length * 100) + '%"></i></div>';
      }
      return '<div class="dots">' + ex.qs.map(function (id, k) {
        var cls = st.ans[id] ? 'done' : '';
        if (k === i) cls = 'on';
        return '<i class="' + cls + '"></i>';
      }).join('') + '</div>';
    }

    function body() {
      var html = '<div class="qtop"><div class="qn">السؤال ' + (i + 1) + ' من ' + ex.qs.length + '</div>' +
        '<div class="mark">' + (marks(q) > 1 ? marks(q) + ' درجات' : 'درجة') + '</div></div>' +
        '<div class="qtext">' + esc(q.q) + '</div>';

      if (q.t === 'mcq' || q.scratch) {
        html += '<div class="scratch"><div class="lbl"><b>مساحة الحل</b><span>اختياري</span></div>' +
          '<div class="lines"><i></i><i></i><i></i></div>' +
          '<div class="ph">اكتبي خطواتك هنا قبل ما تختاري…</div></div>';
      }

      var opts = q.o || [{ v: 'صح' }, { v: 'خطأ' }];
      html += '<div class="opts' + (answered ? ' answered' : '') + '" id="opts">' + opts.map(function (o, k) {
        var cls = 'opt', tag = '', lbl = 'أبجد'[k] || (k + 1);
        var right = answered ? (k === q.a) : false;
        var chosen = answered ? (k === answered.p) : false;
        if (right) { cls += ' right'; lbl = '✓'; }
        if (chosen && !right) { cls += ' wrong'; lbl = '×'; }
        if (!answered) { cls = 'opt'; lbl = 'أبجد'[k] || String(k + 1); }
        return '<div class="' + cls + '" data-k="' + k + '"><div class="l">' + lbl + '</div>' +
          '<div class="v">' + esc(o.v) + (right ? '<small>الإجابة الصحيحة</small>' : '') +
          (chosen && !right ? '<small>إجابتك</small>' : '') + '</div></div>';
      }).join('') + '</div>';

      if (answered) html += feedback(q, answered);
      html += dots();
      return html;
    }

    function foot() {
      if (answered) {
        var last = i === ex.qs.length - 1;
        return '<a class="btn" href="exam.html#e=' + ex.id + '&i=' + (last ? i : i + 1) + '">' +
          (last ? 'شوفي النتيجة' : 'السؤال التالي') + '</a>';
      }
      return '<button class="btn" id="confirm" disabled>تأكيد الإجابة</button>';
    }

    function draw() {
      shell({ page: 'exams', sub: ex.title, head: head(), body: body(), foot: foot() });
      bind();
      tick();
    }

    function bind() {
      $$('#opts .opt').forEach(function (el) {
        el.addEventListener('click', function () {
          if (answered) return;
          pick = parseInt(el.dataset.k, 10);
          $$('#opts .opt').forEach(function (x) { x.classList.remove('pick'); });
          el.classList.add('pick');
          var btn = $('#confirm');
          if (btn) btn.disabled = false;
        });
      });
      var btn = $('#confirm');
      if (btn) btn.addEventListener('click', function () {
        if (pick == null) return;
        var s2 = db();
        var st2 = s2.prog[ex.id] || st;
        st2.ans[q.id] = { p: pick, ok: pick === q.a };
        st2.started = st2.started || Date.now();
        write(s2);
        st = st2; answered = st.ans[q.id];
        draw();
      });
    }

    var clockTimer = null;
    function tick() {
      if (clockTimer) clearInterval(clockTimer);
      clockTimer = setInterval(function () {
        var el = $('#clock');
        if (!el) { clearInterval(clockTimer); return; }
        var left = ex.mins * 60 - Math.floor((Date.now() - st.started) / 1000);
        if (left <= 0) { clearInterval(clockTimer); finish(ex, st); return; }
        var mm = Math.floor(left / 60), ss = left % 60;
        el.textContent = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
      }, 1000);
    }

    draw();
  }

  function feedback(q, a) {
    var ok = a.ok;
    var why = q.why || '';
    var list = '';
    if (q.t === 'mcq' && q.o) {
      var items = q.o.map(function (o, k) {
        if (k === q.a || !o.w) return '';
        return '<div class="r"><b>' + esc(o.v) + '</b><span>' + esc(o.w) + '</span></div>';
      }).join('');
      if (items) list = '<div class="optlist">' + items + '</div>';
    }
    var eq = '';
    if (q.eq && q.eq.length) {
      eq = '<div class="eq">' + q.eq.map(function (r) {
        return '<div class="r"><span class="k">' + esc(r[0]) + '</span><span class="v">' + r[1] + '</span></div>';
      }).join('') + '</div>';
    }
    return '<div class="why' + (ok ? ' ok' : '') + '">' +
      '<div class="h' + (ok ? ' ok' : '') + '">' + (ok ? 'إجابتك صح' : 'ليه إجابتك غلط') + '</div>' +
      '<p>' + why + '</p>' + eq + list + '</div>' +
      (q.note ? '<div class="note"><div class="h">النقطة اللي فاتتك</div><p>' + q.note + '</p></div>' : '');
  }

  function finish(ex, st) {
    var s = db();
    var st2 = s.prog[ex.id] || st;
    if (!st2.done) {
      st2.done = true;
      st2.elapsed = Math.round((Date.now() - (st2.started || Date.now())) / 1000);
      var sc = examScore(ex, st2.ans), tot = examTotal(ex);
      s.hist.push({ id: ex.id, title: ex.title, score: sc, total: tot, at: Date.now() });
      write(s);
    }
    location.replace('exam.html#e=' + ex.id + '&r=1');
  }

  function renderResult(ex, st) {
    var s = db();
    st = s.prog[ex.id] || st;
    var got = examScore(ex, st.ans), tot = examTotal(ex);
    var pct = tot ? Math.round(got / tot * 100) : 0;

    if (!st.done) {
      st.done = true;
      st.elapsed = st.elapsed || Math.round((Date.now() - (st.started || Date.now())) / 1000);
      if (!s.hist.some(function (h) { return h.id === ex.id && Math.abs(h.at - Date.now()) < 5000; })) {
        s.hist.push({ id: ex.id, title: ex.title, score: got, total: tot, at: Date.now() });
      }
      write(s);
    }

    var byType = {};
    ex.qs.forEach(function (id) {
      var q = QB[id]; if (!q) return;
      var k = q.t === 'tf' ? 'صح / خطأ' : (q.t === 'mcq' ? 'اختيار من متعدد' : 'عملي');
      byType[k] = byType[k] || { got: 0, tot: 0 };
      byType[k].tot += marks(q);
      if (st.ans[id] && st.ans[id].ok) byType[k].got += marks(q);
    });

    var wrong = ex.qs.map(function (id, k) { return { id: id, k: k, q: QB[id], a: st.ans[id] }; })
      .filter(function (x) { return x.q && (!x.a || !x.a.ok); });
    var skipped = wrong.filter(function (x) { return !x.a; }).length;

    var body = '<div class="eyebrow">' + esc(ex.title) + '</div><h1>النتيجة</h1>' +
      '<div class="grade"><div class="big" dir="ltr">' + got + ' <small>/ ' + tot + '</small></div>' +
        '<div class="meta"><div class="p">' + pct + '%</div>' +
        '<div class="l">' + ex.qs.length + ' سؤالاً · ' + Math.max(1, Math.round((st.elapsed || 0) / 60)) + ' دقيقة</div></div></div>' +
      (Object.keys(byType).length > 1 ? '<div class="brk">' + Object.keys(byType).map(function (k) {
        var b = byType[k], w = b.tot ? Math.round(b.got / b.tot * 100) : 0;
        return '<div class="r"><span>' + k + '</span><div class="b"><i style="width:' + w + '%"></i></div>' +
          '<span class="s">' + b.got + ' / ' + b.tot + '</span></div>';
      }).join('') + '</div>' : '');

    if (wrong.length) {
      body += '<div class="tagline">' + (skipped ? 'الأسئلة اللي غلطتي فيها أو سبتيها فاضية' : 'الأسئلة اللي غلطتي فيها') + '</div><div class="wr">' +
        wrong.map(function (x) {
          var q = x.q, a = x.a;
          var yours = !a ? 'ماحلّتيهاش'
            : (q.t === 'mcq' && q.o && q.o[a.p] ? q.o[a.p].v : (a.p === 0 ? 'صح' : 'خطأ'));
          var right = q.t === 'mcq' && q.o ? q.o[q.a].v : (q.a === 0 ? 'صح' : 'خطأ');
          return '<a class="r" href="exam.html#e=' + ex.id + '&i=' + x.k + '"><div class="n">' + (x.k + 1) + '</div>' +
            '<div><div class="t">' + esc(q.short || q.q.slice(0, 60)) + '</div>' +
            '<div class="s">إجابتك: ' + esc(yours) + ' · <em>الصحيح: ' + esc(right) + '</em></div></div></a>';
        }).join('') + '</div>';
    } else {
      body += '<div class="note" style="margin-top:18px"><div class="h">كل الإجابات صح</div><p>جرّبي الامتحان اللي بعده، أو راجعي القيود العملية.</p></div>';
    }

    body += '<div class="rule" style="margin-top:16px"><b>الخطوة الجاية:</b> ' +
      (wrong.length ? 'افتحي أخطاءك الأول، وبعدها أعيدي الامتحان من غير ما تشوفي الحل.'
        : 'روحي لامتحان العملي، لأن القيود هي اللي بتفرق في الدرجة.') + '</div>';

    var foot = '<div style="display:flex;gap:8px">' +
      '<a class="btn" style="flex:1.35" href="exams.html">كل الامتحانات</a>' +
      '<a class="btn ghost" style="flex:1" href="exam.html#e=' + ex.id + '&reset=1">إعادة</a></div>';

    if (qs('reset') === '1') {
      var s3 = db(); delete s3.prog[ex.id]; write(s3);
      location.replace('exam.html#e=' + ex.id);
      return;
    }

    shell({ page: 'exams', sub: 'نتيجة · ' + ex.title, body: body, foot: foot });
  }

  /* ---------------- journal ---------------- */
  function mountJournalList() {
    var s = db();
    var body = '<div class="eyebrow">تدريب القيود</div><h1>سجّلي القيد بنفسك</h1>' +
      '<div class="lead">اختاري الحساب والطرف والمبلغ، والموقع يوزن المدين والدائن ويصحّح لك.</div><div class="list">' +
      PRACT.map(function (p, i) {
        var done = p.steps.filter(function (_, k) { return s.jr[p.id + ':' + k] && s.jr[p.id + ':' + k].ok; }).length;
        var pill = done === p.steps.length
          ? '<span class="pill g">خلصت</span>'
          : (done ? '<span class="pill">' + done + ' من ' + p.steps.length + '</span>' : '<span class="pill">لسه</span>');
        return '<a class="item" href="journal.html#p=' + p.id + '"><div class="n">' + (i + 1) + '</div>' +
          '<div><div class="t">' + esc(p.title) + '</div><div class="d">' + esc(p.d) + '</div>' +
          '<div class="m">' + p.steps.length + ' عملية · ' + esc(p.src || '') + ' ' + pill + '</div></div>' +
          '<div class="arrow">‹</div></a>';
      }).join('') + '</div>';
    shell({ page: 'journal', sub: 'تدريب القيود', body: body });
  }

  function mountJournalStep() {
    var p = PRACT.filter(function (x) { return x.id === qs('p'); })[0];
    if (!p) { location.replace('journal.html'); return; }
    var si = parseInt(qs('s') || '0', 10);
    if (isNaN(si) || si < 0) si = 0;
    if (si >= p.steps.length) si = p.steps.length - 1;
    var step = p.steps[si];
    var key = p.id + ':' + si;
    var s = db();
    var saved = s.jr[key] || { rows: [{ a: '', s: 'd', v: '' }], checked: false };

    function totals(rows) {
      var d = 0, c = 0;
      rows.forEach(function (r) {
        var v = Number(String(r.v).replace(/[^\d.]/g, '')) || 0;
        if (r.s === 'd') d += v; else c += v;
      });
      return { d: d, c: c };
    }

    function rowsHtml(rows, marksArr) {
      return rows.map(function (r, k) {
        var cls = 'jrow' + (marksArr ? (marksArr[k] === 'good' ? ' good' : ' bad') : '');
        var opts = ['<option value="">اختاري الحساب</option>'].concat(ACCOUNTS.map(function (a) {
          return '<option' + (a === r.a ? ' selected' : '') + '>' + esc(a) + '</option>';
        })).join('');
        return '<div class="' + cls + '" data-k="' + k + '">' +
          '<select data-f="a">' + opts + '</select>' +
          '<button class="side ' + r.s + '" data-f="s">' + (r.s === 'd' ? 'مدين' : 'دائن') + '</button>' +
          '<input data-f="v" inputmode="numeric" placeholder="0" value="' + esc(r.v) + '">' +
          '<div class="x" data-f="x">×</div></div>';
      }).join('');
    }

    function body(rows, res) {
      var t = totals(rows);
      var bal = (t.d === t.c && t.d > 0)
        ? '<div class="balance"><div class="ok"><svg viewBox="0 0 12 12"><path d="M2 6.5l2.5 2.5L10 3.5"/></svg></div>' +
          '<span>المدين ' + nf(t.d) + ' = الدائن ' + nf(t.c) + ' — القيد متوازن</span></div>'
        : '<div class="balance no"><div class="ok"><svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3l-6 6"/></svg></div>' +
          '<span>المدين ' + nf(t.d) + ' · الدائن ' + nf(t.c) + ' — ' +
          (t.d === t.c ? 'لسه فاضي' : 'مش متوازن') + '</span></div>';

      var html = '<div class="eyebrow">' + esc(p.title) + '</div>' +
        '<div class="qtop"><div class="qn">العملية ' + (si + 1) + ' من ' + p.steps.length + '</div>' +
        '<div class="mark">القيد كامل</div></div>' +
        '<div class="txn"><div class="d">جزء ' + esc(step.d) + '</div><p>' + esc(step.text) + '</p></div>' +
        '<table class="tbl" style="margin-top:14px"><caption>دفتر اليومية العامة</caption>' +
        '<tr><td colspan="3" style="padding:0;border:0"><div class="jhead"><span>الحساب</span><span>الطرف</span><span>المبلغ</span><span></span></div>' +
        '<div id="rows">' + rowsHtml(rows, res ? res.marks : null) + '</div></div></tr></table>' +
        '<div class="addline" id="add">+ أضيفي طرف</div>' + bal;

      if (res) {
        if (res.all) {
          html += '<div class="why ok"><div class="h ok">القيد صح</div><p>' + esc(step.why || 'الطرفان متساويان والحسابات في مكانها الصح.') + '</p></div>';
        } else {
          html += '<div class="why"><div class="h">القيد فيه حاجة ناقصة</div>' +
            '<p>' + (res.missing.length ? 'ناقص: ' + res.missing.map(function (m) {
              return esc(m.a) + ' ' + (m.s === 'd' ? 'مدين' : 'دائن') + ' ' + nf(m.v);
            }).join(' · ') : 'فيه طرف زيادة أو مبلغ غلط.') + '</p>' +
            '<p style="margin-top:6px">القيد الصح: ' + step.model.map(function (m) {
              return esc(m.a) + ' ' + (m.s === 'd' ? 'مدين' : 'دائن') + ' ' + nf(m.v);
            }).join(' / ') + '</p></div>';
        }
        html += '<div class="note"><div class="h">ملاحظة</div><p>' + (step.note || '') + '</p></div>';
      }

      var foot = res && res.all
        ? (si < p.steps.length - 1
          ? '<a class="btn" href="journal.html#p=' + p.id + '&s=' + (si + 1) + '">العملية التالية</a>'
          : '<a class="btn" href="journal.html">خلّصت التدريب</a>')
        : '<button class="btn" id="check">تحقق من القيد</button>';
      return { body: html, foot: foot };
    }

    function draw(res) {
      var o = body(saved.rows, res);
      shell({ page: 'journal', sub: 'تدريب القيود · ' + p.title, body: o.body, foot: o.foot });
      bind(res);
    }

    function persist() {
      var s2 = db();
      s2.jr[key] = saved;
      write(s2);
    }

    function bind(res) {
      $$('#rows .jrow').forEach(function (el) {
        var k = parseInt(el.dataset.k, 10);
        el.querySelector('[data-f="a"]').addEventListener('change', function (e) {
          saved.rows[k].a = e.target.value; saved.checked = false; persist(); draw(null);
        });
        el.querySelector('[data-f="v"]').addEventListener('input', function (e) {
          saved.rows[k].v = e.target.value; saved.checked = false; persist();
          var t = totals(saved.rows);
          var bal = $('.balance');
          if (bal) {
            var ok = t.d === t.c && t.d > 0;
            bal.className = 'balance' + (ok ? '' : ' no');
            bal.querySelector('span').textContent = ok
              ? 'المدين ' + nf(t.d) + ' = الدائن ' + nf(t.c) + ' — القيد متوازن'
              : 'المدين ' + nf(t.d) + ' · الدائن ' + nf(t.c) + ' — ' + (t.d === t.c ? 'لسه فاضي' : 'مش متوازن');
          }
        });
        el.querySelector('[data-f="s"]').addEventListener('click', function () {
          saved.rows[k].s = saved.rows[k].s === 'd' ? 'c' : 'd'; saved.checked = false; persist(); draw(null);
        });
        el.querySelector('[data-f="x"]').addEventListener('click', function () {
          if (saved.rows.length === 1) return;
          saved.rows.splice(k, 1); saved.checked = false; persist(); draw(null);
        });
      });
      var add = $('#add');
      if (add) add.addEventListener('click', function () {
        saved.rows.push({ a: '', s: 'd', v: '' }); saved.checked = false; persist(); draw(null);
      });
      var chk = $('#check');
      if (chk) chk.addEventListener('click', function () {
        var res2 = checkEntry(saved.rows, step.model);
        saved.checked = true; saved.ok = res2.all; persist();
        draw(res2);
      });
    }

    draw(saved.checked ? checkEntry(saved.rows, step.model) : null);
  }

  function checkEntry(rows, model) {
    var used = model.map(function () { return false; });
    var okCount = 0;
    var marksArr = rows.map(function (r) {
      var v = Number(String(r.v).replace(/[^\d.]/g, '')) || 0;
      var idx = -1;
      model.forEach(function (m, k) {
        if (used[k]) return;
        if (m.a === r.a && m.s === r.s && Number(m.v) === v) idx = k;
      });
      if (idx >= 0) { used[idx] = true; okCount++; return 'good'; }
      return 'bad';
    });
    var missing = model.filter(function (m, k) { return !used[k]; });
    return { marks: marksArr, missing: missing, all: okCount === model.length && rows.length === model.length };
  }

  /* ---------------- progress ---------------- */
  function mountProgress() {
    var s = db();
    var totalQ = 0, ansQ = 0;
    EXAMS.forEach(function (ex) { totalQ += ex.qs.length; ansQ += Object.keys(s.prog[ex.id] ? s.prog[ex.id].ans : {}).length; });
    var body = '<div class="eyebrow">تقدمي</div><h1>اللي خلصتيه</h1>' +
      '<div class="grade"><div class="big">' + ansQ + ' <small>/ ' + totalQ + '</small></div>' +
      '<div class="meta"><div class="p">' + (totalQ ? Math.round(ansQ / totalQ * 100) : 0) + '%</div>' +
      '<div class="l">سؤال محلول</div></div></div>' +
      '<div class="sec">محاولاتي</div>' +
      (s.hist.length ? '<div class="wr">' + s.hist.slice().reverse().map(function (h) {
        var d = new Date(h.at);
        return '<div class="r"><div class="n">•</div><div><div class="t">' + esc(h.title) + '</div>' +
          '<div class="s">' + h.score + ' من ' + h.total + ' · ' + d.toLocaleDateString('ar-EG') + '</div></div></div>';
      }).join('') + '</div>' : '<div class="small">لسه ما سلّمتش امتحان.</div>') +
      '<div class="sec">التدريب العملي</div>' +
      '<div class="small">' + PRACT.filter(function (p) {
        return p.steps.every(function (_, k) { return s.jr[p.id + ':' + k] && s.jr[p.id + ':' + k].ok; });
      }).length + ' من ' + PRACT.length + ' تدريب مكتمل.</div>' +
      '<div class="rule" style="margin-top:22px"><b>ملاحظة:</b> التقدم محفوظ على الجهاز اللي بتفتحي منه، وبيتبني تاني لو مسحتي بيانات المتصفح.</div>';
    shell({ page: 'home', sub: 'تقدمي', body: body });
  }

  /* ---------------- boot ---------------- */
  var page = document.body.dataset.page;
  var routes = {
    home: mountHome, units: mountUnits, unit: mountUnit, summary: mountSummary,
    exams: mountExams, exam: mountExam, journal: mountJournalStep, progress: mountProgress
  };
  if (page === 'journal' && !qs('p')) { mountJournalList(); }
  else if (routes[page]) { routes[page](); }
})();
