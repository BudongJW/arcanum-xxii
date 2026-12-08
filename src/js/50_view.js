// 화면 배치와 그리기(가로 320×180, 세로 180×320 논리 해상도)
// 리딩: 손님 초상(흉조가 쌓일수록 다가옴), 빛 막대, 흉조 칸, 카드 더미, 뒤집은 카드 줄, 밤 진행표. 그림 도구는 45_fx.js
(function (A) {
  'use strict';
  const P = A.PAL;
  const FX = A.FX;

  // 방향별 배치표. 입력 판정도 같은 값을 씀
  A.LAYOUTS = {
    land: {
      W: 320, H: 180,
      label: { x: 15, y: 1 },
      nightTxt: { x: 96, y: 1 },
      candles: { x: 132, y: 1, maxX: 240 },
      score: { x: 298, y: 1 },
      soundPlay: { x: 301, y: 0, w: 19, h: 15 },
      guest: { x: 2, y: 16, w: 100, h: 98 },
      portrait: { x: 4, y: 18, w: 96, h: 52, sx: 112, sy: 56, zx: 136, zy: 68 },
      gName: { x: 6, y: 71 },
      gSay: { x: 6, y: 85, w: 92, lines: 2 },
      meter: { x: 106, y: 18, w: 142 },
      omen: { x: 252, y: 17, w: 66 },
      deck: { x: 108, y: 36, w: 34, h: 44 },
      row: { x: 148, y: 36, w: 168, h: 44 },
      peek: { y: 82 },
      btnDraw: { x: 150, y: 86, w: 84, h: 16 },
      btnStop: { x: 240, y: 86, w: 70, h: 16 },
      hint: { x: 211, y: 103, w: 210 },
      caption: { x: 2, y: 116, w: 316, h: 13, lines: 1 },
      track: { y: 133, cw: 40, ch: 30, gap: 3 },
      rulesNote: null,
      coach: { x: 2, y: 116, w: 316, h: 63, lines: 3 },
      light: { x: 212, y: 62, rx: 120, ry: 72 },
      ring: { x: 232, y: 58, rx: 92, ry: 30 },
      motes: { x: 106, y: 20, w: 210, h: 90 },
      banner: { x: 106, y: 30, w: 210, h: 72, btn: { x: 166, y: 80, w: 90, h: 16 } },
      title: { art: { sx: 0, sy: 0, w: 320, h: 180, x: 0, y: 0 }, panel: { x: 4, y: 146, w: 312, h: 34 }, motes: { x: 96, y: 40, w: 128, h: 70 }, countY: 165 },
      // 메뉴 4개: 오늘의 손님(마치면 확인 표시) / 어제의 손님 / 연습하기 / 튜토리얼
      menu: { xs: [9, 99, 181, 249], ys: [149, 149, 149, 149], ws: [84, 76, 62, 62], h: 16 },
      // 아랫줄: 왼쪽 수련 표시(직업·레벨), 가운데 남은 시간, 오른쪽 버전
      foot: { vx: 312, vy: 165, vAlign: 'right', dx: 312, dy: 165, dAlign: 'right', hx: 160 },
      version: { x: 246, y: 166, w: 70, h: 14 },
      badge: { x: 4, y: 166, w: 90, h: 14, tx: 8, ty: 165 },
      github: { x: 0, y: 0, w: 56, h: 16 },
      statsLink: { x: 256, y: 0, w: 45, h: 16 },
      soundTitle: { x: 301, y: 0, w: 19, h: 16 },
      smallHint: true,
      result: { x: 40, y: 6, w: 240, h: 170, title: 6, rank: 21, score: 35, track: 52, stats: 86, more: 98, cw: 30, ch: 28, gap: 2 },
      resBtn: { xs: [46, 124, 202], ys: [154, 154, 154], w: 72, h: 16 },
      // 기록 화면(결과 창과 같은 판). 숫자 4칸, 칭호 막대 5줄
      statsScr: { title: 6, num: 24, lab: 38, cols: 4, rowGap: 0, line: 56, dist: 61, rowH: 12, nameX: 92, barX: 96, barW: 110, empty: 126, back: { x: 124, y: 154, w: 72, h: 16 } },
      // 일시 정지 창: 규칙 3줄, 안내, 버튼 3개 가로, (마우스 환경) 버튼 아래 키 안내
      pause: { x: 44, y: 26, w: 232, h: 124, title: 6, rules: 24, line: 64, note: 68, keys: 106, btn: { xs: [50, 126, 202], ys: [112, 112, 112], w: 68, h: 16 } },
      // 오늘의 카드: 2배 크기 카드 3장 나란히, 고른 뒤 이름·문구 한 줄. y는 화면 기준
      fortune: { panel: { x: 40, y: 6, w: 240, h: 170 }, title: 12, sub: 27, cards: { x: 52, y: 42, step: 74 }, name: null, line: 136, btn: { x: 124, y: 154, w: 72, h: 16 } },
      // 점술가 수련: 왼쪽 정보(직업·레벨·수련치·고른 기술), 오른쪽 기술 나무(갈래 3열 × 단계 3행)
      train: {
        panel: { x: 4, y: 4, w: 312, h: 172 }, ix: 12, iw: 126, title: 9, job: 27, bar: 45, xp: 51, pts: 64, rule: 81, name: 85, fx: 101, fxLines: 3, state: 139,
        cols: [162, 220, 278], head: 9, nodes: [27, 70, 113], node: 22, nameGap: 3,
        learn: { x: 12, y: 156, w: 60, h: 16 }, back: { x: 248, y: 156, w: 60, h: 16 }
      }
    },
    port: {
      W: 180, H: 320,
      label: { x: 15, y: 1 },
      nightTxt: { x: 4, y: 90 },
      candles: { x: 112, y: 1, maxX: 161 },
      score: { x: 176, y: 90 },
      soundPlay: { x: 161, y: 0, w: 19, h: 15 },
      guest: { x: 2, y: 16, w: 176, h: 72 },
      portrait: { x: 4, y: 18, w: 74, h: 52, sx: 123, sy: 56, zx: 141, zy: 68 },
      gName: { x: 81, y: 19 },
      gSay: { x: 81, y: 34, w: 94, lines: 3 },
      meter: { x: 4, y: 104, w: 110 },
      omen: { x: 116, y: 103, w: 62 },
      deck: { x: 4, y: 122, w: 34, h: 44 },
      row: { x: 42, y: 122, w: 134, h: 44 },
      peek: { y: 168 },
      btnDraw: { x: 6, y: 184, w: 96, h: 18 },
      btnStop: { x: 108, y: 184, w: 66, h: 18 },
      hint: { x: 90, y: 206, w: 176 },
      caption: { x: 2, y: 220, w: 176, h: 26, lines: 2 },
      track: { y: 250, cw: 23, ch: 30, gap: 2 },
      rulesNote: { x: 90, y: 284 },
      coach: { x: 2, y: 212, w: 176, h: 106, lines: 6 },
      light: { x: 90, y: 146, rx: 100, ry: 110 },
      ring: { x: 108, y: 142, rx: 70, ry: 30 },
      motes: { x: 6, y: 100, w: 168, h: 70 },
      banner: { x: 4, y: 110, w: 172, h: 72, btn: { x: 45, y: 160, w: 90, h: 18 } },
      title: { art: { sx: 70, sy: 0, w: 180, h: 150, x: 0, y: 14 }, panel: null, motes: { x: 40, y: 50, w: 100, h: 70 }, countY: 262 },
      menu: { xs: [30, 30, 30, 30], ys: [168, 192, 216, 240], ws: [120, 120, 120, 120], h: 18 },
      foot: { vx: 12, vy: 282, vAlign: 'left', dx: 12, dy: 296, dAlign: 'left', hx: null },
      version: { x: 6, y: 278, w: 110, h: 18 },
      badge: { x: 0, y: 0, w: 112, h: 16, tx: 4, ty: 1 },
      github: { x: 118, y: 276, w: 60, h: 22 },
      statsLink: { x: 116, y: 0, w: 45, h: 16 },
      soundTitle: { x: 161, y: 0, w: 19, h: 15 },
      smallHint: null,
      result: { x: 6, y: 20, w: 168, h: 280, title: 8, rank: 24, score: 40, track: 60, stats: 98, more: 112, cw: 22, ch: 28, gap: 2 },
      resBtn: { xs: [30, 30, 30], ys: [196, 220, 244], w: 120, h: 18 },
      statsScr: { title: 8, num: 28, lab: 42, cols: 2, rowGap: 34, line: 94, dist: 101, rowH: 14, nameX: 80, barX: 84, barW: 54, empty: 176, back: { x: 30, y: 244, w: 120, h: 18 } },
      pause: { x: 8, y: 66, w: 164, h: 186, title: 8, rules: 26, line: 66, note: 70, keys: 168, btn: { xs: [30, 30, 30], ys: [164, 188, 212], w: 120, h: 18 } },
      // 오늘의 카드: 카드 3장을 겹쳐 펼침(오른쪽이 위), 고른 뒤 이름 줄 + 문구 최대 2줄
      fortune: { panel: { x: 6, y: 44, w: 168, h: 228 }, title: 52, sub: 68, cards: { x: 10, y: 86, step: 46 }, name: 180, line: 196, btn: { x: 30, y: 234, w: 120, h: 18 } },
      train: {
        panel: { x: 4, y: 6, w: 172, h: 308 }, ix: 12, iw: 156, title: 12, job: 30, bar: 48, xp: 54, pts: 54, rule: 214, name: 218, fx: 234, fxLines: 2, state: 260,
        cols: [34, 90, 146], head: 72, nodes: [88, 131, 174], node: 22, nameGap: 3,
        learn: { x: 12, y: 284, w: 74, h: 18 }, back: { x: 94, y: 284, w: 74, h: 18 }
      }
    }
  };

  let L = A.LAYOUT = A.LAYOUTS.land;
  A.ORIENT = 'land';

  A.setOrientation = function (o) {
    L = A.LAYOUT = A.LAYOUTS[o];
    A.ORIENT = o;
    A.W = L.W;
    A.H = L.H;
  };

  A.menuRects = function () {
    return L.menu.xs.map(function (x, i) { return { x: x, y: L.menu.ys[i], w: L.menu.ws[i], h: L.menu.h }; });
  };
  A.resultRects = function () {
    return L.resBtn.xs.map(function (x, i) { return { x: x, y: L.resBtn.ys[i], w: L.resBtn.w, h: L.resBtn.h }; });
  };
  A.versionRect = function () { return Object.assign({}, L.version); };
  A.githubRect = function () { return Object.assign({}, L.github); };
  A.statsLinkRect = function () { return Object.assign({}, L.statsLink); };
  A.statsBackRect = function () { return Object.assign({}, L.statsScr.back); };
  A.badgeRect = function () { return { x: L.badge.x, y: L.badge.y, w: L.badge.w, h: L.badge.h }; };
  A.soundRect = function (screen) { return Object.assign({}, screen === 'play' ? L.soundPlay : L.soundTitle); };
  A.deckRect = function () { return Object.assign({}, L.deck); };
  A.bannerBtnRect = function () { return Object.assign({}, L.banner.btn); };
  A.pauseRects = function () {
    const B = L.pause.btn;
    return B.xs.map(function (x, i) { return { x: x, y: B.ys[i], w: B.w, h: B.h }; });
  };
  // 머리줄 메뉴 버튼: 줄 세 개 아이콘 + 판 이름까지 누름 칸
  A.pauseBtnRect = function (label) { return { x: 0, y: 0, w: L.label.x + A.textWidth(label || '', 'body') + 3, h: 15 }; };

  // 누름 칸 여유: 큰 버튼은 그림보다 좌우 2px·위아래 3px 넓게 받음(작은 화면 손가락 대응). 아이콘·링크는 배치표 칸 자체를 넓게 잡음
  A.HIT_PAD = { x: 2, y: 3 };
  A.grow = function (r) { return { x: r.x - A.HIT_PAD.x, y: r.y - A.HIT_PAD.y, w: r.w + 2 * A.HIT_PAD.x, h: r.h + 2 * A.HIT_PAD.y }; };
  A.inBtn = function (p, r) { return A.inRect(p, A.grow(r)); };

  // 누름 연출용: 버튼 이름 → 칸
  A.buttonRect = function (key) {
    if (/^menu\d$/.test(key)) return A.menuRects()[Number(key[4])];
    if (/^res\d$/.test(key)) return A.resultRects()[Number(key[3])];
    if (key === 'draw') return Object.assign({}, L.btnDraw);
    if (key === 'stop') return Object.assign({}, L.btnStop);
    if (key === 'banner' || key === 'event') return A.bannerBtnRect();
    if (key === 'back') return A.statsBackRect();
    if (key === 'fbtn') return A.fortuneBtnRect();
    if (key === 'tlearn') return Object.assign({}, L.train.learn);
    if (key === 'tback') return Object.assign({}, L.train.back);
    if (/^pause\d$/.test(key)) return A.pauseRects()[Number(key[5])];
    return null;
  };

  // 뒤집은 카드 줄: 5장까지 나란히, 그보다 많으면 겹쳐서 줄 폭 안에
  A.rowRects = function (count) {
    const R = L.row;
    const w = 34;
    const step = count <= 1 ? 36 : Math.min(36, Math.floor((R.w - w) / (count - 1)));
    const out = [];
    for (let i = 0; i < count; i++) out.push({ x: R.x + i * step, y: R.y, w: w, h: R.h });
    return out;
  };

  // 밤 진행표 칸(가운데 정렬). 밤이 많으면 칸 폭을 줄여 maxW 안에 맞춤
  A.trackRects = function (nights, T, y0, maxW) {
    const room = maxW || A.W - 4;
    const cw = Math.min(T.cw, Math.floor((room - (nights - 1) * T.gap) / nights));
    const total = nights * cw + (nights - 1) * T.gap;
    const x0 = Math.round((A.W - total) / 2);
    const out = [];
    for (let i = 0; i < nights; i++) out.push({ x: x0 + i * (cw + T.gap), y: y0, w: cw, h: T.ch });
    return out;
  };

  A.candleStep = function (count) {
    const C = L.candles;
    return count <= 1 ? 8 : Math.max(4, Math.min(8, Math.floor((C.maxX - C.x - 22 - 3) / (count - 1))));
  };

  A.inRect = function (p, r) { return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h; };

  function fill(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

  // 1px 테두리 상자(둥근 모서리·그림자 없음)
  function box(ctx, r, bg, border) {
    fill(ctx, r.x, r.y, r.w, r.h, border);
    fill(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, bg);
  }

  // 확인 표시(7×6): 오늘의 손님을 마친 날 메뉴 버튼 글자 뒤
  const CHECK = ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'];
  // 버튼: 평소엔 아래 1px 턱(높이감), 누르면 1px 내려앉고 금색 바탕·잉크 글자로 뒤집힘
  // o: { on, hot, down, pulse, check }
  function button(ctx, r, label, o) {
    const on = o.on !== false;
    const down = on && o.down;
    const h = r.h - 1;
    const y = r.y + (down ? 1 : 0);
    if (!down) fill(ctx, r.x + 1, r.y + h, r.w - 2, 1, on ? P.rust : P.line);
    const border = !on ? P.dusk : down || o.hot || o.pulse ? P.cream : P.gold;
    const bg = down ? P.gold : o.hot && on ? P.deep : P.ink;
    FX.panel(ctx, { x: r.x, y: y, w: r.w, h: h }, bg, border, on && !down ? P.flame : null);
    const ty = y + Math.floor((h - 14) / 2) + 1;
    const col = down ? P.ink : on ? (o.col || P.bone) : P.slate;
    if (!o.check) { A.drawText(ctx, label, r.x + r.w / 2, ty, col, 'bold', 'center'); return; }
    const tw = A.textWidth(label, 'bold');
    const x0 = Math.round(r.x + (r.w - tw - 9) / 2);
    A.drawText(ctx, label, x0, ty, col, 'bold');
    CHECK.forEach(function (row, k) {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') fill(ctx, x0 + tw + 2 + i, ty + 4 + k, 1, 1, down ? P.ink : P.lichen);
    });
  }

  const PRESS_MS = 160;
  function isDown(S, key, now) { return !!S.press && S.press.key === key && now - S.press.t < PRESS_MS; }

  // 링크: 글자 + 아이콘 + 밑줄. icon: out(바깥 화살표, 다른 사이트) / bars(막대, 기록 화면)
  function link(ctx, r, label, hot, align, icon) {
    const w = A.textWidth(label, 'body');
    const x = align === 'right' ? r.x + r.w - 9 - w : r.x + 2;
    const y = r.y + Math.floor((r.h - 14) / 2);
    const col = hot ? P.gold : P.ash;
    A.drawText(ctx, label, x, y, col, 'body');
    const ax = x + w + 2;
    const ay = y + 3;
    if (icon === 'bars') {
      [3, 5, 2].forEach(function (h, k) { fill(ctx, ax + k * 2, ay + 6 - h, 1, h, col); });
    } else {
      fill(ctx, ax + 1, ay, 4, 1, col);
      fill(ctx, ax + 4, ay, 1, 4, col);
      for (let k = 0; k < 3; k++) fill(ctx, ax + 3 - k, ay + 1 + k, 1, 1, col);
    }
    fill(ctx, x, y + 12, w, 1, hot ? P.gold : P.dusk);
  }

  // 소리 켬/끔 표시(9×8): 켬은 음파, 끔은 붉은 X
  const SPEAKER = ['...#.....', '..##..#..', '####...#.', '####.#.#.', '####.#.#.', '####...#.', '..##..#..', '...#.....'];
  const SPEAKER_OFF = ['...#.....', '..##.....', '####.#.#.', '####..#..', '####.#.#.', '####.....', '..##.....', '...#.....'];
  function speaker(ctx, r, on, hot) {
    const rows = on ? SPEAKER : SPEAKER_OFF;
    const body = hot ? P.gold : P.ash;
    const x0 = r.x + Math.floor((r.w - 9) / 2);
    const y0 = r.y + Math.floor((r.h - 8) / 2);
    rows.forEach(function (row, y) {
      for (let x = 0; x < 9; x++) {
        if (row[x] !== '#') continue;
        fill(ctx, x0 + x, y0 + y, 1, 1, x >= 5 ? (on ? body : P.red) : body);
      }
    });
  }

  function canvas2d(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const d = c.getContext('2d');
    d.imageSmoothingEnabled = false;
    return { c: c, d: d };
  }

  // ---------- 카드 ----------
  // 앞면: 녹 테두리, 위 3×5 번호, 가운데 그림 창(후광 점묘 + 16px 문양), 아래 이름. 역방향은 180도 회전 + 포도주색 판
  const faces = {};
  function face(id, w, h, rev, frame, dim, showName) {
    const key = [id, w, h, rev ? 1 : 0, frame, dim ? 1 : 0, showName ? 1 : 0].join('|');
    if (faces[key]) return faces[key];
    const o = canvas2d(w, h);
    const d = o.d;
    const c = A.card(id);
    const xxii = id === A.XXII;
    fill(d, 0, 0, w, h, frame);
    fill(d, 1, 1, w - 2, h - 2, xxii ? P.void : P.ink);
    const top = rev ? 15 : 8;
    fill(d, 2, top, w - 4, 20, xxii ? P.blood : P.line);
    fill(d, 3, top + 1, w - 6, 18, xxii ? P.void : P.deep);
    // 후광: 가운데 50%, 바깥 25% 점묘(원형 그라데이션 대신)
    const glow = FX.GLOW[id] || P.plum;
    const cx = w / 2;
    const cy = top + 10;
    const rx = (w - 6) / 2;
    d.fillStyle = glow;
    for (let y = top + 1; y < top + 19; y++) {
      for (let x = 3; x < w - 3; x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / 9;
        const e = dx * dx + dy * dy;
        if ((e < 0.36 && (x + y) % 2 === 0) || (e < 1 && x % 2 === 0 && y % 2 === 0)) d.fillRect(x, y, 1, 1);
      }
    }
    if (FX.EMBLEM[id]) FX.sprite(d, FX.EMBLEM[id], Math.floor((w - 16) / 2), top + 2, rev);
    else A.drawText(d, c.short, w / 2, top + 3, P.gold, 'bold', 'center');
    // 위 숫자 = 이 카드가 주는 빛(+3). 카드 번호는 쓰지 않음(빛 값으로 오해). 역방향·빛 없는 특수 카드는 숫자 없음
    if (!rev && c.v > 0) FX.num(d, '+' + c.v, w / 2, 2, dim ? P.dusk : P.gold);
    if (rev) {
      fill(d, 1, 1, w - 2, 14, P.wine);
      A.drawText(d, A.T.reversed, w / 2, 1, P.bone, 'body', 'center');
    } else if (showName && A.textWidth(c.short, 'body') <= w - 4) {
      A.drawText(d, c.short, w / 2, 29, dim ? P.dusk : xxii ? P.red : P.bone, 'body', 'center');
    }
    if (dim) FX.dither(d, 0, 0, w, h, P.void, 50);
    faces[key] = o.c;
    return o.c;
  }

  A.cardFace = face; // 시험·캡처용

  // 뒷면: 금 테두리, 보랏빛 바탕, 빛살, 금 고리 속 눈
  function back(w, h) {
    const key = 'back|' + w + '|' + h;
    if (faces[key]) return faces[key];
    const o = canvas2d(w, h);
    const d = o.d;
    fill(d, 0, 0, w, h, P.gold);
    fill(d, 1, 1, w - 2, h - 2, P.deep);
    box(d, { x: 2, y: 2, w: w - 4, h: h - 4 }, P.deep, P.rust);
    const cx = Math.floor(w / 2);
    const cy = Math.floor(h / 2);
    d.fillStyle = P.plum;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + Math.PI / 8;
      for (let t = 9; t < 30; t++) {
        const x = Math.round(cx + Math.cos(a) * t);
        const y = Math.round(cy + Math.sin(a) * t);
        if (x > 2 && x < w - 3 && y > 2 && y < h - 3) d.fillRect(x, y, 1, 1);
      }
    }
    for (let k = 0; k < 64; k++) {
      const a = k / 64 * Math.PI * 2;
      fill(d, Math.round(cx + Math.cos(a) * 7), Math.round(cy + Math.sin(a) * 7), 1, 1, P.gold);
    }
    fill(d, cx - 5, cy - 5, 11, 11, P.ink);
    fill(d, cx - 6, cy - 4, 13, 9, P.ink);
    fill(d, cx - 3, cy - 1, 7, 3, P.cream);
    fill(d, cx - 2, cy - 2, 5, 5, P.cream);
    fill(d, cx - 1, cy - 1, 3, 3, P.red);
    fill(d, cx, cy - 1, 1, 3, P.blood);
    faces[key] = o.c;
    return o.c;
  }

  // opt: { rev, frame, dim, lifted, showName, flipT, flash, back, dx }
  function card(ctx, r, id, opt, now) {
    const lift = opt.lifted ? 2 : 0;
    const x = r.x + (opt.dx || 0);
    const y = r.y - lift;
    const w = r.w;
    const h = r.h;
    fill(ctx, x + 1, r.y + h, w, 1, P.void);
    fill(ctx, x + w, r.y + 1, 1, h, P.void);
    if (opt.flipT !== undefined && now >= opt.flipT && now - opt.flipT < 135) {
      const k = Math.floor((now - opt.flipT) / 45);
      const fw = [Math.ceil(w / 2), 2, Math.ceil(w / 2)][k];
      const fx = x + Math.floor((w - fw) / 2);
      fill(ctx, fx, y, fw, h, k === 1 ? P.cream : P.gold);
      if (fw > 2) fill(ctx, fx + 1, y + 1, fw - 2, h - 2, k === 0 ? P.deep : P.ink);
      return;
    }
    if (opt.back) { ctx.drawImage(back(w, h), x, y); return; }
    const frame = opt.lifted ? P.cream : opt.frame || (opt.rev ? P.red : P.rust);
    ctx.drawImage(face(id, w, h, !!opt.rev, frame, !!opt.dim, opt.showName !== false), x, y);
    if (opt.flash) fill(ctx, x + 3, y + (opt.rev ? 16 : 9), w - 6, 18, P.cream);
  }

  // ---------- 배경: 촛불 빛 웅덩이 + 의식 원 ----------
  function lightStep(S, now) {
    if (FX.reduce) return 0;
    const n = S.run && S.run.n;
    if (n && n.status === 'bust') return -3;
    if (S.anim && S.anim.kind === 'draw' && now >= S.anim.rt && now - S.anim.rt < 300) return 2 + Math.floor(now / 90) % 2;
    const base = n ? -n.omen : 0; // 흉조가 쌓일수록 빛이 줄어듦
    return base + [0, 1, 0, -1][FX.flick('light', now, 170)];
  }

  function table(ctx, S, now, k) {
    ctx.drawImage(FX.lightLayer(A.W, A.H, L.light, k), 0, 0);
    const n = S.run.n;
    const danger = A.danger(S.run);
    const busy = !!S.anim;
    FX.ring(ctx, L.ring, danger ? P.wine : busy ? P.gold : P.rust, FX.reduce ? 0 : Math.floor(now / (busy ? 60 : danger ? 140 : 280)));
    FX.motes(ctx, now, L.motes, 6, [P.mauve, P.plum, P.ash]);
  }

  // ---------- 머리줄 ----------
  function candleIcon(ctx, x, y, lit, now, i, smokeT) {
    if (lit) {
      fill(ctx, x, y + 4, 3, 7, P.bone);
      fill(ctx, x, y + 4, 1, 7, P.cream);
      fill(ctx, x + 2, y + 5, 1, 6, P.ash);
      const f = FX.reduce ? 0 : FX.flick('hc' + i, now, 150);
      fill(ctx, x + 1, y + 3, 1, 1, P.gold);
      if (f !== 1) fill(ctx, x + 1, y + 2, 1, 1, P.flame);
      if (f === 2) fill(ctx, x + 1, y + 1, 1, 1, P.flame);
      if (f === 3) fill(ctx, x + (i % 2 ? 2 : 0), y + 2, 1, 1, P.flame);
    } else {
      fill(ctx, x, y + 7, 3, 4, P.dusk);
      fill(ctx, x + 2, y + 8, 1, 3, P.stone);
      fill(ctx, x + 1, y + 6, 1, 1, P.stone);
      if (smokeT !== undefined && now >= smokeT && now - smokeT < 900 && !FX.reduce) {
        const s = Math.floor((now - smokeT) / 150);
        fill(ctx, x + 1 + (s % 2), y + 4 - s, 1, 1, P.ash);
        if (s > 0) fill(ctx, x + 1 - (s % 2), y + 6 - s, 1, 1, P.dusk);
      }
    }
  }

  function header(ctx, S, now) {
    const run = S.run;
    fill(ctx, 0, 0, A.W, 14, P.ink);
    fill(ctx, 0, 14, A.W, 1, P.rust);
    // 메뉴 버튼(줄 세 개, 9×7) + 판 이름. 누르면 일시 정지 창
    const mc = S.hot === 'pause' || S.pause ? P.gold : P.ash;
    [4, 7, 10].forEach(function (y) { fill(ctx, 3, y, 9, 1, mc); });
    A.drawText(ctx, S.label, L.label.x, L.label.y, S.hot === 'pause' ? P.gold : P.ash, 'body');
    const C = L.candles;
    A.drawText(ctx, A.T.candle, C.x, C.y, P.ash, 'body');
    // 촛불이 많으면 간격을 좁혀 maxX 안에 맞춤(촛불 그림 폭 3px)
    const step = A.candleStep(run.p.candles);
    for (let i = 0; i < run.p.candles; i++) {
      candleIcon(ctx, C.x + 22 + i * step, C.y, i < run.candles, now, i, i === run.candles ? S.candleOutT : undefined);
    }
    const nightLine = A.T.night + ' ' + (run.night + 1) + '/' + run.p.nights;
    A.drawText(ctx, nightLine, L.nightTxt.x, L.nightTxt.y, P.bone, 'body');
    const sc = S.scoreShown === undefined ? run.score : S.scoreShown;
    A.drawText(ctx, A.T.score + ' ' + sc, L.score.x, L.score.y, P.gold, 'body', 'right');
    // 소리 끄기 장난(제4의 벽): 2.6초 동안 꺼진 것처럼 보임(실제 설정은 그대로)
    speaker(ctx, L.soundPlay, A.Audio.on && !A.fakeMuted(S, now), S.hot === 'sound');
  }
  A.fakeMuted = function (S, now) { return !!S.fakeMute && now >= S.fakeMute.t && now - S.fakeMute.t < A.META_MS.mute; };
  A.glitching = function (S, now) { return S.glitchT !== undefined && now >= S.glitchT && now - S.glitchT < A.META_MS.glitch; };

  // ---------- 손님: 초상(키아트 속 두건 쓴 손님) + 이름 + 말 ----------
  // 흉조 0: 평소, 1: 눈이 붉어짐, 2 이상·실패: 얼굴이 두 배로 다가옴, 성공: 점묘로 흐려짐
  function portrait(ctx, S, now) {
    const R = L.portrait;
    const n = S.run.n;
    // 돌아온 사람을 들여다봄(제4의 벽): 1.4초 다가옴
    const peer = S.peerT !== undefined && now >= S.peerT && now - S.peerT < A.META_MS.peer;
    const close = A.danger(S.run) || n.status === 'bust' || peer;
    const flare = n.status === 'bust' || (S.knockT !== undefined && now - S.knockT < 1200);
    fill(ctx, R.x, R.y, R.w, R.h, P.void);
    const eyes = FX.keyEyePoints();
    if (close) {
      // 흔들림: 위험할수록 1px씩 떨림
      const j = FX.reduce ? 0 : (FX.flick('face', now, 90) === 0 ? 1 : 0);
      FX.spritePart(ctx, 'keyart', R.zx + j, R.zy, R.w / 2, R.h / 2, R.x, R.y, 2);
      const lit = flare || Math.floor(now / 260) % 3 !== 0;
      if (lit) eyes.forEach(function (e) { fill(ctx, R.x + (e[0] - R.zx - j) * 2, R.y + (e[1] - R.zy) * 2, 2, 2, flare ? P.cream : P.red); });
    } else {
      FX.keyArt(ctx, now, { sx: R.sx, sy: R.sy, w: R.w, h: R.h }, R.x, R.y);
      // 붉은 눈: 키아트 숨쉬기·눈 돌리기만큼 같이 옮김
      const pose = FX.keyPose(now, FX.eyeCenter(R, R.x, R.y));
      if (n.omen >= 1) eyes.forEach(function (e) { fill(ctx, R.x + e[0] + pose.gx - R.sx, R.y + e[1] + pose.b + pose.gy - R.sy, 1, 1, P.red); });
    }
    if (n.status === 'win') FX.dither(ctx, R.x, R.y, R.w, R.h, P.void, 50, Math.floor(now / 200) % 2);
    if (n.status === 'bust' && !FX.reduce && now - (S.nightEndT || 0) < 400 && Math.floor(now / 70) % 2 === 0) FX.dither(ctx, R.x, R.y, R.w, R.h, P.red, 25);
  }

  const TYPE_MS = 34;
  function guestPanel(ctx, S, now) {
    const G = L.guest;
    FX.panel(ctx, G, P.ink, P.rust, P.gold);
    portrait(ctx, S, now);
    const g = A.guestOf(S.run);
    A.drawText(ctx, g.name, L.gName.x, L.gName.y, P.gold, 'bold');
    const say = S.say || { text: g.ask, t: -1e9 };
    let budget = FX.reduce ? Infinity : Math.floor((now - say.t) / TYPE_MS);
    let y = L.gSay.y;
    const lines = A.wrap(say.text, L.gSay.w, 'body').slice(0, L.gSay.lines);
    // 깨진 대사(v1.4): 뒤섞인 글자로 찍히다가 앞에서부터 제자리로. 아직 뒤섞인 글자는 붉게
    const garbled = say.garble ? A.garbleLines(lines, now - say.t, TYPE_MS) : null;
    const col = say.hot ? P.cream : P.bone;
    lines.forEach(function (line, k) {
      const chars = garbled ? garbled[k].chars : Array.from(line);
      const n = Math.max(0, Math.min(chars.length, budget));
      budget -= chars.length;
      if (n && !garbled) A.drawText(ctx, chars.slice(0, n).join(''), L.gSay.x, y, col, 'body');
      let x = L.gSay.x;
      if (garbled) for (let i = 0; i < n; i++) { A.drawText(ctx, chars[i], x, y, garbled[k].bad[i] ? P.red : col, 'body'); x += A.textWidth(chars[i], 'body'); }
      y += 12;
    });
  }

  // ---------- 빛 막대·흉조 칸 ----------
  function meter(ctx, S, now) {
    const M = L.meter;
    const n = S.run.n;
    const Lv = A.effLight(n);
    // 말이 없는 밤: 멈추기 전에는 목표 빛 대신 '?'와 범위(작은 값까지 실선 칸, 큰 값까지 점선 칸)
    const veil = n.veil && n.status === 'draw' ? n.veil : null;
    if (veil) { veilMeter(ctx, M, n, Lv, veil, now); return; }
    const met = Lv >= n.demand;
    const label = A.T.light + ' ' + Lv + '/' + n.demand;
    A.drawText(ctx, label, M.x, M.y, met ? P.gold : P.bone, 'body');
    const x0 = M.x + A.textWidth(label, 'body') + 4;
    // 배수 표시(×2) 자리를 비워 둠. 표시는 빛 칸 바로 뒤(오른쪽 끝에 두면 옆 '흉조'와 붙어 '흉조 ×2'로 읽힘)
    const multTxt = n.mult > 1 ? '×' + n.mult : '';
    const right = M.x + M.w - (multTxt ? A.textWidth(multTxt, 'body') + 2 : 0);
    const room = right - x0;
    const unit = 5;
    const fits = Math.floor(room / unit);
    let x = x0;
    for (let i = 0; i < n.demand && i < fits; i++) {
      const r = { x: x, y: M.y + 3, w: 4, h: 7 };
      if (i < Lv) { fill(ctx, r.x, r.y, r.w, r.h, P.gold); fill(ctx, r.x, r.y, r.w, 1, P.cream); fill(ctx, r.x + 3, r.y + 1, 1, 6, P.flame); }
      else box(ctx, r, P.ink, P.line);
      x += unit;
    }
    // 초과 빛: 구분선 뒤 크림색(×2 점수)
    const extra = Math.max(0, Lv - n.demand);
    if (extra > 0) {
      fill(ctx, x, M.y + 2, 1, 9, P.rust);
      x += 2;
      const can = Math.max(0, Math.floor((right - x - 6) / unit));
      for (let i = 0; i < Math.min(extra, can); i++) { fill(ctx, x, M.y + 3, 4, 7, P.cream); x += unit; }
      if (extra > can) { A.drawText(ctx, '+', x, M.y, P.cream, 'body'); x += A.textWidth('+', 'body') + 1; }
    }
    if (multTxt) A.drawText(ctx, multTxt, Math.min(x + 1, M.x + M.w - A.textWidth(multTxt, 'body')), M.y, P.flame, 'body');
    if (met && n.status === 'draw' && !FX.reduce && Math.floor(now / 500) % 2 === 0) fill(ctx, x0, M.y + 11, Math.min(n.demand, fits) * unit - 1, 1, P.gold);
  }

  A.meterLabel = function (n) { return A.T.light + ' ' + A.effLight(n) + '/' + (n.veil && n.status === 'draw' ? '?' : n.demand); };
  function veilMeter(ctx, M, n, Lv, veil, now) {
    const label = A.meterLabel(n);
    const met = Lv >= veil.lo;
    A.drawText(ctx, label, M.x, M.y, met ? P.mauve : P.bone, 'body');
    const x0 = M.x + A.textWidth(label, 'body') + 4;
    const multTxt = n.mult > 1 ? '×' + n.mult : '';
    const right = M.x + M.w - (multTxt ? A.textWidth(multTxt, 'body') + 2 : 0);
    const unit = 5;
    const fits = Math.floor((right - x0) / unit);
    const count = Math.max(veil.hi, Lv);
    let x = x0;
    for (let i = 0; i < count && i < fits; i++) {
      const r = { x: x, y: M.y + 3, w: 4, h: 7 };
      if (i < Lv) { fill(ctx, r.x, r.y, r.w, r.h, P.gold); fill(ctx, r.x, r.y, r.w, 1, P.cream); fill(ctx, r.x + 3, r.y + 1, 1, 6, P.flame); }
      else if (i < veil.lo) box(ctx, r, P.ink, P.line);
      else if (i < veil.hi) { fill(ctx, r.x, r.y, 4, 1, P.mauve); fill(ctx, r.x, r.y + 6, 4, 1, P.mauve); fill(ctx, r.x, r.y + 2, 1, 3, P.mauve); fill(ctx, r.x + 3, r.y + 2, 1, 3, P.mauve); }
      x += unit;
    }
    if (count > fits) { A.drawText(ctx, '+', x, M.y, P.cream, 'body'); x += A.textWidth('+', 'body') + 1; }
    if (multTxt) A.drawText(ctx, multTxt, Math.min(x + 1, M.x + M.w - A.textWidth(multTxt, 'body')), M.y, P.flame, 'body');
    // 범위 안쪽 칸 위에 보라 '?' 점멸(동작 줄이기면 고정)
    if (!FX.reduce && Math.floor(now / 700) % 2 === 0) fill(ctx, x0 + veil.lo * unit, M.y + 11, Math.max(0, Math.min(veil.hi, fits) - veil.lo) * unit - 1, 1, P.plum);
  }

  // 흉조 칸: 그림 종류마다 한 칸(12×12, 그림 10×10). 켜진 그림은 붉은 칸, 꺼진 그림은 어두운 윤곽만
  // 같은 그림이 또 나와 실패하면 그 칸이 크림색으로 깜박임
  A.omenRect = function (i) { return { x: L.omen.x + 22 + i * 14, y: L.omen.y + 1, w: 12, h: 12 }; };

  function omenMark(ctx, kind, x, y, hot) {
    box(ctx, { x: x, y: y, w: 12, h: 12 }, hot ? P.cream : P.wine, P.red);
    if (!hot) FX.sprite(ctx, A.OMENS[kind].icon, x + 1, y + 1);
  }

  function omens(ctx, S, now) {
    const O = L.omen;
    const run = S.run;
    const n = run.n;
    const danger = A.danger(run);
    A.drawText(ctx, A.T.omen, O.x, O.y + 1, danger ? P.red : P.ash, 'body');
    for (let i = 0; i < run.p.kinds; i++) {
      const r = A.omenRect(i);
      const lit = n.omens.indexOf(i) >= 0;
      const dup = n.dup === i && n.status === 'bust';
      const flash = S.omenFlash && i === S.omenFlash.i && now - S.omenFlash.t < 400 && Math.floor((now - S.omenFlash.t) / 100) % 2 === 0;
      if (lit || dup) {
        omenMark(ctx, i, r.x, r.y, flash || (dup && !FX.reduce && Math.floor(now / 200) % 2 === 0));
      } else {
        box(ctx, r, P.ink, P.line);
        FX.silhouette(ctx, A.OMENS[i].icon, r.x + 1, r.y + 1, P.deep);
      }
    }
  }

  // ---------- 카드 더미·뒤집은 카드 ----------
  function deck(ctx, S, now) {
    const n = S.run.n;
    const D = L.deck;
    const left = n.deck.length - n.pos;
    const layers = Math.min(3, Math.ceil(left / 7));
    for (let k = layers - 1; k >= 1; k--) box(ctx, { x: D.x + k, y: D.y + k, w: D.w, h: D.h }, P.deep, P.rust);
    const can = A.canDraw(S.run) && !S.anim && A.tutorAllows(S, 'draw');
    const lifted = can && S.hot === 'deck';
    // 불길한 예감: 카드 더미가 붉게 떨림(1.2초마다 0.3초 좌우 1px), 붉은 테두리
    const dread = A.dreadOn(S.run) && !S.anim;
    const shake = dread && !FX.reduce && now % 1200 < 300 ? (Math.floor(now / 60) % 2 ? 1 : -1) : 0;
    if (shake) { ctx.save(); ctx.translate(shake, 0); }
    // 남은 장 수: 맨 위 카드 왼쪽 위 작은 패(빛 막대와 떨어지게 카드 안에 표시)
    // 자리를 비운 사이 맨 위 카드가 2px 밀려 있음(제4의 벽, 5.2초 뒤 제자리)
    const nud = S.nudgeT !== undefined && now >= S.nudgeT && now - S.nudgeT < A.META_MS.nudge ? 2 : 0;
    if (left > 0) {
      const T = nud ? Object.assign({}, D, { x: D.x + nud, y: D.y + 1 }) : D;
      card(ctx, T, 0, { back: true, lifted: lifted }, now);
      // 남은 장 수: 5장 이하일 때만 'N장'(붉은 글자). 평소 숫자는 카드 빛 값과 헷갈려 표시하지 않음
      if (left <= A.DECK_WARN) {
        const t = left + A.T.cards;
        const tw = A.textWidth(t, 'body');
        const by = T.y + 3 - (lifted ? 2 : 0);
        box(ctx, { x: Math.round(T.x + (T.w - tw) / 2) - 3, y: by, w: tw + 6, h: 13 }, P.ink, P.red);
        A.drawText(ctx, t, T.x + T.w / 2, by + 1, P.red, 'body', 'center');
      }
    } else {
      FX.dashRect(ctx, D, P.line, 0);
      A.drawText(ctx, '0' + A.T.cards, D.x + D.w / 2, D.y + D.h / 2 - 6, P.ash, 'body', 'center');
    }
    if (dread) outline(ctx, { x: D.x - 1, y: D.y - 1, w: D.w + 2, h: D.h + 2 }, Math.floor(now / 200) % 2 ? P.red : P.wine);
    if (shake) ctx.restore();
    // 속삭임: 진짜로 본 방향(여사제·별빛 엿보기)이 없을 때만. 보라 띠 + 물음표, 아래 '속삭임'
    const wh = !n.peek && !S.anim ? A.whisperOf(S.run) : null;
    if (wh && left > 0) {
      const up = wh === 'up';
      const r = { x: D.x, y: D.y + D.h - 13, w: D.w, h: 13 };
      fill(ctx, r.x, r.y, r.w, r.h, P.plum);
      A.drawText(ctx, (up ? A.T.upright : A.T.reversed) + '?', r.x + r.w / 2, r.y, P.bone, 'body', 'center');
      A.drawText(ctx, A.T.whisperTag, D.x + D.w / 2, L.peek.y, P.mauve, 'body', 'center');
    }
    if (n.peek && n.status === 'draw') {
      const up = n.peek === 'up';
      const r = { x: D.x, y: D.y + D.h - 13, w: D.w, h: 13 };
      fill(ctx, r.x, r.y, r.w, r.h, up ? P.gold : P.wine);
      A.drawText(ctx, up ? A.T.upright : A.T.reversed, r.x + r.w / 2, r.y, up ? P.ink : P.bone, 'body', 'center');
      A.drawText(ctx, A.T.next, D.x + D.w / 2, L.peek.y, up ? P.gold : P.red, 'body', 'center');
    }
    if (S.debug.showNext && S.mode === 'practice' && n.deck[n.pos]) {
      const c = n.deck[n.pos];
      A.drawText(ctx, c.id + (c.rev ? 'R' : ''), D.x + D.w / 2, L.peek.y, P.mist, 'body', 'center');
    }
  }

  // 연출 타이밍(60_main.js와 공유): 미끄러짐 → 머뭇거림(흔들림) → 뒤집기
  A.SLIDE_MS = 120;
  A.FLIP_MS = 135;
  // 카드 더미 남은 장 수는 이 값 이하일 때만 표시
  A.DECK_WARN = 5;

  function rowCards(ctx, S, now) {
    const n = S.run.n;
    const a = S.anim;
    const pending = a && a.kind === 'draw' && !a.ev;
    const count = n.table.length + (pending ? 1 : 0);
    const rects = A.rowRects(Math.max(1, count));
    n.table.forEach(function (t, i) {
      const r = rects[i];
      const fresh = a && a.kind === 'draw' && a.ev && i === n.table.length - 1;
      // 멈출 때 달 공개: 정해진 시각까지 뒷면, 그 뒤 뒤집기(운이 나쁘면 붉은 테두리 역방향)
      const moonT = a && a.kind === 'stop' && a.reveal ? a.reveal[i] : undefined;
      if (t.hidden && (moonT === undefined || now < moonT)) {
        card(ctx, r, t.id, { back: true }, now);
        if (moonT === undefined) A.drawText(ctx, A.T.hidden, r.x + r.w / 2, r.y + 15, P.gold, 'bold', 'center');
        return;
      }
      const bad = t.bad || (moonT !== undefined && !t.alt);
      const flipT = fresh ? a.rt : moonT;
      const goneAt = a && a.ev && a.ev.gone && a.ev.gone.indexOf(i) >= 0 ? a.rt + A.FLIP_MS + 120 : 0;
      const showGone = t.gone && now >= goneAt;
      const flashing = (fresh && now - a.rt - A.FLIP_MS < 80 && now >= a.rt + A.FLIP_MS) || (goneAt && now < goneAt && now >= goneAt - 150);
      card(ctx, r, t.id, {
        rev: t.rev || bad, frame: bad || t.id === A.XXII ? P.red : null,
        dim: showGone, flipT: flipT, flash: flashing
      }, now);
      if (showGone) { fill(ctx, r.x + 6, r.y + 21, r.w - 12, 1, P.red); }
      // 이 카드가 켠 흉조 그림: 역방향은 왼쪽 아래, 정방향(악마·수레바퀴)은 왼쪽 위
      else if (t.ok !== null && t.ok !== undefined && !(flipT !== undefined && now < flipT + A.FLIP_MS)) {
        omenMark(ctx, t.ok, r.x + 1, t.rev || bad ? r.y + r.h - 13 : r.y + 1, false);
      }
    });
    if (pending) {
      const i = n.table.length;
      const to = rects[i];
      const D = L.deck;
      const k = Math.min(1, (now - a.t0) / A.SLIDE_MS);
      const step = Math.floor(k * 3) / 3;
      const shake = FX.reduce || k < 1 ? 0 : (Math.floor((now - a.t0) / 60) % 2 ? 1 : -1) * (n.omen >= 1 ? 1 : 0);
      const lift = k < 1 ? 0 : Math.floor((now - a.t0) / 120) % 2;
      const r = { x: Math.round(D.x + (to.x - D.x) * step), y: Math.round(D.y + (to.y - D.y) * step) - lift, w: to.w, h: to.h };
      card(ctx, r, 0, { back: true, dx: shake }, now);
    }
  }

  function buttons(ctx, S, now) {
    const run = S.run;
    const idle = !S.anim && !S.banner;
    const canDraw = idle && A.canDraw(run) && A.tutorAllows(S, 'draw');
    const canStop = idle && A.canStop(run) && A.tutorAllows(S, 'stop');
    button(ctx, L.btnDraw, A.T.draw, { on: canDraw || isDown(S, 'draw', now), hot: S.hot === 'draw', down: isDown(S, 'draw', now) });
    const pulse = canStop && !FX.reduce && Math.floor(now / 450) % 2 === 0;
    // 못 누르는 때 누르면 0.24초 좌우 1px 흔들림(이유는 아래 안내 줄이 깜박이며 알려 줌)
    const dx = A.denyShake(S, now);
    const R = dx ? Object.assign({}, L.btnStop, { x: L.btnStop.x + dx }) : L.btnStop;
    // 글자 장난(제4의 벽): 1.2초 동안 '계속해'(붉은 글자), 버튼이 꿈틀거림. 누르면 그대로 멈춤
    const g = A.glitching(S, now);
    const o = { on: canStop || isDown(S, 'stop', now), hot: S.hot === 'stop', down: isDown(S, 'stop', now), pulse: pulse && !g, col: g ? P.red : null };
    if (g) squirm(ctx, R, A.T.glitchStop, o, now - S.glitchT);
    else button(ctx, R, A.T.stop, o);
  }

  // 꿈틀거리는 버튼: 버튼을 따로 그린 뒤 가로 줄마다 좌우, 세로 줄마다 위아래로 어긋나게 옮겨 그림
  // 세기는 괴물 목소리 음절마다 커졌다 작아짐(말하는 것처럼). 음절 사이·처음·끝은 약함(좌우 최대 3px, 위아래 최대 2px)
  let sqA = null;
  let sqB = null;
  A.SQUIRM_PAD = 4;
  A.squirmPower = function (t) {
    const s = A.MONSTER_SYL.find(function (q) { return t >= q[0] && t <= q[1]; });
    return s ? Math.sin(Math.PI * (t - s[0]) / (s[1] - s[0])) : 0;
  };
  A.squirmShift = function (t, i, axis) {
    const k = A.squirmPower(t);
    return axis === 'x' ? Math.round(Math.sin(i * 0.3 + t * 0.016) * (1 + 2 * k)) : Math.round(Math.sin(i * 0.16 - t * 0.022) * 2 * k);
  };
  function squirm(ctx, r, label, o, t) {
    const pad = A.SQUIRM_PAD;
    const w = r.w + pad * 2;
    const h = r.h + pad * 2;
    if (!sqA || sqA.c.width !== w || sqA.c.height !== h) { sqA = canvas2d(w, h); sqB = canvas2d(w, h); }
    sqA.d.clearRect(0, 0, w, h);
    sqB.d.clearRect(0, 0, w, h);
    button(sqA.d, { x: pad, y: pad, w: r.w, h: r.h }, label, o);
    for (let y = 0; y < h; y++) sqB.d.drawImage(sqA.c, 0, y, w, 1, A.squirmShift(t, y, 'x'), y, w, 1);
    for (let x = 0; x < w; x++) ctx.drawImage(sqB.c, x, 0, 1, h, r.x - pad + x, r.y - pad + A.squirmShift(t, x, 'y'), 1, h);
  }

  A.DENY_MS = 720;
  A.denyShake = function (S, now) {
    if (!S.deny || FX.reduce || now - S.deny >= 240) return 0;
    return Math.floor((now - S.deny) / 40) % 2 ? 1 : -1;
  };

  // 지금 할 일 한 줄
  A.hintText = function (run, busy) {
    const n = run.n;
    if (busy) return A.T.hintWait;
    if (n.status !== 'draw') return '';
    if (A.danger(run)) return A.T.hintDanger.replace('{n}', n.omen);
    const need = A.goal(n) - A.effLight(n);
    if (need > 0) return (n.event === 'flicker' ? A.T.hintNeed2x : A.T.hintNeed).replace('{n}', need);
    if (n.veil) return A.T.hintVeil.replace('{a}', n.veil.lo).replace('{b}', n.veil.hi);
    if (A.foretold(n)) return A.T.hintForetold;
    // 지금 멈추면 받는 점수와 초과 빛 1당 점수를 숫자로(달 카드가 뒷면이면 점수를 미리 알 수 없음)
    const per = A.overK(n) * A.nightK(n);
    if (n.event === 'flicker') return A.T.hintReady2x.replace('{s}', A.nightScore(n));
    if (n.table.some(function (t) { return t.hidden; })) return A.T.hintReadyMoon.replace('{k}', per);
    return A.T.hintReady.replace('{s}', A.nightScore(n)).replace('{k}', per);
  };

  // 마지막으로 뒤집은 카드 설명(역방향이면 흉조). 카드 번호는 쓰지 않음(카드 위 숫자는 빛 값)
  A.captionText = function (run, ev) {
    if (!ev || ev.id === undefined) {
      if (run.n && run.n.event) return A.eventCaption(run.n.event, run);
      return run.p && run.night === run.p.nights - 1 && !run.tutorial ? A.T.capFinal : A.T.capIdle;
    }
    const c = A.card(ev.id);
    const head = (ev.id === A.XXII ? 'XXII' : c.name) + ' · ';
    // 켜진(겹친) 흉조 그림 이름
    const om = ev.omen === null || ev.omen === undefined ? '' :
      A.T.omen + ' ' + A.OMENS[ev.omen].name + (ev.end === 'bust' && run.n.dup === ev.omen ? '(' + A.T.second + ')' : '');
    if (ev.id !== A.XXII && ev.rev) return head + A.T.reversed + ' · ' + om;
    if (ev.kind === 'wheelUp') return head + A.T.light + ' +4';
    if (ev.kind === 'wheelDown') return head + om;
    if (ev.kind === 'devil') return head + A.T.light + ' +' + c.v + ', ' + om;
    if (ev.kind === 'hermit' && ev.cleared !== undefined) return head + A.T.light + ' +' + c.v + ', ' + A.T.omen + ' ' + A.OMENS[ev.cleared].name + ' ' + A.T.cleared;
    if (ev.kind === 'towerMiss') return head + '무너질 빛이 없었음';
    return head + c.fx;
  };

  // 기술 발동 안내 글(할 일 한 줄 자리). ev: 뒤집기·멈추기 결과
  A.SKILL_NOTE_MS = 2000;
  A.skillNoteText = function (id, run, ev) {
    if (id === 'wick') return A.T.noteWick;
    if (id === 'dread') return A.T.noteDread;
    if (id === 'fate') return A.T.noteFate;
    if (id === 'glimpse') return A.T.noteGlimpse;
    if (id === 'ward') return A.T.noteWard;
    if (id === 'salt') { const k = ev && ev.cleared !== undefined ? ev.cleared : run.n.salted; return A.T.noteSalt.replace('{o}', A.OMENS[k] ? A.OMENS[k].name : ''); }
    return '';
  };
  // 불길한 예감 경고가 켜져 있는지(다음 카드가 실패를 부름)
  A.dreadOn = function (run) { return !!run && !!run.n && run.n.status === 'draw' && run.n.warn !== null && run.n.warn !== undefined && run.n.warn === run.n.pos; };

  function hint(ctx, S, now) {
    const run = S.run;
    const H = L.hint;
    if (run.tutorial) return;
    // 기술 발동 직후 2초: 기술 안내(처음 0.3초 크림·금 깜박임)
    const note = S.skillNote && now - S.skillNote.t < A.SKILL_NOTE_MS && run.n.status === 'draw' ? S.skillNote : null;
    if (note && !S.anim) {
      const a = now - note.t;
      A.drawText(ctx, note.text, H.x, H.y, a < 300 && Math.floor(a / 100) % 2 ? P.cream : P.gold, 'body', 'center');
      return;
    }
    if (A.dreadOn(run) && !S.anim) { A.drawText(ctx, A.T.noteDread, H.x, H.y, P.red, 'body', 'center'); return; }
    const t = A.hintText(run, !!S.anim);
    // 멈추기를 못 누를 때 누르면 이유(빛 N 더 필요)를 0.72초 깜박여 보여 줌
    const deny = S.deny && now - S.deny < A.DENY_MS;
    const col = deny ? (Math.floor((now - S.deny) / 120) % 2 ? P.gold : P.cream) : A.danger(run) ? P.flame : A.foretold(run.n) && A.canStop(run) ? P.red : P.ash;
    if (t) A.drawText(ctx, t, H.x, H.y, col, 'body', 'center');
  }

  function caption(ctx, S) {
    const C = L.caption;
    const run = S.run;
    fill(ctx, C.x, C.y, C.w, C.h, P.ink);
    if (run.tutorial) return; // 튜토리얼: 안내 상자가 대신함
    let col = P.bone;
    const text = A.captionText(run, S.lastEv);
    if (!S.lastEv) col = S.run.n.event ? P.flame : P.ash;
    A.wrap(text, C.w - 8, 'body').slice(0, C.lines).forEach(function (line, k) {
      A.drawText(ctx, line, C.x + 4, C.y + k * 12, col, 'body');
    });
  }

  // ---------- 밤 진행표 ----------
  function trackCell(ctx, r, i, run, current) {
    const res = run.results[i];
    const narrow = r.w < 30;
    if (res) {
      const bust = res.s === 'bust';
      box(ctx, r, bust ? P.blood : P.deep, bust ? P.red : res.big ? P.cream : P.gold);
      A.drawText(ctx, (narrow ? '' : A.T.night) + (i + 1), r.x + r.w / 2, r.y + 1, P.ash, 'body', 'center');
      // 지난 밤: 얻은 점수('6점'). 0점 실패는 실패 표시
      A.drawText(ctx, bust && !res.score ? A.SYM.bust : A.trackScore(res.score), r.x + r.w / 2, r.y + 14, bust ? P.red : res.big ? P.cream : P.gold, 'body', 'center');
      return;
    }
    const last = i === run.p.nights - 1;
    box(ctx, r, P.ink, current ? P.gold : last ? P.wine : P.line);
    A.drawText(ctx, (narrow ? '' : A.T.night) + (i + 1), r.x + r.w / 2, r.y + 1, current ? P.gold : last ? P.red : P.ash, 'body', 'center');
    // 남은 밤: 목표 빛('빛 9'). 말이 없는 밤은 '빛 ?'. 마지막 밤(XXII가 섞임)은 붉은 칸
    const veil = run.events && run.events[i] === 'veil';
    A.drawText(ctx, A.trackGoal(veil ? '?' : A.demandOf(run.p, i), narrow), r.x + r.w / 2, r.y + 14, current ? (veil ? P.mauve : P.bone) : last ? P.red : P.ash, 'body', 'center');
  }
  A.trackScore = function (s) { return s + A.T.pts; };
  A.trackGoal = function (d, narrow) { return A.T.light + (narrow ? '' : ' ') + d; };

  function track(ctx, S) {
    const run = S.run;
    if (run.tutorial) return;
    A.trackRects(run.p.nights, L.track, L.track.y).forEach(function (r, i) { trackCell(ctx, r, i, run, i === run.night && run.n.status === 'draw'); });
  }

  function rulesNote(ctx, S) {
    const R = L.rulesNote;
    if (!R || S.run.tutorial) return;
    [A.T.rule1, A.T.rule2, A.T.rule3].forEach(function (t, k) {
      A.drawText(ctx, t, R.x, R.y + k * 12, P.ash, 'body', 'center');
    });
  }

  // 위험할 때 화면 가장자리가 점묘로 어두워짐(켜진 흉조가 그림 종류 - 1 이상)
  function vignette(ctx, S, now) {
    const n = S.run.n;
    if (!A.danger(S.run) && n.status !== 'bust') return;
    const ph = FX.reduce ? 0 : Math.floor(now / 240) % 2;
    const t = 6;
    FX.dither(ctx, 0, 15, A.W, t, P.void, 50, ph);
    FX.dither(ctx, 0, A.H - t, A.W, t, P.void, 50, ph);
    FX.dither(ctx, 0, 15, t, A.H - 15, P.void, 50, ph);
    FX.dither(ctx, A.W - t, 15, t, A.H - 15, P.void, 50, ph);
  }

  // ---------- 밤 끝 알림 ----------
  // parts: 점수 계산식 조각(차례로 나타남, 마지막 조각이 '= 점수'). sub: 촛불 안내
  // 성공: 목표 빛 4 + 초과 빛 3×2 = 10 / 실패: 목표 빛 4의 절반 = 2 / XXII 역방향: 계산식 없음
  A.bannerLines = function (run) {
    const n = run.n;
    if (n.status === 'win') {
      const extra = Math.max(0, A.effLight(n) - n.demand);
      const base = [A.T.want + ' ' + n.demand, ' + ' + A.T.over + ' ' + extra + '×' + A.overK(n)];
      // 촛불이 흔들리는 밤: (목표 빛 4 + 초과 빛 3×2) ×2 = 20
      // 예언대로 멈춘 밤: (목표 빛 4 + 초과 빛 3×2) ÷2 = 5
      const parts = n.event === 'flicker' ? ['(' + base[0], base[1] + ')', ' ×' + A.nightK(n), ' = ' + n.score] :
        n.half ? ['(' + base[0], base[1] + ')', ' ÷2', ' = ' + n.score] : base.concat([' = ' + n.score]);
      return { title: n.half ? A.T.winForetold : A.T.winNight, parts: parts, sub: '', good: true };
    }
    const title = n.reason === 'xxii' ? A.T.bustXXII : n.reason === 'empty' ? A.T.bustEmpty : n.reason === 'short' ? A.T.bustShort : A.T.bustNight;
    const parts = n.reason === 'xxii' ? [] : n.event === 'flicker' ? [A.T.evFlicker, ' = ' + n.score] : [A.T.want + ' ' + n.demand + A.T.half, ' = ' + n.score];
    return { title: title, parts: parts, sub: run.tutorial ? '' : n.kept ? A.T.candleKept : run.candles <= 0 ? A.T.allOut : A.T.candleOut, good: false };
  };
  // 계산식 조각 i가 나타나는 시각(알림이 다 열린 뒤 0.28초 간격). 소리·머리줄 점수도 같은 시각
  A.BANNER_OPEN = 160;
  A.TALLY_MS = 280;
  A.tallyTime = function (banner, i) { return banner.t + (FX.reduce ? 0 : A.BANNER_OPEN + i * A.TALLY_MS); };
  A.bannerButton = function (run) {
    if (run.tutorial) return A.T.startReal;
    return run.candles <= 0 || run.night >= run.p.nights - 1 ? A.T.toResult : A.T.nextNight;
  };

  function banner(ctx, S, now) {
    if (!S.banner) return;
    const B = L.banner;
    const run = S.run;
    const t = A.bannerLines(run);
    const k = FX.reduce ? 1 : Math.min(1, (now - S.banner.t) / 160);
    const h = Math.max(4, Math.round(B.h * Math.ceil(k * 4) / 4));
    const r = { x: B.x, y: B.y + Math.floor((B.h - h) / 2), w: B.w, h: h };
    FX.panel(ctx, r, P.ink, t.good ? P.gold : P.red, t.good ? P.cream : P.wine);
    if (k < 1) return;
    fill(ctx, r.x + 3, r.y + 3, r.w - 6, 1, t.good ? P.rust : P.blood);
    A.drawText(ctx, t.title, B.x + B.w / 2, B.y + 7, t.good ? P.gold : P.red, 'bold', 'center');
    // 계산식: 전체 폭 기준 가운데에 자리를 잡고 조각마다 차례로 찍음(글자가 밀리지 않음)
    const full = t.parts.reduce(function (w, s) { return w + A.textWidth(s, 'body'); }, 0);
    let x = Math.round(B.x + B.w / 2 - full / 2);
    t.parts.forEach(function (s, i) {
      const last = i === t.parts.length - 1;
      if (now >= A.tallyTime(S.banner, i)) A.drawText(ctx, s, x, B.y + (t.sub ? 22 : 28), last ? P.gold : i === 1 && t.good ? P.cream : P.bone, 'body');
      x += A.textWidth(s, 'body');
    });
    if (t.sub) A.drawText(ctx, t.sub, B.x + B.w / 2, B.y + (t.parts.length ? 34 : 22), t.good ? P.bone : P.ash, 'body', 'center');
    button(ctx, B.btn, A.bannerButton(run), { hot: S.hot === 'banner', down: isDown(S, 'banner', now) });
  }

  // ---------- 밤의 사건 안내 ----------
  // 사건이 있는 밤이 시작될 때: 이름(붉은색) / 효과 / 분위기 한 줄 + [확인]
  // run: 까마귀 쫓기를 익힌 판이면 까마귀 우는 밤 효과 글이 바뀜
  // 말이 없는 밤은 목표 빛 범위, 예언하는 밤은 손님이 말한 장 수를 넣음(판이 없으면 평소 값으로 어림)
  A.eventInfo = function (kind, run) {
    const shoo = !!run && A.hasSkill(run, 'shoo');
    const n = run && run.n && run.n.event === kind ? run.n : null;
    if (kind === 'crow') return { name: A.T.evCrow, fx: shoo ? A.T.evCrowFxShoo : A.T.evCrowFx, mood: A.T.evCrowMood };
    if (kind === 'whisper') return { name: A.T.evWhisper, fx: A.T.evWhisperFx, mood: A.T.evWhisperMood };
    if (kind === 'veil') {
      const v = n && n.veil ? n.veil : { lo: A.DEFAULTS.demand0 - 1, hi: A.DEFAULTS.demand0 + 2 };
      return { name: A.T.evVeil, fx: A.T.evVeilFx.replace('{a}', v.lo).replace('{b}', v.hi), mood: A.T.evVeilMood };
    }
    if (kind === 'prophecy') return { name: A.T.evProphecy, fx: A.T.evProphecyFx.replace('{k}', n && n.foretell ? n.foretell : 4), mood: A.T.evProphecyMood };
    return { name: A.T.evFlicker, fx: A.T.evFlickerFx, mood: A.T.evFlickerMood };
  };
  A.eventCaption = function (kind, run) { const e = A.eventInfo(kind, run); return e.name + ' · ' + e.fx; };
  A.EVENT_LINES = { name: 7, fx: 24, mood: 36 };
  function eventPanel(ctx, S, now) {
    if (!S.event) return;
    const B = L.banner;
    const info = A.eventInfo(S.event.kind, S.run);
    dim(ctx);
    const k = FX.reduce ? 1 : Math.min(1, (now - S.event.t) / 160);
    const h = Math.max(4, Math.round(B.h * Math.ceil(k * 4) / 4));
    const r = { x: B.x, y: B.y + Math.floor((B.h - h) / 2), w: B.w, h: h };
    FX.panel(ctx, r, P.ink, P.red, P.wine);
    if (k < 1) return;
    fill(ctx, r.x + 3, r.y + 3, r.w - 6, 1, P.blood);
    const cx = B.x + B.w / 2;
    A.drawText(ctx, info.name, cx, B.y + A.EVENT_LINES.name, P.red, 'bold', 'center');
    A.drawText(ctx, info.fx, cx, B.y + A.EVENT_LINES.fx, P.bone, 'body', 'center');
    A.drawText(ctx, info.mood, cx, B.y + A.EVENT_LINES.mood, P.ash, 'body', 'center');
    button(ctx, B.btn, A.T.evOk, { hot: S.hot === 'event', down: isDown(S, 'event', now) });
  }

  // ---------- 깜짝 연출 ----------
  // 덮침: 밤 실패(흉조 겹침·XXII 역방향) 순간 손님 얼굴이 화면 가득 다가옴(2배 → 3배 → 4배, 좌우 떨림), 끝에 점묘로 걷힘
  // 정전: 정해 둔 한 장을 뒤집기 전 화면이 꺼지고 어둠 속에 붉은 눈만 보임. 뒤집는 순간 불이 들어옴
  // 동작 줄이기 설정이면 덮침은 하지 않고, 정전은 깜박임 없이 표시(60_main.js)
  A.SCARE_MS = 720;
  A.DARK_EXTRA = 700;
  A.scareStep = function (t) { return t < 90 ? 2 : t < 180 ? 3 : 4; };
  A.scareCrop = function (k) {
    const eyes = FX.keyEyePoints();
    const cx = eyes.length ? eyes.reduce(function (s, e) { return s + e[0]; }, 0) / eyes.length : 160;
    const cy = (eyes.length ? eyes.reduce(function (s, e) { return s + e[1]; }, 0) / eyes.length : 81) + 3;
    const w = Math.ceil(A.W / k);
    const h = Math.ceil(A.H / k);
    return { sx: Math.round(cx - w / 2), sy: Math.round(cy - h / 2), w: w, h: h };
  };
  A.drawFear = function (ctx, S, now) {
    if (S.screen !== 'play') return;
    const sc = S.scare;
    if (sc && now >= sc.t && now - sc.t < A.SCARE_MS) {
      const t = now - sc.t;
      const k = A.scareStep(t);
      const c = A.scareCrop(k);
      const j = t >= 180 && t < 560 ? (Math.floor(t / 40) % 2 ? 2 : -2) : 0;
      fill(ctx, 0, 0, A.W, A.H, P.void);
      FX.spritePart(ctx, 'keyart', c.sx, c.sy, c.w, c.h, j, 0, k);
      FX.keyEyePoints().forEach(function (e) { fill(ctx, (e[0] - c.sx) * k + j, (e[1] - c.sy) * k, k, k, P.cream); });
      if (t >= 560) FX.dither(ctx, 0, 0, A.W, A.H, P.void, t >= 640 ? 75 : 50);
    }
    const d = S.dark;
    if (d && now >= d.t0 && now < d.t1 + 140) {
      if (now < d.t1) {
        fill(ctx, 0, 0, A.W, A.H, P.void);
        const t = now - d.t0;
        const blink = !FX.reduce && t > 700 && t < 790;
        if (t > 350 && !blink) {
          const ey = Math.round(A.H / 2) - 8;
          fill(ctx, A.W / 2 - 8, ey, 2, 2, P.red);
          fill(ctx, A.W / 2 + 6, ey, 2, 2, P.red);
        }
      } else if (!FX.reduce) FX.dither(ctx, 0, 0, A.W, A.H, P.void, 50); // 불이 들어온 직후 0.14초 반쯤 어둡게(깜박임 없음)
    }
  };

  // ---------- 튜토리얼 안내 ----------
  // 단계마다 비출 곳만 남기고 점묘로 어둡게 + 깜박이는 테두리 + 아래 안내 상자(타자 효과)
  const TUT_TYPE = 22;

  A.tutorStep = function (S) {
    if (!S.run || !S.run.tutorial || !S.tut) return null;
    return A.TUTOR_STEPS[S.tut.i] || null;
  };
  // 튜토리얼 중 허용 동작(튜토리얼이 아니면 항상 허용)
  A.tutorAllows = function (S, kind) {
    const st = A.tutorStep(S);
    if (!st) return true;
    if (kind === 'draw') return st.wait === 'draw';
    if (kind === 'stop') return st.wait === 'stop' || !!st.stopOk;
    return false;
  };
  A.tutorText = function (step, run) {
    const n = run.n;
    const L0 = A.effLight(n);
    const score = n.status === 'draw' ? A.nightScore(n) : n.score;
    return step.t.replace(/\{light\}/g, L0).replace(/\{demand\}/g, n.demand).replace(/\{extra\}/g, Math.max(0, L0 - n.demand))
      .replace(/\{score\}/g, score).replace(/\{omen\}/g, n.omen);
  };
  // 문장마다 새 줄(\n)로 시작한 뒤 상자 폭에 맞춰 줄바꿈
  A.tutorLines = function (step, run) {
    return A.tutorText(step, run).split('\n').reduce(function (out, para) { return out.concat(A.wrap(para, L.coach.w - 10, 'body')); }, []);
  };
  A.tutorBox = function () { return Object.assign({}, L.coach); };
  A.tutorSkipRect = function () {
    const B = L.coach;
    const w = A.textWidth(A.T.tutorSkip, 'body') + 6;
    return { x: B.x + B.w - w - 3, y: B.y + 1, w: w, h: 13 };
  };
  A.tutorTypingDone = function (S, now) {
    const st = A.tutorStep(S);
    if (!st || FX.reduce) return true;
    const chars = A.tutorLines(st, S.run).reduce(function (k, l) { return k + Array.from(l).length; }, 0);
    return now - S.tut.t >= chars * TUT_TYPE;
  };

  function padRect(r, k) {
    const x = Math.max(0, r.x - k);
    const y = Math.max(0, r.y - k);
    return { x: x, y: y, w: Math.min(A.W, r.x + r.w + k) - x, h: Math.min(A.H, r.y + r.h + k) - y };
  }

  A.tutorTargets = function (step, S) {
    const run = S.run;
    const n = run.n;
    const out = [];
    step.at.forEach(function (k) {
      let r = null;
      if (k === 'guest') r = L.guest;
      else if (k === 'meter') r = { x: L.meter.x, y: L.meter.y, w: L.meter.w, h: 12 };
      else if (k === 'omen') r = { x: L.omen.x, y: L.omen.y, w: L.omen.w, h: 14 };
      else if (k === 'candles') r = { x: L.candles.x, y: 1, w: 22 + A.candleStep(run.p.candles) * (run.p.candles - 1) + 3, h: 12 };
      else if (k === 'deck') r = L.deck;
      else if (k === 'peek') r = { x: L.deck.x, y: L.deck.y, w: L.deck.w, h: L.peek.y + 12 - L.deck.y };
      else if (k === 'draw') r = L.btnDraw;
      else if (k === 'stop') r = L.btnStop;
      else if (k === 'banner') r = L.banner;
      else if (k === 'card' && n.table.length) r = A.rowRects(n.table.length)[n.table.length - 1];
      if (r) out.push(padRect(r, 2));
    });
    return out;
  };

  let spot = null;
  function spotlight(ctx, holes) {
    if (!spot || spot.c.width !== A.W || spot.c.height !== A.H) {
      spot = { base: canvas2d(A.W, A.H), work: canvas2d(A.W, A.H) };
      FX.dither(spot.base.d, 0, 0, A.W, A.H, P.void, 50);
      spot.c = spot.work.c;
    }
    const d = spot.work.d;
    d.clearRect(0, 0, A.W, A.H);
    d.drawImage(spot.base.c, 0, 0);
    holes.forEach(function (r) { d.clearRect(r.x, r.y, r.w, r.h); });
    ctx.drawImage(spot.work.c, 0, 0);
  }

  function outline(ctx, r, c) {
    fill(ctx, r.x, r.y, r.w, 1, c);
    fill(ctx, r.x, r.y + r.h - 1, r.w, 1, c);
    fill(ctx, r.x, r.y, 1, r.h, c);
    fill(ctx, r.x + r.w - 1, r.y, 1, r.h, c);
  }

  function coach(ctx, S, now) {
    const step = A.tutorStep(S);
    if (!step) return;
    const run = S.run;
    const B = L.coach;
    const busy = !!S.anim || (!!S.banner && now < S.banner.t) || now < S.tut.t;
    if (!busy) {
      const targets = A.tutorTargets(step, S);
      spotlight(ctx, targets.concat([B]));
      // 다른 곳을 누르면(nudge) 테두리가 붉게 빠르게 깜박임
      const nudged = S.tut.nudge && now - S.tut.nudge < 420;
      const ph = FX.reduce ? 0 : Math.floor(now / (nudged ? 70 : 320)) % 2;
      targets.forEach(function (r) { outline(ctx, r, nudged ? (ph ? P.red : P.cream) : (ph ? P.gold : P.cream)); });
    }
    FX.panel(ctx, B, P.ink, P.gold, P.cream);
    A.drawText(ctx, A.T.tutorialLabel, B.x + 5, B.y + 1, P.gold, 'bold');
    A.drawText(ctx, (S.tut.i + 1) + '/' + A.TUTOR_STEPS.length, B.x + 9 + A.textWidth(A.T.tutorialLabel, 'bold'), B.y + 1, P.ash, 'body');
    if (step.wait !== 'banner') {
      const sk = A.tutorSkipRect();
      const hot = S.hot === 'skip';
      const tw = A.textWidth(A.T.tutorSkip, 'body');
      A.drawText(ctx, A.T.tutorSkip, sk.x + 3, sk.y, hot ? P.gold : P.ash, 'body');
      fill(ctx, sk.x + 3, sk.y + 12, tw, 1, hot ? P.gold : P.dusk);
    }
    // 본문: 한 글자씩. 뒤집는 동안은 직전 안내를 흐리게 유지
    let budget = FX.reduce || busy ? Infinity : Math.floor((now - S.tut.t) / TUT_TYPE);
    const lines = A.tutorLines(step, run).slice(0, B.lines);
    lines.forEach(function (line, k) {
      const chars = Array.from(line);
      const part = budget >= chars.length ? line : chars.slice(0, Math.max(0, budget)).join('');
      budget -= chars.length;
      if (part) A.drawText(ctx, part, B.x + 5, B.y + 14 + k * 12, busy ? P.ash : P.bone, 'body');
    });
    if (!busy && step.wait === 'tap' && A.tutorTypingDone(S, now) && (FX.reduce || Math.floor(now / 450) % 2 === 0)) {
      A.drawText(ctx, A.T.tutorNext, B.x + B.w - 5, B.y + B.h - 13, P.gold, 'body', 'right');
    }
  }

  function toast(ctx, S, now) {
    if (!S.toast || now > S.toast.until) return;
    const w = A.textWidth(S.toast.text, 'body') + 12;
    const r = { x: Math.round((A.W - w) / 2), y: Math.round(A.H / 2) - 7, w: w, h: 14 };
    FX.panel(ctx, r, P.ink, P.gold, P.cream);
    A.drawText(ctx, S.toast.text, A.W / 2, r.y + 1, P.cream, 'body', 'center');
  }
  A.drawToast = toast;

  // opt.k: 빛 웅덩이 단계 고정(결과 화면)
  A.drawPlay = function (ctx, S, now, opt) {
    const k = opt && opt.k !== undefined ? opt.k : lightStep(S, now);
    table(ctx, S, now, k);
    header(ctx, S, now);
    guestPanel(ctx, S, now);
    meter(ctx, S, now);
    omens(ctx, S, now);
    deck(ctx, S, now);
    rowCards(ctx, S, now);
    buttons(ctx, S, now);
    hint(ctx, S, now);
    caption(ctx, S);
    track(ctx, S);
    rulesNote(ctx, S);
    vignette(ctx, S, now);
    if (!opt || !opt.noBanner) banner(ctx, S, now);
    if (!opt || !opt.noBanner) eventPanel(ctx, S, now);
    if (!opt || !opt.noBanner) coach(ctx, S, now);
    if (!opt && S.pause) A.drawPause(ctx, S, now);
  };

  // ---------- 일시 정지 창 ----------
  // 규칙 3줄 + 나가도 되는지 안내 + (마우스 환경) 키 안내 + [계속하기][소리][나가기]
  A.pauseNote = function (S) {
    if (S.run && S.run.tutorial) return A.T.pauseTutorial;
    if (S.mode === 'yesterday') return A.T.pauseYesterday;
    return S.mode === 'daily' ? A.T.pauseDaily : A.T.pausePractice;
  };
  A.pauseLabels = function () { return [A.T.resume, A.Audio.on ? A.T.soundOff : A.T.soundOn, A.T.quit]; };
  // 터치 기기는 키 안내 줄이 없으므로 창을 버튼 아래 8px에서 끝냄
  A.pausePanel = function (fine) {
    const R = L.pause;
    const last = A.pauseRects().slice(-1)[0];
    return Object.assign({}, R, { h: fine ? R.h : last.y + last.h + 8 - R.y });
  };
  A.drawPause = function (ctx, S, now) {
    const R = A.pausePanel(S.fine);
    dim(ctx);
    FX.panel(ctx, R, P.ink, P.gold, P.cream);
    fill(ctx, R.x + 3, R.y + 3, R.w - 6, 1, P.rust);
    const cx = R.x + R.w / 2;
    // 일시 정지 창 침범(v1.4): 정해 둔 판에서 처음 열 때 잠깐 제목이 붉은 '어디 가세요?', 창 위로 손님 눈
    const peek = A.peeking(S, now);
    A.drawText(ctx, peek ? A.T.pausePeek : A.T.pauseTitle, cx, R.y + R.title, peek ? P.red : P.gold, 'bold', 'center');
    if (peek) [-5, 3].forEach(function (dx) { fill(ctx, Math.round(cx) + dx, R.y - 6, 2, 2, P.red); });
    [A.T.rule1, A.T.rule2, A.T.rule3].forEach(function (t, k) { A.drawText(ctx, t, cx, R.y + R.rules + k * 12, P.bone, 'body', 'center'); });
    fill(ctx, R.x + 8, R.y + R.line, R.w - 16, 1, P.line);
    A.wrap(A.pauseNote(S), R.w - 14, 'body').slice(0, 2).forEach(function (line, k) {
      A.drawText(ctx, line, cx, R.y + R.note + k * 12, P.ash, 'body', 'center');
    });
    if (S.fine) A.drawText(ctx, A.T.pauseKeys, cx, R.y + R.keys, P.ash, 'body', 'center');
    const labels = A.pauseLabels();
    A.pauseRects().forEach(function (r, i) { button(ctx, r, labels[i], { hot: S.hot === 'pause' + i, down: isDown(S, 'pause' + i, now) }); });
  };

  A.peeking = function (S, now) { return !!(S.pause && S.pause.peek && now - S.pause.t < A.META_MS.peek); };

  // 창 뒤 배경 어둡게: 반투명 대신 점묘(팔레트 밖 색이 생기지 않음). 네 칸 중 세 칸을 덮어 뒤 글자가 창 글자와 섞여 보이지 않게
  function dim(ctx) { FX.dither(ctx, 0, 0, A.W, A.H, P.void, 75); }

  // 결과 창 아랫줄: [글자, 색]
  A.resultMore = function (run, S) {
    const out = [];
    if (run.bonus) out.push([A.T.bonus + ' +' + run.bonus, P.ash]);
    if (run.xxii) out.push([A.T.xxiiLine + ': ' + (run.xxii === 'up' ? A.T.upright : A.T.reversed), run.xxii === 'up' ? P.cream : P.flame]);
    if (S.mode === 'daily' && S.stats) out.push([A.streakLine(S.stats, A.kstDate()), P.cream]);
    if (S.mode === 'yesterday' && typeof S.prevScore === 'number') out.push([A.T.ydayMine + ' ' + S.prevScore, P.ash]);
    // 수련치(이번 판에서 얻은 값). 레벨이 오르면 금색으로 'Lv.N 달성'
    if (S.xpGain) out.push([A.T.xp + ' +' + S.xpGain.xp + (S.xpGain.up ? ' · Lv.' + S.xpGain.lv + ' ' + A.T.lvUp : ''), S.xpGain.up ? P.gold : P.ash]);
    else if (S.mode === 'daily') out.push([A.T.nextGuest + ' ' + A.clock(A.msToNextKstDay()), P.ash]);
    return out;
  };

  let resultSeen = -1;
  A.drawResult = function (ctx, S, now) {
    const run = S.run;
    const out = A.outcome(run);
    const good = out === 'survived';
    A.drawPlay(ctx, S, now, { k: good ? 1 : -3, noBanner: true });
    dim(ctx);
    const R = L.result;
    const t0 = S.screenAt || 0;
    FX.panel(ctx, R, P.ink, good ? P.gold : P.red, good ? P.cream : P.wine);
    fill(ctx, R.x + 3, R.y + 3, R.w - 6, 1, good ? P.rust : P.blood);
    A.drawText(ctx, A.T[out], A.W / 2, R.y + R.title, good ? P.gold : P.red, 'bold', 'center');
    A.drawText(ctx, A.rankOf(run.score), A.W / 2, R.y + R.rank, P.cream, 'body', 'center');
    // 점수: 0에서 0.6초 동안 올라감
    const k = FX.reduce ? 1 : Math.min(1, Math.max(0, (now - t0 - 200) / 600));
    A.drawText(ctx, A.T.score + ' ' + Math.round(run.score * k), A.W / 2, R.y + R.score, P.gold, 'bold', 'center');
    if (resultSeen !== t0) {
      resultSeen = t0;
      if (good) FX.burst(A.W / 2, R.y + R.score + 6, P.gold, 22, { now: t0 + 800, dir: -Math.PI / 2, spread: 2.8, speed: 52, gravity: 60, life: 900, w: 60, fade: P.flame });
    }
    const T = { cw: R.cw, ch: R.ch, gap: R.gap };
    A.trackRects(run.p.nights, T, R.y + R.track, R.w - 8).forEach(function (r, i) {
      if (now < t0 + 200 + i * 90 && !FX.reduce) { box(ctx, r, P.ink, P.line); return; }
      trackCell(ctx, r, i, run, false);
    });
    A.drawText(ctx, A.T.drawn + ' ' + run.draws + '장 · ' + A.T.candle + ' ' + run.candles + '/' + run.p.candles, A.W / 2, R.y + R.stats, P.bone, 'body', 'center');
    // 있는 줄만 차례로(남은 촛불·XXII 카드·연속 기록·다음 손님까지). 최대 4줄
    A.resultMore(run, S).forEach(function (q, k) { A.drawText(ctx, q[0], A.W / 2, R.y + R.more + k * 12, q[1], 'body', 'center'); });
    const labels = [A.T.copy, A.T.practice, A.T.home];
    A.resultRects().forEach(function (r, i) { button(ctx, r, labels[i], { hot: S.hot === 'res' + i, down: isDown(S, 'res' + i, now) }); });
  };

  // ---------- 오늘의 카드(오늘의 손님을 마친 뒤 한 장 고르기) ----------
  A.FORTUNE_SCALE = 2;
  A.FORTUNE_TEXT = 260; // 뒤집힌 뒤 문구가 나오기까지
  A.fortuneRects = function () {
    const C = L.fortune.cards;
    const k = A.FORTUNE_SCALE;
    return [0, 1, 2].map(function (i) { return { x: C.x + i * C.step, y: C.y, w: 34 * k, h: 44 * k }; });
  };
  A.fortuneBtnRect = function () { return Object.assign({}, L.fortune.btn); };
  // 누른 곳의 카드 번호. 겹친 경우 위에 그려진 오른쪽 카드부터. 없으면 -1
  A.fortuneHit = function (p) {
    const rs = A.fortuneRects();
    for (let i = rs.length - 1; i >= 0; i--) if (A.inRect(p, rs[i])) return i;
    return -1;
  };
  // 고른 카드 문구: 가로는 한 줄(이름 · 문구), 세로는 이름 줄 + 문구 줄
  A.fortuneText = function (id) {
    const F = L.fortune;
    const name = A.card(id).name;
    if (!F.name) return { one: true, name: name, rest: ' · ' + A.FORTUNES[id] };
    return { one: false, name: name, lines: A.wrap(A.FORTUNES[id], F.panel.w - 12, 'body') };
  };

  // 2배 크기 카드(뒷면·앞면·뒤집기). opt: { back, dim, flipT, hot }
  function bigCard(ctx, r, id, opt, now) {
    const k = A.FORTUNE_SCALE;
    const y = r.y - (opt.hot ? 2 : 0);
    fill(ctx, r.x + k, r.y + r.h, r.w, k, P.void);
    fill(ctx, r.x + r.w, r.y + k, k, r.h, P.void);
    if (opt.flipT !== undefined && now >= opt.flipT && now - opt.flipT < A.FLIP_MS) {
      const s = Math.floor((now - opt.flipT) / 45);
      const fw = [Math.ceil(r.w / 2), 2 * k, Math.ceil(r.w / 2)][s];
      const fx = r.x + Math.floor((r.w - fw) / 2);
      fill(ctx, fx, y, fw, r.h, s === 1 ? P.cream : P.gold);
      if (fw > 2 * k) fill(ctx, fx + k, y + k, fw - 2 * k, r.h - 2 * k, s === 0 ? P.deep : P.ink);
      return;
    }
    ctx.drawImage(opt.back ? back(34, 44) : face(id, 34, 44, false, id === A.XXII ? P.red : P.rust, false, true), r.x, y, r.w, r.h);
    if (opt.hot) outline(ctx, { x: r.x - 1, y: y - 1, w: r.w + 2, h: r.h + 2 }, P.cream);
    if (opt.dim) FX.dither(ctx, r.x, y, r.w, r.h, P.void, 50);
  }

  A.drawFortune = function (ctx, S, now) {
    const F = L.fortune;
    const R = F.panel;
    const f = S.fortune;
    fill(ctx, 0, 0, A.W, A.H, P.void);
    FX.keyArt(ctx, now, L.title.art, L.title.art.x, L.title.art.y);
    dim(ctx);
    FX.panel(ctx, R, P.ink, P.gold, P.cream);
    fill(ctx, R.x + 3, R.y + 3, R.w - 6, 1, P.rust);
    const cx = R.x + R.w / 2;
    const picked = !!f && f.pick !== null && f.pick !== undefined;
    A.drawText(ctx, A.T.fortuneTitle, cx, F.title, P.gold, 'bold', 'center');
    A.drawText(ctx, picked ? A.T.fortuneNote : A.T.fortunePick, cx, F.sub, picked ? P.ash : P.bone, 'body', 'center');
    const rs = A.fortuneRects();
    // 고른 카드는 맨 위에(세로 화면은 카드가 겹침)
    const order = picked ? [0, 1, 2].filter(function (i) { return i !== f.pick; }).concat([f.pick]) : [0, 1, 2];
    order.forEach(function (i) {
      const mine = picked && i === f.pick;
      bigCard(ctx, rs[i], mine ? f.opts[i] : 0, { back: !mine, dim: picked && !mine, flipT: mine ? f.t : undefined, hot: !picked && S.hot === 'fc' + i }, now);
    });
    if (picked && now >= f.t + A.FLIP_MS + A.FORTUNE_TEXT) {
      const t = A.fortuneText(f.opts[f.pick]);
      if (t.one) {
        const w1 = A.textWidth(t.name, 'bold');
        const x0 = Math.round(cx - (w1 + A.textWidth(t.rest, 'body')) / 2);
        A.drawText(ctx, t.name, x0, F.line, P.gold, 'bold');
        A.drawText(ctx, t.rest, x0 + w1, F.line, P.cream, 'body');
      } else {
        A.drawText(ctx, t.name, cx, F.name, P.gold, 'bold', 'center');
        t.lines.slice(0, 2).forEach(function (line, k) { A.drawText(ctx, line, cx, F.line + k * 12, P.cream, 'body', 'center'); });
      }
    }
    button(ctx, F.btn, A.T.toResult, { hot: S.hot === 'fbtn', down: isDown(S, 'fbtn', now) });
  };

  // ---------- 기록 화면(오늘의 손님만) ----------
  A.streakLine = function (st, today) {
    return A.T.streak + ' ' + A.streakNow(st, today) + A.T.days + ' · ' + A.T.maxStreak + ' ' + st.max + A.T.days;
  };
  // 숫자 칸 4개: [값, 이름]
  A.statsCells = function (st, today) {
    const rate = st.played ? Math.round(st.survived * 100 / st.played) + '%' : '-';
    return [[String(st.played), A.T.played], [rate, A.T.survRate], [A.streakNow(st, today) + A.T.days, A.T.streak], [st.max + A.T.days, A.T.maxStreak]];
  };
  A.statsCellPos = function (i) {
    const R = L.result;
    const C = L.statsScr;
    const col = i % C.cols;
    const row = Math.floor(i / C.cols);
    return { x: R.x + Math.round(R.w * (2 * col + 1) / (2 * C.cols)), y: R.y + C.num + row * C.rowGap };
  };
  // 칭호 막대 i: 이름(오른쪽 맞춤 끝 x), 막대 칸
  A.statsBar = function (i, count, most) {
    const R = L.result;
    const C = L.statsScr;
    const y = R.y + C.dist + i * C.rowH;
    const w = most > 0 && count > 0 ? Math.max(2, Math.round(C.barW * count / most)) : 0;
    return { nameX: R.x + C.nameX, x: R.x + C.barX, y: y, w: w, h: 8 };
  };

  A.drawStats = function (ctx, S, now) {
    const st = S.stats || A.emptyStats();
    const today = A.kstDate();
    fill(ctx, 0, 0, A.W, A.H, P.void);
    FX.keyArt(ctx, now, L.title.art, L.title.art.x, L.title.art.y);
    dim(ctx);
    const R = L.result;
    const C = L.statsScr;
    FX.panel(ctx, R, P.ink, P.gold, P.cream);
    fill(ctx, R.x + 3, R.y + 3, R.w - 6, 1, P.rust);
    A.drawText(ctx, A.T.statsTitle, A.W / 2, R.y + C.title, P.gold, 'bold', 'center');
    A.statsCells(st, today).forEach(function (c, i) {
      const p = A.statsCellPos(i);
      A.drawText(ctx, c[0], p.x, p.y, P.cream, 'bold', 'center');
      A.drawText(ctx, c[1], p.x, p.y + C.lab - C.num, P.ash, 'body', 'center');
    });
    fill(ctx, R.x + 8, R.y + C.line, R.w - 16, 1, P.line);
    // 칭호 분포: 오늘 받은 칭호는 금색 막대
    const most = Math.max.apply(null, st.ranks);
    const todayRank = st.last === today ? st.lastRank : null;
    A.RANKS.forEach(function (q, i) {
      const n = st.ranks[i] || 0;
      const b = A.statsBar(i, n, most);
      const hot = i === todayRank;
      A.drawText(ctx, q[1], b.nameX, b.y - 3, hot ? P.gold : P.bone, 'body', 'right');
      if (b.w) {
        fill(ctx, b.x, b.y, b.w, b.h, hot ? P.gold : P.plum);
        fill(ctx, b.x, b.y, b.w, 1, hot ? P.cream : P.mauve);
      }
      A.drawText(ctx, String(n), b.x + b.w + 3, b.y - 3, hot ? P.gold : n ? P.ash : P.dusk, 'body');
    });
    if (!st.played) {
      A.wrap(A.T.statsEmpty, R.w - 12, 'body').forEach(function (line, k) {
        A.drawText(ctx, line, A.W / 2, R.y + C.empty + k * 12, P.ash, 'body', 'center');
      });
    }
    button(ctx, C.back, A.T.back, { hot: S.hot === 'back', down: isDown(S, 'back', now) });
  };

  // ---------- 제목: 키아트(촛불 끝·눈 깜박임, 먼지) + 메뉴 ----------
  // 제목 화면 빛 상태(v1.3). on[i]: 촛불 i가 켜진 뒤 지난 시간(꺼졌으면 없음), mult: 빛 반지름 배율(0이면 어둠 가림 없음)
  // logo: 로고 보임, menu: 메뉴 보임, eyes: 손님 눈 뜸, labels: 메뉴 글자 바꿔치기(드문 제목 화면), look: 카드 눈 강제 방향
  // 켜 둘 촛불 수(S.titleKeep)는 지난 판에 남은 촛불에 비례. 손님에 가까운 촛불부터 켜 둠
  A.titleLight = function (S, now) {
    const tips = (A.ART && A.ART.keyFlames) || [];
    const n = tips.length;
    const keepN = typeof S.titleKeep === 'number' ? Math.max(0, Math.min(n, S.titleKeep)) : n;
    const keep = A.titleCandleRank(tips).slice(0, keepN);
    const all = keepN >= n;
    const M = A.TITLE_MS;
    const st = { on: {}, mult: all ? 0 : 1, logo: true, menu: true, eyes: true, labels: null, look: null };
    keep.forEach(function (i) { st.on[i] = 1e6; });
    const fadeMult = function (f) { return f >= 1 ? 0 : 1 + 2 * f; };
    if (S.titleGhost) {
      // 어둠 속 붉은 눈 → 메뉴 글자가 모두 '들어오세요' → 촛불이 하나씩 켜지며 글자가 하나씩 돌아옴
      const t = now - S.titleGhost.t;
      const order = keep.slice().reverse();
      st.on = {};
      order.forEach(function (i, j) { const t1 = M.ghostWait + j * M.ghostStep; if (t >= t1) st.on[i] = t - t1; });
      st.labels = [0, 1, 2, 3].map(function (i) { return t < M.ghostWait + (i + 1) * M.ghostLabel ? A.T.ghostLabel : null; });
      st.look = [0, 1];
      const tEnd = A.ghostEnd(keepN) - M.fade;
      st.mult = all && t >= tEnd ? fadeMult((t - tEnd) / M.fade) : 1;
      return st;
    }
    if (S.titleOpen) {
      const q = A.titleOpening(now - S.titleOpen.t, keep, all);
      st.on = q.on;
      st.logo = q.logo;
      st.menu = q.menu;
      st.eyes = q.eyes;
      st.mult = all ? (q.fade > 0 ? fadeMult(q.fade) : 1) : 1;
      return st;
    }
    if (S.titleIdle) {
      const q = A.titleSnuff(now - S.titleIdle.t, keep);
      st.on = {};
      keep.forEach(function (i) { if (q.lit[i]) st.on[i] = 1e6; });
      st.mult = 1;
      if (q.dark && !FX.gazeAt) st.look = [0, 1];
      return st;
    }
    if (S.titleRelight) {
      const t = now - S.titleRelight.t;
      keep.forEach(function (i) { st.on[i] = t; });
      st.mult = all ? fadeMult(t / M.relight) : 1;
    }
    return st;
  };

  A.drawTitle = function (ctx, S, now) {
    const T = L.title;
    fill(ctx, 0, 0, A.W, A.H, P.void);
    const st = A.titleLight(S, now);
    const ax = T.art.x;
    const ay = T.art.y;
    FX.keyArt(ctx, now, T.art, ax, ay);
    FX.titleFlames(ctx, now, T.art, ax, ay, st.on, S.titleSmoke);
    const masked = st.mult > 0;
    if (masked) FX.titleMask(ctx, T.art, ax, ay, st.on, st.mult, st.logo);
    if (masked || !st.eyes) FX.keyEyesTop(ctx, now, T.art, ax, ay, st.eyes ? 'red' : 'closed');
    FX.cardEyes(ctx, now, T.art, ax, ay, masked, st.look);
    if (!masked) FX.motes(ctx, now, T.motes, 8, [P.mauve, P.ash, P.plum]);
    if (!st.menu) return;
    if (T.panel) FX.panel(ctx, T.panel, P.ink, P.rust, P.gold);
    const doneToday = S.dailyDone;
    const labels = [A.T.daily, A.T.yesterday, A.T.practice, A.T.learn].map(function (l, i) { return st.labels && st.labels[i] ? st.labels[i] : l; });
    A.menuRects().forEach(function (r, i) {
      const ghost = !!(st.labels && st.labels[i]);
      button(ctx, r, labels[i], { hot: S.hot === 'menu' + i, down: isDown(S, 'menu' + i, now), check: i === 0 && doneToday && !ghost, col: ghost ? P.red : null });
    });
    link(ctx, L.github, A.T.github, S.hot === 'github', A.ORIENT === 'port' ? 'right' : 'left', 'out');
    link(ctx, L.statsLink, A.T.stats, S.hot === 'stats', 'right', 'bars');
    speaker(ctx, L.soundTitle, A.Audio.on, S.hot === 'sound');
    // 플랫폼 16:9 틀 안 터치 기기(배율 1.5 미만): 버전 자리에 플랫폼 전체 화면 안내, 남은 시간은 오른쪽으로
    // 게임 안 전체 화면 버튼은 두지 않음(플랫폼이 제공, 포털 관례)
    // 가로 작은 화면: 왼쪽 수련 표시, 가운데(남은 시간이 있으면) 또는 오른쪽에 전체 화면 안내
    const F = L.foot;
    const small = S.small && L.smallHint;
    const count = A.T.nextGuest + ' ' + A.clock(A.msToNextKstDay());
    if (doneToday) {
      if (small) A.drawText(ctx, count, F.dx, F.dy, P.ash, 'body', F.dAlign);
      else A.drawText(ctx, count, A.W / 2, T.countY, P.ash, 'body', 'center');
    }
    if (small) {
      if (doneToday && F.hx !== null) A.drawText(ctx, A.T.bigger, F.hx, F.vy, P.cream, 'body', 'center');
      else A.drawText(ctx, A.T.bigger, F.vx, F.vy, P.cream, 'body', F.vAlign);
    } else A.drawText(ctx, A.VERSION, F.vx, F.vy, P.dusk, 'body', F.vAlign);
    badge(ctx, S, now);
  };

  // ---------- 점술가 수련 ----------
  // 제목 화면 수련 표시: 별 문양 + '직업 Lv.N' + (기술 점수가 남으면) 깜박이는 '!' 표. 누르면 수련 화면
  const STAR5 = ['..#..', '.###.', '#####', '.###.', '..#..'];
  A.badgeText = function (prog) { return A.jobOf(prog.skills) + ' Lv.' + A.levelOf(prog.xp).lv; };
  function badge(ctx, S, now) {
    const prog = S.prog;
    if (!prog) return;
    const B = L.badge;
    const hot = S.hot === 'badge';
    const pts = A.skillPoints(prog) > 0;
    const text = A.badgeText(prog);
    const col = hot ? P.gold : pts ? P.cream : P.ash;
    STAR5.forEach(function (row, y) { for (let x = 0; x < 5; x++) if (row[x] === '#') fill(ctx, B.tx + x, B.ty + 4 + y, 1, 1, pts ? P.gold : col); });
    const w = A.textWidth(text, 'body');
    A.drawText(ctx, text, B.tx + 7, B.ty, col, 'body');
    fill(ctx, B.tx + 7, B.ty + 12, w, 1, hot ? P.gold : P.dusk);
    if (pts) {
      const on = FX.reduce || Math.floor(now / 450) % 2 === 0;
      const x = B.tx + 7 + w + 3;
      fill(ctx, x, B.ty + 2, 7, 10, on ? P.gold : P.rust);
      fill(ctx, x + 3, B.ty + 4, 1, 4, P.ink);
      fill(ctx, x + 3, B.ty + 9, 1, 1, P.ink);
    }
  }

  // 기술 효과 글: 줄바꿈 표시 단위로 나눈 뒤 폭에 맞춰 줄바꿈
  A.skillFxLines = function (s, w) { return s.fx.split('\n').reduce(function (out, para) { return out.concat(A.wrap(para, w, 'body')); }, []); };
  // 기술 칸(갈래 i·단계 t). 같은 순서로 A.SKILLS를 찾을 수 있게 id 포함
  A.trainNodes = function () {
    const T = L.train;
    return A.SKILLS.map(function (s) { return { id: s.id, x: T.cols[s.br] - T.node / 2, y: T.nodes[s.tier - 1], w: T.node, h: T.node }; });
  };
  A.trainBtnRects = function () { return [Object.assign({}, L.train.learn), Object.assign({}, L.train.back)]; };
  // 누른 기술 칸(칸 둘레 3px 여유). 없으면 null
  A.trainHit = function (p) {
    const hit = A.trainNodes().find(function (r) { return A.inRect(p, { x: r.x - 3, y: r.y - 3, w: r.w + 6, h: r.h + 6 }); });
    return hit ? hit.id : null;
  };
  // 기술 상태: have(익힘) / can(지금 익힐 수 있음) / point(앞 단계는 됐고 점수 부족) / prev(앞 단계 필요)
  A.skillState = function (prog, id) {
    if (prog.skills.indexOf(id) >= 0) return 'have';
    if (A.canLearnSkill(prog, id)) return 'can';
    return A.canLearnSkill(prog, id, true) ? 'point' : 'prev';
  };
  // 방향키 이동: 좌우는 갈래, 위아래는 단계
  A.trainMove = function (id, dx, dy) {
    const s = A.skill(id) || A.SKILLS[0];
    const br = (s.br + dx + A.BRANCHES.length) % A.BRANCHES.length;
    const tier = Math.min(3, Math.max(1, s.tier + dy));
    return A.SKILLS.find(function (q) { return q.br === br && q.tier === tier; }).id;
  };

  A.drawTrain = function (ctx, S, now) {
    const prog = S.prog;
    const T = L.train;
    const sel = A.skill(S.trainSel) || A.SKILLS[0];
    fill(ctx, 0, 0, A.W, A.H, P.void);
    FX.keyArt(ctx, now, L.title.art, L.title.art.x, L.title.art.y);
    dim(ctx);
    FX.panel(ctx, T.panel, P.ink, P.gold, P.cream);
    fill(ctx, T.panel.x + 3, T.panel.y + 3, T.panel.w - 6, 1, P.rust);
    const port = A.ORIENT === 'port';
    const ix = T.ix;
    const ir = T.ix + T.iw;
    // 정보: 제목, 직업·레벨, 수련치 막대, 기술 점수
    A.drawText(ctx, A.T.trainTitle, port ? A.W / 2 : ix, T.title, P.gold, 'bold', port ? 'center' : 'left');
    const lv = A.levelOf(prog.xp);
    A.drawText(ctx, A.jobOf(prog.skills), ix, T.job, P.cream, 'bold');
    A.drawText(ctx, 'Lv.' + lv.lv, ir, T.job, P.gold, 'bold', 'right');
    box(ctx, { x: ix, y: T.bar, w: T.iw, h: 5 }, P.void, P.line);
    const k = lv.need ? lv.cur / lv.need : 1;
    const bw = Math.round((T.iw - 2) * k);
    if (bw > 0) { fill(ctx, ix + 1, T.bar + 1, bw, 3, P.gold); fill(ctx, ix + 1, T.bar + 1, bw, 1, P.cream); }
    A.drawText(ctx, lv.need ? A.T.xp + ' ' + lv.cur + '/' + lv.need : A.T.maxLv, ix, T.xp, P.ash, 'body');
    const pts = A.skillPoints(prog);
    A.drawText(ctx, A.T.points + ' ' + pts, port ? ir : ix, T.pts, pts > 0 ? P.cream : P.ash, 'body', port ? 'right' : 'left');
    fill(ctx, ix, T.rule, T.iw, 1, P.line);
    // 고른 기술: 이름, 효과(줄바꿈), 상태
    const st = A.skillState(prog, sel.id);
    A.drawText(ctx, sel.name, ix, T.name, P.gold, 'bold');
    A.skillFxLines(sel, T.iw).slice(0, T.fxLines).forEach(function (line, i) { A.drawText(ctx, line, ix, T.fx + i * 12, P.bone, 'body'); });
    // 상태 줄. 방금 익힌 기술은 1.6초 동안 '익혔습니다 · 다음 게임부터 적용'(금색)
    const msg = S.trainMsg && S.trainMsg.id === sel.id && now - S.trainMsg.t < 1600;
    const stText = msg ? A.T.learnedToast : { have: A.T.stHave, can: A.T.stCan, point: A.T.stPoint, prev: A.T.stPrev }[st];
    A.drawText(ctx, stText, ix, T.state, msg ? P.gold : st === 'have' ? P.lichen : st === 'can' ? P.cream : P.ash, 'body');
    // 나무: 갈래 머리(현재 직업 갈래는 금색), 단계 사이 잇는 선, 기술 칸
    const job = A.jobOf(prog.skills);
    A.BRANCHES.forEach(function (br, i) {
      A.drawText(ctx, br.job, T.cols[i], T.head, br.job === job ? P.gold : P.ash, 'body', 'center');
    });
    const nodes = A.trainNodes();
    nodes.forEach(function (r) {
      const s = A.skill(r.id);
      if (s.tier < 3) {
        const lit = prog.skills.indexOf(s.id) >= 0;
        const y0 = r.y + r.h + T.nameGap + 13;
        const y1 = T.nodes[s.tier];
        for (let y = y0; y < y1; y++) if (lit || y % 2 === 0) fill(ctx, T.cols[s.br], y, 1, 1, lit ? P.gold : P.dusk);
      }
    });
    nodes.forEach(function (r) {
      const s = A.skill(r.id);
      const state = A.skillState(prog, s.id);
      const blink = state === 'can' && !FX.reduce && Math.floor(now / 500) % 2 === 0;
      const border = state === 'have' ? P.gold : state === 'can' ? (blink ? P.cream : P.gold) : state === 'point' ? P.rust : P.dusk;
      box(ctx, r, state === 'have' ? P.deep : P.ink, border);
      if (state === 'have' || state === 'can') FX.sprite(ctx, s.icon, r.x + 3, r.y + 3);
      else FX.silhouette(ctx, s.icon, r.x + 3, r.y + 3, state === 'point' ? P.plum : P.line);
      if (s.id === sel.id) outline(ctx, { x: r.x - 2, y: r.y - 2, w: r.w + 4, h: r.h + 4 }, Math.floor(now / 320) % 2 ? P.cream : P.gold);
      A.drawText(ctx, s.name, T.cols[s.br], r.y + r.h + T.nameGap, s.id === sel.id ? P.cream : state === 'have' ? P.bone : P.ash, 'body', 'center');
    });
    button(ctx, T.learn, A.T.learnBtn, { on: st === 'can', hot: S.hot === 'tlearn', down: isDown(S, 'tlearn', now), pulse: st === 'can' && Math.floor(now / 500) % 2 === 0 });
    button(ctx, T.back, A.T.back, { hot: S.hot === 'tback', down: isDown(S, 'tback', now) });
  };
})(globalThis.A22);
