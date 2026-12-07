// 오늘의 손님 기록 요약: 받은 손님 수, 끝까지 버틴 수, 연속·최고 연속, 칭호 분포
// 판 기록(log)은 최근 300판만 남으므로 요약을 따로 누적(저장소 'stats'). 화면·저장소에 의존하지 않음
(function (A) {
  'use strict';

  A.STATS_V = 1;

  A.emptyStats = function () {
    const ranks = A.RANKS.map(function () { return 0; });
    return { v: A.STATS_V, played: 0, survived: 0, cur: 0, max: 0, last: null, lastRank: null, ranks: ranks };
  };

  // 하루 한 판 반영. 이미 반영한 날 또는 그 이전 날짜는 무시(같은 날 다시 하기·시계 어긋남)
  // 연속: 마지막으로 받은 날의 다음 날이면 +1, 하루라도 건너뛰면 1부터
  A.addDaily = function (st, date, score, outcome) {
    const s = JSON.parse(JSON.stringify(st && st.v === A.STATS_V ? st : A.emptyStats()));
    while (s.ranks.length < A.RANKS.length) s.ranks.push(0);
    const d = A.dayNo(date);
    if (s.last && d <= A.dayNo(s.last)) return s;
    s.cur = s.last && d - A.dayNo(s.last) === 1 ? s.cur + 1 : 1;
    s.max = Math.max(s.max, s.cur);
    s.last = date;
    s.played += 1;
    if (outcome === 'survived') s.survived += 1;
    s.lastRank = A.rankIndex(score);
    s.ranks[s.lastRank] += 1;
    return s;
  };

  // 지금 이어지는 연속: 마지막으로 받은 날이 오늘·어제면 유지, 그보다 전이면 끊김(0)
  A.streakNow = function (st, today) {
    if (!st || !st.last) return 0;
    return A.dayNo(today) - A.dayNo(st.last) <= 1 ? st.cur : 0;
  };

  // 'stats'가 없던 판(v0.6 이전)에서 판 기록으로 처음 한 번 만듦
  A.statsFromLog = function (log) {
    const daily = (log || []).filter(function (r) { return r && r.mode === 'daily' && typeof r.date === 'string'; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    return daily.reduce(function (s, r) { return A.addDaily(s, r.date, r.score, r.outcome); }, A.emptyStats());
  };
})(globalThis.A22);
