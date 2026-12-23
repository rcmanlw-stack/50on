import { playAudio, stopAudio, checkAudio } from './media.js';
import { isSortActive, startSortQuiz, stopSortQuiz } from './sort-quiz.js';

const $ = id => document.getElementById(id);
const quizBar = $('quizBar'), quizStatus = $('quizStatus'), quizHearts = $('quizHearts');
const quizModal = $('quizModal');

const QUIZ_LIMIT = 10;
const EXCLUDED_KANA = new Set(['ん', 'ン', 'を', 'ヲ']);

let active = false, sessionId = 0, pool = [], totalCount = 0, currentBtn = null, mistakes = 0, lock = false, timer = null;
let scorePoints = 0, firstTryCount = 0, revealedCount = 0;

export const isQuizActive = () => active;

const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const clearTimers = () => {
  if (timer) { clearTimeout(timer); timer = null; }
};

const updateStatus = (msg = '') => {
  const done = totalCount - pool.length - (currentBtn ? 1 : 0);
  quizHearts.textContent = '❤️'.repeat(Math.max(0, 3 - mistakes)) + '🖤'.repeat(Math.min(3, mistakes));
  quizStatus.textContent = msg || `進度 ${done + 1} / ${totalCount}・請聽音選出空白卡片`;
};

const getEncouragement = score => {
  if (score === 100) {
    return {
      badge: '🏆',
      title: '完美滿分！Perfect!',
      msg: '太厲害了！每一個假名都一次聽音辨識成功！\nOutstanding! You nailed every single kana on the first try!'
    };
  }
  if (score >= 80) {
    return {
      badge: '🎉',
      title: '表現優異！Great Job!',
      msg: '非常出色的成績！你對這組假名已經相當熟悉囉！\nAwesome work! You have a strong grasp of these kana!'
    };
  }
  if (score >= 60) {
    return {
      badge: '👏',
      title: '做得很好！Good Effort!',
      msg: '穩步進步中！把剛剛猶豫的幾個假名多聽幾次會更完美！\nNice progress! A little more listening practice and you will master them!'
    };
  }
  return {
    badge: '💪',
    title: '繼續加油！Keep Going!',
    msg: '別氣餒，辨音需要累積語感！多聽幾次發音，下次一定能大幅進步！\nDon\'t give up! Listening takes practice—try another round and you\'ll improve!'
  };
};

const showResultModal = () => {
  const finalScore = Math.round((scorePoints / (totalCount * 10)) * 100);
  const { badge, title, msg } = getEncouragement(finalScore);

  $('qResBadge').textContent = badge;
  $('qResTitle').textContent = title;
  $('qResScore').textContent = finalScore;
  $('qResMsg').textContent = msg;
  $('qResStats').innerHTML = `
    <span><strong>${totalCount} 題</strong>總題數 Total</span>
    <span><strong>${firstTryCount} 題</strong>一次答對 1st Try</span>
    <span><strong>${revealedCount} 題</strong>三次揭曉 Revealed</span>
  `;

  window.__lastQuizType = 'audio';
  quizModal.setAttribute('aria-hidden', 'false');
  quizModal.classList.add('show');
};

const hideResultModal = () => {
  quizModal.setAttribute('aria-hidden', 'true');
  quizModal.classList.remove('show');
};

const nextQuestion = sid => {
  clearTimers();
  if (!active || sid !== sessionId) return;

  if (pool.length === 0) {
    currentBtn = null;
    updateStatus('🎉 練習完成！');
    quizHearts.textContent = '🏆';
    timer = setTimeout(() => {
      if (sid === sessionId) showResultModal();
    }, 650);
    return;
  }

  currentBtn = pool.pop();
  mistakes = 0;
  lock = false;
  updateStatus();
  playAudio(currentBtn.dataset.kana);
};

