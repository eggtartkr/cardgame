/* ============================================================
   읽쓰 실력 확인해볼까? - script.js
   화면전환 / 카드매칭 게임로직 / 타이머 / 이미지 로딩 템플릿
   ============================================================ */

/* ------------------------------------------------------------
   0. 상단 변수 영역 - 이미지/사운드 경로
      - 사용자가 그린 이미지를 폴더에 넣고 경로를 맞춰주세요.
      - 이미지가 없으면 오류 대신 기본 텍스트만 표시됩니다.
   ------------------------------------------------------------ */
const ASSET_PATHS = {
  // 배경음악 / 효과음 (mp3 등).
  soundClick:  'assets/sounds/click.mp3',
  soundMatch:  'assets/sounds/match.mp3',
  soundCheer:  'assets/sounds/cheer.mp3',
  soundFail:   'assets/sounds/fail.mp3',
  // 사용자가 그리는 이미지 경로 (예: 'assets/images/bear_main.png')
  imgBearMain:    '', 
  imgBearSuccess: '', 
  imgBearFail:    '', 
};

const GAME_TIME = 10; // 제한시간(초)

/* ------------------------------------------------------------
   1. 캐릭터 이미지 렌더링 함수
      - 경로에 이미지가 있으면 <img>를, 없으면 대체 텍스트를 표시합니다.
   ------------------------------------------------------------ */
function renderBearImage(containerId, assetPath, altText) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = ''; // 기존 내용 초기화

  if (assetPath) {
    const img = document.createElement('img');
    img.src = assetPath;
    img.alt = altText;
    img.className = 'bear-img';
    // 이미지 로딩 실패 시 처리
    img.onerror = function() {
      container.innerHTML = `<div class="bear-placeholder">${altText}</div>`;
    };
    container.appendChild(img);
  } else {
    // 경로가 비어있을 때 표시할 임시 요소
    container.innerHTML = `<div class="bear-placeholder">${altText}</div>`;
  }
}

/** 페이지의 각 화면에 맞는 캐릭터 이미지를 렌더링 */
function renderAllBearImages() {
  renderBearImage('bear-start', ASSET_PATHS.imgBearMain, '우주인 곰돌이');
  renderBearImage('bear-success', ASSET_PATHS.imgBearSuccess, '야호! 성공!');
  renderBearImage('bear-fail', ASSET_PATHS.imgBearFail, '시무룩.. 실패');
}

/* ------------------------------------------------------------
   2. 그림카드 매칭 데이터 (직접 그린 카드 이미지 경로로 교체하세요)
   ------------------------------------------------------------ */
const CARD_PAIRS = [
  {
    id: 'card1',
    word: '단어1',
    // 그려서 넣을 카드 이미지 경로 (예: 'assets/images/card1.png')
    img: '', 
  },
  {
    id: 'card2',
    word: '단어2',
    img: '',
  },
  {
    id: 'card3',
    word: '단어3',
    img: '',
  },
];

/* ------------------------------------------------------------
   3. 사운드 재생 헬퍼
   ------------------------------------------------------------ */
function playSound(path) {
  if (!path) return;
  try {
    const audio = new Audio(path);
    audio.volume = 0.7;
    audio.play().catch(() => {/* 자동재생 제한 시 무시 */});
  } catch (e) {/* 사운드 생성 실패 시 무시 */}
}
function playClickSound() { playSound(ASSET_PATHS.soundClick); }
function playMatchSound() { playSound(ASSET_PATHS.soundMatch); }
function playCheerSound() { playSound(ASSET_PATHS.soundCheer); }
function playFailSound()  { playSound(ASSET_PATHS.soundFail); }

/* ------------------------------------------------------------
   4. 화면 전환 및 모달 유틸
   ------------------------------------------------------------ */
const screens = {
  start:   document.getElementById('screen-start'),
  game:    document.getElementById('screen-game'),
  success: document.getElementById('screen-success'),
  fail:    document.getElementById('screen-fail'),
};

function showScreen(name) {
  Object.values(screens).forEach((el) => {
    if (el) el.classList.remove('active');
  });
  if (screens[name]) screens[name].classList.add('active');
}

const modalInfo = document.getElementById('modal-info');
function openModal() { if (modalInfo) modalInfo.classList.add('show'); }
function closeModal() { if (modalInfo) modalInfo.classList.remove('show'); }

/* ------------------------------------------------------------
   5. 카드 셔플 유틸
   ------------------------------------------------------------ */
