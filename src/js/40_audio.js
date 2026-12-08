// 소리 장치·효과음: Web Audio 발진기로 직접 합성(외부 음원 없음)
// 연결: 효과음 버스·음악 버스 → 주 음량(켬/끔) → 저역 차단 → 압축기(찢어짐 방지) → 출력
(function (A) {
  'use strict';
  const Au = A.Audio = { ctx: null, on: true, out: null, sfxBus: null, musicBus: null, unlockHooks: [], MUSIC_GAIN: 0.5 };

  // 주 출력 사슬. 실시간·오프라인(음악 시험 렌더) 공용
  Au.masterChain = function (c) {
    const out = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 10;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    // 28Hz 아래 차단: 직류 치우침·초저역 제거(작은 스피커 찌그러짐 방지)
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 28;
    out.connect(hp);
    hp.connect(comp);
    comp.connect(c.destination);
    const sfx = c.createGain();
    sfx.gain.value = 1;
    sfx.connect(out);
    const music = c.createGain();
    music.gain.value = Au.MUSIC_GAIN; // 배경음악 평균 약 -18dBFS: 버튼·반응 효과음이 묻히지 않게
    // 음악 튐 고리(v1.4): 평소에는 dry만 열림. 튈 때 음악 한 토막을 되먹임 지연에 가둬 반복(Au.skip)
    const dry = c.createGain();
    const tap = c.createGain();
    tap.gain.value = 0;
    const loop = c.createDelay(1);
    const fb = c.createGain();
    fb.gain.value = 0;
    const wet = c.createGain();
    wet.gain.value = 0;
    music.connect(dry);
    dry.connect(out);
    music.connect(tap);
    tap.connect(loop);
    loop.connect(fb);
    fb.connect(loop);
    loop.connect(wet);
    wet.connect(out);
    return { out: out, sfx: sfx, music: music, skip: { dry: dry, tap: tap, loop: loop, fb: fb, wet: wet } };
  };

  // 브라우저 자동 재생 정책: 첫 입력 때 열고 재개
  Au.unlock = function () {
    if (!Au.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      Au.ctx = new AC();
      const m = Au.masterChain(Au.ctx);
      Au.out = m.out;
      Au.sfxBus = m.sfx;
      Au.musicBus = m.music;
      Au.skipRig = m.skip;
      Au.out.gain.value = Au.on ? 1 : 0;
      Au.unlockHooks.forEach(function (f) { f(); });
    }
    if (Au.ctx.state === 'suspended' && !Au.hidden) Au.ctx.resume();
  };

  // 소리 켬/끔(효과음·음악 모두). 끊김 없이 0.05초 안에 줄임
  Au.setOn = function (on) {
    Au.on = !!on;
    if (Au.out) Au.out.gain.setTargetAtTime(Au.on ? 1 : 0, Au.ctx.currentTime, 0.05);
  };

  // 탭이 가려지면 소리 장치를 멈춤(배터리·플랫폼 iframe 대응)
  Au.setHidden = function (hidden) {
    Au.hidden = hidden;
    if (!Au.ctx) return;
    if (hidden) Au.ctx.suspend();
    else Au.ctx.resume();
  };

  function ready() { return Au.on && Au.ctx && Au.sfxBus; }

  // freq → freq2로 미끄러지는 단음. 반복 재생 시 높이를 조금씩 흔듦
  Au.tone = function (freq, dur, type, vol, freq2, delay) {
    if (!ready()) return;
    const c = Au.ctx;
    const t0 = c.currentTime + (delay || 0);
    const jitter = 1 + (Math.random() - 0.5) * 0.04;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq * jitter, t0);
    if (freq2) o.frequency.exponentialRampToValueAtTime(freq2 * jitter, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.06, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(Au.sfxBus);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  };

  // 짧은 잡음 타격(나무 두드림·종이 소리). freq 대역 통과
  let noiseBuf = null;
  Au.knock = function (dur, freq, q, vol, delay) {
    if (!ready()) return;
    const c = Au.ctx;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.5), c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = c.currentTime + (delay || 0);
    const s = c.createBufferSource();
    s.buffer = noiseBuf;
    s.playbackRate.value = 0.9 + Math.random() * 0.2;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(Au.sfxBus);
    s.start(t0, Math.random() * 0.3);
    s.stop(t0 + dur + 0.02);
  };

  // 속삭임: 잡음을 두 갈래 대역(말소리 울림 자리)으로 걸러 음절처럼 끊어 냄. 왼쪽 귀에서 오른쪽 귀로 옮겨 감
  // 글자를 읽는 목소리가 아니라 숨소리 결만 냄(알아들을 수 있는 말·비명은 쓰지 않음)
  Au.whisper = function (syll, vol, delay) {
    if (!ready()) return;
    const c = Au.ctx;
    Au.knock(0.001, 1000, 1, 0.0001); // 잡음 버퍼 준비
    const t0 = c.currentTime + (delay || 0);
    const n = syll || 5;
    const pan = c.createStereoPanner ? c.createStereoPanner() : null;
    const dur = n * 0.16 + 0.2;
    if (pan) {
      pan.pan.setValueAtTime(-0.85, t0);
      pan.pan.linearRampToValueAtTime(0.85, t0 + dur);
      pan.connect(Au.sfxBus);
    }
    const dest = pan || Au.sfxBus;
    [[700, 1100], [1900, 2500]].forEach(function (fr, j) {
      const s = c.createBufferSource();
      s.buffer = noiseBuf;
      s.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 6;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      for (let i = 0; i < n; i++) {
        const a = t0 + i * 0.16 + (i % 2 ? 0.02 : 0);
        f.frequency.setValueAtTime(fr[(i + j) % 2] * (0.92 + ((i * 37) % 9) / 50), a);
        g.gain.exponentialRampToValueAtTime((vol || 0.05) * (j ? 0.6 : 1), a + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, a + 0.13);
      }
      s.connect(f);
      f.connect(g);
      g.connect(dest);
      s.start(t0, j * 0.17);
      s.stop(t0 + dur + 0.05);
    });
  };

  // 음악만 잠깐 줄였다 되돌림(소리 끄기 장난 연출). ms 뒤 원래 크기
  Au.duck = function (ms) {
    if (!Au.ctx || !Au.musicBus) return;
    const g = Au.musicBus.gain;
    const t = Au.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0.0001, t, 0.04);
    g.setTargetAtTime(Au.MUSIC_GAIN, t + ms / 1000, 0.25);
  };

  // 음악 뚝 끊기(글자 장난): 12ms 만에 0(딸깍 소리 방지), ms 동안 정적, back ms에 걸쳐 원래 크기
  Au.cut = function (ms, back) {
    if (!Au.ctx || !Au.musicBus) return;
    const g = Au.musicBus.gain;
    const t = Au.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.0001, t + 0.012);
    g.setValueAtTime(0.0001, t + ms / 1000);
    g.linearRampToValueAtTime(Au.MUSIC_GAIN, t + (ms + back) / 1000);
  };

  // 음악 튐(두근두근 문예부 튀는 음반 참고): 지금부터 seg초를 고리에 담고, 그다음 loops번 반복하는 동안 원래 음악은 끔. 이음매 4ms
  // rig·c·at을 주면 오프라인 렌더(점검)에도 사용
  Au.skip = function (seg, loops, rig, c, at) {
    const k = rig || Au.skipRig;
    const ctx = c || Au.ctx;
    if (!ctx || !k) return;
    const e = 0.004;
    const t = (at === undefined ? ctx.currentTime : at) + 0.02;
    const t1 = t + seg;
    const t2 = t1 + seg * loops;
    k.loop.delayTime.setValueAtTime(seg, t - 0.01);
    k.fb.gain.setValueAtTime(1, t);
    k.tap.gain.setValueAtTime(0, t);
    k.tap.gain.linearRampToValueAtTime(1, t + e);
    k.tap.gain.setValueAtTime(1, t1 - e);
    k.tap.gain.linearRampToValueAtTime(0, t1);
    [[k.dry, 1, 0], [k.wet, 0, 1]].forEach(function (q) {
      const g = q[0].gain;
      g.setValueAtTime(q[1], t1 - e);
      g.linearRampToValueAtTime(q[2], t1);
      g.setValueAtTime(q[2], t2 - e);
      g.linearRampToValueAtTime(q[1], t2);
    });
    k.fb.gain.setValueAtTime(1, t2);
    k.fb.gain.linearRampToValueAtTime(0, t2 + 0.01);
  };

  // 괴물 목소리 '계-속-해': 낮은 톱니파 성대 + 한 옥타브 아래 겹목 + 으르렁(27Hz 떨림) → 거친 찌그러짐 → 모음 울림 자리 3개(포먼트)
  // 자음은 잡음: ㄱ 터짐, ㅅ 마찰, 받침 ㄱ 끊김, ㅎ 숨. 울림 자리를 사람보다 0.82배 낮춰 큰 몸집, 3.2kHz 위를 깎아 뭉갬, 짧은 메아리
  // 음절 자리는 A.MONSTER_SYL(버튼 꿈틀거림과 같음). c·dest를 받아 오프라인 렌더(점검)에도 사용
  const VOWEL = { i: [280, 2250, 2900], e: [450, 1900, 2550], o: [420, 760, 2450], ae: [620, 1780, 2450] };
  Au.monster = function (c, dest, t0) {
    const SY = A.MONSTER_SYL.map(function (q) { return [t0 + q[0] / 1000, t0 + q[1] / 1000]; });
    const end = SY[2][1] + 0.9;
    const fs = 0.82;
    const nb = c.createBuffer(1, Math.floor(c.sampleRate * 1.6), c.sampleRate);
    const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // 출력: 뭉갬(저역 통과) → 음량 → 대상, 메아리 한 갈래
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3200;
    lp.Q.value = 0.7;
    const out = c.createGain();
    out.gain.value = 0.55;
    lp.connect(out);
    out.connect(dest);
    // 메아리: 0.19초 뒤 -14dB, 되먹임 0.3(음절 사이 틈은 남김)
    const dl = c.createDelay(1);
    dl.delayTime.value = 0.19;
    const fb = c.createGain();
    fb.gain.value = 0.3;
    const dlf = c.createBiquadFilter();
    dlf.type = 'lowpass';
    dlf.frequency.value = 1200;
    const wet = c.createGain();
    wet.gain.value = 0.2;
    out.connect(dl);
    dl.connect(dlf);
    dlf.connect(fb);
    fb.connect(dl);
    dlf.connect(wet);
    wet.connect(dest);
    // 성대: 높이 곡선(음절마다 조금씩 내려가고 마지막 '해'는 끌며 떨어짐)
    const pitch = [[0, 74], [0.3, 66], [0.46, 68], [0.66, 61], [0.82, 64], [1.05, 55], [1.35, 38]];
    const oscs = [['sawtooth', 1, 1], ['sawtooth', 0.5, 0.55], ['square', 1.013, 0.35]].map(function (q) {
      const o = c.createOscillator();
      o.type = q[0];
      pitch.forEach(function (p, i) { const f = p[1] * q[1]; if (i === 0) o.frequency.setValueAtTime(f, t0); else o.frequency.linearRampToValueAtTime(f, t0 + p[0]); });
      const g = c.createGain();
      g.gain.value = q[2];
      o.connect(g);
      o.start(t0);
      o.stop(end);
      return g;
    });
    // 으르렁: 27Hz로 0.35만큼 떨림, 마지막에 느려짐
    const growl = c.createGain();
    growl.gain.value = 0.65;
    const lfo = c.createOscillator();
    lfo.frequency.setValueAtTime(27, t0);
    lfo.frequency.linearRampToValueAtTime(27, SY[2][0] + 0.2);
    lfo.frequency.linearRampToValueAtTime(11, SY[2][1]);
    const depth = c.createGain();
    depth.gain.value = 0.35;
    lfo.connect(depth);
    depth.connect(growl.gain);
    lfo.start(t0);
    lfo.stop(end);
    oscs.forEach(function (g) { g.connect(growl); });
    // 소리 남(울림 구간만): ㄱ 뒤 '계' / ㅅ 뒤 '소'(받침 ㄱ에서 뚝) / ㅎ 뒤 '해'(끌며 사라짐)
    const voice = c.createGain();
    const vg = voice.gain;
    vg.setValueAtTime(0, t0);
    [[SY[0][0] + 0.02, SY[0][1] - 0.03, SY[0][1]], [SY[1][0] + 0.12, SY[1][1] - 0.005, SY[1][1]], [SY[2][0] + 0.08, SY[2][1] - 0.25, SY[2][1]]].forEach(function (v) {
      vg.setValueAtTime(0, v[0]);
      vg.linearRampToValueAtTime(1, v[0] + 0.03);
      vg.setValueAtTime(1, v[1]);
      vg.linearRampToValueAtTime(0, v[2]);
    });
    growl.connect(voice);
    // 찌그러짐(tanh) + 계단(16단): 거칠고 뭉개진 결
    const sh = c.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) { const x = i / 511.5 - 1; curve[i] = Math.round(Math.tanh(3 * x) * 16) / 16; }
    sh.curve = curve;
    voice.connect(sh);
    // 숨(ㅎ)·마찰 잡음 중 울림 자리로 가는 몫
    const breath = c.createBufferSource();
    breath.buffer = nb;
    const bg = c.createGain();
    bg.gain.setValueAtTime(0, t0);
    bg.gain.setValueAtTime(0, SY[2][0]);
    bg.gain.linearRampToValueAtTime(0.5, SY[2][0] + 0.04);
    bg.gain.linearRampToValueAtTime(0.12, SY[2][0] + 0.11);
    bg.gain.linearRampToValueAtTime(0.06, SY[2][1] - 0.2);
    bg.gain.linearRampToValueAtTime(0, SY[2][1]);
    breath.connect(bg);
    breath.start(t0);
    breath.stop(end);
    // 울림 자리 3개: 모음마다 옮김('계'는 이 → 에로 미끄러짐)
    const plan = [[SY[0][0], 'i'], [SY[0][0] + 0.11, 'e'], [SY[1][0] + 0.1, 'o'], [SY[2][0], 'ae']];
    [[5, 1], [9, 0.55], [10, 0.22]].forEach(function (q, k) {
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = q[0];
      plan.forEach(function (p, i) {
        const hz = VOWEL[p[1]][k] * fs;
        if (i === 0) f.frequency.setValueAtTime(hz, p[0]);
        else if (i === 1) f.frequency.linearRampToValueAtTime(hz, p[0]);
        else f.frequency.setValueAtTime(hz, p[0]);
      });
      const g = c.createGain();
      g.gain.value = q[1] * 2.2;
      sh.connect(f);
      bg.connect(f);
      f.connect(g);
      g.connect(lp);
    });
    // 몸통 울림(낮은 대역 직행)
    const body = c.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = 260;
    const bodyG = c.createGain();
    bodyG.gain.value = 0.45;
    sh.connect(body);
    body.connect(bodyG);
    bodyG.connect(lp);
    // 자음: ㄱ 터짐(1.6kHz), ㅅ 마찰(4.6kHz → 크게 몸집 줄여 3.8kHz)
    [[SY[0][0], 0.03, 1600, 1.2, 0.7], [SY[1][0], 0.12, 3800, 1.4, 0.55]].forEach(function (q) {
      const s = c.createBufferSource();
      s.buffer = nb;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = q[2];
      f.Q.value = q[3];
      const g = c.createGain();
      g.gain.setValueAtTime(0, q[0]);
      g.gain.linearRampToValueAtTime(q[4], q[0] + Math.min(0.01, q[1] / 3));
      g.gain.setValueAtTime(q[4], q[0] + q[1] * 0.6);
      g.gain.linearRampToValueAtTime(0, q[0] + q[1]);
      s.connect(f);
      f.connect(g);
      g.connect(lp);
      s.start(q[0], 0.2);
      s.stop(q[0] + q[1] + 0.02);
    });
  };

  // 효과음. arg: 'up'은 얻은 빛(클수록 높고 화려하게), 'thump'는 박동 순번
  Au.sfx = function (name, arg) {
    const t = Au.tone;
    const k = Au.knock;
    switch (name) {
      // 버튼 누름: 낮은 "톡" + 나무 두드림. 누름이 귀로도 확인되게 짧고 또렷하게
      case 'press': t(190, 0.08, 'sine', 0.16, 95); k(0.035, 1900, 1.4, 0.18); t(1320, 0.025, 'triangle', 0.03); break;
      // 비활성 버튼: 낮게 두 번 막힘
      case 'deny': t(140, 0.05, 'square', 0.04, 120); t(120, 0.06, 'square', 0.04, 100, 0.07); break;
      // 카드 한 장 밀어냄: 종이 스침 + 누름
      case 'draw': k(0.16, 3200, 0.6, 0.12); t(190, 0.07, 'sine', 0.12, 110); break;
      // 머뭇거리는 동안 심장 박동(두 번째는 조금 더 낮고 큼)
      case 'thump': {
        const v = arg ? 0.3 : 0.24;
        t(arg ? 62 : 70, 0.16, 'sine', v, 42);
        t(arg ? 58 : 66, 0.14, 'sine', v * 0.7, 40, 0.13);
        break;
      }
      // 정방향 빛: 얻은 빛이 클수록 높은 음까지 올라감
      case 'up': {
        const n = Math.max(1, Math.min(6, arg || 1));
        const notes = [523, 659, 784, 988, 1175, 1568];
        for (let i = 0; i < Math.min(n, 4); i++) t(notes[i + Math.max(0, n - 4)], 0.16, 'triangle', 0.07, 0, i * 0.05);
        k(0.12, 6200, 0.7, 0.05);
        break;
      }
      // 역방향·흉조: 낮고 탁한 찌름 + 두 줄 불협
      case 'rev':
        t(220, 0.22, 'sawtooth', 0.08, 110);
        t(233, 0.22, 'sawtooth', 0.06, 104);
        t(90, 0.45, 'sawtooth', 0.06, 55, 0.04);
        k(0.09, 900, 0.9, 0.16);
        break;
      // 멈추기: 카드 모으는 소리
      case 'stop': k(0.07, 2200, 1, 0.12); t(330, 0.08, 'triangle', 0.06, 440); break;
      // 밤 성공: 따뜻한 상행 화음
      case 'bank':
        [392, 494, 587, 740].forEach(function (f, i) { t(f, 0.32, 'triangle', 0.07, 0, i * 0.07); });
        t(196, 0.5, 'sine', 0.08, 0, 0.02);
        break;
      // 밤 실패: 낮게 떨어짐 + 촛불 꺼지는 바람 소리
      case 'bust':
        t(147, 0.7, 'sawtooth', 0.09, 49);
        t(155, 0.7, 'sawtooth', 0.07, 46);
        k(0.6, 700, 0.5, 0.12, 0.08);
        break;
      // 죽음: 낮은 종
      case 'death': t(110, 1.2, 'sine', 0.14, 104); t(277, 0.9, 'sine', 0.05, 262); k(0.05, 1200, 2, 0.1); break;
      // 탑: 돌 부서짐
      case 'crumble': k(0.4, 380, 0.7, 0.22, 0.12); k(0.2, 900, 1, 0.1, 0.2); t(80, 0.3, 'square', 0.05, 50, 0.12); break;
      // 엿보기·바보: 짧은 유리 소리
      case 'peek': t(1568, 0.12, 'sine', 0.05, 0); t(2093, 0.16, 'sine', 0.04, 0, 0.06); break;
      // 달·심판: 떠 있는 두 음
      case 'special': t(587, 0.4, 'sine', 0.06, 0); t(831, 0.4, 'sine', 0.045, 0, 0.1); break;
      // 손님이 목표 빛을 채움: 맑은 종 두 번
      case 'met': t(1319, 0.3, 'sine', 0.07); t(1760, 0.36, 'sine', 0.06, 0, 0.09); break;
      // 새 손님: 문 위 작은 방울
      case 'guest': [1976, 1661, 1976].forEach(function (f, i) { t(f, 0.12, 'sine', 0.035, 0, 0.05 + i * 0.07); }); k(0.1, 4000, 2, 0.03); break;
      case 'win':
        [587, 740, 880, 1109].forEach(function (f, i) { t(f, 0.2, 'triangle', 0.06, 0, i * 0.09); });
        break;
      case 'lose':
        [392, 311, 233].forEach(function (f, i) { t(f, 0.3, 'sawtooth', 0.045, f * 0.9, i * 0.16); });
        break;
      case 'click': t(700, 0.03, 'square', 0.025); break;
      // 덮침: 숨 들이켜는 잡음 + 낮은 불협 찌름 두 겹 + 날카로운 윗음(짧게, 비명 소리는 쓰지 않음)
      case 'scare':
        k(0.42, 1400, 0.35, 0.34);
        t(196, 0.55, 'sawtooth', 0.13, 98);
        t(208, 0.55, 'sawtooth', 0.11, 92);
        t(1245, 0.28, 'square', 0.035, 830, 0.02);
        t(55, 0.7, 'sine', 0.22, 40);
        break;
      // 정전: 촛불 꺼지는 바람 + 낮게 깔리는 울림
      case 'dark':
        k(0.35, 520, 0.6, 0.2);
        t(52, 1.1, 'sine', 0.16, 46, 0.05);
        break;
      // 불이 들어옴: 짧은 불협 찌름
      case 'jolt':
        t(233, 0.26, 'sawtooth', 0.1, 117);
        t(247, 0.26, 'sawtooth', 0.08, 110);
        k(0.12, 1500, 1, 0.2);
        break;
      // 문 두드림 세 번(나무 문)
      case 'knock3':
        [0, 0.2, 0.4].forEach(function (d) { k(0.07, 240, 2.5, 0.55, d); t(92, 0.06, 'sine', 0.22, 60, d); });
        break;
      // 귓가 속삭임(속삭이는 밤·제4의 벽 연출)
      case 'whisper': Au.whisper(arg || 5, 0.06); break;
      // 손님이 거짓말을 들킴: 낮게 킥킥(짧은 음 세 번)
      // 멈추기 글자 장난: 음악이 끊기는 딸깍 + 괴물 목소리 '계속해'
      case 'monster':
        if (!ready()) break;
        k(0.025, 2600, 0.8, 0.16);
        Au.monster(Au.ctx, Au.sfxBus, Au.ctx.currentTime + 0.03);
        break;
      // 제목 화면: 성냥 긋기, 로고 울림, 눈 뜸(낮은 울림), 촛불 꺼짐(훅), 다시 켬(바람)
      case 'strike': k(0.05, 3400, 1.2, 0.12); k(0.16, 1700, 0.8, 0.05, 0.04); t(880, 0.05, 'triangle', 0.02, 0, 0.05); break;
      case 'bong': t(98, 1.6, 'sine', 0.08, 96); t(196, 1.1, 'sine', 0.03, 194); t(147, 1.3, 'triangle', 0.015, 145, 0.05); break;
      case 'eyes': t(55, 1.4, 'sine', 0.09, 49); t(110, 0.9, 'triangle', 0.025, 98, 0.1); k(0.4, 300, 2, 0.03, 0.1); break;
      case 'snuff': k(0.12, 620, 0.7, 0.08); t(180, 0.12, 'sine', 0.03, 120); break;
      case 'relight': k(0.35, 900, 0.5, 0.1); k(0.25, 2400, 0.6, 0.05, 0.08); t(220, 0.3, 'sine', 0.04, 440); break;
      case 'giggle': [0, 0.09, 0.18].forEach(function (d, i) { t(420 - i * 30, 0.06, 'triangle', 0.035, 360 - i * 30, d); }); break;
      // 밤의 사건 시작: 까마귀 울음 두 번 / 속삭임 / 바람 소리
      case 'event':
        if (arg === 'whisper' || arg === 'veil' || arg === 'prophecy') {
          Au.whisper(6, 0.05, 0.1);
          t(98, 1, 'sine', 0.08, 82);
        } else if (arg === 'crow') {
          [0.15, 0.45].forEach(function (d) { t(760, 0.2, 'sawtooth', 0.05, 470, d); k(0.14, 1700, 1.3, 0.07, d); });
          t(110, 0.9, 'sine', 0.1, 98);
        } else {
          k(0.9, 520, 0.35, 0.16);
          k(0.7, 950, 0.5, 0.08, 0.3);
          t(98, 1, 'sine', 0.09, 88);
        }
        break;
      // 밤 끝 계산식 조각: 나무 두드림 + 짧은 음(조각마다 한 음씩 위로). 9: '= 점수' 확정음
      case 'tally':
        if (arg === 9) { t(1047, 0.18, 'triangle', 0.06); t(1568, 0.22, 'triangle', 0.04, 0, 0.05); k(0.04, 2600, 1.2, 0.08); }
        else { t([784, 880][arg || 0] || 880, 0.07, 'triangle', 0.05); k(0.03, 2000, 1.4, 0.1); }
        break;
    }
  };
})(globalThis.A22);
