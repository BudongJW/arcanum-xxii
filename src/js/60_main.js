// 진행: 화면 전환, 입력, 연출 시간, 저장, 공유, 튜토리얼, 조정 패널
(function (A) {
  'use strict';
  if (typeof document === 'undefined') return; // 단위 시험 환경

  const KEY = 'a22.v1.';
  const reduceMotion = globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 뒤집기 전 머뭇거림: 흉조가 있으면 더 길게(긴장)
  const SUSPENSE = reduceMotion ? [90, 90, 90] : [360, 520, 680];
  const AFTER_FLIP = 160;     // 뒤집힌 뒤 입력을 다시 받기까지
  const BANNER_DELAY = 450;   // 밤이 끝난 뒤 알림까지(마지막 카드를 볼 시간)
  const MOON_GAP = 420;       // 멈출 때 달 공개 간격
  const KNOCK_MS = 5000;      // 위험할 때 이만큼 머뭇거리면 문 두드림(밤마다 한 번)
  const EVENT_MIN = 350;      // 밤의 사건 안내 창이 열린 뒤 닫기를 받기까지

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
    screen: 'loading', mode: null, label: '', run: null,
    anim: null, banner: null, say: null, lastEv: null, hot: null, toast: null, screenAt: 0,
    params: A.clampParams(store.get('params', A.DEFAULTS)),
    debug: store.get('debug', { showNext: false }),
    dailyDone: false, afterTutorial: null, startedAt: 0, omenFlash: null, candleOutT: undefined, nightEndT: 0, press: null,
    stats: null,
    pause: null, pauseWant: false, deny: 0, lockUntil: 0, fine: false, small: false,
    event: null, scare: null, dark: null, idleT: 0, knockT: undefined,
    fortune: null, prevScore: null,
    // 점술가 수련: 수련치·익힌 기술(저장 'prog'), 수련 화면에서 고른 기술, 기술 발동 안내, 이번 판 수련치
    prog: A.normProg(store.get('prog', null)), trainSel: null, trainMsg: null, skillNote: null, xpGain: null,
    // 제4의 벽: 대기열·장난 기록(판마다), 소리 끄기 장난, 글자 장난, 들여다봄, 밀린 카드, 마지막 입력
    meta: null, fakeMute: null, glitchT: undefined, peerT: undefined, nudgeT: undefined, inputT: 0,
    // 제목 화면 촛불: 켜 둘 촛불 수, 오프닝·드문 제목 화면·대기 소등·다시 켬 시작 시각, 꺼진 촛불 연기, 효과음 진행, 오프닝을 본 적
    titleKeep: 6, titleOpen: null, titleGhost: null, titleIdle: null, titleRelight: null, titleSmoke: null, titleFx: null, titleOpened: false
  };
  // 화면이 바뀐 직후 누름 무시(연타로 다음 화면 버튼이 눌리는 것 방지). 키보드는 해당 없음
  const LOCK_MS = 220;

  // 화면 전환: 전환 시각 기록 + CSS 효과(막 열기, 결과에 따른 바깥 테두리 색)
  function go(screen) {
    S.screen = screen;
    S.screenAt = performance.now();
    S.lockUntil = S.screenAt + LOCK_MS;
    S.hot = null;
    S.pause = null;
    S.pauseWant = false;
    A.FX.gazeHold = false;
    A.FX.clearParticles();
    titleEnter(screen);
    // 오늘의 카드 화면은 결과 음악을 먼저 틀고(결과 창에서 이어짐) 바깥 테두리 색은 결과 창에서
    const done = (screen === 'result' || screen === 'fortune') && S.run;
    const good = !!done && A.outcome(S.run) === 'survived';
    stage.classList.toggle('win', screen === 'result' && good);
    stage.classList.toggle('lose', screen === 'result' && !!done && !good);
    if (screen !== 'result') restartCss(canvas, 'wipe');
    A.Music.play(screen === 'play' ? 'reading' : done ? (good ? 'win' : 'lose') : 'title');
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

  // 오늘의 손님 기록 요약. 없으면(v0.6 이전 저장) 판 기록에서 한 번 만듦
  function loadStats() {
    const st = store.get('stats', null);
    if (st && st.v === A.STATS_V && Array.isArray(st.ranks)) return st;
    const built = A.statsFromLog(store.get('log', []));
    store.set('stats', built);
    return built;
  }
  function sfx(name, arg) { A.Audio.sfx(name, arg); }
  function say(text, hot) { S.say = { text: text, t: performance.now(), hot: !!hot }; }

  // ---------- 판 시작·종료 ----------
  function resetPlayState() {
    S.anim = null;
    S.banner = null;
    S.lastEv = null;
    S.omenFlash = null;
    S.candleOutT = undefined;
    S.scoreShown = undefined;
    S.say = null;
    S.tut = null;
    S.pause = null;
    S.pauseWant = false;
    S.deny = 0;
    S.event = null;
    S.scare = null;
    S.dark = null;
    S.knockT = undefined;
    S.idleT = performance.now();
    S.fortune = null;
    S.prevScore = null;
    S.skillNote = null;
    S.xpGain = null;
    S.meta = null;
    S.fakeMute = null;
    S.glitchT = undefined;
    S.peerT = undefined;
    S.nudgeT = undefined;
  }
  // 새 판: 지금 익힌 기술로 시작. 기술이 있으면 공유문에 직업·레벨
  function newRun(seedStr) {
    const run = A.newRun(seedStr, S.params, S.prog.skills);
    if (run.sk.length) run.who = A.badgeText(S.prog);
    return run;
  }

  function begin(mode, seed) {
    const date = today();
    resetPlayState();
    S.mode = mode;
    if (mode === 'tutorial') {
      S.run = A.tutorialRun();
      S.label = A.T.tutorialLabel;
      S.tut = { i: 0, t: performance.now() + 400, nudge: 0 }; // 막 열기가 끝난 뒤 첫 안내
    } else if (mode === 'daily') {
      const rec = store.get('daily.' + date, null);
      if (rec) { restoreDaily(rec, date); return; }
      S.label = A.dailyLabel(date);
      // v0.5 이전 규칙(흉조 개수)으로 저장된 진행 중인 판은 버림
      const saved = store.get('wip.' + date, null);
      const wip = saved && saved.run && saved.run.n && Array.isArray(saved.run.n.omens) ? saved : null;
      S.run = wip ? wip.run : newRun('daily:' + date);
      S.startedAt = Date.now() - (wip ? wip.ms || 0 : 0);
      if (wip && S.run.n.status !== 'draw') S.banner = { t: performance.now() };
    } else if (mode === 'yesterday') {
      // 어제 날짜의 오늘의 손님과 같은 카드 순서. 저장·기록·연속 반영 없음. 어제 받았으면 그때 점수를 결과 창에 표시
      const prev = A.prevDate(date);
      const mine = store.get('daily.' + prev, null);
      S.label = A.yesterdayLabel(date);
      S.run = newRun('daily:' + prev);
      S.prevScore = mine && mine.run && typeof mine.run.score === 'number' ? mine.run.score : null;
    } else {
      S.seed = seed || Math.random().toString(36).slice(2, 8);
      // 머리줄은 '연습'만(씨앗 글자는 헷갈림). 결과 복사에는 다시 하기용 씨앗 포함
      S.label = A.T.practiceName;
      S.shareLabel = A.T.practiceLabel + S.seed;
      S.run = newRun('practice:' + S.seed);
    }
    if (mode !== 'daily') S.startedAt = Date.now();
    go('play');
    say(A.guestOf(S.run).ask);
    sfx('guest');
    introEvent();
    startMeta();
  }

  // ---------- 제4의 벽(화면 밖의 당신에게) ----------
  // 줄 대기열: 손님이 막 다른 말을 했거나 창·연출이 떠 있으면 기다렸다가 차례로 말함. 같은 장난은 판마다 한 번. 튜토리얼 제외
  function metaSay(key, lines, delay) {
    const m = S.meta;
    if (!m || !lines || !lines.length || m.used[key] || !S.run || S.run.tutorial) return false;
    m.used[key] = true;
    const now = performance.now();
    lines.forEach(function (text, i) { m.q.push({ text: text, at: now + (delay || 0) + i * A.META_MS.gap, t0: now }); });
    return true;
  }
  // 음악 튐(v1.4, 두근두근 문예부 튀는 음반 참고): 정해 둔 판의 마지막 밤, 손님이 들어오고 잠시 뒤 음악 한 토막이 걸려 반복
  function skipMusic(run) {
    const m = S.meta;
    if (!m || !m.plan || !m.plan.skip || m.used.skip || run.tutorial) return;
    m.used.skip = true;
    setTimeout(function () { if (S.screen === 'play' && S.run === run && !S.pause && A.Audio.on && !A.Audio.hidden) A.Audio.skip(A.SKIP.seg, A.SKIP.loops); }, A.META_MS.skip);
  }
  // 커서 침범(v1.4, 두근두근 문예부 커서 교체 참고): 정해 둔 밤 동안 마우스 커서가 손님 얼굴. 손님은 모르는 척
  function creepOn() {
    const run = S.run;
    const plan = S.meta && S.meta.plan;
    return S.screen === 'play' && !!run && !run.tutorial && run.status === 'play' && !!plan && plan.cursor >= 0 && run.night === plan.cursor;
  }
  function setCursor(hot) {
    const h = A.FX.cursorHot;
    const base = hot ? 'pointer' : 'default';
    canvas.style.cursor = creepOn() ? 'url(' + A.FX.cursorUrl() + ') ' + h[0] + ' ' + h[1] + ', ' + base : base;
  }
  function canTalk(now) {
    const run = S.run;
    return S.screen === 'play' && !!run && !run.tutorial && run.status === 'play' && run.n.status === 'draw' &&
      !S.event && !S.banner && !S.anim && !S.pause && !fearOn(now) && (!S.say || now - S.say.t > A.META_MS.quiet);
  }
  // 판 시작: 그만두고 나갔던 판 > 오늘 처음이면 지난 기록 > 늦은 밤이거나 세 번에 한 번 꼴로 지금 시각
  function startMeta() {
    const run = S.run;
    S.meta = { q: [], used: {}, plan: run && !run.tutorial ? A.metaPlan(run.seedStr, run.p.nights) : null, leaveT: 0, hiddenAt: 0 };
    if (!run || run.tutorial) return;
    const quit = !!store.get('quit', false);
    store.del('quit');
    let lines = null;
    if (quit) lines = A.memoryLines(null, true);
    else if (store.get('memDay', null) !== today()) {
      lines = A.memoryLines(store.get('log', []), false);
      if (lines) store.set('memDay', today());
    }
    const d = new Date();
    if (!lines && (A.isLate(d) || Math.random() < 1 / 3)) lines = A.clockLines(d);
    metaSay('start', lines, 2600);
  }
  // 판 중간에 그만두면 기억해 둠(다음 판 첫마디). 한 장도 안 뒤집었으면 제외
  function markQuit() {
    const run = S.run;
    if (S.screen === 'play' && run && !run.tutorial && run.status === 'play' && run.draws > 0) store.set('quit', true);
  }
  function stepMeta(now) {
    const m = S.meta;
    const run = S.run;
    if (!m || !run || run.tutorial || S.screen !== 'play') return;
    // 마우스가 화면 밖으로 나간 채 1.5초
    if (m.leaveT && now - m.leaveT > A.META_MS.leave) { m.leaveT = 0; metaSay('leave', A.META.leave, 0); }
    const talk = canTalk(now);
    const idle = now - S.idleT;
    // 소리 끄기 장난: 정해 둔 밤에 2.5초 머뭇거리면 소리 표시가 꺼지고 음악이 멎은 채 속삭임. 소리를 꺼 둔 사람에게는 하지 않음
    if (talk && m.plan && m.plan.mute === run.night && !m.used.mute && idle > 2500 && !A.danger(run)) {
      if (A.Audio.on && A.Audio.ctx && !A.Audio.hidden) {
        S.fakeMute = { t: now };
        A.Audio.duck(A.META_MS.mute);
        setTimeout(function () { if (S.screen === 'play') sfx('whisper', 5); }, 500);
        metaSay('mute', A.META.mute, 900);
      } else m.used.mute = true;
    }
    // 글자 장난: 정해 둔 밤부터 처음 위험해진 채 머뭇거리면 음악이 끊기고 멈추기 버튼이 1.4초 '계속해'(괴물 목소리·꿈틀거림). 뒤에 손님이 농담이라고 함
    if (talk && m.plan && m.plan.glitch >= 0 && run.night >= m.plan.glitch && !m.used.glitch && A.danger(run) && A.canStop(run) && idle > 1200) {
      S.glitchT = now;
      // 배경음악 뚝 끊김 → 괴물 목소리 '계속해' → 정적 → 음악이 천천히 돌아옴
      A.Audio.cut(A.META_MS.glitch + A.META_MS.hush, A.META_MS.back);
      sfx('monster');
      metaSay('glitch', A.META.glitch, A.META_MS.glitch + 100);
    }
    // 대기열: 오래 못 한 말은 버림
    while (m.q.length && now - m.q[0].t0 > A.META_MS.drop) m.q.shift();
    if (m.q.length && now >= m.q[0].at && canTalk(now)) {
      say(m.q.shift().text, true);
      if (m.q.length) m.q[0].at = Math.max(m.q[0].at, now + A.META_MS.gap);
    }
  }
  // ---------- 제목 화면 촛불 ----------
  // 켜 둘 촛불: 지난 판에 남은 촛불에 비례(손님에 가까운 촛불부터)
  function titleKeep() {
    const tips = (A.ART && A.ART.keyFlames) || [];
    const keepN = Math.max(0, Math.min(tips.length, S.titleKeep));
    return { keep: A.titleCandleRank(tips).slice(0, keepN), all: keepN >= tips.length, n: keepN };
  }
  // 제목 화면에 들어올 때: 불러온 뒤 처음이면 오프닝(드물게 드문 제목 화면), 그 뒤로는 촛불만 다시 켬
  function titleEnter(screen) {
    S.titleOpen = null;
    S.titleGhost = null;
    S.titleIdle = null;
    S.titleRelight = null;
    S.titleSmoke = null;
    S.titleFx = { lit: 0, logo: false, eyes: false, out: 0, dark: false };
    if (screen !== 'title') return;
    const now = performance.now();
    const log = store.get('log', []);
    S.titleKeep = A.titleLitCount(log, ((A.ART && A.ART.keyFlames) || []).length);
    if (S.titleOpened) { S.titleRelight = { t: now }; return; }
    S.titleOpened = true;
    if (A.ghostRoll(log, !!store.get('ghost', false), Math.random())) {
      store.set('ghost', true);
      S.titleGhost = { t: now };
      A.Audio.duck(A.ghostEnd(titleKeep().n));
    } else S.titleOpen = { t: now };
  }
  // 매 프레임: 촛불 켜짐·로고·눈 뜸 효과음, 연출 끝, 25초 동안 입력이 없으면 바깥 촛불부터 하나씩 꺼짐
  function stepTitle(now) {
    if (S.screen !== 'title') return;
    const k = titleKeep();
    const f = S.titleFx;
    if (S.titleOpen) {
      const q = A.titleOpening(now - S.titleOpen.t, k.keep, k.all);
      while (f.lit < q.lit) { f.lit += 1; sfx('strike'); }
      if (!f.logo && now - S.titleOpen.t >= q.logoT) { f.logo = true; sfx('bong'); }
      if (!f.eyes && q.eyes) { f.eyes = true; sfx('eyes'); }
      if (q.done) S.titleOpen = null;
      return;
    }
    if (S.titleGhost) {
      const t = now - S.titleGhost.t;
      const M = A.TITLE_MS;
      const lit = k.keep.filter(function (i, j) { return t >= M.ghostWait + j * M.ghostStep; }).length;
      if (!f.eyes && t >= 300) { f.eyes = true; sfx('eyes'); }
      while (f.lit < lit) { f.lit += 1; sfx('strike'); }
      if (t >= A.ghostEnd(k.n)) S.titleGhost = null;
      return;
    }
    if (S.titleRelight && now - S.titleRelight.t >= A.TITLE_MS.relight + 1000) S.titleRelight = null;
    if (S.titleIdle) {
      const q = A.titleSnuff(now - S.titleIdle.t, k.keep);
      const order = k.keep.slice().reverse();
      while (f.out < q.out) { S.titleSmoke[order[f.out]] = now; f.out += 1; sfx('snuff'); }
      if (!f.dark && q.dark) { f.dark = true; A.FX.gazeHold = !!A.FX.gazeAt; sfx('eyes'); }
      return;
    }
    if (!S.toast && now - Math.max(S.screenAt, S.inputT) >= A.META_MS.titleIdle) {
      S.titleIdle = { t: now };
      S.titleSmoke = {};
      S.titleFx = { lit: 0, logo: true, eyes: true, out: 0, dark: false };
    }
  }
  // 제목 화면 입력 가로채기: 오프닝 중이면 건너뜀, 꺼진 채 기다리면 다시 켬. 가로챈 입력은 메뉴로 가지 않음
  // move: 마우스 움직임(오프닝은 건너뛰지 않고 대기 소등만 깨움)
  function titleWake(now, move) {
    if (S.screen !== 'title') return false;
    if (S.titleOpen) {
      if (move) return false;
      S.titleOpen = null;
      S.titleRelight = { t: now };
      return true;
    }
    if (S.titleGhost) {
      if (move) return false;
      // 글자가 바뀐 것을 볼 시간은 둠
      if (now - S.titleGhost.t >= A.TITLE_MS.ghostWait + A.TITLE_MS.ghostLabel) { S.titleGhost = null; S.titleRelight = { t: now }; }
      return true;
    }
    if (S.titleIdle) {
      S.titleIdle = null;
      S.titleSmoke = null;
      S.titleRelight = { t: now };
      A.FX.gazeHold = false;
      sfx('relight');
      return true;
    }
    return false;
  }

  // ---------- 밤의 사건 ----------
  // 사건이 있는 밤의 시작: 안내 창(아무 곳이나 누르거나 Space·Enter·Esc로 닫음). 닫으면 손님이 사건 대사
  function introEvent() {
    const n = S.run && S.run.n;
    if (!n || !n.event || n.status !== 'draw' || n.pos > 0 || S.banner) return;
    S.event = { kind: n.event, t: performance.now() };
    sfx('event', n.event);
  }
  function closeEvent() {
    if (!S.event) return;
    const kind = S.event.kind;
    S.event = null;
    S.idleT = performance.now();
    say(A.SAY[kind].replace('{k}', S.run.n.foretell || ''), true);
  }
  // 덮침·정전이 화면을 덮고 있는 동안(일시 정지는 끝난 뒤 염)
  function fearOn(now) { return (!!S.scare && now - S.scare.t < A.SCARE_MS) || (!!S.dark && now < S.dark.t1); }

  function saveWip() {
    if (S.mode !== 'daily' || !S.run || S.run.status !== 'play') return;
    store.set('wip.' + today(), { run: S.run, ms: Date.now() - S.startedAt });
  }

  // 이미 마친 오늘의 손님: 오늘의 카드(고른 카드가 있으면 바로 보여 줌) → 결과
  function restoreDaily(rec, date) {
    S.label = A.dailyLabel(date);
    S.run = rec.run;
    S.stats = loadStats();
    openFortune(date, rec.card);
  }

  // ---------- 오늘의 카드 ----------
  function openFortune(date, card) {
    const opts = A.fortuneOptions(date, S.run);
    const pick = card && opts[card.pick] === card.id ? card.pick : null;
    S.fortune = { date: date, opts: opts, pick: pick, t: -1e9 };
    go('fortune');
  }
  function pickFortune(i) {
    const f = S.fortune;
    if (!f || f.pick !== null || i < 0 || i > 2) return;
    const now = performance.now();
    f.pick = i;
    f.t = now;
    sfx('draw');
    setTimeout(function () { if (S.screen === 'fortune') sfx('special'); }, A.FLIP_MS);
    const r = A.fortuneRects()[i];
    A.FX.burst(r.x + r.w / 2, r.y + r.h / 2, A.PAL.gold, 18, { now: now + A.FLIP_MS, dir: -Math.PI / 2, spread: 2.6, speed: 44, gravity: 50, life: 800, w: r.w - 8, fade: A.PAL.flame });
    const rec = store.get('daily.' + f.date, null);
    if (rec) { rec.card = { pick: i, id: f.opts[i] }; store.set('daily.' + f.date, rec); }
  }
  function fortuneCard() {
    const f = S.fortune;
    return S.mode === 'daily' && f && f.pick !== null ? f.opts[f.pick] : null;
  }
  function closeFortune() { go('result'); }

  function finish() {
    const run = S.run;
    const rec = {
      v: A.VERSION, mode: S.mode, seedStr: run.seedStr, date: today(), p: run.p,
      score: run.score, bonus: run.bonus, candles: run.candles, outcome: A.outcome(run), xxii: run.xxii, draws: run.draws,
      results: run.results, ms: Date.now() - S.startedAt, sk: run.sk || []
    };
    // 수련치: 판 점수(튜토리얼 제외)
    const xp = A.runXp(run);
    if (xp > 0) {
      const g = A.gainXp(S.prog, xp);
      S.prog = g.prog;
      store.set('prog', S.prog);
      S.xpGain = { xp: xp, up: g.up, lv: A.levelOf(S.prog.xp).lv };
    }
    const log = store.get('log', []);
    log.push(rec);
    store.set('log', log.slice(-300));
    if (S.mode === 'daily') {
      store.set('daily.' + rec.date, { run: run });
      store.del('wip.' + rec.date);
      S.stats = A.addDaily(loadStats(), rec.date, rec.score, rec.outcome);
      store.set('stats', S.stats);
      refreshDaily();
      openFortune(rec.date, null);
    } else {
      go('result');
    }
    renderDebug();
  }

  // ---------- 한 장 뒤집기 ----------
  function doDraw() {
    if (S.anim || S.banner || S.event || !S.run || !A.canDraw(S.run)) return;
    const now = performance.now();
    const run = S.run;
    const n = run.n;
    const susp = SUSPENSE[Math.min(2, n.omen)];
    // 정전: 판마다 정해진 한 장(밤·몇 번째 뒤집기). 어둠 속에서 머뭇거림이 0.7초 길어짐
    const d = run.dark;
    const dark = !!d && !run.tutorial && run.night === d.night && n.pos === d.draw - 1 && !n.dark;
    S.anim = { kind: 'draw', t0: now, rt: now + A.SLIDE_MS + susp + (dark ? A.DARK_EXTRA : 0), ev: null, beats: 0, dark: dark, whisper: n.peek ? null : A.whisperOf(run) };
    if (dark) { n.dark = true; S.dark = { t0: now + A.SLIDE_MS, t1: S.anim.rt }; sfx('dark'); } else sfx('draw');
  }

  function cardCenter(i) {
    const n = S.run.n;
    const r = A.rowRects(Math.max(1, n.table.length))[i];
    return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2, r: r } : { x: A.W / 2, y: A.H / 2, r: null };
  }

  // 뒤집힌 순간: 소리·입자·손님 반응
  function react(ev, now) {
    const run = S.run;
    const n = run.n;
    if (ev.kind === 'empty') return;
    const c = cardCenter(n.table.length - 1);
    const P = A.PAL;
    if (ev.omen !== null && ev.omen !== undefined) {
      sfx('rev');
      restartCss(stage, 'hit');
      S.omenFlash = { i: ev.omen, t: now };
      A.FX.burst(c.x, c.y, P.red, 14, { now: now, speed: 40, life: 520, w: 20, h: 30, fade: P.wine });
      if (!ev.end) say(A.danger(run) ? A.SAY.rev2 : A.SAY.rev1);
    }
    if (ev.dl > 0) {
      sfx('up', ev.dl);
      A.FX.burst(c.x, c.y - 10, P.gold, 6 + 2 * ev.dl, { now: now, dir: -Math.PI / 2, spread: 2.2, speed: 44, gravity: 70, life: 620, w: 24, fade: P.flame });
    }
    if (ev.kind === 'towerHit') {
      sfx('crumble');
      ev.gone.forEach(function (i) {
        const g = cardCenter(i);
        A.FX.burst(g.x, g.y, P.stone, 16, { now: now + A.FLIP_MS, dir: Math.PI / 2, spread: 1.6, speed: 26, gravity: 90, life: 700, w: 28, h: 30, fade: P.dusk });
      });
    }
    if (ev.kind === 'death') {
      sfx('death');
      ev.gone.forEach(function (i) {
        const g = cardCenter(i);
        A.FX.burst(g.x, g.y, P.ash, 8, { now: now + A.FLIP_MS, dir: -Math.PI / 2, spread: 1.2, speed: 14, life: 900, w: 28, h: 36, fade: P.dusk });
      });
      say(A.SAY.death);
    }
    if (ev.kind === 'peek' || ev.kind === 'fool') sfx('peek');
    if (ev.kind === 'judge' || ev.kind === 'moon') sfx('special');
    if (ev.id === A.XXII) say(ev.rev ? A.SAY.xxiiRev : A.SAY.xxiiUp, true);
    if (ev.met) { setTimeout(function () { sfx('met'); }, 180); say(n.veil ? A.SAY.metVeil : A.foretold(n) ? A.SAY.tempt : A.SAY.met, true); }
    else if (!ev.end && n.pushed === 1 && ev.dom === 0 && !ev.rev) say(A.SAY.push);
  }

  // 기술 발동 안내(할 일 한 줄 자리 2초). 촛농 받침은 밤 끝 알림이 대신 알림
  function noteSkills(list, ev, now) {
    const ids = (list || []).filter(function (id) { return id !== 'wax'; });
    if (!ids.length) return;
    const text = A.skillNoteText(ids[ids.length - 1], S.run, ev);
    if (!text) return;
    S.skillNote = { text: text, t: now };
    setTimeout(function () { if (S.screen === 'play') sfx('peek'); }, 240);
  }

  // ---------- 멈추기 ----------
  function doStop() {
    if (S.anim || S.banner || !S.run) return;
    if (!A.canStop(S.run)) { sfx('deny'); return; }
    const now = performance.now();
    const reveal = {};
    let k = 0;
    S.run.n.table.forEach(function (t, i) { if (t.hidden && !t.gone) { reveal[i] = now + 260 + k * MOON_GAP; k += 1; } });
    S.anim = { kind: 'stop', t0: now, reveal: reveal, played: {}, endT: now + (k ? 260 + k * MOON_GAP + 200 : 120) };
    sfx('stop');
  }

  function endNight(now) {
    const run = S.run;
    const n = run.n;
    let delay = BANNER_DELAY;
    S.nightEndT = now;
    if (n.status === 'win') {
      sfx('bank');
      if (!(S.say && S.say.hot && S.lastEv && S.lastEv.id === A.XXII)) say(n.half ? A.SAY.foretold : A.SAY.win, n.half);
      const M = A.LAYOUT.meter;
      A.FX.burst(M.x + 40, M.y + 6, A.PAL.gold, 18, { now: now, dir: -Math.PI / 2, spread: 2.6, speed: 40, gravity: 50, life: 800, w: 60, fade: A.PAL.flame });
    } else {
      if (n.reason === 'short') say(A.SAY.short.replace('{d}', n.demand), true);
      else if (n.reason !== 'xxii') say(A.SAY.bust, true);
      // 덮침(흉조 겹침·XXII 역방향): 손님 얼굴이 화면 가득 다가온 뒤 촛불이 꺼짐. 튜토리얼·동작 줄이기 설정은 제외
      const scare = !run.tutorial && !reduceMotion && (n.reason === 'omen' || n.reason === 'xxii');
      if (scare) {
        S.scare = { t: now };
        sfx('scare');
        setTimeout(function () { if (S.screen === 'play') { sfx('bust'); restartCss(stage, 'hit'); } }, A.SCARE_MS);
        S.candleOutT = now + A.SCARE_MS;
        delay = A.SCARE_MS + 200;
      } else {
        sfx('bust');
        restartCss(stage, 'hit');
        S.candleOutT = now;
      }
    }
    S.banner = { t: now + delay, played: 0 };
    if (n.score > 0) S.scoreShown = run.score - n.score;
    if (S.tut) { S.tut.i = A.TUTOR_STEPS.length - 1; S.tut.t = S.banner.t + 200; }
    saveWip();
  }

  // 밤 끝 알림의 계산식 조각이 나타날 때마다 소리. 마지막 조각('= 점수')에서 머리줄 점수 반영
  function stepTally(now) {
    const b = S.banner;
    if (!b || S.screen !== 'play' || !S.run || S.run.n.status === 'draw') return;
    const parts = A.bannerLines(S.run).parts;
    b.played = b.played || 0;
    while (b.played < parts.length && now >= A.tallyTime(b, b.played)) {
      const i = b.played;
      const last = i === parts.length - 1;
      b.played += 1;
      if (last) { S.scoreShown = undefined; sfx('tally', 9); } else if (!reduceMotion) sfx('tally', i);
    }
  }

  function stepAnim(now) {
    const a = S.anim;
    if (!a) return;
    const run = S.run;
    if (a.kind === 'draw') {
      // 머뭇거리는 동안 심장 박동(흉조가 있으면 두 번)
      const beatAt = [a.t0 + A.SLIDE_MS, a.t0 + A.SLIDE_MS + (a.rt - a.t0 - A.SLIDE_MS) / 2];
      const beats = run.n.omen >= 1 ? 2 : 1;
      while (a.beats < beats && now >= beatAt[a.beats]) { sfx('thump', a.beats); a.beats += 1; }
      if (!a.ev && now >= a.rt) {
        a.ev = A.drawCard(run);
        S.lastEv = a.ev;
        react(a.ev, now);
        noteSkills(a.ev.skills, a.ev, now);
        // 속삭임이 틀렸을 때(밤마다 처음 한 번): 손님이 킥킥
        const ev0 = a.ev;
        if (a.whisper && ev0.kind !== 'empty' && !ev0.end && !ev0.met && ev0.kind !== 'death' && (ev0.rev ? 'rev' : 'up') !== a.whisper && !run.n.lieSaid) {
          run.n.lieSaid = true;
          say(A.SAY.lie, true);
          setTimeout(function () { if (S.screen === 'play') sfx('giggle'); }, 300);
        }
        // 정전 끝: 불이 들어오는 순간 찌르는 소리, 별일 없는 카드면 손님이 한마디
        if (a.dark) {
          sfx('jolt');
          const ev = a.ev;
          if ((ev.omen === null || ev.omen === undefined) && !ev.met && !ev.end && ev.kind !== 'death' && ev.id !== A.XXII) say(A.SAY.dark, true);
        }
      }
      if (a.ev && now >= a.rt + A.FLIP_MS + AFTER_FLIP) {
        S.anim = null;
        S.idleT = now;
        if (a.ev.end) endNight(now);
        else { saveWip(); if (S.tut) tutNext(now); }
      }
    } else if (a.kind === 'stop') {
      Object.keys(a.reveal).forEach(function (i) {
        if (a.played[i] || now < a.reveal[i]) return;
        a.played[i] = true;
        const t = run.n.table[i];
        const c = cardCenter(Number(i));
        if (t.alt) { sfx('up', 4); A.FX.burst(c.x, c.y - 10, A.PAL.cream, 14, { now: now, dir: -Math.PI / 2, spread: 2.2, speed: 40, gravity: 60, life: 600, w: 24 }); }
        else { sfx('rev'); restartCss(stage, 'hit'); A.FX.burst(c.x, c.y, A.PAL.red, 14, { now: now, speed: 40, life: 520, w: 20, h: 30 }); }
      });
      if (now >= a.endT) {
        S.anim = null;
        const r = A.stopNight(run);
        noteSkills(r.skills, null, now);
        if (r.omen !== null && r.omen !== undefined) S.omenFlash = { i: r.omen, t: now };
        endNight(now);
      }
    }
  }

  // 알림 버튼: 다음 손님 / 결과 / (튜토리얼) 진짜 손님 받기
  function bannerNext() {
    if (!S.banner || performance.now() < S.banner.t) return;
    const run = S.run;
    if (run.tutorial) {
      store.set('seenTutorial', true);
      // 버튼 문구가 '게임 시작'이므로 메뉴에서 연 튜토리얼도 실제 게임으로 이어 줌
      const m = S.afterTutorial || (S.dailyDone ? 'practice' : 'daily');
      S.afterTutorial = null;
      begin(m);
      return;
    }
    S.banner = null;
    S.scoreShown = undefined;
    if (A.nextNight(run)) {
      noteSkills(run.fired, null, performance.now());
      S.lockUntil = performance.now() + LOCK_MS;
      S.lastEv = null;
      S.omenFlash = null;
      S.candleOutT = undefined;
      restartCss(canvas, 'wipe');
      say(A.guestOf(run).ask);
      // 깨진 대사(v1.4, 두근두근 문예부 깨진 글자 대사 참고): 정해 둔 밤의 첫 대사
      const plan = S.meta && S.meta.plan;
      if (plan && plan.garble === run.night) S.say.garble = true;
      // 커서 침범 밤의 시작·끝: 마우스를 움직이지 않아도 바로 바뀜
      setCursor(S.hot);
      sfx('guest');
      saveWip();
      introEvent();
      if (run.night === run.p.nights - 1) {
        metaSay('final', A.finalLines(S.prog), 2600);
        skipMusic(run);
      }
    } else {
      finish();
    }
  }

  // ---------- 공유 ----------
  // 직접 복사 상자(클립보드·팝업이 막힌 환경)
  function showBox(text) {
    document.getElementById('shareMsg').textContent = S.fine ? A.T.boxKeys : A.T.boxTouch;
    document.getElementById('shareText').value = text;
    document.getElementById('share').classList.add('on');
    document.getElementById('shareText').select();
  }

  function share() {
    const text = A.shareText(S.run, S.mode === 'practice' && S.shareLabel ? S.shareLabel : S.label, fortuneCard());
    const fallback = function () { showBox(text); };
    const ok = function () { S.toast = { text: A.T.copied, until: performance.now() + 1500 }; };
    const copy = function () {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
      else fallback();
    };
    // 순서: 공유 시트(터치 기기) → 클립보드 → 직접 복사 상자. 사용자가 공유 창을 닫은 경우는 그대로 끝냄
    // 게임 사이트 iframe처럼 공유 시트 권한(web-share)이 없으면 바로 클립보드로
    const touch = globalThis.matchMedia && matchMedia('(pointer: coarse)').matches;
    // 정책 목록에 없는 기능 이름을 물으면 콘솔 경고가 남으므로 목록부터 확인(목록에 없으면 공유 시트 안 씀)
    const policy = document.permissionsPolicy || document.featurePolicy;
    const known = !!policy && (!policy.features || policy.features().indexOf('web-share') >= 0);
    const shareAllowed = !policy || (known && !!policy.allowsFeature && policy.allowsFeature('web-share'));
    if (touch && navigator.share && shareAllowed) {
      navigator.share({ text: text }).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); });
    } else {
      copy();
    }
  }
  function closeBox() {
    document.getElementById('share').classList.remove('on');
    canvas.focus();
  }
  document.getElementById('shareClose').addEventListener('click', closeBox);
  document.getElementById('share').addEventListener('keydown', function (e) { if (e.key === 'Escape') closeBox(); });

  // ---------- 입력 ----------
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: Math.floor((e.clientX - r.left) * A.W / r.width), y: Math.floor((e.clientY - r.top) * A.H / r.height) };
  }

  // 처음 하는 사람은 튜토리얼부터
  function startFlow(mode) {
    if (!store.get('seenTutorial', false)) { S.afterTutorial = mode; begin('tutorial'); return; }
    begin(mode);
  }

  // ---------- 버튼 누름 ----------
  // 화면이 바뀌는 버튼: 소리·눌림 그림을 먼저 보여 주고 0.11초 뒤 실행
  // 같은 화면 안 버튼(뒤집기·멈추기): 눌림 그림과 함께 바로 실행(카드 연출이 이어받음)
  const PRESS_DELAY = 110;
  let pressTimer = null;
  function puff(key, now) {
    const r = A.buttonRect(key);
    if (!r) return;
    [[r.x + 2, Math.PI * 1.15], [r.x + r.w - 3, -Math.PI * 0.15]].forEach(function (q) {
      A.FX.burst(q[0], r.y + r.h - 1, A.PAL.ash, 3, { now: now, dir: q[1], spread: 0.8, speed: 22, gravity: 50, life: 260 });
    });
  }
  function press(key, fn) {
    if (pressTimer) return;
    const now = performance.now();
    S.press = { key: key, t: now };
    sfx('press');
    puff(key, now);
    pressTimer = setTimeout(function () { pressTimer = null; fn(); }, PRESS_DELAY);
  }
  function pressOnly(key) {
    const now = performance.now();
    S.press = { key: key, t: now };
    sfx('press');
    puff(key, now);
  }
  // 사용자 동작이 꼭 필요한 기능(클립보드·새 창): 터치는 손을 뗄 때 동작 권한이 생기므로 click에서 실행
  let clickAct = null;
  function armClick(r, fn) { clickAct = { r: r, fn: fn, t: performance.now() }; }
  function pressNow(key, fn) {
    const now = performance.now();
    S.press = { key: key, t: now };
    puff(key, now);
    fn();
  }

  // ---------- 튜토리얼 단계 진행 ----------
  function tutNext(now) {
    S.tut.i = Math.min(S.tut.i + 1, A.TUTOR_STEPS.length - 1);
    S.tut.t = now;
    S.tut.nudge = 0;
  }
  // 화면 누르기 단계: 글자가 다 나오기 전이면 먼저 전부 보여 주고, 다 나왔으면 다음 단계
  function tutTap() {
    const now = performance.now();
    if (S.anim || S.banner || now < S.tut.t) return;
    if (!A.tutorTypingDone(S, now)) { S.tut.t = -1e9; return; }
    sfx('click');
    tutNext(now);
  }
  // 지금 단계에서 할 수 없는 동작: 비출 곳 테두리를 붉게 깜박여 알려 줌
  function tutNudge() {
    S.tut.nudge = performance.now();
    sfx('deny');
  }
  function skipTutorial() {
    store.set('seenTutorial', true);
    const m = S.afterTutorial || (S.dailyDone ? 'practice' : 'daily');
    S.afterTutorial = null;
    begin(m);
  }
  // 튜토리얼 중 입력. kind: tap(빈 곳·Space) / draw / stop
  function tutInput(kind) {
    const st = A.tutorStep(S);
    if (S.banner) { if (kind !== 'stop') tryDraw(); return; }
    if (S.anim || performance.now() < S.tut.t) return;
    if (kind === 'draw' && A.tutorAllows(S, 'draw')) { tryDraw(); return; }
    if (kind === 'stop' && A.tutorAllows(S, 'stop')) { tryStop(); return; }
    if (st.wait === 'tap') { tutTap(); return; }
    tutNudge();
  }

  function tryDraw() {
    if (S.banner) { if (performance.now() >= S.banner.t) press('banner', bannerNext); return; }
    if (S.anim || !A.canDraw(S.run)) return;
    pressNow('draw', doDraw);
  }
  function tryStop() {
    if (S.anim || S.banner) return;
    if (!A.canStop(S.run)) { S.deny = performance.now(); sfx('deny'); return; }
    pressNow('stop', doStop);
  }

  function toggleSound(quiet) {
    A.Audio.setOn(!A.Audio.on);
    store.set('sound', A.Audio.on);
    if (!quiet) sfx('press');
  }

  // ---------- 일시 정지 ----------
  // 카드가 움직이는 중이면 끝난 뒤 염(연출 시각이 실제 시간 기준이라 중간에 멈추지 않음)
  function openPause() {
    if (S.screen !== 'play' || S.pause) return;
    if (S.anim || fearOn(performance.now())) { S.pauseWant = true; return; }
    S.pause = { t: performance.now() };
    S.hot = null;
    sfx('press');
    // 일시 정지 창 침범(v1.4, 두근두근 문예부 메뉴 번쩍임 참고): 정해 둔 판에서 처음 열 때 한 번
    const m = S.meta;
    if (m && m.plan && m.plan.peek && !m.used.peek && S.run && !S.run.tutorial) {
      m.used.peek = true;
      S.pause.peek = true;
      sfx('eyes');
    }
  }
  function closePause() { S.pause = null; S.pauseWant = false; }
  const PAUSE = [
    function () { closePause(); },
    function () { toggleSound(true); },
    function () { markQuit(); closePause(); toTitle(); }
  ];

  // GitHub 저장소 열기. 팝업이 막힌 환경(일부 iframe)은 주소를 복사 상자로 보여 줌
  function openRepo() {
    let w = null;
    try { w = globalThis.open(A.REPO_URL, '_blank'); } catch (e) { w = null; }
    if (w) { try { w.opener = null; } catch (e) { /* 다른 출처 */ } } else showBox(A.REPO_URL);
  }

  function toTitle() { saveWip(); refreshDaily(); go('title'); }

  // ---------- 점술가 수련 화면 ----------
  function openTrain() {
    sfx('press');
    const can = A.SKILLS.find(function (s) { return A.canLearnSkill(S.prog, s.id); });
    if (!A.skill(S.trainSel)) S.trainSel = (can || A.SKILLS[0]).id;
    else if (can && A.skillState(S.prog, S.trainSel) !== 'can') S.trainSel = can.id;
    go('train');
  }
  function closeTrain() { refreshDaily(); go('title'); }
  function selectSkill(id) {
    if (!id || id === S.trainSel) return;
    S.trainSel = id;
    sfx('click');
  }
  function learnSel() {
    const id = S.trainSel;
    if (!A.canLearnSkill(S.prog, id)) { sfx('deny'); return; }
    S.prog = A.learnSkill(S.prog, id);
    store.set('prog', S.prog);
    sfx('bank');
    const r = A.trainNodes().find(function (q) { return q.id === id; });
    if (r) A.FX.burst(r.x + r.w / 2, r.y + r.h / 2, A.PAL.gold, 16, { now: performance.now(), dir: -Math.PI / 2, spread: 2.6, speed: 40, gravity: 50, life: 700, w: r.w, fade: A.PAL.flame });
    S.trainMsg = { id: id, t: performance.now() };
    renderDebug();
  }
  function tryLearn() {
    if (A.canLearnSkill(S.prog, S.trainSel)) press('tlearn', learnSel);
    else { sfx('deny'); S.deny = performance.now(); }
  }
  function openStats() { sfx('press'); S.stats = loadStats(); go('stats'); }
  function closeStats() { refreshDaily(); go('title'); }

  const MENU = [
    function () { startFlow('daily'); },
    function () { startFlow('yesterday'); },
    function () { startFlow('practice'); },
    function () { S.afterTutorial = null; begin('tutorial'); }
  ];
  const RESULT = [
    function () { share(); },
    function () { begin('practice'); },
    function () { refreshDaily(); go('title'); }
  ];

  function onTap(p) {
    A.Audio.unlock();
    S.idleT = performance.now();
    if (titleWake(S.idleT, false)) return;
    if (performance.now() < S.lockUntil) return;
    // 밤의 사건 안내: 어디를 눌러도 닫힘
    if (S.screen === 'play' && S.event) {
      if (performance.now() - S.event.t >= EVENT_MIN) press('event', closeEvent);
      return;
    }
    // 일시 정지 창이 열려 있으면 창 버튼만 받음
    if (S.screen === 'play' && S.pause) {
      const b = A.pauseRects().findIndex(function (r) { return A.inBtn(p, r); });
      if (b >= 0) press('pause' + b, PAUSE[b]);
      return;
    }
    if ((S.screen === 'title' || S.screen === 'play') && A.inRect(p, A.soundRect(S.screen))) { toggleSound(); return; }
    if (S.screen === 'title') {
      const m = A.menuRects().findIndex(function (r) { return A.inBtn(p, r); });
      if (m >= 0) press('menu' + m, MENU[m]);
      else if (A.inRect(p, A.githubRect())) { sfx('press'); armClick(A.githubRect(), openRepo); }
      else if (A.inRect(p, A.statsLinkRect())) openStats();
      else if (A.inRect(p, A.badgeRect())) openTrain();
      else if (A.inRect(p, A.versionRect())) tapVersion();
    } else if (S.screen === 'play') {
      if (A.inRect(p, A.pauseBtnRect(S.label))) { openPause(); return; }
      if (S.tut) {
        if (A.tutorStep(S).wait !== 'banner' && A.inRect(p, A.tutorSkipRect())) { press('skip', skipTutorial); return; }
        if (S.banner) { if (A.inBtn(p, A.bannerBtnRect())) tutInput('draw'); return; }
        if (A.inBtn(p, A.LAYOUT.btnDraw) || A.inRect(p, A.deckRect())) tutInput('draw');
        else if (A.inBtn(p, A.LAYOUT.btnStop)) tutInput('stop');
        else tutInput('tap');
        return;
      }
      if (S.banner) { if (A.inBtn(p, A.bannerBtnRect())) tryDraw(); return; }
      if (A.inBtn(p, A.LAYOUT.btnDraw) || A.inRect(p, A.deckRect())) tryDraw();
      else if (A.inBtn(p, A.LAYOUT.btnStop)) tryStop();
    } else if (S.screen === 'result') {
      const b = A.resultRects().findIndex(function (r) { return A.inBtn(p, r); });
      if (b === 0) { pressOnly('res0'); armClick(A.grow(A.resultRects()[0]), share); }
      else if (b > 0) press('res' + b, RESULT[b]);
    } else if (S.screen === 'stats') {
      if (A.inBtn(p, A.statsBackRect())) press('back', closeStats);
    } else if (S.screen === 'fortune') {
      if (A.inBtn(p, A.fortuneBtnRect())) press('fbtn', closeFortune);
      else pickFortune(A.fortuneHit(p));
    } else if (S.screen === 'train') {
      const B = A.trainBtnRects();
      const id = A.trainHit(p);
      if (A.inBtn(p, B[0])) tryLearn();
      else if (A.inBtn(p, B[1])) press('tback', closeTrain);
      else if (id) selectSkill(id);
    }
  }

  function onMove(p) {
    S.hot = null;
    titleWake(performance.now(), true);
    if (S.screen === 'title' && !A.titleLight(S, performance.now()).menu) { canvas.style.cursor = 'default'; return; }
    if (S.screen === 'play' && S.pause) {
      const b = A.pauseRects().findIndex(function (r) { return A.inBtn(p, r); });
      if (b >= 0) S.hot = 'pause' + b;
    } else if (S.screen === 'play' && S.event) {
      if (A.inBtn(p, A.bannerBtnRect())) S.hot = 'event';
    } else if ((S.screen === 'title' || S.screen === 'play') && A.inRect(p, A.soundRect(S.screen))) S.hot = 'sound';
    else if (S.screen === 'title') {
      const m = A.menuRects().findIndex(function (r) { return A.inBtn(p, r); });
      if (m >= 0) S.hot = 'menu' + m;
      else if (A.inRect(p, A.githubRect())) S.hot = 'github';
      else if (A.inRect(p, A.statsLinkRect())) S.hot = 'stats';
      else if (A.inRect(p, A.badgeRect())) S.hot = 'badge';
    } else if (S.screen === 'play') {
      if (A.inRect(p, A.pauseBtnRect(S.label))) S.hot = 'pause';
      else if (S.tut && A.tutorStep(S).wait !== 'banner' && A.inRect(p, A.tutorSkipRect())) S.hot = 'skip';
      else if (S.banner) { if (A.inBtn(p, A.bannerBtnRect())) S.hot = 'banner'; }
      else if (A.inBtn(p, A.LAYOUT.btnDraw)) S.hot = 'draw';
      else if (A.inBtn(p, A.LAYOUT.btnStop)) S.hot = 'stop';
      else if (A.inRect(p, A.deckRect())) S.hot = 'deck';
    } else if (S.screen === 'result') {
      const b = A.resultRects().findIndex(function (r) { return A.inBtn(p, r); });
      if (b >= 0) S.hot = 'res' + b;
    } else if (S.screen === 'stats') {
      if (A.inBtn(p, A.statsBackRect())) S.hot = 'back';
    } else if (S.screen === 'fortune') {
      const c = A.fortuneHit(p);
      if (A.inBtn(p, A.fortuneBtnRect())) S.hot = 'fbtn';
      else if (c >= 0 && S.fortune && S.fortune.pick === null) S.hot = 'fc' + c;
    } else if (S.screen === 'train') {
      const B = A.trainBtnRects();
      if (A.inBtn(p, B[0])) S.hot = A.canLearnSkill(S.prog, S.trainSel) ? 'tlearn' : null;
      else if (A.inBtn(p, B[1])) S.hot = 'tback';
      else if (A.trainHit(p)) S.hot = 'node';
    }
    setCursor(S.hot);
  }

  // 눈길(제4의 벽): 점술가·손님 눈이 마우스·누른 자리를 따라봄
  function look(p) { S.inputT = performance.now(); A.FX.gazeAt = { x: p.x, y: p.y, t: S.inputT }; }
  canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); canvas.focus(); const p = toLogical(e); look(p); onTap(p); });
  canvas.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { const p = toLogical(e); look(p); onMove(p); } });
  canvas.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && S.meta && S.screen === 'play') S.meta.leaveT = performance.now(); });
  canvas.addEventListener('pointerenter', function () { if (S.meta) S.meta.leaveT = 0; });
  // 터치는 손을 뗄 때 동작 권한이 생김: 소리 장치 재개(iOS)와 클립보드·새 창 실행을 여기서
  canvas.addEventListener('pointerup', function () { A.Audio.unlock(); });
  canvas.addEventListener('touchend', function () { A.Audio.unlock(); }, { passive: true });
  canvas.addEventListener('click', function (e) {
    A.Audio.unlock();
    const c = clickAct;
    clickAct = null;
    if (c && performance.now() - c.t < 2000 && A.inRect(toLogical(e), c.r)) c.fn();
  });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // 탭을 떠났다 돌아오면(제4의 벽): 2.5초 넘게 비웠으면 손님이 들여다보고 한마디, 맨 위 카드가 살짝 밀려 있음(규칙 영향 없음)
  // 혼자 열었을 때는 떠나 있는 동안 탭 제목이 바뀜(플랫폼 iframe에서는 보이지 않음)
  const baseTitle = document.title;
  document.addEventListener('visibilitychange', function () {
    A.Audio.setHidden(document.hidden);
    const now = performance.now();
    const m = S.meta;
    const playing = S.screen === 'play' && !!S.run && !S.run.tutorial && S.run.status === 'play';
    if (document.hidden) {
      if (m) m.hiddenAt = now;
      if (playing) document.title = A.META.away;
      return;
    }
    document.title = baseTitle;
    if (m && m.hiddenAt && now - m.hiddenAt >= A.META_MS.away && playing && metaSay('back', A.META.back, 700)) {
      S.peerT = now + 700;
      S.nudgeT = now + 700;
    }
    if (m) m.hiddenAt = 0;
  });
  // 판 도중 창을 닫으면 그만둔 것으로 기억
  globalThis.addEventListener('pagehide', markQuit);

  let versionTaps = 0;
  function tapVersion() { versionTaps += 1; if (versionTaps >= 5) { versionTaps = 0; toggleDebug(); } }

  globalThis.addEventListener('keydown', function (e) {
    if (e.target && /^(INPUT|TEXTAREA|BUTTON|SELECT)$/.test(e.target.tagName)) return;
    A.Audio.unlock();
    S.inputT = performance.now();
    if (e.key === '`') { toggleDebug(); return; }
    if (e.key === 'm' || e.key === 'M') { toggleSound(); return; }
    if (titleWake(S.inputT, false)) { e.preventDefault(); return; }
    if (S.screen === 'title') {
      const m = ['1', '2', '3', '4'].indexOf(e.key);
      if (m >= 0) press('menu' + m, MENU[m]);
      else if (e.key === 'Enter') press('menu0', MENU[0]);
      else if (e.key === 'r' || e.key === 'R') openStats();
      else if (e.key === 't' || e.key === 'T') openTrain();
      return;
    }
    // 수련: 방향키 기술 고르기, Enter·Space 익히기, Esc·Backspace 돌아가기
    if (S.screen === 'train') {
      const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (mv) { selectSkill(A.trainMove(S.trainSel, mv[0], mv[1])); e.preventDefault(); }
      else if (e.key === 'Enter' || e.key === ' ') { tryLearn(); e.preventDefault(); }
      else if (e.key === 'Escape') press('tback', closeTrain);
      else if (e.key === 'Backspace') { press('tback', closeTrain); e.preventDefault(); }
      return;
    }
    // 오늘의 카드: 1·2·3 고르기, Space·Enter는 고르기 전이면 가운데 카드·고른 뒤면 결과, Esc 결과
    if (S.screen === 'fortune') {
      const c = ['1', '2', '3'].indexOf(e.key);
      const open = S.fortune && S.fortune.pick === null;
      if (c >= 0) pickFortune(c);
      else if (e.key === ' ' || e.key === 'Enter') { if (open) pickFortune(1); else press('fbtn', closeFortune); e.preventDefault(); }
      else if (e.key === 'Escape') press('fbtn', closeFortune);
      return;
    }
    // Esc는 기본 동작을 막지 않음(브라우저 전체 화면 끝내기와 겹침)
    if (S.screen === 'stats') {
      if (e.key === 'Escape') press('back', closeStats);
      else if (e.key === 'Enter' || e.key === ' ' || e.key === 'Backspace') { press('back', closeStats); e.preventDefault(); }
      return;
    }
    if (S.screen === 'result') {
      if (e.key === 'c' || e.key === 'C') press('res0', RESULT[0]);
      else if (e.key === 'Enter') press('res1', RESULT[1]);
      else if (e.key === 'Escape') press('res2', RESULT[2]);
      return;
    }
    if (S.screen !== 'play') return;
    S.idleT = performance.now();
    // 밤의 사건 안내: Space·Enter·Esc로 닫음(Esc 기본 동작은 막지 않음)
    if (S.event && !S.pause) {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        if (performance.now() - S.event.t >= EVENT_MIN) press('event', closeEvent);
        if (e.key !== 'Escape') e.preventDefault();
      }
      return;
    }
    // 일시 정지: Esc·P·Space·Enter 계속, Q 나가기
    if (S.pause) {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === ' ' || e.key === 'Enter') { press('pause0', PAUSE[0]); if (e.key !== 'Escape') e.preventDefault(); }
      else if (e.key === 'q' || e.key === 'Q') press('pause2', PAUSE[2]);
      return;
    }
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { openPause(); return; }
    if (S.tut) {
      // 튜토리얼: Space·Enter는 '다음' 또는 지금 단계의 동작, D·S는 해당 동작
      if (e.key === ' ' || e.key === 'Enter') { tutInput(A.tutorStep(S).wait === 'stop' ? 'stop' : A.tutorStep(S).wait === 'draw' ? 'draw' : 'tap'); e.preventDefault(); return; }
      if (e.key === 'd' || e.key === 'D') { tutInput('draw'); return; }
      if (e.key === 's' || e.key === 'S' || e.key === 'Backspace') { tutInput('stop'); e.preventDefault(); return; }
    }
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'd' || e.key === 'D') { tryDraw(); e.preventDefault(); return; }
    if (e.key === 's' || e.key === 'S' || e.key === 'Backspace') { tryStop(); e.preventDefault(); return; }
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
      A.FX.clearParticles();
    }
    const s = o === 'port' ? sp : sl;
    // 입력 장치: 마우스면 키 안내, 터치이면서 작게(배율 1.5 미만) 보이면 플랫폼 전체 화면 안내
    const mq = function (q) { return !!(globalThis.matchMedia && matchMedia(q).matches); };
    S.fine = mq('(pointer: fine)');
    S.small = mq('(pointer: coarse)') && s < 1.5;
    // 화면이 15% 넘게 커지면(전체 화면 등) 손님이 알아챔(제4의 벽)
    if (A.SCALE && s > A.SCALE * 1.15 && S.screen === 'play') metaSay('resize', A.META.resize, 500);
    A.SCALE = s;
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

  const PARAM_LABELS = {
    nights: '밤 수', candles: '촛불 수', kinds: '흉조 그림 종류', revPct: '역방향 확률(%)',
    demand0: '첫 밤 목표 빛', demandStep: '밤마다 요구 증가', candleBonus: '남은 촛불 점수', events: '밤의 사건 수'
  };

  function stats() {
    const log = store.get('log', []).filter(function (r) { return r.mode !== 'tutorial'; });
    const avg = function (arr, f) { return arr.length ? (arr.reduce(function (s, r) { return s + f(r); }, 0) / arr.length).toFixed(1) : '-'; };
    const surv = log.filter(function (r) { return r.outcome === 'survived'; }).length;
    return [
      '게임 수 ' + log.length + ' / 완주 ' + surv + ' (' + (log.length ? Math.round(surv * 100 / log.length) : 0) + '%)',
      '평균 점수 ' + avg(log, function (r) { return r.score; }),
      '게임당 실패한 밤 ' + avg(log, function (r) { return r.results.filter(function (x) { return x.s === 'bust'; }).length; }),
      '게임당 뒤집은 카드 ' + avg(log, function (r) { return r.draws; }),
      '평균 시간(초) ' + avg(log, function (r) { return r.ms / 1000; }),
      '오늘의 손님 ' + loadStats().played + '회 / ' + A.streakLine(loadStats(), today()),
      '수련 ' + A.badgeText(S.prog) + ' / 수련치 ' + S.prog.xp + ' / 기술 ' + (S.prog.skills.join(', ') || '없음')
    ].join('\n');
  }

  function renderDebug() {
    if (!dbg.classList.contains('on')) return;
    const p = S.params;
    const num = function (k) {
      return '<label>' + PARAM_LABELS[k] + ' <input type="number" data-k="' + k + '" min="' + A.LIMITS[k][0] + '" max="' + A.LIMITS[k][1] + '" value="' + p[k] + '"></label>';
    };
    dbg.innerHTML = '<h2>조정 패널 (` 키)</h2>' +
      Object.keys(A.DEFAULTS).map(num).join('') +
      '<label>다음 카드 표시 <input type="checkbox" data-d="showNext"' + (S.debug.showNext ? ' checked' : '') + '></label>' +
      '<button data-a="apply">적용 후 새 연습</button>' +
      '<button data-a="defaults">기본값으로</button>' +
      '<button data-a="resetDaily">오늘의 손님 기록 지우기</button>' +
      '<button data-a="resetTutorial">튜토리얼 다시 보기</button>' +
      '<button data-a="xp200">수련치 +200</button>' +
      '<button data-a="resetProg">수련 초기화</button>' +
      '<button data-a="export">기록 내보내기(복사)</button>' +
      '<button data-a="clearLog">기록 전부 지우기</button>' +
      '<pre>' + stats() + '</pre>';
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
    if (a === 'resetTutorial') store.del('seenTutorial');
    if (a === 'xp200') { S.prog = A.gainXp(S.prog, 200).prog; store.set('prog', S.prog); }
    if (a === 'resetProg') { S.prog = A.normProg(null); store.del('prog'); }
    if (a === 'export') {
      const text = JSON.stringify(store.get('log', []), null, 1);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { S.toast = { text: '기록을 복사했습니다', until: performance.now() + 1500 }; }, function () { showBox(text); });
      else showBox(text);
    }
    if (a === 'clearLog') { store.del('log'); store.del('stats'); S.stats = null; }
    renderDebug();
  });

  // ---------- 그리기 반복 ----------
  // 음악 긴장 단계: 흉조 수(0~2), 마지막 밤은 최소 1
  function tension(run) {
    if (!run || !run.n) return 0;
    let lv = Math.min(2, run.n.omen + (A.danger(run) ? 1 : 0));
    if ((run.night === run.p.nights - 1 && !run.tutorial) || run.n.event) lv = Math.max(1, lv);
    return Math.min(2, lv);
  }

  // 문 두드림: 위험한 상태에서 KNOCK_MS 넘게 머뭇거리면 세 번 두드리는 소리 + 손님 재촉(밤마다 한 번)
  function stepKnock(now) {
    const run = S.run;
    if (S.screen !== 'play' || !run || run.tutorial || S.pause || S.anim || S.banner || S.event || fearOn(now)) return;
    const n = run.n;
    // 멈추기 버튼 위에서 망설이면 두 배 빨리 두드림
    const wait = S.hot === 'stop' ? KNOCK_MS / 2 : KNOCK_MS;
    if (n.status !== 'draw' || n.knock || !A.danger(run) || now - S.idleT < wait) return;
    n.knock = true;
    S.knockT = now;
    sfx('knock3');
    say(A.SAY.knock, true);
  }

  function frame(now) {
    stepAnim(now);
    stepTally(now);
    stepKnock(now);
    stepMeta(now);
    stepTitle(now);
    if (S.scare && now - S.scare.t >= A.SCARE_MS) S.scare = null;
    if (S.dark && now >= S.dark.t1 + 200) S.dark = null;
    if (S.pauseWant && !S.anim && !fearOn(now)) { S.pauseWant = false; openPause(); }
    if (S.screen === 'play' && S.run) A.Music.setLevel(tension(S.run));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (S.screen === 'title') A.drawTitle(ctx, S, now);
    else if (S.screen === 'play') A.drawPlay(ctx, S, now);
    else if (S.screen === 'result') A.drawResult(ctx, S, now);
    else if (S.screen === 'stats') A.drawStats(ctx, S, now);
    else if (S.screen === 'fortune') A.drawFortune(ctx, S, now);
    else if (S.screen === 'train') A.drawTrain(ctx, S, now);
    A.FX.drawParticles(ctx, now);
    A.drawFear(ctx, S, now);
    A.drawToast(ctx, S, now);
    requestAnimationFrame(frame);
  }

  cssArt();
  resize();
  Promise.all([A.loadFonts(), A.loadArt()]).then(function () {
    refreshDaily();
    const q = new URLSearchParams(location.search);
    if (q.get('seed')) { store.set('seenTutorial', true); begin('practice', q.get('seed').slice(0, 12)); } else go('title');
    if (location.hash === '#debug') toggleDebug();
    requestAnimationFrame(frame);
    // 다른 사이트 iframe 안에서는 첫 누름 때 포커스(사용자 동작 없는 포커스는 브라우저가 막음)
    if (globalThis.top === globalThis) canvas.focus();
  });
})(globalThis.A22);
