import { themes } from './data.js';
import { playAudio, checkAudio, loadPic } from './media.js';

const STORAGE_KEY = '50on_custom_words_v1';
const MAX_LEN = 12;
const MAX_EXTRA = 2;

const $ = id => document.getElementById(id);
const wordsBox = $('words'), wordActions = $('wordActions'), addRow = $('addRow');
const wordInput = $('wordInput'), openAddBtn = $('openAddBtn'), resetGroup = $('resetGroup');

let curCtx = null, onUpdateCallback = null;

const loadStore = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; } catch (e) { return {}; }
};
const saveStore = s => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch (e) {}
};

const getKey = () => `${curCtx.item[0]}_${(curCtx.isSpecial || curCtx.cardKata) ? 'kata' : 'hira'}`;
const getDef = () => {
  const { item, isSpecial, cardKata } = curCtx;
  return [...((isSpecial || cardKata) ? (item[2].length ? item[2] : item[1]) : item[1])];
};

const getEntry = () => {
  const saved = loadStore()[getKey()], def = getDef();
  return {
    base: saved && Array.isArray(saved.base) ? [...saved.base] : [...def],
    extra: saved && Array.isArray(saved.extra) ? [...saved.extra] : [],
    def
  };
};

const setEntry = (base, extra) => {
  const store = loadStore(), def = getDef();
  const sameBase = base.length === def.length && base.every((v, i) => v === def[i]);
  if (sameBase && extra.length === 0) delete store[getKey()];
  else store[getKey()] = { base, extra };
  saveStore(store);
};

export const renderWordsSection = (ctx, instant = false, onUpdate = null) => {
  curCtx = ctx;
  if (onUpdate) onUpdateCallback = onUpdate;

  const { rc } = ctx;
  const { base, extra, def } = getEntry();
  const list = [
    ...base.map((text, idx) => ({ text, type: 'base', idx, mod: text !== def[idx] })),
    ...extra.map((text, idx) => ({ text, type: 'extra', idx, mod: true }))
  ];

  addRow.classList.add('hidden');
  wordInput.value = '';
  openAddBtn.textContent = `＋ 新增生詞 (${extra.length}/${MAX_EXTRA})`;
  openAddBtn.classList.toggle('hidden', extra.length >= MAX_EXTRA);

  const baseChanged = base.some((v, i) => v !== def[i]);
  resetGroup.classList.toggle('hidden', !baseChanged && extra.length === 0);
  $('resetDefBtn').classList.toggle('hidden', !baseChanged);

  wordsBox.innerHTML = '';
  wordsBox.classList.toggle('dense', list.length > 3);

  list.forEach((entry, i) => {
    const we = document.createElement('div');
    we.className = `word${entry.mod ? ' is-custom' : ''}`;
    const delay = instant ? (0.03 + i * 0.06) : (0.25 + i * 0.12);
    we.style.cssText = `--c:${themes[rc][0]};--bg:${themes[rc][1]};animation-delay:${delay}s`;

    we.innerHTML = `
      <span class="word-left"><span class="spk">🔊</span><span class="w-text">${entry.text}</span></span>
      <div class="word-tools">
        <button type="button" class="w-tool-btn edit" title="修改生詞 / Edit">✎</button>
        ${entry.type === 'extra' ? '<button type="button" class="w-tool-btn del" title="刪除生詞 / Delete">✕</button>' : ''}
      </div>
      <div class="word-pic"></div>
    `;

    checkAudio(entry.text, we, entry.mod);
    loadPic(entry.text, we.querySelector('.word-pic'));

    we.onclick = e => {
      e.stopPropagation();
      if (!we.querySelector('input') && we.classList.contains('has-audio')) playAudio(entry.text, entry.mod);
    };

    we.querySelector('.edit').onclick = e => {
      e.stopPropagation();
      if (we.querySelector('input')) return;
      const inp = Object.assign(document.createElement('input'), {
        type: 'text', className: 'inline-edit-input', maxLength: MAX_LEN, value: entry.text
      });
      we.querySelector('.w-text').replaceWith(inp);
      inp.focus(); inp.select();

      const commit = () => {
        const val = inp.value.trim().slice(0, MAX_LEN);
        if (val && val !== entry.text) {
          const c = getEntry();
          if (entry.type === 'base') c.base[entry.idx] = val; else c.extra[entry.idx] = val;
          setEntry(c.base, c.extra);
        }
        renderWordsSection(curCtx, true);
      };
      inp.onclick = ev => ev.stopPropagation();
      inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') commit(); if (ev.key === 'Escape') renderWordsSection(curCtx, true); };
      inp.onblur = commit;
    };

    const del = we.querySelector('.del');
    if (del) del.onclick = e => {
      e.stopPropagation();
      const c = getEntry(); c.extra.splice(entry.idx, 1); setEntry(c.base, c.extra);
      renderWordsSection(curCtx, true);
    };

    wordsBox.appendChild(we);
  });
};

wordActions.onclick = e => e.stopPropagation();
openAddBtn.onclick = () => { addRow.classList.remove('hidden'); openAddBtn.classList.add('hidden'); wordInput.focus(); };
$('cancelWordBtn').onclick = () => renderWordsSection(curCtx, true);

const addWord = () => {
  const val = wordInput.value.trim().slice(0, MAX_LEN);
  if (val) {
    const c = getEntry();
    if (c.extra.length < MAX_EXTRA) { c.extra.push(val); setEntry(c.base, c.extra); }
  }
  renderWordsSection(curCtx, true);
};

$('saveWordBtn').onclick = addWord;
wordInput.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') addWord(); if (e.key === 'Escape') renderWordsSection(curCtx, true); };
$('resetDefBtn').onclick = () => { const c = getEntry(); setEntry(c.def, c.extra); renderWordsSection(curCtx, true); };
$('resetAllBtn').onclick = () => { const s = loadStore(); delete s[getKey()]; saveStore(s); renderWordsSection(curCtx, true); };

$('penBtn').addEventListener('click', () => requestAnimationFrame(() => {
  wordActions.classList.toggle('hidden', !$('traceBox').classList.contains('hidden'));
}));
