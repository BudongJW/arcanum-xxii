// 카드·손님·문구 데이터
(function (A) {
  'use strict';

  // 대아르카나 22장 + XXII 카드(덱에 없어야 할 스물세 번째 카드, 마지막 밤에만 섞임)
  // k: 정방향 효과 종류, v: 빛. fx: 카드가 나올 때 보여 줄 한 줄 설명
  A.CARDS = [
    { id: 0, name: '바보', short: '바보', k: 'fool', v: 1, fx: '빛 +1, 다음 카드는 반드시 정방향' },
    { id: 1, name: '마법사', short: '마법사', k: 'L', v: 2, fx: '빛 +2' },
    { id: 2, name: '여사제', short: '여사제', k: 'peek', v: 1, fx: '빛 +1, 다음 카드 방향을 엿봄' },
    { id: 3, name: '여황제', short: '여황제', k: 'L', v: 3, fx: '빛 +3' },
    { id: 4, name: '황제', short: '황제', k: 'L', v: 2, fx: '빛 +2' },
    { id: 5, name: '교황', short: '교황', k: 'L', v: 2, fx: '빛 +2' },
    { id: 6, name: '연인', short: '연인', k: 'L', v: 2, fx: '빛 +2' },
    { id: 7, name: '전차', short: '전차', k: 'L', v: 3, fx: '빛 +3' },
    { id: 8, name: '힘', short: '힘', k: 'L', v: 2, fx: '빛 +2' },
    { id: 9, name: '은둔자', short: '은둔자', k: 'hermit', v: 1, fx: '빛 +1, 마지막 흉조 하나를 지움' },
    { id: 10, name: '운명의 수레바퀴', short: '수레바퀴', k: 'wheel', v: 0, fx: '반반 확률로 빛 +4 또는 흉조 하나' },
    { id: 11, name: '정의', short: '정의', k: 'L', v: 2, fx: '빛 +2' },
    { id: 12, name: '매달린 사람', short: '매달림', k: 'L', v: 1, fx: '빛 +1' },
    { id: 13, name: '죽음', short: '죽음', k: 'death', v: 0, fx: '탁자 위 빛과 흉조를 모두 지움' },
    { id: 14, name: '절제', short: '절제', k: 'L', v: 2, fx: '빛 +2' },
    { id: 15, name: '악마', short: '악마', k: 'devil', v: 5, fx: '빛 +5, 대신 흉조 하나' },
    { id: 16, name: '탑', short: '탑', k: 'tower', v: 0, fx: '가장 큰 빛 카드 하나가 무너짐' },
    { id: 17, name: '별', short: '별', k: 'L', v: 3, fx: '빛 +3' },
    { id: 18, name: '달', short: '달', k: 'moon', v: 0, fx: '뒷면으로 놓임. 멈출 때 빛 +4 또는 흉조 하나' },
    { id: 19, name: '태양', short: '태양', k: 'L', v: 3, fx: '빛 +3' },
    { id: 20, name: '심판', short: '심판', k: 'judge', v: 0, fx: '이번 밤 빛을 두 배로 셈' },
    { id: 21, name: '세계', short: '세계', k: 'world', v: 3, fx: '빛 +3, 손님이 바로 만족함' },
    { id: 22, name: 'XXII 카드', short: 'XXII', k: 'xxii', v: 0, fx: '정방향이면 빛 두 배로 끝, 역방향이면 모든 촛불이 꺼짐' }
  ];

  A.card = function (id) { return A.CARDS[id] || null; };

  // 흉조 그림(카드마다 하나씩 정해짐). 같은 그림이 두 번 켜지면 그 밤 실패. 유혈·공포 수위 낮은 미신 소재
  A.OMENS = [
    { name: '까마귀', icon: 'omen_crow' },
    { name: '깨진 거울', icon: 'omen_mirror' },
    { name: '검은 고양이', icon: 'omen_cat' }
  ];

  // 1~6번째 밤 손님(판마다 순서 섞음), 마지막 밤은 두건 쓴 손님 고정
  A.GUESTS = [
    { name: '긴 머리 여자', ask: '우리 딸, 아직 거기 있나요?' },
    { name: '젖은 교복 학생', ask: '제 이름, 아직 출석부에 있어요?' },
    { name: '우산 든 노인', ask: '비가 그치면 집에 갈 수 있을까요?' },
    { name: '얼굴 없는 배달원', ask: '이 주소, 원래 있던 곳 맞죠?' },
    { name: '맨발의 신부', ask: '식장에 그 사람이 올까요?' },
    { name: '번호표 든 남자', ask: '제 차례는 언제 오나요?' }
  ];
  A.FINAL_GUEST = { name: '두건 쓴 손님', ask: 'XXII 카드를 보여 주세요.' };
  A.TUTOR_GUEST = { name: '첫 손님', ask: '빛 4만 채워 주면 돌아갈게요.' };

  // 손님 반응(상황별). 카드 효과 설명은 아래 설명 줄에 따로 표시
  A.SAY = {
    rev1: '그 카드, 거꾸로 누웠네요.',
    rev2: '조금만 더 가까이 가도 될까요?',
    met: '됐어요. 이제 멈추셔도 돼요.',
    push: '더 보여 주시게요?',
    win: '고마워요. 이제 갈게요.',
    bust: '이제 여긴 제 자리예요.',
    death: '방금, 다 지워졌죠?',
    xxiiUp: '그래요. 그게 제 패예요.',
    xxiiRev: '모든 불을 꺼 주세요.',
    // 밤의 사건 안내를 닫은 뒤, 정전 뒤, 위험할 때 오래 머뭇거리면(문 두드림)
    crow: '까마귀 소리, 들리세요?',
    flicker: '촛불이 자꾸 흔들려요.',
    dark: '방금, 보셨어요?',
    knock: '아직 멀었나요?',
    whisper: '쉿, 제가 알려 드릴게요.',
    veil: '얼마나 원하는지는 비밀이에요.',
    prophecy: '{k}장째에 멈추시겠죠.',
    lie: '제가 거짓말했나요?',
    metVeil: '이 정도면… 될까요?',
    short: '저는 빛 {d}만큼 원했어요.',
    foretold: '거봐요, 다 보였어요.',
    tempt: '지금 멈추실 거죠?'
  };

  // 화면 밖의 당신에게 하는 말(제4의 벽). 규칙에는 영향 없음. 이 기기 안의 시계·기록만 씀(밖으로 보내지 않음)
  // 한 줄 = 손님 말풍선 한 번. 배열이면 차례로 이어서 말함
  A.META = {
    back: ['어디 다녀오셨어요?', '아무것도 안 만졌어요.'],
    leave: ['어디 가세요?'],
    resize: ['더 가까이 오셨네요.'],
    mute: ['소리를 꺼도 들리죠?'],
    glitch: ['농담이에요. 멈춰도 돼요.'],
    quit: ['아까는 왜 그냥 가셨어요?', '계속 기다렸어요.'],
    xxii: ['그 패, 또 보러 오셨어요?'],
    visits: ['벌써 {n}번째 오셨네요.', '다 세고 있어요.'],
    last: ['지난번엔 {s}점이었죠?', '저는 다 기억해요.'],
    late: ['벌써 {t}이네요.', '이 판만 하고 자요.'],
    day: ['지금 {t}이죠?', '여긴 늘 밤이에요.'],
    final: ['{job}님, 기다렸어요.'],
    away: '…돌아오세요'
  };

  A.T = {
    title: 'ARCANUM XXII',
    daily: '오늘의 손님',
    yesterday: '어제의 손님',
    practice: '연습하기',
    learn: '튜토리얼',
    github: 'GitHub',
    done: '완료',
    nextGuest: '다음 손님까지',
    candle: '촛불',
    omen: '흉조',
    second: '두 번째',
    cleared: '지움',
    light: '빛',
    night: '밤',
    score: '점수',
    draw: '한 장 뒤집기',
    stop: '멈추기',
    nextNight: '다음 손님',
    toResult: '결과 보기',
    startReal: '게임 시작',
    toTitle: '처음으로',
    reversed: '역방향',
    upright: '정방향',
    next: '다음',
    hidden: '?',
    cards: '장',
    pts: '점',
    hintNeed: '빛 {n} 더 필요 · 카드를 뒤집으세요',
    hintReady: '멈추면 {s}점 · 더 뒤집으면 빛 1마다 +{k}점',
    hintReadyMoon: '멈추면 달 공개 · 더 뒤집으면 빛 1마다 +{k}점',
    hintDanger: '흉조 {n}개 · 같은 그림이 또 나오면 촛불이 꺼짐',
    hintWait: '카드를 뒤집는 중',
    // 밤의 사건이 있는 밤의 안내 줄
    hintNeed2x: '빛 {n} 더 필요 · 실패하면 0점',
    hintReady2x: '멈추면 {s}점 · 실패하면 0점',
    capIdle: '같은 흉조가 두 번 나오면 촛불 하나가 꺼집니다',
    capFinal: '마지막 밤 · XXII가 섞임 · 정방향은 빛 두 배, 역방향은 촛불 전부 꺼짐',
    rule1: '정방향은 빛, 역방향은 흉조',
    rule2: '같은 흉조 두 번이면 촛불이 꺼짐',
    rule3: '목표 빛을 채우면 멈추거나 더 뒤집기',
    winNight: '손님이 만족했습니다',
    bustNight: '같은 흉조가 겹쳤습니다',
    bustXXII: 'XXII가 거꾸로 나왔습니다',
    bustEmpty: '카드가 바닥났습니다',
    candleOut: '촛불 하나가 꺼집니다',
    allOut: '모든 촛불이 꺼집니다',
    survived: '일곱 밤을 버텼습니다',
    fell: '촛불이 모두 꺼졌습니다',
    swallowed: 'XXII에 삼켜졌습니다',
    drawn: '뒤집은 카드',
    bonus: '남은 촛불',
    xxiiLine: 'XXII 카드',
    copy: '결과 복사',
    home: '처음으로',
    copied: '결과를 복사했습니다',
    practiceLabel: '연습 #',
    practiceName: '연습',
    tutorialLabel: '튜토리얼',
    tutorSkip: '건너뛰기',
    tutorNext: '눌러서 계속 ▼',
    // 밤 끝 계산식: 목표 빛 4 + 초과 빛 3×2 = 10 / 목표 빛 4의 절반 = 2
    want: '목표 빛',
    over: '초과 빛',
    half: '의 절반',
    // 기록 화면(오늘의 손님만 셈)
    stats: '기록',
    statsTitle: '오늘의 손님 기록',
    played: '받은 손님',
    survRate: '완주율',
    streak: '연속',
    maxStreak: '최고 연속',
    days: '일',
    rankDist: '칭호',
    statsEmpty: '오늘의 손님을 받으면 기록이 쌓입니다',
    back: '돌아가기',
    // 일시 정지 창(머리줄 메뉴 버튼·Esc·P)
    pauseTitle: '일시 정지',
    pausePeek: '어디 가세요?', // 일시 정지 창 침범(v1.4)
    resume: '계속하기',
    soundOn: '소리 켜기',
    soundOff: '소리 끄기',
    quit: '나가기',
    pauseDaily: '나가도 진행 상황은 저장됩니다',
    pausePractice: '나가면 이번 연습은 저장되지 않습니다',
    pauseTutorial: '튜토리얼은 처음 화면에서 다시 할 수 있습니다',
    pauseYesterday: '어제의 손님은 기록에 남지 않습니다',
    // 어제의 손님 결과 창: 어제 오늘의 손님을 받았으면 그때 점수
    ydayMine: '어제 내 점수',
    // 오늘의 카드(오늘의 손님을 마친 뒤 한 장 고르기). 문구는 재미로 보는 운세
    fortuneTitle: '오늘의 카드',
    fortunePick: '카드 한 장을 고르세요',
    fortuneNote: '재미로 보는 운세입니다',
    pauseKeys: 'Space 뒤집기 · S 멈추기 · Esc 계속',
    // 밤의 사건(밤 시작 안내 창: 이름, 효과, 분위기 한 줄)
    evCrow: '까마귀 우는 밤',
    evCrowFx: '까마귀 흉조가 켜진 채 시작 · 초과 빛 3배',
    evCrowMood: '창밖에서 까마귀가 울었습니다',
    evFlicker: '촛불이 흔들리는 밤',
    evFlickerFx: '성공하면 점수 2배 · 실패하면 0점',
    evFlickerMood: '바람도 없는데 촛불이 흔들립니다',
    evWhisper: '속삭이는 밤',
    evWhisperFx: '다음 방향을 속삭임 · 세 장에 한 번 거짓',
    evWhisperMood: '누군가 귓가에서 카드를 셉니다',
    evVeil: '말이 없는 밤',
    evVeilFx: '목표 빛 {a}~{b} 중 하나 · 멈추면 공개',
    evVeilMood: '손님이 대답 대신 웃기만 합니다',
    evProphecy: '예언하는 밤',
    evProphecyFx: '{k}장째에 멈추면 점수 절반',
    evProphecyMood: '손님이 당신의 손버릇을 읽었습니다',
    whisperTag: '속삭임',
    hintVeil: '목표 빛 {a}~{b} · 멈추면 공개',
    hintForetold: '지금 멈추면 예언대로 · 점수 절반',
    bustShort: '목표 빛을 못 채웠습니다',
    winForetold: '예언대로 멈췄습니다',
    glitchStop: '계속해',
    ghostLabel: '앉으세요',
    evOk: '확인',
    // 작은 화면(플랫폼 16:9 틀 안 터치 기기) 안내
    bigger: '전체 화면으로 크게 보세요',
    // 직접 복사 상자 안내
    boxTouch: '아래 글을 길게 눌러 복사하세요',
    boxKeys: 'Ctrl+C를 눌러 복사하세요',
    // 점술가 수련(직업·기술 나무)
    trainTitle: '점술가 수련',
    learnBtn: '익히기',
    points: '기술 점수',
    xp: '수련치',
    maxLv: '최고 레벨',
    stHave: '익힌 기술',
    stCan: '익힐 수 있음',
    stPrev: '앞 단계 먼저',
    stPoint: '기술 점수 부족',
    learnedToast: '익힘 · 다음 게임부터 적용',
    lvUp: '달성',
    candleKept: '촛농 받침이 촛불을 지켰습니다',
    evCrowFxShoo: '까마귀 쫓기 · 흉조 없이 시작 · 초과 빛 3배',
    // 기술 발동 안내(할 일 한 줄 자리, 2초)
    noteWick: '새 심지 · 꺼진 촛불 하나를 다시 켭니다',
    noteDread: '불길한 예감 · 다음 카드가 실패를 부릅니다',
    noteFate: '운명 읽기 · 수레바퀴가 빛 +4를 줍니다',
    noteGlimpse: '별빛 엿보기 · 다음 카드 방향이 보입니다',
    noteSalt: '소금 한 줌 · {o} 흉조를 지웠습니다',
    noteWard: '액막이 부적 · 흉조가 겹쳤지만 밤이 이어집니다'
  };

  // 오늘의 카드 문구(카드 번호 순, XXII 포함 23개). 정방향 뜻에서 고른 일상 덕담. 겁주거나 단정하는 말은 쓰지 않음
  A.FORTUNES = [
    '처음 해 보는 일이 술술 풀리는 날',
    '가진 것만으로 충분히 해내는 날',
    '조용히 들으면 답이 보이는 날',
    '작은 정성이 크게 돌아오는 날',
    '계획한 일이 차근차근 풀리는 날',
    '좋은 조언을 듣게 되는 날',
    '마음이 잘 맞는 친구를 만나는 날',
    '미뤄 둔 일을 시작하기 좋은 날',
    '부드러운 말이 힘이 되는 날',
    '혼자 생각할 시간이 도움이 되는 날',
    '뜻밖의 좋은 소식이 들리는 날',
    '솔직하게 말하면 오해가 풀리는 날',
    '한 걸음 물러서면 길이 보이는 날',
    '묵은 것을 정리하고 새로 시작하는 날',
    '쉬어 가면 더 멀리 가는 날',
    '나쁜 습관 하나를 끊기 좋은 날',
    '막혔던 일이 시원하게 뚫리는 날',
    '작은 바람 하나가 이루어지는 날',
    '엉뚱한 생각이 좋은 답이 되는 날',
    '웃을 일이 많이 생기는 날',
    '다시 해 본 일이 잘되는 날',
    '하던 일을 기분 좋게 마치는 날',
    '아무도 모르는 행운이 숨어 있는 날'
  ];

  // 점술가 수련: 갈래 3개 × 기술 3단계. 같은 갈래의 앞 단계를 익혀야 다음 단계를 익힘
  // job: 가장 많이 익힌 갈래의 직업 이름. icon: 수련 화면 갈래 문양(카드 문양 재사용)
  A.BRANCHES = [
    { name: '촛불', job: '촛불지기', icon: 'icon_candle' },
    { name: '별', job: '점성술사', icon: 'icon_star' },
    { name: '부적', job: '부적술사', icon: 'icon_talisman' }
  ];
  A.JOB_NONE = '수련생';
  A.JOB_ALL = '대점술사';
  // br: 갈래, tier: 단계(1~3), fx: 효과 한 줄(수련 화면). icon: 기술 문양(카드 문양 재사용)
  A.SKILLS = [
    { id: 'ember', br: 0, tier: 1, name: '남은 불씨', icon: 'icon_sun', fx: '게임이 끝날 때\n남은 촛불 하나당 3점 더' },
    { id: 'wick', br: 0, tier: 2, name: '새 심지', icon: 'icon_bone_wand', fx: '마지막 손님 전에\n꺼진 촛불 하나를 다시 켬' },
    { id: 'wax', br: 0, tier: 3, name: '촛농 받침', icon: 'icon_candle', fx: '한 판에 한 번,\n밤을 실패해도 촛불이 꺼지지 않음' },
    { id: 'dread', br: 1, tier: 1, name: '불길한 예감', icon: 'icon_eye', fx: '멈출 수 있을 때, 다음 카드가\n실패를 부르면 카드 더미가 떨림' },
    { id: 'fate', br: 1, tier: 2, name: '운명 읽기', icon: 'icon_wheel', fx: '정방향 운명의 수레바퀴는\n언제나 빛 +4' },
    { id: 'glimpse', br: 1, tier: 3, name: '별빛 엿보기', icon: 'icon_star', fx: '한 판에 세 번, 목표 빛을 채우면\n다음 카드 방향이 보임' },
    { id: 'salt', br: 2, tier: 1, name: '소금 한 줌', icon: 'icon_talisman', fx: '한 판에 한 번, 흉조가 2개 켜지면\n먼저 켜진 흉조를 지움' },
    { id: 'shoo', br: 2, tier: 2, name: '까마귀 쫓기', icon: 'icon_moth', fx: '까마귀 우는 밤도 흉조 없이 시작\n(초과 빛 3배는 그대로)' },
    { id: 'ward', br: 2, tier: 3, name: '액막이 부적', icon: 'icon_eye_hand', fx: '한 판에 한 번,\n같은 흉조가 겹쳐도 밤이 이어짐' }
  ];
  A.skill = function (id) { return A.SKILLS.find(function (s) { return s.id === id; }) || null; };

  // 점수별 칭호(일곱 밤 합계). 전략 5종을 섞은 모의 실행(밤의 사건 2개 포함) 기준 약 하위 22% / 59% / 89% / 상위 0.6% 경계
  A.RANKS = [
    [0, '견습 점술가'],
    [70, '골목 점술가'],
    [100, '밤의 점술가'],
    [130, '예언자'],
    [175, 'XXII를 본 자']
  ];
  A.rankIndex = function (score) {
    let r = 0;
    A.RANKS.forEach(function (q, i) { if (score >= q[0]) r = i; });
    return r;
  };
  A.rankOf = function (score) { return A.RANKS[A.rankIndex(score)][1]; };

  // 튜토리얼: 정해 둔 카드 순서(연인 → 전차 역방향(까마귀) → 여사제 → 태양 → 악마(깨진 거울) → 탑 역방향(까마귀, 겹쳐서 실패))
  A.TUTOR_DECK = [
    { id: 6, rev: false, kind: 2 }, { id: 7, rev: true, kind: 0 }, { id: 2, rev: false, kind: 2 }, { id: 19, rev: false, kind: 1 },
    { id: 15, rev: false, kind: 1 }, { id: 16, rev: true, kind: 0 }
  ];

  // 튜토리얼 단계. at: 밝게 비출 곳, wait: 넘어가는 조건(tap 화면 누르기 / draw 뒤집기 / stop 멈추기 / banner 알림 버튼)
  // stopOk: 이 단계에서 멈추기도 허용(누르면 마지막 단계로). {light} {demand} {extra} {score} {omen}: 현재 값. \n: 줄 나눔
  A.TUTOR_STEPS = [
    { at: ['guest'], wait: 'tap', t: '첫 손님이 찾아왔습니다.\n카드를 뒤집어 손님이 정한 목표 빛을 채우면 됩니다.' },
    { at: ['meter'], wait: 'tap', t: '이 막대가 목표 빛입니다.\n이 손님의 목표는 빛 4입니다.' },
    { at: ['draw', 'deck'], wait: 'draw', t: "'한 장 뒤집기' 버튼이나 카드 더미를 눌러 첫 카드를 뒤집어 보세요." },
    { at: ['card', 'meter'], wait: 'tap', t: '똑바로 놓인 카드(정방향)는 위에 적힌 만큼 빛을 줍니다.\n연인은 빛 +2, 막대 2칸이 찼습니다.' },
    { at: ['draw'], wait: 'draw', t: '한 장 더 뒤집어 보세요.' },
    { at: ['card', 'omen'], wait: 'tap', t: '거꾸로 놓인 카드(역방향)는 빛 대신 흉조 하나를 켭니다.\n이번 흉조는 까마귀입니다.' },
    { at: ['omen', 'candles'], wait: 'tap', t: '흉조 그림은 까마귀, 깨진 거울, 검은 고양이 세 가지.\n같은 그림이 두 번 나오면 그 밤은 실패, 촛불 하나가 꺼집니다.\n촛불이 모두 꺼지면 게임이 끝납니다.' },
    { at: ['draw'], wait: 'draw', t: '지금 켜진 흉조는 까마귀 하나.\n다음 흉조가 까마귀일 때만 위험합니다. 한 장 더 뒤집으세요.' },
    { at: ['peek'], wait: 'tap', t: "여사제(빛 +1)는 다음 카드 방향을 미리 보여 줍니다.\n카드 더미 아래 '정방향' 표시를 보세요." },
    { at: ['draw'], wait: 'draw', t: '다음 카드는 정방향입니다.\n안심하고 뒤집으세요.' },
    { at: ['meter'], wait: 'tap', t: '빛 {light}/{demand}.\n목표 빛을 채웠습니다.' },
    { at: ['stop'], wait: 'tap', stopOk: true, t: "이제 '멈추기'를 누를 수 있습니다.\n지금 멈추면 {score}점입니다.\n목표 빛 {demand} + 초과 빛 {extra}×2 = {score}" },
    { at: ['draw', 'stop'], wait: 'draw', stopOk: true, t: '목표를 넘긴 빛(초과 빛)은 1마다 2점입니다.\n켜진 흉조가 많을수록 다음 흉조가 겹칠 위험도 커집니다.\n연습이니 한 장 더 뒤집어 보세요.' },
    { at: ['card', 'omen'], wait: 'tap', stopOk: true, t: '악마는 빛 +5, 대신 흉조 하나(깨진 거울).\n켜진 흉조 {omen}개, 까마귀나 깨진 거울이 또 나오면 촛불이 꺼지고 목표 빛의 절반만 얻습니다.' },
    { at: ['stop'], wait: 'stop', t: "위험할 때는 멈추는 편이 낫습니다.\n'멈추기'를 눌러 {score}점을 확정하세요." },
    { at: ['banner'], wait: 'banner', t: '{score}점을 얻었습니다.\n실제 게임에서는 촛불 3개로 손님 7명을 받습니다.\n밤마다 목표 빛이 1씩 늘고, 마지막 밤에는 XXII 카드가 섞입니다.' }
  ];
})(globalThis.A22);
