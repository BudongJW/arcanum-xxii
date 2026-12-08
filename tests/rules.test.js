// 규칙 엔진·화면 배치 단위 시험. 실행: node tests/rules.test.js (먼저 python tools/build.py 로 gen/*.js 생성)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const ctx = vm.createContext({ console: console, Math: Math, Date: Date });
ctx.globalThis = ctx;
['gen/font_atlas.js', 'gen/art_atlas.js', 'src/js/00_core.js', 'src/js/10_data.js', 'src/js/20_rules.js', 'src/js/25_stats.js', 'src/js/27_meta.js', 'src/js/30_font.js', 'src/js/40_audio.js', 'src/js/42_music.js', 'src/js/45_fx.js', 'src/js/50_view.js']
  .forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); });
const A = ctx.A22;

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass += 1; console.log('  통과  ' + name); } catch (e) { fail += 1; console.log('  실패  ' + name + '\n        ' + e.message); }
}
const eq = function (a, b, m) { assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b === undefined ? null : b)), m); };
const P = A.clampParams(A.DEFAULTS);

// 정해 둔 카드 순서로 밤 하나를 시작(덱 앞부분 교체). cards: [id, rev?, alt?, 흉조 그림(기본 0)]
function rigged(cards, p) {
  const run = A.newRun('rig', p || P);
  run.n.deck = cards.map(function (c) { return { id: c[0], rev: !!c[1], alt: !!c[2], kind: c[3] || 0 }; });
  return run;
}
function draws(run, k) { const out = []; for (let i = 0; i < k; i++) out.push(A.drawCard(run)); return out; }

console.log('ARCANUM XXII 규칙 시험');

// ---------- 덱·씨앗 ----------
test('같은 씨앗·같은 밤은 같은 덱, 날짜가 다르면 다른 덱', function () {
  eq(A.makeDeck('daily:2026-12-07', 0, P), JSON.parse(JSON.stringify(A.makeDeck('daily:2026-12-07', 0, P))));
  assert.notStrictEqual(JSON.stringify(A.makeDeck('daily:2026-12-07', 0, P)), JSON.stringify(A.makeDeck('daily:2026-12-08', 0, P)));
  assert.notStrictEqual(JSON.stringify(A.makeDeck('daily:2026-12-07', 0, P)), JSON.stringify(A.makeDeck('daily:2026-12-07', 1, P)));
});

test('덱 구성: 0~21 한 장씩, 마지막 밤만 XXII 추가', function () {
  for (let i = 0; i < P.nights; i++) {
    const ids = A.makeDeck('s', i, P).map(function (c) { return c.id; }).sort(function (a, b) { return a - b; });
    const want = [];
    for (let k = 0; k < 22; k++) want.push(k);
    if (i === P.nights - 1) want.push(22);
    eq(ids, want, '밤 ' + i);
  }
});

test('역방향 비율이 설정값 근처(18% ± 2%)', function () {
  let rev = 0;
  let all = 0;
  for (let s = 0; s < 400; s++) {
    A.makeDeck('r' + s, 0, P).forEach(function (c) { all += 1; if (c.rev) rev += 1; });
  }
  const pct = rev * 100 / all;
  assert.ok(pct > P.revPct - 2 && pct < P.revPct + 2, pct.toFixed(1));
});

test('흉조 그림: 카드마다 0~kinds-1 중 하나, 종류별로 고르게', function () {
  const cnt = [0, 0, 0];
  let all = 0;
  for (let s = 0; s < 400; s++) {
    A.makeDeck('k' + s, 0, P).forEach(function (c) { all += 1; cnt[c.kind] += 1; });
  }
  assert.strictEqual(cnt.reduce(function (a, b) { return a + b; }, 0), all);
  cnt.forEach(function (k, i) { assert.ok(Math.abs(k / all - 1 / 3) < 0.03, '그림 ' + i + ' ' + (k / all).toFixed(3)); });
  assert.strictEqual(A.OMENS.length, A.LIMITS.kinds[1]);
  A.makeDeck('k2', 0, A.clampParams({ kinds: 2 })).forEach(function (c) { assert.ok(c.kind === 0 || c.kind === 1); });
});

test('손님 순서: 앞 6밤은 서로 다른 손님, 마지막 밤은 두건 쓴 손님', function () {
  for (let s = 0; s < 50; s++) {
    const g = A.guestOrder('g' + s, P);
    assert.strictEqual(g.length, 7);
    assert.strictEqual(new Set(g.slice(0, 6)).size, 6);
    assert.strictEqual(g[6], -1);
  }
  const run = A.newRun('g', P);
  run.night = 6;
  assert.strictEqual(A.guestOf(run).name, A.FINAL_GUEST.name);
});

// ---------- 카드 효과 ----------
test('정방향 빛, 역방향 흉조 그림, 같은 그림이 두 번째로 나오면 실패·촛불 감소', function () {
  const run = rigged([[1], [7, 1, 0, 0], [3, 1, 0, 1], [4, 1, 0, 0]]);
  const e = draws(run, 2);
  assert.strictEqual(run.n.light, 2);
  assert.strictEqual(e[0].dl, 2);
  assert.strictEqual(e[0].omen, null);
  assert.strictEqual(run.n.omen, 1);
  assert.strictEqual(e[1].dom, 1);
  assert.strictEqual(e[1].omen, 0);
  assert.strictEqual(run.n.table[1].ok, 0);
  const e2 = draws(run, 1); // 다른 그림: 켜지기만 함
  assert.strictEqual(e2[0].omen, 1);
  assert.strictEqual(run.n.status, 'draw');
  eq(run.n.omens, [0, 1]);
  assert.ok(A.danger(run));
  const e3 = draws(run, 1); // 까마귀(0) 두 번째
  assert.strictEqual(e3[0].omen, 0);
  assert.strictEqual(e3[0].end, 'bust');
  assert.strictEqual(run.n.dup, 0);
  assert.strictEqual(run.n.status, 'bust');
  assert.strictEqual(run.n.reason, 'omen');
  assert.strictEqual(run.candles, P.candles - 1);
  eq(run.results, [{ s: 'bust', reason: 'omen', score: Math.floor(P.demand0 / 2), cards: 4, pushed: 0 }]);
  assert.throws(function () { A.drawCard(run); });
});

// 실패한 밤 점수(목표 빛 절반)·밤 끝 계산식
test('실패한 밤: 목표 빛의 절반(내림), XXII 역방향은 0점', function () {
  const run = rigged([[1, 1, 0, 0], [3, 1, 0, 0]]);
  draws(run, 2);
  assert.strictEqual(run.n.status, 'bust');
  assert.strictEqual(run.n.score, Math.floor(run.n.demand / 2));
  assert.strictEqual(run.score, run.n.score);
  assert.strictEqual(A.bustScore({ demand: 5 }, 'omen'), 2);
  assert.strictEqual(A.bustScore({ demand: 10 }, 'empty'), 5);
  assert.strictEqual(A.bustScore({ demand: 10 }, 'xxii'), 0);
  const x = rigged([[22, 1]]);
  draws(x, 1);
  assert.strictEqual(x.n.reason, 'xxii');
  assert.strictEqual(x.n.score, 0);
  assert.strictEqual(x.score, 0);
});

test('밤 끝 계산식: 조각을 이으면 실제 점수 계산과 같음(성공·실패·XXII, 밤의 사건 포함)', function () {
  let wins = 0;
  let busts = 0;
  const seen = { crow: 0, flicker: 0, flickerBust: 0, half: 0, short: 0 };
  for (let i = 0; i < 300; i++) {
    const run = A.newRun('tally:' + i, P);
    let guard = 0;
    while (run.status === 'play' && guard++ < 400) {
      const n = run.n;
      if (n.status === 'draw') {
        if (A.canStop(run) && n.omen >= 1) A.stopNight(run); else A.drawCard(run);
        continue;
      }
      const t = A.bannerLines(run);
      const text = t.parts.join('');
      if (n.status === 'win' && n.event === 'flicker') {
        seen.flicker += 1;
        const m = /^\(목표 빛 (\d+) \+ 초과 빛 (\d+)×2\) ×2 = (\d+)$/.exec(text);
        assert.ok(m, text);
        assert.strictEqual((Number(m[1]) + 2 * Number(m[2])) * 2, Number(m[3]), text);
        assert.strictEqual(Number(m[3]), n.score, text);
      } else if (n.status === 'win' && n.half) {
        // 예언대로 멈춘 밤: (목표 빛 + 초과 빛×2) ÷2(내림)
        seen.half += 1;
        const m = /^\(목표 빛 (\d+) \+ 초과 빛 (\d+)×2\) ÷2 = (\d+)$/.exec(text);
        assert.ok(m, text);
        assert.strictEqual(Math.floor((Number(m[1]) + 2 * Number(m[2])) / 2), Number(m[3]), text);
        assert.strictEqual(Number(m[3]), n.score, text);
        assert.strictEqual(t.title, A.T.winForetold);
      } else if (n.status === 'win') {
        wins += 1;
        if (n.event === 'crow') seen.crow += 1;
        const m = /^목표 빛 (\d+) \+ 초과 빛 (\d+)×([23]) = (\d+)$/.exec(text);
        assert.ok(m, text);
        assert.strictEqual(Number(m[3]), n.event === 'crow' ? 3 : 2, text);
        assert.strictEqual(Number(m[1]) + Number(m[3]) * Number(m[2]), Number(m[4]), text);
        assert.strictEqual(Number(m[4]), n.score, text);
      } else if (n.reason === 'xxii') {
        assert.strictEqual(t.parts.length, 0);
      } else if (n.event === 'flicker') {
        seen.flickerBust += 1;
        assert.strictEqual(text, A.T.evFlicker + ' = 0');
        assert.strictEqual(n.score, 0);
      } else {
        busts += 1;
        if (n.reason === 'short') { seen.short += 1; assert.strictEqual(t.title, A.T.bustShort); }
        assert.strictEqual(text, '목표 빛 ' + n.demand + '의 절반 = ' + n.score);
      }
      A.nextNight(run);
    }
  }
  assert.ok(wins > 100 && busts > 20, wins + ' / ' + busts);
  assert.ok(seen.crow > 30 && seen.flicker > 30 && seen.flickerBust > 3 && seen.half > 3 && seen.short > 3, JSON.stringify(seen));
  // 조각 시각은 차례로 늘어남
  const b = { t: 1000 };
  assert.ok(A.tallyTime(b, 0) >= b.t && A.tallyTime(b, 1) > A.tallyTime(b, 0) && A.tallyTime(b, 2) > A.tallyTime(b, 1));
});

test('목표 빛을 채우면 멈출 수 있고, 점수 = 요구 + 초과 빛 × 2', function () {
  const run = rigged([[1], [3], [17], [19]]);
  assert.ok(!A.canStop(run));
  assert.throws(function () { A.stopNight(run); });
  const e = draws(run, 2); // 2 + 3 = 5 ≥ 4
  assert.ok(!e[0].met && e[1].met);
  assert.ok(A.canStop(run));
  draws(run, 1); // 8
  assert.strictEqual(run.n.pushed, 1);
  const r = A.stopNight(run);
  assert.strictEqual(r.end, 'win');
  assert.strictEqual(run.n.score, 4 + 2 * 4);
  assert.strictEqual(run.score, 12);
  assert.ok(run.results[0].big);
});

test('바보: 다음 카드는 역방향이어도 정방향', function () {
  const run = rigged([[0], [3, 1]]);
  const e = draws(run, 2);
  assert.ok(!e[1].rev);
  assert.strictEqual(run.n.light, 4);
  assert.strictEqual(run.n.omen, 0);
});

test('여사제: 다음 카드 방향을 미리 알려 줌', function () {
  const a = rigged([[2], [3, 1]]);
  draws(a, 1);
  assert.strictEqual(a.n.peek, 'rev');
  draws(a, 1);
  assert.strictEqual(a.n.peek, null);
  const b = rigged([[2], [3]]);
  draws(b, 1);
  assert.strictEqual(b.n.peek, 'up');
});

test('은둔자: 마지막 흉조를 끔(그 그림은 다시 켜질 수 있음), 수레바퀴 운(빛 +4 / 흉조)', function () {
  const run = rigged([[5, 1, 0, 2], [11, 1, 0, 1], [9], [10, 0, 1], [10, 0, 0, 1]]);
  draws(run, 2);
  eq(run.n.omens, [2, 1]);
  const h = draws(run, 1);
  assert.strictEqual(h[0].cleared, 1);
  eq(run.n.omens, [2]);
  assert.strictEqual(run.n.omen, 1);
  assert.strictEqual(run.n.table[1].ok, null);
  assert.strictEqual(run.n.table[0].ok, 2);
  const e = draws(run, 2);
  assert.strictEqual(e[0].kind, 'wheelUp');
  assert.strictEqual(e[0].dl, 4);
  assert.strictEqual(e[1].kind, 'wheelDown');
  assert.strictEqual(e[1].omen, 1);
  assert.strictEqual(run.n.status, 'draw');
  eq(run.n.omens, [2, 1]);
});

test('죽음: 탁자 위 빛·흉조·배수 모두 지움', function () {
  const run = rigged([[20], [1], [5, 1], [13]]);
  const e = draws(run, 4);
  assert.strictEqual(run.n.light, 0);
  assert.strictEqual(run.n.omen, 0);
  eq(run.n.omens, []);
  assert.strictEqual(run.n.table[2].ok, null);
  assert.strictEqual(run.n.mult, 1);
  eq(e[3].gone, [0, 1, 2]);
  assert.strictEqual(run.n.met, false); // 다시 채우면 '채움' 알림이 다시 나옴
  assert.ok(!A.canStop(run));
});

test('악마 빛 +5·흉조 그림 하나, 탑은 가장 큰 빛 카드를 무너뜨림', function () {
  const run = rigged([[1], [15, 0, 0, 2], [16], [16]]);
  const d = draws(run, 2);
  assert.strictEqual(run.n.light, 7);
  assert.strictEqual(run.n.omen, 1);
  assert.strictEqual(d[1].omen, 2);
  assert.strictEqual(run.n.table[1].ok, 2);
  const e = draws(run, 1);
  assert.strictEqual(e[0].kind, 'towerHit');
  eq(e[0].gone, [1]);
  assert.strictEqual(run.n.light, 2);
  assert.strictEqual(run.n.met, false);
  const e2 = draws(run, 1);
  eq(e2[0].gone, [0]);
  assert.strictEqual(run.n.light, 0);
  const t = rigged([[16]]);
  assert.strictEqual(draws(t, 1)[0].kind, 'towerMiss');
});

test('달: 뒷면으로 놓였다가 멈출 때 공개(운 좋으면 빛 +4, 나쁘면 그 카드의 흉조 그림)', function () {
  const good = rigged([[18, 0, 1], [3], [1]]);
  draws(good, 3);
  assert.ok(good.n.table[0].hidden);
  const r = A.stopNight(good);
  eq(r.reveals, [{ i: 0, good: true }]);
  assert.strictEqual(good.n.light, 9);
  assert.strictEqual(good.n.score, 4 + 2 * 5);
  // 운이 나빠 이미 켜진 그림과 겹치면 실패
  const bad = rigged([[18, 0, 0, 0], [7, 1, 0, 0], [6, 1, 0, 1], [3], [1]]);
  draws(bad, 5);
  const r2 = A.stopNight(bad);
  assert.strictEqual(r2.end, 'bust');
  assert.strictEqual(r2.omen, 0);
  eq(r2.reveals, [{ i: 0, good: false, omen: 0 }]);
  assert.strictEqual(bad.n.reason, 'omen');
  // 겹치지 않으면 그림만 켜지고 성공
  const ok = rigged([[18, 0, 0, 2], [7, 1, 0, 0], [3], [1]]);
  draws(ok, 4);
  const r3 = A.stopNight(ok);
  assert.strictEqual(r3.end, 'win');
  assert.strictEqual(r3.omen, 2);
  eq(ok.n.omens, [0, 2]);
});

