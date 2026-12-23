const btnMetaMap = new WeakMap();
export const registerBtnMeta = (btn, meta) => btnMetaMap.set(btn, meta);
export const getBtnMeta = btn => btnMetaMap.get(btn);

export const setupCardNavigation = ({ modal, card, getState, onNavigate, onClose }) => {
  const findNearestInDirection = dir => {
    const { actBtn } = getState();
    if (!actBtn) return null;
    const isPortrait = window.matchMedia('(orientation: portrait), (max-aspect-ratio: 1/1)').matches;
    let ci = Number(actBtn.dataset.ci);
    let ri = Number(actBtn.dataset.ri);

    let dCi = 0, dRi = 0;
    if (isPortrait) {
      if (dir === 'up') dCi = -1; else if (dir === 'down') dCi = 1;
      else if (dir === 'left') dRi = -1; else if (dir === 'right') dRi = 1;
    } else {
      if (dir === 'up') dRi = -1; else if (dir === 'down') dRi = 1;
      else if (dir === 'left') dCi = 1; else if (dir === 'right') dCi = -1;
    }

    for (let step = 1; step <= 16; step++) {
      ci += dCi;
      ri += dRi;
      if (ci < 0 || ri < 0) break;
      const target = document.querySelector(`.chart .btn[data-ci="${ci}"][data-ri="${ri}"]`);
      if (target) return { targetBtn: target, steps: step };
    }
    return null;
  };

  const triggerShake = () => {
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
  };

  const go = dir => {
    const { anim } = getState();
    if (anim || !modal.classList.contains('show')) return;
    const found = findNearestInDirection(dir);
    if (!found) return triggerShake();
    const nextMeta = btnMetaMap.get(found.targetBtn);
    if (nextMeta) onNavigate(found.targetBtn, nextMeta, dir, found.steps);
  };

  document.addEventListener('keydown', e => {
    if (!modal.classList.contains('show')) return;
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (e.key === 'Escape') return onClose();
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (map[e.key]) { e.preventDefault(); go(map[e.key]); }
  });

  let sx = 0, sy = 0, valid = false;
  card.addEventListener('touchstart', e => {
    if (e.target.closest('#gridSquare') || e.target.tagName === 'INPUT') { valid = false; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; valid = true;
  }, { passive: true });

  card.addEventListener('touchend', e => {
    if (!valid) return; valid = false;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 42) return;
    if (Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 'right' : 'left');
    else go(dy < 0 ? 'down' : 'up');
  }, { passive: true });
};
