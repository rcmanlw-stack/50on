import { rows5, rows3, romajiMap, specialNotes, kanaData } from './data.js';
import { toKata, playAudio, stopAudio, checkAudio } from './media.js';
import { openCard } from './card.js';
import { registerBtnMeta } from './card-nav.js';
import { exportPracticePDF } from './pdf.js';
import { isQuizActive, startQuiz, stopQuiz, handleQuizCardClick } from './quiz.js';
import { isSortActive, startSortQuiz, stopSortQuiz } from './sort-quiz.js';

const STORAGE_KEY = '50on_state_v3';
const isSpecCat = cat => cat === 'special1' || cat === 'special2';

const loadState = () => {
  const sysDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved.isKata === 'boolean' && kanaData[saved.curCat]) {
      if (!saved.isKata && isSpecCat(saved.curCat)) saved.curCat = 'seion';
      return {
        isKata: saved.isKata,
        curCat: saved.curCat,
        dark: typeof saved.dark === 'boolean' ? saved.dark : sysDark,
        font: saved.font === 'kyokasho' ? 'kyokasho' : 'klee'
      };
    }
  } catch (e) {}
  return { isKata: false, curCat: 'seion', dark: sysDark, font: 'klee' };
};

const saveState = () => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ isKata, curCat, dark, font })); } catch (e) {}
};

let { isKata, curCat, dark, font } = loadState();
const $ = id => document.getElementById(id), chart = $('chart');

const applyTheme = () => {
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  $('metaThemeColor').setAttribute('content', dark ? '#0f172a' : '#f4f6f8');
  const bTheme = $('bTheme');
  bTheme.setAttribute('aria-pressed', String(dark));
  bTheme.innerHTML = dark ? '☀️ 日間<small>Light</small>' : '🌙 夜間<small>Dark</small>';
};

const applyFont = () => {
  document.documentElement.setAttribute('data-font', font);
  const bFont = $('bFont');
  const isKyo = font === 'kyokasho';
  bFont.innerHTML = isKyo ? '🖋️ 教科書体<small>UD Digi</small>' : '🖋️ 手寫體<small>Klee One</small>';
};