test('심판: 이번 밤 빛 두 배, 세계: 즉시 성공', function () {
  const run = rigged([[1], [20]]);
  draws(run, 2);
  assert.strictEqual(A.effLight(run.n), 4);
  assert.ok(A.canStop(run));
  const w = rigged([[18], [21]]);
  const e = draws(w, 2);
  assert.strictEqual(e[1].end, 'win');
  assert.ok(w.n.table[0].gone && !w.n.table[0].hidden);
  assert.strictEqual(w.n.score, 4); // 빛 3이어도 세계는 성공, 점수는 요구치
});

test('XXII 카드: 정방향이면 빛 두 배로 성공, 역방향이면 촛불 전부 꺼짐', function () {
  const up = rigged([[3], [22]]);
  draws(up, 2);
  assert.strictEqual(up.n.status, 'win');
  assert.strictEqual(up.xxii, 'up');
  assert.strictEqual(up.n.score, 4 + 2 * 2);
  const rv = rigged([[3], [22, 1]]);
  draws(rv, 2);
  assert.strictEqual(rv.n.status, 'bust');
  assert.strictEqual(rv.candles, 0);
  assert.ok(!A.nextNight(rv));
  assert.strictEqual(A.outcome(rv), 'swallowed');
});

test('바보 다음 XXII 카드는 역방향이 될 수 없음', function () {
  const run = rigged([[0], [22, 1]]);
  draws(run, 2);
  assert.strictEqual(run.xxii, 'up');
});

test('카드가 바닥나면 실패', function () {
  const run = rigged([[12]]);
  draws(run, 1);
  const e = A.drawCard(run);
  assert.strictEqual(e.kind, 'empty');
  assert.strictEqual(run.n.reason, 'empty');
});

// ---------- 판 진행 ----------
// ---------- 밤의 사건 ----------
// 사건 하나를 첫 밤에 걸고 덱 앞부분 교체
function riggedEvent(kind, cards) {
  const run = A.newRun('rig', P);
  run.events = [kind];
  run.night = -1;
  A.startNight(run);
  run.n.deck = cards.map(function (c) { return { id: c[0], rev: !!c[1], alt: !!c[2], kind: c[3] || 0 }; });
  return run;
}

test('밤의 사건: 같은 씨앗은 같은 배정, 첫·마지막 밤 제외, 다섯 종류 중 서로 다른 둘, 종류가 고르게 나옴', function () {
  const a = A.nightEvents('daily:2026-12-09', P);
  eq(a, JSON.parse(JSON.stringify(A.nightEvents('daily:2026-12-09', P))));
  assert.strictEqual(a.length, P.nights);
  assert.strictEqual(a[0], null);
  assert.strictEqual(a[P.nights - 1], null);
  const ks = a.filter(Boolean);
  assert.strictEqual(ks.length, 2);
  assert.ok(ks[0] !== ks[1] && ks.every(function (k) { return A.EVENT_KINDS.indexOf(k) >= 0; }), ks.join());
  eq(A.EVENT_KINDS.slice().sort(), ['crow', 'flicker', 'prophecy', 'veil', 'whisper']);
  const cnt = {};
  for (let s = 0; s < 1000; s++) A.nightEvents('e' + s, P).filter(Boolean).forEach(function (k) { cnt[k] = (cnt[k] || 0) + 1; });
  A.EVENT_KINDS.forEach(function (k) { assert.ok(cnt[k] > 300 && cnt[k] < 500, k + ' ' + cnt[k]); });
  let differ = 0;
  for (let s = 0; s < 40; s++) if (JSON.stringify(A.nightEvents('d' + s, P)) !== JSON.stringify(a)) differ += 1;
  assert.ok(differ > 25, '씨앗마다 다른 밤 ' + differ);
  eq(A.nightEvents('x', A.clampParams(Object.assign({}, A.DEFAULTS, { events: 0 }))).filter(Boolean), []);
  eq(A.nightEvents('x', A.clampParams(Object.assign({}, A.DEFAULTS, { nights: 3 }))).filter(Boolean).length, 1);
  eq(A.tutorialRun().events.filter(Boolean), []);
  assert.strictEqual(A.tutorialRun().dark, null);
  // 판에 실린 사건이 그 밤에 시작됨
  const run = A.newRun('daily:2026-12-09', P);
  for (let i = 0; i < P.nights; i++) {
    if (i) { run.n.status = 'win'; A.nextNight(run); }
    assert.strictEqual(run.n.event, a[i], '밤 ' + i);
  }
});

test('까마귀 우는 밤: 까마귀가 켜진 채 시작, 까마귀 역방향이면 바로 실패, 초과 빛 3배', function () {
  let run = riggedEvent('crow', [[1], [3]]);
  eq(run.n.omens, [A.CROW_OMEN]);
  assert.strictEqual(run.n.omen, 1);
  draws(run, 2); // 빛 5 / 목표 빛 4
  A.stopNight(run);
  assert.strictEqual(run.n.score, 4 + 3 * 1);
  run = riggedEvent('crow', [[6, true, false, A.CROW_OMEN]]);
  const e = A.drawCard(run);
  assert.strictEqual(e.end, 'bust');
  assert.strictEqual(run.n.dup, A.CROW_OMEN);
  assert.strictEqual(run.n.score, 2);
  // 다른 그림 역방향은 위험 단계(켜진 흉조 2개)
  run = riggedEvent('crow', [[6, true, false, 1]]);
  A.drawCard(run);
  assert.ok(A.danger(run) && run.n.status === 'draw');
  // 은둔자는 먼저 켜진 까마귀도 끌 수 있음
  run = riggedEvent('crow', [[9]]);
  A.drawCard(run);
  eq(run.n.omens, []);
});

test('촛불이 흔들리는 밤: 성공 점수 2배, 실패 0점(촛불은 하나만 꺼짐)', function () {
  let run = riggedEvent('flicker', [[1], [3]]);
  assert.strictEqual(run.n.omen, 0);
  draws(run, 2);
  A.stopNight(run);
  assert.strictEqual(run.n.score, (4 + 2 * 1) * 2);
  assert.strictEqual(run.score, 12);
  run = riggedEvent('flicker', [[6, true, false, 0], [7, true, false, 0]]);
  draws(run, 2);
  assert.strictEqual(run.n.status, 'bust');
  assert.strictEqual(run.n.score, 0);
  assert.strictEqual(run.candles, P.candles - 1);
  // 사건 없는 밤은 그대로(초과 빛 2배, 실패 절반)
  run = rigged([[1], [3]]);
  assert.strictEqual(run.n.event, null);
  draws(run, 2);
  A.stopNight(run);
  assert.strictEqual(run.n.score, 6);
});

// 씨앗 덱 그대로 첫 밤에 사건을 검
function eventRun(kind, seed, results) {
  const run = A.newRun(seed, P);
  run.events = [kind];
  run.results = results || [];
  run.night = -1;
  A.startNight(run);
  return run;
}

test('속삭이는 밤: 다음 카드 방향을 속삭임, 거짓말은 세 장에 꼭 한 번, 같은 씨앗은 같은 속삭임, 바보 다음은 정방향 기준', function () {
  let truth = 0;
  let total = 0;
  for (let s = 0; s < 400; s++) {
    const run = eventRun('whisper', 'wh:' + s);
    const twin = eventRun('whisper', 'wh:' + s);
    let guard = 0;
    while (run.n.status === 'draw' && guard++ < 30) {
      const w = A.whisperOf(run);
      assert.strictEqual(w, A.whisperOf(twin));
      const c = run.n.deck[run.n.pos];
      if (!c) break;
      const real = c.rev && !run.n.nextUp ? 'rev' : 'up';
      total += 1;
      if (w === real) truth += 1;
      A.drawCard(run);
      A.drawCard(twin);
    }
  }
  const rate = truth / total;
  assert.ok(rate > 0.6 && rate < 0.74, '참말 비율 ' + rate.toFixed(3));
  // 세 장마다 거짓말 꼭 한 번(몰리지 않음)
  for (let s = 0; s < 200; s++) {
    const l = eventRun('whisper', 'wl:' + s).n.lies;
    for (let b = 0; b + 3 <= l.length; b += 3) assert.strictEqual(l.slice(b, b + 3).filter(Boolean).length, 1, l.map(Number).join(''));
  }
  // 바보(다음 카드 정방향) 뒤: 참말이면 정방향
  const f = riggedEvent('whisper', [[0], [6, true, false, 1]]);
  f.n.lies = [false, false];
  A.drawCard(f);
  assert.strictEqual(A.whisperOf(f), 'up');
  f.n.lies = [false, true];
  assert.strictEqual(A.whisperOf(f), 'rev');
  // 다른 밤은 속삭임 없음
  assert.strictEqual(A.whisperOf(rigged([[1], [3]])), null);
  console.log('        속삭임 참말 ' + (rate * 100).toFixed(1) + '% (' + total + '장)');
});

test('말이 없는 밤: 목표 빛은 평소 -1 ~ +2 중 씨앗으로, 범위 작은 값부터 멈출 수 있음, 모자라면 실패(short)·절반 점수·촛불 하나', function () {
  const cnt = {};
  for (let s = 0; s < 800; s++) {
    const run = eventRun('veil', 'vl:' + s);
    const v = run.n.veil;
    eq(v, { lo: P.demand0 - 1, hi: P.demand0 + 2 });
    assert.ok(run.n.demand >= v.lo && run.n.demand <= v.hi);
    assert.strictEqual(run.n.demand, eventRun('veil', 'vl:' + s).n.demand);
    cnt[run.n.demand] = (cnt[run.n.demand] || 0) + 1;
  }
  [3, 4, 5, 6].forEach(function (d) { assert.ok(cnt[d] > 140, JSON.stringify(cnt)); });
  // 모자람: 목표 빛 5, 빛 3에서 멈춤
  let run = riggedEvent('veil', [[12], [1], [3], [3]]);
  run.n.demand = 5;
  draws(run, 1);
  assert.ok(!A.canStop(run));
  assert.strictEqual(A.hintText(run, false), A.T.hintNeed.replace('{n}', 2));
  const e = A.drawCard(run);
  assert.ok(e.met && A.canStop(run), '범위 작은 값(3)에서 채움');
  assert.strictEqual(A.meterLabel(run.n), A.T.light + ' 3/?');
  assert.strictEqual(A.hintText(run, false), A.T.hintVeil.replace('{a}', 3).replace('{b}', 6));
  A.stopNight(run);
  assert.strictEqual(run.n.status, 'bust');
  assert.strictEqual(run.n.reason, 'short');
  assert.strictEqual(run.n.score, 2);
  assert.strictEqual(run.candles, P.candles - 1);
  assert.strictEqual(A.meterLabel(run.n), A.T.light + ' 3/5');
  assert.strictEqual(A.bannerLines(run).title, A.T.bustShort);
  // 넉넉함: 목표 빛 5, 빛 6에서 멈춤 → 5 + 1×2
  run = riggedEvent('veil', [[1], [3], [12], [1]]);
  run.n.demand = 5;
  draws(run, 3);
  A.stopNight(run);
  assert.strictEqual(run.n.status, 'win');
  assert.strictEqual(run.n.score, 5 + 2);
  // 탑으로 빛이 줄면 범위 작은 값 기준으로 다시 채움 알림
  run = riggedEvent('veil', [[3], [16], [3]]);
  run.n.demand = 6;
  assert.ok(draws(run, 1)[0].met);
  A.drawCard(run);
  assert.ok(!run.n.met);
  assert.ok(A.drawCard(run).met);
});

test('예언하는 밤: 지난밤 성공한 장 수를 말함(없으면 어림), 그 장에서 멈추면 점수 절반, 다른 장이면 그대로', function () {
  const win = function (cards) { return { s: 'win', score: 5, big: false, cards: cards, pushed: 0 }; };
  assert.strictEqual(eventRun('prophecy', 'pr', [win(2), win(5), { s: 'bust', reason: 'omen', score: 2, cards: 3, pushed: 0 }]).n.foretell, 5);
  assert.strictEqual(eventRun('prophecy', 'pr', []).n.foretell, Math.ceil(P.demand0 / 2) + 1);
  assert.strictEqual(eventRun('prophecy', 'pr', [win(1)]).n.foretell, 2);
  // 3장째에 멈춤 → 절반
  let run = riggedEvent('prophecy', [[1], [4], [3], [1]]);
  run.n.foretell = 3;
  draws(run, 2);
  assert.ok(A.canStop(run) && !A.foretold(run.n), '2장째는 예언과 다름');
  A.drawCard(run);
  assert.ok(A.foretold(run.n));
  assert.strictEqual(A.hintText(run, false), A.T.hintForetold);
  assert.ok(A.eventInfo('prophecy', run).fx.indexOf('3장째') === 0, A.eventInfo('prophecy', run).fx);
  A.stopNight(run);
  assert.ok(run.n.half);
  assert.strictEqual(run.n.score, Math.floor((4 + 2 * 3) / 2));
  assert.strictEqual(A.bannerLines(run).title, A.T.winForetold);
  // 2장째에 멈춤 → 그대로
  run = riggedEvent('prophecy', [[1], [3]]);
  run.n.foretell = 3;
  draws(run, 2);
  A.stopNight(run);
  assert.ok(!run.n.half);
  assert.strictEqual(run.n.score, 4 + 2 * 1);
});

test('제4의 벽: 시각 말(새벽·오전·오후·저녁·밤, 정각), 늦은 밤은 걱정하는 말', function () {
  const at = function (h, m) { return new Date(2026, 11, 8, h, m); };
  assert.strictEqual(A.timeWords(at(0, 5)), '밤 12시 5분');
  assert.strictEqual(A.timeWords(at(1, 40)), '새벽 1시 40분');
  assert.strictEqual(A.timeWords(at(4, 59)), '새벽 4시 59분');
  assert.strictEqual(A.timeWords(at(5, 0)), '오전 5시 정각');
  assert.strictEqual(A.timeWords(at(12, 30)), '오후 12시 30분');
  assert.strictEqual(A.timeWords(at(18, 1)), '저녁 6시 1분');
  assert.strictEqual(A.timeWords(at(23, 0)), '밤 11시 정각');
  [22, 23, 0, 1, 4].forEach(function (h) { assert.ok(A.isLate(at(h, 0)), '늦은 밤 ' + h); });
  [5, 9, 12, 17, 21].forEach(function (h) { assert.ok(!A.isLate(at(h, 0)), '낮 ' + h); });
  eq(A.clockLines(at(23, 40)), ['벌써 밤 11시 40분이네요.', A.META.late[1]]);
  eq(A.clockLines(at(15, 0)), ['지금 오후 3시 정각이죠?', A.META.day[1]]);
});

test('제4의 벽: 기억(그만둔 판 > XXII 역방향 > 홀수 번째 방문 > 지난 점수), 튜토리얼 기록 제외, 마지막 손님은 직업·레벨로 부름', function () {
  const r = function (score, xxii, mode) { return { mode: mode || 'daily', score: score, xxii: xxii || null }; };
  eq(A.memoryLines([], false), null);
  eq(A.memoryLines([r(0, null, 'tutorial')], false), null);
  eq(A.memoryLines([r(40)], true), A.META.quit);
  eq(A.memoryLines([r(40, 'rev')], false), A.META.xxii);
  eq(A.memoryLines([r(40)], false), ['지난번엔 40점이었죠?', A.META.last[1]]);
  eq(A.memoryLines([r(10), r(52)], false), ['벌써 3번째 오셨네요.', A.META.visits[1]]);
  eq(A.memoryLines([r(10), r(20), r(31)], false), ['지난번엔 31점이었죠?', A.META.last[1]]);
  eq(A.finalLines({ xp: 0, skills: [] }), null);
  const prog = { xp: 200, skills: ['glimpse'] };
  eq(A.finalLines(prog), [A.jobOf(prog.skills) + ' Lv.' + A.levelOf(200).lv + '님, 기다렸어요.']);
});

