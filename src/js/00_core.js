// 공통: 이름 공간, 팔레트, 시드 난수, 날짜(한국 시간)
(function (G) {
  'use strict';
  const A = G.A22 = G.A22 || {};

  A.VERSION = 'v1.2';
  A.W = 320;
  A.H = 180;
  // 등록 후 게임 페이지 주소(game.saaskr.com/games/... 전체 주소)를 넣으면 결과 공유문 끝에 붙음. 빌드 검사가 허용하는 외부 주소
  A.GAME_URL = '';
  // 제목 화면 GitHub 링크. 빌드 검사가 허용하는 외부 주소
  A.REPO_URL = 'https://github.com/BudongJW/arcanum-xxii';

  // arcanum22 팔레트 22색. 이 밖의 색은 빌드 검사에서 막힘
  A.PAL = {
    void: '#0a060e', ink: '#180e1e', deep: '#2a1830', line: '#442646',
    plum: '#6a3a5e', mauve: '#965876', blood: '#4a0c14', wine: '#8a1620',
    red: '#d42e2a', flame: '#e47028', gold: '#f4ba48', cream: '#fcecba',
    stone: '#6a5e56', ash: '#aa9e8a', bone: '#e6decc', night: '#283848',
    slate: '#4e6c7a', mist: '#9cc6c2', dusk: '#4e4856', rust: '#825422',
    moss: '#465430', lichen: '#8c9c4e'
  };

  // 문자열 → 32비트 시드
  A.hashSeed = function (str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  };

  // 시드 난수(mulberry32), 0 이상 1 미만
  A.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  A.shuffle = function (arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  const DAY = 86400000;
  const KST = 9 * 3600000;

  // 한국 시간 기준 날짜 문자열(YYYY-MM-DD)
  A.kstDate = function (now) {
    const t = Number(now === undefined ? Date.now() : now) + KST; // Date·밀리초 모두 받음
    return new Date(t).toISOString().slice(0, 10);
  };

  A.msToNextKstDay = function (now) {
    const t = Number(now === undefined ? Date.now() : now) + KST; // Date·밀리초 모두 받음
    return DAY - (t % DAY);
  };

  // 날짜 문자열(YYYY-MM-DD) → 일 번호(연속 기록 계산용)
  A.dayNo = function (date) { return Math.round(Date.parse(date + 'T00:00:00Z') / DAY); };

  // 오늘의 손님 회차: DAILY_EPOCH가 1회. 공유문 첫 줄 "오늘의 손님 #N"(친구끼리 같은 회차인지 비교)
  A.DAILY_EPOCH = '2026-12-01';
  A.dailyNo = function (date) { return A.dayNo(date) - A.dayNo(A.DAILY_EPOCH) + 1; };
  A.dailyLabel = function (date) { return '오늘의 손님 #' + A.dailyNo(date); };
  // 어제의 손님(연습 메뉴): 어제 날짜의 오늘의 손님과 같은 카드 순서. 기록·연속에는 반영하지 않음
  A.prevDate = function (date) { return new Date(Date.parse(date + 'T00:00:00Z') - DAY).toISOString().slice(0, 10); };
  A.yesterdayLabel = function (today) { return '어제의 손님 #' + A.dailyNo(A.prevDate(today)); };

  A.clock = function (ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
  };
})(globalThis);
