import { romajiMap, specialNotes } from './data.js';
import { toKata, playAudio, stopAudio, checkAudio } from './media.js';
import { setTraceMode, setupTraceGrid } from './trace.js';
import { renderWordsSection } from './words.js';
import { setupCardNavigation } from './card-nav.js';

const $ = id => document.getElementById(id);
const modal = $('modal'), card = $('card'), swapBtn = $('swapBtn'), cardSpkBtn = $('cardSpkBtn');
let actBtn = null, anim = false, curData = null, cardKata = false;

const flipPos = (b, c) => {
  const br = b.getBoundingClientRect(), cr = c.getBoundingClientRect();
  return `translate(${br.left + br.width/2 - cr.left - cr.width/2}px, ${br.top + br.height/2 - cr.top - cr.height/2}px) scale(${br.width/cr.width}, ${br.height/cr.height})`;
};

const renderCardContent = (instant = false) => {
  const { item, rc, isSpecial } = curData;
  const dispChar = isSpecial ? item[0] : (cardKata ? toKata(item[0]) : item[0]);

  card.className = `card ${rc}`;
  $('big').textContent = dispChar;
  $('cardRomaji').textContent = romajiMap[item[0]] || '';

  const note = specialNotes[item[0]], noteBox = $('cardNote');
  if (note) {
    const useKata = cardKata && note.kataDesc;
    $('noteCat').textContent = `★ ${useKata ? note.kataCat : note.cat}`;
    $('noteDesc').textContent = useKata ? note.kataDesc : note.desc;
    noteBox.classList.remove('hidden');
  } else {
    noteBox.classList.add('hidden');
  }

  renderWordsSection({ item, rc, isSpecial, cardKata }, instant);
  if (!$('traceBox').classList.contains('hidden')) setupTraceGrid(dispChar);
};

const syncMainSpeaker = item => {
  cardSpkBtn.classList.add('hidden');
  cardSpkBtn.classList.remove('has-audio');
  checkAudio(item[0], cardSpkBtn);
};

export const openCard = ({ btn, rc, item, isKata, isSpecial }) => {
  if (anim) return; anim = true;
  actBtn = btn; curData = { item, rc, isSpecial }; cardKata = isKata;

  swapBtn.classList.toggle('hidden', isSpecial);
  syncMainSpeaker(item);
  playAudio(item[0]);
  setTraceMode(false);
  $('wordActions').classList.remove('hidden');
  renderCardContent(false);

  card.style.transition = 'none'; card.style.opacity = '0.4';
  modal.setAttribute('aria-hidden', 'false'); modal.classList.add('show');
  card.style.transform = flipPos(btn, card);

  requestAnimationFrame(() => requestAnimationFrame(() => {
    card.style.transition = 'transform 0.42s cubic-bezier(0.22,1,0.36,1), opacity 0.25s';
    card.style.transform = 'translate(0,0) scale(1)'; card.style.opacity = '1';
    setTimeout(() => anim = false, 420);
  }));
};

export const closeCard = () => {
  stopAudio();
  if (anim || !modal.classList.contains('show')) return; anim = true;
  modal.setAttribute('aria-hidden', 'true'); modal.classList.remove('show');
  if (actBtn) {
    card.style.transition = 'transform 0.36s cubic-bezier(0.4,0,0.2,1), opacity 0.32s';
    card.style.transform = flipPos(actBtn, card); card.style.opacity = '0';
  }
  setTimeout(() => { card.style.transition = 'none'; card.style.transform = ''; anim = false; }, 360);
};

setupCardNavigation({
  modal, card,
  getState: () => ({ actBtn, anim }),
  onClose: closeCard,
  onNavigate: (targetBtn, nextMeta, dir) => {
    anim = true;
    const outX = dir === 'left' ? -70 : dir === 'right' ? 70 : 0;
    const outY = dir === 'up' ? -60 : dir === 'down' ? 60 : 0;
    card.style.transition = 'transform 0.16s ease-in, opacity 0.14s ease-in';
    card.style.transform = `translate(${outX}px, ${outY}px) scale(0.95)`; card.style.opacity = '0.2';

    setTimeout(() => {
      actBtn = targetBtn; curData = nextMeta;
      syncMainSpeaker(curData.item);
      playAudio(curData.item[0]);
      renderCardContent(true);

      card.style.transition = 'none';
      card.style.transform = `translate(${-outX}px, ${-outY}px) scale(0.95)`;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        card.style.transition = 'transform 0.22s cubic-bezier(0.22,1,0.36,1), opacity 0.18s ease-out';
        card.style.transform = 'translate(0,0) scale(1)'; card.style.opacity = '1';
        setTimeout(() => anim = false, 220);
      }));
    }, 160);
  }
});

cardSpkBtn.onclick = e => { e.stopPropagation(); if (curData && cardSpkBtn.classList.contains('has-audio')) playAudio(curData.item[0]); };

swapBtn.onclick = e => {
  e.stopPropagation();
  if (anim || !curData || curData.isSpecial) return; anim = true;
  cardKata = !cardKata;
  card.style.transition = 'transform 0.22s ease-in'; card.classList.add('card-flip');
  setTimeout(() => {
    renderCardContent(true); playAudio(curData.item[0]);
    card.style.transition = 'transform 0.26s cubic-bezier(0.22,1,0.36,1)'; card.classList.remove('card-flip');
    setTimeout(() => anim = false, 260);
  }, 220);
};

modal.onclick = closeCard;