test('제4의 벽: 장난 자리는 씨앗으로 정함(둘째 밤 ~ 마지막 전 밤), 소리 장난 절반·글자 장난 60% 판', function () {
  let mute = 0;
  let glitch = 0;
  for (let s = 0; s < 1000; s++) {
    const m = A.metaPlan('m' + s, P.nights);
    eq(m, A.metaPlan('m' + s, P.nights));
    [m.mute, m.glitch].forEach(function (k) { assert.ok(k === -1 || (k >= 1 && k <= P.nights - 2), JSON.stringify(m)); });
    if (m.mute >= 0) mute += 1;
    if (m.glitch >= 0) glitch += 1;
  }
  assert.ok(mute > 430 && mute < 570, '소리 장난 ' + mute);
  assert.ok(glitch > 530 && glitch < 670, '글자 장난 ' + glitch);
  // 연출 시간: 장난은 짧게(글자 1.5초 이하, 소리 3초 미만), 대기열 간격이 손님 말 쉬는 시간보다 김
  assert.ok(A.META_MS.glitch <= 1500 && A.META_MS.mute < 3000 && A.META_MS.gap > A.META_MS.quiet);
  // 꿈틀거림: 시작·끝은 위아래 0, 가운데에서 좌우 최대 3px·위아래 최대 2px
  let mx = 0;
  let my = 0;
  for (let t = 0; t <= A.META_MS.glitch; t += 50) for (let i = 0; i < 40; i++) { mx = Math.max(mx, Math.abs(A.squirmShift(t, i, 'x'))); my = Math.max(my, Math.abs(A.squirmShift(t, i, 'y'))); }
  assert.ok(mx === 3 && my === 2 && my <= A.SQUIRM_PAD && mx <= A.SQUIRM_PAD, mx + ' ' + my);
  for (let i = 0; i < 40; i++) assert.strictEqual(Math.abs(A.squirmShift(0, i, 'y')), 0);
});

test('글자 장난 목소리: 음악이 끊긴 사이 괴물이 계-속-해 세 음절, 버튼은 음절마다 꿈틀', function () {
  const syl = A.MONSTER_SYL;
  // 세 음절이 차례로, 글자 장난 시간 안, 음절 사이 숨 고르는 틈 30ms 이상
  assert.strictEqual(syl.length, 3);
  syl.forEach(function (q, i) {
    assert.ok(q[0] >= 0 && q[1] > q[0] + 150 && q[1] <= A.META_MS.glitch, JSON.stringify(q));
    if (i > 0) assert.ok(q[0] - syl[i - 1][1] >= 30, '틈 ' + i);
  });
  // 마지막 '해'는 끌며 사라짐(가장 긺)
  assert.ok(syl[2][1] - syl[2][0] > syl[0][1] - syl[0][0] && syl[2][1] - syl[2][0] > syl[1][1] - syl[1][0]);
  // 음악은 목소리 끝 뒤까지 끊겨 있다가 천천히 돌아옴
  assert.ok(A.META_MS.hush >= 300 && A.META_MS.back >= 800);
  // 음절 사이·끝에서는 버튼이 멈춤(위아래 0, 좌우 1px 이하), 음절 가운데에서 가장 큼
  const still = [syl[0][1] + 15, syl[1][1] + 40, A.META_MS.glitch];
  still.forEach(function (t) {
    assert.strictEqual(A.squirmPower(t), 0, 't=' + t);
    for (let i = 0; i < 40; i++) { assert.strictEqual(Math.abs(A.squirmShift(t, i, 'y')), 0); assert.ok(Math.abs(A.squirmShift(t, i, 'x')) <= 1); }
  });
  syl.forEach(function (q) { assert.ok(A.squirmPower((q[0] + q[1]) / 2) > 0.99); });
  // 소리 함수: 음악 끊기·괴물 목소리, 효과음 이름 'monster'
  assert.strictEqual(typeof A.Audio.cut, 'function');
  assert.strictEqual(typeof A.Audio.monster, 'function');
  assert.strictEqual(A.Audio.MUSIC_GAIN, 0.5);
});

test('드문 사건(v1.4): 커서 침범 1/3·깨진 대사 1/4·일시 정지 창 침범 1/5·음악 튐 절반, 앞 장난 자리는 그대로', function () {
  const c = { cursor: 0, garble: 0, peek: 0, skip: 0 };
  const span = P.nights - 2;
  for (let s = 0; s < 3000; s++) {
    const m = A.metaPlan('r' + s, P.nights);
    eq(m, A.metaPlan('r' + s, P.nights));
    [m.cursor, m.garble].forEach(function (k) { assert.ok(k === -1 || (k >= 1 && k <= P.nights - 2), JSON.stringify(m)); });
    if (m.cursor >= 0) c.cursor += 1;
    if (m.garble >= 0) c.garble += 1;
    if (m.peek) c.peek += 1;
    if (m.skip) c.skip += 1;
    // v1.3 장난 자리(앞에서 뽑은 값)와 같음
    const rnd = A.rng(A.hashSeed('r' + s + ':meta'));
    const mute = rnd() < 0.5 ? 1 + Math.floor(rnd() * span) : -1;
    const glitch = rnd() < 0.6 ? 1 + Math.floor(rnd() * span) : -1;
    assert.ok(m.mute === mute && m.glitch === glitch, 's=' + s);
  }
  assert.ok(c.cursor > 880 && c.cursor < 1120, '커서 ' + c.cursor);
  assert.ok(c.garble > 650 && c.garble < 850, '깨진 대사 ' + c.garble);
  assert.ok(c.peek > 520 && c.peek < 680, '일시 정지 ' + c.peek);
  assert.ok(c.skip > 1400 && c.skip < 1600, '음악 튐 ' + c.skip);
  // 연출 시간: 일시 정지 창 침범 1초 이하, 음악 튐 반복 1.5초 이하
  assert.ok(A.META_MS.peek <= 1000 && A.SKIP.seg >= 0.15 && A.SKIP.seg * A.SKIP.loops <= 1.5);
  assert.strictEqual(typeof A.Audio.skip, 'function');
  const S = { pause: { t: 1000, peek: true } };
  assert.ok(A.peeking(S, 1000) && A.peeking(S, 1000 + A.META_MS.peek - 1) && !A.peeking(S, 1000 + A.META_MS.peek));
  assert.ok(!A.peeking({ pause: { t: 1000 } }, 1001) && !A.peeking({ pause: null }, 1001));
});

test('깨진 대사: 같은 줄 글자만 섞어 줄 폭 그대로, 앞에서부터 제자리로, 끝나면 원래 대사', function () {
  const TYPE = 34;
  const lines = ['비가 그치면 집에 갈 수', '있을까요?'];
  const n = lines.join('').length;
  const end = A.garbleEnd(lines, TYPE);
  assert.strictEqual(end, n * TYPE + A.GARBLE_MS.hold + n * A.GARBLE_MS.step);
  // 깨진 글자도 글꼴에 있음
  Array.from(A.GARBLE_CH).forEach(function (ch) { assert.ok(A.FONTS.body.glyphs[ch] && A.FONTS.bold.glyphs[ch], ch); });
  for (let t = 0; t < end; t += 7) {
    const g = A.garbleLines(lines, t, TYPE);
    assert.ok(g, 't=' + t);
    const fixed = Math.max(0, Math.floor((t - n * TYPE - A.GARBLE_MS.hold) / A.GARBLE_MS.step));
    let base = 0;
    g.forEach(function (q, k) {
      const orig = Array.from(lines[k]);
      assert.strictEqual(q.chars.length, orig.length);
      assert.strictEqual(tw(q.chars.join('')), tw(lines[k]), '줄 폭 t=' + t);
      q.chars.forEach(function (ch, i) {
        if (orig[i] === ' ') assert.strictEqual(ch, ' ');
        if (base + i < fixed) assert.ok(ch === orig[i] && !q.bad[i], '제자리 t=' + t);
        else if (orig[i] !== ' ') assert.ok(q.bad[i] && (orig.indexOf(ch) >= 0 || A.GARBLE_CH.indexOf(ch) >= 0), ch);
      });
      base += orig.length;
    });
  }
  assert.strictEqual(A.garbleLines(lines, end, TYPE), null);
  // 처음에는 원래 순서와 다름(섞임)
  assert.notStrictEqual(A.garbleLines(lines, 0, TYPE)[0].chars.join(''), lines[0]);
});

test('커서 침범: 손님 얼굴 커서는 팔레트 색만, 2배 크기·둘레 크림색, 누르는 자리는 얼굴 가운데', function () {
  const q = A.FX.cursorPixels();
  assert.ok(q.w === 22 && q.h === 22, q.w + 'x' + q.h);
  const pal = Object.keys(A.PAL).map(function (k) { return A.PAL[k]; });
  q.px.forEach(function (p) { assert.ok(pal.indexOf(p[2]) >= 0 && p[0] >= 0 && p[1] >= 0 && p[0] < q.w && p[1] < q.h); });
  // 붉은 눈 2개(각 2×2), 둘레 크림색, 누르는 자리는 얼굴 어둠
  assert.strictEqual(q.px.filter(function (p) { return p[2] === A.PAL.red; }).length, 8);
  assert.ok(q.px.filter(function (p) { return p[2] === A.PAL.cream; }).length >= 40);
  const hot = q.px.find(function (p) { return p[0] === A.FX.cursorHot[0] && p[1] === A.FX.cursorHot[1]; });
  assert.ok(hot && hot[2] === A.PAL.void);
});

test('제목 화면 촛불: 지난 판 남은 촛불에 비례, 손님 가까운 촛불부터 켜 둠', function () {
  assert.strictEqual(A.titleLitCount([], 6), 6, '기록 없으면 모두');
  assert.strictEqual(A.titleLitCount([{ mode: 'daily', candles: 3, score: 10 }], 6), 6);
  assert.strictEqual(A.titleLitCount([{ mode: 'daily', candles: 1, score: 10 }], 6), 2);
  assert.strictEqual(A.titleLitCount([{ mode: 'practice', candles: 0, score: 0 }], 6), 0);
  assert.strictEqual(A.titleLitCount([{ mode: 'daily', candles: 2 }, { mode: 'tutorial', candles: 0 }], 6), 4, '튜토리얼 제외');
  const tips = A.ART.keyFlames;
  assert.strictEqual(tips.length, 6, '촛불 6개');
  const rank = A.titleCandleRank(tips);
  eq(rank.slice().sort(), [0, 1, 2, 3, 4, 5]);
  const d = function (i) { return Math.hypot(tips[i][0] - 160, tips[i][1] - 90); };
  for (let j = 1; j < rank.length; j++) assert.ok(d(rank[j - 1]) <= d(rank[j]), '가까운 순');
  // 꺼진 촛불 자리: 불꽃 픽셀이 모두 있음
  assert.ok(Array.isArray(A.ART.keyFlamePx) && A.ART.keyFlamePx.length === 6 && A.ART.keyFlamePx.every(function (q) { return q.length > 0; }));
});

test('제목 화면 오프닝: 어둠 → 바깥 촛불부터 → 로고 → 메뉴 → 눈 뜸, 4초 안. 일부만 켜면 어둠 유지', function () {
  const M = A.TITLE_MS;
  const rank = A.titleCandleRank(A.ART.keyFlames);
  let q = A.titleOpening(0, rank, true);
  assert.ok(q.lit === 0 && !q.logo && !q.menu && !q.eyes && !q.done, '처음은 어둠');
  q = A.titleOpening(M.dark + 1, rank, true);
  eq(Object.keys(q.on).map(Number), [rank[5]], '가장 바깥 촛불 먼저');
  let lit = 0;
  let menuT = -1;
  let eyesT = -1;
  let doneT = -1;
  for (let t = 0; t < 6000; t += 10) {
    const r = A.titleOpening(t, rank, true);
    assert.ok(r.lit >= lit, '켜진 수는 줄지 않음');
    lit = r.lit;
    if (r.menu && menuT < 0) menuT = t;
    if (r.eyes && eyesT < 0) eyesT = t;
    if (r.done && doneT < 0) doneT = t;
  }
  assert.ok(lit === 6 && menuT > 0 && eyesT > menuT && doneT > eyesT && doneT < 4000, menuT + ' ' + eyesT + ' ' + doneT);
  q = A.titleOpening(10000, rank.slice(0, 2), false);
  assert.ok(q.fade === 0 && q.lit === 2 && q.menu && q.done, '일부만 켜면 어둠 걷힘 없음');
  q = A.titleOpening(10000, [], false);
  assert.ok(q.menu && q.done && q.lit === 0, '촛불이 없어도 메뉴');
});

test('제목 화면 대기: 바깥 촛불부터 하나씩 꺼지고 잠시 뒤 어둠. 드문 제목 화면은 판을 끝낸 뒤 1/64, 기기마다 한 번', function () {
  const M = A.TITLE_MS;
  const rank = A.titleCandleRank(A.ART.keyFlames);
  let q = A.titleSnuff(0, rank);
  assert.ok(q.out === 1 && !q.lit[rank[5]] && q.lit[rank[0]] && !q.dark, '가장 바깥부터');
  q = A.titleSnuff(rank.length * M.snuff, rank);
  assert.ok(q.out === 6 && !q.dark, '다 꺼진 직후');
  q = A.titleSnuff(rank.length * M.snuff + M.settle, rank);
  assert.ok(q.dark, '잠시 뒤 어둠');
  assert.ok(A.titleSnuff(M.settle, []).dark, '촛불이 없으면 바로 어둠');
  const done = [{ mode: 'daily', score: 120, candles: 2 }];
  assert.strictEqual(A.ghostRoll([], false, 0), false, '판 기록 없음');
  assert.strictEqual(A.ghostRoll([{ mode: 'tutorial', score: 10 }], false, 0), false, '튜토리얼만');
  assert.strictEqual(A.ghostRoll(done, false, 0.01), true);
  assert.strictEqual(A.ghostRoll(done, false, 1 / 64), false);
  assert.strictEqual(A.ghostRoll(done, true, 0), false, '이미 봄');
  assert.ok(A.ghostEnd(6) >= M.ghostWait + 4 * M.ghostLabel && A.ghostEnd(0) < 8000);
});

test('표기: 남은 카드는 적을 때만, 지난 밤은 점수·남은 밤은 목표 빛', function () {
  assert.strictEqual(A.DECK_WARN, 5);
  assert.strictEqual(A.trackScore(12), '12점');
  assert.strictEqual(A.trackGoal(9, false), '빛 9');
  assert.strictEqual(A.trackGoal(9, true), '빛9');
  ['부족한 빛', '넘친 빛', '원하는 빛', '스물세 번째'].forEach(function (w) {
    Object.keys(A.T).forEach(function (k) { if (typeof A.T[k] === 'string') assert.ok(A.T[k].indexOf(w) < 0, k + ': ' + w); });
    A.CARDS.concat([A.FINAL_GUEST]).forEach(function (c) { assert.ok((c.name + (c.ask || '')).indexOf(w) < 0, c.name + ': ' + w); });
  });
});

test('정전 위치: 같은 씨앗은 같은 자리, 사건 없는 셋째 밤 이후·마지막 밤 전, 2~4번째 뒤집기', function () {
  let n = 0;
  for (let s = 0; s < 200; s++) {
    const ev = A.nightEvents('k' + s, P);
    const d = A.darkSpot('k' + s, P, ev);
    eq(d, JSON.parse(JSON.stringify(A.darkSpot('k' + s, P, ev))));
    assert.ok(d.night >= 2 && d.night <= P.nights - 2 && !ev[d.night], JSON.stringify(d));
    assert.ok(d.draw >= 2 && d.draw <= 4, JSON.stringify(d));
    n += 1;
  }
  assert.strictEqual(n, 200);
  assert.strictEqual(A.darkSpot('k', A.clampParams(Object.assign({}, A.DEFAULTS, { nights: 2 })), []), null);
  // 오래된 저장(사건·정전 정보 없음)도 그대로 진행
  const old = A.newRun('old', P);
  delete old.events;
  delete old.dark;
  old.n.status = 'win';
  A.nextNight(old);
  assert.strictEqual(old.n.event, null);
});

