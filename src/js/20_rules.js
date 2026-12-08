// 규칙 엔진: 운명 뽑기(한 장 더 / 멈추기)
// 한 판 = 밤 n번. 밤마다 손님이 원하는 빛을 채우면 멈출 수 있고, 더 뒤집으면 넘친 빛이 2배 점수
// 역방향은 흉조 하나(그림 kinds종 중 하나). 같은 그림이 두 번 나오면 손님이 자리를 빼앗고 촛불 하나가 꺼짐(점수는 원하는 빛의 절반)
// 덱 순서·방향·운 결과는 씨앗으로 미리 정해짐(같은 날 오늘의 손님은 모두 같은 덱). 화면·저장소에 의존하지 않음
(function (A) {
  'use strict';

  // kinds: 흉조 그림 종류 수(그림은 10_data.js A.OMENS). candleBonus: 판이 끝났을 때 남은 촛불 하나당 점수
  // events: 한 판의 밤의 사건 수(첫 밤·마지막 밤 제외한 밤에 배정)
  A.DEFAULTS = { nights: 7, candles: 3, kinds: 3, revPct: 18, demand0: 4, demandStep: 1, candleBonus: 10, events: 2 };
  A.LIMITS = { nights: [1, 10], candles: [1, 6], kinds: [2, 3], revPct: [5, 45], demand0: [2, 12], demandStep: [0, 3], candleBonus: [0, 30], events: [0, 2] };
  A.XXII = 22;
  A.XXII_REV = 0.35; // 스물세 번째 패가 역방향일 확률

  A.clampParams = function (p) {
    const out = {};
    Object.keys(A.DEFAULTS).forEach(function (k) {
      const raw = p ? p[k] : undefined;
      const v = raw === null || raw === undefined || raw === '' ? NaN : Math.round(Number(raw));
      const lim = A.LIMITS[k];
      out[k] = Number.isFinite(v) ? Math.min(lim[1], Math.max(lim[0], v)) : A.DEFAULTS[k];
    });
    return out;
  };

  A.demandOf = function (p, i) { return p.demand0 + p.demandStep * i; };

  // 밤 i의 덱: 0~21 섞기(마지막 밤은 XXII 추가) → 카드마다 방향·운(alt)·흉조 그림(kind) 결정
  A.makeDeck = function (seedStr, i, p) {
    const rnd = A.rng(A.hashSeed(seedStr + ':night' + i));
    const ids = [];
    for (let k = 0; k < 22; k++) ids.push(k);
    if (i === p.nights - 1) ids.push(A.XXII);
    return A.shuffle(ids, rnd).map(function (id) {
      const rev = rnd() < (id === A.XXII ? A.XXII_REV : p.revPct / 100);
      return { id: id, rev: rev, alt: rnd() < 0.5, kind: Math.floor(rnd() * p.kinds) };
    });
  };

  // 손님 순서: 앞 밤들은 6명을 섞어 차례로, 마지막 밤은 두건 쓴 손님(-1)
  A.guestOrder = function (seedStr, p) {
    const order = A.shuffle([0, 1, 2, 3, 4, 5], A.rng(A.hashSeed(seedStr + ':guests')));
    const out = [];
    for (let i = 0; i < p.nights; i++) out.push(i === p.nights - 1 ? -1 : order[i % order.length]);
    return out;
  };

  // 밤의 사건: crow(까마귀 우는 밤: 까마귀 흉조가 켜진 채 시작, 넘친 빛 3배) / flicker(촛불이 흔들리는 밤: 성공 점수 2배, 실패 0점)
  // whisper(속삭이는 밤: 다음 카드 방향을 속삭임, 세 번에 한 번 거짓) / veil(말이 없는 밤: 원하는 빛을 숨김, 멈추면 공개)
  // prophecy(예언하는 밤: 손님이 지난밤 습관으로 멈출 장 수를 맞힘, 그 장에서 멈추면 점수 절반)
  // 첫 밤·마지막 밤을 뺀 밤 중에서 씨앗으로 고름(같은 날 오늘의 손님은 모두 같은 밤에 같은 사건)
  A.EVENT_KINDS = ['crow', 'flicker', 'whisper', 'veil', 'prophecy'];
  A.WHISPER_EVERY = 3; // 속삭임은 세 장에 한 번 거짓말
  A.CROW_OMEN = 0; // 까마귀(A.OMENS[0])
  A.nightEvents = function (seedStr, p) {
    const out = [];
    for (let i = 0; i < p.nights; i++) out.push(null);
    const idx = [];
    for (let i = 1; i < p.nights - 1; i++) idx.push(i);
    const rnd = A.rng(A.hashSeed(seedStr + ':events'));
    const nights = A.shuffle(idx, rnd);
    const kinds = A.shuffle(A.EVENT_KINDS, rnd);
    for (let k = 0; k < Math.min(p.events || 0, nights.length); k++) out[nights[k]] = kinds[k % kinds.length];
    return out;
  };

  // 정전(깜짝 연출) 위치: 사건이 없는 밤 하나(세 번째 밤부터, 마지막 밤 제외)의 2~4번째 뒤집기. 규칙에는 영향 없음
  A.darkSpot = function (seedStr, p, events) {
    const rnd = A.rng(A.hashSeed(seedStr + ':dark'));
    const idx = [];
    for (let i = 2; i < p.nights - 1; i++) if (!events || !events[i]) idx.push(i);
    if (!idx.length) return null;
    return { night: idx[Math.floor(rnd() * idx.length)], draw: 2 + Math.floor(rnd() * 3) };
  };

  // skills: 판을 시작할 때 익힌 기술(점술가 수련). 판 중에 새로 익힌 기술은 다음 판부터
  A.newRun = function (seedStr, p, skills) {
    const run = { seedStr: seedStr, p: p, night: -1, candles: p.candles, score: 0, bonus: 0, results: [], guests: A.guestOrder(seedStr, p), n: null, status: 'play', xxii: null, draws: 0 };
    run.sk = (skills || []).filter(function (id) { return !!A.skill(id); });
    run.used = {};
    run.fired = [];
    run.events = A.nightEvents(seedStr, p);
    run.dark = A.darkSpot(seedStr, p, run.events);
    A.startNight(run);
    return run;
  };

  // 튜토리얼 판: 밤 1번, 손님 요구 4, 정해 둔 카드 6장 뒤에 일반 덱
  A.tutorialRun = function () {
    const p = A.clampParams({ nights: 1, candles: 1, kinds: 3, revPct: 22, demand0: 4, demandStep: 0, events: 0 });
    const run = A.newRun('tutorial', p);
    run.tutorial = true;
    run.guests = [-2];
    run.dark = null;
    const head = A.TUTOR_DECK.map(function (c) { return { id: c.id, rev: c.rev, alt: false, kind: c.kind || 0 }; });
    const used = head.map(function (c) { return c.id; });
    run.n.deck = head.concat(run.n.deck.filter(function (c) { return used.indexOf(c.id) < 0 && c.id !== A.XXII; }));
    return run;
  };

  A.startNight = function (run) {
    run.night += 1;
    run.n = {
      idx: run.night, demand: A.demandOf(run.p, run.night), deck: A.makeDeck(run.seedStr, run.night, run.p), pos: 0,
      // omens: 켜진 흉조 그림(나온 순서), omen: 그 개수, dup: 두 번째로 나와 실패를 부른 그림
      table: [], light: 0, omens: [], omen: 0, dup: null, mult: 1, nextUp: false, peek: null, met: false, pushed: 0,
      status: 'draw', score: 0, reason: null, event: (run.events && run.events[run.night]) || null, warn: null, glimpsed: false
    };
    const n = run.n;
    if (n.event === 'crow' && !has(run, 'shoo')) { n.omens = [A.CROW_OMEN]; n.omen = 1; }
    // 속삭임: 거짓말 자리를 미리 정함(같은 씨앗이면 같은 거짓말). 세 장마다 꼭 한 번(거짓말이 몰리지 않게)
    if (n.event === 'whisper') {
      const rnd = A.rng(A.hashSeed(run.seedStr + ':whisper:' + run.night));
      n.lies = n.deck.map(function () { return false; });
      for (let b = 0; b < n.lies.length; b += A.WHISPER_EVERY) {
        const k = b + Math.floor(rnd() * A.WHISPER_EVERY);
        if (k < n.lies.length) n.lies[k] = true;
      }
    }
    // 말이 없는 밤: 원하는 빛은 평소 값 -1 ~ +2 중 하나(최소 2). 화면에는 범위만
    if (n.event === 'veil') {
      const base = n.demand;
      const lo = Math.max(2, base - 1);
      const hi = base + 2;
      const rnd = A.rng(A.hashSeed(run.seedStr + ':veil:' + run.night));
      n.veil = { lo: lo, hi: hi };
      n.demand = lo + Math.floor(rnd() * (hi - lo + 1));
    }
    // 예언: 지난밤 멈춘 장 수(성공한 밤 중 가장 최근). 없으면 원하는 빛으로 어림
    if (n.event === 'prophecy') n.foretell = A.foretell(run);
  };

  A.foretell = function (run) {
    const wins = (run.results || []).filter(function (r) { return r.s === 'win' && r.cards > 0; });
    return wins.length ? Math.max(2, wins[wins.length - 1].cards) : Math.max(2, Math.ceil(run.n.demand / 2) + 1);
  };
  // 멈추기·채움 기준 빛: 말이 없는 밤은 범위의 가장 작은 값(진짜 값은 멈춘 뒤 공개)
  A.goal = function (n) { return n.veil ? n.veil.lo : n.demand; };
  // 속삭임: 다음 카드 방향(정방향 up / 역방향 rev). 세 번에 한 번은 반대로 말함. 속삭이는 밤이 아니면 null
  A.whisperOf = function (run) {
    const n = run.n;
    if (n.event !== 'whisper' || n.status !== 'draw' || !n.lies) return null;
    const c = n.deck[n.pos];
    if (!c) return null;
    const truth = c.rev && !n.nextUp ? 'rev' : 'up';
    return n.lies[n.pos] ? (truth === 'up' ? 'rev' : 'up') : truth;
  };
  // 예언대로 멈추는지(예언하는 밤에 지금 멈추면 점수 절반)
  A.foretold = function (n) { return n.event === 'prophecy' && n.foretell === n.pos; };

  A.guestOf = function (run, i) {
    const g = run.guests[i === undefined ? run.night : i];
    if (g === -1) return A.FINAL_GUEST;
    if (g === -2) return A.TUTOR_GUEST;
    return A.GUESTS[g];
  };

  // 지금 셈하는 빛(심판·XXII 배수 포함)
  A.effLight = function (n) { return n.light * n.mult; };
  A.canStop = function (run) { return run.status === 'play' && run.n.status === 'draw' && A.effLight(run.n) >= A.goal(run.n); };
  A.canDraw = function (run) { return run.status === 'play' && run.n.status === 'draw'; };
  // 넘친 빛 배수(까마귀 우는 밤 3배), 밤 점수 배수(촛불이 흔들리는 밤 2배)
  A.overK = function (n) { return n.event === 'crow' ? 3 : 2; };
  A.nightK = function (n) { return n.event === 'flicker' ? 2 : 1; };
  // 예언대로 멈춘 밤(n.half)은 절반(내림)
  A.nightScore = function (n) {
    const L = A.effLight(n);
    const s = (n.demand + A.overK(n) * Math.max(0, L - n.demand)) * A.nightK(n);
    return n.half ? Math.floor(s / 2) : s;
  };

  function succeed(run) {
    const n = run.n;
    n.status = 'win';
    n.score = A.nightScore(n);
    run.score += n.score;
    run.results.push({ s: 'win', score: n.score, big: A.effLight(n) >= n.demand + 4, cards: n.pos, pushed: n.pushed });
  }

  // 실패한 밤 점수: 원하는 빛의 절반(내림). XXII 역방향·촛불이 흔들리는 밤은 0점
  A.bustScore = function (n, reason) { return reason === 'xxii' || n.event === 'flicker' ? 0 : Math.floor(n.demand / 2); };

  // 기술 보유·발동 기록. fired: 이번 동작(뒤집기·멈추기·다음 밤)에서 발동한 기술(화면 안내용)
  function has(run, id) { return !!run.sk && run.sk.indexOf(id) >= 0; }
  function ready(run, id, times) { return has(run, id) && ((run.used && run.used[id]) || 0) < (times || 1); }
  function fire(run, id) {
    run.used = run.used || {};
    run.fired = run.fired || [];
    run.used[id] = (run.used[id] || 0) + 1;
    run.fired.push(id);
  }
  A.hasSkill = has;

  function bust(run, reason) {
    const n = run.n;
    n.status = 'bust';
    n.reason = reason;
    n.score = A.bustScore(n, reason);
    run.score += n.score;
    // 촛농 받침: 한 판에 한 번, 실패해도 촛불이 꺼지지 않음(XXII 역방향 제외)
    if (reason !== 'xxii' && ready(run, 'wax')) { fire(run, 'wax'); n.kept = true; }
    else run.candles = reason === 'xxii' ? 0 : run.candles - 1;
    run.results.push({ s: 'bust', reason: reason, score: n.score, cards: n.pos, pushed: n.pushed });
  }

  // 흉조 그림 하나 추가. 이미 켜진 그림이면 실패하고 true
  function clearOmen(n, kind) {
    n.omens = n.omens.filter(function (k) { return k !== kind; });
    n.omen = n.omens.length;
    n.table.forEach(function (t) { if (t.ok === kind) t.ok = null; });
  }
  function addOmen(run, kind) {
    const n = run.n;
    if (n.omens.indexOf(kind) >= 0) {
      // 액막이 부적: 한 판에 한 번, 같은 흉조가 겹쳐도 밤이 이어짐(켜진 흉조는 그대로)
      if (ready(run, 'ward')) { fire(run, 'ward'); n.warded = kind; return false; }
      n.dup = kind; bust(run, 'omen'); return true;
    }
    n.omens.push(kind);
    n.omen = n.omens.length;
    // 소금 한 줌: 한 판에 한 번, 흉조가 위험 수(그림 종류 - 1)에 이르면 먼저 켜진 흉조를 끔
    if (n.omens.length >= Math.max(1, run.p.kinds - 1) && ready(run, 'salt')) { const k = n.omens[0]; fire(run, 'salt'); clearOmen(n, k); n.salted = k; }
    return false;
  }

  // 지금 켜진 흉조 수가 그림 종류 - 1 이상이면 위험(화면 경고·음악 긴장)
  A.danger = function (run) { return run.n.omen >= run.p.kinds - 1; };

  // 한 장 뒤집기. 반환: 일어난 일(화면 연출·소리용)
  A.drawCard = function (run) {
    if (!A.canDraw(run)) throw new Error('뒤집을 수 없는 상태');
    const n = run.n;
    run.fired = [];
    n.warn = null;
    if (n.pos >= n.deck.length) { bust(run, 'empty'); return { kind: 'empty', end: 'bust', skills: run.fired }; }
    if (n.met) n.pushed += 1;
    const c = n.deck[n.pos++];
    run.draws += 1;
    const rev = c.rev && !n.nextUp;
    n.nextUp = false;
    n.peek = null;
    const C = A.card(c.id);
    // e.ok: 이 카드가 켠 흉조 그림(없으면 null). ev.omen: 이번 장에서 켜지거나 겹친 그림
    // 운명 읽기: 정방향 수레바퀴는 언제나 좋은 쪽(빛 4)
    const fate = !rev && !c.alt && C.k === 'wheel' && has(run, 'fate');
    const e = { id: c.id, rev: rev, v: 0, hidden: false, gone: false, alt: c.alt || fate, kind: c.kind, ok: null, fate: fate };
    const ev = { id: c.id, rev: rev, kind: rev ? 'rev' : C.k, dl: 0, dom: 0, end: null, gone: [], omen: null };
    const omen = function () { e.ok = c.kind; ev.omen = c.kind; return addOmen(run, c.kind); };
    const L0 = A.effLight(n);
    const O0 = n.omen;
    n.table.push(e);
    if (c.id === A.XXII) {
      run.xxii = rev ? 'rev' : 'up';
      if (rev) bust(run, 'xxii');
      else { n.mult *= 2; succeed(run); }
    } else if (rev) {
      omen();
    } else {
      switch (C.k) {
        case 'L': e.v = C.v; n.light += C.v; break;
        case 'fool': e.v = C.v; n.light += C.v; n.nextUp = true; break;
        case 'peek': {
          e.v = C.v; n.light += C.v;
          const nx = n.deck[n.pos];
          n.peek = nx ? (nx.rev ? 'rev' : 'up') : null;
          break;
        }
        case 'hermit': // 마지막으로 켜진 흉조 하나를 끔
          e.v = C.v; n.light += C.v;
          if (n.omens.length) { const k = n.omens.pop(); n.omen = n.omens.length; n.table.forEach(function (t) { if (t.ok === k) t.ok = null; }); ev.cleared = k; }
          break;
        case 'wheel':
          if (e.alt) { e.v = 4; n.light += 4; ev.kind = 'wheelUp'; if (fate) fire(run, 'fate'); }
          else { ev.kind = 'wheelDown'; omen(); }
          break;
        case 'death':
          n.table.forEach(function (t, i) { if (t !== e && !t.gone) { t.gone = true; ev.gone.push(i); } });
          n.light = 0; n.omens = []; n.omen = 0; n.mult = 1; n.met = false;
          n.table.forEach(function (t) { t.ok = null; });
          break;
        case 'devil': e.v = C.v; n.light += C.v; omen(); break;
        case 'tower': {
          let best = -1;
          n.table.forEach(function (t, i) { if (!t.gone && !t.hidden && t.v > 0 && (best < 0 || t.v > n.table[best].v)) best = i; });
          if (best >= 0) {
            n.table[best].gone = true; n.light -= n.table[best].v; ev.gone.push(best); ev.kind = 'towerHit';
            if (A.effLight(n) < A.goal(n)) n.met = false; // 다시 채우면 '채움' 알림이 다시 나옴
          }
          else ev.kind = 'towerMiss';
          break;
        }
        case 'moon': e.hidden = true; break;
        case 'judge': n.mult = Math.max(n.mult, 2); break;
        case 'world':
          e.v = C.v; n.light += C.v;
          n.table.forEach(function (t) { if (t.hidden) { t.hidden = false; t.gone = true; } });
          succeed(run);
          break;
      }
    }
    if (n.status === 'draw' && !n.met && A.effLight(n) >= A.goal(n)) {
      n.met = true; ev.met = true;
      // 별빛 엿보기: 한 판에 세 번, 밤에 처음 빛을 채우면 다음 카드 방향이 보임(여사제가 이미 보여 준 경우 제외)
      if (!n.glimpsed && !n.peek && ready(run, 'glimpse', 3)) {
        n.glimpsed = true;
        const nx = n.deck[n.pos];
        if (nx) { n.peek = nx.rev && !n.nextUp ? 'rev' : 'up'; fire(run, 'glimpse'); }
      }
    }
    // 불길한 예감: 멈출 수 있을 때 다음 카드가 실패를 부르면 미리 알림(판 사본으로 한 장 뒤집어 봄)
    if (!run.sim && n.status === 'draw' && A.canStop(run) && has(run, 'dread') && A.nextBusts(run)) { fire(run, 'dread'); n.warn = n.pos; }
    if (n.salted !== undefined && run.fired.indexOf('salt') >= 0) ev.cleared = n.salted;
    if (run.fired.indexOf('ward') >= 0) ev.warded = n.warded;
    ev.dl = A.effLight(n) - L0;
    ev.dom = n.omen - O0;
    ev.end = n.status === 'draw' ? null : n.status;
    ev.skills = run.fired;
    return ev;
  };

  // 다음 한 장이 이번 밤을 실패로 끝내는지(판 사본에서 확인, 원본은 그대로)
  A.nextBusts = function (run) {
    const copy = JSON.parse(JSON.stringify(run));
    copy.sim = true;
    return A.drawCard(copy).end === 'bust';
  };

  // 멈추기: 달(뒷면)을 차례로 공개한 뒤 성공·실패 판정
  A.stopNight = function (run) {
    if (!A.canStop(run)) throw new Error('아직 멈출 수 없음');
    const n = run.n;
    run.fired = [];
    const reveals = [];
    let last = null; // 마지막으로 켜진 흉조 그림(화면 깜박임용)
    for (let i = 0; i < n.table.length; i++) {
      const t = n.table[i];
      if (!t.hidden || t.gone) continue;
      t.hidden = false;
      if (t.alt) { t.v = 4; n.light += 4; reveals.push({ i: i, good: true }); }
      else {
        t.bad = true;
        reveals.push({ i: i, good: false, omen: t.kind });
        t.ok = t.kind;
        last = t.kind;
        if (addOmen(run, t.kind)) return { reveals: reveals, end: 'bust', omen: last, skills: run.fired };
      }
    }
    // 말이 없는 밤: 멈춘 뒤 원하는 빛 공개. 모자라면 실패(short)
    if (A.effLight(n) < n.demand) { bust(run, n.veil ? 'short' : 'moon'); return { reveals: reveals, end: 'bust', omen: last, skills: run.fired }; }
    // 예언하는 밤: 손님이 말한 장 수에서 멈추면 점수 절반
    if (A.foretold(n)) n.half = true;
    succeed(run);
    return { reveals: reveals, end: 'win', omen: last, skills: run.fired };
  };

  // 밤이 끝난 뒤 다음 밤으로. 촛불이 없거나 마지막 밤이면 판 종료
  A.nextNight = function (run) {
    if (run.n.status === 'draw') throw new Error('밤이 끝나지 않음');
    run.fired = [];
    if (run.candles <= 0 || run.night >= run.p.nights - 1) {
      run.status = 'done';
      // 남은 불씨: 남은 촛불 하나당 3점 더
      run.bonus = run.tutorial ? 0 : run.candles * (run.p.candleBonus + (has(run, 'ember') ? A.EMBER_BONUS : 0));
      run.score += run.bonus;
      return false;
    }
    // 새 심지: 마지막 손님 전에 꺼진 촛불 하나를 다시 켬(한 판에 한 번)
    if (run.night + 1 === run.p.nights - 1 && run.candles < run.p.candles && ready(run, 'wick')) { run.candles += 1; fire(run, 'wick'); }
    A.startNight(run);
    return true;
  };

  // ---------- 점술가 수련(직업·기술 나무) ----------
  // 수련치: 판 점수(튜토리얼 제외). 레벨 L → L+1에 50×L 필요, 최대 10레벨(누적 2,250). 레벨이 오를 때마다 기술 점수 1
  A.EMBER_BONUS = 3;
  A.MAX_LV = 10;
  A.XP_STEP = 50;
  A.levelOf = function (xp) {
    let lv = 1;
    let left = Math.max(0, Math.floor(xp || 0));
    while (lv < A.MAX_LV && left >= A.XP_STEP * lv) { left -= A.XP_STEP * lv; lv += 1; }
    return { lv: lv, cur: lv < A.MAX_LV ? left : 0, need: lv < A.MAX_LV ? A.XP_STEP * lv : 0 };
  };
  A.runXp = function (run) { return run.tutorial ? 0 : Math.max(0, run.score); };

  // 저장된 수련 기록 정리: 모르는 기술·앞 단계 없는 기술·레벨보다 많은 기술은 버림
  A.normProg = function (raw) {
    const xp = raw && Number.isFinite(Number(raw.xp)) ? Math.max(0, Math.floor(Number(raw.xp))) : 0;
    const cap = A.levelOf(xp).lv - 1;
    const out = { v: 1, xp: xp, skills: [] };
    ((raw && Array.isArray(raw.skills)) ? raw.skills : []).forEach(function (id) {
      if (out.skills.length < cap && A.canLearnSkill(out, id, true)) out.skills.push(id);
    });
    return out;
  };
  A.skillPoints = function (prog) { return A.levelOf(prog.xp).lv - 1 - prog.skills.length; };
  // 익힐 수 있는지: 점수 1 이상(free면 점수 무시), 아직 안 익힘, 같은 갈래 앞 단계를 익힘
  A.canLearnSkill = function (prog, id, free) {
    const s = A.skill(id);
    if (!s || prog.skills.indexOf(id) >= 0) return false;
    if (!free && A.skillPoints(prog) < 1) return false;
    if (s.tier === 1) return true;
    return A.SKILLS.some(function (q) { return q.br === s.br && q.tier === s.tier - 1 && prog.skills.indexOf(q.id) >= 0; });
  };
  A.learnSkill = function (prog, id) {
    if (!A.canLearnSkill(prog, id)) return prog;
    return { v: 1, xp: prog.xp, skills: prog.skills.concat([id]) };
  };
  // 직업: 가장 많이 익힌 갈래(같으면 나중에 익힌 기술의 갈래). 하나도 없으면 수련생, 9개 모두면 대점술사
  A.jobOf = function (skills) {
    if (!skills.length) return A.JOB_NONE;
    if (skills.length >= A.SKILLS.length) return A.JOB_ALL;
    const cnt = A.BRANCHES.map(function () { return 0; });
    const last = A.BRANCHES.map(function () { return -1; });
    skills.forEach(function (id, i) { const s = A.skill(id); if (s) { cnt[s.br] += 1; last[s.br] = i; } });
    let best = 0;
    for (let i = 1; i < cnt.length; i++) if (cnt[i] > cnt[best] || (cnt[i] === cnt[best] && last[i] > last[best])) best = i;
    return A.BRANCHES[best].job;
  };
  // 수련치를 더한 결과: 새 기록, 오른 레벨 수
  A.gainXp = function (prog, xp) {
    const before = A.levelOf(prog.xp).lv;
    const next = { v: 1, xp: prog.xp + Math.max(0, Math.floor(xp)), skills: prog.skills.slice() };
    return { prog: next, up: A.levelOf(next.xp).lv - before };
  };

  // 판 결과 분류: survived(끝까지 버팀) / fell(촛불 소진) / swallowed(XXII 역방향)
  A.outcome = function (run) {
    if (run.xxii === 'rev') return 'swallowed';
    return run.candles > 0 ? 'survived' : 'fell';
  };

  A.SYM = { win: '●', big: '◆', bust: '×', none: '·' };
  A.resultSym = function (r) { return !r ? A.SYM.none : r.s === 'bust' ? A.SYM.bust : r.big ? A.SYM.big : A.SYM.win; };

  // 오늘의 카드 후보 3장: 날짜·점수·뒤집은 장 수로 정함(덱과 무관하므로 공유해도 카드 순서가 드러나지 않음)
  A.fortuneOptions = function (date, run) {
    const ids = A.CARDS.map(function (c) { return c.id; });
    return A.shuffle(ids, A.rng(A.hashSeed('fortune:' + date + ':' + run.score + ':' + run.draws))).slice(0, 3);
  };
  A.fortuneLine = function (id) { return A.card(id).name + ' · ' + A.FORTUNES[id]; };

  // 공유문: 밤별 결과 기호, 점수, 칭호(카드 순서는 드러나지 않음). card: 오늘의 카드(고른 경우)
  A.shareText = function (run, label, card) {
    const marks = [];
    for (let i = 0; i < run.p.nights; i++) marks.push(A.resultSym(run.results[i]));
    const lines = [
      'ARCANUM XXII · ' + label,
      A.rankOf(run.score) + ' · ' + A.T.score + ' ' + run.score + ' · ' + A.T.candle + ' ' + run.candles + '/' + run.p.candles,
      marks.join('')
    ];
    if (run.xxii) lines.push(A.T.xxiiLine + ': ' + (run.xxii === 'up' ? A.T.upright : A.T.reversed));
    if (run.who) lines.push(run.who); // 기술을 익힌 판: 직업·레벨(점수 비교 참고)
    if (card !== null && card !== undefined && A.card(card)) lines.push(A.T.fortuneTitle + ': ' + A.fortuneLine(card));
    if (A.GAME_URL) lines.push(A.GAME_URL);
    return lines.join('\n');
  };
})(globalThis.A22);
