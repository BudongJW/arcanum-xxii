// 제4의 벽 연출: 손님이 화면 밖의 당신(시계·기록·손버릇)을 아는 척. 무엇을 말할지 고르는 규칙만 둠(연출은 60_main.js)
// 원칙: 규칙·점수에는 영향 없음. 이 기기 안의 시계·저장 기록만 읽고 밖으로 보내지 않음
// 초등학생 기준: 겁주거나 실제 사람·가족을 위협하는 말, 가짜 오류·저장 삭제 흉내는 쓰지 않음
(function (A) {
  'use strict';

  // 시각 말: '새벽 1시 5분', '밤 11시 정각'(0시는 밤 12시)
  A.timeWords = function (d) {
    const h = d.getHours();
    const m = d.getMinutes();
    const part = h === 0 ? '밤' : h < 5 ? '새벽' : h < 12 ? '오전' : h < 18 ? '오후' : h < 22 ? '저녁' : '밤';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return part + ' ' + h12 + '시 ' + (m ? m + '분' : '정각');
  };
  // 늦은 밤(22시 ~ 새벽 4시 59분): 걱정하는 말
  A.isLate = function (d) { const h = d.getHours(); return h >= 22 || h < 5; };
  A.clockLines = function (d) {
    const t = A.timeWords(d);
    return (A.isLate(d) ? A.META.late : A.META.day).map(function (s) { return s.replace('{t}', t); });
  };

  // 기억: 지난 판 기록으로 아는 척. quit: 직전 판을 중간에 그만둠
  // 차례: 그만둔 판 > 지난 판 XXII 역방향 > 홀수 번째 방문(3번 이상)이면 방문 횟수 > 지난 판 점수
  A.memoryLines = function (log, quit) {
    if (quit) return A.META.quit.slice();
    const runs = (log || []).filter(function (r) { return r && r.mode !== 'tutorial' && typeof r.score === 'number'; });
    if (!runs.length) return null;
    const last = runs[runs.length - 1];
    if (last.xxii === 'rev') return A.META.xxii.slice();
    const visit = runs.length + 1;
    if (visit >= 3 && visit % 2 === 1) return A.META.visits.map(function (s) { return s.replace('{n}', visit); });
    return A.META.last.map(function (s) { return s.replace('{s}', last.score); });
  };

  // 마지막 손님(두건 쓴 손님): 수련한 점술가면 직업·레벨로 부름
  A.finalLines = function (prog) {
    if (!prog || !prog.skills || !prog.skills.length) return null;
    const who = A.jobOf(prog.skills) + ' Lv.' + A.levelOf(prog.xp).lv;
    return A.META.final.map(function (s) { return s.replace('{job}', who); });
  };

  // 이번 판 장난 자리(씨앗으로, 같은 판이면 같은 밤). 둘째 밤 ~ 마지막 전 밤
  // mute: 소리 끄기 장난(판의 절반), glitch: 멈추기 글자 장난(판의 60%, 그 밤 이후 처음 위험해질 때). 없으면 -1
  // 드문 사건(v1.4, 두근두근 문예부 무작위·희귀 사건 참고). 앞 장난 뒤에 이어 뽑아 앞 장난 자리는 그대로
  // cursor: 그 밤 동안 마우스 커서가 손님 얼굴(판의 1/3), garble: 그 밤 첫 대사가 뒤섞였다가 제자리로(판의 1/4)
  // peek: 처음 일시 정지 창을 열 때 제목이 붉은 '어디 가세요?'(판의 1/5), skip: 마지막 밤 음악 한 토막이 걸려 반복(판의 절반)
  A.metaPlan = function (seedStr, nights) {
    const rnd = A.rng(A.hashSeed(seedStr + ':meta'));
    const span = Math.max(1, nights - 2);
    const mute = rnd() < 0.5 ? 1 + Math.floor(rnd() * span) : -1;
    const glitch = rnd() < 0.6 ? 1 + Math.floor(rnd() * span) : -1;
    const cursor = rnd() < 1 / 3 ? 1 + Math.floor(rnd() * span) : -1;
    const garble = rnd() < 0.25 ? 1 + Math.floor(rnd() * span) : -1;
    const peek = rnd() < 0.2;
    const skip = rnd() < 0.5;
    return { mute: mute, glitch: glitch, cursor: cursor, garble: garble, peek: peek, skip: skip };
  };

  // 연출 시간
  A.META_MS = { gap: 2400, quiet: 2200, drop: 20000, mute: 2600, glitch: 1400, peer: 1400, nudge: 5200, away: 2500, leave: 1500, titleIdle: 25000, hush: 600, back: 1400, peek: 900, skip: 1800 };
  // 글자 장난 괴물 목소리 '계-속-해' 음절 자리(ms, 글자 장난 시작 기준). 버튼 꿈틀거림도 이 자리에서 커짐
  // hush: 목소리가 끝난 뒤 정적, back: 배경음악이 돌아오는 시간
  A.MONSTER_SYL = [[0, 300], [340, 660], [740, 1350]];

  // 음악 튐: 음악 seg초 한 토막을 loops번 반복한 뒤 그만큼 건너뛰어 이어짐(META_MS.skip: 마지막 밤 손님이 들어온 뒤)
  A.SKIP = { seg: 0.28, loops: 4 };

  // 깨진 대사: 줄마다 글자(띄어쓰기 제외)를 뒤섞어 찍다가, 다 찍고 hold 뒤 앞에서부터 step마다 한 글자씩 제자리로
  // flip마다 다시 섞음. 한글 일부는 깨진 글자로 바꿈. 같은 줄 안에서만 섞고 한글은 한글로만 바꿔 줄 폭이 그대로
  // 글꼴은 소스에 나온 글자만 담으므로 대사 자신의 글자와 GARBLE_CH만 씀. 제자리로 다 돌아오면 null
  A.GARBLE_CH = '뷁쀍꿿뛣퉯';
  A.GARBLE_MS = { hold: 700, step: 45, flip: 90 };
  A.garbleEnd = function (lines, typeMs) {
    const n = lines.reduce(function (k, l) { return k + Array.from(l).length; }, 0);
    return n * typeMs + A.GARBLE_MS.hold + n * A.GARBLE_MS.step;
  };
  A.garbleLines = function (lines, t, typeMs) {
    const G = A.GARBLE_MS;
    const total = lines.reduce(function (k, l) { return k + Array.from(l).length; }, 0);
    const fixed = Math.max(0, Math.floor((t - total * typeMs - G.hold) / G.step));
    if (fixed >= total) return null;
    const rnd = A.rng(A.hashSeed(lines.join('|') + ':' + Math.floor(Math.max(0, t) / G.flip)));
    let base = 0;
    return lines.map(function (line) {
      const ch = Array.from(line);
      const idx = [];
      ch.forEach(function (c, i) { if (base + i >= fixed && c !== ' ') idx.push(i); });
      const pool = idx.map(function (i) { return ch[i]; });
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = pool[i]; pool[i] = pool[j]; pool[j] = x; }
      const bad = ch.map(function () { return false; });
      idx.forEach(function (i, k) {
        const c = pool[k];
        ch[i] = /[가-힣]/.test(c) && rnd() < 0.2 ? A.GARBLE_CH[Math.floor(rnd() * A.GARBLE_CH.length)] : c;
        bad[i] = true;
      });
      base += ch.length;
      return { chars: ch, bad: bad };
    });
  };

  // ---------- 제목 화면 촛불(v1.3) ----------
  // dark: 첫 어둠, step: 촛불 하나씩 켜는 간격, logo: 로고 깜박임, fade: 어둠 걷힘, eyes: 눈 뜬 뒤 마무리
  // snuff: 대기 때 촛불 하나씩 꺼지는 간격, settle: 다 꺼진 뒤 눈이 붉어지기까지, relight: 다시 켤 때 어둠 걷힘
  // ghostWait·ghostStep·ghostLabel: 드문 제목 화면(어둠 속 대기, 촛불 간격, 메뉴 글자 하나씩 돌아오는 간격)
  A.TITLE_MS = { dark: 600, step: 300, logo: 300, fade: 450, eyes: 300, snuff: 650, settle: 900, relight: 260, ghostWait: 1800, ghostStep: 500, ghostLabel: 900 };

  // 지난 판(튜토리얼 제외)에 남은 촛불 → 제목 화면에 켜 둘 촛불 수. 기록 없으면 모두
  A.titleLitCount = function (log, total) {
    const runs = (log || []).filter(function (r) { return r && r.mode !== 'tutorial' && typeof r.candles === 'number'; });
    if (!runs.length) return total;
    const last = runs[runs.length - 1];
    const max = last.p && last.p.candles ? last.p.candles : 3;
    return Math.max(0, Math.min(total, Math.round(total * last.candles / max)));
  };

  // 촛불 순위: 손님(화면 가운데)에 가까운 촛불부터 켜 둠. tips: [[x, y], ...]
  A.titleCandleRank = function (tips) {
    return tips.map(function (t, i) { return { i: i, d: Math.hypot(t[0] - 160, t[1] - 90) }; })
      .sort(function (a, b) { return a.d - b.d || a.i - b.i; }).map(function (q) { return q.i; });
  };

  // 오프닝(불러온 뒤 첫 제목 화면). keep: 켜 둘 촛불(가까운 순). 바깥 촛불부터 하나씩 → 로고 깜박임 → 어둠 걷힘(모두 켤 때) → 눈 뜸
  // on[i]: 켜진 뒤 지난 시간(ms). 꺼진 촛불은 없음
  A.titleOpening = function (t, keep, all) {
    const M = A.TITLE_MS;
    const order = keep.slice().reverse();
    const on = {};
    order.forEach(function (i, j) { const t1 = M.dark + j * M.step; if (t >= t1) on[i] = t - t1; });
    const tLogo = M.dark + Math.max(1, order.length) * M.step + 100;
    const lt = t - tLogo;
    const logo = lt >= 0 && !(lt >= 60 && lt < 160) && !(lt >= 200 && lt < 240);
    const tFade = tLogo + M.logo;
    const fade = all && t >= tFade ? Math.min(1, (t - tFade) / M.fade) : 0;
    const tEyes = tFade + (all ? M.fade : 0);
    return { on: on, lit: Object.keys(on).length, logo: logo, logoT: tLogo, menu: t >= tFade, fade: fade, eyes: t >= tEyes, eyesT: tEyes, done: t >= tEyes + M.eyes };
  };

  // 대기 연출: 입력 없이 오래 있으면 바깥 촛불부터 하나씩 꺼짐. 다 꺼지고 잠시 뒤 어둠 속 눈만 남음
  A.titleSnuff = function (t, keep) {
    const order = keep.slice().reverse();
    const lit = {};
    let out = 0;
    order.forEach(function (i, j) { lit[i] = t < j * A.TITLE_MS.snuff; if (!lit[i]) out += 1; });
    return { lit: lit, out: out, dark: t >= order.length * A.TITLE_MS.snuff + A.TITLE_MS.settle };
  };

  // 드문 제목 화면(두근두근 문예부 '유령 메뉴' 1/64 참고): 판을 한 번이라도 끝낸 뒤, 불러올 때 1/64, 이 기기에서 한 번
  A.GHOST_CHANCE = 1 / 64;
  A.ghostRoll = function (log, seen, r) {
    const runs = (log || []).filter(function (q) { return q && q.mode !== 'tutorial' && typeof q.score === 'number'; });
    return !seen && runs.length > 0 && r < A.GHOST_CHANCE;
  };
  A.ghostEnd = function (keepN) { const M = A.TITLE_MS; return M.ghostWait + Math.max(keepN * M.ghostStep, 4 * M.ghostLabel) + M.fade; };
})(globalThis.A22);
