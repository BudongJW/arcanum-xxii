// 규칙 엔진 단위 시험. 실행: node tests/rules.test.js (먼저 python tools/build.py 로 gen/font_atlas.js 생성)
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
const up = function (id) { return { id: id, rev: false }; };
const rv = function (id) { return { id: id, rev: true }; };

console.log('ARCANUM XXII 규칙 시험');

test('같은 씨앗은 같은 문제', function () {
  eq(A.makePuzzle('daily:2026-12-07', P), JSON.parse(JSON.stringify(A.makePuzzle('daily:2026-12-07', P))));
  assert.notDeepStrictEqual(JSON.stringify(A.makePuzzle('daily:2026-12-07', P)), JSON.stringify(A.makePuzzle('daily:2026-12-08', P)));
});

test('정답은 후보 안의 서로 다른 3장, 후보는 오름차순', function () {
  for (let i = 0; i < 500; i++) {
    const pz = A.makePuzzle('t' + i, P);
    assert.strictEqual(pz.cand.length, P.cand);
    assert.strictEqual(new Set(pz.answer).size, 3);
    pz.answer.forEach(function (id) { assert.ok(pz.cand.indexOf(id) >= 0); });
    for (let k = 1; k < pz.cand.length; k++) assert.ok(pz.cand[k - 1] < pz.cand[k]);
    assert.ok(pz.guest >= 0 && pz.guest < A.GUESTS.length);
    eq(pz.clueOrder.slice().sort(), [0, 1, 2]);
  }
});

test('60일 연속 오늘의 손님 정답이 모두 다름', function () {
  const seen = new Set();
  const d0 = Date.UTC(2026, 11, 7);
  for (let i = 0; i < 60; i++) {
    const date = new Date(d0 + i * 86400000).toISOString().slice(0, 10);
    seen.add(A.makePuzzle('daily:' + date, P).answer.join(','));
  }
  assert.strictEqual(seen.size, 60);
});

test('판정: G·S·N', function () {
  eq(A.judge([up(1), up(2), up(3)], [1, 2, 3]), ['G', 'G', 'G']);
  eq(A.judge([up(2), up(3), up(1)], [1, 2, 3]), ['S', 'S', 'S']);
  eq(A.judge([up(1), up(9), up(17)], [1, 2, 3]), ['G', 'N', 'N']);
});

test('판정: 역방향은 맞으면 G, 틀리면 높낮이(U/D)만 알려줌', function () {
  eq(A.judge([rv(1), rv(9), rv(0)], [1, 2, 3]), ['G', 'D', 'U']);
  // 사연에 있는 카드라도 역방향이면 S 대신 높낮이
  eq(A.judge([rv(2), up(0), up(9)], [1, 2, 3]), ['D', 'N', 'N']);
});

test('진행: 성공, 흉조 패배, 촛불 패배, 잘못된 배치', function () {
  const pz = { seedStr: 'x', cand: [0, 1, 2, 9, 10, 12, 13, 15], answer: [1, 2, 9], guest: 0, clueOrder: [0, 1, 2] };
  let st = A.newRound(pz, P);
  st = A.applyReading(st, [up(0), up(1), up(2)]);
  assert.strictEqual(st.status, 'play');
  assert.strictEqual(st.candlesLeft, P.candles - 1);
  st = A.applyReading(st, [up(1), up(2), up(9)]);
  assert.strictEqual(st.status, 'win');
  assert.throws(function () { A.applyReading(st, [up(1), up(2), up(9)]); });

  let o = A.newRound(pz, P);
  o = A.applyReading(o, [rv(0), rv(10), rv(12)]);
  assert.strictEqual(o.omen, 3);
  o = A.applyReading(o, [rv(13), rv(15), up(0)]);
  assert.strictEqual(o.status, 'lose-omen');

  let c = A.newRound(pz, P);
  for (let i = 0; i < P.candles; i++) c = A.applyReading(c, [up(0), up(10), up(12)]);
  assert.strictEqual(c.status, 'lose-candle');

  const s0 = A.newRound(pz, P);
  assert.throws(function () { A.applyReading(s0, [up(0), up(0), up(1)]); });
  assert.throws(function () { A.applyReading(s0, [up(0), up(1), up(16)]); });
  assert.throws(function () { A.applyReading(s0, [up(0), up(1)]); });
  // 정답 자리에 역방향으로 맞혀도 흉조는 쌓임
  const g = A.applyReading(s0, [rv(1), up(2), up(9)]);
  assert.strictEqual(g.status, 'win');
  assert.strictEqual(g.omen, 1);
});