export const startQuiz = async () => {
  stopQuiz();
  window.__lastQuizType = 'audio';
  const sid = ++sessionId;

  const cols = Array.from(document.querySelectorAll('.chart .col'));
  const eligible = [];

  for (const col of cols) {
    const btns = Array.from(col.querySelectorAll('.btn'));
    if (btns.length === 0) continue;

    await Promise.all(btns.map(b => checkAudio(b.dataset.kana, b)));
    if (sid !== sessionId) return;

    const anchorBtn = btns[Math.floor(Math.random() * btns.length)];

    for (const b of btns) {
      if (b === anchorBtn) continue;
      if (EXCLUDED_KANA.has(b.dataset.kana) || EXCLUDED_KANA.has(b.dataset.disp)) continue;
      if (!b.classList.contains('has-audio')) continue;
      eligible.push(b);
    }
  }

  if (eligible.length === 0) {
    alert('目前頁面沒有足夠的音檔可進行練習 / Not enough audio files on this page.');
    return;
  }

  const selected = shuffle(eligible).slice(0, QUIZ_LIMIT);

  active = true;
  lock = false;
  pool = shuffle(selected);
  totalCount = pool.length;
  scorePoints = 0;
  firstTryCount = 0;
  revealedCount = 0;

  document.body.classList.add('quiz-mode');
  $('bQuiz').classList.add('active');
  $('qReplayBtn').classList.remove('hidden');
  quizBar.classList.remove('hidden');

  selected.forEach(b => b.classList.add('quiz-blank'));

  nextQuestion(sid);
};

export const stopQuiz = () => {
  sessionId++;
  clearTimers();
  stopAudio();
  hideResultModal();
  active = false;
  lock = false;
  currentBtn = null;
  pool = [];

  document.body.classList.remove('quiz-mode');
  $('bQuiz').classList.remove('active');
  quizBar.classList.add('hidden');

  document.querySelectorAll('.chart .btn').forEach(b => {
    b.classList.remove('quiz-blank', 'quiz-solved', 'quiz-revealed', 'quiz-wrong', 'quiz-correct');
  });
};

export const handleQuizCardClick = btn => {
  if (!active || lock || !currentBtn) return;
  if (!btn.classList.contains('quiz-blank')) return;

  const sid = sessionId;

  if (btn === currentBtn) {
    lock = true;
    if (mistakes === 0) { scorePoints += 10; firstTryCount++; }
    else if (mistakes === 1) scorePoints += 7;
    else scorePoints += 4;

    btn.classList.remove('quiz-blank');
    btn.classList.add('quiz-solved', 'quiz-correct');
    playAudio(btn.dataset.kana);
    updateStatus('⭕ 正確！Correct!');
    timer = setTimeout(() => nextQuestion(sid), 850);
  } else {
    mistakes++;
    btn.classList.remove('quiz-wrong');
    void btn.offsetWidth;
    btn.classList.add('quiz-wrong');
    updateStatus();

    if (mistakes >= 3) {
      lock = true;
      revealedCount++;
      const ansBtn = currentBtn;
      ansBtn.classList.remove('quiz-blank');
      ansBtn.classList.add('quiz-revealed');
      playAudio(ansBtn.dataset.kana);
      updateStatus(`💡 已揭曉答案：${ansBtn.dataset.disp} (${ansBtn.dataset.romaji})`);
      timer = setTimeout(() => nextQuestion(sid), 1800);
    } else {
      timer = setTimeout(() => {
        if (active && sid === sessionId && currentBtn && !lock) {
          playAudio(currentBtn.dataset.kana);
        }
      }, 450);
    }
  }
};

$('qReplayBtn').onclick = () => {
  if (active && currentBtn) playAudio(currentBtn.dataset.kana);
};

$('qCancelBtn').onclick = () => isSortActive() ? stopSortQuiz(true) : stopQuiz();

$('qAgainBtn').onclick = () => {
  if (window.__lastQuizType === 'sort') startSortQuiz();
  else startQuiz();
};

$('qDoneBtn').onclick = () => {
  if (isSortActive()) stopSortQuiz(true);
  else stopQuiz();
};
