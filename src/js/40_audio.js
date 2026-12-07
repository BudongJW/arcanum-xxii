// 소리 장치·효과음: Web Audio 발진기로 직접 합성(외부 음원 없음)
// 연결: 효과음 버스·음악 버스 → 주 음량(켬/끔) → 저역 차단 → 압축기(찢어짐 방지) → 출력
(function (A) {
  'use strict';
  const Au = A.Audio = { ctx: null, on: true, out: null, sfxBus: null, musicBus: null, unlockHooks: [] };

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
    music.gain.value = 0.5; // 배경음악 평균 약 -18dBFS: 버튼·반응 효과음이 묻히지 않게
    music.connect(out);
    return { out: out, sfx: sfx, music: music };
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

  Au.sfx = function (name) {
    const t = Au.tone;
    switch (name) {
      // 버튼 누름: 낮은 "톡" + 나무 두드림. 누름이 귀로도 확인되게 짧고 또렷하게
      case 'press': t(190, 0.08, 'sine', 0.16, 95); Au.knock(0.035, 1900, 1.4, 0.18); t(1320, 0.025, 'triangle', 0.03); break;
      // 비활성 버튼: 낮게 두 번 막힘
      case 'deny': t(140, 0.05, 'square', 0.04, 120); t(120, 0.06, 'square', 0.04, 100, 0.07); break;
      case 'place': t(880, 0.04, 'square', 0.03); Au.knock(0.03, 2600, 1, 0.08); break;
      case 'reverse': t(660, 0.08, 'square', 0.04, 330); Au.knock(0.05, 1400, 0.8, 0.07); break;
      case 'remove': t(330, 0.05, 'square', 0.03, 220); break;
      case 'G': t(660, 0.14, 'triangle', 0.09, 990); break;
      case 'S': t(520, 0.12, 'triangle', 0.07, 560); break;
      case 'N': t(150, 0.09, 'square', 0.035, 120); break;
      case 'U': t(440, 0.12, 'sine', 0.08, 620); break;
      case 'D': t(440, 0.12, 'sine', 0.08, 300); break;
      case 'omen': t(90, 0.35, 'sawtooth', 0.06, 60); t(93, 0.35, 'sawtooth', 0.05, 58); break;
      case 'light': t(1200, 0.06, 'triangle', 0.04, 1500); Au.knock(0.12, 5200, 0.7, 0.05); break;
      case 'win':
        [587, 740, 880, 1109].forEach(function (f, i) { t(f, 0.2, 'triangle', 0.06, 0, i * 0.09); });
        break;
      case 'lose':
        [392, 311, 233].forEach(function (f, i) { t(f, 0.3, 'sawtooth', 0.045, f * 0.9, i * 0.16); });
        break;
      case 'click': t(700, 0.03, 'square', 0.025); break;
    }
  };
})(globalThis.A22);
