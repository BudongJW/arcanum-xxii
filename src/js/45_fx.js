// 그림·연출 도구: 아틀라스 그림, 3×5 숫자, 점묘 무늬, 촛불 빛 웅덩이, 의식 원, 입자, 키아트 깜박임
// 원칙: 반투명·그라데이션·글로우 대신 22색 안에서 단계(점묘·프레임 교체)로만 표현
(function (A) {
  'use strict';
  const P = A.PAL;
  const FX = A.FX = {};
  const ART = A.ART || { s: {}, keyFlames: [], keyEyes: [] };
  FX.reduce = false; // 동작 줄이기 설정(60_main.js에서 지정)

  // 커서 침범(v1.4): 두건 쓴 손님 얼굴 커서. h 두건, v 얼굴 어둠, r 붉은 눈. 2배로 키우고 둘레 1px 크림색(어두운 화면에서도 보임)
  // 누르는 자리(hot)는 두 눈 사이. 처음 쓸 때 한 번 그려 둠
  FX.CURSOR = ['...hhhh...', '..hhhhhh..', '.hhvvvvhh.', '.hvvvvvvh.', 'hhvrvvrvhh', 'hhvvvvvvhh', 'hhvvvvvvhh', '.hhvvvvhh.', '..hhvvhh..', '...hhhh...'];
  FX.cursorHot = [11, 10];
  FX.cursorPixels = function () {
    const G = FX.CURSOR;
    const col = { h: P.plum, v: P.void, r: P.red };
    const w = G[0].length * 2 + 2;
    const h = G.length * 2 + 2;
    const grid = [];
    for (let y = 0; y < h; y++) { grid.push([]); for (let x = 0; x < w; x++) { const c = G[Math.floor((y - 1) / 2)] && G[Math.floor((y - 1) / 2)][Math.floor((x - 1) / 2)]; grid[y].push(x >= 1 && y >= 1 && x < w - 1 && y < h - 1 && col[c] ? col[c] : null); } }
    const out = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (grid[y][x]) { out.push([x, y, grid[y][x]]); continue; }
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (d) { const r = grid[y + d[1]]; return r && r[x + d[0]]; });
      if (near) out.push([x, y, P.cream]);
    }
    return { w: w, h: h, px: out };
  };
  let cursorUrl = null;
  FX.cursorUrl = function () {
    if (cursorUrl) return cursorUrl;
    const q = FX.cursorPixels();
    const c = document.createElement('canvas');
    c.width = q.w;
    c.height = q.h;
    const x = c.getContext('2d');
    q.px.forEach(function (p) { x.fillStyle = p[2]; x.fillRect(p[0], p[1], 1, 1); });
    cursorUrl = c.toDataURL('image/png');
    return cursorUrl;
  };

  A.loadArt = function () {
    return new Promise(function (res, rej) {
      const img = new Image();
      img.onload = function () { ART.img = img; res(); };
      img.onerror = rej;
      img.src = ART.src;
    });
  };

  // 카드 번호 → 문양(16×16), 문양 뒤 후광 색
  FX.EMBLEM = {
    0: 'icon_moth', 1: 'icon_bone_wand', 2: 'icon_key', 3: 'icon_empress', 4: 'icon_emperor', 5: 'icon_hierophant',
    6: 'icon_lovers', 7: 'icon_chariot', 8: 'icon_strength', 9: 'icon_candle', 10: 'icon_wheel', 11: 'icon_justice',
    12: 'icon_talisman', 13: 'icon_skull', 14: 'icon_temperance', 15: 'icon_eye_hand', 16: 'icon_tower', 17: 'icon_star',
    18: 'icon_crescent', 19: 'icon_sun', 20: 'icon_eye', 21: 'icon_world', 22: 'icon_xxii'
  };
  // 문양보다 밝지 않은 어두운 색만 사용(문양이 주인공)
  FX.GLOW = {
    0: P.moss, 1: P.plum, 2: P.slate, 3: P.moss, 4: P.stone, 5: P.plum, 6: P.wine, 7: P.night, 8: P.rust,
    9: P.rust, 10: P.stone, 11: P.slate, 12: P.wine, 13: P.blood, 14: P.night, 15: P.wine, 16: P.night,
    17: P.slate, 18: P.night, 19: P.rust, 20: P.plum, 21: P.moss, 22: P.blood
  };

  // ---------- 그림 ----------
  // flip: 180도 회전(역방향), dw: 가로 폭 압축(뒤집기 중간 프레임)
  FX.sprite = function (ctx, name, x, y, flip, dw) {
    const r = ART.s[name];
    if (!r || !ART.img) return;
    if (flip) {
      ctx.save();
      ctx.translate(x + r[2], y + r[3]);
      ctx.scale(-1, -1);
      ctx.drawImage(ART.img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
      ctx.restore();
      return;
    }
    ctx.drawImage(ART.img, r[0], r[1], r[2], r[3], x, y, dw || r[2], r[3]);
  };

  FX.spritePart = function (ctx, name, sx, sy, w, h, x, y, k) {
    const r = ART.s[name];
    if (!r || !ART.img) return;
    ctx.drawImage(ART.img, r[0] + sx, r[1] + sy, w, h, x, y, w * (k || 1), h * (k || 1));
  };

  // 그림 윤곽만 한 색으로(꺼진 흉조 칸). 글꼴 색 입히기와 같은 방식, 반투명 없음
  const sils = {};
  FX.silhouette = function (ctx, name, x, y, color) {
    const r = ART.s[name];
    if (!r || !ART.img) return;
    const key = name + color;
    if (!sils[key]) {
      const c = document.createElement('canvas');
      c.width = r[2];
      c.height = r[3];
      const d = c.getContext('2d');
      d.drawImage(ART.img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
      d.globalCompositeOperation = 'source-in';
      d.fillStyle = color;
      d.fillRect(0, 0, r[2], r[3]);
      sils[key] = c;
    }
    ctx.drawImage(sils[key], x, y);
  };

  // 키아트 속 손님 눈 위치(빌드 때 찾은 좌표). 흉조가 쌓이면 붉게 칠함
  FX.keyEyePoints = function () { return (ART.keyEyes || []).map(function (p) { return [p[0], p[1]]; }); };

  // ---------- 3×5 숫자(카드 번호) ----------
  const DIG = {
    0: ['.#.', '#.#', '#.#', '#.#', '.#.'],
    1: ['.#.', '##.', '.#.', '.#.', '###'],
    2: ['##.', '..#', '.#.', '#..', '###'],
    3: ['##.', '..#', '.#.', '..#', '##.'],
    4: ['#.#', '#.#', '###', '..#', '..#'],
    5: ['###', '#..', '##.', '..#', '##.'],
    6: ['.##', '#..', '##.', '#.#', '.#.'],
    7: ['###', '..#', '.#.', '.#.', '.#.'],
    8: ['.#.', '#.#', '.#.', '#.#', '.#.'],
    9: ['.#.', '#.#', '.##', '..#', '##.'],
    '+': ['...', '.#.', '###', '.#.', '...']
  };
  FX.numWidth = function (n) { return String(n).length * 4 - 1; };
  FX.num = function (ctx, n, cx, y, color) {
    const s = String(n);
    let x = Math.round(cx - FX.numWidth(s) / 2);
    ctx.fillStyle = color;
    for (const ch of s) {
      const g = DIG[ch];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r][c] === '#') ctx.fillRect(x + c, y + r, 1, 1);
      x += 4;
    }
  };

  // ---------- 점묘 무늬(캔버스 원점 기준 정렬, 이음매 없음) ----------
  const pats = {};
  // kind 50: 바둑판, 25: 2×2 중 1점
  FX.dither = function (ctx, x, y, w, h, color, kind, phase) {
    const key = color + (kind || 50) + (phase ? 1 : 0);
    if (!pats[key]) {
      const c = document.createElement('canvas');
      c.width = 2;
      c.height = 2;
      const d = c.getContext('2d');
      d.fillStyle = color;
      // 50: 바둑판, 25: 네 칸 중 한 칸, 75: 네 칸 중 세 칸(창 뒤 배경을 더 어둡게)
      if ((kind || 50) === 50) { d.fillRect(phase ? 1 : 0, 0, 1, 1); d.fillRect(phase ? 0 : 1, 1, 1, 1); }
      else if (kind === 75) { d.fillRect(0, 0, 2, 2); d.clearRect(phase ? 1 : 0, phase ? 1 : 0, 1, 1); }
      else d.fillRect(phase ? 1 : 0, phase ? 1 : 0, 1, 1);
      pats[key] = ctx.createPattern(c, 'repeat');
    }
    ctx.fillStyle = pats[key];
    ctx.fillRect(x, y, w, h);
  };

  // ---------- 촛불 빛 웅덩이 ----------
  // 원형 그라데이션 대신 4단 색(void·ink·deep·line) + 경계 2px 바둑판. k = 반경 단계(깜박임)
  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  const RAMP = [P.void, P.ink, P.deep, P.line].map(rgb);
  const layers = {};
  FX.lightLayer = function (W, H, Lt, k) {
    const key = W + 'x' + H + ':' + k;
    if (layers[key]) return layers[key];
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const d = c.getContext('2d');
    const img = d.createImageData(W, H);
    const s = 1 + k * 0.04;
    const rx = Lt.rx * s;
    const ry = Lt.ry * s;
    const T = [1.45, 1.0, 0.62];
    const edge = 0.1;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const dx = (x + 0.5 - Lt.x) / rx;
        const dy = (y + 0.5 - Lt.y) / ry;
        const e = Math.sqrt(dx * dx + dy * dy);
        let lv = 0;
        for (let b = 0; b < 3; b++) {
          if (e < T[b]) lv = b + 1;
          else { if (e < T[b] + edge && ((x + y) & 1) === 0) lv = b + 1; break; }
        }
        const i = (y * W + x) * 4;
        const q = RAMP[lv];
        img.data[i] = q[0]; img.data[i + 1] = q[1]; img.data[i + 2] = q[2]; img.data[i + 3] = 255;
      }
    }
    d.putImageData(img, 0, 0);
    layers[key] = c;
    return c;
  };

  // ---------- 의식 원(점선 타원) ----------
  const rings = {};
  function ringPoints(R) {
    const key = R.x + ',' + R.y + ',' + R.rx + ',' + R.ry;
    if (rings[key]) return rings[key];
    const pts = [];
    const n = Math.ceil(Math.PI * 2 * Math.max(R.rx, R.ry) * 3);
    let lx = null;
    let ly = null;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      const x = Math.round(R.x + Math.cos(a) * R.rx);
      const y = Math.round(R.y + Math.sin(a) * R.ry);
      if (x !== lx || y !== ly) { pts.push([x, y]); lx = x; ly = y; }
    }
    rings[key] = pts;
    return pts;
  }
  FX.ring = function (ctx, R, color, offset) {
    const pts = ringPoints(R);
    const n = pts.length;
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) if (((i + offset) % 7 + 7) % 7 < 4) ctx.fillRect(pts[i][0], pts[i][1], 1, 1);
    // 네 방위 표식
    [[R.x, R.y - R.ry - 2], [R.x, R.y + R.ry + 2], [R.x - R.rx - 2, R.y], [R.x + R.rx + 2, R.y]].forEach(function (p) {
      ctx.fillRect(p[0], p[1], 1, 1);
    });
  };

  // ---------- 판·점선 ----------
  // 시안 기준 판: 녹(rust) 1px 테두리 + 금 모서리 1점
  FX.panel = function (ctx, r, bg, border, corner) {
    ctx.fillStyle = border;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = bg;
    ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    if (corner) {
      ctx.fillStyle = corner;
      ctx.fillRect(r.x, r.y, 1, 1);
      ctx.fillRect(r.x + r.w - 1, r.y, 1, 1);
      ctx.fillRect(r.x, r.y + r.h - 1, 1, 1);
      ctx.fillRect(r.x + r.w - 1, r.y + r.h - 1, 1, 1);
    }
  };

  // 점선 사각형. phase를 바꾸면 테두리를 따라 흐름
  FX.dashRect = function (ctx, r, color, phase) {
    ctx.fillStyle = color;
    const on = function (k) { return ((k + phase) % 4 + 4) % 4 < 2; };
    for (let x = 0; x < r.w; x++) {
      if (on(x)) ctx.fillRect(r.x + x, r.y, 1, 1);
      if (on(x + r.w + r.h)) ctx.fillRect(r.x + r.w - 1 - x, r.y + r.h - 1, 1, 1);
    }
    for (let y = 0; y < r.h; y++) {
      if (on(y + r.w)) ctx.fillRect(r.x + r.w - 1, r.y + y, 1, 1);
      if (on(y + 2 * r.w + r.h)) ctx.fillRect(r.x, r.y + r.h - 1 - y, 1, 1);
    }
  };

  // ---------- 시간 단계 ----------
  // id마다 다른 리듬의 0~3 단계값. 같은 시각이면 같은 값(프레임마다 흔들리지 않음)
  FX.flick = function (id, now, period) {
    const off = A.hashSeed(String(id)) % 997;
    const step = Math.floor((now + off) / period);
    return A.hashSeed(id + ':' + step) % 4;
  };

  // ---------- 입자 ----------
  const parts = [];
  // o: { now, dir(라디안), spread, speed(px/초), gravity, life(ms), w, h(퍼짐 범위), fade(후반 색) }
  FX.burst = function (x, y, color, n, o) {
    if (FX.reduce) return;
    for (let i = 0; i < n; i++) {
      const a = o.dir === undefined ? Math.random() * Math.PI * 2 : o.dir + (Math.random() - 0.5) * (o.spread || 1.2);
      const sp = (o.speed || 30) * (0.5 + Math.random() * 0.7);
      parts.push({
        x: x + (Math.random() - 0.5) * (o.w || 0), y: y + (Math.random() - 0.5) * (o.h || 0),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.gravity || 0,
        t0: o.now + (o.delay || 0) * Math.random(), life: (o.life || 500) * (0.7 + Math.random() * 0.6), c: color, c2: o.fade || null
      });
    }
  };
  FX.drawParticles = function (ctx, now) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      const age = now - p.t0;
      if (age > p.life) { parts.splice(i, 1); continue; }
      if (age < 0) continue;
      const t = age / 1000;
      ctx.fillStyle = p.c2 && age > p.life * 0.6 ? p.c2 : p.c;
      ctx.fillRect(Math.round(p.x + p.vx * t), Math.round(p.y + p.vy * t + p.g * t * t / 2), 1, 1);
    }
  };
  FX.clearParticles = function () { parts.length = 0; };

  // 떠다니는 먼지: 위로 천천히, 가끔 꺼짐
  const moteSeeds = [];
  for (let i = 0; i < 24; i++) moteSeeds.push(A.hashSeed('mote' + i));
  FX.motes = function (ctx, now, area, n, colors) {
    if (FX.reduce) return;
    for (let i = 0; i < n; i++) {
      const h = moteSeeds[i];
      const speed = 2 + (h % 4);
      const x = area.x + (h >>> 8) % area.w + (Math.floor(now / 900 + i) % 3 === 0 ? 1 : 0);
      const y = area.y + area.h - 1 - Math.floor(now / 1000 * speed + (h >>> 4) % area.h) % area.h;
      if (Math.floor((now + (h % 1500)) / 700) % 6 === 0) continue;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, 1, 1);
    }
  };

  // ---------- 키아트 ----------
  // 빌드 때 찾은 촛불 끝·눈 위치에 1~2점만 바꿔 깜박임(그림 원본은 그대로)
  const eyes = [];
  (ART.keyEyes || []).forEach(function (p) {
    let e = eyes.find(function (q) { return q.x === p[0]; });
    if (!e) { e = { x: p[0], y0: p[1], y1: p[1], bg: p[2] }; eyes.push(e); }
    e.y0 = Math.min(e.y0, p[1]);
    e.y1 = Math.max(e.y1, p[1]);
  });

  // ---------- 키아트 점술가 움직임(tools/seer_paint.py가 정한 자리) ----------
  // 원칙: 타이머를 따로 둬서 기계적으로 맞물리지 않게. 동작 줄이기 설정이면 숨쉬기·눈 돌리기·연기 없음
  const KFX = ART.keyFx || null;
  FX.BREATH_MS = 2800;   // 숨 한 번: 1.3초 쉼 → 0.9초 동안 두건·머리 1px 올라감 → 내려옴(손·탁자는 그대로)
  FX.GLANCE_MS = 9000;   // 눈 돌리기 간격: 카드 쪽(아래) → 왼쪽 → 오른쪽 차례, 1.4초씩
  // 촛불 빛 흔들림(0.1초 한 글자): l 어둡게, m 그대로, n·o 조금 밝게, q 밝게. 오른쪽은 11글자 늦게(양쪽이 따로 흔들림)
  FX.RIM_FLICK = 'mmnmmlmmommnmlmmonqnmmlm';
  const ORBIT = [[4, 0], [3, 3], [0, 4], [-3, 3], [-4, 0], [-3, -3], [0, -4], [3, -3]];
  const SMOKE = [[0, -1], [0, -2], [1, -3], [1, -4], [0, -5], [-1, -6], [-1, -7], [0, -8], [1, -9], [1, -10]];
  const DIM = { gold: 'flame', flame: 'rust', rust: 'plum', plum: 'line' };
  const BRIGHT = { flame: 'gold', gold: 'cream', rust: 'flame', plum: 'plum' };
  // 눈길: 마우스·누른 자리를 2.5초 동안 따라봄(제4의 벽). gazeAt: 화면 좌표 {x, y, t}, gazeHold: 계속 따라봄(제목 화면 기다림)
  FX.gazeAt = null;
  FX.gazeHold = false;
  FX.GAZE_MS = 2500;
  // 눈 가운데의 화면 좌표(키아트를 crop에서 잘라 dx·dy에 그릴 때)
  FX.eyeCenter = function (crop, dx, dy) {
    const e = KFX ? KFX.eyes : [];
    if (!e.length) return null;
    const ax = e.reduce(function (s, p) { return s + p[0]; }, 0) / e.length;
    const ay = e.reduce(function (s, p) { return s + p[1]; }, 0) / e.length;
    return { x: ax - crop.sx + dx, y: ay - crop.sy + dy };
  };
  FX.gazeDir = function (now, c) {
    const g = FX.gazeAt;
    if (!g || !c || (!FX.gazeHold && now - g.t >= FX.GAZE_MS)) return null;
    const dx = g.x - c.x;
    const dy = g.y - c.y;
    return [dx > 6 ? 1 : dx < -6 ? -1 : 0, dy > 6 ? 1 : dy < -6 ? -1 : 0];
  };
  // 지금 자세: b 숨쉬기(0 또는 -1), gx·gy 눈 돌리기, blink 눈 감음. c: 눈 가운데 화면 좌표(있으면 눈길을 따름)
  FX.keyPose = function (now, c) {
    if (!KFX || FX.reduce) return { b: 0, gx: 0, gy: 0, blink: (now % 4700) < 130 };
    const t = now % FX.BREATH_MS;
    const g = now % FX.GLANCE_MS;
    const dir = [[0, 1], [-1, 0], [1, 0]][Math.floor(now / FX.GLANCE_MS) % 3];
    const look = g >= 6000 && g < 7400;
    const gaze = FX.gazeDir(now, c);
    return {
      b: t >= 1300 && t < 2200 ? -1 : 0,
      gx: gaze ? gaze[0] : look ? dir[0] : 0,
      gy: gaze ? gaze[1] : look ? dir[1] : 0,
      // 평소 4.7초·11.3초마다, 눈을 돌리기 시작할 때 한 번
      blink: (now % 4700) < 130 || ((now + 2100) % 11300) < 110 || (g >= 6000 && g < 6110)
    };
  };

  FX.keyArt = function (ctx, now, crop, dx, dy) {
    FX.spritePart(ctx, 'keyart', crop.sx, crop.sy, crop.w, crop.h, dx, dy);
    const inCrop = function (x, y) { return x >= crop.sx && x < crop.sx + crop.w && y >= crop.sy && y < crop.sy + crop.h; };
    const px = function (x, y, col) {
      if (!inCrop(x, y)) return;
      ctx.fillStyle = P[col] || col;
      ctx.fillRect(x - crop.sx + dx, y - crop.sy + dy, 1, 1);
    };
    (ART.keyFlames || []).forEach(function (f, i) {
      if (!inCrop(f[0], f[1] - 1)) return;
      const x = f[0] - crop.sx + dx;
      const y = f[1] - crop.sy + dy;
      const st = FX.reduce ? 0 : FX.flick('key' + i, now, 120 + i * 17);
      if (st === 1) { ctx.fillStyle = f[2]; ctx.fillRect(x, y, 1, 1); }
      else if (st === 2) { ctx.fillStyle = P.flame; ctx.fillRect(x, y - 1, 1, 1); }
      else if (st === 3) { ctx.fillStyle = P.flame; ctx.fillRect(x + (i % 2 ? 1 : -1), y - 1, 1, 1); }
    });
    if (!KFX) {
      if (FX.keyPose(now).blink) {
        eyes.forEach(function (e) {
          if (!inCrop(e.x, e.y0)) return;
          ctx.fillStyle = e.bg;
          ctx.fillRect(e.x - 1 - crop.sx + dx, e.y0 - crop.sy + dy, 3, e.y1 - e.y0 + 1);
        });
      }
      return;
    }
    const pose = FX.keyPose(now, FX.eyeCenter(crop, dx, dy));
    const b = pose.b;
    // 숨쉬기: 두건·머리 층을 1px 위에 덧그림(두건이 아래로 넓어지는 모양이라 가장자리가 드러나지 않음)
    if (b) {
      const r = ART.s.keyart_seer;
      if (r) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(dx, dy, crop.w, crop.h);
        ctx.clip();
        FX.sprite(ctx, 'keyart_seer', KFX.seer[0] - crop.sx + dx, KFX.seer[1] + b - crop.sy + dy);
        ctx.restore();
      }
    }
    // 테두리 빛: 촛불 흔들림을 따라 어둡게·밝게
    if (!FX.reduce) {
      [0, 1].forEach(function (side) {
        const ch = FX.RIM_FLICK[(Math.floor(now / 100) + side * 11) % FX.RIM_FLICK.length];
        if (ch === 'm') return;
        KFX.rim.forEach(function (q) {
          if (q[3] !== side) return;
          let col = null;
          if (ch === 'l') col = DIM[q[2]];
          else if (ch === 'q') col = BRIGHT[q[2]];
          else if (q[1] >= 84 && q[1] <= 92) col = BRIGHT[q[2]];
          if (col && col !== q[2]) px(q[0], q[1] + b, col);
        });
      });
    }
    // 얼굴 속 별: 저마다 다른 때에 반짝(밝게) 또는 잠깐 꺼짐
    KFX.stars.forEach(function (s, i) {
      const t = (now + i * 1700) % 5200;
      if (FX.reduce) return;
      if (t < 260) px(s[0], s[1] + b, 'bone');
      else if (t >= 2600 && t < 2900) px(s[0], s[1] + b, 'void');
      else if (b) px(s[0], s[1] + b, s[2]);
    });
    // 눈: 숨쉬기·눈 돌리기만큼 옮겨 그림. 가운데는 3.2초마다 0.6초 금색으로 약하게 맥박
    KFX.eyes.forEach(function (e) {
      const ox = pose.gx;
      const oy = pose.gy + b;
      if (ox || oy || pose.blink) {
        for (let k = -1; k <= 1; k++) { px(e[0] + k, e[1], 'void'); px(e[0], e[1] + k, 'void'); }
      }
      if (pose.blink) { px(e[0] - 1 + ox, e[1] + oy, 'wine'); px(e[0] + ox, e[1] + oy, 'wine'); px(e[0] + 1 + ox, e[1] + oy, 'wine'); return; }
      const core = !FX.reduce && (now % 3200) < 600 ? 'gold' : 'cream';
      px(e[0] + ox, e[1] - 1 + oy, 'flame');
      px(e[0] + ox, e[1] + 1 + oy, 'flame');
      px(e[0] - 1 + ox, e[1] + oy, 'gold');
      px(e[0] + 1 + ox, e[1] + oy, 'gold');
      px(e[0] + ox, e[1] + oy, core);
    });
    if (FX.reduce) return;
    // 수정 구슬: 안쪽에서 빛 두 점이 천천히 돎(0.18초 한 칸), 목걸이 가운데도 함께 밝아짐
    if (KFX.ball) {
      const k = Math.floor(now / 180) % ORBIT.length;
      [k, (k + ORBIT.length - 1) % ORBIT.length].forEach(function (j, n) { px(KFX.ball.cx + ORBIT[j][0], KFX.ball.cy + ORBIT[j][1], n ? 'slate' : 'mist'); });
    }
    if (KFX.pendant) px(KFX.pendant[0], KFX.pendant[1], (now % 4000) < 2000 ? 'mist' : 'slate');
    // 반지: 6.3초마다 두 번 반짝
    KFX.ring.forEach(function (r, i) {
      const t = (now + i * 2900) % 6300;
      if (t < 100 || (t >= 160 && t < 260)) px(r[0], r[1], 'cream');
    });
    // 손가락 하나: 7.7초마다 0.35초 들어 올림(끝 한 칸을 탁자 색으로)
    KFX.finger.forEach(function (f) { if (now % 7700 < 350) px(f[0], f[1], f[2]); });
    // 촛불 연기: 5.6초마다 한 가닥이 위로 올라가며 끊어짐(7장 × 0.14초)
    if (KFX.smoke) {
      const t = now % 5600;
      if (t < 980) {
        const f = Math.floor(t / 140);
        for (let j = 0; j < 4; j++) {
          const p = SMOKE[f + j];
          if (!p || (f >= 4 && j === 1)) continue;
          px(KFX.smoke.x + p[0], KFX.smoke.y + p[1], j === 3 || f >= 5 ? 'line' : 'dusk');
        }
      }
    }
  };

  // ---------- 제목 화면 촛불·어둠(v1.3) ----------
  // 키아트 좌표(320×180) 위 한 점을 crop·화면 자리에 맞춰 찍음
  function artPx(ctx, crop, dx, dy, x, y, col) {
    if (x < crop.sx || x >= crop.sx + crop.w || y < crop.sy || y >= crop.sy + crop.h) return;
    ctx.fillStyle = P[col] || col;
    ctx.fillRect(x - crop.sx + dx, y - crop.sy + dy, 1, 1);
  }
  FX.LIGHT_R = 64;                 // 촛불 하나가 밝히는 반지름(px)
  FX.lightScale = function (age) { return age < 80 ? 0.35 : age < 160 ? 0.6 : age < 250 ? 0.85 : 1; };
  // 어둠 단계(빛 세기 v): 0.42 이상 맑음, 0.28 네 칸 중 한 칸, 0.15 바둑판, 0.05 네 칸 중 세 칸, 그 밖 완전한 어둠
  FX.darkAt = function (v, x, y) {
    if (v >= 0.42) return false;
    if (v >= 0.28) return x % 2 === 0 && y % 2 === 0;
    if (v >= 0.15) return (x + y) % 2 === 0;
    if (v >= 0.05) return !(x % 2 === 1 && y % 2 === 1);
    return true;
  };
  const masks = new Map();
  // 어둠 가림: on[i] = 촛불 i가 켜진 뒤 지난 시간(꺼진 촛불은 없음), mult: 빛 반지름 배율(어둠 걷힘), logo: 로고 자리 맑게
  FX.titleMask = function (ctx, crop, dx, dy, on, mult, logo) {
    const tips = ART.keyFlames || [];
    const m = Math.round(mult * 4) / 4;
    const parts = tips.map(function (t, i) { return on[i] === undefined ? '-' : FX.lightScale(on[i]); });
    const key = parts.join(',') + '|' + m + '|' + (logo ? 1 : 0);
    let c = masks.get(key);
    if (!c) {
      if (masks.size > 48) masks.clear();
      const lights = [];
      tips.forEach(function (t, i) { if (parts[i] !== '-') lights.push([t[0], t[1] + 4, FX.LIGHT_R * parts[i] * m]); });
      const lr = logo && KFX && KFX.logo ? KFX.logo : null;
      c = document.createElement('canvas');
      c.width = 320;
      c.height = 180;
      const d = c.getContext('2d');
      const img = d.createImageData(320, 180);
      const v = [parseInt(P.void.slice(1, 3), 16), parseInt(P.void.slice(3, 5), 16), parseInt(P.void.slice(5, 7), 16)];
      for (let y = 0; y < 180; y++) {
        for (let x = 0; x < 320; x++) {
          let best = 0;
          for (let k = 0; k < lights.length; k++) {
            const q = 1 - Math.hypot(x - lights[k][0], y - lights[k][1]) / lights[k][2];
            if (q > best) best = q;
          }
          if (lr && x >= lr[0] && x < lr[0] + lr[2] && y >= lr[1] && y < lr[1] + lr[3]) best = 1;
          if (!FX.darkAt(best, x, y)) continue;
          const o = (y * 320 + x) * 4;
          img.data[o] = v[0];
          img.data[o + 1] = v[1];
          img.data[o + 2] = v[2];
          img.data[o + 3] = 255;
        }
      }
      d.putImageData(img, 0, 0);
      masks.set(key, c);
    }
    ctx.drawImage(c, crop.sx, crop.sy, crop.w, crop.h, dx, dy, crop.w, crop.h);
  };

  // 촛불 불꽃: 꺼진 촛불은 불꽃 칸을 배경색으로 덮고 심지 한 칸(막 꺼졌으면 연기 한 가닥), 막 켜진 촛불은 0.14초 크림색 불똥
  // smoke[i]: 촛불 i가 꺼진 시각
  FX.titleFlames = function (ctx, now, crop, dx, dy, on, smoke) {
    const tips = ART.keyFlames || [];
    const cells = ART.keyFlamePx || [];
    tips.forEach(function (t, i) {
      if (on[i] === undefined) {
        (cells[i] || []).forEach(function (c) { artPx(ctx, crop, dx, dy, c[0], c[1], c[2]); });
        artPx(ctx, crop, dx, dy, t[0], t[1] + 6, 'void');
        const a = smoke && smoke[i] !== undefined ? now - smoke[i] : 1e9;
        if (a < 980) {
          const f = Math.floor(a / 140);
          for (let j = 0; j < 4; j++) {
            const q = SMOKE[f + j];
            if (q) artPx(ctx, crop, dx, dy, t[0] + q[0], t[1] + 6 + q[1], j === 3 || f >= 5 ? 'line' : 'dusk');
          }
        }
        return;
      }
      if (on[i] < 140) {
        artPx(ctx, crop, dx, dy, t[0], t[1] - 1, 'cream');
        artPx(ctx, crop, dx, dy, t[0] - 1, t[1] + 1, 'gold');
        artPx(ctx, crop, dx, dy, t[0] + 1, t[1] + 1, 'gold');
        artPx(ctx, crop, dx, dy, t[0], t[1], 'cream');
      }
    });
  };

  // 손님 눈을 어둠 위에 다시 그림. mode: closed(감은 눈, 포도주색 한 줄) / red(어둠 속 붉은 눈)
  FX.keyEyesTop = function (ctx, now, crop, dx, dy, mode) {
    if (!KFX) return;
    const pose = FX.keyPose(now, FX.eyeCenter(crop, dx, dy));
    KFX.eyes.forEach(function (e) {
      for (let k = -1; k <= 1; k++) { artPx(ctx, crop, dx, dy, e[0] + k, e[1], 'void'); artPx(ctx, crop, dx, dy, e[0], e[1] + k, 'void'); }
      if (mode === 'closed') { for (let k = -1; k <= 1; k++) artPx(ctx, crop, dx, dy, e[0] + k, e[1], 'wine'); return; }
      const ox = pose.gx;
      const oy = pose.gy;
      if (pose.blink) { for (let k = -1; k <= 1; k++) artPx(ctx, crop, dx, dy, e[0] + k + ox, e[1] + oy, 'blood'); return; }
      artPx(ctx, crop, dx, dy, e[0] + ox, e[1] - 1 + oy, 'wine');
      artPx(ctx, crop, dx, dy, e[0] + ox, e[1] + 1 + oy, 'wine');
      artPx(ctx, crop, dx, dy, e[0] - 1 + ox, e[1] + oy, 'red');
      artPx(ctx, crop, dx, dy, e[0] + 1 + ox, e[1] + oy, 'red');
      artPx(ctx, crop, dx, dy, e[0] + ox, e[1] + oy, (now % 2400) < 300 ? 'cream' : 'flame');
    });
  };

  // 카드 뒷면 눈 세 개: 마우스를 따라봄(1px), 저마다 다른 때 깜박임. glow면 흰자가 검붉고 깜박이지 않음(어둠 속)
  // look: 강제 방향 [x, y](없으면 눈길 따라감)
  FX.cardEyes = function (ctx, now, crop, dx, dy, glow, look) {
    if (!KFX || !KFX.cardEyes) return;
    const W = KFX.eyeWhite || [];
    KFX.cardEyes.forEach(function (e, i) {
      const blink = !glow && ((now + i * 1900) % 6100) < 120;
      const c = { x: e[0] - crop.sx + dx, y: e[1] - crop.sy + dy };
      const g = look || FX.gazeDir(now, c) || [0, 0];
      const white = glow ? 'blood' : 'bone';
      W.forEach(function (w) { artPx(ctx, crop, dx, dy, e[0] + w[0], e[1] + w[1], blink ? (w[1] === 0 ? 'rust' : 'ink') : white); });
      artPx(ctx, crop, dx, dy, e[0], e[1], blink ? 'rust' : white);
      if (!blink) artPx(ctx, crop, dx, dy, e[0] + g[0], e[1] + g[1], glow && (now + i * 700) % 2400 < 200 ? 'flame' : 'red');
    });
  };
})(globalThis.A22);
