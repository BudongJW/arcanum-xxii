// 배경음악: Web Audio로 직접 합성하는 재즈·호러 곡(외부 음원·라이브러리 없음)
// 악기 8종: 콘트라베이스, 전자 피아노(FM), 비브라폰, 오르골, 브러시, 라이드·하이햇, 심장 박동, 저음 드론
// 곡 4개: 제목(느린 재즈 발라드), 리딩(긴장 단계 0~2 적응형), 성공·실패 짧은 곡. 상세: MUSIC.md
(function (A) {
  'use strict';
  const Au = A.Audio;
  const M = A.Music = { want: null, cur: null, level: 0 };

  // ---------- 음 이름 ----------
  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(s) {
    if (typeof s === 'number') return s;
    const m = /^([A-G])(b|#)?(\d)$/.exec(s);
    if (!m) throw new Error('음 이름 오류: ' + s);
    return 12 * (Number(m[3]) + 1) + STEP[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0);
  }
  function hz(n) { return 440 * Math.pow(2, (midi(n) - 69) / 12); }
  M.midi = midi;

  // ---------- 공용 재료(문맥마다 1회 생성) ----------
  const noiseBufs = new WeakMap();
  function noise(c) {
    if (!noiseBufs.has(c)) {
      const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noiseBufs.set(c, b);
    }
    return noiseBufs.get(c);
  }

  // 잔향: 2.6초 지수 감쇠 잡음 응답, 한 극 저역 통과로 어둡게(작은 지하 응접실)
  const impulses = new WeakMap();
  function impulse(c) {
    if (!impulses.has(c)) {
      const len = Math.floor(c.sampleRate * 2.6);
      const b = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = b.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          lp = lp * 0.7 + (Math.random() * 2 - 1) * 0.3;
          d[i] = lp * Math.pow(1 - i / len, 2.8);
        }
      }
      impulses.set(c, b);
    }
    return impulses.get(c);
  }

  // 곡 하나의 출력 묶음: 곡 음량(교차 전환용) ← 건조음 + 잔향, 피아노·비브라폰 떨림(4.6Hz)
  function makeRig(c, out) {
    const sg = c.createGain();
    sg.gain.value = 0;
    sg.connect(out);
    const dry = c.createGain();
    dry.connect(sg);
    const send = c.createGain();
    send.gain.value = 0.32;
    const rev = c.createConvolver();
    rev.buffer = impulse(c);
    dry.connect(send);
    send.connect(rev);
    rev.connect(sg);
    const trem = c.createGain();
    trem.gain.value = 0.86;
    trem.connect(dry);
    const lfo = c.createOscillator();
    lfo.frequency.value = 4.6;
    const depth = c.createGain();
    depth.gain.value = 0.14;
    lfo.connect(depth);
    depth.connect(trem.gain);
    lfo.start();
    return { c: c, sg: sg, dry: dry, trem: trem, lfo: lfo };
  }

  function dropRig(r) {
    try { r.lfo.stop(); } catch (e) { /* 이미 멈춤 */ }
    r.sg.disconnect();
  }

  // ---------- 악기 ----------
  // 음량 곡선: atk까지 v, 이후 v·sus로 tau 감쇠, dur에서 rel로 사라짐
  function env(c, t, dur, v, atk, sus, tau, rel) {
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + atk);
    g.gain.setTargetAtTime(v * sus, t + atk, tau);
    g.gain.setTargetAtTime(0, t + Math.max(dur, atk + 0.01), rel);
    return g;
  }

  function osc(c, type, f, t, stop) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.start(t);
    o.stop(stop);
    return o;
  }

  // 콘트라베이스: 삼각파 + 톱니파 조금, 줄 튕김(필터 닫힘·음높이 살짝 내려앉음)
  function bass(r, t, n, dur, v) {
    const c = r.c;
    const f = hz(n);
    const stop = t + dur + 0.5;
    const g = env(c, t, dur, v, 0.008, 0.3, 0.22, 0.07);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(1100, t);
    lp.frequency.setTargetAtTime(380, t, 0.12);
    const o1 = osc(c, 'triangle', f * 1.015, t, stop);
    o1.frequency.setTargetAtTime(f, t, 0.015);
    const o2 = osc(c, 'sawtooth', f, t, stop);
    const g2 = c.createGain();
    g2.gain.value = 0.35;
    o1.connect(lp);
    o2.connect(g2);
    g2.connect(lp);
    lp.connect(g);
    g.connect(r.dry);
  }

  // 전자 피아노: FM(1:1 몸통 + 1:7 종소리), 화음은 6ms씩 엇갈려 누름
  function epiano(r, t, notes, dur, v) {
    const c = r.c;
    notes.forEach(function (n, k) {
      const f = hz(n);
      const tt = t + k * 0.006;
      const stop = tt + dur + 1.5;
      const g = env(c, tt, dur, v, 0.004, 0.4, 0.9, 0.25);
      const car = osc(c, 'sine', f, tt, stop);
      const mod = osc(c, 'sine', f, tt, stop);
      const mg = c.createGain();
      mg.gain.setValueAtTime(f * 1.6, tt);
      mg.gain.setTargetAtTime(f * 0.25, tt, 0.35);
      mod.connect(mg);
      mg.connect(car.frequency);
      const bell = osc(c, 'sine', f * 7, tt, tt + 0.3);
      const bg = c.createGain();
      bg.gain.setValueAtTime(f * 0.9, tt);
      bg.gain.setTargetAtTime(0, tt, 0.04);
      bell.connect(bg);
      bg.connect(car.frequency);
      car.connect(g);
      g.connect(r.trem);
    });
  }

  // 비브라폰: 기음 + 4배음 + 말렛 타격음, 떨림 버스 통과
  function vibes(r, t, n, dur, v) {
    const c = r.c;
    const f = hz(n);
    const g = env(c, t, dur, v, 0.003, 0, 1.0, 0.35);
    const o1 = osc(c, 'sine', f, t, t + dur + 2);
    const o2 = osc(c, 'sine', f * 4, t, t + 0.8);
    const g2 = c.createGain();
    g2.gain.setValueAtTime(0.2, t);
    g2.gain.setTargetAtTime(0, t, 0.15);
    const o3 = osc(c, 'sine', f * 9.9, t, t + 0.2);
    const g3 = c.createGain();
    g3.gain.setValueAtTime(0.08, t);
    g3.gain.setTargetAtTime(0, t, 0.03);
    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    o3.connect(g3);
    g3.connect(g);
    g.connect(r.trem);
  }

  // 오르골: 높은 사인 + 삼각파 배음. 조율이 약간 어긋남(±1.5%), bend 반음만큼 처짐
  function musicbox(r, t, n, dur, v, bend) {
    const c = r.c;
    const f = hz(n) * Math.pow(2, (Math.random() - 0.5) * 0.025);
    const stop = t + dur + 2;
    const g = env(c, t, dur, v, 0.002, 0, 0.55, 0.3);
    const o1 = osc(c, 'sine', f, t, stop);
    const o2 = osc(c, 'triangle', f * 2.01, t, stop);
    const g2 = c.createGain();
    g2.gain.value = 0.25;
    if (bend) {
      o1.frequency.setTargetAtTime(f * Math.pow(2, bend / 12), t + 0.05, dur);
      o2.frequency.setTargetAtTime(f * 2.01 * Math.pow(2, bend / 12), t + 0.05, dur);
    }
    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(r.dry);
  }

  function noiseHit(r, t, len, type, freq, q, g) {
    const c = r.c;
    const s = c.createBufferSource();
    s.buffer = noise(c);
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    s.connect(f);
    f.connect(g);
    g.connect(r.dry);
    s.start(t, Math.random() * 0.8);
    s.stop(t + len);
    return s;
  }

  // 브러시: 쓸기(천천히 커졌다 작아짐) 또는 치기(짧은 타격)
  function brush(r, t, dur, v, slap) {
    const g = r.c.createGain();
    if (slap) {
      g.gain.setValueAtTime(v, t);
      g.gain.setTargetAtTime(0, t + 0.005, 0.05);
    } else {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v, t + dur * 0.45);
      g.gain.linearRampToValueAtTime(0, t + dur);
    }
    noiseHit(r, t, dur + 0.3, 'bandpass', slap ? 2400 : 4200, slap ? 0.9 : 0.6, g);
  }

  function ride(r, t, v) {
    const g = r.c.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.setTargetAtTime(0, t + 0.002, 0.22);
    noiseHit(r, t, 1.2, 'bandpass', 7600, 2.5, g);
  }

  function hat(r, t, v) {
    const g = r.c.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.setTargetAtTime(0, t + 0.001, 0.025);
    noiseHit(r, t, 0.2, 'highpass', 7500, 0.7, g);
  }

  // 심장 박동: 78→44Hz로 내려앉는 사인
  function kick(r, t, v) {
    const c = r.c;
    const o = osc(c, 'sine', 78, t, t + 0.6);
    o.frequency.setTargetAtTime(44, t, 0.05);
    const g = env(c, t, 0.05, v, 0.002, 0, 0.13, 0.1);
    o.connect(g);
    g.connect(r.dry);
  }

  // 저음 드론: 음마다 톱니파 2개(±7센트 맥놀이) → 저역 통과
  function drone(r, t, notes, dur, v, atk) {
    const c = r.c;
    notes.forEach(function (n) {
      const f = hz(n);
      const g = env(c, t, dur, v, atk, 1, 1, 1.2);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      [0.996, 1.004].forEach(function (d) {
        const o = osc(c, 'sawtooth', f * d, t, t + dur + 6);
        o.connect(lp);
      });
      lp.connect(g);
      g.connect(r.dry);
    });
  }

  // ---------- 악보 ----------
  // 제목: D단조 재즈 발라드. b = 베이스 뿌리음, f = 5음(기본은 뿌리 + 7), v = 피아노 화음(뿌리 뺀 배치)
  const TITLE_CH = [
    { b: 'D2', v: ['F3', 'A3', 'C#4', 'E4'] },           // Dm(maj9)
    { b: 'D2', v: ['F3', 'A3', 'C4', 'E4'] },            // Dm9
    { b: 'G2', v: ['F3', 'Bb3', 'D4', 'A4'] },           // Gm9
    { b: 'C2', v: ['E3', 'Bb3', 'Db4', 'G4'] },          // C7(b9)
    { b: 'F2', v: ['E3', 'G3', 'A3', 'C4'] },            // Fmaj9
    { b: 'Bb2', v: ['D3', 'F3', 'A3', 'C4'] },           // Bbmaj9
    { b: 'E2', f: 'Bb2', v: ['D3', 'G3', 'Bb3', 'E4'] }, // Em7(b5)
    { b: 'A2', v: ['C#3', 'G3', 'Bb3', 'E4'] }           // A7(b9)
  ];
  // [박, 음, 길이(박)]
  const TITLE_MEL = [
    [[0, 'A4', 2], [2, 'C#5', 1], [3, 'D5', 1]],
    [[0, 'F5', 3], [3, 'E5', 1]],
    [[0, 'D5', 2], [2, 'Bb4', 1], [3, 'A4', 1]],
    [[0, 'Bb4', 2], [2, 'Db5', 1], [3, 'C5', 1]],
    [[0, 'A4', 3]],
    [[0, 'D5', 1], [1, 'F5', 1], [2, 'A5', 2]],
    [[0, 'G5', 2], [2, 'F5', 1], [3, 'Bb4', 1]],
    [[0, 'C#5', 2], [2, 'Bb4', 1], [3, 'A4', 1]]
  ];

  // 리딩: A단조. 1~2마디 베이스 F→E 반음 반복(공포 동기), 3마디부터 걷는 베이스. w = [음, 박, 길이]
  const READ_CH = [
    { w: [['A2', 0, 1.5], ['E3', 1.5, 0.5], ['F3', 2, 1], ['E3', 3, 1]], v: ['C4', 'E4', 'G#4', 'B4'] }, // Am(maj9)
    { w: [['A2', 0, 1.5], ['E3', 1.5, 0.5], ['F3', 2, 1], ['E3', 3, 1]], v: ['C4', 'E4', 'F#4', 'A4'] }, // Am6
    { w: [['F2', 0, 1], ['A2', 1, 1], ['C3', 2, 1], ['B2', 3, 1]], v: ['A3', 'B3', 'C4', 'E4'] },       // Fmaj7(#11)
    { w: [['E2', 0, 1], ['G#2', 1, 1], ['B2', 2, 1], ['Eb3', 3, 1]], v: ['G#3', 'D4', 'G4'] },          // E7(#9)
    { w: [['D3', 0, 1], ['C3', 1, 1], ['A2', 2, 1], ['B2', 3, 1]], v: ['F3', 'A3', 'C4', 'E4'] },       // Dm9
    { w: [['Bb2', 0, 1], ['D3', 1, 1], ['E3', 2, 1], ['G#2', 3, 1]], v: ['Ab3', 'D4', 'E4'] },          // Bb7(#11)
    { w: [['A2', 0, 1], ['C3', 1, 1], ['E3', 2, 1], ['F3', 3, 1]], v: ['C4', 'E4', 'G#4'] },            // Am(maj7)
    { w: [['E2', 0, 1], ['G#2', 1, 1], ['B2', 2, 1], ['Bb2', 3, 1]], v: ['G#3', 'D4', 'F4'] }           // E7(b9)
  ];
  // 긴장 1단계 이상: 반음씩 내려갔다 올라오는 비브라폰 대선율(마디당 2음)
  const READ_LINE = [['E5', 'Eb5'], ['D5', 'Db5'], ['C5', 'B4'], ['Bb4', 'A4'], ['G#4', 'A4'], ['B4', 'C5'], ['D5', 'E5'], ['F5', 'E5']];
  const GHOST = ['E6', 'F6', 'Bb5', 'B5'];

  // 박 → 시각. 뒷박(x.5)은 스윙 비율만큼 늦춤, ±6ms 사람 손 흔들림
  function clock(song, t0, rnd) {
    const B = 60 / song.bpm;
    return function (b) {
      const whole = Math.floor(b);
      const frac = b - whole;
      const sw = Math.abs(frac - 0.5) < 1e-6 ? song.swing : frac;
      return t0 + (whole + sw) * B + (rnd() - 0.5) * 0.012;
    };
  }

  const TITLE = {
    bpm: 72, swing: 0.64,
    bar: function (r, i, t0, lv, rnd) {
      const T = clock(this, t0, rnd);
      const B = 60 / this.bpm;
      const ch = TITLE_CH[i % 8];
      const nx = TITLE_CH[(i + 1) % 8];
      // 베이스: 2박 단위, 4박 뒷박에 다음 뿌리음 반음 접근
      bass(r, T(0), ch.b, B * 1.85, 0.42);
      bass(r, T(2), ch.f || midi(ch.b) + 7, B * 1.3, 0.34);
      if (rnd() < 0.6) bass(r, T(3.5), midi(nx.b) + (rnd() < 0.5 ? 1 : -1), B * 0.45, 0.28);
      // 피아노: 1박 긴 화음, 가끔 3박 뒷박 위 두 음
      epiano(r, T(0), ch.v, B * 2.6, 0.085);
      if (rnd() < 0.5) epiano(r, T(2.5), ch.v.slice(-2), B * 0.5, 0.05);
      // 브러시: 박마다 쓸기, 2·4박 치기
      for (let k = 0; k < 4; k++) brush(r, T(k), B * 0.95, 0.035, false);
      brush(r, T(1), B * 0.3, 0.07, true);
      brush(r, T(3), B * 0.3, 0.07, true);
      // 선율: 16마디 중 앞 8마디 비브라폰, 뒤 8마디는 오르골 장식만
      if (i % 16 < 8) TITLE_MEL[i % 8].forEach(function (m) { vibes(r, T(m[0]), m[1], B * m[2], 0.13); });
      else if (rnd() < 0.5) musicbox(r, T(rnd() < 0.5 ? 1.5 : 2.5), midi(ch.v[ch.v.length - 1]) + 24, B * 2, 0.04, 0);
    }
  };

  const READING = {
    bpm: 88, swing: 0.62,
    bar: function (r, i, t0, lv, rnd) {
      const T = clock(this, t0, rnd);
      const B = 60 / this.bpm;
      const ch = READ_CH[i % 8];
      ch.w.forEach(function (w) { bass(r, T(w[1]), w[0], B * w[2] * 0.92, 0.4); });
      // 라이드: 딩 딩-다 딩 딩-다, 하이햇 2·4박
      [[0, 0.055], [1, 0.07], [1.5, 0.04], [2, 0.055], [3, 0.07], [3.5, 0.04]].forEach(function (p) { ride(r, T(p[0]), p[1]); });
      hat(r, T(1), 0.05);
      hat(r, T(3), 0.05);
      // 피아노: 찰스턴 리듬(1박, 2박 뒷박)
      epiano(r, T(0), ch.v, B * 0.7, 0.07);
      epiano(r, T(1.5), ch.v, B * 0.45, 0.055);
      if (lv >= 1) {
        kick(r, T(0), 0.5);
        kick(r, T(0) + 0.17, 0.3);
        READ_LINE[i % 8].forEach(function (n, k) { vibes(r, T(k * 2), n, B * 1.8, 0.07); });
      }
      if (lv >= 2) {
        [0.5, 2.5].forEach(function (b) { ride(r, T(b), 0.035); });
        kick(r, T(2), 0.45);
        kick(r, T(2) + 0.17, 0.28);
        if (rnd() < 0.6) epiano(r, T(3.5), ch.v.slice(0, 2).map(function (n) { return midi(n) + 1; }), B * 0.3, 0.05);
        if (i % 2 === 0) drone(r, T(0), ['A2', 'Bb2'], B * 8, 0.05, 1.5);
        if (rnd() < 0.6) musicbox(r, T(Math.floor(rnd() * 4) + 0.5), GHOST[Math.floor(rnd() * GHOST.length)], B, 0.04, -0.4);
      }
    }
  };

  // 성공: D장조 9화음으로 풀림, 비브라폰 펼침화음
  const WIN = {
    sting: function (r, t) {
      bass(r, t, 'D2', 2.8, 0.42);
      epiano(r, t, ['F#3', 'A3', 'C#4', 'E4'], 3.2, 0.1);
      ['D5', 'F#5', 'A5', 'C#6', 'E6'].forEach(function (n, k) { vibes(r, t + 0.12 + k * 0.13, n, 2.6, 0.11); });
      brush(r, t, 0.9, 0.05, false);
      musicbox(r, t + 1.1, 'A6', 1.5, 0.035, 0);
    }
  };

  // 실패: 반음 군집 드론, 느려지는 심장 박동, 점점 처지는 오르골, 낮은 피아노 군집
  const LOSE = {
    sting: function (r, t) {
      drone(r, t, ['A2', 'Bb2', 'Eb3'], 3.4, 0.07, 0.6);
      [0, 0.75, 1.7, 2.9].forEach(function (d, k) { kick(r, t + d, 0.55 - k * 0.08); });
      ['Eb6', 'C6', 'B5', 'Bb5', 'F5', 'E5'].forEach(function (n, k) { musicbox(r, t + 0.3 + k * 0.34, n, 0.8, 0.05, -0.15 * (k + 1)); });
      epiano(r, t + 2.4, ['A2', 'Bb2', 'B2', 'C3'], 2.2, 0.09);
    }
  };

  M.SONGS = { title: TITLE, reading: READING, win: WIN, lose: LOSE };
  M.DATA = { TITLE_CH: TITLE_CH, TITLE_MEL: TITLE_MEL, READ_CH: READ_CH, READ_LINE: READ_LINE, GHOST: GHOST };

  // ---------- 재생 ----------
  // 마디 단위 예약(1.2초 앞까지). 탭이 멈췄다 돌아오면 현재 시각부터 다시
  let timer = null;
  function tick() {
    const cur = M.cur;
    const c = Au.ctx;
    if (!cur || !c || cur.song.sting) return;
    const barDur = 4 * 60 / cur.song.bpm;
    if (cur.next < c.currentTime - 0.05) cur.next = c.currentTime + 0.05;
    while (cur.next < c.currentTime + 1.2) {
      cur.song.bar(cur.r, cur.bar, cur.next, M.level, cur.rnd);
      cur.next += barDur;
      cur.bar += 1;
    }
  }

  function fadeOut(cur) {
    const g = cur.r.sg.gain;
    const now = Au.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + 0.9);
    setTimeout(function () { dropRig(cur.r); }, 1500);
  }

  // name: title | reading | win | lose | null(정지). 소리 장치가 열리기 전이면 기억만 해 둠
  M.play = function (name) {
    M.want = name;
    const c = Au.ctx;
    if (!c || !Au.musicBus) return;
    if (M.cur && M.cur.name === name) return;
    if (M.cur) { fadeOut(M.cur); M.cur = null; }
    const song = name && M.SONGS[name];
    if (!song) return;
    const r = makeRig(c, Au.musicBus);
    const now = c.currentTime;
    r.sg.gain.setValueAtTime(0, now);
    r.sg.gain.linearRampToValueAtTime(1, now + (song.sting ? 0.03 : 1.2));
    M.cur = { name: name, song: song, r: r, bar: 0, next: now + 0.08, rnd: A.rng(A.hashSeed(name + ':' + Date.now())) };
    if (song.sting) song.sting(r, now + 0.08);
    if (!timer) timer = setInterval(tick, 250);
    tick();
  };

  // 긴장 단계 0~2. 다음 예약 마디부터 반영
  M.setLevel = function (n) { M.level = n; };

  Au.unlockHooks.push(function () { if (M.want) M.play(M.want); });

  // 시험·미리 듣기용 오프라인 렌더(실시간과 같은 악기·주 출력 사슬)
  M.render = function (name, seconds, level, rate) {
    const sr = rate || 44100;
    const c = new globalThis.OfflineAudioContext(2, Math.ceil(sr * seconds), sr);
    const m = Au.masterChain(c);
    const r = makeRig(c, m.music);
    r.sg.gain.value = 1;
    const song = M.SONGS[name];
    const rnd = A.rng(7);
    if (song.sting) song.sting(r, 0.05);
    else for (let t = 0.05, i = 0; t < seconds; t += 4 * 60 / song.bpm, i++) song.bar(r, i, t, level || 0, rnd);
    return c.startRendering();
  };
})(globalThis.A22);