test('판 진행: 일곱 밤 뒤 종료, 남은 촛불 점수, 목표 빛 증가', function () {
  const run = A.newRun('flow', P);
  let guard = 0;
  while (run.status === 'play' && guard++ < 1000) {
    if (run.n.status === 'draw') {
      if (A.canStop(run)) A.stopNight(run); else A.drawCard(run);
    } else {
      A.nextNight(run);
    }
  }
  assert.strictEqual(run.status, 'done');
  assert.ok(run.results.length <= P.nights);
  if (A.outcome(run) === 'survived') assert.strictEqual(run.results.length, P.nights);
  assert.strictEqual(run.bonus, run.candles * P.candleBonus);
  const sum = run.results.reduce(function (s, r) { return s + r.score; }, 0);
  assert.strictEqual(run.score, sum + run.bonus);
  assert.strictEqual(A.demandOf(P, 0), 4);
  assert.strictEqual(A.demandOf(P, 6), 10);
});

test('튜토리얼 판: 정해 둔 카드 순서, 4장째에 빛을 채우고 6장째에 까마귀가 겹침', function () {
  const run = A.tutorialRun();
  assert.ok(run.tutorial);
  assert.strictEqual(JSON.stringify(run.n.deck.slice(0, 6).map(function (c) { return [c.id, c.rev]; })), JSON.stringify(A.TUTOR_DECK.map(function (c) { return [c.id, c.rev]; })));
  assert.strictEqual(run.n.deck.filter(function (c) { return c.id === A.XXII; }).length, 0);
  assert.strictEqual(new Set(run.n.deck.map(function (c) { return c.id; })).size, run.n.deck.length);
  const e = draws(run, 4);
  assert.ok(e[3].met);
  assert.strictEqual(run.n.peek, null);
  assert.ok(e[2].kind === 'peek');
  draws(run, 1);
  assert.strictEqual(run.n.omen, 2);
  eq(run.n.omens, [0, 1]);
  draws(run, 1);
  assert.strictEqual(run.n.status, 'bust');
  assert.strictEqual(run.n.dup, 0);
  assert.ok(!A.nextNight(run));
  assert.strictEqual(run.bonus, 0);
});

// 튜토리얼 단계를 처음부터 따라가며 단계마다 판 상태를 넘겨줌. stopAt: 이 단계에서 멈추기(stopOk 갈래)
function walkTutor(onStep, stopAt) {
  const run = A.tutorialRun();
  const S = { run: run, tut: { i: 0, t: 0 } };
  const seen = [];
  let guard = 0;
  while (guard++ < 100) {
    const st = A.TUTOR_STEPS[S.tut.i];
    onStep(st, S, S.tut.i);
    seen.push(S.tut.i);
    if (st.wait === 'banner') break;
    if (S.tut.i === stopAt || st.wait === 'stop') {
      assert.ok(A.tutorAllows(S, 'stop') && A.canStop(run), '멈추기 불가 ' + S.tut.i);
      A.stopNight(run);
      S.tut.i = A.TUTOR_STEPS.length - 1;
    } else if (st.wait === 'draw') {
      assert.ok(A.tutorAllows(S, 'draw'), '뒤집기 불가 ' + S.tut.i);
      const ev = A.drawCard(run);
      assert.ok(!ev.end, '튜토리얼 중 밤이 끝남 ' + S.tut.i);
      S.tut.i += 1;
    } else {
      assert.ok(!A.tutorAllows(S, 'draw'), '누르기 단계에서 뒤집기 허용 ' + S.tut.i);
      S.tut.i += 1;
    }
  }
  return { run: run, seen: seen };
}

test('튜토리얼 단계: 정해 둔 카드대로 진행, 안내 숫자가 실제 판 상태와 일치', function () {
  const texts = [];
  const w = walkTutor(function (st, S) { texts.push(A.tutorText(st, S.run)); });
  assert.strictEqual(w.seen.length, A.TUTOR_STEPS.length);
  assert.strictEqual(w.run.n.status, 'win');
  assert.strictEqual(w.run.n.pos, 5);
  assert.strictEqual(w.run.n.score, 4 + 2 * 7);
  texts.forEach(function (t) { assert.ok(t.indexOf('{') < 0, '채우지 않은 값: ' + t); });
  assert.ok(texts[10].indexOf('빛 6/4') === 0, texts[10]);
  assert.ok(texts[11].indexOf('목표 빛 4 + 초과 빛 2×2 = 8') > 0, texts[11]);
  assert.ok(texts[13].indexOf('흉조 2개') > 0, texts[13]);
  assert.ok(texts[15].indexOf('18점') === 0, texts[15]);
  // 단계별 비출 곳·조건: 뒤집기 5번, 마지막 전 단계는 멈추기, 마지막은 알림
  assert.strictEqual(A.TUTOR_STEPS.filter(function (s) { return s.wait === 'draw'; }).length, 5);
  assert.strictEqual(A.TUTOR_STEPS[A.TUTOR_STEPS.length - 2].wait, 'stop');
  assert.strictEqual(A.TUTOR_STEPS[A.TUTOR_STEPS.length - 1].wait, 'banner');
  // 빛을 채우기 전 단계에서는 멈추기 허용 없음
  A.TUTOR_STEPS.slice(0, 11).forEach(function (s, i) { assert.ok(!s.stopOk && s.wait !== 'stop', '이른 멈추기 ' + i); });
});

test('튜토리얼 단계: 빛을 채운 뒤 바로 멈추는 갈래도 마지막 안내로 이어짐', function () {
  [11, 12].forEach(function (k) {
    const texts = [];
    const w = walkTutor(function (st, S) { texts.push(A.tutorText(st, S.run)); }, k);
    assert.strictEqual(w.run.n.status, 'win');
    assert.strictEqual(w.seen[w.seen.length - 1], A.TUTOR_STEPS.length - 1);
    assert.ok(/^\d+점을 얻었습니다/.test(texts[texts.length - 1]), texts[texts.length - 1]);
  });
});

test('튜토리얼이 아닌 판은 모든 동작 허용', function () {
  const S = { run: A.newRun('x', P), tut: null };
  assert.ok(A.tutorAllows(S, 'draw') && A.tutorAllows(S, 'stop'));
  assert.strictEqual(A.tutorStep(S), null);
});

// 위험 단계: 켜진 흉조가 늘수록 다음 장 실패 확률이 커짐(흉조 0개는 안전, 1개부터 위험 존재)
test('위험 단계: 다음 장 실패 확률이 흉조 0 < 1 < 2 < 3', function () {
  const c = [[0, 0], [0, 0], [0, 0], [0, 0]];
  for (let i = 0; i < 600; i++) {
    const run = A.newRun('risk:' + i, P);
    for (let k = 0; k < 300 && run.status === 'play'; k++) {
      const n = run.n;
      if (n.status !== 'draw') { A.nextNight(run); continue; }
      const o = Math.min(3, n.omen);
      const night = run.night;
      c[o][0] += 1;
      A.drawCard(run);
      if (run.results.length > night && run.results[night].s === 'bust' && run.results[night].reason === 'omen') c[o][1] += 1;
    }
  }
  const r = c.map(function (q) { return q[1] / q[0]; });
  assert.ok(r[0] === 0, '흉조 0 ' + r[0]);
  assert.ok(r[1] > 0.04 && r[1] < r[2] && r[2] < r[3], r.map(function (x) { return (x * 100).toFixed(1) + '%'; }).join(' / '));
  console.log('        다음 장 실패 확률: ' + r.map(function (x, i) { return '흉조 ' + i + '개 ' + (x * 100).toFixed(0) + '%'; }).join(', '));
});

// 전략별 평균 점수(밸런스 확인): 바로 멈추기 < 조금 더 뒤집기. 끝까지 버티는 판이 대부분
function play(seed, extra, omenStop, sk) {
  const run = A.newRun('sim:' + seed, P, sk);
  while (run.status === 'play') {
    const n = run.n;
    if (n.status !== 'draw') { A.nextNight(run); continue; }
    const L = A.effLight(n);
    // 사람처럼: 말이 없는 밤은 범위 위쪽(작은 값 + 2)까지, 예언하는 밤은 말한 장 수를 피해 한 장 더
    const target = (n.veil ? n.veil.lo + 2 : n.demand) + extra;
    let want = A.canStop(run) && (L >= target || n.omen >= omenStop);
    if (want && A.foretold(n) && n.omen < omenStop) want = false;
    if (want) A.stopNight(run);
    else A.drawCard(run);
  }
  return run;
}
test('밸런스: 바로 멈추기 평균 60~85점, 조금 더 뒤집으면 더 높음, 생존 60% 이상', function () {
  const N = 1500;
  let s0 = 0;
  let s1 = 0;
  let surv = 0;
  let xxii = 0;
  for (let i = 0; i < N; i++) {
    const a = play(i, 0, 9);
    const b = play(i, 4, 2);
    s0 += a.score;
    s1 += b.score;
    if (A.outcome(a) === 'survived') surv += 1;
    if (a.xxii) xxii += 1;
  }
  const m0 = s0 / N;
  const m1 = s1 / N;
  assert.ok(m0 > 60 && m0 < 85, '바로 멈추기 ' + m0.toFixed(1));
  assert.ok(m1 > m0 + 8, '더 뒤집기 ' + m1.toFixed(1) + ' / ' + m0.toFixed(1));
  assert.ok(surv / N > 0.6, '생존 ' + (surv / N).toFixed(2));
  assert.ok(xxii / N > 0.1 && xxii / N < 0.5, 'XXII 등장 ' + (xxii / N).toFixed(2));
  console.log('        평균: 바로 멈추기 ' + m0.toFixed(1) + ' / +4 더 ' + m1.toFixed(1) + ' / 생존 ' + Math.round(surv * 100 / N) + '% / XXII ' + Math.round(xxii * 100 / N) + '%');
});

// ---------- 점술가 수련(직업·기술 나무) ----------
// 기술을 익힌 판에서 정해 둔 카드 순서로 밤 하나를 시작
function riggedSk(cards, sk, p) {
  const run = A.newRun('rig', p || P, sk);
  run.n.deck = cards.map(function (c) { return { id: c[0], rev: !!c[1], alt: !!c[2], kind: c[3] || 0 }; });
  return run;
}

test('수련 레벨: 50×L씩 필요, 최대 10레벨(누적 2,250), 레벨마다 기술 점수 1', function () {
  eq(A.levelOf(0), { lv: 1, cur: 0, need: 50 });
  eq(A.levelOf(49), { lv: 1, cur: 49, need: 50 });
  eq(A.levelOf(50), { lv: 2, cur: 0, need: 100 });
  eq(A.levelOf(149), { lv: 2, cur: 99, need: 100 });
  eq(A.levelOf(150), { lv: 3, cur: 0, need: 150 });
  eq(A.levelOf(2249), { lv: 9, cur: 449, need: 450 });
  eq(A.levelOf(2250), { lv: 10, cur: 0, need: 0 });
  eq(A.levelOf(99999), { lv: 10, cur: 0, need: 0 });
  assert.strictEqual(A.skillPoints({ xp: 2250, skills: [] }), 9);
  assert.strictEqual(A.SKILLS.length, 9);
  const g = A.gainXp({ v: 1, xp: 40, skills: [] }, 120);
  eq(g.prog, { v: 1, xp: 160, skills: [] });
  assert.strictEqual(g.up, 2);
  assert.strictEqual(A.runXp(A.tutorialRun()), 0);
});

test('수련 기술: 같은 갈래 앞 단계를 먼저, 점수가 있어야 익힘. 저장 기록은 정리해서 읽음', function () {
  A.BRANCHES.forEach(function (br, i) {
    const tiers = A.SKILLS.filter(function (s) { return s.br === i; }).map(function (s) { return s.tier; }).sort();
    eq(tiers, [1, 2, 3]);
  });
  let prog = { v: 1, xp: 300, skills: [] }; // Lv.4 = 점수 3
  const t2 = A.SKILLS.find(function (s) { return s.br === 0 && s.tier === 2; }).id;
  const t1 = A.SKILLS.find(function (s) { return s.br === 0 && s.tier === 1; }).id;
  assert.ok(!A.canLearnSkill(prog, t2), '앞 단계 없이 2단계');
  prog = A.learnSkill(prog, t1);
  assert.ok(A.canLearnSkill(prog, t2));
  assert.strictEqual(A.learnSkill(prog, t1), prog, '같은 기술 두 번');
  prog = A.learnSkill(prog, t2);
  prog = A.learnSkill(prog, 'salt');
  assert.strictEqual(A.skillPoints(prog), 0);
  assert.ok(!A.canLearnSkill(prog, 'dread'), '점수 없음');
  assert.strictEqual(A.skillState(prog, 'dread'), 'point');
  assert.strictEqual(A.skillState(prog, 'fate'), 'prev');
  assert.strictEqual(A.skillState(prog, t1), 'have');
  // 저장 기록: 모르는 기술·앞 단계 없는 기술·레벨보다 많은 기술은 버림
  eq(A.normProg({ xp: 300, skills: ['x', 'wick', 'ember', 'wick', 'salt', 'shoo', 'dread'] }), { v: 1, xp: 300, skills: ['ember', 'wick', 'salt'] });
  eq(A.normProg(null), { v: 1, xp: 0, skills: [] });
  eq(A.normProg({ xp: -5, skills: 'x' }), { v: 1, xp: 0, skills: [] });
});

test('직업: 가장 많이 익힌 갈래(같으면 나중 갈래), 없으면 수련생, 9개면 대점술사', function () {
  assert.strictEqual(A.jobOf([]), A.JOB_NONE);
  assert.strictEqual(A.jobOf(['ember']), '촛불지기');
  assert.strictEqual(A.jobOf(['ember', 'dread']), '점성술사');
  assert.strictEqual(A.jobOf(['ember', 'wick', 'dread']), '촛불지기');
  assert.strictEqual(A.jobOf(['salt', 'shoo', 'ward', 'ember']), '부적술사');
  assert.strictEqual(A.jobOf(A.SKILLS.map(function (s) { return s.id; })), A.JOB_ALL);
});

test('기술 효과(촛불): 남은 불씨 +3점, 새 심지는 마지막 손님 전 촛불 하나, 촛농 받침은 한 번 촛불 지킴', function () {
  // 남은 불씨: 판 끝 보너스 = 촛불 × (10 + 3)
  const p1 = A.clampParams({ nights: 1, candles: 3 });
  const a = riggedSk([[3], [7]], ['ember'], p1);
  draws(a, 2); A.stopNight(a); A.nextNight(a);
  assert.strictEqual(a.bonus, 3 * (p1.candleBonus + A.EMBER_BONUS));
  // 촛농 받침: 첫 실패는 촛불 유지, 두 번째부터 꺼짐
  const b = riggedSk([[1, true, false, 0], [2, true, false, 0]], ['wax']);
  draws(b, 2);
  assert.strictEqual(b.n.status, 'bust');
  assert.strictEqual(b.candles, P.candles, '촛불 유지');
  assert.ok(b.n.kept);
  assert.ok(A.bannerLines(b).sub === A.T.candleKept);
  A.nextNight(b);
  b.n.deck = [{ id: 1, rev: true, alt: false, kind: 1 }, { id: 2, rev: true, alt: false, kind: 1 }];
  draws(b, 2);
  assert.strictEqual(b.candles, P.candles - 1, '두 번째 실패');
  // XXII 역방향은 지키지 못함
  const x = riggedSk([[22, true]], ['wax']);
  draws(x, 1);
  assert.strictEqual(x.candles, 0);
  // 새 심지: 마지막 손님 전에 꺼진 촛불이 있으면 하나 켬(한 번)
  const p3 = A.clampParams({ nights: 3, candles: 2 });
  const c = riggedSk([[1, true, false, 0], [2, true, false, 0]], ['wick'], p3);
  draws(c, 2);
  assert.strictEqual(c.candles, 1);
  A.nextNight(c);
  assert.strictEqual(c.candles, 1, '마지막 밤 전까지는 그대로');
  c.n.status = 'win';
  A.nextNight(c);
  assert.strictEqual(c.night, 2);
  assert.strictEqual(c.candles, 2, '마지막 밤 시작에 하나 켬');
  assert.ok(c.fired.indexOf('wick') >= 0);
});

