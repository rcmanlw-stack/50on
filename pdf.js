import { romajiMap, kanaData } from './data.js';
import { toKata } from './media.js';

const catTitles = {
  seion: '清音 Basic',
  dakuon: '濁音・半濁音 Voiced',
  yoon: '拗音 Combo',
  special1: '特殊拗音① Special 1',
  special2: '特殊拗音② Special 2'
};

const isSmallKana = ch => 'ゃゅょぁぃぅぇぉャュョァィゥェォ'.includes(ch);

// 將本地字體預先轉為 Data URL，確保 about:blank 列印視窗 100% 載入字體不退回黑體
const fontDataCache = new Map();
const loadFontDataUrl = async (relPath, mime) => {
  if (fontDataCache.has(relPath)) return fontDataCache.get(relPath);
  try {
    const res = await fetch(relPath);
    if (!res.ok) return new URL(relPath, window.location.href).href;
    const blob = await res.blob();
    const typedBlob = new Blob([blob], { type: mime });
    const dataUrl = await new Promise(resolve => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(typedBlob);
    });
    fontDataCache.set(relPath, dataUrl);
    return dataUrl;
  } catch (e) {
    return new URL(relPath, window.location.href).href;
  }
};

export const exportPracticePDF = async (isKata, curCat, curFont = 'klee') => {
  const cols = kanaData[curCat];
  if (!cols) return;

  // 先同步開啟視窗（避免非同步 fetch 後被瀏覽器阻擋彈窗）
  const win = window.open('', '_blank');
  if (!win) {
    alert('請允許瀏覽器開啟彈出視窗以產生 PDF 字帖 / Please allow pop-ups to generate the PDF.');
    return;
  }
  win.document.write('<p style="font-family:sans-serif;padding:20px;">字帖產生中，正在載入字體... / Generating PDF...</p>');

  const isKyo = curFont === 'kyokasho';
  const path400 = isKyo ? './fonts/UDDigiKyokashoN-R.ttc' : './fonts/kleeone-400.woff2';
  const path600 = isKyo ? './fonts/UDDigiKyokashoN-B.ttc' : './fonts/kleeone-600.woff2';
  const fontFmt = isKyo ? 'truetype' : 'woff2';
  const mime = isKyo ? 'font/collection' : 'font/woff2';

  const [font400, font600] = await Promise.all([
    loadFontDataUrl(path400, mime),
    loadFontDataUrl(path600, mime)
  ]);

  const items = [];
  cols.forEach(col => {
    col.forEach(item => {
      if (!item) return;
      const char = curCat.startsWith('special') ? item[0] : (isKata ? toKata(item[0]) : item[0]);
      const romaji = romajiMap[item[0]] || '';
      items.push({ char, romaji });
    });
  });

  const isDoubleMode = items.some(it => Array.from(it.char).length > 1);
  const unitsPerRow = isDoubleMode ? 6 : 9;
  const rowsPerPage = isDoubleMode ? 11 : 10;

  const modeTitle = isKata ? 'カタカナ（片假名 Katakana）' : 'ひらがな（平假名 Hiragana）';
  const subTitle = catTitles[curCat] || '';
  const fileName = `50音臨摹字帖_${isKata ? '片假名' : '平假名'}_${curCat}`;

  const pages = [];
  for (let i = 0; i < items.length; i += rowsPerPage) {
    pages.push(items.slice(i, i + rowsPerPage));
  }

  const renderSingleCell = (char, romaji, idx) => {
    if (idx === 0) return `<div class="cell solid"><span class="romaji">${romaji}</span><span class="ch">${char}</span></div>`;
    if (idx >= 1 && idx <= 3) return `<div class="cell trace"><span class="ch">${char}</span></div>`;
    return `<div class="cell blank"></div>`;
  };

  const renderDoublePair = (char, romaji, idx) => {
    const chars = Array.from(char);
    const c1 = chars[0] || '';
    const c2 = chars[1] || '';
    const state = idx === 0 ? 'solid' : (idx >= 1 && idx <= 2 ? 'trace' : 'blank');

    const inner1 = state !== 'blank' ? `<span class="ch">${c1}</span>` : '';
    const inner2 = state !== 'blank' && c2 ? `<span class="ch ${isSmallKana(c2) ? 'small-kana' : ''}">${c2}</span>` : '';
    const romajiTag = idx === 0 ? `<span class="romaji">${romaji}</span>` : '';

    return `
      <div class="pair ${state}">
        <div class="cell left">${romajiTag}${inner1}</div>
        <div class="cell right">${inner2}</div>
      </div>
    `;
  };

  const pagesHtml = pages.map((pageItems, pIdx) => `
    <div class="sheet">
      <div class="sheet-head">
        <div class="sheet-title">${modeTitle} — ${subTitle}</div>
        <div class="sheet-info">名前 Name: _____________ &nbsp; 日付 Date: ___/___ &nbsp; (${pIdx + 1}/${pages.length})</div>
      </div>
      <div class="rows">
        ${pageItems.map(({ char, romaji }) => {
          const units = Array.from({ length: unitsPerRow }, (_, idx) =>
            isDoubleMode ? renderDoublePair(char, romaji, idx) : renderSingleCell(char, romaji, idx)
          ).join('');
          return `<div class="row ${isDoubleMode ? 'double-row' : 'single-row'}">${units}</div>`;
        }).join('')}
      </div>
    </div>
  `).join('');

  win.document.open();
  win.document.write(`<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<title>${fileName}</title>
<style>
  @font-face {
    font-family: 'LocalFont';
    src: url('${font400}') format('${fontFmt}');
    font-weight: 400;
    font-style: normal;
  }
  @font-face {
    font-family: 'LocalFont';
    src: url('${font600}') format('${fontFmt}');
    font-weight: 600 700;
    font-style: normal;
  }
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; font-family: 'LocalFont', 'UD Digi Kyokasho N-R', cursive, sans-serif; background: #e2e8f0; color: #1e293b; }
  .toolbar { position: sticky; top: 0; background: #1e293b; color: #fff; padding: 10px 20px; display: flex; justify-content: space-between; align-items: center; z-index: 10; font-family: sans-serif; font-size: 14px; }
  .toolbar button { background: #38bdf8; color: #0f172a; border: none; padding: 8px 18px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 14px; }

  .sheet { width: 190mm; height: 277mm; margin: 14px auto; background: #fff; padding: 8mm; box-shadow: 0 4px 16px rgba(0,0,0,0.12); display: flex; flex-direction: column; page-break-after: always; break-after: page; }
  .sheet:last-child { page-break-after: auto; break-after: auto; }
  .sheet-head { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #334155; padding-bottom: 4px; margin-bottom: 8px; flex-shrink: 0; white-space: nowrap; }
  .sheet-title { font-size: 13.5pt; font-weight: 600; }
  .sheet-info { font-size: 9pt; color: #475569; }

  .rows { flex: 1; display: flex; flex-direction: column; justify-content: space-between; }
  .row { display: grid; grid-template-columns: repeat(${unitsPerRow}, minmax(0, 1fr)); break-inside: avoid; page-break-inside: avoid; }
  .single-row { gap: 3px; }
  .double-row { gap: 4px; }

  .pair { display: grid; grid-template-columns: 1fr 1fr; border: 1.2px solid #64748b; overflow: hidden; }
  .pair.solid { background: #f8fafc; border-color: #334155; }
  .pair .cell { border: none; }
  .pair .cell.left { border-right: 0.8px dashed #94a3b8; }

  .cell { position: relative; aspect-ratio: 1 / 1; border: 1.2px solid #64748b; overflow: hidden; }
  .cell::before { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; border-left: 0.7px dashed #cbd5e1; transform: translateX(-50%); }
  .cell::after { content: ''; position: absolute; top: 50%; left: 0; right: 0; border-top: 0.7px dashed #cbd5e1; transform: translateY(-50%); }
  .cell.solid { background: #f8fafc; border-color: #334155; }

  .romaji { position: absolute; top: 1.5px; left: 2.5px; font-size: ${isDoubleMode ? '6pt' : '6.5pt'}; color: #475569; line-height: 1; z-index: 2; }
  .ch { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; z-index: 1; font-size: ${isDoubleMode ? '34pt' : '48pt'}; font-weight: 600; line-height: 1; transform: translateY(${isKyo ? '8%' : '-6%'}); }
  .trace .ch { font-weight: 400; color: #cbd5e1; }
  .solid .ch { color: #0f172a; }
  .ch.small-kana { transform: translate(-8%, ${isKyo ? '20%' : '6%'}) scale(0.72); }

  @media print {
    body { background: #fff; }
    .toolbar { display: none; }
    .sheet { margin: 0; box-shadow: none; width: 100%; height: 277mm; padding: 0; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <span>提示：在列印視窗中選擇「另存為 PDF / Save as PDF」即可下載檔案</span>
    <button onclick="window.print()">🖨️ 儲存為 PDF / 列印 Print</button>
  </div>
  ${pagesHtml}
  <script>
    const triggerPrint = () => {
      if (window.__printed) return;
      window.__printed = true;
      window.print();
    };
    Promise.allSettled([
      document.fonts.ready,
      document.fonts.load('600 48pt "LocalFont"'),
      document.fonts.load('400 48pt "LocalFont"')
    ]).then(() => setTimeout(triggerPrint, 200));
    setTimeout(triggerPrint, 1000);
  </script>
</body>
</html>`);
  win.document.close();
};