test('남은 경우의 수: 처음 336, 진짜 정답은 항상 남음', function () {
  for (let i = 0; i < 200; i++) {
    const pz = A.makePuzzle('r' + i, P);
    let st = A.newRound(pz, P);
    assert.strictEqual(A.remaining(pz.cand, []), 336);
    const rnd = A.rng(A.hashSeed('play' + i));
    while (st.status === 'play') {
      const pick = A.shuffle(pz.cand, rnd).slice(0, 3).map(function (id) { return { id: id, rev: rnd() < 0.2 }; });
      st = A.applyReading(st, pick);
      const poss = A.possible(pz.cand, st.history).map(function (a) { return a.join(','); });
      assert.ok(poss.indexOf(pz.answer.join(',')) >= 0);
    }
  }
});

// 탐욕 풀이(매 수마다 가장 큰 갈래를 최소화, 정방향만): 모든 정답에 대해 몇 번 만에 맞히는지.
// 최선 풀이의 최악 횟수는 이 값 이하이므로 상한 확인용
function greedyDepths(cand) {
  const all = A.possible(cand, []);
  const guesses = all.map(function (a) { return a.map(up); });
  const depths = [];
  function split(g, set) {
    const parts = {};
    set.forEach(function (ans) { const k = A.judge(g, ans).join(''); (parts[k] = parts[k] || []).push(ans); });
    return parts;
  }
  function walk(set, depth) {
    if (set.length === 1) { depths.push(depth); return; }
    let best = null;
    let bestMax = Infinity;
    let bestIn = false;
    const inSet = new Set(set.map(function (a) { return a.join(','); }));
    guesses.forEach(function (g) {
      const parts = split(g, set);
      let max = 0;
      Object.keys(parts).forEach(function (k) { max = Math.max(max, parts[k].length); });
      const isIn = inSet.has(g.map(function (s) { return s.id; }).join(','));
      if (max < bestMax || (max === bestMax && isIn && !bestIn)) { best = g; bestMax = max; bestIn = isIn; }
    });
    const parts = split(best, set);
    Object.keys(parts).forEach(function (k) {
      if (k === 'GGG') depths.push(depth);
      else walk(parts[k], depth + 1);
    });
  }
  walk(all, 1);
  return depths;
}

test('기본값(후보 8장) 탐욕 풀이 최악 5번 이하, 촛불 6개로 여유 1개 이상', function () {
  const d = greedyDepths(A.makePuzzle('solver', P).cand);
  assert.strictEqual(d.length, 336);
  const worst = Math.max.apply(null, d);
  const avg = d.reduce(function (s, x) { return s + x; }, 0) / d.length;
  assert.ok(worst <= P.candles - 1, '최악 ' + worst);
  console.log('        (평균 ' + avg.toFixed(2) + '번, 최악 ' + worst + '번, 촛불 ' + P.candles + '개)');
});

