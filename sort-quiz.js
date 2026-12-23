import { playAudio, stopAudio } from './media.js';

const $ = id => document.getElementById(id);
const quizBar = $('quizBar'), quizStatus = $('quizStatus'), quizHearts = $('quizHearts');
const quizModal = $('quizModal');

const SORT_LIMIT = 10;
const EXCLUDED_KANA = new Set(['ん', 'ン', 'を', 'ヲ']);

let active = false, moveCount = 0, solvedCount = 0, totalCount = 0, timer = null;
let dragSourceBtn = null, ghostEl = null, activePointerId = null;

export const isSortActive = () => active;

// 錯位洗牌（Derangement）：確保每一張被抽出的卡片都不會留在原本位置
const derange = arr => {
  if (arr.length <= 1) return [...arr];
  let res = [...arr];
  let tries = 0;
  do {
    for (let i = res.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [res[i], res[j]] = [res[j], res[i]];
    }
    tries++;
  } while (res.some((item, idx) => item === arr[idx]) && tries < 30);
  return res;
};

// 交換兩張卡片的顯示內容、母音色彩與資料屬性（保留網格座標 data-ci, data-ri 作為正確答案基準）
const swapBtnContent = (btnA, btnB) => {
  const keys = ['kana', 'disp', 'romaji', 'rc'];
  keys.forEach(k => {
    const tmp = btnA.dataset[k];
    btnA.dataset[k] = btnB.dataset[k];
    btnB.dataset[k] = tmp;
  });

  const tmpHtml = btnA.innerHTML;
  btnA.innerHTML = btnB.innerHTML;
  btnB.innerHTML = tmpHtml;

  const tmpLabel = btnA.ariaLabel;
  btnA.ariaLabel = btnB.ariaLabel;
  btnB.ariaLabel = tmpLabel;

  const tmpAudio = btnA.classList.contains('has-audio');
  btnA.classList.toggle('has-audio', btnB.classList.contains('has-audio'));
  btnB.classList.toggle('has-audio', tmpAudio);

  // 同步切換母音段顏色 class
  ['a', 'i', 'u', 'e', 'o', 'n'].forEach(c => {
    btnA.classList.toggle(c, btnA.dataset.rc === c);
    btnB.classList.toggle(c, btnB.dataset.rc === c);
  });
};

const checkIfHome = btn => btn.dataset.kana === btn.dataset.origKana;

const updateStatus = (msg = '') => {
  quizHearts.textContent = `步數 ${moveCount}`;
  quizStatus.textContent = msg || `已歸位 ${solvedCount} / ${totalCount}・拖拉變色卡片回正確位置`;
};

const showSortResult = () => {
  // 最佳步數為 5~9 步；每多出一步扣 4 分，最低 60 分
  const idealMoves = Math.ceil(totalCount * 0.8);
  const penalty = Math.max(0, moveCount - idealMoves) * 4;
  const score = Math.max(60, 100 - penalty);

  let badge = '🏆', title = '完美歸位！Perfect!', msg = '空間記憶力太強了！幾乎零多餘步數就完成拼圖！\nAmazing spatial memory! You restored every kana with minimal moves!';
  if (score < 100 && score >= 85) {
    badge = '🎉'; title = '表現優異！Great Job!'; msg = '非常流暢的判斷！你對五十音的行列位置相當熟悉！\nGreat job! You know the kana chart layout very well!';
  } else if (score < 85) {
    badge = '👏'; title = '全部歸位！Well Done!'; msg = '成功還原所有卡片！多練習幾次熟悉各行順序，步數會更少喔！\nAll cards restored! Keep practicing to beat your move record!';
  }

  $('qResBadge').textContent = badge;
  $('qResTitle').textContent = title;
  $('qResScore').textContent = score;
  $('qResMsg').textContent = msg;
  $('qResStats').innerHTML = `
    <span><strong>${totalCount} 張</strong>打亂卡片 Shuffled</span>
    <span><strong>${moveCount} 步</strong>總交換次數 Moves</span>
    <span><strong>100%</strong>全部歸位 Restored</span>
  `;

  window.__lastQuizType = 'sort';
  quizModal.setAttribute('aria-hidden', 'false');
  quizModal.classList.add('show');
};

const cleanupDrag = () => {
  if (ghostEl) { ghostEl.remove(); ghostEl = null; }
  if (dragSourceBtn) { dragSourceBtn.classList.remove('dragging-src'); dragSourceBtn = null; }
  document.querySelectorAll('.btn.drag-over').forEach(b => b.classList.remove('drag-over'));
  activePointerId = null;
};

const handleDropOnTarget = targetBtn => {
  if (!active || !dragSourceBtn || !targetBtn || dragSourceBtn === targetBtn) return;
  if (!targetBtn.classList.contains('sort-misplaced')) return;

  moveCount++;
  swapBtnContent(dragSourceBtn, targetBtn);

  // 檢查交換後的兩張卡片是否已回到各自正確位置
  [dragSourceBtn, targetBtn].forEach(b => {
    if (checkIfHome(b)) {
      b.classList.remove('sort-misplaced');
      b.classList.add('sort-restored');
      solvedCount++;
      playAudio(b.dataset.kana);
    }
  });

  updateStatus();

  if (solvedCount >= totalCount) {
    timer = setTimeout(() => {
      if (active) showSortResult();
    }, 550);
  }
};