test('기술 효과(별): 불길한 예감 경고, 운명 읽기 수레바퀴, 별빛 엿보기(한 판 세 번)', function () {
  // 불길한 예감: 멈출 수 있고 다음 장이 같은 흉조면 경고(원본 판은 그대로)
  const a = riggedSk([[3], [7], [1, true, false, 0], [2, true, false, 0]], ['dread']);
  let ev = A.drawCard(a);
  ev = A.drawCard(a);
  assert.strictEqual(a.n.warn, null, '다음 장 역방향 하나는 실패 아님');
  ev = A.drawCard(a);
  assert.strictEqual(a.n.warn, a.n.pos, '다음 장이 같은 흉조');
  assert.ok(ev.skills.indexOf('dread') >= 0);
  assert.ok(A.dreadOn(a));
  assert.strictEqual(a.n.table.length, 3, '사본만 뒤집음');
  A.drawCard(a);
  assert.strictEqual(a.n.status, 'bust');
  // 운명 읽기: 정방향 수레바퀴는 언제나 빛 +4. 역방향은 그대로 흉조
  const b = riggedSk([[10, false, false], [10, true, false, 1]], ['fate']);
  ev = A.drawCard(b);
  assert.strictEqual(ev.kind, 'wheelUp');
  assert.strictEqual(b.n.light, 4);
  assert.ok(ev.skills.indexOf('fate') >= 0);
  ev = A.drawCard(b);
  assert.strictEqual(ev.omen, 1);
  const b0 = riggedSk([[10, false, false]], []);
  assert.strictEqual(A.drawCard(b0).kind, 'wheelDown');
  // 별빛 엿보기: 빛을 처음 채우면 다음 장 방향, 한 판에 세 번까지
  const p = A.clampParams({ nights: 5, demandStep: 0, events: 0 });
  const c = A.newRun('g', p, ['glimpse']);
  let shown = 0;
  for (let i = 0; i < 5; i++) {
    c.n.deck = [{ id: 3, rev: false, alt: false, kind: 0 }, { id: 7, rev: false, alt: false, kind: 0 }, { id: 1, rev: true, alt: false, kind: 1 }];
    A.drawCard(c); A.drawCard(c);
    if (c.n.peek === 'rev') shown += 1;
    A.stopNight(c); A.nextNight(c);
  }
  assert.strictEqual(shown, 3);
});

test('기술 효과(부적): 소금 한 줌(흉조 2개에서 먼저 켜진 것), 까마귀 쫓기, 액막이 부적(겹쳐도 계속)', function () {
  const a = riggedSk([[1, true, false, 0], [2, true, false, 1], [4, true, false, 0]], ['salt']);
  draws(a, 2);
  eq(a.n.omens, [1]);
  const ev = A.drawCard(a);
  eq(a.n.omens, [1, 0]);
  assert.strictEqual(a.n.status, 'draw', '지운 흉조는 다시 켜져도 실패 아님');
  assert.ok(ev.skills.indexOf('salt') < 0, '한 판에 한 번');
  // 까마귀 쫓기: 까마귀 우는 밤도 흉조 없이 시작, 초과 빛 3배 유지
  let cs = 0;
  while (A.nightEvents('crow:' + cs, P).indexOf('crow') < 0) cs += 1;
  const run = A.newRun('crow:' + cs, P, ['shoo']);
  const crowNight = run.events.indexOf('crow');
  assert.ok(crowNight > 0);
  while (run.night < crowNight) { run.n.status = 'win'; A.nextNight(run); }
  eq(run.n.omens, []);
  assert.strictEqual(A.overK(run.n), 3);
  assert.ok(A.eventInfo('crow', run).fx === A.T.evCrowFxShoo);
  // 액막이 부적: 첫 겹침은 밤이 이어짐(켜진 흉조 유지), 두 번째 겹침은 실패
  const c = riggedSk([[1, true, false, 0], [2, true, false, 0], [4, true, false, 0]], ['ward']);
  draws(c, 2);
  assert.strictEqual(c.n.status, 'draw');
  eq(c.n.omens, [0]);
  A.drawCard(c);
  assert.strictEqual(c.n.status, 'bust');
});

test('기술 균형: 기술마다 평균 점수가 오르고, 9개 모두 익혀도 +60% 미만', function () {
  const N = 300;
  const mean = function (sk) { let s = 0; for (let i = 0; i < N; i++) s += play(i, 2, 2, sk).score; return s / N; };
  const base = mean([]);
  A.SKILLS.forEach(function (s) { assert.ok(mean([s.id]) >= base, s.id); });
  const all = mean(A.SKILLS.map(function (s) { return s.id; }));
  assert.ok(all > base * 1.2 && all < base * 1.6, '전부 ' + all.toFixed(1) + ' / ' + base.toFixed(1));
  console.log('        기술 없음 ' + base.toFixed(1) + ' / 9개 모두 ' + all.toFixed(1));
});

test('공유문: 기술을 익힌 판은 직업·레벨 줄', function () {
  const run = play(3, 0, 9);
  run.who = '점성술사 Lv.4';
  assert.ok(A.shareText(run, 'x').split('\n').indexOf('점성술사 Lv.4') > 2);
});

test('공유문: 카드 이름·번호 없이 밤별 기호·점수·칭호', function () {
  const run = play(3, 0, 9);
  const t = A.shareText(run, A.dailyLabel('2026-12-07'));
  const lines = t.split('\n');
  assert.strictEqual(lines[0], 'ARCANUM XXII · 오늘의 손님 #7');
  assert.ok(lines[1].indexOf(A.rankOf(run.score)) === 0);
  assert.strictEqual(Array.from(lines[2]).length, P.nights);
  A.CARDS.forEach(function (c) { if (c.name.length > 1 && c.id !== A.XXII) assert.ok(t.indexOf(c.name) < 0, c.name); });
});

test('공유문: 오늘의 카드를 고르면 마지막 줄에 카드 이름·문구, 덱 카드 이름은 그 밖에 없음', function () {
  const run = play(3, 0, 9);
  const t = A.shareText(run, A.dailyLabel('2026-12-07'), 17);
  const lines = t.split('\n');
  assert.strictEqual(lines[lines.length - 1], '오늘의 카드: 별 · ' + A.FORTUNES[17]);
  A.CARDS.forEach(function (c) { if (c.name.length > 1 && c.id !== 17 && c.id !== A.XXII) assert.ok(t.indexOf(c.name) < 0, c.name); });
  assert.strictEqual(A.shareText(run, 'x', null), A.shareText(run, 'x'));
});