test('단서 공개 일정: 2번째 촛불부터 1줄씩, 0이면 끔', function () {
  const pz = A.makePuzzle('clue', P);
  let st = A.newRound(pz, P);
  const shown = [A.cluesShown(st)];
  for (let i = 0; i < 4; i++) {
    st = { puzzle: pz, p: P, history: st.history.concat([{ pl: [], fb: ['N', 'N', 'N'] }]) };
    shown.push(A.cluesShown(st));
  }
  eq(shown, [0, 0, 1, 2, 3]);
  const off = { puzzle: pz, p: Object.assign({}, P, { clueStart: 0 }), history: [1, 2, 3, 4] };
  assert.strictEqual(A.cluesShown(off), 0);
  const lines = A.clueLines({ puzzle: pz, p: P, history: [1, 2, 3] });
  assert.strictEqual(lines.length, 2);
  assert.strictEqual(lines[0].slot, pz.clueOrder[0]);
  assert.strictEqual(lines[0].text, A.card(pz.answer[pz.clueOrder[0]]).lines[pz.clueOrder[0]]);
});

test('글자 배치: 단서 2줄 이하, 손님 말 4줄 이하, 짧은 이름이 칸에 들어감', function () {
  A.CARDS.forEach(function (c) {
    c.lines.forEach(function (line) { assert.ok(A.wrap(line, 86, 'body').length <= 2, c.name + ': ' + line); });
    assert.ok(A.textWidth(c.short, 'body') <= 32, c.short);
    assert.ok(c.keys.length === 3);
  });
  A.GUESTS.forEach(function (g) {
    assert.ok(A.wrap(g.ask, 106, 'body').length <= 4, g.name);
    assert.ok(A.textWidth(g.name, 'bold') <= 106, g.name);
  });
  // 글꼴에 없는 글자가 화면 문구에 섞이지 않았는지(◐는 공유문 전용)
  const used = new Set();
  A.CARDS.forEach(function (c) { (c.name + c.short + c.keys.join('') + c.lines.join('')).split('').forEach(function (ch) { used.add(ch); }); });
  Object.keys(A.T).forEach(function (k) { A.T[k].split('').forEach(function (ch) { used.add(ch); }); });
  used.forEach(function (ch) { assert.ok(A.FONTS.body.glyphs[ch], '글꼴에 없음: ' + ch); });
});

test('공유문: 정답 카드 번호·이름이 드러나지 않음', function () {
  const pz = { seedStr: 'x', cand: [0, 1, 2, 9, 10, 12, 13, 15], answer: [12, 15, 9], guest: 0, clueOrder: [0, 1, 2] };
  let st = A.newRound(pz, P);
  st = A.applyReading(st, [up(0), up(15), rv(1)]);
  st = A.applyReading(st, [up(12), up(15), up(9)]);
  const text = A.shareText(st, '12월 7일의 손님');
  const lines = text.split('\n');
  assert.strictEqual(lines[0], 'ARCANUM XXII · 12월 7일의 손님');
  assert.strictEqual(lines[2], '○●▲');
  assert.strictEqual(lines[3], '●●●');
  A.CARDS.forEach(function (c) { assert.ok(text.indexOf(c.name) < 0, c.name); });
  assert.ok(!/\b(9|12|15)\b/.test(lines.slice(2).join('')));
});

test('카드별 정보 누적', function () {
  const k = A.knowledge([
    { pl: [up(0), up(1), up(2)], fb: ['N', 'S', 'G'] },
    { pl: [up(1), up(0), up(9)], fb: ['G', 'N', 'S'] }
  ]);
  eq(k, { 0: 'N', 1: 'G', 2: 'G', 9: 'S' });
});

test('한국 시간 날짜 경계', function () {
  assert.strictEqual(A.kstDate(new Date('2026-12-06T15:00:00Z')), '2026-12-07');
  assert.strictEqual(A.kstDate(new Date('2026-12-06T14:59:59Z')), '2026-12-06');
  assert.strictEqual(A.dailyLabel('2026-12-07'), '12월 7일의 손님');
  const ms = A.msToNextKstDay(new Date('2026-12-06T14:00:00Z'));
  assert.strictEqual(ms, 3600000);
});

test('조정값 범위 제한', function () {
  eq(A.clampParams({ cand: 99, candles: -1, omenMax: 'x', clueStart: 2.4 }), { cand: 12, candles: 3, omenMax: 5, clueStart: 2 });
  eq(A.clampParams(null), { cand: 8, candles: 6, omenMax: 5, clueStart: 2 });
  eq(A.clampParams({ cand: '' }), { cand: 8, candles: 6, omenMax: 5, clueStart: 2 });
});

