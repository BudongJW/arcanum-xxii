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
  A.metaPlan = function (seedStr, nights) {
    const rnd = A.rng(A.hashSeed(seedStr + ':meta'));
    const span = Math.max(1, nights - 2);
    const mute = rnd() < 0.5 ? 1 + Math.floor(rnd() * span) : -1;
    const glitch = rnd() < 0.6 ? 1 + Math.floor(rnd() * span) : -1;
    return { mute: mute, glitch: glitch };
  };

  // 연출 시간
  A.META_MS = { gap: 2400, quiet: 2200, drop: 20000, mute: 2600, glitch: 650, peer: 1400, nudge: 5200, away: 2500, leave: 1500, titleIdle: 25000 };
})(globalThis.A22);