// 使用 Pointer Events 統一支援滑鼠拖拉與手機手指觸控拖放
const onPointerDown = e => {
  if (!active || activePointerId !== null) return;
  const btn = e.target.closest('.btn.sort-misplaced');
  if (!btn) return;

  e.preventDefault();
  activePointerId = e.pointerId;
  dragSourceBtn = btn;
  btn.classList.add('dragging-src');

  const rect = btn.getBoundingClientRect();
  ghostEl = btn.cloneNode(true);
  ghostEl.className = `btn ${btn.dataset.rc} sort-ghost`;
  ghostEl.style.width = `${rect.width}px`;
  ghostEl.style.height = `${rect.height}px`;
  ghostEl.style.left = `${e.clientX - rect.width / 2}px`;
  ghostEl.style.top = `${e.clientY - rect.height / 2}px`;
  document.body.appendChild(ghostEl);
};

const onPointerMove = e => {
  if (!active || e.pointerId !== activePointerId || !ghostEl) return;
  e.preventDefault();
  const w = ghostEl.offsetWidth, h = ghostEl.offsetHeight;
  ghostEl.style.left = `${e.clientX - w / 2}px`;
  ghostEl.style.top = `${e.clientY - h / 2}px`;

  // 偵測手指或滑鼠下方懸停的另一張待歸位卡片
  ghostEl.style.display = 'none';
  const under = document.elementFromPoint(e.clientX, e.clientY);
  ghostEl.style.display = '';

  document.querySelectorAll('.btn.drag-over').forEach(b => b.classList.remove('drag-over'));
  const targetBtn = under && under.closest('.btn.sort-misplaced');
  if (targetBtn && targetBtn !== dragSourceBtn) {
    targetBtn.classList.add('drag-over');
  }
};

const onPointerUp = e => {
  if (!active || e.pointerId !== activePointerId) return;
  if (ghostEl) ghostEl.style.display = 'none';
  const under = document.elementFromPoint(e.clientX, e.clientY);
  const targetBtn = under && under.closest('.btn.sort-misplaced');

  handleDropOnTarget(targetBtn);
  cleanupDrag();
};

document.addEventListener('pointerdown', onPointerDown);
document.addEventListener('pointermove', onPointerMove, { passive: false });
document.addEventListener('pointerup', onPointerUp);
document.addEventListener('pointercancel', cleanupDrag);

export const startSortQuiz = () => {
  stopSortQuiz();
  const allBtns = Array.from(document.querySelectorAll('.chart .btn'));
  const eligible = allBtns.filter(b => !EXCLUDED_KANA.has(b.dataset.kana) && !EXCLUDED_KANA.has(b.dataset.disp));

  if (eligible.length < 4) {
    alert('目前頁面卡片數量不足以進行打亂練習 / Not enough cards on this page.');
    return;
  }

  // 記錄所有按鈕原本的正確假名與母音段色碼
  allBtns.forEach(b => {
    b.dataset.origKana = b.dataset.kana;
    b.dataset.origRc = b.dataset.rc;
  });

  // 隨機抽出最多 10 張卡片進行錯位打亂
  const shuffledAll = [...eligible].sort(() => Math.random() - 0.5);
  const chosen = shuffledAll.slice(0, Math.min(SORT_LIMIT, eligible.length));
  const deranged = derange(chosen);

  // 暫存原始快照後依序寫入打亂後的內容
  const snapshots = deranged.map(b => ({
    kana: b.dataset.kana, disp: b.dataset.disp, romaji: b.dataset.romaji,
    rc: b.dataset.rc, html: b.innerHTML, label: b.ariaLabel,
    hasAudio: b.classList.contains('has-audio')
  }));

  chosen.forEach((btn, i) => {
    const snap = snapshots[i];
    btn.dataset.kana = snap.kana;
    btn.dataset.disp = snap.disp;
    btn.dataset.romaji = snap.romaji;
    btn.dataset.rc = snap.rc;
    btn.innerHTML = snap.html;
    btn.ariaLabel = snap.label;
    btn.classList.toggle('has-audio', snap.hasAudio);
    ['a', 'i', 'u', 'e', 'o', 'n'].forEach(c => btn.classList.toggle(c, snap.rc === c));
    btn.classList.add('sort-misplaced');
  });

  active = true;
  moveCount = 0;
  solvedCount = 0;
  totalCount = chosen.length;

  document.body.classList.add('sort-mode');
  $('bSort').classList.add('active');
  $('qReplayBtn').classList.add('hidden');
  quizBar.classList.remove('hidden');
  updateStatus();
};

export const stopSortQuiz = (needRestore = false) => {
  if (timer) { clearTimeout(timer); timer = null; }
  cleanupDrag();
  stopAudio();

  if (active || needRestore) {
    // 若中途取消，透過重新渲染表格確保所有位置與顏色 100% 恢復原狀
    if (window.__rerenderChart) window.__rerenderChart();
  }

  active = false;
  document.body.classList.remove('sort-mode');
  $('bSort').classList.remove('active');
  $('qReplayBtn').classList.remove('hidden');
  quizBar.classList.add('hidden');
  quizModal.setAttribute('aria-hidden', 'true');
  quizModal.classList.remove('show');
};