// ---------- 화면 배치(가로·세로) ----------
function inside(r, W, H, m) { assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H, m + ' ' + JSON.stringify(r)); }
function within(r, o, m) { assert.ok(r.x >= o.x && r.y >= o.y && r.x + r.w <= o.x + o.w && r.y + r.h <= o.y + o.h, m + ' ' + JSON.stringify(r)); }
function overlap(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
const MAX_TEXT = function (keys, font) { return Math.max.apply(null, keys.map(function (k) { return A.textWidth(A.T[k], font); })); };

['land', 'port'].forEach(function (o) {
  test('배치(' + o + '): 화면 안, 주요 영역 겹침 없음(후보 6~12장, 촛불 3~10, 흉조 2~8)', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const W = A.W;
    const H = A.H;
    const hintW = MAX_TEXT(['hintPlace', 'hintReverse', 'hintWait'], 'body');
    const regions = {
      guest: L.guest,
      slots: { x: A.slotRect(0).x, y: L.slot.y, w: A.slotRect(2).x + L.slot.w - A.slotRect(0).x, h: L.slot.h + 14 },
      btn: L.btn,
      candles: { x: L.candles.x, y: L.candles.y, w: 20 + L.candles.maxW, h: 12 },
      omen: { x: L.omen.x, y: L.omen.y, w: 20 + L.omen.maxW, h: 12 },
      hint: { x: L.hint.x - Math.ceil(hintW / 2), y: L.hint.y, w: hintW, h: 12 },
      hist: L.hist,
      detail: L.detail
    };
    for (let n = 6; n <= 12; n++) {
      const t = A.trayRects(n);
      t.forEach(function (r, i) {
        inside({ x: r.x, y: r.y - 3, w: r.w, h: r.h + 3 }, W, H, '후보 ' + n + '장 #' + i);
        t.forEach(function (q, j) { if (j > i) assert.ok(!overlap(r, q), '후보 카드 겹침 ' + n + ' ' + i + ',' + j); });
        Object.keys(regions).forEach(function (k) { assert.ok(!overlap({ x: r.x, y: r.y - 3, w: r.w, h: r.h }, regions[k]), '후보 카드와 ' + k + ' 겹침'); });
      });
      if (n === 8) assert.ok(t[0].w >= 30, '기본 8장은 이름 표시 가능 폭');
    }
    const keys = Object.keys(regions);
    keys.forEach(function (k, i) {
      inside(regions[k], W, H, k);
      keys.forEach(function (k2, j) {
        if (j > i && !((k === 'candles' || k === 'omen') && (k2 === 'candles' || k2 === 'omen'))) {
          assert.ok(!overlap(regions[k], regions[k2]), k + '와 ' + k2 + ' 겹침');
        }
      });
    });
    assert.ok(!overlap(regions.candles, regions.omen) || o === 'land' && L.candles.x + 20 + L.candles.maxW <= L.omen.x, '촛불·흉조 겹침');
    // 촛불·흉조 아이콘이 최대 개수에서도 화면 안
    assert.ok(L.candles.x + 20 + 9 * Math.min(6, Math.floor(L.candles.maxW / 10)) + 3 <= W, '촛불 10개');
    assert.ok(L.omen.x + 20 + 4 * 8 + 7 <= W, '흉조 5개');
    assert.ok(L.omen.x + 20 + 7 * Math.min(8, Math.floor(L.omen.maxW / 8)) + 7 <= W, '흉조 8개');
    // 손님 칸: 단서 3줄(자리별 최장) 또는 손님 말이 칸 안
    const cap = Math.floor((L.guest.h - 20) / 12);
    let clueLines = 0;
    [0, 1, 2].forEach(function (slot) {
      clueLines += Math.max.apply(null, A.CARDS.map(function (c) { return A.wrap(c.lines[slot], L.guest.w - 30, 'body').length; }));
    });
    assert.ok(clueLines <= cap, '단서 ' + clueLines + '줄 > ' + cap);
    A.GUESTS.forEach(function (g) {
      assert.ok(A.wrap(g.ask, L.guest.w - 10, 'body').length <= cap, g.name);
      assert.ok(A.textWidth(g.name, 'bold') <= L.guest.w - 10, g.name);
    });
    // 기록 칸
    const groupW = 3 * L.hist.cell + 2 * L.hist.cellGap;
    within({ x: L.hist.x + L.hist.padX, y: L.hist.y + L.hist.top, w: L.hist.groups * groupW + (L.hist.groups - 1) * L.hist.groupGap, h: L.hist.rows * L.hist.rowH - 1 }, L.hist, '기록 칸');
    assert.ok(A.textWidth('▼20', 'body') <= L.hist.cell, '기록 칸 글자');
    // 카드 뜻 한 줄
    A.CARDS.forEach(function (c) { assert.ok(A.textWidth(c.id + ' ' + c.name + ' · ' + c.keys.join(' · '), 'body') <= L.detail.w - 8, c.name); });
    assert.ok(A.textWidth(A.T.detailIdle, 'body') <= L.detail.w - 8, '안내 문구');
    assert.ok(A.textWidth(A.T.light, 'bold') <= L.btn.w - 4, '촛불 켜기 버튼');
    assert.ok(A.textWidth('12월 27일의 손님', 'body') + L.label.x < (o === 'land' ? L.candles.x : W - 3 - A.textWidth('남은 336 답 20·18·17', 'body')), '머리줄 이름');
  });

  test('배치(' + o + '): 제목·규칙·결과 화면', function () {
    A.setOrientation(o);
    const L = A.LAYOUT;
    const W = A.W;
    const H = A.H;
    // 제목: 키아트 자르기 범위가 원본 안, 메뉴는 화면 안·서로 겹침 없음(가로는 아래 판 안, 세로는 키아트 아래)
    const art = L.title.art;
    const src = A.ART.s.keyart;
    assert.ok(art.sx >= 0 && art.sy >= 0 && art.sx + art.w <= src[2] && art.sy + art.h <= src[3], '키아트 자르기');
    inside({ x: art.x, y: art.y, w: art.w, h: art.h }, W, H, '키아트');
    const menus = A.menuRects();
    menus.forEach(function (r, i) {
      inside(r, W, H, '메뉴 ' + i);
      if (L.title.panel) within(r, L.title.panel, '메뉴 판 ' + i);
      else assert.ok(r.y >= art.y + art.h, '메뉴가 키아트와 겹침');
      menus.forEach(function (q, j) { if (j > i) assert.ok(!overlap(r, q), '메뉴 겹침'); });
    });
    assert.ok(A.textWidth(A.T.daily + ' · ' + A.T.done, 'bold') <= menus[0].w - 4, '메뉴 글자');
    [A.T.practice, A.T.rules].forEach(function (t, i) { assert.ok(A.textWidth(t, 'bold') <= menus[i + 1].w - 4, t); });
    // 아랫줄 글자(버전·남은 시간·조정 안내): 화면 안, 서로·메뉴와 겹침 없음. 버전 누르기 칸도 메뉴와 겹치지 않음
    const F = L.foot;
    const verW = A.textWidth(A.VERSION + ' · ' + A.T.stage, 'body');
    const cntW = A.textWidth(A.T.nextGuest + ' 00:00:00', 'body');
    const dbgW = A.textWidth(A.T.debugHint, 'body');
    const rows = [
      { x: F.vx, y: F.vy, w: verW, h: 12 },
      { x: Math.floor(W / 2 - cntW / 2), y: L.title.countY, w: cntW, h: 12 },
      { x: F.dAlign === 'right' ? F.dx - dbgW : F.dx, y: F.dy, w: dbgW, h: 12 }
    ];
    rows.forEach(function (r, i) {
      inside(r, W, H, '아랫줄 ' + i);
      rows.forEach(function (q, j) { if (j > i) assert.ok(!overlap(r, q), '아랫줄 겹침 ' + i + ',' + j); });
      menus.forEach(function (m) { assert.ok(!overlap(r, m), '아랫줄·메뉴 겹침 ' + i); });
    });
    inside(A.versionRect(), W, H, '버전 표시');
    menus.forEach(function (m) { assert.ok(!overlap(A.versionRect(), m), '버전 칸·메뉴 겹침'); });
    assert.ok(A.textWidth(A.T.reversed, 'body') <= L.slot.w - 4, '역방향 판 글자');
    // GitHub 링크·소리 표시: 화면 안, 메뉴·아랫줄 글자·키아트 제목 글자와 겹치지 않음
    const gh = A.githubRect();
    inside(gh, W, H, 'GitHub 링크');
    assert.ok(A.textWidth(A.T.github, 'body') + 9 <= gh.w - 2, 'GitHub 글자 폭');
    [A.soundRect('title'), A.soundRect('play')].forEach(function (r) { inside(r, W, H, '소리 표시'); });
    menus.concat(rows).concat([A.versionRect(), A.soundRect('title')]).forEach(function (r) { assert.ok(!overlap(gh, r), 'GitHub 링크 겹침 ' + JSON.stringify(r)); });
    menus.concat(rows).forEach(function (r) { assert.ok(!overlap(A.soundRect('title'), r), '소리 표시 겹침(제목)'); });
    // 키아트 제목 글자(원본 x 71~250, y 8~36)와 겹치지 않음
    const titleText = { x: 71 - art.sx + art.x, y: 8 - art.sy + art.y, w: 180, h: 29 };
    [gh, A.soundRect('title')].forEach(function (r) { assert.ok(!overlap(r, titleText), '키아트 제목과 겹침 ' + JSON.stringify(r)); });
    // 리딩 머리줄: 소리 표시가 촛불(최대 10개)·흉조(최대 8개)·손님 이름과 겹치지 않음
    const sp = A.soundRect('play');
    assert.ok(sp.y + sp.h <= 15, '소리 표시는 머리줄 안');
    if (o === 'land') {
      assert.ok(sp.x >= L.candles.x + 20 + 9 * Math.min(6, Math.floor(L.candles.maxW / 10)) + 3, '소리·촛불 겹침');
      assert.ok(sp.x + sp.w <= L.omen.x, '소리·흉조 겹침');
    }
    assert.ok(sp.x > L.label.x + A.textWidth('12월 27일의 손님', 'body'), '소리·손님 이름 겹침');
    // 규칙: 조정값 극단에서도 버튼 위에서 끝남
    [A.DEFAULTS, { cand: 12, candles: 10, omenMax: 8, clueStart: 6 }].forEach(function (pp) {
      let y = L.rules.y;
      A.rulesText(A.clampParams(pp)).forEach(function (para) { y += A.wrap(para, L.rules.w, 'body').length * 12 + 4; });
      assert.ok(y <= L.rules.btn.y, '규칙 글이 버튼과 겹침 ' + y);
    });
    inside(L.rules.btn, W, H, '규칙 버튼');
    // 결과 창
    const R = L.result;
    inside(R, W, H, '결과 창');
    [0, 1, 2].forEach(function (i) { within(A.resultCardRect(i), R, '정답 카드 ' + i); });
    A.resultRects().forEach(function (r, i) {
      within(r, R, '결과 버튼 ' + i);
      A.resultRects().forEach(function (q, j) { if (j > i) assert.ok(!overlap(r, q), '결과 버튼 겹침'); });
      assert.ok(r.y >= R.y + R.count + 12, '결과 버튼이 글자와 겹침');
    });
    assert.ok(MAX_TEXT(['win', 'lose'], 'bold') <= R.w - 4, '결과 제목');
    assert.ok(MAX_TEXT(['copy', 'practice', 'home'], 'bold') <= L.resBtn.w - 4, '결과 버튼 글자');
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