function shuffleArray(arr) {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/* ------------------------------------------------------------
   6. 게임 상태값 및 UI 요소
   ------------------------------------------------------------ */
let selectedCard = null;
let matchedCount = 0;
let timeLeft = GAME_TIME;
let timerInterval = null;

const cardGrid = document.getElementById('card-grid');
const timerBar = document.getElementById('timer-bar');
const timerText = document.getElementById('timer-text');

/* ------------------------------------------------------------
   7. 카드 렌더링 (이미지 카드/단어 카드 분리)
   ------------------------------------------------------------ */
function buildCardList() {
  const imageCards = CARD_PAIRS.map((p) => ({ id: p.id, type: 'image', content: p.img }));
  const wordCards = CARD_PAIRS.map((p) => ({ id: p.id, type: 'word', content: p.word }));
  return shuffleArray([...imageCards, ...wordCards]);
}

function renderCards() {
  if (!cardGrid) return;
  cardGrid.innerHTML = '';
  const cards = buildCardList();

  cards.forEach((card) => {
    const cardEl = document.createElement('button');
    cardEl.type = 'button';
    cardEl.className = 'card';
    cardEl.dataset.id = card.id;
    cardEl.dataset.type = card.type;

    if (card.type === 'image') {
      if (card.content) {
        const img = document.createElement('img');
        img.src = card.content;
        img.alt = '그림 카드';
        img.className = 'card-img';
        cardEl.appendChild(img);
      } else {
        cardEl.innerHTML = '<span class="card-placeholder">그림</span>';
      }
    } else {
      const span = document.createElement('span');
      span.className = 'card-word';
      span.textContent = card.content;
      cardEl.appendChild(span);
    }

    cardEl.addEventListener('click', () => handleCardClick(cardEl));
    cardGrid.appendChild(cardEl);
  });
}

/* ------------------------------------------------------------
   8. 카드 클릭 / 매칭 판정 로직 (종류 상관없이 2개 선택 시 무조건 액션 실행)
   ------------------------------------------------------------ */
function handleCardClick(cardEl) {
  // 이미 맞춘 카드는 클릭 무시
  if (cardEl.classList.contains('is-matched')) return;

  const cardInfo = { el: cardEl, id: cardEl.dataset.id, type: cardEl.dataset.type };

  // 1. 아직 첫 번째 카드를 고르지 않은 경우 -> 첫 번째 카드 선택
  if (!selectedCard) {
    selectedCard = cardInfo;
    cardEl.classList.add('is-selected');
    playClickSound();
    return;
  }

  // 2. 이미 선택한 첫 번째 카드를 '다시 똑같이' 클릭한 경우 -> 선택 취소
  if (selectedCard.el === cardEl) {
    cardEl.classList.remove('is-selected');
    selectedCard = null;
    return;
  }

  // 3. 서로 다른 카드 2개가 정상적으로 선택된 경우 (그림/단어 종류 상관없음!)
  // 두 카드의 id와 type이 서로 일치하는지 확인 (예: 그림 사과 - 단어 사과)
  const isIdMatch = selectedCard.id === cardInfo.id;
  const isTypeDifferent = selectedCard.type !== cardInfo.type;

  // 두 카드가 짝이 맞으려면 id는 같고, type(그림-단어)은 서로 달라야 함
  if (isIdMatch && isTypeDifferent) {
    // [정답] 매칭 성공 효과 실행
    handleMatchSuccess(selectedCard.el, cardEl);
  } else {
    // [오답] 같은 종류를 골랐거나, 아예 다른 짝을 고른 경우 무조건 틀린 효과(흔들림) 실행!
    handleMatchFail(selectedCard.el, cardEl);
  }
}

function handleMatchSuccess(elA, elB) {
  playMatchSound();
  [elA, elB].forEach((el) => {
    el.classList.remove('is-selected');
    el.classList.add('is-matched');
  });
  selectedCard = null;
  matchedCount += 1;

  if (matchedCount >= CARD_PAIRS.length) {
    stopTimer(); // [수정] 타이머만 딱 멈춥니다! (게이지를 0%로 밀지 않고 그 자리에 고정)
    
    playCheerSound();
    // 마지막 카드 매칭 애니메이션 후 성공 화면으로 부드럽게 전환
    setTimeout(() => showScreen('success'), 400);
  }
}

function handleMatchFail(elA, elB) {
  // [수정] 두 카드 모두 빨간색으로 흔들리는 효과 적용
  [elA, elB].forEach((el) => {
    el.classList.remove('is-selected'); // 선택 파란색 제거
    el.classList.add('is-wrong');       // 오답 빨간색/흔들림 추가
  });
  
  setTimeout(() => {
    [elA, elB].forEach((el) => el.classList.remove('is-wrong'));
  }, 400);
  
  selectedCard = null; // 다음 선택을 위해 초기화
}

/* ------------------------------------------------------------
   9. 타이머 (0%부터 차오르는 방식)
   ------------------------------------------------------------ */
function startTimer() {
  stopTimer();
  timeLeft = GAME_TIME;
  updateTimerUI(); // 시작 시 즉시 0%로 그리기

  timerInterval = setInterval(() => {
    timeLeft -= 1;
    updateTimerUI();

    if (timeLeft <= 0) {
      stopTimer();
      
      // [실패 리셋] 타임오버가 된 순간 게이지를 다시 0%로 클리어
      const currentTimerBar = document.getElementById('timer-bar');
      if (currentTimerBar) {
        currentTimerBar.style.width = '0%';
        currentTimerBar.classList.remove('is-warning', 'is-danger');
      }
      
      playFailSound();
      showScreen('fail');
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerUI() {
  // 변수 유무 안전장치
  const totalTime = (typeof GAME_TIME !== 'undefined' && GAME_TIME > 0) ? GAME_TIME : 10;
  const currentLeft = typeof timeLeft !== 'undefined' ? timeLeft : totalTime;
  
  const currentTimerBar = document.getElementById('timer-bar');
  const currentTimerText = document.getElementById('timer-text');

  // 차오르는 방식 계산: (지나간 시간 / 전체 시간) * 100
  const elapsedTime = totalTime - currentLeft;
  const percent = Math.min(100, (elapsedTime / totalTime) * 100);

  // UI 반영 및 클래스 액션
  if (currentTimerBar) {
    currentTimerBar.style.width = percent + '%';
    
    // 기존에 붙어있던 경고 색상 클래스들을 일단 모두 지웁니다.
    currentTimerBar.classList.remove('is-warning', 'is-danger');
    
    // [수정] 지나간 시간(elapsedTime) 기준으로 색상 변경
    // 5초를 초과하여 흘렀을 때 (즉, 남은 시간이 5초 미만일 때) 빨간색 변경
    if (elapsedTime > 6) {
      currentTimerBar.classList.add('is-danger'); 
    } 
    // 0~5초 사이일 때는 클래스가 추가되지 않으므로 CSS에 설정된 기본 파란색 유지!
  }

  if (currentTimerText) {
    currentTimerText.textContent = Math.max(0, currentLeft); // 숫자는 10부터 카운트다운
  }
}

/* ------------------------------------------------------------
   10. 게임 시작 / 다시하기 (되감기 애니메이션 완벽 제거 버전)
   ------------------------------------------------------------ */
function initGame() {
  selectedCard = null;
  matchedCount = 0;
  
  const currentTimerBar = document.getElementById('timer-bar');
  if (currentTimerBar) {
    // 1. [핵심] 순간적으로 transition(애니메이션)을 꺼서 되감기 모션을 숨깁니다.
    currentTimerBar.style.transition = 'none';
    
    // 2. 애니메이션이 꺼진 상태에서 게이지를 즉시 0%로 바꿉니다. (순식간에 변함)
    currentTimerBar.style.width = '0%';
    currentTimerBar.classList.remove('is-warning', 'is-danger');
    
    // 3. 브라우저가 위의 0% 설정을 즉시 반영하도록 억지로 한 번 읽어 들입니다. (Reflow 유도)
    void currentTimerBar.offsetWidth;
    
    // 4. 리셋이 끝났으니 원래의 부드러운 애니메이션 스타일을 다시 켜줍니다.
    // (기존 CSS에 적힌 스타일대로 돌아가도록 빈 값을 줍니다.)
    currentTimerBar.style.transition = '';
  }

  const currentCardGrid = document.getElementById('card-grid');
  if (currentCardGrid) {
    renderCards();   // 카드 새로 섞어서 그리기
  }
  
  startTimer();    // 타이머 재시작
  showScreen('game');
}

function restartGame() {
  initGame();
}

/* ------------------------------------------------------------
   11. 이벤트 바인딩
   ------------------------------------------------------------ */
const btnStart = document.getElementById('btn-start');
if (btnStart) btnStart.addEventListener('click', initGame);

const btnHowto = document.getElementById('btn-howto');
if (btnHowto) btnHowto.addEventListener('click', openModal);

const btnModalClose = document.getElementById('btn-modal-close');
if (btnModalClose) btnModalClose.addEventListener('click', closeModal);

if (modalInfo) {
  modalInfo.addEventListener('click', (e) => {
    if (e.target === modalInfo) closeModal();
  });
}

const btnRetry = document.getElementById('btn-retry');
if (btnRetry) btnRetry.addEventListener('click', restartGame);

const btnSuccessRetry = document.getElementById('btn-success-retry');
if (btnSuccessRetry) btnSuccessRetry.addEventListener('click', restartGame);

// 우상단 뒤로가기 버튼
const btnBack = document.getElementById('btn-back');
if (btnBack) {
  btnBack.addEventListener('click', () => {
    if (modalInfo && modalInfo.classList.contains('show')) {
      closeModal();
      return;
    }
    stopTimer(); // 나갈 때 타이머 멈춤
    
    // 메인으로 갈 때 타이머 UI 초기화
    const currentTimerBar = document.getElementById('timer-bar');
    const currentTimerText = document.getElementById('timer-text');
    if (currentTimerBar) {
      currentTimerBar.style.width = '0%';
      currentTimerBar.classList.remove('is-warning', 'is-danger');
    }
    if (currentTimerText) {
      currentTimerText.textContent = GAME_TIME;
    }
    
    showScreen('start');
  });
}

/* ------------------------------------------------------------
   12. 초기 실행
   ------------------------------------------------------------ */
// [추가] 브라우저가 처음 새로고침 되었을 때, 게이지가 가득 차 보이는 잔상 원천 차단
const firstTimerBar = document.getElementById('timer-bar');
if (firstTimerBar) {
  firstTimerBar.style.width = '0%';
  firstTimerBar.classList.remove('is-warning', 'is-danger');
}

renderAllBearImages(); // 캐릭터 이미지 렌더링
showScreen('start');   // 시작 화면 표시