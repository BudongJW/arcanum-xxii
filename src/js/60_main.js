// 진행: 화면 전환, 입력, 연출 시간, 저장, 공유, 조정 패널
(function (A) {
  'use strict';
  if (typeof document === 'undefined') return; // 단위 시험 환경

  A.REVEAL_MS = 220;      // 자리별 반응 간격
  const HOLD_MS = 650;    // 마지막 반응 뒤 머무는 시간
  const KEY = 'a22.v0.';
  const reduceMotion = globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 저장소(iframe에서 막힐 수 있어 실패해도 진행)
  const store = {
    get: function (k, d) {
      try { const v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* 저장 불가 환경 */ } },
    del: function (k) { try { localStorage.removeItem(KEY + k); } catch (e) { /* 저장 불가 환경 */ } }
  };

  const canvas = document.getElementById('game');
  const stage = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  A.FX.reduce = !!reduceMotion;
  A.Audio.on = store.get('sound', true) !== false;

  const S = A.STATE = {
    screen: 'loading', mode: null, label: '', round: null,
    place: [null, null, null], target: 0, hover: null, hot: null,
    anim: null, toast: null, screenAt: 0,
    params: A.clampParams(store.get('params', A.DEFAULTS)),
    debug: store.get('debug', { showRemaining: false, showAnswer: false }),
    dailyDone: false, rulesThenStart: null, startedAt: 0, trail: [], remainingNow: 0
  };

  // 화면 전환: 전환 시각 기록 + CSS 효과(막 열기, 결과에 따른 바깥 테두리 색)
  function go(screen) {
    S.screen = screen;
    S.screenAt = performance.now();
    S.hot = null;
    A.FX.clearParticles();
    const done = screen === 'result' && S.round;
    stage.classList.toggle('win', !!done && S.round.status === 'win');
    stage.classList.toggle('lose', !!done && S.round.status !== 'win');
    if (screen !== 'result') restartCss(canvas, 'wipe'); // 결과 창은 캔버스 안에서 카드 뒤집기로 연출
    // 음악: 제목·규칙 = 발라드, 리딩 = 긴장 곡(단계 적응), 결과 = 성공·실패 짧은 곡
    A.Music.play(screen === 'play' ? 'reading' : done ? (S.round.status === 'win' ? 'win' : 'lose') : 'title');
  }

  // 리딩 긴장 단계: 흉조·남은 촛불 기준 0~2
  function tension(st) {
    if (st.omen >= st.p.omenMax - 1 || st.candlesLeft <= 1) return 2;
    if (st.omen >= 2 || st.candlesLeft <= 3) return 1;
    return 0;
  }

  // 같은 CSS 애니메이션을 처음부터 다시 재생
  function restartCss(el, cls) {
    if (reduceMotion) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function today() { return A.kstDate(); }
  function refreshDaily() { S.dailyDone = !!store.get('daily.' + today(), null); }

  // ---------- 리딩 시작·종료 ----------
  function begin(mode, seed) {
    const date = today();
    S.mode = mode;
    if (mode === 'daily') {
      const rec = store.get('daily.' + date, null);
      if (rec) { restoreDaily(rec, date); return; }
      S.seedStr = 'daily:' + date;
      S.label = A.dailyLabel(date);
    } else {
      S.seed = seed || Math.random().toString(36).slice(2, 8);
      S.seedStr = 'practice:' + S.seed;
      S.label = A.T.practiceLabel + S.seed;
    }
    const wip = mode === 'daily' ? store.get('wip.' + date, null) : null;
    const p = wip ? A.clampParams(wip.p) : S.params;
    const puzzle = A.makePuzzle(S.seedStr, p);
    S.round = A.newRound(puzzle, p);
    S.startedAt = Date.now();
    S.trail = [A.remaining(puzzle.cand, [])];
    if (wip) {
      S.round.history = wip.history;
      S.round.omen = wip.omen;
      S.round.candlesLeft = p.candles - wip.history.length;
      S.startedAt = Date.now() - (wip.ms || 0);
      S.trail = wip.trail || S.trail;
    }
    S.remainingNow = A.remaining(puzzle.cand, S.round.history);
    S.place = A.prefill(S.round);
    const next = S.place.findIndex(function (s) { return !s; });
    S.target = next >= 0 ? next : 0;
    S.anim = null;
    S.hover = null;
    go('play');
  }

  function saveWip() {
    if (S.mode !== 'daily' || !S.round || S.round.status !== 'play') return;
    store.set('wip.' + today(), { p: S.round.p, history: S.round.history, omen: S.round.omen, trail: S.trail, ms: Date.now() - S.startedAt });
  }

  function restoreDaily(rec, date) {
    const puzzle = A.makePuzzle(rec.seedStr, rec.p);
    S.seedStr = rec.seedStr;
    S.label = A.dailyLabel(date);
    S.round = { puzzle: puzzle, p: rec.p, history: rec.history, candlesLeft: rec.p.candles - rec.history.length, omen: rec.omen, status: rec.status };
    S.place = [null, null, null];
    S.anim = null;
    S.remainingNow = A.remaining(puzzle.cand, rec.history);
    go('result');
  }

  function finish() {
    const st = S.round;
    const rec = {
      v: A.VERSION, mode: S.mode, seedStr: S.seedStr, date: today(), p: st.p,
      answer: st.puzzle.answer, cand: st.puzzle.cand, history: st.history,
      status: st.status, omen: st.omen, used: st.history.length,
      ms: Date.now() - S.startedAt, remainingTrail: S.trail, debug: S.debug
    };
    const log = store.get('log', []);
    log.push(rec);
    store.set('log', log.slice(-300));
    if (S.mode === 'daily') { store.set('daily.' + rec.date, rec); store.del('wip.' + rec.date); refreshDaily(); }
    A.Audio.sfx(st.status === 'win' ? 'win' : 'lose');
    go('result');
    renderDebug();
  }

  // ---------- 배치 조작 ----------
  function placeCard(id) {
    if (S.anim || S.round.status !== 'play') return;
    const at = S.place.findIndex(function (s) { return s && s.id === id; });
    if (at >= 0) { S.place[at] = null; S.target = at; A.Audio.sfx('remove'); return; }
    let slot = S.place[S.target] ? S.place.findIndex(function (s) { return !s; }) : S.target;
    if (slot < 0) slot = S.target;
    S.place[slot] = { id: id, rev: false, t: performance.now(), from: trayRectOf(id) };
    const next = S.place.findIndex(function (s) { return !s; });
    S.target = next >= 0 ? next : slot;
    A.Audio.sfx('place');
  }

  function trayRectOf(id) {
    const i = S.round.puzzle.cand.indexOf(id);
    return i >= 0 ? A.trayRects(S.round.puzzle.cand.length)[i] : null;
  }

  function tapSlot(i) {
    if (S.anim || S.round.status !== 'play') return;
    const s = S.place[i];
    S.target = i;
    if (!s) { A.Audio.sfx('click'); return; }
    if (!s.rev) { s.rev = true; s.ft = performance.now(); A.Audio.sfx('reverse'); return; }
    S.place[i] = null;
    A.Audio.sfx('remove');
  }

  function removeLast() {
    for (let i = 2; i >= 0; i--) {
      if (S.place[i]) { S.place[i] = null; S.target = i; A.Audio.sfx('remove'); return; }
    }
  }

  function light() {
    if (S.anim || !S.place.every(Boolean) || S.round.status !== 'play') return;
    const before = S.round.omen;
    const pl = S.place.map(function (s) { return { id: s.id, rev: s.rev }; });
    S.round = A.applyReading(S.round, pl);
    const last = S.round.history[S.round.history.length - 1];
    S.remainingNow = A.remaining(S.round.puzzle.cand, S.round.history);
    S.trail.push(S.remainingNow);
    S.anim = { t0: performance.now(), pl: pl, fb: last.fb, played: [false, false, false], omenUp: S.round.omen > before, omenBefore: before, omenPlayed: false };
    saveWip();
    A.Audio.sfx('light');
  }

  function stepAnim(now) {
    const a = S.anim;
    if (!a) return;
    for (let i = 0; i < 3; i++) {
      if (!a.played[i] && now - a.t0 >= i * A.REVEAL_MS) { a.played[i] = true; A.Audio.sfx(a.fb[i]); }
    }
    if (a.omenUp && !a.omenPlayed && now - a.t0 >= 3 * A.REVEAL_MS) {
      a.omenPlayed = true;
      A.Audio.sfx('omen');
      restartCss(stage, 'hit'); // 바깥 테두리 붉게 깜박임 + 1px 흔들림
    }
    if (now - a.t0 >= 2 * A.REVEAL_MS + HOLD_MS) {
      S.anim = null;
      if (S.round.status !== 'play') { finish(); return; }
      S.place = A.prefill(S.round);
      const next = S.place.findIndex(function (s) { return !s; });
      S.target = next >= 0 ? next : 0;
    }
  }

  // ---------- 공유 ----------
  // 직접 복사 상자(클립보드·팝업이 막힌 환경)
  function showBox(text) {
    document.getElementById('shareText').value = text;
    document.getElementById('share').classList.add('on');
    document.getElementById('shareText').select();
  }

  function share() {
    const text = A.shareText(S.round, S.label);
    const fallback = function () { showBox(text); };
    const ok = function () { S.toast = { text: A.T.copied, until: performance.now() + 1500 }; };
    const copy = function () {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
      else fallback();
    };
    // 순서: 공유 시트(터치 기기) → 클립보드 → 직접 복사 상자. 사용자가 공유 창을 닫은 경우는 그대로 끝냄
    const touch = globalThis.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (touch && navigator.share) {
      navigator.share({ text: text }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); });
    } else {
      copy();
    }
  }
  document.getElementById('shareClose').addEventListener('click', function () {
    document.getElementById('share').classList.remove('on');
    canvas.focus();
  });

  // ---------- 입력 ----------
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: Math.floor((e.clientX - r.left) * A.W / r.width), y: Math.floor((e.clientY - r.top) * A.H / r.height) };
  }

  function hitTray(p) {
    if (!S.round) return null;
    const rects = A.trayRects(S.round.puzzle.cand.length);
    for (let i = 0; i < rects.length; i++) if (A.inRect(p, rects[i])) return S.round.puzzle.cand[i];
    return null;
  }

  function hitSlot(p) {
    for (let i = 0; i < 3; i++) if (A.inRect(p, A.slotRect(i))) return i;
    return -1;
  }

  function startFlow(mode) {
    if (!store.get('seenRules', false)) {
      S.rulesThenStart = mode;
      go('rules');
      return;
    }
    begin(mode);
  }

  // ---------- 버튼 누름 ----------
  // 소리·눌림 그림을 먼저 보여 주고 0.11초 뒤 실행(화면이 곧바로 바뀌어 눌림이 안 보이던 문제 해결)
  const PRESS_DELAY = 110;
  let pressTimer = null;
  function press(key, fn) {
    if (pressTimer) return;
    const now = performance.now();
    S.press = { key: key, t: now };
    A.Audio.sfx('press');
    const r = A.buttonRect(key);
    if (r) {
      [[r.x + 2, Math.PI * 1.15], [r.x + r.w - 3, -Math.PI * 0.15]].forEach(function (q) {
        A.FX.burst(q[0], r.y + r.h - 1, A.PAL.ash, 3, { now: now, dir: q[1], spread: 0.8, speed: 22, gravity: 50, life: 260 });
      });
    }
    pressTimer = setTimeout(function () { pressTimer = null; fn(); }, PRESS_DELAY);
  }

  function toggleSound() {
    A.Audio.setOn(!A.Audio.on);
    store.set('sound', A.Audio.on);
    A.Audio.sfx('press');
  }

  // GitHub 저장소 열기. 팝업이 막힌 환경(일부 iframe)은 주소를 복사 상자로 보여 줌
  function openRepo() {
    A.Audio.sfx('press');
    let w = null;
    try { w = globalThis.open(A.REPO_URL, '_blank'); } catch (e) { w = null; }
    if (w) { try { w.opener = null; } catch (e) { /* 다른 출처 */ } } else showBox(A.REPO_URL);
  }

  function rulesDone() {
    store.set('seenRules', true);
    if (S.rulesThenStart) { const m = S.rulesThenStart; S.rulesThenStart = null; begin(m); } else go('title');
  }

  // 촛불 켜기: 준비 안 됐으면 막힘 소리만
  function tryLight() {
    if (S.anim || !S.round || S.round.status !== 'play') return;
    if (!S.place.every(Boolean)) { A.Audio.sfx('deny'); return; }
    press('btn', light);
  }

  const MENU = [
    function () { startFlow('daily'); },
    function () { startFlow('practice'); },
    function () { S.rulesThenStart = null; go('rules'); }
  ];
  const RESULT = [
    function () { share(); },
    function () { begin('practice'); },
    function () { refreshDaily(); go('title'); }
  ];

  function onTap(p) {
    A.Audio.unlock();
    if ((S.screen === 'title' || S.screen === 'play') && A.inRect(p, A.soundRect(S.screen))) { toggleSound(); return; }
    if (S.screen === 'title') {
      const m = A.menuRects().findIndex(function (r) { return A.inRect(p, r); });
      if (m >= 0) press('menu' + m, MENU[m]);
      else if (A.inRect(p, A.githubRect())) openRepo();
      else if (A.inRect(p, A.versionRect())) tapVersion();
    } else if (S.screen === 'rules') {
      if (A.inRect(p, A.rulesBtnRect())) press('rules', rulesDone);
    } else if (S.screen === 'play') {
      const id = hitTray(p);
      if (id !== null) { S.hover = id; placeCard(id); return; }
      const sl = hitSlot(p);
      if (sl >= 0) { if (S.place[sl]) S.hover = S.place[sl].id; tapSlot(sl); return; }
      if (A.inRect(p, A.LAYOUT.btn)) tryLight();
    } else if (S.screen === 'result') {
      const b = A.resultRects().findIndex(function (r) { return A.inRect(p, r); });
      if (b >= 0) press('res' + b, RESULT[b]);
    }
  }

  function onMove(p) {
    S.hot = null;
    let point = false;
    if ((S.screen === 'title' || S.screen === 'play') && A.inRect(p, A.soundRect(S.screen))) S.hot = 'sound';
    if (S.screen === 'title') {
      const m = A.menuRects().findIndex(function (r) { return A.inRect(p, r); });
      if (m >= 0) S.hot = 'menu' + m;
      else if (A.inRect(p, A.githubRect())) S.hot = 'github';
    } else if (S.screen === 'rules') {
      if (A.inRect(p, A.rulesBtnRect())) S.hot = 'rules';
    } else if (S.screen === 'play') {
      const id = hitTray(p);
      const sl = hitSlot(p);
      if (id !== null) S.hover = id;
      else if (sl >= 0 && (S.anim ? S.anim.pl[sl] : S.place[sl])) S.hover = (S.anim ? S.anim.pl[sl] : S.place[sl]).id;
      if (A.inRect(p, A.LAYOUT.btn)) S.hot = 'btn';
      point = id !== null || sl >= 0;
    } else if (S.screen === 'result') {
      const b = A.resultRects().findIndex(function (r) { return A.inRect(p, r); });
      if (b >= 0) S.hot = 'res' + b;
    }
    canvas.style.cursor = point || S.hot ? 'pointer' : 'default';
  }

  canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); canvas.focus(); onTap(toLogical(e)); });
  canvas.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') onMove(toLogical(e)); });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('visibilitychange', function () { A.Audio.setHidden(document.hidden); });

  let versionTaps = 0;
  function tapVersion() { versionTaps += 1; if (versionTaps >= 5) { versionTaps = 0; toggleDebug(); } }

  globalThis.addEventListener('keydown', function (e) {
    if (e.target && /^(INPUT|TEXTAREA|BUTTON|SELECT)$/.test(e.target.tagName)) return;
    A.Audio.unlock();
    if (e.key === '`') { toggleDebug(); return; }
    if (e.key === 'm' || e.key === 'M') { toggleSound(); return; }
    if (S.screen === 'title') {
      const m = ['1', '2', '3'].indexOf(e.key);
      if (m >= 0) press('menu' + m, MENU[m]);
      return;
    }
    if (S.screen === 'rules') {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') press('rules', rulesDone);
      return;
    }
    if (S.screen === 'result') {
      if (e.key === 'c' || e.key === 'C') press('res0', RESULT[0]);
      else if (e.key === 'Enter') press('res1', RESULT[1]);
      else if (e.key === 'Escape') press('res2', RESULT[2]);
      return;
    }
    if (S.screen !== 'play') return;
    const n = Number(e.key);
    if (n >= 1 && n <= S.round.puzzle.cand.length && n <= 9) { S.hover = S.round.puzzle.cand[n - 1]; placeCard(S.round.puzzle.cand[n - 1]); return; }
    const slotKey = { q: 0, w: 1, e: 2 }[e.key.toLowerCase()];
    if (slotKey !== undefined) { S.target = slotKey; A.Audio.sfx('click'); return; }
    if (e.key === 'r' || e.key === 'R') { if (S.place[S.target]) tapSlot(S.target); return; }
    if (e.key === 'Backspace') { removeLast(); e.preventDefault(); return; }
    if (e.key === 'Enter' || e.key === ' ') { tryLight(); e.preventDefault(); return; }
    if (e.key === 'Escape') { go('title'); refreshDaily(); }
  });

  // ---------- 화면 방향·크기 ----------
  // 배율: 기기 픽셀 기준 정수배(논리 1px = 기기 픽셀 n개로 고르게). 너무 작은 화면만 비정수 축소
  // 방향: 가로(320×180)와 세로(180×320) 중 실제 배율이 큰 쪽. 같으면 가로
  function fitScale(k, dpr) {
    const d = Math.floor(k * dpr + 1e-6); // 1e-6: 2.0000000298 같은 비율 오차 보정
    return d > 0 ? d / dpr : k;
  }

  function resize() {
    const vw = innerWidth;
    const vh = innerHeight;
    const dpr = globalThis.devicePixelRatio || 1;
    const sl = fitScale(Math.min(vw / A.LAYOUTS.land.W, vh / A.LAYOUTS.land.H), dpr);
    const sp = fitScale(Math.min(vw / A.LAYOUTS.port.W, vh / A.LAYOUTS.port.H), dpr);
    const o = sp > sl ? 'port' : 'land';
    if (o !== A.ORIENT || canvas.width !== A.W) {
      A.setOrientation(o);
      canvas.width = A.W;
      canvas.height = A.H;
      ctx.imageSmoothingEnabled = false;
      S.hot = null;
    }
    const s = o === 'port' ? sp : sl;
    canvas.style.width = (A.W * s) + 'px';
    canvas.style.height = (A.H * s) + 'px';
    // 바깥 테두리(CSS, 논리 4px): 남는 여백에 들어갈 때만 표시. 테두리 때문에 배율을 줄이지 않음
    const F = 4;
    document.documentElement.style.setProperty('--px', String(s));
    stage.classList.toggle('framed', (A.W + 2 * F) * s <= vw && (A.H + 2 * F) * s <= vh);
  }

  // ---------- CSS 그림 ----------
  // 테두리·바탕 무늬를 22색 텍스트 격자로 만들어 CSS 변수로 넘김(외부 파일·그라데이션 없음)
  function pixUrl(rows, map) {
    const c = document.createElement('canvas');
    c.width = rows[0].length;
    c.height = rows.length;
    const d = c.getContext('2d');
    rows.forEach(function (row, y) {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '.') continue;
        d.fillStyle = map[row[x]];
        d.fillRect(x, y, 1, 1);
      }
    });
    return 'url(' + c.toDataURL() + ')';
  }

  function cssArt() {
    const P = A.PAL;
    // 9×9, 가장자리 4px: 바깥선 a, 띠 b, 안쪽 c, 틈 K, 모서리 장식 g
    const FRAME = ['.aaaaaaa.', 'agbbbbbga', 'abcccccba', 'abcKKKcba', 'abcK.Kcba', 'abcKKKcba', 'abcccccba', 'agbbbbbga', '.aaaaaaa.'];
    const SPARK = ['.........', '.ce...ec.', '.e.....e.', '.........', '.........', '.........', '.e.....e.', '.ce...ec.', '.........'];
    const DUST = [
      '................', '....d...........', '..........l.....', '................',
      '.d..............', '.............d..', '.......p........', '................',
      '................', '..l.........d...', '................', '......d.........',
      '................', '...........l....', '.d..............', '................'
    ];
    const root = document.documentElement.style;
    const f = function (a, b, c, g) { return pixUrl(FRAME, { a: a, b: b, c: c, g: g, K: P.void }); };
    root.setProperty('--f0', f(P.line, P.rust, P.deep, P.gold));
    root.setProperty('--f-win', f(P.rust, P.gold, P.deep, P.cream));
    root.setProperty('--f-lose', f(P.blood, P.wine, P.deep, P.red));
    root.setProperty('--f-hit', f(P.wine, P.red, P.blood, P.cream));
    root.setProperty('--f-spark', pixUrl(SPARK, { c: P.cream, e: P.gold }));
    root.setProperty('--dust', pixUrl(DUST, { d: P.deep, l: P.line, p: P.plum }));
    document.body.classList.add('dust');
  }
  globalThis.addEventListener('resize', resize);

  // ---------- 조정 패널(시험용) ----------
  const dbg = document.getElementById('dbg');
  function toggleDebug() { dbg.classList.toggle('on'); renderDebug(); }

  function stats() {
    const log = store.get('log', []);
    const wins = log.filter(function (r) { return r.status === 'win'; });
    const avg = function (arr, f) { return arr.length ? (arr.reduce(function (s, r) { return s + f(r); }, 0) / arr.length).toFixed(2) : '-'; };
    return [
      '판 수 ' + log.length + ' / 성공 ' + wins.length + ' (' + (log.length ? Math.round(wins.length * 100 / log.length) : 0) + '%)',
      '성공 시 평균 촛불 ' + avg(wins, function (r) { return r.used; }),
      '평균 흉조 ' + avg(log, function (r) { return r.omen; }),
      '평균 시간(초) ' + avg(log, function (r) { return r.ms / 1000; })
    ].join('\n');
  }

  function renderDebug() {
    if (!dbg.classList.contains('on')) return;
    const p = S.params;
    const num = function (k, label) {
      return '<label>' + label + ' <input type="number" data-k="' + k + '" min="' + A.LIMITS[k][0] + '" max="' + A.LIMITS[k][1] + '" value="' + p[k] + '"></label>';
    };
    const chk = function (k, label) {
      return '<label>' + label + ' <input type="checkbox" data-d="' + k + '"' + (S.debug[k] ? ' checked' : '') + '></label>';
    };
    dbg.innerHTML = '<h2>조정 패널 (` 키)</h2>' +
      num('cand', '후보 카드 수') + num('candles', '촛불 수') + num('omenMax', '흉조 한도') + num('clueStart', '단서 시작(0=끔)') +
      chk('showRemaining', '남은 경우의 수 표시') + chk('showAnswer', '정답 표시') +
      '<button data-a="apply">적용 후 새 연습</button>' +
      '<button data-a="defaults">기본값으로</button>' +
      '<button data-a="resetDaily">오늘의 손님 기록 지우기</button>' +
      '<button data-a="export">기록 내보내기(복사)</button>' +
      '<button data-a="clearLog">기록 전부 지우기</button>' +
      '<pre>' + stats() + '\n\n기본값: 후보 ' + A.DEFAULTS.cand + ', 촛불 ' + A.DEFAULTS.candles + ', 흉조 ' + A.DEFAULTS.omenMax + ', 단서 ' + A.DEFAULTS.clueStart + '</pre>';
  }

  dbg.addEventListener('change', function (e) {
    const t = e.target;
    if (t.dataset.k) { S.params[t.dataset.k] = Number(t.value); S.params = A.clampParams(S.params); store.set('params', S.params); }
    if (t.dataset.d) { S.debug[t.dataset.d] = t.checked; store.set('debug', S.debug); }
  });

  dbg.addEventListener('click', function (e) {
    const a = e.target.dataset && e.target.dataset.a;
    if (!a) return;
    if (a === 'apply') begin('practice');
    if (a === 'defaults') { S.params = A.clampParams(A.DEFAULTS); store.set('params', S.params); }
    if (a === 'resetDaily') { store.del('daily.' + today()); store.del('wip.' + today()); refreshDaily(); go('title'); }
    if (a === 'export') {
      const text = JSON.stringify(store.get('log', []), null, 1);
      const show = function () {
        document.getElementById('shareText').value = text;
        document.getElementById('share').classList.add('on');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { S.toast = { text: '기록을 복사했습니다', until: performance.now() + 1500 }; }, show);
      else show();
    }
    if (a === 'clearLog') store.del('log');
    renderDebug();
  });

  // ---------- 그리기 반복 ----------
  function frame(now) {
    stepAnim(now);
    if (S.screen === 'play' && S.round) A.Music.setLevel(tension(S.round));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (S.screen === 'title') A.drawTitle(ctx, S, now);
    else if (S.screen === 'rules') A.drawRules(ctx, S, now);
    else if (S.screen === 'play') A.drawPlay(ctx, S, now);
    else if (S.screen === 'result') A.drawResult(ctx, S, now);
    A.FX.drawParticles(ctx, now);
    A.drawToast(ctx, S, now);
    requestAnimationFrame(frame);
  }

  cssArt();
  resize();
  Promise.all([A.loadFonts(), A.loadArt()]).then(function () {
    refreshDaily();
    const q = new URLSearchParams(location.search);
    if (q.get('seed')) { store.set('seenRules', true); begin('practice', q.get('seed').slice(0, 12)); } else go('title');
    if (location.hash === '#debug') toggleDebug();
    requestAnimationFrame(frame);
    canvas.focus();
  });
})(globalThis.A22);
