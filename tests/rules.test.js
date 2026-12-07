// 규칙 엔진·화면 배치 단위 시험. 실행: node tests/rules.test.js (먼저 python tools/build.py 로 gen/*.js 생성)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const ctx = vm.createContext({ console: console, Math: Math, Date: Date });
ctx.globalThis = ctx;
['gen/font_atlas.js', 'gen/art_atlas.js', 'src/js/00_core.js', 'src/js/10_data.js', 'src/js/20_rules.js', 'src/js/30_font.js', 'src/js/40_audio.js', 'src/js/42_music.js', 'src/js/45_fx.js', 'src/js/50_view.js']
  .forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }); });
const A = ctx.A22;

let pass = 0;
let fail = 0;
function test(name, fn) {
  try { fn(); pass += 1; console.log('  통과  ' + name); } catch (e) { fail += 1; console.log('  실패  ' + name + '\n        ' + e.message); }
}
const eq = function (a, b, m) { assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b, m); };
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
  eq(run.results, [{ s: 'bust', reason: 'omen', score: 0, cards: 4, pushed: 0 }]);
  assert.throws(function () { A.drawCard(run); });
});

test('요구 빛을 채우면 멈출 수 있고, 점수 = 요구 + 넘친 빛 × 2', function () {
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

test('스물세 번째 패: 정방향이면 빛 두 배로 성공, 역방향이면 촛불 전부 꺼짐', function () {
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

test('바보 다음 스물세 번째 패는 역방향이 될 수 없음', function () {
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
test('판 진행: 일곱 밤 뒤 종료, 남은 촛불 점수, 요구 빛 증가', function () {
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

test('배우기 판: 정해 둔 카드 순서, 4장째에 빛을 채우고 6장째에 까마귀가 겹침', function () {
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

// 배우기 단계를 처음부터 따라가며 단계마다 판 상태를 넘겨줌. stopAt: 이 단계에서 멈추기(stopOk 갈래)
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
      assert.ok(!ev.end, '배우기 중 밤이 끝남 ' + S.tut.i);
      S.tut.i += 1;
    } else {
      assert.ok(!A.tutorAllows(S, 'draw'), '누르기 단계에서 뒤집기 허용 ' + S.tut.i);
      S.tut.i += 1;
    }
  }
  return { run: run, seen: seen };
}

test('배우기 단계: 정해 둔 카드대로 진행, 안내 숫자가 실제 판 상태와 일치', function () {
  const texts = [];
  const w = walkTutor(function (st, S) { texts.push(A.tutorText(st, S.run)); });
  assert.strictEqual(w.seen.length, A.TUTOR_STEPS.length);
  assert.strictEqual(w.run.n.status, 'win');
  assert.strictEqual(w.run.n.pos, 5);
  assert.strictEqual(w.run.n.score, 4 + 2 * 7);
  texts.forEach(function (t) { assert.ok(t.indexOf('{') < 0, '채우지 않은 값: ' + t); });
  assert.ok(texts[10].indexOf('빛 6/4') === 0, texts[10]);
  assert.ok(texts[11].indexOf('원하는 빛 4 + 넘친 빛 2×2 = 8') > 0, texts[11]);
  assert.ok(texts[13].indexOf('흉조 2개') > 0, texts[13]);
  assert.ok(texts[15].indexOf('18점') === 0, texts[15]);
  // 단계별 비출 곳·조건: 뒤집기 5번, 마지막 전 단계는 멈추기, 마지막은 알림
  assert.strictEqual(A.TUTOR_STEPS.filter(function (s) { return s.wait === 'draw'; }).length, 5);
  assert.strictEqual(A.TUTOR_STEPS[A.TUTOR_STEPS.length - 2].wait, 'stop');
  assert.strictEqual(A.TUTOR_STEPS[A.TUTOR_STEPS.length - 1].wait, 'banner');
  // 빛을 채우기 전 단계에서는 멈추기 허용 없음
  A.TUTOR_STEPS.slice(0, 11).forEach(function (s, i) { assert.ok(!s.stopOk && s.wait !== 'stop', '이른 멈추기 ' + i); });
});

test('배우기 단계: 빛을 채운 뒤 바로 멈추는 갈래도 마지막 안내로 이어짐', function () {
  [11, 12].forEach(function (k) {
    const texts = [];
    const w = walkTutor(function (st, S) { texts.push(A.tutorText(st, S.run)); }, k);
    assert.strictEqual(w.run.n.status, 'win');
    assert.strictEqual(w.seen[w.seen.length - 1], A.TUTOR_STEPS.length - 1);
    assert.ok(/^\d+점을 얻었습니다/.test(texts[texts.length - 1]), texts[texts.length - 1]);
  });
});

test('배우기가 아닌 판은 모든 동작 허용', function () {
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
function play(seed, extra, omenStop) {
  const run = A.newRun('sim:' + seed, P);
  while (run.status === 'play') {
    const n = run.n;
    if (n.status !== 'draw') { A.nextNight(run); continue; }
    const L = A.effLight(n);
    if (A.canStop(run) && (L >= n.demand + extra || n.omen >= omenStop)) A.stopNight(run);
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

test('공유문: 카드 이름·번호 없이 밤별 기호·점수·칭호', function () {
  const run = play(3, 0, 9);
  const t = A.shareText(run, '12월 7일의 손님');
  const lines = t.split('\n');
  assert.strictEqual(lines[0], 'ARCANUM XXII · 12월 7일의 손님');
  assert.ok(lines[1].indexOf(A.rankOf(run.score)) === 0);
  assert.strictEqual(Array.from(lines[2]).length, P.nights);
  A.CARDS.forEach(function (c) { if (c.name.length > 1 && c.id !== A.XXII) assert.ok(t.indexOf(c.name) < 0, c.name); });
});

test('칭호 경계', function () {
  assert.strictEqual(A.rankOf(0), '견습 점술가');
  assert.strictEqual(A.rankOf(60), '골목 점술가');
  assert.strictEqual(A.rankOf(159), '예언자');
  assert.strictEqual(A.rankOf(160), 'XXII를 본 자');
});

test('한국 시간 날짜 경계', function () {
  assert.strictEqual(A.kstDate(new Date('2026-12-06T15:00:00Z')), '2026-12-07');
  assert.strictEqual(A.kstDate(new Date('2026-12-06T14:59:59Z')), '2026-12-06');
  assert.strictEqual(A.dailyLabel('2026-12-07'), '12월 7일의 손님');
  assert.strictEqual(A.msToNextKstDay(new Date('2026-12-06T14:00:00Z')), 3600000);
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
    const labels = ['12월 27일의 손님', A.T.practiceLabel + 'abc123', A.T.tutorialLabel];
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
    assert.ok(L.gSay.y + L.gSay.lines * 12 <= L.guest.y + L.guest.h, '손님 말 줄 수');
    assert.ok(L.gSay.x + L.gSay.w <= L.guest.x + L.guest.w, '손님 말 폭');
    // 카드 설명(조정값 극단 포함)
    [P, A.clampParams({ kinds: 2 })].forEach(function (p) {
      allCaptions(p).forEach(function (t) { assert.ok(A.wrap(t, L.caption.w - 8, 'body').length <= L.caption.lines, t); });
    });
    // 배우기 안내: 단계마다 실제 값으로 채운 글이 상자 줄 수 안, 상자는 버튼·카드 더미·카드 줄·손님 칸과 겹치지 않음
    walkTutor(function (st, S) {
      const lines = A.tutorLines(st, S.run);
      assert.ok(lines.length <= L.coach.lines, '배우기 ' + lines.length + '줄: ' + A.tutorText(st, S.run));
      A.tutorTargets(st, S).forEach(function (r) { inside(r, A.W, A.H, '비출 곳'); assert.ok(!overlap(r, L.coach), '비출 곳·안내 상자 겹침 ' + st.at); });
    });
    const CB = L.coach;
    inside(CB, A.W, A.H, '안내 상자');
    assert.ok(14 + L.coach.lines * 12 + 13 <= CB.h, '안내 상자 높이');
    [L.btnDraw, L.btnStop, L.deck, L.row, L.guest, { x: L.meter.x, y: L.meter.y, w: L.meter.w, h: 12 }].forEach(function (r) { assert.ok(!overlap(CB, r), '안내 상자 겹침 ' + JSON.stringify(r)); });
    const sk = A.tutorSkipRect();
    within(sk, CB, '건너뛰기');
    assert.ok(CB.x + 9 + tw(A.T.tutorialLabel, 'bold') + tw('16/16') + 4 <= sk.x, '배우기 제목·건너뛰기 겹침');
    assert.ok(tw(A.T.tutorNext) <= CB.w - 10, '계속 안내');
    assert.ok(L.caption.h >= L.caption.lines * 12 + 1, '설명 칸 높이');
    // 안내 한 줄
    [A.T.hintNeed.replace('{n}', 10), A.T.hintReady, A.T.hintDanger.replace('{n}', 4), A.T.hintWait].forEach(function (t) {
      assert.ok(tw(t) <= L.hint.w, t + ' ' + tw(t));
      inside(textBox(t, L.hint.x, L.hint.y, 'center'), A.W, A.H, t);
    });
    // 버튼 글자
    assert.ok(tw(A.T.draw, 'bold') <= L.btnDraw.w - 4, '뒤집기 버튼');
    assert.ok(tw(A.T.stop, 'bold') <= L.btnStop.w - 4, '멈추기 버튼');
    [A.T.nextNight, A.T.toResult, A.T.startReal].forEach(function (t) { assert.ok(tw(t, 'bold') <= L.banner.btn.w - 4, t); });
    // 알림 글자
    [A.T.winNight, A.T.bustNight, A.T.bustXXII, A.T.bustEmpty].forEach(function (t) { assert.ok(tw(t, 'bold') <= L.banner.w - 6, t); });
    [A.T.candleOut, A.T.allOut, A.T.score + ' +99'].forEach(function (t) { assert.ok(tw(t) <= L.banner.w - 6, t); });
    assert.ok(L.banner.y + 25 + 12 <= L.banner.btn.y, '알림 글자·버튼 겹침');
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
    assert.ok(tw(A.T.daily + ' · ' + A.T.done, 'bold') <= menus[0].w - 4, '메뉴 글자');
    [A.T.practice, A.T.learn].forEach(function (t, i) { assert.ok(tw(t, 'bold') <= menus[i + 1].w - 4, t); });
    const F = L.foot;
    const verW = tw(A.VERSION + ' · ' + A.T.stage);
    const cntW = tw(A.T.nextGuest + ' 00:00:00');
    const rows = [
      { x: F.vx, y: F.vy, w: verW, h: 12 },
      { x: Math.floor(W / 2 - cntW / 2), y: L.title.countY, w: cntW, h: 12 }
    ];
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
    const ys = [Rs.title, Rs.rank, Rs.score, Rs.track, Rs.stats, Rs.bonus, Rs.xxii, Rs.count];
    for (let i = 1; i < ys.length; i++) assert.ok(ys[i] >= ys[i - 1] + 12, '결과 줄 간격 ' + i);
    assert.ok(Rs.stats >= Rs.track + Rs.ch + 2, '결과 진행표·통계 겹침');
    for (let n = 1; n <= A.LIMITS.nights[1]; n++) A.trackRects(n, { cw: Rs.cw, ch: Rs.ch, gap: Rs.gap }, Rs.y + Rs.track, Rs.w - 8).forEach(function (r, i) { within(r, Rs, '결과 진행표 ' + i); });
    ['survived', 'fell', 'swallowed'].forEach(function (k) { assert.ok(tw(A.T[k], 'bold') <= Rs.w - 6, A.T[k]); });
    A.RANKS.forEach(function (q) { assert.ok(tw(q[1]) <= Rs.w - 6, q[1]); });
    [A.T.drawn + ' 99장 · ' + A.T.candle + ' 6/6', A.T.bonus + ' +60', A.T.xxiiLine + ': ' + A.T.reversed, A.T.nextGuest + ' 00:00:00'].forEach(function (t) { assert.ok(tw(t) <= Rs.w - 6, t); });
    A.resultRects().forEach(function (r, i) {
      within(r, Rs, '결과 버튼 ' + i);
      A.resultRects().forEach(function (q, j) { if (j > i) assert.ok(!overlap(r, q), '결과 버튼 겹침'); });
      assert.ok(r.y >= Rs.y + Rs.count + 12, '결과 버튼이 글자와 겹침');
    });
    [A.T.copy, A.T.practice, A.T.home].forEach(function (t) { assert.ok(tw(t, 'bold') <= L.resBtn.w - 4, t); });
  });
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

console.log('\n결과: 통과 ' + pass + ' / 실패 ' + fail);
process.exit(fail ? 1 : 0);
