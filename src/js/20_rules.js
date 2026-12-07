// 규칙 엔진: 문제 생성, 판정, 진행, 남은 경우의 수, 단서 공개, 공유문
// 화면·저장소에 의존하지 않음(단위 시험 대상)
(function (A) {
  'use strict';

  A.DEFAULTS = { cand: 8, candles: 6, omenMax: 5, clueStart: 2 };
  A.LIMITS = { cand: [6, 12], candles: [3, 10], omenMax: [2, 8], clueStart: [0, 6] };

  A.clampParams = function (p) {
    const out = {};
    Object.keys(A.DEFAULTS).forEach(function (k) {
      const raw = p ? p[k] : undefined;
      const v = raw === null || raw === undefined || raw === '' ? NaN : Math.round(Number(raw));
      const lim = A.LIMITS[k];
      out[k] = Number.isFinite(v) ? Math.min(lim[1], Math.max(lim[0], v)) : A.DEFAULTS[k];
    });
    return out;
  };

  // 같은 seedStr·같은 후보 수면 항상 같은 문제
  A.makePuzzle = function (seedStr, p) {
    const rnd = A.rng(A.hashSeed(seedStr));
    const deck = A.shuffle(A.CARDS.map(function (c) { return c.id; }), rnd);
    const cand = deck.slice(0, p.cand).sort(function (a, b) { return a - b; });
    const answer = A.shuffle(cand, rnd).slice(0, 3);
    const guest = Math.floor(rnd() * A.GUESTS.length);
    const clueOrder = A.shuffle([0, 1, 2], rnd);
    return { seedStr: seedStr, cand: cand, answer: answer, guest: guest, clueOrder: clueOrder };
  };

  // 판정 기호: G 맞는 자리, S 다른 자리, N 무관, U 정답 번호가 더 높음, D 더 낮음
  A.judge = function (pl, answer) {
    return pl.map(function (s, i) {
      if (s.id === answer[i]) return 'G';
      if (s.rev) return answer[i] > s.id ? 'U' : 'D';
      return answer.indexOf(s.id) >= 0 ? 'S' : 'N';
    });
  };

  A.newRound = function (puzzle, p) {
    return { puzzle: puzzle, p: p, history: [], candlesLeft: p.candles, omen: 0, status: 'play' };
  };

  A.validPlacement = function (st, pl) {
    if (!Array.isArray(pl) || pl.length !== 3) return false;
    const seen = {};
    for (let i = 0; i < 3; i++) {
      const s = pl[i];
      if (!s || st.puzzle.cand.indexOf(s.id) < 0 || seen[s.id]) return false;
      seen[s.id] = true;
    }
    return true;
  };

  // 촛불 1개 소모, 판정, 흉조 누적, 종료 판정. 입력 상태는 바꾸지 않음
  A.applyReading = function (st, pl) {
    if (st.status !== 'play') throw new Error('끝난 리딩');
    if (!A.validPlacement(st, pl)) throw new Error('잘못된 배치');
    const clean = pl.map(function (s) { return { id: s.id, rev: !!s.rev }; });
    const fb = A.judge(clean, st.puzzle.answer);
    // 역방향은 맞든 틀리든 흉조 1
    const omen = st.omen + clean.filter(function (s) { return s.rev; }).length;
    const candlesLeft = st.candlesLeft - 1;
    let status = 'play';
    if (fb.every(function (f) { return f === 'G'; })) status = 'win';
    else if (omen >= st.p.omenMax) status = 'lose-omen';
    else if (candlesLeft <= 0) status = 'lose-candle';
    return {
      puzzle: st.puzzle, p: st.p,
      history: st.history.concat([{ pl: clean, fb: fb }]),
      candlesLeft: candlesLeft, omen: omen, status: status
    };
  };

  function sameFb(a, b) { return a[0] === b[0] && a[1] === b[1] && a[2] === b[2]; }

  // 기록과 모순되지 않는 정답 후보(순서 있는 3장) 목록
  A.possible = function (cand, history) {
    const out = [];
    for (let i = 0; i < cand.length; i++) {
      for (let j = 0; j < cand.length; j++) {
        if (j === i) continue;
        for (let k = 0; k < cand.length; k++) {
          if (k === i || k === j) continue;
          const ans = [cand[i], cand[j], cand[k]];
          let ok = true;
          for (let h = 0; h < history.length && ok; h++) {
            ok = sameFb(A.judge(history[h].pl, ans), history[h].fb);
          }
          if (ok) out.push(ans);
        }
      }
    }
    return out;
  };

  A.remaining = function (cand, history) { return A.possible(cand, history).length; };

  // 공개된 대사 단서 수: clueStart번째 촛불부터 1줄씩, 최대 3줄. 0이면 끔
  A.cluesShown = function (st) {
    const start = st.p.clueStart;
    if (!start) return 0;
    return Math.max(0, Math.min(3, st.history.length - start + 1));
  };

  A.clueLines = function (st) {
    const n = A.cluesShown(st);
    const out = [];
    for (let k = 0; k < n; k++) {
      const slot = st.puzzle.clueOrder[k];
      out.push({ slot: slot, text: A.card(st.puzzle.answer[slot]).lines[slot] });
    }
    return out;
  };

  // 카드별로 지금까지 드러난 정보: G 어느 자리에서 맞음, S 사연에 있음, N 사연에 없음
  A.knowledge = function (history) {
    const k = {};
    history.forEach(function (h) {
      h.pl.forEach(function (s, i) {
        const f = h.fb[i];
        if (f === 'G') k[s.id] = 'G';
        else if (f === 'S' && k[s.id] !== 'G') k[s.id] = 'S';
        else if (f === 'N' && !k[s.id]) k[s.id] = 'N';
      });
    });
    return k;
  };

  // 다음 리딩에 미리 놓을 카드: 맞은 자리는 그대로 유지
  A.prefill = function (st) {
    const last = st.history[st.history.length - 1];
    if (!last) return [null, null, null];
    return last.fb.map(function (f, i) { return f === 'G' ? { id: last.pl[i].id, rev: false } : null; });
  };

  A.SYM = { G: '●', S: '◐', N: '○', U: '▲', D: '▼' };

  // 정답이 드러나지 않는 공유문
  A.shareText = function (st, label) {
    const res = st.status === 'win' ? A.T.shareWin : A.T.shareLose;
    const lines = [
      'ARCANUM XXII · ' + label,
      res + ' · ' + A.T.candle + ' ' + st.history.length + '/' + st.p.candles + ' · ' + A.T.omen + ' ' + st.omen
    ];
    st.history.forEach(function (h) {
      lines.push(h.fb.map(function (f) { return A.SYM[f]; }).join(''));
    });
    if (A.GAME_URL) lines.push(A.GAME_URL);
    return lines.join('\n');
  };
})(globalThis.A22);