test('어제의 손님: 전날 날짜·회차, 월·해 경계', function () {
  assert.strictEqual(A.prevDate('2026-12-08'), '2026-12-07');
  assert.strictEqual(A.prevDate('2026-12-01'), '2026-11-30');
  assert.strictEqual(A.prevDate('2027-01-01'), '2026-12-31');
  assert.strictEqual(A.prevDate('2028-03-01'), '2028-02-29');
  assert.strictEqual(A.yesterdayLabel('2026-12-08'), '어제의 손님 #7');
  assert.strictEqual(A.yesterdayLabel('2027-01-01'), '어제의 손님 #31');
  // 진행 코드: 어제 날짜의 오늘의 손님 씨앗, 기록·진행 저장은 오늘의 손님에서만
  const src = require('fs').readFileSync(require('path').join(ROOT, 'src/js/60_main.js'), 'utf8');
  assert.ok(/newRun\('daily:' \+ prev\)/.test(src), '어제 씨앗');
  assert.ok(/if \(S\.mode !== 'daily' \|\| !S\.run \|\| S\.run\.status !== 'play'\) return;/.test(src), '진행 저장은 오늘의 손님만');
  assert.ok(/if \(S\.mode === 'daily'\) \{\s*store\.set\('daily\.'/.test(src), '기록은 오늘의 손님만');
});

test('오늘의 카드: 후보 3장이 서로 다르고 날짜·점수로 정해짐, 23장 모두 나올 수 있음', function () {
  const run = { score: 104, draws: 41 };
  const a = A.fortuneOptions('2026-12-08', run);
  eq(a, JSON.parse(JSON.stringify(A.fortuneOptions('2026-12-08', run))));
  assert.strictEqual(a.length, 3);
  assert.strictEqual(new Set(a).size, 3);
  a.forEach(function (id) { assert.ok(id >= 0 && id <= A.XXII, id); });
  assert.notStrictEqual(JSON.stringify(a), JSON.stringify(A.fortuneOptions('2026-12-09', run)), '날짜');
  assert.notStrictEqual(JSON.stringify(a), JSON.stringify(A.fortuneOptions('2026-12-08', { score: 105, draws: 41 })), '점수');
  const seen = new Set();
  for (let s = 0; s < 400; s++) A.fortuneOptions('2026-12-08', { score: s, draws: 30 }).forEach(function (id) { seen.add(id); });
  assert.strictEqual(seen.size, A.CARDS.length);
});

test('오늘의 카드 문구: 23개, 덕담 형식, 금지어 없음', function () {
  assert.strictEqual(A.FORTUNES.length, A.CARDS.length);
  const banned = ['판돈', '걸기', '베팅', '잭팟', '슬롯', '피', '죽', '저주', '불행', '사고', '병'];
  A.FORTUNES.forEach(function (t, i) {
    assert.ok(/ 날$/.test(t), '끝맺음 ' + t);
    banned.forEach(function (w) { assert.ok(t.indexOf(w) < 0, i + ' ' + w); });
  });
  assert.strictEqual(new Set(A.FORTUNES).size, A.FORTUNES.length, '중복');
});

test('칭호 경계', function () {
  assert.strictEqual(A.rankOf(0), '견습 점술가');
  assert.strictEqual(A.rankOf(69), '견습 점술가');
  assert.strictEqual(A.rankOf(70), '골목 점술가');
  assert.strictEqual(A.rankOf(99), '골목 점술가');
  assert.strictEqual(A.rankOf(100), '밤의 점술가');
  assert.strictEqual(A.rankOf(130), '예언자');
  assert.strictEqual(A.rankOf(174), '예언자');
  assert.strictEqual(A.rankOf(175), 'XXII를 본 자');
  assert.strictEqual(A.rankIndex(175), A.RANKS.length - 1);
  assert.strictEqual(A.rankIndex(-5), 0);
});

test('한국 시간 날짜 경계', function () {
  assert.strictEqual(A.kstDate(new Date('2026-12-06T15:00:00Z')), '2026-12-07');
  assert.strictEqual(A.kstDate(new Date('2026-12-06T14:59:59Z')), '2026-12-06');
  assert.strictEqual(A.dailyLabel('2026-12-07'), '오늘의 손님 #7');
  assert.strictEqual(A.msToNextKstDay(new Date('2026-12-06T14:00:00Z')), 3600000);
});

// ---------- 오늘의 손님 회차·기록 ----------
test('오늘의 손님 회차: 12월 1일이 #1, 해가 바뀌어도 이어짐', function () {
  assert.strictEqual(A.dailyNo('2026-12-01'), 1);
  assert.strictEqual(A.dailyNo('2026-12-21'), 21);
  assert.strictEqual(A.dailyNo('2027-01-01'), 32);
  assert.strictEqual(A.dailyLabel('2026-12-08'), '오늘의 손님 #8');
});

test('연속 기록: 다음 날이면 +1, 하루 건너뛰면 1부터, 같은 날·지난 날은 무시', function () {
  let st = A.emptyStats();
  st = A.addDaily(st, '2026-12-08', 100, 'survived');
  st = A.addDaily(st, '2026-12-09', 50, 'fell');
  st = A.addDaily(st, '2026-12-10', 130, 'survived');
  assert.strictEqual(st.cur, 3);
  assert.strictEqual(st.max, 3);
  const same = A.addDaily(st, '2026-12-10', 999, 'survived');
  eq(same, JSON.parse(JSON.stringify(st)));
  const older = A.addDaily(st, '2026-12-09', 999, 'survived');
  eq(older, JSON.parse(JSON.stringify(st)));
  st = A.addDaily(st, '2026-12-12', 80, 'survived'); // 11일 건너뜀
  assert.strictEqual(st.cur, 1);
  assert.strictEqual(st.max, 3);
  assert.strictEqual(st.played, 4);
  assert.strictEqual(st.survived, 3);
  eq(st.ranks, [1, 1, 1, 1, 0]); // 50 견습, 80 골목, 100 밤의, 130 예언자
  assert.strictEqual(st.lastRank, 1);
  // 마지막으로 받은 날이 오늘·어제면 이어짐, 그보다 전이면 0
  assert.strictEqual(A.streakNow(st, '2026-12-12'), 1);
  assert.strictEqual(A.streakNow(st, '2026-12-13'), 1);
  assert.strictEqual(A.streakNow(st, '2026-12-14'), 0);
  assert.strictEqual(A.streakNow(null, '2026-12-14'), 0);
  // 해 넘김
  const y = A.addDaily(A.addDaily(A.emptyStats(), '2026-12-31', 0, 'fell'), '2027-01-01', 0, 'fell');
  assert.strictEqual(y.cur, 2);
});

test('기록 요약: 판 기록에서 오늘의 손님만 날짜순으로 모음, 입력 원본은 그대로', function () {
  const log = [
    { mode: 'practice', date: '2026-12-08', score: 300, outcome: 'survived' },
    { mode: 'daily', date: '2026-12-09', score: 120, outcome: 'survived' },
    { mode: 'daily', date: '2026-12-08', score: 90, outcome: 'fell' },
    { mode: 'tutorial', date: '2026-12-08', score: 16, outcome: 'survived' },
    null
  ];
  const before = JSON.stringify(log);
  const st = A.statsFromLog(log);
  assert.strictEqual(JSON.stringify(log), before);
  assert.strictEqual(st.played, 2);
  assert.strictEqual(st.cur, 2);
  assert.strictEqual(st.max, 2);
  assert.strictEqual(st.survived, 1);
  assert.strictEqual(st.last, '2026-12-09');
  eq(st.ranks, [0, 1, 1, 0, 0]);
  eq(A.statsFromLog(undefined), JSON.parse(JSON.stringify(A.emptyStats())));
  // 다른 형식(v 없음) 요약은 새로 시작
  assert.strictEqual(A.addDaily({ played: 5 }, '2026-12-09', 10, 'fell').played, 1);
});

test('조정값 범위 제한', function () {
  const c = A.clampParams({ nights: 99, candles: -1, revPct: 'x', demand0: 2.4, kinds: 9, omenMax: 5 });
  assert.strictEqual(c.nights, 10);
  assert.strictEqual(c.candles, 1);
  assert.strictEqual(c.revPct, A.DEFAULTS.revPct);
  assert.strictEqual(c.demand0, 2);
  assert.strictEqual(c.kinds, A.LIMITS.kinds[1]);
  assert.ok(!('omenMax' in c)); // v0.5 저장값(흉조 한도)은 버림
  eq(A.clampParams(null), JSON.parse(JSON.stringify(A.DEFAULTS)));
});

// ---------- 화면 배치(가로·세로) ----------
function inside(r, W, H, m) { assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H, m + ' ' + JSON.stringify(r)); }
function within(r, o, m) { assert.ok(r.x >= o.x && r.y >= o.y && r.x + r.w <= o.x + o.w && r.y + r.h <= o.y + o.h, m + ' ' + JSON.stringify(r)); }
function overlap(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
function tw(t, f) { return A.textWidth(t, f || 'body'); }
// 제목 화면 수련 표시 글자 칸(가장 긴 경우: 직업 이름 + 'Lv.10' + 별 7px + '!' 표 10px)
function badgeBox() {
  const B = A.LAYOUT.badge;
  const w = Math.max.apply(null, A.BRANCHES.map(function (b) { return b.job; }).concat([A.JOB_NONE, A.JOB_ALL]).map(function (j) { return tw(j + ' Lv.10'); }));
  return { x: B.tx, y: B.ty, w: 7 + w + 10, h: 12 };
}
function textBox(t, x, y, align, f) { const w = tw(t, f); return { x: align === 'center' ? Math.floor(x - w / 2) : align === 'right' ? x - w : x, y: y, w: w, h: 12 }; }

// 표시될 수 있는 모든 카드 설명(정방향·역방향·운 결과)
function allCaptions(p) {
  const run = A.newRun('cap', p);
  const out = [A.captionText(run, null)];
  run.n.dup = 2; // 가장 긴 그림 이름 + '(두 번째)'
  A.CARDS.forEach(function (c) {
    out.push(A.captionText(run, { id: c.id, rev: false, kind: c.k, omen: null }));
    out.push(A.captionText(run, { id: c.id, rev: true, kind: 'rev', omen: 2, end: 'bust' }));
  });
  out.push(A.captionText(run, { id: 10, rev: false, kind: 'wheelUp', omen: null }));
  out.push(A.captionText(run, { id: 10, rev: false, kind: 'wheelDown', omen: 2, end: 'bust' }));
  out.push(A.captionText(run, { id: 15, rev: false, kind: 'devil', omen: 2, end: 'bust' }));
  out.push(A.captionText(run, { id: 9, rev: false, kind: 'hermit', omen: null, cleared: 2 }));
  out.push(A.captionText(run, { id: 16, rev: false, kind: 'towerMiss', omen: null }));
  return out;
}

['land', 'port'].forEach(function (o) {
  test('배치(' + o + '): 리딩 화면 영역이 화면 안, 서로 겹치지 않음', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const W = A.W;
    const H = A.H;
    const deckFull = { x: L.deck.x, y: L.deck.y - 6, w: L.deck.w + 2, h: L.deck.h + 8 }; // 위 6px: 남은 장 수
    const regions = {
      guest: L.guest,
      meter: { x: L.meter.x, y: L.meter.y, w: L.meter.w, h: 12 },
      omen: { x: L.omen.x, y: L.omen.y, w: L.omen.w, h: 14 },
      deck: deckFull,
      row: { x: L.row.x, y: L.row.y, w: L.row.w, h: L.row.h + 1 },
      draw: L.btnDraw,
      stop: L.btnStop,
      hint: { x: L.hint.x - L.hint.w / 2, y: L.hint.y, w: L.hint.w, h: 12 },
      caption: L.caption,
      track: (function () { const t = A.trackRects(7, L.track, L.track.y); return { x: t[0].x, y: t[0].y, w: t[6].x + t[6].w - t[0].x, h: L.track.ch }; })()
    };
    if (L.rulesNote && !L.rulesNote.tutorialOnly) regions.rules = { x: 0, y: L.rulesNote.y, w: W, h: 36 };
    if (L.rulesNote) inside({ x: 0, y: L.rulesNote.y, w: W, h: 36 }, W, H, '규칙 요약');
    const keys = Object.keys(regions);
    keys.forEach(function (k, i) {
      inside(regions[k], W, H, k);
      keys.forEach(function (k2, j) { if (j > i) assert.ok(!overlap(regions[k], regions[k2]), k + '와 ' + k2 + ' 겹침'); });
    });
    // 다음 방향 표시 줄은 카드 더미 아래, 버튼·안내와 겹치지 않음
    assert.ok(L.peek.y >= L.deck.y + L.deck.h, '다음 표시 위치');
    const peekBox = textBox(A.T.upright, L.deck.x + L.deck.w / 2, L.peek.y, 'center');
    inside(peekBox, W, H, '다음 표시');
    ['draw', 'stop', 'hint', 'caption', 'row'].forEach(function (k) { assert.ok(!overlap(peekBox, regions[k]), '다음 표시·' + k + ' 겹침'); });
    // 카드 줄: 23장까지 줄 폭 안
    for (let n = 1; n <= 23; n++) A.rowRects(n).forEach(function (r) { within(r, L.row, '카드 ' + n + '장'); });
    // 밤 수 1~10에서 진행표가 화면 안
    for (let n = 1; n <= 10; n++) A.trackRects(n, L.track, L.track.y).forEach(function (r) { inside(r, W, H, '진행표 ' + n); });
    // 알림 창·버튼
    inside(L.banner, W, H, '알림 창');
    within(L.banner.btn, L.banner, '알림 버튼');
  });

  test('배치(' + o + '): 머리줄 글자·촛불·소리 표시 겹침 없음', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const labels = [A.dailyLabel('2029-12-31'), A.yesterdayLabel('2029-12-31'), A.T.practiceLabel + 'abc123', A.T.tutorialLabel];
    const label = { x: L.label.x, y: L.label.y, w: Math.max.apply(null, labels.map(function (t) { return tw(t); })), h: 12 };
    const step = A.candleStep(A.LIMITS.candles[1]);
    const candles = { x: L.candles.x, y: 1, w: 22 + step * (A.LIMITS.candles[1] - 1) + 3, h: 12 };
    assert.ok(candles.x + candles.w <= L.candles.maxX + 1, '촛불 최대 개수');
    const night = textBox(A.T.night + ' 10/10', L.nightTxt.x, L.nightTxt.y);
    const score = textBox(A.T.score + ' 999', L.score.x, L.score.y, 'right');
    const sound = A.soundRect('play');
    const items = { label: label, candles: candles, night: night, score: score, sound: sound };
    const keys = Object.keys(items);
    keys.forEach(function (k, i) {
      inside(items[k], A.W, A.H, k);
      keys.forEach(function (k2, j) { if (j > i) assert.ok(!overlap(items[k], items[k2]), k + '와 ' + k2 + ' 겹침'); });
    });
    // 세로: 밤·점수 줄이 손님 칸 아래, 빛 막대 위
    if (o === 'port') assert.ok(night.y >= L.guest.y + L.guest.h && night.y + 12 <= L.meter.y, '세로 밤 줄');
    else { assert.ok(night.y + 12 <= 15 && score.y + 12 <= 15, '가로 머리줄'); }
  });

  test('배치(' + o + '): 글자가 칸 안에 들어감(손님 말, 카드 설명, 안내, 알림, 빛 막대)', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    // 손님 이름·말
    A.GUESTS.concat([A.FINAL_GUEST, A.TUTOR_GUEST]).forEach(function (g) {
      assert.ok(L.gName.x + tw(g.name, 'bold') <= L.guest.x + L.guest.w - 2, g.name);
      assert.ok(A.wrap(g.ask, L.gSay.w, 'body').length <= L.gSay.lines, g.ask);
    });
    Object.keys(A.SAY).forEach(function (k) { assert.ok(A.wrap(A.SAY[k], L.gSay.w, 'body').length <= L.gSay.lines, A.SAY[k]); });
    // 새 사건 말·제4의 벽 말: 가장 긴 값으로 채워도 말풍선 줄 수 안
    [A.SAY.prophecy.replace('{k}', 12), A.SAY.short.replace('{d}', 12)].forEach(function (t) { assert.ok(A.wrap(t, L.gSay.w, 'body').length <= L.gSay.lines, t); });
    const longJob = A.BRANCHES.map(function (b) { return b.job; }).concat(['대점술사', '수련생']).sort(function (a, b) { return tw(b) - tw(a); })[0];
    const fills = { '{n}': '300', '{s}': '999', '{t}': '새벽 12시 59분', '{job}': longJob + ' Lv.10' };
    Object.keys(A.META).forEach(function (k) {
      if (!Array.isArray(A.META[k])) return;
      A.META[k].forEach(function (t) {
        const full = Object.keys(fills).reduce(function (x, f) { return x.replace(f, fills[f]); }, t);
        assert.ok(A.wrap(full, L.gSay.w, 'body').length <= L.gSay.lines, full);
      });
    });
    // 드문 제목 화면: 메뉴 글자 '들어오세요'가 버튼 안
    A.menuRects().forEach(function (r) { assert.ok(tw(A.T.ghostLabel, 'bold') <= r.w - 6, A.T.ghostLabel); });
    assert.ok(L.gSay.y + L.gSay.lines * 12 <= L.guest.y + L.guest.h, '손님 말 줄 수');
    assert.ok(L.gSay.x + L.gSay.w <= L.guest.x + L.guest.w, '손님 말 폭');
    // 카드 설명(조정값 극단 포함)
    [P, A.clampParams({ kinds: 2 })].forEach(function (p) {
      allCaptions(p).forEach(function (t) { assert.ok(A.wrap(t, L.caption.w - 8, 'body').length <= L.caption.lines, t); });
    });
    // 튜토리얼 안내: 단계마다 실제 값으로 채운 글이 상자 줄 수 안, 상자는 버튼·카드 더미·카드 줄·손님 칸과 겹치지 않음
    walkTutor(function (st, S) {
      const lines = A.tutorLines(st, S.run);
      assert.ok(lines.length <= L.coach.lines, '튜토리얼 ' + lines.length + '줄: ' + A.tutorText(st, S.run));
      A.tutorTargets(st, S).forEach(function (r) { inside(r, A.W, A.H, '비출 곳'); assert.ok(!overlap(r, L.coach), '비출 곳·안내 상자 겹침 ' + st.at); });
    });
    const CB = L.coach;
    inside(CB, A.W, A.H, '안내 상자');
    assert.ok(14 + L.coach.lines * 12 + 13 <= CB.h, '안내 상자 높이');
    [L.btnDraw, L.btnStop, L.deck, L.row, L.guest, { x: L.meter.x, y: L.meter.y, w: L.meter.w, h: 12 }].forEach(function (r) { assert.ok(!overlap(CB, r), '안내 상자 겹침 ' + JSON.stringify(r)); });
    const sk = A.tutorSkipRect();
    within(sk, CB, '건너뛰기');
    assert.ok(CB.x + 9 + tw(A.T.tutorialLabel, 'bold') + tw('16/16') + 4 <= sk.x, '튜토리얼 제목·건너뛰기 겹침');
    assert.ok(tw(A.T.tutorNext) <= CB.w - 10, '계속 안내');
    assert.ok(L.caption.h >= L.caption.lines * 12 + 1, '설명 칸 높이');
    // 안내 한 줄
    [A.T.hintNeed.replace('{n}', 10), A.T.hintReady.replace('{s}', 132).replace('{k}', 3), A.T.hintReadyMoon.replace('{k}', 3), A.T.hintDanger.replace('{n}', 4), A.T.hintWait].forEach(function (t) {
      assert.ok(tw(t) <= L.hint.w, t + ' ' + tw(t));
      inside(textBox(t, L.hint.x, L.hint.y, 'center'), A.W, A.H, t);
    });
    // 버튼 글자
    assert.ok(tw(A.T.draw, 'bold') <= L.btnDraw.w - 4, '뒤집기 버튼');
    assert.ok(tw(A.T.stop, 'bold') <= L.btnStop.w - 4, '멈추기 버튼');
    [A.T.nextNight, A.T.toResult, A.T.startReal].forEach(function (t) { assert.ok(tw(t, 'bold') <= L.banner.btn.w - 4, t); });
    // 알림 글자
    [A.T.winNight, A.T.bustNight, A.T.bustXXII, A.T.bustEmpty].forEach(function (t) { assert.ok(tw(t, 'bold') <= L.banner.w - 6, t); });
    [A.T.candleOut, A.T.allOut].forEach(function (t) { assert.ok(tw(t) <= L.banner.w - 6, t); });
    // 계산식(가장 긴 경우): 목표 빛 12 + 초과 빛 40×3 = 132 / 목표 빛 12의 절반 = 6 / 촛불이 흔들리는 밤
    [A.T.want + ' 12 + ' + A.T.over + ' 40×3 = 132', '(' + A.T.want + ' 12 + ' + A.T.over + ' 40×2) ×2 = 184', A.T.want + ' 12' + A.T.half + ' = 6', A.T.evFlicker + ' = 0'].forEach(function (t) { assert.ok(tw(t) <= L.banner.w - 8, t + ' ' + tw(t)); });
    // 밤의 사건 안내 창: 이름·효과·분위기 줄이 창 안, 버튼 위
    A.EVENT_KINDS.forEach(function (k) {
      const e = A.eventInfo(k);
      assert.ok(tw(e.name, 'bold') <= L.banner.w - 8, e.name);
      [e.fx, e.mood].forEach(function (t) { assert.ok(tw(t) <= L.banner.w - 8, t + ' ' + tw(t)); });
      assert.ok(A.wrap(A.eventCaption(k), L.caption.w - 8, 'body').length <= L.caption.lines, A.eventCaption(k));
    });
    assert.ok(A.EVENT_LINES.name + 14 <= A.EVENT_LINES.fx && A.EVENT_LINES.fx + 12 <= A.EVENT_LINES.mood, '사건 안내 줄 간격');
    assert.ok(L.banner.y + A.EVENT_LINES.mood + 12 + 2 <= L.banner.btn.y, '사건 안내 글자·버튼 겹침');
    assert.ok(tw(A.T.evOk, 'bold') <= L.banner.btn.w - 4, '확인 버튼');
    [A.T.hintNeed2x.replace('{n}', 10), A.T.hintReady2x.replace('{s}', 184), A.T.hintVeil.replace('{a}', 10).replace('{b}', 13), A.T.hintForetold].forEach(function (t) { assert.ok(tw(t) <= L.hint.w, t + ' ' + tw(t)); });
    // 새 사건: 큰 값(목표 빛 10~13, 12장째)으로 채운 안내 창·설명 줄
    const big = { n: { event: null, veil: { lo: 10, hi: 13 }, foretell: 12 } };
    ['veil', 'prophecy'].forEach(function (k) {
      big.n.event = k;
      const e = A.eventInfo(k, big);
      [e.fx, e.mood].forEach(function (t) { assert.ok(tw(t) <= L.banner.w - 8, t + ' ' + tw(t)); });
      assert.ok(A.wrap(A.eventCaption(k, big), L.caption.w - 8, 'body').length <= L.caption.lines, A.eventCaption(k, big));
    });
    [A.T.bustShort, A.T.winForetold].forEach(function (t) { assert.ok(tw(t, 'bold') <= L.banner.w - 6, t); });
    const halfLine = '(' + A.T.want + ' 12 + ' + A.T.over + ' 40×2) ÷2 = 46';
    assert.ok(tw(halfLine) <= L.banner.w - 8, halfLine);
    assert.ok(tw(A.T.glitchStop, 'bold') <= L.btnStop.w - 4, '글자 장난 버튼');
    // 속삭임 띠·이름: 카드 더미 폭 안
    [A.T.upright + '?', A.T.reversed + '?'].forEach(function (t) { assert.ok(tw(t) <= L.deck.w - 2, t); });
    assert.ok(tw(A.T.whisperTag) <= L.deck.w + 8, '속삭임 이름');
    assert.ok(tw(A.meterLabel({ light: 13, mult: 1, demand: 13, veil: { lo: 12, hi: 15 }, status: 'draw' })) + 4 + 15 * 5 <= L.meter.w + 30, '빛 막대 ?');
    // 덮침: 배율별 잘라 낼 영역이 키아트(320×180) 안
    [0, 100, 200, 600].forEach(function (t) {
      const k = A.scareStep(t);
      const c = A.scareCrop(k);
      assert.ok(c.sx >= 0 && c.sy >= 0 && c.sx + c.w <= 320 && c.sy + c.h <= 180, '덮침 ' + t + ' ' + JSON.stringify(c));
      assert.ok(c.w * k >= A.W && c.h * k >= A.H, '덮침 화면 채움');
    });
    assert.ok(L.banner.y + 7 + 14 <= L.banner.y + 22, '알림 제목·계산식 겹침');
    assert.ok(L.banner.y + 34 + 12 + 2 <= L.banner.btn.y, '알림 글자·버튼 겹침');
    if (o === 'port') assert.ok(L.banner.y + L.banner.h <= L.btnDraw.y, '알림 창·뒤집기 버튼 겹침(세로는 버튼 위에 놓임)');
    // 빛 막대: 마지막 밤 요구치(기본 10)가 글자 뒤에 다 들어감
    const label = A.T.light + ' 20/10';
    assert.ok(tw(label) + 4 + 10 * 5 + tw('×2') + 2 <= L.meter.w, '빛 막대');
    // 흉조 칸: 그림 종류 최대치까지 12×12 칸이 흉조 영역 안
    for (let i = 0; i < A.LIMITS.kinds[1]; i++) {
      const r = A.omenRect(i);
      assert.ok(r.x >= L.omen.x + tw(A.T.omen) + 1 && r.x + r.w <= L.omen.x + L.omen.w && r.w === 12, '흉조 칸 ' + i);
      inside(r, A.W, A.H, '흉조 칸 ' + i);
    }
    assert.ok(tw(A.T.omen) <= 21, '흉조 글자');
    // 카드 뒷면 '?'·역방향 띠·카드 이름
    assert.ok(tw(A.T.reversed) <= 30, '역방향 띠');
    // 규칙 요약(세로)
    if (L.rulesNote) [A.T.rule1, A.T.rule2.replace('{n}', 5), A.T.rule3].forEach(function (t) { assert.ok(tw(t) <= A.W - 4, t); });
    // 진행표 칸 글자
    assert.ok(tw('+99') <= L.track.cw - 2, '진행표 점수');
    if (L.track.cw >= 30) assert.ok(tw(A.T.night + '7') <= L.track.cw - 2 && tw('XXII') <= L.track.cw - 2, '진행표 밤 글자');
  });

  test('배치(' + o + '): 제목·결과 화면', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const W = A.W;
    const H = A.H;
    const art = L.title.art;
    const src = A.ART.s.keyart;
    assert.ok(art.sx >= 0 && art.sy >= 0 && art.sx + art.w <= src[2] && art.sy + art.h <= src[3], '키아트 자르기');
    inside({ x: art.x, y: art.y, w: art.w, h: art.h }, W, H, '키아트');
    // 초상 자르기(평소·두 배 확대)가 키아트 원본 안
    const R = L.portrait;
    assert.ok(R.sx + R.w <= src[2] && R.sy + R.h <= src[3], '초상 자르기');
    assert.ok(R.zx + R.w / 2 + 1 <= src[2] && R.zy + R.h / 2 <= src[3], '초상 확대');
    within({ x: R.x, y: R.y, w: R.w, h: R.h }, L.guest, '초상');
    const menus = A.menuRects();
    menus.forEach(function (r, i) {
      inside(r, W, H, '메뉴 ' + i);
      if (L.title.panel) within(r, L.title.panel, '메뉴 판 ' + i);
      else assert.ok(r.y >= art.y + art.h, '메뉴가 키아트와 겹침');
      menus.forEach(function (q, j) { if (j > i) assert.ok(!overlap(r, q), '메뉴 겹침'); });
    });
    // 메뉴 4개. 오늘의 손님은 마친 날 글자 뒤에 확인 표시(2px 띄우고 7px)
    assert.strictEqual(menus.length, 4, '메뉴 수');
    assert.ok(tw(A.T.daily, 'bold') + 9 <= menus[0].w - 6, '메뉴 글자(확인 표시 포함)');
    [A.T.yesterday, A.T.practice, A.T.learn].forEach(function (t, i) { assert.ok(tw(t, 'bold') <= menus[i + 1].w - 6, t); });
    const F = L.foot;
    const verW = tw(A.VERSION + ' · ' + A.T.stage);
    const cntW = tw(A.T.nextGuest + ' 00:00:00');
    const rows = [
      textBox(A.VERSION + ' · ' + A.T.stage, F.vx, F.vy, F.vAlign),
      { x: Math.floor(W / 2 - cntW / 2), y: L.title.countY, w: cntW, h: 12 },
      badgeBox()
    ];
    assert.ok(verW > 0);
    // 수련 표시: 글자가 누름 칸 가로 안, 누름 칸은 메뉴·링크·버전 칸과 겹치지 않음
    const bb = badgeBox();
    const br = A.badgeRect();
    inside(br, W, H, '수련 표시 칸');
    assert.ok(bb.x >= br.x && bb.x + bb.w <= br.x + br.w, '수련 표시 글자 폭');
    menus.concat([A.githubRect(), A.statsLinkRect(), A.soundRect('title'), A.versionRect()]).forEach(function (r) { assert.ok(!overlap(br, r), '수련 표시 칸 겹침 ' + JSON.stringify(r)); });
    rows.forEach(function (r, i) {
      inside(r, W, H, '아랫줄 ' + i);
      rows.forEach(function (q, j) { if (j > i) assert.ok(!overlap(r, q), '아랫줄 겹침 ' + i + ',' + j); });
      menus.forEach(function (m) { assert.ok(!overlap(r, m), '아랫줄·메뉴 겹침 ' + i); });
    });
    inside(A.versionRect(), W, H, '버전 표시');
    menus.forEach(function (m) { assert.ok(!overlap(A.versionRect(), m), '버전 칸·메뉴 겹침'); });
    const gh = A.githubRect();
    inside(gh, W, H, 'GitHub 링크');
    assert.ok(tw(A.T.github) + 9 <= gh.w - 2, 'GitHub 글자 폭');
    [A.soundRect('title'), A.soundRect('play')].forEach(function (r) { inside(r, W, H, '소리 표시'); });
    menus.concat(rows).concat([A.versionRect(), A.soundRect('title')]).forEach(function (r) { assert.ok(!overlap(gh, r), 'GitHub 링크 겹침 ' + JSON.stringify(r)); });
    menus.concat(rows).forEach(function (r) { assert.ok(!overlap(A.soundRect('title'), r), '소리 표시 겹침(제목)'); });
    const titleText = { x: 71 - art.sx + art.x, y: 8 - art.sy + art.y, w: 180, h: 29 };
    [gh, A.soundRect('title')].forEach(function (r) { assert.ok(!overlap(r, titleText), '키아트 제목과 겹침 ' + JSON.stringify(r)); });
    // 결과 창: 글자 줄 순서·폭, 진행표, 버튼
    const Rs = L.result;
    inside(Rs, W, H, '결과 창');
    const ys = [Rs.title, Rs.rank, Rs.score, Rs.track, Rs.stats, Rs.more];
    for (let i = 1; i < ys.length; i++) assert.ok(ys[i] >= ys[i - 1] + 12, '결과 줄 간격 ' + i);
    assert.ok(Rs.stats >= Rs.track + Rs.ch + 2, '결과 진행표·통계 겹침');
    for (let n = 1; n <= A.LIMITS.nights[1]; n++) A.trackRects(n, { cw: Rs.cw, ch: Rs.ch, gap: Rs.gap }, Rs.y + Rs.track, Rs.w - 8).forEach(function (r, i) { within(r, Rs, '결과 진행표 ' + i); });
    ['survived', 'fell', 'swallowed'].forEach(function (k) { assert.ok(tw(A.T[k], 'bold') <= Rs.w - 6, A.T[k]); });
    A.RANKS.forEach(function (q) { assert.ok(tw(q[1]) <= Rs.w - 6, q[1]); });
    const longStreak = A.streakLine({ cur: 999, max: 999, last: '2026-12-08' }, '2026-12-08');
    // 아랫줄이 가장 많은 경우: 남은 촛불·XXII 카드·연속·다음 손님까지
    const full = A.resultMore({ bonus: 60, xxii: 'rev' }, { mode: 'daily', stats: A.emptyStats() });
    assert.strictEqual(full.length, 4);
    assert.strictEqual(A.resultMore({ bonus: 0, xxii: null }, { mode: 'practice' }).length, 0);
    // 어제의 손님: 어제 받은 점수가 있으면 한 줄 더(최대 3줄)
    assert.strictEqual(A.resultMore({ bonus: 60, xxii: 'rev' }, { mode: 'yesterday', prevScore: 120 }).length, 3);
    assert.strictEqual(A.resultMore({ bonus: 0, xxii: null }, { mode: 'yesterday', prevScore: null }).length, 0);
    assert.ok(tw(A.T.ydayMine + ' 999') <= Rs.w - 6, '어제 내 점수');
    [A.T.drawn + ' 99장 · ' + A.T.candle + ' 6/6', A.T.bonus + ' +60', A.T.xxiiLine + ': ' + A.T.reversed, longStreak, A.T.nextGuest + ' 00:00:00'].forEach(function (t) { assert.ok(tw(t) <= Rs.w - 6, t); });
    A.resultRects().forEach(function (r, i) {
      within(r, Rs, '결과 버튼 ' + i);
      A.resultRects().forEach(function (q, j) { if (j > i) assert.ok(!overlap(r, q), '결과 버튼 겹침'); });
      assert.ok(r.y >= Rs.y + Rs.more + 4 * 12, '결과 버튼이 글자와 겹침(아랫줄 최대 4줄)');
    });
    [A.T.copy, A.T.practice, A.T.home].forEach(function (t) { assert.ok(tw(t, 'bold') <= L.resBtn.w - 4, t); });
    // 기록 링크(제목 화면): 화면 안, 다른 요소·키아트 제목과 겹치지 않음
    const sl = A.statsLinkRect();
    inside(sl, W, H, '기록 링크');
    assert.ok(tw(A.T.stats) + 9 <= sl.w - 2, '기록 글자 폭');
    menus.concat(rows).concat([A.versionRect(), A.soundRect('title'), gh, titleText]).forEach(function (r) { assert.ok(!overlap(sl, r), '기록 링크 겹침 ' + JSON.stringify(r)); });
  });

  test('배치(' + o + '): 오늘의 카드 창(카드 3장·문구·버튼)이 창 안, 서로 겹치지 않음', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const F = L.fortune;
    const R = F.panel;
    inside(R, A.W, A.H, '오늘의 카드 창');
    const room = R.w - 8;
    [[A.T.fortuneTitle, 'bold'], [A.T.fortunePick, 'body'], [A.T.fortuneNote, 'body']].forEach(function (q) { assert.ok(tw(q[0], q[1]) <= room, q[0]); });
    assert.ok(F.sub >= F.title + 14, '제목·안내 줄');
    const cards = A.fortuneRects();
    const btn = A.fortuneBtnRect();
    within(btn, R, '결과 보기 버튼');
    assert.ok(tw(A.T.toResult, 'bold') <= btn.w - 4, '버튼 글자');
    cards.forEach(function (c, i) {
      within({ x: c.x, y: c.y - 2, w: c.w + 2, h: c.h + 4 }, R, '카드 ' + i + '(들림·그림자 포함)');
      assert.ok(c.y - 2 >= F.sub + 12, '안내 줄·카드 겹침');
      assert.ok(!overlap(A.grow(btn), c), '버튼·카드 겹침');
    });
    // 카드를 누른 곳마다 한 장으로 판정(겹친 세로 화면 포함)
    cards.forEach(function (c, i) { assert.strictEqual(A.fortuneHit({ x: c.x + 3, y: c.y + 10 }), i, '판정 ' + i); });
    assert.strictEqual(A.fortuneHit({ x: R.x + 1, y: R.y + 1 }), -1);
    const cardBottom = cards[0].y + cards[0].h + 2;
    A.CARDS.forEach(function (c) {
      const t = A.fortuneText(c.id);
      if (t.one) {
        assert.ok(tw(t.name, 'bold') + tw(t.rest) <= room, '한 줄 ' + c.name);
        assert.ok(F.line >= cardBottom && F.line + 12 <= btn.y - A.HIT_PAD.y, '문구 줄 위치');
      } else {
        assert.ok(tw(t.name, 'bold') <= room, '이름 ' + c.name);
        assert.ok(t.lines.length <= 2, '문구 2줄 이하 ' + c.name);
        assert.ok(F.name >= cardBottom && F.line >= F.name + 14, '이름 줄 위치');
        assert.ok(F.line + t.lines.length * 12 <= btn.y - A.HIT_PAD.y, '문구·버튼 겹침 ' + c.name);
      }
    });
  });

  test('배치(' + o + '): 기록 화면 숫자·칭호 막대·버튼이 창 안', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const R = L.result;
    const C = L.statsScr;
    const st = { v: 1, played: 999, survived: 999, cur: 999, max: 999, last: '2026-12-08', lastRank: 4, ranks: [999, 1, 0, 5, 999] };
    assert.ok(tw(A.T.statsTitle, 'bold') <= R.w - 6, '기록 제목');
    const cells = A.statsCells(st, '2026-12-08');
    assert.strictEqual(cells.length, 4);
    const boxes = cells.map(function (c, i) {
      const pos = A.statsCellPos(i);
      const w = Math.max(tw(c[0], 'bold'), tw(c[1]));
      const b = { x: Math.floor(pos.x - w / 2), y: pos.y, w: w, h: C.lab - C.num + 12 };
      within(b, R, '숫자 칸 ' + i);
      assert.ok(w <= Math.floor(R.w / C.cols) - 4, '숫자 칸 폭 ' + c[1]);
      return b;
    });
    boxes.forEach(function (b, i) { boxes.forEach(function (q, j) { if (j > i) assert.ok(!overlap(b, q), '숫자 칸 겹침'); }); });
    boxes.forEach(function (b) { assert.ok(b.y + b.h <= R.y + C.line, '숫자 칸·구분선 겹침'); });
    assert.ok(R.y + C.title + 14 <= R.y + C.num, '제목·숫자 겹침');
    const most = Math.max.apply(null, st.ranks);
    A.RANKS.forEach(function (q, i) {
      const b = A.statsBar(i, st.ranks[i], most);
      assert.ok(b.y - 3 >= R.y + C.line + 1, '막대가 구분선 위로');
      within({ x: b.nameX - tw(q[1]), y: b.y - 3, w: tw(q[1]), h: 12 }, R, '칭호 이름 ' + q[1]);
      assert.ok(b.nameX + 2 <= b.x, '칭호 이름·막대 겹침');
      within({ x: b.x, y: b.y, w: b.w + 3 + tw('999'), h: b.h }, R, '막대 ' + i);
    });
    assert.ok(A.statsBar(0, 0, 0).w === 0 && A.statsBar(0, 1, 999).w >= 2, '막대 최소 폭');
    // 계산식 한 줄(성공) 위치도 제목·버튼 사이
    assert.ok(L.banner.y + 28 + 12 <= L.banner.btn.y, '성공 알림 계산식·버튼 겹침');
    const lastBar = A.statsBar(A.RANKS.length - 1, 1, 1);
    const back = A.statsBackRect();
    within(back, R, '돌아가기 버튼');
    assert.ok(tw(A.T.back, 'bold') <= back.w - 4, '돌아가기 글자');
    assert.ok(lastBar.y + 12 <= R.y + C.empty, '막대·빈 기록 안내 겹침');
    const emptyLines = A.wrap(A.T.statsEmpty, R.w - 12, 'body');
    assert.ok(R.y + C.empty + emptyLines.length * 12 <= back.y, '빈 기록 안내·버튼 겹침');
    assert.ok(back.y >= lastBar.y + 12, '막대·버튼 겹침');
  });
});
// ---------- 누름 칸·일시 정지 창(v0.8) ----------
// 휴대폰 배율: 세로 2배, 가로 약 1.67배(주소창 있는 가로 화면). WCAG 2.2 최소 누름 칸 24 CSS px
const PHONE_SCALE = { land: 5 / 3, port: 2 };
['land', 'port'].forEach(function (o) {
  test('누름 칸(' + o + '): 큰 버튼 여유 포함 22px 이상, 아이콘·링크 15px 이상, 같은 화면끼리 겹치지 않음', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const noOverlap = function (list, m) {
      list.forEach(function (a, i) { list.forEach(function (b, j) { if (j > i) assert.ok(!overlap(a, b), m + ' ' + i + '·' + j + ' ' + JSON.stringify([a, b])); }); });
    };
    const big = A.menuRects().concat(A.resultRects(), A.pauseRects(), [L.btnDraw, L.btnStop, A.bannerBtnRect(), A.statsBackRect()]).map(A.grow);
    big.forEach(function (r) { assert.ok(r.h >= 22, '큰 버튼 높이 ' + JSON.stringify(r)); assert.ok(r.h * PHONE_SCALE[o] >= 36, '휴대폰 큰 버튼'); });
    const longLabel = A.dailyLabel('2027-11-30');
    const small = [A.githubRect(), A.statsLinkRect(), A.soundRect('title'), A.soundRect('play'), A.pauseBtnRect(longLabel)];
    small.forEach(function (r) {
      inside(r, A.W, A.H, '작은 누름 칸');
      assert.ok(r.w >= 15 && r.h >= 15, '작은 누름 칸 15px ' + JSON.stringify(r));
      assert.ok(Math.min(r.w, r.h) * PHONE_SCALE[o] >= 24, '휴대폰 24 CSS px');
    });
    noOverlap(A.menuRects().map(A.grow).concat([A.githubRect(), A.statsLinkRect(), A.soundRect('title')]), '제목');
    noOverlap([A.grow(L.btnDraw), A.grow(L.btnStop), A.deckRect(), A.soundRect('play'), A.pauseBtnRect(longLabel)], '리딩');
    noOverlap(A.resultRects().map(A.grow), '결과');
    noOverlap(A.pauseRects().map(A.grow), '일시 정지');
    // 아이콘 그림(9×8)이 칸 안 가운데
    assert.ok(A.soundRect('title').w >= 13 && A.soundRect('play').h >= 12, '소리 그림 들어감');
  });

  test('일시 정지 창(' + o + '): 글자·버튼이 창 안, 줄끼리 겹치지 않음, 메뉴 버튼이 머리줄 다른 글자와 안 겹침', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const R = L.pause;
    inside(R, A.W, A.H, '일시 정지 창');
    const room = R.w - 8;
    assert.ok(tw(A.T.pauseTitle, 'bold') <= room && tw(A.T.pausePeek, 'bold') <= room, '제목');
    assert.ok(R.y - 6 >= 14, '침범 눈이 머리줄 아래');
    [A.T.rule1, A.T.rule2, A.T.rule3].forEach(function (t) { assert.ok(tw(t) <= room, t); });
    assert.ok(R.rules + 3 * 12 <= R.line, '규칙·구분선');
    const btns = A.pauseRects();
    [A.T.pauseDaily, A.T.pausePractice, A.T.pauseTutorial, A.T.pauseYesterday].forEach(function (t) {
      const lines = A.wrap(t, R.w - 14, 'body');
      assert.ok(lines.length <= 2, '안내 2줄 이하 ' + t);
      assert.ok(R.y + R.note + lines.length * 12 <= btns[0].y, '안내·버튼 ' + t);
    });
    // 키 안내는 버튼 아래(터치 기기에서 빠져도 가운데가 비지 않음)
    assert.ok(tw(A.T.pauseKeys) <= room, '키 안내');
    const keys = { x: R.x + 4, y: R.y + R.keys, w: R.w - 8, h: 12 };
    within(keys, R, '키 안내 줄');
    btns.forEach(function (b) {
      within(b, R, '일시 정지 버튼');
      within(b, A.pausePanel(false), '일시 정지 버튼(터치, 키 줄 없음)');
      assert.ok(!overlap(b, keys), '키 줄·버튼 겹침');
    });
    assert.ok(A.pausePanel(false).h < R.h, '터치 창이 더 짧음');
    [A.T.resume, A.T.soundOn, A.T.soundOff, A.T.quit].forEach(function (t) { assert.ok(tw(t, 'bold') <= btns[0].w - 4, t); });
    // 머리줄: 메뉴 버튼(아이콘+판 이름)이 밤·촛불 글자 앞에서 끝남
    const nextX = o === 'land' ? L.nightTxt.x : L.candles.x;
    [A.dailyLabel('2027-11-30'), A.yesterdayLabel('2027-11-30'), A.T.practiceLabel + 'abc123', A.T.tutorialLabel].forEach(function (lab) {
      const r = A.pauseBtnRect(lab);
      assert.ok(r.x + r.w <= nextX, '메뉴 버튼·머리줄 겹침 ' + lab);
    });
    // 작은 화면 안내(가로 제목 아랫줄 왼쪽, 버전 자리)와 남은 시간(오른쪽)이 겹치지 않음
    // 작은 화면 아랫줄: 왼쪽 수련 표시, 오늘 마친 날은 안내 가운데·남은 시간 오른쪽, 마치기 전은 안내 오른쪽
    if (L.smallHint) {
      const F = L.foot;
      const bb = badgeBox();
      const cb = textBox(A.T.nextGuest + ' 00:00:00', F.dx, F.dy, F.dAlign);
      [[textBox(A.T.bigger, F.hx, F.vy, 'center'), cb], [textBox(A.T.bigger, F.vx, F.vy, F.vAlign)]].forEach(function (set) {
        const all = [bb].concat(set);
        all.forEach(function (r, i) {
          inside(r, A.W, A.H, '작은 화면 아랫줄 ' + i);
          all.forEach(function (q, j) { if (j > i) assert.ok(!overlap(r, q), '작은 화면 아랫줄 겹침 ' + i + ',' + j); });
          A.menuRects().forEach(function (m) { assert.ok(!overlap(r, m), '아랫줄·메뉴 겹침'); });
        });
      });
    }
  });
});
A.setOrientation('land');