const syncUI = () => {
  const isSpec = isSpecCat(curCat);
  $('bH').classList.toggle('active', !isKata);
  $('bH').setAttribute('aria-pressed', String(!isKata));
  $('bK').classList.toggle('active', isKata);
  $('bK').setAttribute('aria-pressed', String(isKata));
  document.querySelectorAll('.spec-btn').forEach(b => b.classList.toggle('hidden', !isKata));
  document.querySelectorAll('.sub-btn').forEach(b => {
    const active = b.dataset.cat === curCat;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  // 特殊拗音①與②不提供遊戲練習，自動隱藏聽音練習與拼圖歸位按鈕
  $('bQuiz').classList.toggle('hidden', isSpec);
  $('bSort').classList.toggle('hidden', isSpec);
};

const renderChart = (doFlip = false) => {
  chart.innerHTML = '';
  const cols = kanaData[curCat];
  const rMap = curCat === 'yoon' ? rows3 : rows5;

  cols.forEach((col, ci) => {
    const cEl = Object.assign(document.createElement('div'), { className: 'col' });
    col.forEach((item, ri) => {
      if (!item) return cEl.appendChild(Object.assign(document.createElement('div'), { className: 'empty' }));
      const rc = (curCat === 'seion' && ci === 10) ? 'n' : rMap[ri];
      const dispChar = isSpecCat(curCat) ? item[0] : (isKata ? toKata(item[0]) : item[0]);
      const romaji = romajiMap[item[0]] || '';
      const note = specialNotes[item[0]];
      const noteTag = note ? (isKata && note.kataTag ? note.kataTag : note.tag) : '';
      const noteCat = note ? (isKata && note.kataCat ? note.kataCat : note.cat) : '';

      const btn = Object.assign(document.createElement('button'), {
        type: 'button',
        className: `btn ${rc}${dispChar.length > 1 ? ' multi' : ''}`,
        ariaLabel: `${dispChar} (${romaji})${noteCat ? ' - ' + noteCat : ''}`,
        innerHTML: `<span class="cell-spk" title="播放發音 / Play">🔊</span><span class="kana">${dispChar}</span><span class="romaji">${romaji}</span>${noteTag ? `<span class="note-tag">${noteTag}</span>` : ''}`
      });

      btn.dataset.ci = ci;
      btn.dataset.ri = ri;
      btn.dataset.rc = rc;
      btn.dataset.kana = item[0];
      btn.dataset.disp = dispChar;
      btn.dataset.romaji = romaji;

      const meta = { rc, item, isSpecial: isSpecCat(curCat) };
      registerBtnMeta(btn, meta);
      checkAudio(item[0], btn);

      const spk = btn.querySelector('.cell-spk');
      spk.addEventListener('click', e => {
        e.stopPropagation();
        if (isSortActive()) return;
        if (isQuizActive()) return handleQuizCardClick(btn);
        if (btn.classList.contains('has-audio')) playAudio(item[0]);
      });

      if (doFlip) {
        btn.classList.add('flip');
        setTimeout(() => btn.classList.remove('flip'), 40 + (ci * 5 + ri) * 8);
      }

      btn.onclick = () => {
        if (isSortActive()) return;
        if (isQuizActive()) return handleQuizCardClick(btn);
        openCard({ btn, rc, item, isKata, isSpecial: isSpecCat(curCat) });
      };
      cEl.appendChild(btn);
    });
    chart.appendChild(cEl);
  });
};

// 提供給拼圖歸位練習在取消或重來時還原表格
window.__rerenderChart = () => renderChart(false);

const setMode = k => {
  if (isQuizActive()) stopQuiz();
  if (isSortActive()) stopSortQuiz(false);
  stopAudio();
  if (isKata === k) return;
  isKata = k;
  if (!k && isSpecCat(curCat)) curCat = 'seion';
  syncUI();
  saveState();
  renderChart(true);
};

$('bH').onclick = () => setMode(false);
$('bK').onclick = () => setMode(true);
$('bTheme').onclick = () => { dark = !dark; applyTheme(); saveState(); };
$('bFont').onclick = () => { font = font === 'klee' ? 'kyokasho' : 'klee'; applyFont(); saveState(); };
$('bPdf').onclick = () => exportPracticePDF(isKata, curCat, font);

$('bQuiz').onclick = () => {
  if (isSortActive()) stopSortQuiz(true);
  isQuizActive() ? stopQuiz() : startQuiz();
};

$('bSort').onclick = () => {
  if (isQuizActive()) stopQuiz();
  isSortActive() ? stopSortQuiz(true) : startSortQuiz();
};

document.querySelectorAll('.sub-btn').forEach(btn => {
  btn.onclick = () => {
    if (isQuizActive()) stopQuiz();
    if (isSortActive()) stopSortQuiz(false);
    stopAudio();
    if (curCat === btn.dataset.cat) return;
    curCat = btn.dataset.cat;
    syncUI();
    saveState();
    renderChart(true);
  };
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
// 手機漢堡目錄抽屜開關控制
const drawer = $('mobileDrawer'), backdrop = $('drawerBackdrop'), bMenu = $('bMenu');
const toggleDrawer = open => {
  drawer.classList.toggle('open', open);
  backdrop.classList.toggle('hidden', !open);
  bMenu.setAttribute('aria-expanded', String(open));
};
bMenu.onclick = () => toggleDrawer(!drawer.classList.contains('open'));
$('bDrawerClose').onclick = () => toggleDrawer(false);
backdrop.onclick = () => toggleDrawer(false);
// 點擊抽屜內的動作按鈕（臨摹字帖、聽音練習、拼圖歸位）時自動收合抽屜
['bPdf', 'bQuiz', 'bSort'].forEach(id => {
  $(id).addEventListener('click', () => toggleDrawer(false));
});

applyTheme();
applyFont();
syncUI();
renderChart();
