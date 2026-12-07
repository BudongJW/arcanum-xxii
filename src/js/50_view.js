// 화면 배치와 그리기(가로 320×180, 세로 180×320 논리 해상도)
// 아트 1차: 키아트 제목, 카드 문양, 촛불 빛 웅덩이, 의식 원, 반응 연출. 그림 도구는 45_fx.js
(function (A) {
  'use strict';
  const P = A.PAL;
  const FX = A.FX;

  // 방향별 배치표. 입력 판정도 같은 값을 씀
  A.LAYOUTS = {
    land: {
      W: 320, H: 180,
      label: { x: 4, y: 1 },
      candles: { x: 126, y: 1, maxW: 46 },
      omen: { x: 257, y: 1, maxW: 40 },
      guest: { x: 2, y: 16, w: 116, h: 98 },
      slot: { x0: 121, y: 18, w: 34, h: 44, gap: 5 },
      btn: { x: 142, y: 80, w: 70, h: 16 },
      hint: { x: 177, y: 99 },
      hist: { x: 236, y: 16, w: 82, h: 98, title: true, top: 18, rows: 6, groups: 1, cell: 22, cellGap: 3, groupGap: 0, rowH: 13, padX: 5 },
      detail: { x: 2, y: 116, w: 316, h: 13 },
      tray: { y: 132, h: 44, gap: 3, span: 310, maxW: 36, rows: 1, rowGap: 0 },
      light: { x: 177, y: 90, rx: 118, ry: 88 },
      ring: { x: 177, y: 41, rx: 57, ry: 22 },
      motes: { x: 122, y: 20, w: 110, h: 90 },
      title: { art: { sx: 0, sy: 0, w: 320, h: 180, x: 0, y: 0 }, panel: { x: 4, y: 146, w: 312, h: 34 }, motes: { x: 96, y: 40, w: 128, h: 70 }, countY: 165 },
      menu: { xs: [12, 134, 228], ys: [149, 149, 149], ws: [116, 88, 80], h: 16 },
      foot: { vx: 10, vy: 165, dx: 310, dy: 165, dAlign: 'right' },
      version: { x: 4, y: 165, w: 60, h: 14 },
      github: { x: 3, y: 1, w: 50, h: 14 },
      soundTitle: { x: 303, y: 2, w: 14, h: 12 },
      soundPlay: { x: 238, y: 1, w: 14, h: 12 },
      rules: { x: 12, y: 24, w: 296, btn: { x: 110, y: 158, w: 100, h: 16 } },
      result: { x: 40, y: 12, w: 240, h: 160, title: 6, story: 20, cards: 34, names: 80, stats: 96, reason: 110, count: 124 },
      resBtn: { xs: [46, 124, 202], ys: [150, 150, 150], w: 72, h: 16 }
    },
    port: {
      W: 180, H: 320,
      label: { x: 4, y: 1 },
      candles: { x: 118, y: 80, maxW: 40 },
      omen: { x: 118, y: 94, maxW: 40 },
      guest: { x: 2, y: 16, w: 176, h: 60 },
      slot: { x0: 3, y: 80, w: 34, h: 44, gap: 4 },
      btn: { x: 118, y: 108, w: 59, h: 16 },
      hint: { x: 90, y: 141 },
      hist: { x: 2, y: 155, w: 176, h: 44, title: false, top: 3, rows: 3, groups: 2, cell: 26, cellGap: 2, groupGap: 8, rowH: 13, padX: 4 },
      detail: { x: 2, y: 202, w: 176, h: 13 },
      tray: { y: 218, h: 44, gap: 3, span: 174, maxW: 42, rows: 2, rowGap: 3 },
      light: { x: 88, y: 150, rx: 104, ry: 150 },
      ring: { x: 60, y: 102, rx: 57, ry: 23 },
      motes: { x: 6, y: 80, w: 108, h: 58 },
      title: { art: { sx: 70, sy: 0, w: 180, h: 150, x: 0, y: 14 }, panel: null, motes: { x: 40, y: 50, w: 100, h: 70 }, countY: 250 },
      menu: { xs: [30, 30, 30], ys: [176, 200, 224], ws: [120, 120, 120], h: 18 },
      foot: { vx: 12, vy: 282, dx: 12, dy: 296, dAlign: 'left' },
      version: { x: 6, y: 278, w: 110, h: 18 },
      github: { x: 122, y: 280, w: 54, h: 16 },
      soundTitle: { x: 164, y: 1, w: 14, h: 12 },
      soundPlay: { x: 164, y: 1, w: 14, h: 12 },
      rules: { x: 8, y: 24, w: 164, btn: { x: 40, y: 264, w: 100, h: 18 } },
      result: { x: 6, y: 30, w: 168, h: 222, title: 8, story: 24, cards: 40, names: 86, stats: 102, reason: 116, count: 130 },
      resBtn: { xs: [30, 30, 30], ys: [180, 202, 224], w: 120, h: 18 }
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

  A.slotRect = function (i) {
    return { x: L.slot.x0 + i * (L.slot.w + L.slot.gap), y: L.slot.y, w: L.slot.w, h: L.slot.h };
  };

  // 결과 창의 정답 카드: 화면 가운데 정렬
  A.resultCardRect = function (i) {
    const total = 3 * L.slot.w + 2 * L.slot.gap;
    const x0 = Math.round((A.W - total) / 2);
    return { x: x0 + i * (L.slot.w + L.slot.gap), y: L.result.y + L.result.cards, w: L.slot.w, h: L.slot.h };
  };

  // 후보 카드: rows 줄로 나눠 가운데 정렬
  A.trayRects = function (n) {
    const T = L.tray;
    const cols = Math.ceil(n / T.rows);
    const w = Math.min(T.maxW, Math.floor((T.span - (cols - 1) * T.gap) / cols));
    const total = cols * w + (cols - 1) * T.gap;
    const x0 = Math.round((A.W - total) / 2);
    const out = [];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      out.push({ x: x0 + c * (w + T.gap), y: T.y + r * (T.h + T.rowGap), w: w, h: T.h });
    }
    return out;
  };

  A.menuRects = function () {
    return L.menu.xs.map(function (x, i) { return { x: x, y: L.menu.ys[i], w: L.menu.ws[i], h: L.menu.h }; });
  };

  A.resultRects = function () {
    return L.resBtn.xs.map(function (x, i) { return { x: x, y: L.resBtn.ys[i], w: L.resBtn.w, h: L.resBtn.h }; });
  };

  A.rulesBtnRect = function () { return Object.assign({}, L.rules.btn); };
  A.versionRect = function () { return Object.assign({}, L.version); };

  A.githubRect = function () { return Object.assign({}, L.github); };
  A.soundRect = function (screen) { return Object.assign({}, screen === 'play' ? L.soundPlay : L.soundTitle); };

  // 누름 연출용: 버튼 이름 → 칸
  A.buttonRect = function (key) {
    if (/^menu\d$/.test(key)) return A.menuRects()[Number(key[4])];
    if (/^res\d$/.test(key)) return A.resultRects()[Number(key[3])];
    if (key === 'rules') return A.rulesBtnRect();
    if (key === 'btn') return Object.assign({}, L.btn);
    return null;
  };

  A.inRect = function (p, r) { return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h; };

  function fill(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

  // 1px 테두리 상자(둥근 모서리·그림자 없음)
  function box(ctx, r, bg, border) {
    fill(ctx, r.x, r.y, r.w, r.h, border);
    fill(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, bg);
  }

  // 버튼: 평소엔 아래 1px 턱(높이감), 누르면 1px 내려앉고 금색 바탕·잉크 글자로 뒤집힘
  // o: { on, hot, down, pulse }
  function button(ctx, r, label, o) {
    const on = o.on !== false;
    const down = on && o.down;
    const h = r.h - 1;
    const y = r.y + (down ? 1 : 0);
    if (!down) fill(ctx, r.x + 1, r.y + h, r.w - 2, 1, on ? P.rust : P.line);
    const border = !on ? P.dusk : down || o.hot || o.pulse ? P.cream : P.gold;
    const bg = down ? P.gold : o.hot && on ? P.deep : P.ink;
    FX.panel(ctx, { x: r.x, y: y, w: r.w, h: h }, bg, border, on && !down ? P.flame : null);
    A.drawText(ctx, label, r.x + r.w / 2, y + Math.floor((h - 14) / 2) + 1, down ? P.ink : on ? P.bone : P.dusk, 'bold', 'center');
  }

  const PRESS_MS = 160;
  function isDown(S, key, now) { return !!S.press && S.press.key === key && now - S.press.t < PRESS_MS; }

  // 바깥 링크: 글자 + 바깥 화살표 + 밑줄
  function link(ctx, r, label, hot, align) {
    const w = A.textWidth(label, 'body');
    const x = align === 'right' ? r.x + r.w - 9 - w : r.x + 2;
    const y = r.y + Math.floor((r.h - 14) / 2);
    const col = hot ? P.gold : P.ash;
    A.drawText(ctx, label, x, y, col, 'body');
    const ax = x + w + 2;
    const ay = y + 3;
    fill(ctx, ax + 1, ay, 4, 1, col);
    fill(ctx, ax + 4, ay, 1, 4, col);
    for (let k = 0; k < 3; k++) fill(ctx, ax + 3 - k, ay + 1 + k, 1, 1, col);
    fill(ctx, x, y + 12, w, 1, hot ? P.gold : P.dusk);
  }

  // 소리 켬/끔 표시(9×8): 켬은 음파, 끔은 붉은 X
  const SPEAKER = ['...#.....', '..##..#..', '####...#.', '####.#.#.', '####.#.#.', '####...#.', '..##..#..', '...#.....'];
  const SPEAKER_OFF = ['...#.....', '..##.....', '####.#.#.', '####..#..', '####.#.#.', '####.....', '..##.....', '...#.....'];
  function speaker(ctx, r, on, hot) {
    const rows = on ? SPEAKER : SPEAKER_OFF;
    const body = hot ? P.gold : on ? P.ash : P.dusk;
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
    fill(d, 0, 0, w, h, frame);
    fill(d, 1, 1, w - 2, h - 2, P.ink);
    const top = rev ? 15 : 8;
    fill(d, 2, top, w - 4, 20, P.line);
    fill(d, 3, top + 1, w - 6, 18, P.deep);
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
    FX.sprite(d, FX.EMBLEM[id], Math.floor((w - 16) / 2), top + 2, rev);
    FX.num(d, id, w / 2, rev ? h - 7 : 2, rev ? P.red : dim ? P.dusk : P.gold);
    if (rev) {
      fill(d, 1, 1, w - 2, 14, P.wine);
      A.drawText(d, A.T.reversed, w / 2, 1, P.bone, 'body', 'center');
    } else if (showName && A.textWidth(c.short, 'body') <= w - 4) {
      A.drawText(d, c.short, w / 2, 29, dim ? P.dusk : P.bone, 'body', 'center');
    } else {
      fill(d, 5, 33, w - 10, 1, P.stone);
      fill(d, 7, 36, w - 14, 1, P.stone);
    }
    if (dim) FX.dither(d, 0, 0, w, h, P.void, 50);
    faces[key] = o.c;
    return o.c;
  }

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

  // opt: { rev, frame, dim, lifted, showName, flipT, flash, back }
  function card(ctx, r, id, opt, now) {
    const lift = opt.lifted ? 2 : 0;
    const x = r.x;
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
      if (fw > 2) fill(ctx, fx + 1, y + 1, fw - 2, h - 2, k === 0 && opt.back ? P.deep : P.ink);
      return;
    }
    if (opt.back) { ctx.drawImage(back(w, h), x, y); return; }
    const frame = opt.lifted ? P.cream : opt.frame || (opt.rev ? P.red : P.rust);
    ctx.drawImage(face(id, w, h, !!opt.rev, frame, !!opt.dim, !!opt.showName), x, y);
    if (opt.flash) fill(ctx, x + 3, y + (opt.rev ? 16 : 9), w - 6, 18, P.cream);
  }

  // 자리를 떠난 후보 카드: 점선 자리표 + 흐린 번호
  function ghost(ctx, r, id) {
    FX.dashRect(ctx, r, P.line, 0);
    FX.num(ctx, id, r.x + r.w / 2, r.y + 3, P.dusk);
  }

  // 판정 표시: G 채운 네모, S 빈 네모, N 짧은 선, U/D 화살표
  function mark(ctx, cx, y, f) {
    if (f === 'G') { fill(ctx, cx - 3, y, 7, 7, P.gold); fill(ctx, cx - 3, y, 7, 1, P.cream); fill(ctx, cx + 3, y + 1, 1, 6, P.flame); }
    else if (f === 'S') { fill(ctx, cx - 3, y, 7, 7, P.mist); fill(ctx, cx - 1, y + 2, 3, 3, P.ink); }
    else if (f === 'N') fill(ctx, cx - 3, y + 3, 7, 1, P.dusk);
    else A.drawText(ctx, A.SYM[f], cx, y - 3, P.cream, 'body', 'center');
  }

  const FB_BG = { G: P.gold, S: P.mist, N: P.dusk, U: P.plum, D: P.plum };
  const FB_TX = { G: P.void, S: P.void, N: P.bone, U: P.bone, D: P.bone };
  const FB_RING = { G: P.gold, S: P.mist, N: P.dusk, U: P.cream, D: P.cream };

  // 반응 입자: 맞음은 금빛 불티, 다른 자리는 은빛, 무관은 재가 떨어짐, 높낮이는 화살표 방향
  function reactFx(f, r, now) {
    const cx = r.x + r.w / 2;
    if (f === 'G') FX.burst(cx, r.y + 6, P.gold, 16, { now: now, dir: -Math.PI / 2, spread: 2.4, speed: 42, gravity: 70, life: 650, w: r.w - 6, fade: P.flame });
    else if (f === 'S') FX.burst(cx, r.y + r.h / 2, P.mist, 9, { now: now, speed: 22, life: 520, w: r.w - 8, h: 10, fade: P.slate });
    else if (f === 'N') FX.burst(cx, r.y + r.h - 6, P.stone, 7, { now: now, dir: Math.PI / 2, spread: 1.0, speed: 10, gravity: 30, life: 560, w: r.w - 8 });
    else FX.burst(cx, f === 'U' ? r.y + 4 : r.y + r.h - 4, P.cream, 8, { now: now, dir: f === 'U' ? -Math.PI / 2 : Math.PI / 2, spread: 0.5, speed: 48, life: 420, w: 6, fade: P.plum });
  }

  // ---------- 배경: 촛불 빛 웅덩이 + 의식 원 ----------
  function lightStep(S, now) {
    if (FX.reduce) return 0;
    if (S.anim && now - S.anim.t0 < 2 * A.REVEAL_MS + 320) return 2 + Math.floor(now / 90) % 2; // 불을 켠 직후 크게 일렁임
    return [0, 1, 0, -1][FX.flick('light', now, 170)];
  }

  function table(ctx, S, now, k) {
    ctx.drawImage(FX.lightLayer(A.W, A.H, L.light, k), 0, 0);
    const busy = !!S.anim;
    FX.ring(ctx, L.ring, busy ? P.gold : P.rust, FX.reduce ? 0 : Math.floor(now / (busy ? 60 : 280)));
    FX.motes(ctx, now, L.motes, 6, [P.mauve, P.plum, P.ash]);
  }

  // ---------- 머리줄: 촛불·흉조 ----------
  function candles(ctx, S, c, now) {
    const st = S.round;
    A.drawText(ctx, A.T.candle, c.x, c.y, P.ash, 'body');
    const n = st.p.candles;
    const sp = Math.min(6, Math.floor(c.maxW / n));
    const a = S.anim;
    for (let i = 0; i < n; i++) {
      const x = c.x + 20 + i * sp;
      if (i < st.candlesLeft) {
        // 몸통: 빛 쪽(왼쪽) 크림, 가운데 뼈색, 그늘(오른쪽) 재색
        fill(ctx, x, c.y + 4, 3, 7, P.bone);
        fill(ctx, x, c.y + 4, 1, 7, P.cream);
        fill(ctx, x + 2, c.y + 5, 1, 6, P.ash);
        const f = FX.reduce ? 0 : FX.flick('hc' + i, now, 150);
        fill(ctx, x + 1, c.y + 3, 1, 1, P.gold);
        if (f !== 1) fill(ctx, x + 1, c.y + 2, 1, 1, P.flame);
        if (f === 2) fill(ctx, x + 1, c.y + 1, 1, 1, P.flame);
        if (f === 3) fill(ctx, x + (i % 2 ? 2 : 0), c.y + 2, 1, 1, P.flame);
      } else {
        fill(ctx, x, c.y + 7, 3, 4, P.dusk);
        fill(ctx, x + 2, c.y + 8, 1, 3, P.stone);
        fill(ctx, x + 1, c.y + 6, 1, 1, P.stone);
        // 방금 꺼진 초: 연기 두 점이 올라감
        if (a && i === st.candlesLeft && now - a.t0 < 900 && !FX.reduce) {
          const s = Math.floor((now - a.t0) / 150);
          fill(ctx, x + 1 + (s % 2), c.y + 4 - s, 1, 1, P.ash);
          if (s > 0) fill(ctx, x + 1 - (s % 2), c.y + 6 - s, 1, 1, P.dusk);
        }
      }
    }
  }

  function omens(ctx, S, o, now) {
    const st = S.round;
    const a = S.anim;
    const m = st.p.omenMax;
    let shown = st.omen;
    let flashFrom = -1;
    let at = 0;
    if (a && a.omenUp) {
      at = a.t0 + 3 * A.REVEAL_MS;
      if (now < at) shown = a.omenBefore;
      else if (now - at < 600) flashFrom = a.omenBefore;
    }
    A.drawText(ctx, A.T.omen, o.x, o.y, shown >= m - 1 ? P.red : P.ash, 'body');
    const sp = Math.min(8, Math.floor(o.maxW / m));
    for (let i = 0; i < m; i++) {
      const r = { x: o.x + 20 + i * sp + 1, y: o.y + 3, w: sp - 2, h: sp - 2 };
      if (i < shown) {
        const flash = flashFrom >= 0 && i >= flashFrom && Math.floor((now - at) / 100) % 2 === 0;
        fill(ctx, r.x, r.y, r.w, r.h, flash ? P.cream : P.red);
        if (!flash && r.w >= 4) {
          fill(ctx, r.x + r.w - 1, r.y + 1, 1, r.h - 1, P.wine);
          fill(ctx, r.x + 1, r.y + r.h - 1, r.w - 1, 1, P.wine);
        }
      } else box(ctx, r, P.ink, P.line);
    }
  }

  function header(ctx, S, now) {
    const st = S.round;
    fill(ctx, 0, 0, A.W, 14, P.ink);
    fill(ctx, 0, 14, A.W, 1, P.rust);
    A.drawText(ctx, S.label, L.label.x, L.label.y, P.ash, 'body');
    candles(ctx, S, L.candles, now);
    omens(ctx, S, L.omen, now);
    speaker(ctx, L.soundPlay, A.Audio.on, S.hot === 'sound');
    // 세로: 시험용 표시는 머리줄 오른쪽(소리 표시 왼쪽)에 모아 표시
    if (A.ORIENT === 'port') {
      const parts = [];
      if (S.debug.showRemaining) parts.push(A.T.remaining + ' ' + S.remainingNow);
      if (S.debug.showAnswer) parts.push(A.T.answer + ' ' + st.puzzle.answer.join('·'));
      if (parts.length) A.drawText(ctx, parts.join(' '), L.soundPlay.x - 2, 1, P.mist, 'body', 'right');
    }
  }

  // ---------- 손님 칸: 새 단서는 한 글자씩 ----------
  const clueSeen = { puzzle: null, n: 0, t: 0 };
  const TYPE_MS = 38;

  function guestPanel(ctx, S, now) {
    const st = S.round;
    const g = A.GUESTS[st.puzzle.guest];
    const G = L.guest;
    FX.panel(ctx, G, P.ink, P.rust, P.gold);
    A.drawText(ctx, g.name, G.x + 5, G.y + 3, P.gold, 'bold');
    fill(ctx, G.x + 4, G.y + 16, G.w - 8, 1, P.line);
    let clues = A.clueLines(st);
    if (clueSeen.puzzle !== st.puzzle) { clueSeen.puzzle = st.puzzle; clueSeen.n = clues.length; clueSeen.t = -1e9; }
    if (clues.length > clueSeen.n) {
      if (S.anim) clues = clues.slice(0, clueSeen.n); // 반응 연출이 끝난 뒤 공개
      else { clueSeen.n = clues.length; clueSeen.t = now; }
    } else if (clues.length < clueSeen.n) clueSeen.n = clues.length;
    let y = G.y + 18;
    if (!clues.length) {
      A.wrap(g.ask, G.w - 10, 'body').forEach(function (line) {
        A.drawText(ctx, line, G.x + 5, y, P.bone, 'body');
        y += 12;
      });
      return;
    }
    clues.forEach(function (c, k) {
      const last = k === clues.length - 1;
      let budget = last && !FX.reduce ? Math.floor((now - clueSeen.t) / TYPE_MS) : Infinity;
      A.drawText(ctx, A.SLOT_NAMES[c.slot], G.x + 5, y, last && budget < 200 ? P.gold : P.ash, 'body');
      A.wrap(c.text, G.w - 30, 'body').forEach(function (line) {
        const chars = Array.from(line);
        const part = budget >= chars.length ? line : chars.slice(0, Math.max(0, budget)).join('');
        const typing = budget >= 0 && budget < chars.length;
        budget -= chars.length;
        if (part) A.drawText(ctx, part, G.x + 25, y, P.bone, 'body');
        if (typing && Math.floor(now / 200) % 2 === 0) fill(ctx, G.x + 26 + A.textWidth(part, 'body'), y + 2, 1, 9, P.gold);
        y += 12;
      });
    });
  }

  // ---------- 자리 ----------
  function slots(ctx, S, now, flying) {
    const a = S.anim;
    for (let i = 0; i < 3; i++) {
      const r = A.slotRect(i);
      const s = a ? a.pl[i] : S.place[i];
      const target = !a && S.target === i;
      if (!s) {
        fill(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, P.ink);
        FX.dashRect(ctx, r, target ? (Math.floor(now / 400) % 2 ? P.gold : P.cream) : P.rust, target && !FX.reduce ? Math.floor(now / 160) : 0);
        A.drawText(ctx, '?', r.x + r.w / 2, r.y + 15, target ? P.gold : P.rust, 'bold', 'center');
      } else if (!a && s.t !== undefined && s.from && now - s.t < 160) {
        // 후보 자리에서 날아오는 중: 빈 자리 먼저, 카드는 맨 위 층에
        fill(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, P.ink);
        FX.dashRect(ctx, r, P.rust, 0);
        const k = Math.min(4, Math.floor((now - s.t) / 40) + 1) / 4;
        flying.push({ id: s.id, r: { x: Math.round(s.from.x + (r.x - s.from.x) * k), y: Math.round(s.from.y + (r.y - s.from.y) * k), w: r.w, h: r.h } });
      } else if (a) {
        const at = a.t0 + i * A.REVEAL_MS;
        if (now < at) card(ctx, r, s.id, { rev: s.rev, showName: true }, now);
        else {
          const f = a.fb[i];
          if (!a.fx) a.fx = [false, false, false];
          if (!a.fx[i]) { a.fx[i] = true; reactFx(f, r, now); }
          const flash = now - at < 70;
          card(ctx, r, s.id, { rev: s.rev, showName: true, frame: flash ? P.cream : null, flash: flash }, now);
          if (!flash) {
            ctx.strokeStyle = FB_RING[f];
            ctx.lineWidth = 1;
            ctx.strokeRect(r.x - 0.5, r.y - 0.5, r.w + 1, r.h + 1);
            const cx = r.x + Math.floor(r.w / 2);
            const py = r.y + (s.rev ? 21 : 14);
            box(ctx, { x: cx - 6, y: py - 3, w: 13, h: 13 }, P.void, FB_RING[f]);
            mark(ctx, cx, py, f);
          }
        }
      } else {
        card(ctx, r, s.id, { rev: s.rev, showName: true, flipT: s.ft }, now);
      }
      if (target && s) {
        const bob = FX.reduce ? 0 : Math.floor(now / 400) % 2;
        fill(ctx, r.x + r.w / 2 - 2, r.y - 4 + bob, 5, 1, P.gold);
        fill(ctx, r.x + r.w / 2 - 1, r.y - 3 + bob, 3, 1, P.gold);
      }
      A.drawText(ctx, A.SLOT_NAMES[i], r.x + r.w / 2, r.y + r.h + 2, target ? P.gold : P.ash, 'body', 'center');
    }
  }

  function lightButton(ctx, S, now) {
    const ready = !S.anim && S.place.every(Boolean);
    const pulse = ready && !FX.reduce && Math.floor(now / 450) % 2 === 0;
    button(ctx, L.btn, A.T.light, { on: ready || isDown(S, 'btn', now), hot: S.hot === 'btn', down: isDown(S, 'btn', now), pulse: pulse });
  }

  // ---------- 기록: rows줄 × groups묶음. 가로 6줄 1묶음, 세로 3줄 2묶음 ----------
  function history(ctx, S, now) {
    const st = S.round;
    const H = L.hist;
    const a = S.anim;
    FX.panel(ctx, H, P.ink, P.rust, P.gold);
    if (H.title) {
      A.drawText(ctx, A.T.history, H.x + 5, H.y + 3, P.ash, 'bold');
      if (S.debug.showRemaining) {
        A.drawText(ctx, A.T.remaining + ' ' + S.remainingNow, H.x + H.w - 4, H.y + 3, P.mist, 'body', 'right');
      }
    }
    const per = H.rows * H.groups;
    const count = Math.min(per, st.p.candles);
    const shown = st.history.slice(-per);
    const groupW = 3 * H.cell + 2 * H.cellGap;
    for (let g = 1; g < H.groups; g++) {
      fill(ctx, H.x + H.padX + g * (groupW + H.groupGap) - Math.ceil(H.groupGap / 2), H.y + 3, 1, H.h - 6, P.line);
    }
    for (let k = 0; k < count; k++) {
      const x0 = H.x + H.padX + Math.floor(k / H.rows) * (groupW + H.groupGap);
      const y = H.y + H.top + (k % H.rows) * H.rowH;
      const h = shown[k];
      for (let i = 0; i < 3; i++) {
        const cell = { x: x0 + i * (H.cell + H.cellGap), y: y, w: H.cell, h: 12 };
        const at = a && k === shown.length - 1 ? a.t0 + i * A.REVEAL_MS : -Infinity;
        if (!h || now < at) { box(ctx, cell, P.ink, P.deep); continue; }
        if (now - at < 90) { fill(ctx, cell.x, cell.y, cell.w, cell.h, P.cream); continue; }
        const f = h.fb[i];
        fill(ctx, cell.x, cell.y, cell.w, cell.h, FB_BG[f]);
        const s = h.pl[i];
        const label = f === 'U' || f === 'D' ? A.SYM[f] + s.id : String(s.id);
        A.drawText(ctx, label, cell.x + cell.w / 2, cell.y, FB_TX[f], 'body', 'center');
      }
    }
  }

  function detail(ctx, S) {
    const D = L.detail;
    fill(ctx, D.x, D.y, D.w, D.h, P.ink);
    const id = S.hover;
    if (id !== null && id !== undefined && A.card(id)) {
      const c = A.card(id);
      A.drawText(ctx, id + ' ' + c.name + ' · ' + c.keys.join(' · '), D.x + 4, D.y, P.bone, 'body');
    } else {
      A.drawText(ctx, A.T.detailIdle, D.x + 4, D.y, P.dusk, 'body');
    }
    if (S.debug.showAnswer && A.ORIENT === 'land') {
      A.drawText(ctx, A.T.answer + ' ' + S.round.puzzle.answer.join('·'), D.x + D.w - 4, D.y, P.red, 'body', 'right');
    }
  }

  function tray(ctx, S, now) {
    const st = S.round;
    // 반응 연출 중에는 직전 기록 기준(새 판정이 먼저 보이지 않게)
    const know = A.knowledge(S.anim ? st.history.slice(0, -1) : st.history);
    const rects = A.trayRects(st.puzzle.cand.length);
    const placed = (S.anim ? S.anim.pl : S.place).filter(Boolean).map(function (s) { return s.id; });
    st.puzzle.cand.forEach(function (id, i) {
      const r = rects[i];
      if (placed.indexOf(id) >= 0) { ghost(ctx, r, id); return; }
      const k = know[id];
      card(ctx, r, id, {
        frame: k === 'G' ? P.gold : k === 'S' ? P.mist : k === 'N' ? P.dusk : null,
        dim: k === 'N', lifted: S.hover === id && !S.anim, showName: r.w >= 30
      }, now);
    });
  }

  function hint(ctx, S) {
    let t = A.T.hintPlace;
    if (S.anim) t = A.T.hintWait;
    else if (S.place.every(Boolean)) t = A.T.hintReverse;
    A.drawText(ctx, t, L.hint.x, L.hint.y, P.ash, 'body', 'center');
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
    const flying = [];
    table(ctx, S, now, k);
    header(ctx, S, now);
    guestPanel(ctx, S, now);
    slots(ctx, S, now, flying);
    lightButton(ctx, S, now);
    hint(ctx, S);
    history(ctx, S, now);
    detail(ctx, S);
    tray(ctx, S, now);
    flying.forEach(function (f) { card(ctx, f.r, f.id, { showName: true, frame: P.cream }, now); });
  };

  // 결과 창 뒤 배경 어둡게: 반투명 대신 바둑판 점묘(팔레트 밖 색이 생기지 않음)
  function dim(ctx) { FX.dither(ctx, 0, 0, A.W, A.H, P.void, 50); }

  let resultSeen = -1;
  A.drawResult = function (ctx, S, now) {
    const st = S.round;
    const win = st.status === 'win';
    A.drawPlay(ctx, S, now, { k: win ? 1 : -3 });
    dim(ctx);
    const R = L.result;
    const t0 = S.screenAt || 0;
    FX.panel(ctx, R, P.ink, win ? P.gold : P.red, win ? P.cream : P.wine);
    fill(ctx, R.x + 3, R.y + 3, R.w - 6, 1, win ? P.rust : P.blood);
    A.drawText(ctx, win ? A.T.win : A.T.lose, A.W / 2, R.y + R.title, win ? P.gold : P.red, 'bold', 'center');
    A.drawText(ctx, A.T.story, A.W / 2, R.y + R.story, P.ash, 'body', 'center');
    if (resultSeen !== t0) {
      resultSeen = t0;
      if (win) {
        [0, 1, 2].forEach(function (i) {
          const r = A.resultCardRect(i);
          FX.burst(r.x + r.w / 2, r.y + 8, P.gold, 14, { now: t0 + 300 + i * 150, dir: -Math.PI / 2, spread: 2.6, speed: 46, gravity: 60, life: 800, w: r.w - 4, fade: P.flame, delay: 300 });
        });
      }
    }
    st.puzzle.answer.forEach(function (id, i) {
      const r = A.resultCardRect(i);
      const ft = t0 + 160 + i * 150;
      card(ctx, r, id, { showName: true, back: now < ft, flipT: ft, frame: win ? P.gold : null }, now);
      A.drawText(ctx, A.SLOT_NAMES[i], r.x + r.w / 2, R.y + R.names, P.ash, 'body', 'center');
    });
    A.drawText(ctx, A.T.candle + ' ' + st.history.length + '/' + st.p.candles + ' · ' + A.T.omen + ' ' + st.omen,
      A.W / 2, R.y + R.stats, P.bone, 'body', 'center');
    if (!win) {
      A.drawText(ctx, st.status === 'lose-omen' ? A.T.loseOmen : A.T.loseCandle, A.W / 2, R.y + R.reason, P.red, 'body', 'center');
    }
    if (S.mode === 'daily') {
      A.drawText(ctx, A.T.nextGuest + ' ' + A.clock(A.msToNextKstDay()), A.W / 2, R.y + (win ? R.reason : R.count), P.ash, 'body', 'center');
    }
    const labels = [A.T.copy, A.T.practice, A.T.home];
    A.resultRects().forEach(function (r, i) { button(ctx, r, labels[i], { hot: S.hot === 'res' + i, down: isDown(S, 'res' + i, now) }); });
  };

  // ---------- 제목: 키아트(촛불 끝·눈 깜박임, 먼지) + 메뉴 ----------
  A.drawTitle = function (ctx, S, now) {
    const T = L.title;
    fill(ctx, 0, 0, A.W, A.H, P.void);
    FX.keyArt(ctx, now, T.art, T.art.x, T.art.y);
    FX.motes(ctx, now, T.motes, 8, [P.mauve, P.ash, P.plum]);
    if (T.panel) FX.panel(ctx, T.panel, P.ink, P.rust, P.gold);
    const doneToday = S.dailyDone;
    const labels = [A.T.daily + (doneToday ? ' · ' + A.T.done : ''), A.T.practice, A.T.rules];
    A.menuRects().forEach(function (r, i) { button(ctx, r, labels[i], { hot: S.hot === 'menu' + i, down: isDown(S, 'menu' + i, now) }); });
    link(ctx, L.github, A.T.github, S.hot === 'github', A.ORIENT === 'port' ? 'right' : 'left');
    speaker(ctx, L.soundTitle, A.Audio.on, S.hot === 'sound');
    if (doneToday) {
      A.drawText(ctx, A.T.nextGuest + ' ' + A.clock(A.msToNextKstDay()), A.W / 2, T.countY, P.ash, 'body', 'center');
    }
    const F = L.foot;
    A.drawText(ctx, A.VERSION + ' · ' + A.T.stage, F.vx, F.vy, P.dusk, 'body');
    A.drawText(ctx, A.T.debugHint, F.dx, F.dy, P.dusk, 'body', F.dAlign);
  };

  A.drawRules = function (ctx, S, now) {
    const R = L.rules;
    fill(ctx, 0, 0, A.W, A.H, P.void);
    FX.panel(ctx, { x: 2, y: 2, w: A.W - 4, h: A.H - 4 }, P.ink, P.rust, P.gold);
    const tw = A.textWidth(A.T.rules, 'bold');
    const lineW = Math.min(60, Math.floor(A.W / 2 - tw / 2 - 14));
    fill(ctx, Math.floor(A.W / 2 - tw / 2) - 6 - lineW, 13, lineW, 1, P.wine);
    fill(ctx, Math.ceil(A.W / 2 + tw / 2) + 6, 13, lineW, 1, P.wine);
    A.drawText(ctx, A.T.rules, A.W / 2, 6, P.gold, 'bold', 'center');
    let y = R.y;
    A.rulesText(S.params).forEach(function (para) {
      A.wrap(para, R.w, 'body').forEach(function (line) {
        A.drawText(ctx, line, R.x, y, P.bone, 'body');
        y += 12;
      });
      y += 4;
    });
    button(ctx, A.rulesBtnRect(), S.rulesThenStart ? A.T.start : A.T.back, { hot: S.hot === 'rules', down: isDown(S, 'rules', now) });
  };
})(globalThis.A22);
