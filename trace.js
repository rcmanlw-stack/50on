const $ = id => document.getElementById(id);
const penBtn = $('penBtn'), wordsBox = $('words'), traceBox = $('traceBox');
const gridSquare = $('gridSquare'), cardHint = $('cardHint');

let isTraceMode = false, drawing = false, canvas = null, ctx = null;

// 判斷是否為日文小假名（拗音與特殊拗音的第二個字）
const isSmallKana = ch => 'ゃゅょぁぃぅぇぉャュョァィゥェォ'.includes(ch);

export const setupTraceGrid = text => {
  const chars = Array.from(text);
  gridSquare.innerHTML = '';
  gridSquare.className = `grid-wrap${chars.length > 1 ? ' double' : ''}`;

  // 依據假名數量建立對應個數的十字方格
  chars.forEach(ch => {
    const cell = document.createElement('div');
    cell.className = 'grid-cell';
    const guide = document.createElement('div');
    guide.className = `guide-kana${isSmallKana(ch) ? ' small-kana' : ''}`;
    guide.textContent = ch;
    cell.appendChild(guide);
    gridSquare.appendChild(cell);
  });

  // 建立覆蓋在所有方格上方的手寫畫布
  canvas = document.createElement('canvas');
  canvas.id = 'traceCanvas';
  gridSquare.appendChild(canvas);
  ctx = canvas.getContext('2d');

  // 綁定手寫事件
  const getPos = e => {
    const r = canvas.getBoundingClientRect(), pt = e.touches ? e.touches[0] : e;
    return { x: pt.clientX - r.left, y: pt.clientY - r.top };
  };
  const start = e => { e.stopPropagation(); drawing = true; const { x, y } = getPos(e); ctx.beginPath(); ctx.moveTo(x, y); };
  const move = e => { if (!drawing) return; e.preventDefault(); e.stopPropagation(); const { x, y } = getPos(e); ctx.lineTo(x, y); ctx.stroke(); };

  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('touchstart', start, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });

  // 計算實際渲染尺寸並設定 100% 字級
  requestAnimationFrame(() => {
    const wrapW = gridSquare.clientWidth;
    const wrapH = gridSquare.clientHeight;
    const cellSize = gridSquare.querySelector('.grid-cell').clientWidth;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = wrapW * dpr;
    canvas.height = wrapH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(5, cellSize * 0.042);

    gridSquare.querySelectorAll('.guide-kana').forEach(g => {
      g.style.fontSize = `${cellSize}px`;
    });
  });
};

export const setTraceMode = enable => {
  isTraceMode = enable;
  penBtn.classList.toggle('active', enable);
  penBtn.textContent = enable ? '📖' : '✏️';
  penBtn.title = enable ? '返回詞彙例子 / Back to Words' : '切換臨摹練習 / Practice Writing';
  $('big').classList.toggle('compact', enable);
  wordsBox.classList.toggle('hidden', enable);
  traceBox.classList.toggle('hidden', !enable);

  cardHint.innerHTML = enable
    ? '點擊左上角 📖 返回單字，點空白處或 Esc 關閉<br>Tap 📖 for words • Tap outside or Esc to close'
    : '點擊單字聽發音，點左上角 ✏️ 練習寫字<br>Tap word to listen • Tap ✏️ to practice writing';

  if (enable) setupTraceGrid($('big').textContent);
};

window.addEventListener('mouseup', e => { if (drawing) { e.stopPropagation(); drawing = false; } });
window.addEventListener('touchend', e => { if (drawing) { e.stopPropagation(); drawing = false; } });

penBtn.onclick = e => { e.stopPropagation(); setTraceMode(!isTraceMode); };
$('clearBtn').onclick = e => { e.stopPropagation(); setupTraceGrid($('big').textContent); };
traceBox.onclick = e => e.stopPropagation();