// 가독성: 정보 글자 색은 바탕(잉크)과 대비 4.5:1 이상(WCAG 2.2 AA). 비활성·장식 글자만 예외
function lum(h) {
  return [1, 3, 5].map(function (i) { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); })
    .reduce(function (s, c, i) { return s + c * [0.2126, 0.7152, 0.0722][i]; }, 0);
}
function contrast(a, b) { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
test('가독성: 정보 글자 색(뼈·크림·금·재·불꽃)은 잉크 바탕에서 4.5:1 이상, 창 뒤는 네 칸 중 세 칸 점묘', function () {
  const C = A.PAL;
  ['bone', 'cream', 'gold', 'ash', 'flame'].forEach(function (k) { assert.ok(contrast(C[k], C.ink) >= 4.5, k + ' ' + contrast(C[k], C.ink).toFixed(2)); });
  assert.ok(contrast(C.slate, C.ink) >= 3, '비활성 버튼 글자 3:1');
  const src = require('fs').readFileSync(require('path').join(ROOT, 'src/js/50_view.js'), 'utf8');
  assert.ok(/function dim\(ctx\) \{ FX\.dither\(ctx, 0, 0, A\.W, A\.H, P\.void, 75\)/.test(src), '창 뒤 점묘 75');
  // 짙은 보라(dusk)는 글자에 쓰지 않음(장식 밑줄·빈 칸 표시만)
  const textDusk = src.split('\n').filter(function (l) { return /drawText\(/.test(l) && /P\.dusk/.test(l); });
  assert.ok(textDusk.length <= 3, '짙은 보라 글자 ' + textDusk.length + '곳: ' + textDusk.join(' | '));
});

test('멈추기 불가 표시: 0.24초 동안 좌우 1px 흔들림, 그 뒤 멈춤', function () {
  const S = { deny: 1000 };
  assert.ok([1, -1].indexOf(A.denyShake(S, 1010)) >= 0 && [1, -1].indexOf(A.denyShake(S, 1050)) >= 0);
  assert.notStrictEqual(A.denyShake(S, 1010), A.denyShake(S, 1050), '번갈아 흔들림');
  assert.strictEqual(A.denyShake(S, 1240), 0);
  assert.strictEqual(A.denyShake({ deny: 0 }, 50), 0);
  assert.ok(A.DENY_MS > 240, '안내 줄 깜박임이 흔들림보다 김');
});

A.setOrientation('land');

test('음악: 악보 음 이름 해석·음역, 곡 4개', function () {
  const M = A.Music;
  const D = M.DATA;
  const range = function (n, lo, hi, m) { const v = M.midi(n); assert.ok(v >= lo && v <= hi, m + ' ' + n); };
  D.TITLE_CH.forEach(function (c) { range(c.b, 33, 52, '제목 베이스'); if (c.f) range(c.f, 33, 55, '제목 5음'); c.v.forEach(function (n) { range(n, 48, 72, '제목 화음'); }); });
  D.TITLE_MEL.forEach(function (bar) {
    let end = 0;
    bar.forEach(function (m) { range(m[1], 60, 84, '제목 선율'); assert.ok(m[0] >= end, '선율 겹침'); end = m[0] + m[2]; });
    assert.ok(end <= 4, '한 마디 4박 초과');
  });
  D.READ_CH.forEach(function (c) {
    let beats = 0;
    c.w.forEach(function (w) { range(w[0], 33, 55, '리딩 베이스'); beats += w[2]; });
    assert.strictEqual(beats, 4, '베이스 4박');
    c.v.forEach(function (n) { range(n, 48, 72, '리딩 화음'); });
  });
  D.READ_LINE.forEach(function (b) { b.forEach(function (n) { range(n, 60, 84, '대선율'); }); });
  D.GHOST.forEach(function (n) { range(n, 72, 96, '오르골'); });
  assert.throws(function () { M.midi('H2'); });
  ['title', 'reading', 'win', 'lose'].forEach(function (k) { assert.ok(M.SONGS[k], k); });
});

['land', 'port'].forEach(function (o) {
  test('수련 화면(' + o + '): 기술 칸·이름·버튼·정보 글자가 창 안, 서로 겹치지 않음', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const T = L.train;
    inside(T.panel, A.W, A.H, '수련 창');
    const nodes = A.trainNodes();
    const names = nodes.map(function (r) { return textBox(A.skill(r.id).name, r.x + r.w / 2, r.y + r.h + T.nameGap, 'center'); });
    const heads = A.BRANCHES.map(function (br, i) { return textBox(br.job, T.cols[i], T.head, 'center'); });
    const btns = A.trainBtnRects();
    const boxes = nodes.map(function (r) { return { x: r.x - 2, y: r.y - 2, w: r.w + 4, h: r.h + 4 }; }).concat(names, heads, btns);
    boxes.forEach(function (r, i) {
      within(r, T.panel, '수련 칸 ' + i);
      boxes.forEach(function (q, j) { if (j > i) assert.ok(!overlap(r, q), '수련 칸 겹침 ' + i + ',' + j + ' ' + JSON.stringify(r) + JSON.stringify(q)); });
    });
    // 이름은 열 간격 안
    const step = T.cols[1] - T.cols[0];
    A.SKILLS.forEach(function (s) { assert.ok(tw(s.name) <= step - 4, s.name); });
    // 정보 글자: 제목·직업·레벨·수련치·점수·기술 이름·효과·상태가 정보 칸 폭 안, 효과는 줄 수 안
    const info = [A.T.trainTitle, A.T.xp + ' 449/450', A.T.points + ' 9', A.T.stHave, A.T.stCan, A.T.stPrev, A.T.stPoint, A.T.maxLv, A.T.learnedToast];
    info.forEach(function (t) { assert.ok(tw(t, t === A.T.trainTitle ? 'bold' : 'body') <= T.iw, t); });
    A.BRANCHES.map(function (b) { return b.job; }).concat([A.JOB_NONE, A.JOB_ALL]).forEach(function (j) { assert.ok(tw(j, 'bold') + 4 + tw('Lv.10', 'bold') <= T.iw, j); });
    A.SKILLS.forEach(function (s) {
      assert.ok(tw(s.name, 'bold') <= T.iw, s.name);
      const lines = A.skillFxLines(s, T.iw);
      assert.ok(lines.length <= T.fxLines, s.fx);
      assert.ok(lines.every(function (l) { return Array.from(l.replace(/ /g, '')).length >= 3; }), '한두 글자만 남는 줄 ' + s.fx);
    });
    assert.ok(T.fx + T.fxLines * 12 <= T.state, '효과·상태 겹침');
    assert.ok(T.state + 12 <= btns[0].y, '상태·버튼 겹침');
    // 정보 칸(가로: 왼쪽 열)은 나무와 겹치지 않음
    if (o === 'land') nodes.concat(names, heads).forEach(function (r) { assert.ok(r.x >= T.ix + T.iw + 4, '정보·나무 겹침'); });
    else nodes.concat(names).forEach(function (r) { assert.ok(r.y >= T.pts + 14 && r.y + r.h <= T.rule, '정보·나무 겹침(세로)'); });
    [A.T.learnBtn, A.T.back].forEach(function (t, i) { assert.ok(tw(t, 'bold') <= btns[i].w - 6, t); });
    // 방향키: 좌우 갈래 순환, 위아래 단계(끝에서 멈춤)
    const first = A.SKILLS.find(function (s) { return s.br === 0 && s.tier === 1; }).id;
    assert.strictEqual(A.skill(A.trainMove(first, -1, 0)).br, A.BRANCHES.length - 1);
    assert.strictEqual(A.trainMove(first, 0, -1), first);
    assert.strictEqual(A.skill(A.trainMove(first, 0, 1)).tier, 2);
    assert.strictEqual(A.trainHit({ x: nodes[4].x + 5, y: nodes[4].y + 5 }), nodes[4].id);
    assert.strictEqual(A.trainHit({ x: 0, y: 0 }), null);
  });
  test('기술 안내(' + o + '): 할 일 한 줄 폭 안, 결과 창 수련치 줄 포함 4줄 이하', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const run = A.newRun('n', P);
    run.n.salted = 2;
    ['wick', 'dread', 'fate', 'glimpse', 'salt', 'ward'].forEach(function (id) {
      const t = A.skillNoteText(id, run, null);
      assert.ok(t && tw(t) <= L.hint.w, id + ' ' + t);
    });
    [A.T.candleKept].forEach(function (t) { assert.ok(tw(t) <= L.banner.w - 8, t); });
    assert.ok(A.wrap(A.eventCaption('crow', { sk: ['shoo'] }), L.caption.w - 8, 'body').length <= L.caption.lines, '까마귀 쫓기 설명');
    assert.ok(tw(A.T.evCrowFxShoo) <= L.banner.w - 8, '까마귀 쫓기 안내 창');
    const xpLine = A.resultMore({ bonus: 60, xxii: 'rev' }, { mode: 'daily', stats: A.emptyStats(), xpGain: { xp: 999, up: 1, lv: 10 } });
    assert.strictEqual(xpLine.length, 4, '수련치 줄이 다음 손님까지 줄을 대신함');
    assert.ok(xpLine[3][0].indexOf(A.T.xp) === 0);
    assert.ok(tw(xpLine[3][0]) <= L.result.w - 6, xpLine[3][0]);
    assert.strictEqual(A.resultMore({ bonus: 0, xxii: null }, { mode: 'practice', xpGain: { xp: 50, up: 0, lv: 2 } }).length, 1);
  });
});

test('키아트 점술가 움직임: 자리가 그림 안, 숨쉬기·눈 돌리기 1px, 동작 줄이기면 멈춤', function () {
  const K = A.ART.keyFx;
  const S = A.ART.s.keyart;
  assert.ok(K && A.ART.s.keyart_seer, '움직임 자리·숨쉬기 층');
  const inArt = function (x, y) { return x >= 0 && y >= 0 && x < S[2] && y < S[3]; };
  K.rim.forEach(function (q) { assert.ok(inArt(q[0], q[1]) && A.PAL[q[2]] && (q[3] === 0 || q[3] === 1), JSON.stringify(q)); });
  assert.ok(K.rim.filter(function (q) { return q[3] === 0; }).length > 10 && K.rim.filter(function (q) { return q[3] === 1; }).length > 10, '양쪽 테두리 빛');
  assert.strictEqual(K.eyes.length, 2);
  K.eyes.concat(K.stars, K.ring, K.finger).forEach(function (p) { assert.ok(inArt(p[0], p[1]), JSON.stringify(p)); });
  const L = A.ART.s.keyart_seer;
  assert.ok(K.seer[0] + L[2] <= S[2] && K.seer[1] + L[3] <= S[3], '숨쉬기 층이 키아트 안');
  // 숨쉬기·눈 돌리기는 1px, 한 주기 안에서 모두 일어남
  const poses = [];
  for (let t = 0; t < 27000; t += 50) poses.push(A.FX.keyPose(t));
  assert.ok(poses.some(function (p) { return p.b === -1; }) && poses.some(function (p) { return p.b === 0; }));
  assert.ok(poses.every(function (p) { return Math.abs(p.gx) + Math.abs(p.gy) <= 1 && (p.b === 0 || p.b === -1); }));
  assert.ok(poses.some(function (p) { return p.gy === 1; }) && poses.some(function (p) { return p.gx === -1; }) && poses.some(function (p) { return p.gx === 1; }));
  // 촛불 흔들림 글자는 l·m·n·o·q만
  assert.ok(/^[lmnoq]+$/.test(A.FX.RIM_FLICK));
  A.FX.reduce = true;
  for (let t = 0; t < 27000; t += 250) { const p = A.FX.keyPose(t); assert.ok(p.b === 0 && p.gx === 0 && p.gy === 0, '동작 줄이기'); }
  A.FX.reduce = false;
});

console.log('\n결과: 통과 ' + pass + ' / 실패 ' + fail);
process.exit(fail ? 1 : 0);
