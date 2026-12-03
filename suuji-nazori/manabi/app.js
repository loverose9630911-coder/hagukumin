/* まなびのもり 本体（画面・出題の流れ・10秒の自動送り・音・記録） */
(function () {
  'use strict';
  var M = window.MANABI;

  var SUBJECTS = [
    { id: 'math', name: 'さんすう', ch: 'zou', hello: 'さんすうの もりへ ようこそ！' },
    { id: 'english', name: 'えいご', ch: 'usagi', hello: 'えいごで あそぼう！' },
    { id: 'kokugo', name: 'こくご', ch: 'panda', hello: 'ことばと かんじを まなぼう！' }
  ];
  var CHARS = ['zou', 'usagi', 'kapibara', 'kirin', 'panda', 'beaver', 'kozou'];
  var IMG = '../assets/img/ch-';
  var DELAY = 10000;           // 答えたあと 次の問題へ進むまで（ミリ秒）
  var SHOW_PANEL_AFTER = 550;  // ボタンの色が変わるのを見せてから解説を出す
  var PER_SESSION = 10;

  var $app = document.getElementById('app');
  function subj(id) { for (var i = 0; i < SUBJECTS.length; i++) if (SUBJECTS[i].id === id) return SUBJECTS[i]; return SUBJECTS[0]; }
  function chImg(id, cls) { return '<img class="' + (cls || 'ch') + '" src="' + IMG + id + '.png" alt="" draggable="false">'; }

  /* ---------- 保存（使えない端末でも動くように） ---------- */
  var memStore = {};
  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, val);
    } catch (e) {
      if (val === undefined) return memStore.hasOwnProperty(key) ? memStore[key] : null;
      memStore[key] = val;
    }
    return null;
  }
  var rec;
  try { rec = JSON.parse(store('manabi.v1') || '{}') || {}; } catch (e) { rec = {}; }
  if (!rec.stars || typeof rec.stars !== 'object') rec.stars = {};
  function saveRec() { try { store('manabi.v1', JSON.stringify(rec)); } catch (e) { /* 保存できなくても続ける */ } }
  function unitKey(s, g, u) { return s + '-' + g + '-' + u.id; }

  // 名前と音：まなびのもりで変えた値（manabi.*）があれば それを使い、なければ すうじアプリの設定（suuji.*）を読むだけ。
  // すうじアプリ・ひらがなたつじんの設定は 書きかえない。
  function nameDisp() { return store('manabi.name.disp') || store('suuji.name.disp') || '椿來'; }
  function nameYomi() { return store('manabi.name.yomi') || store('suuji.name.yomi') || 'つばき'; }
  var soundPref = store('manabi.sound');
  var soundOn = (soundPref !== null ? soundPref : store('suuji.sound')) !== '0';

  /* ---------- 効果音（WebAudio で合成） ---------- */
  var ac = null;
  function audio() {
    if (!ac) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { try { ac = new AC(); } catch (e) { ac = null; } }
    }
    if (ac && ac.state === 'suspended') { try { ac.resume(); } catch (e) { /* 無視 */ } }
    return ac;
  }
  function tone(a, freq, t0, dur, type, vol) {
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function se(name) {
    if (!soundOn) return;
    var a = audio(); if (!a) return;
    try {
      var t = a.currentTime + 0.01;
      if (name === 'tap') tone(a, 880, t, 0.08, 'sine', 0.12);
      else if (name === 'ok') { [523, 659, 784, 1047].forEach(function (f, i) { tone(a, f, t + i * 0.08, 0.22, 'triangle', 0.22); }); }
      else if (name === 'ng') { tone(a, 330, t, 0.22, 'sine', 0.18); tone(a, 262, t + 0.2, 0.32, 'sine', 0.18); }
      else if (name === 'fanfare') {
        [523, 523, 523, 659, 784, 659, 784, 1047].forEach(function (f, i) {
          tone(a, f, t + i * 0.13, i === 7 ? 0.6 : 0.16, 'triangle', 0.22);
        });
      }
    } catch (e) { /* 音が出せなくても続ける */ }
  }

  /* ---------- 読み上げ（端末内蔵の音声） ---------- */
  var voices = { ja: null, en: null };
  function pickVoices() {
    try {
      var vs = window.speechSynthesis.getVoices();
      for (var i = 0; i < vs.length; i++) {
        var l = (vs[i].lang || '').toLowerCase();
        if (!voices.ja && l.indexOf('ja') === 0) voices.ja = vs[i];
        if (!voices.en && (l === 'en-us' || l === 'en_us')) voices.en = vs[i];
      }
      if (!voices.en) for (var j = 0; j < vs.length; j++) if ((vs[j].lang || '').toLowerCase().indexOf('en') === 0) { voices.en = vs[j]; break; }
    } catch (e) { /* 無視 */ }
  }
  if (window.speechSynthesis) {
    pickVoices();
    try { window.speechSynthesis.onvoiceschanged = pickVoices; } catch (e) { /* 無視 */ }
  }
  function hush() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* 無視 */ } }
  // segs: 文字列（日本語）または [[文字列, 'ja'|'en'], ...]
  function speak(segs) {
    if (!soundOn || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    if (typeof segs === 'string') segs = [[segs, 'ja']];
    try {
      window.speechSynthesis.cancel();
      segs.forEach(function (s) {
        if (!s[0]) return;
        var u = new window.SpeechSynthesisUtterance(s[0]);
        var en = s[1] === 'en';
        u.lang = en ? 'en-US' : 'ja-JP';
        var v = en ? voices.en : voices.ja;
        if (v) u.voice = v;
        u.rate = en ? 0.85 : 1.0;
        u.pitch = 1.1;
        window.speechSynthesis.speak(u);
      });
    } catch (e) { /* 読み上げできなくても続ける */ }
  }
  function questionSegs(q) {
    if (!q.say) return [[M.plain(q.q), 'ja']];
    return typeof q.say === 'string' ? [[q.say, 'ja']] : q.say;
  }

  /* ---------- 画面の行き来（スマホの「戻る」でも戻れる） ---------- */
  // d = アプリ内で何段進んだか。d > 0 なら「戻る」は history.back() で1つ前へ
  function go(state, replace) {
    var curD = (history.state && history.state.d) || 0;
    state.d = replace ? curD : curD + 1;
    try {
      if (replace) history.replaceState(state, '');
      else history.pushState(state, '');
    } catch (e) { /* 無視 */ }
    render(state);
  }
  function goBack(parent) {
    var st = history.state || {};
    if (st.d > 0) history.back();
    else go(parent, true);
  }
  window.addEventListener('popstate', function (e) { render(e.state || { s: 'home' }); });

  function render(st) {
    if (st.s !== 'quiz' && S) endSession();
    hush();
    window.scrollTo(0, 0);
    if (st.s === 'grades') return renderGrades(st.subject);
    if (st.s === 'units') return renderUnits(st.subject, st.grade);
    if (st.s === 'quiz') {
      if (S && S.subject === st.subject && S.grade === st.grade && S.u === st.u) return showQuestion(false);
      return go({ s: 'units', subject: st.subject, grade: st.grade }, true);
    }
    if (st.s === 'result') {
      if (lastResult) return renderResult();
      return go({ s: 'home' }, true);
    }
    if (st.s === 'settings') return renderSettings();
    return renderHome();
  }

  function unitsOf(s, g) { return (M.units[s] && M.units[s][g]) || []; }
  function starsOf(s, g) {
    var got = 0, max = 0;
    unitsOf(s, g).forEach(function (u) { got += rec.stars[unitKey(s, g, u)] || 0; max += 3; });
    return { got: got, max: max };
  }
  function starsSubject(s) {
    var got = 0, max = 0;
    for (var g = 1; g <= 6; g++) { var r = starsOf(s, g); got += r.got; max += r.max; }
    return { got: got, max: max };
  }
  function starRow(n) {
    var h = '<span class="stars" aria-label="ほし' + n + 'こ">';
    for (var i = 0; i < 3; i++) h += '<span class="' + (i < n ? 'on' : 'off') + '">★</span>';
    return h + '</span>';
  }

  /* ---------- ホーム ---------- */
  function renderHome() {
    document.body.className = 'scr-home';
    var h = '<header class="top"><h1>まなびの もり</h1>' +
      '<button class="icon-btn" data-act="settings" aria-label="せってい">⚙</button></header>';
    h += '<section class="hello">' + chImg('kozou', 'ch big') +
      '<div class="bubble">' + M.esc(nameDisp()) + 'ちゃん、<br>きょうも いっしょに まなぼう！</div></section>';
    h += '<nav class="subjects">';
    SUBJECTS.forEach(function (sb) {
      var st = starsSubject(sb.id);
      h += '<button class="subject subj-' + sb.id + '" data-act="subject" data-subj="' + sb.id + '">' +
        chImg(sb.ch) + '<span class="nm">' + sb.name + '</span>' +
        '<span class="cnt">★ ' + st.got + '</span></button>';
    });
    h += '</nav>';
    h += '<p class="foot">こたえると 10びょうで つぎの もんだいへ すすむよ</p>';
    $app.innerHTML = h;
  }

  /* ---------- 学年 ---------- */
  function renderGrades(s) {
    var sb = subj(s);
    document.body.className = 'scr-grades subj-' + s;
    var h = '<header class="top"><button class="icon-btn" data-act="back" aria-label="もどる">←</button>' +
      '<h1>' + sb.name + '</h1><span class="icon-btn ghost"></span></header>';
    h += '<section class="hello small">' + chImg(sb.ch, 'ch') + '<div class="bubble">なんねんせいに する？</div></section>';
    h += '<nav class="grades">';
    for (var g = 1; g <= 6; g++) {
      var st = starsOf(s, g), n = unitsOf(s, g).length;
      h += '<button class="grade" data-act="grade" data-g="' + g + '"' + (n ? '' : ' disabled') + '>' +
        '<span class="gn">' + g + '</span><span class="gl">ねんせい</span>' +
        '<span class="cnt">' + (n ? '★ ' + st.got + ' / ' + st.max : 'じゅんびちゅう') + '</span></button>';
    }
    h += '</nav>';
    $app.innerHTML = h;
  }

  /* ---------- 単元 ---------- */
  function renderUnits(s, g) {
    var sb = subj(s);
    document.body.className = 'scr-units subj-' + s;
    var h = '<header class="top"><button class="icon-btn" data-act="back" aria-label="もどる">←</button>' +
      '<h1>' + g + 'ねんせい ' + sb.name + '</h1><span class="icon-btn ghost"></span></header>';
    h += '<nav class="units">';
    unitsOf(s, g).forEach(function (u, i) {
      var n = rec.stars[unitKey(s, g, u)] || 0;
      h += '<button class="unit" data-act="unit" data-u="' + i + '">' +
        '<span class="ui">' + u.icon + '</span><span class="ut">' + M.ruby(u.title) + '</span>' + starRow(n) + '</button>';
    });
    h += '</nav>';
    $app.innerHTML = h;
  }

  /* ---------- 出題 ---------- */
  var S = null;           // いまの回
  var lastResult = null;  // 結果画面の中身

  function buildQuestions(unit, rng) {
    var qs = [], keys = {}, tries = 0;
    while (qs.length < PER_SESSION && tries < 600) {
      tries++;
      var q = unit.gen(rng);
      if (keys[q.key]) continue;
      keys[q.key] = 1; qs.push(q);
    }
    while (qs.length < PER_SESSION) qs.push(unit.gen(rng)); // 問題の種類が10より少ない単元
    return qs;
  }

  function startQuiz(s, g, ui) {
    var unit = unitsOf(s, g)[ui];
    if (!unit) return;
    endSession();
    var rng = M.rng();
    S = {
      subject: s, grade: g, u: ui, unit: unit, rng: rng,
      qs: buildQuestions(unit, rng), i: 0, results: [],
      retry: [], inRetry: false, ri: 0, retryOk: 0,
      correct: 0, locked: false, timer: null, panelTimer: null, remain: 0, last: 0, quitArmed: 0
    };
    var from = (history.state && history.state.s) || '';
    go({ s: 'quiz', subject: s, grade: g, u: ui }, from === 'result');
  }

  function cur() { return S.inRetry ? S.retry[S.ri] : S.qs[S.i]; }

  function endSession() {
    if (!S) return;
    if (S.timer) clearInterval(S.timer);
    if (S.panelTimer) clearTimeout(S.panelTimer);
    S = null;
  }

  function progressHtml() {
    if (S.inRetry) return '<span class="retry-tag">もういちど ' + (S.ri + 1) + ' / ' + S.retry.length + '</span>';
    var h = '<span class="dots">';
    for (var i = 0; i < S.qs.length; i++) {
      var c = i < S.i ? (S.results[i] ? 'ok' : 'ng') : (i === S.i ? 'now' : '');
      h += '<i class="' + c + '"></i>';
    }
    return h + '</span><span class="qn">' + (S.i + 1) + ' / ' + S.qs.length + '</span>';
  }

  function showQuestion(withVoice) {
    var q = cur(); var sb = subj(S.subject);
    S.locked = false;
    document.body.className = 'scr-quiz subj-' + S.subject;
    var long = q.choices.some(function (c) { return M.plain(c).length > 9; }) || q.wide;
    var h = '<div class="quiz">';
    h += '<header class="qbar"><button class="icon-btn" data-act="quit" aria-label="やめる">✕</button>' +
      '<div class="prog">' + progressHtml() + '</div>' +
      '<button class="icon-btn" data-act="say" aria-label="もういちど きく">🔊</button></header>';
    h += '<div class="qmain">';
    h += '<div class="guide">' + chImg(sb.ch, 'ch guide-ch') +
      '<div class="bubble q">' + (S.inRetry ? '<span class="again">もういちど！</span>' : '') + M.ruby(q.q) + '</div></div>';
    if (q.fig) h += '<div class="fig">' + q.fig + '</div>';
    h += '</div>';
    h += '<div class="choices ' + (long ? 'cols-1' : 'cols-2') + '">';
    q.choices.forEach(function (c, i) {
      h += '<button class="choice" data-act="answer" data-i="' + i + '">' + M.ruby(c) + '</button>';
    });
    h += '</div>';
    h += '<div class="quit-hint" hidden>もういちど ✕ を おすと やめるよ</div>';
    h += '<div class="panel" hidden></div>';
    h += '<div class="fx" aria-hidden="true"></div>';
    h += '</div>';
    $app.innerHTML = h;
    if (withVoice !== false) speak(questionSegs(q));
  }

  function answer(idx) {
    if (!S || S.locked) return;
    S.locked = true;
    var q = cur();
    var ok = idx === q.answer;
    var btns = $app.querySelectorAll('.choice');
    for (var i = 0; i < btns.length; i++) {
      btns[i].disabled = true;
      if (i === q.answer) btns[i].classList.add('is-correct');
      else if (i === idx) btns[i].classList.add('is-wrong');
      else btns[i].classList.add('is-dim');
    }
    if (!S.inRetry) {
      S.results[S.i] = ok;
      if (ok) S.correct++;
      else S.retry.push(reshuffle(q));
    } else if (ok) S.retryOk++;

    var guide = $app.querySelector('.guide-ch');
    if (guide) guide.classList.add(ok ? 'jump' : 'tilt');
    se(ok ? 'ok' : 'ng');
    if (ok) burst();

    var ansText = M.plain(q.choices[q.answer]);
    var praise = S.rng.pick(['せいかい！', 'すごい！ せいかい！', 'やったね！ せいかい！', 'ばっちり！']);
    if (ok) speak([[praise, 'ja']].concat(q.okSay || []));
    else {
      var segs = [['ざんねん。こたえは、', 'ja'], [q.ansSay || ansText, q.ansLang || 'ja']];
      if (q.explainSay || q.explain) segs.push([q.explainSay || M.plain(q.explain), 'ja']);
      speak(segs);
    }

    S.panelTimer = setTimeout(function () {
      if (!S) return;
      var p = $app.querySelector('.panel');
      if (!p) return;
      var friend = S.rng.pick(CHARS);
      p.innerHTML =
        '<div class="pn-head ' + (ok ? 'ok' : 'ng') + '">' +
        '<span class="mark">' + (ok ? '◯' : '✕') + '</span>' +
        '<span class="msg">' + (ok ? praise : 'おしい！') + '</span>' +
        (ok ? chImg(friend, 'ch friend pop') : '') +
        '<span class="ring"><svg viewBox="0 0 44 44"><circle class="bg" cx="22" cy="22" r="19"/>' +
        '<circle class="fg" cx="22" cy="22" r="19"/></svg><b class="sec">' + Math.ceil(DELAY / 1000) + '</b></span>' +
        '</div>' +
        (ok ? '' : '<div class="pn-ans">こたえ： <span class="ansbox">' + M.ruby(q.choices[q.answer]) + '</span></div>') +
        (q.explainFig ? '<div class="pn-fig">' + q.explainFig + '</div>' : '') +
        (q.explain ? '<div class="pn-exp">' + M.ruby(q.explain) + '</div>' : '') +
        '<div class="pn-next">つぎの もんだいへ すすむよ</div>';
      p.hidden = false;
      p.classList.add('show');
    }, Math.min(SHOW_PANEL_AFTER, DELAY));
    startCountdown();
  }

  function reshuffle(q) {
    var order = S.rng.shuffle([0, 1, 2, 3]);
    var nq = {};
    for (var k in q) if (Object.prototype.hasOwnProperty.call(q, k)) nq[k] = q[k];
    nq.choices = order.map(function (i) { return q.choices[i]; });
    nq.answer = order.indexOf(q.answer);
    return nq;
  }

  function startCountdown() {
    S.remain = DELAY;
    S.last = now();
    if (S.timer) clearInterval(S.timer);
    S.timer = setInterval(tick, 100);
  }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function tick() {
    if (!S) return;
    var t = now();
    if (!document.hidden) S.remain -= (t - S.last);
    S.last = t;
    var ring = $app.querySelector('.ring .fg');
    if (ring) ring.style.strokeDashoffset = String(119.4 * (1 - Math.max(0, S.remain) / DELAY));
    var sec = $app.querySelector('.ring .sec');
    if (sec) sec.textContent = String(Math.max(0, Math.ceil(S.remain / 1000)));
    if (S.remain <= 0) {
      clearInterval(S.timer); S.timer = null;
      nextQuestion();
    }
  }
  document.addEventListener('visibilitychange', function () {
    if (S) S.last = now();   // 裏に回っていた時間は数えない
    if (document.hidden) hush();
  });

  function nextQuestion() {
    if (!S) return;
    if (S.panelTimer) { clearTimeout(S.panelTimer); S.panelTimer = null; }
    if (!S.inRetry) {
      S.i++;
      if (S.i < S.qs.length) return showQuestion();
      if (S.retry.length) { S.inRetry = true; S.ri = 0; return showQuestion(); }
      return finish();
    }
    S.ri++;
    if (S.ri < S.retry.length) return showQuestion();
    return finish();
  }

  function starsFor(correct) { return correct >= 10 ? 3 : correct >= 8 ? 2 : correct >= 5 ? 1 : 0; }

  function finish() {
    var s = S.subject, g = S.grade, u = S.unit;
    var stars = starsFor(S.correct);
    var key = unitKey(s, g, u);
    var best = rec.stars[key] || 0;
    if (stars > best) rec.stars[key] = stars;
    rec.plays = (rec.plays || 0) + 1;
    saveRec();
    lastResult = { subject: s, grade: g, u: S.u, title: u.title, correct: S.correct, total: S.qs.length, stars: stars, newBest: stars > best, retry: S.retry.length, retryOk: S.retryOk };
    endSession();
    go({ s: 'result' }, true);
  }

  function renderResult() {
    var r = lastResult, sb = subj(r.subject);
    document.body.className = 'scr-result subj-' + r.subject;
    var msg = r.correct === r.total ? 'ぜんぶ せいかい！ すごすぎる！' :
      r.correct >= 8 ? 'すごい！ よく できました！' :
      r.correct >= 5 ? 'いいね！ その ちょうし！' : 'がんばったね！ もういちど やってみよう！';
    var friends = CHARS.filter(function (c) { return c !== sb.ch; }).slice(0, Math.max(1, r.stars * 2));
    var h = '<section class="result">';
    h += '<div class="r-chars">' + chImg(sb.ch, 'ch big jump') + friends.map(function (c, i) {
      return '<img class="ch mini pop" style="animation-delay:' + (0.2 + i * 0.12) + 's" src="' + IMG + c + '.png" alt="">';
    }).join('') + '</div>';
    h += '<h2>' + M.esc(nameDisp()) + 'ちゃん<br>' + msg + '</h2>';
    h += '<p class="r-score"><b>' + r.correct + '</b> / ' + r.total + ' もん せいかい</p>';
    h += '<div class="r-stars">' + starRow(r.stars) + '</div>';
    if (r.newBest && r.stars > 0) h += '<p class="r-new">ほしが ふえたよ！</p>';
    if (r.retry) h += '<p class="r-retry">もういちど の もんだい：' + r.retryOk + ' / ' + r.retry + ' せいかい</p>';
    h += '<div class="r-btns"><button class="btn primary" data-act="again">もういちど</button>' +
      '<button class="btn" data-act="tounits">たんげんを えらぶ</button></div>';
    h += '</section><div class="fx" aria-hidden="true"></div>';
    $app.innerHTML = h;
    se('fanfare');
    if (r.stars > 0) burst(30);
    speak([[nameYomi() + 'ちゃん、' + r.total + 'もんちゅう ' + r.correct + 'もん せいかい。' + msg, 'ja']]);
  }

  /* ---------- 設定 ---------- */
  function renderSettings() {
    document.body.className = 'scr-settings';
    var h = '<header class="top"><button class="icon-btn" data-act="back" aria-label="もどる">←</button>' +
      '<h1>せってい</h1><span class="icon-btn ghost"></span></header>';
    h += '<section class="settings">';
    h += '<label>なまえ（がめんに でる）<input id="in-name" maxlength="12" value="' + M.esc(nameDisp()) + '"></label>';
    h += '<label>よみ（こえで よぶ ときの よみかた）<input id="in-yomi" maxlength="16" value="' + M.esc(nameYomi()) + '"></label>';
    h += '<button class="btn primary" data-act="savename">なまえを ほぞん</button>';
    h += '<p class="note">はじめは すうじの アプリの なまえを つかいます。ここで かえると、この アプリだけ かわります。</p>';
    h += '<div class="row"><span>おと・こえ</span><button class="btn toggle" data-act="sound">' + (soundOn ? 'オン' : 'オフ') + '</button></div>';
    h += '<button class="btn" data-act="testvoice">こえを ためす</button>';
    h += '<p class="note">こえが でない ときは、たんまつの おとの おおきさと マナーモードを たしかめてください。</p>';
    h += '<button class="btn danger" data-act="reset">きろく（★）を けす</button>';
    var P = window.MANABI_PHOTOS || {}, keys = Object.keys(P);
    if (keys.length) {
      h += '<details class="credits"><summary>しゃしんの でどころ（おとなの かたへ）</summary>' +
        '<p class="note">しゃしんは Wikimedia Commons の じゆうに つかえる しゃしん（CC0・パブリックドメイン・CC BY・CC BY-SA）を、正方形に きりぬき・ちいさく して つかって います。</p><ul>' +
        keys.map(function (k) {
          var c = P[k];
          return '<li><b>' + M.esc(c.ja) + '</b>：' + M.esc(c.artist) + '／' + (c.license_url ? '<a href="' + M.esc(c.license_url) + '" target="_blank" rel="noopener">' + M.esc(c.license) + '</a>' : M.esc(c.license)) +
            '／<a href="' + M.esc(c.page) + '" target="_blank" rel="noopener">もとの しゃしん</a></li>';
        }).join('') + '</ul></details>';
    }
    h += '</section>';
    $app.innerHTML = h;
  }

  /* ---------- 紙ふぶき ---------- */
  function burst(n) {
    var fx = $app.querySelector('.fx'); if (!fx) return;
    n = n || 14;
    var cols = ['#FFB703', '#FB5607', '#8AC926', '#1982C4', '#FF006E', '#6A4C93'];
    for (var i = 0; i < n; i++) {
      var d = document.createElement('i');
      d.style.left = (10 + Math.random() * 80) + '%';
      d.style.background = cols[i % cols.length];
      d.style.animationDelay = (Math.random() * 0.25) + 's';
      d.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
      fx.appendChild(d);
    }
    setTimeout(function () { if (fx) fx.innerHTML = ''; }, 1800);
  }

  /* ---------- タップの受け付け ---------- */
  var resetArmed = 0;
  $app.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b || b.disabled) return;
    var act = b.getAttribute('data-act');
    audio(); // iPhone は最初のタップで音を有効にする必要がある
    var st = history.state || { s: 'home' };
    if (act === 'answer') return answer(+b.getAttribute('data-i'));
    se('tap');
    if (act === 'subject') {
      var s = b.getAttribute('data-subj');
      go({ s: 'grades', subject: s });
      speak(subj(s).name + '。なんねんせいに する？');
    } else if (act === 'grade') {
      go({ s: 'units', subject: st.subject, grade: +b.getAttribute('data-g') });
    } else if (act === 'unit') {
      startQuiz(st.subject, st.grade, +b.getAttribute('data-u'));
    } else if (act === 'back') {
      if (st.s === 'units') goBack({ s: 'grades', subject: st.subject });
      else goBack({ s: 'home' });
    } else if (act === 'settings') {
      go({ s: 'settings' });
    } else if (act === 'say') {
      if (S) speak(questionSegs(cur()));
    } else if (act === 'quit') {
      if (S && S.quitArmed && Date.now() - S.quitArmed < 3000) {
        var back = { s: 'units', subject: S.subject, grade: S.grade };
        endSession(); goBack(back);
      } else if (S) {
        S.quitArmed = Date.now();
        var qh = $app.querySelector('.quit-hint');
        if (qh) { qh.hidden = false; setTimeout(function () { if (qh) qh.hidden = true; }, 3000); }
      }
    } else if (act === 'again') {
      if (lastResult) startQuiz(lastResult.subject, lastResult.grade, lastResult.u);
    } else if (act === 'tounits') {
      if (lastResult) goBack({ s: 'units', subject: lastResult.subject, grade: lastResult.grade });
    } else if (act === 'savename') {
      var d = document.getElementById('in-name').value.trim();
      var y = document.getElementById('in-yomi').value.trim();
      if (d) store('manabi.name.disp', d);
      if (y) store('manabi.name.yomi', y);
      b.textContent = 'ほぞんしたよ！';
      speak(nameYomi() + 'ちゃん、よろしくね！');
    } else if (act === 'sound') {
      soundOn = !soundOn;
      store('manabi.sound', soundOn ? '1' : '0');
      if (!soundOn) hush();
      b.textContent = soundOn ? 'オン' : 'オフ';
    } else if (act === 'testvoice') {
      speak([[nameYomi() + 'ちゃん、こんにちは。', 'ja'], ['Hello! Nice to meet you.', 'en']]);
    } else if (act === 'reset') {
      if (resetArmed && Date.now() - resetArmed < 4000) {
        rec = { stars: {} }; saveRec(); resetArmed = 0;
        b.textContent = 'けしました';
      } else {
        resetArmed = Date.now();
        b.textContent = 'もういちど おすと けします';
      }
    }
  });

  /* ---------- テスト用 ---------- */
  window.__manabi = {
    setDelay: function (ms) { DELAY = ms; },
    state: function () {
      if (!S) return null;
      return { i: S.i, inRetry: S.inRetry, ri: S.ri, correct: S.correct, retry: S.retry.length, locked: S.locked, remain: S.remain, answer: cur().answer };
    },
    result: function () { return lastResult; },
    start: startQuiz,
    rec: function () { return rec; }
  };

  /* ---------- 起動 ---------- */
  go(history.state && history.state.s && history.state.s !== 'quiz' && history.state.s !== 'result' ? history.state : { s: 'home' }, true);

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0 && !/[?&]nosw/.test(location.search)) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* オフライン機能なしで続ける */ });
  }
})();
