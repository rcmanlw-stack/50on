export const toKata = s => s.replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
export const toHira = s => s.replace(/[\u30A1-\u30F6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

const iconMap = {
  'あい':'❤️','あか':'🔴','あし':'🦶','いえ':'🏠','いし':'🪨','いと':'🧵','うえ':'⬆️','うち':'🏡','うしろ':'🔙',
  'え':'🖼️','えき':'🚉','えんぴつ':'✏️','おと':'🔊','おに':'👹','おかし':'🍬','かさ':'☂️','かお':'😊','かみ':'📄',
  'きた':'🧭','きせき':'✨','きそ':'🧱','くち':'👄','くし':'🪮','くつ':'👞','いけ':'🏞️','けしごむ':'🧽','とけい':'⏰',
  'こえ':'🗣️','こめ':'🍚','ねこ':'🐱','さかな':'🐟','さくら':'🌸','あさ':'🌅','しお':'🧂','しろ':'⬜','ほし':'⭐',
  'すし':'🍣','すいか':'🍉','いす':'🪑','せかい':'🌍','せなか':'🧍','せんせい':'👩‍🏫','そら':'☁️','そと':'🏞️','うそ':'🤥',
  'たこ':'🐙','たまご':'🥚','うた':'🎵','ちず':'🗺️','ちち':'👨','つき':'🌙','つくえ':'🖥️','なつ':'☀️',
  'てがみ':'✉️','てんき':'🌤️','ちかてつ':'🚇','とり':'🐦','ともだち':'🤝','ひと':'🧑','なまえ':'📛','はな':'🌼',
  'にく':'🥩','にじ':'🌈','くに':'🗾','いぬ':'🐶','ぬの':'🧣','ぬりえ':'🖍️','ねだん':'🏷️','おかね':'💴',
  'のり':'🍙','のみもの':'🥤','きのこ':'🍄','はし':'🥢','はは':'👩','ひこうき':'✈️','あさひ':'🌄',
  'ふね':'🚢','ふゆ':'❄️','さいふ':'👛','へや':'🚪','へび':'🐍','おへそ':'👶','ほん':'📖','えほん':'📚',
  'まど':'🪟','まち':'🏙️','くるま':'🚗','みず':'💧','みみ':'👂','うみ':'🌊','むし':'🐛','むら':'🏘️','ねむい':'😪',
  'めがね':'👓','あめ':'🌧️','ゆめ':'💭','もり':'🌲','もも':'🍑','くも':'☁️','やま':'⛰️','やさい':'🥬',
  'ゆき':'⛄','よる':'🌃','よこ':'↔️','たいよう':'🌞','らいねん':'📅','りんご':'🍎','くすり':'💊',
  'さる':'🐒','れきし':'🏛️','れんしゅう':'✍️','かれ':'👦','いろ':'🎨','くろ':'⬛','わたし':'🙋','かわ':'🏞️','でんわ':'📞',
  'ほんをよむ':'📖','みずをのむ':'🥤','てをあらう':'🧼','ぱん':'🍞','でんしゃ':'🚃',
  'アイス':'🍦','アニメ':'🎬','アメリカ':'🗽','インク':'🖋️','イチゴ':'🍓','トイレ':'🚽','ウール':'🧶','マウス':'🖱️','ニュース':'📰',
  'エアコン':'❄️','エレベーター':'🛗','カフェ':'☕','オレンジ':'🍊','オイル':'🛢️','タオル':'🧣','カメラ':'📷','カレー':'🍛',
  'キロ':'⚖️','ギター':'🎸','ケーキ':'🍰','クラス':'🏫','クラブ':'♣️','ミルク':'🥛','ゲーム':'🎮','チケット':'🎫',
  'コーヒー':'☕','コップ':'🥛','コンビニ':'🏪','サラダ':'🥗','サッカー':'⚽','サイズ':'📏','シャツ':'👕','ジュース':'🧃','タクシー':'🚕',
  'スマホ':'📱','スープ':'🍲','バス':'🚌','セーター':'🧶','セット':'📦','ゼロ':'0️⃣','ソファ':'🛋️','ソフト':'🍦','ソース':'🥫',
  'チーズ':'🧀','チーム':'👥','ツアー':'🧳','ブーツ':'👢','テレビ':'📺','テーブル':'🪑','テニス':'🎾','トマト':'🍅','ノート':'📓',
  'ナイフ':'🔪','バナナ':'🍌','ツナ':'🐟','ヌードル':'🍜','カヌー':'🛶','スヌーピー':'🐶','ネクタイ':'👔','ネット':'🌐','マネー':'💰',
  'ピアノ':'🎹','モノレール':'🚝','ハム':'🍖','ハンバーガー':'🍔','ヒント':'💡','ヒーロー':'🦸','フルーツ':'🍇','フォーク':'🍴',
  'ヘルメット':'⛑️','ペン':'🖊️','ページ':'📄','ホテル':'🏨','ホーム':'🚉','ボール':'⚽','マスク':'😷','ミニ':'🤏',
  'ムード':'🕯️','メニュー':'📋','メモ':'📝','モデル':'💃','レモン':'🍋','ヤード':'📐','ダイヤ':'💎','タイヤ':'🛞',
  'ユーモア':'😆','ヨーグルト':'🥣','ヨット':'⛵','クレヨン':'🖍️','ラジオ':'📻','ラーメン':'🍜','リボン':'🎀','リズム':'🎶','クリーム':'🧁',
  'ルール':'📜','レストラン':'🍽️','ロボット':'🤖','メロン':'🍈','ワイン':'🍷','タワー':'🗼','シャワー':'🚿','パン':'🍞'
};

let curAudio = null;
let playToken = 0;
const audioExistCache = new Map();
const candidates = t => { const h = toHira(t); return h === t ? [t] : [t, h]; };

export const stopAudio = () => {
  playToken++;
  if (curAudio) {
    curAudio.pause();
    curAudio.currentTime = 0;
    curAudio = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};

export const playAudio = (t, allowTTS = false) => {
  stopAudio();
  const token = playToken;
  const list = candidates(t);

  const speakFallback = () => {
    if (!allowTTS || token !== playToken || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'ja-JP';
    u.rate = 0.88;
    window.speechSynthesis.speak(u);
  };

  const run = i => {
    if (token !== playToken) return;
    if (i >= list.length) return speakFallback();
    const audio = new Audio(`audio/${encodeURIComponent(list[i])}.mp3`);
    curAudio = audio;
    audio.play().catch(() => {
      if (token === playToken) run(i + 1);
    });
  };
  run(0);
};

// 使用輕量級 HEAD 請求與快取偵測音檔是否存在（不佔用瀏覽器媒體解碼器）
export const checkAudio = async (t, el, allowTTS = false) => {
  if (audioExistCache.has(t)) {
    if (audioExistCache.get(t) || allowTTS) el.classList.add('has-audio');
    return audioExistCache.get(t);
  }
  const list = candidates(t);
  for (const name of list) {
    try {
      const res = await fetch(`audio/${encodeURIComponent(name)}.mp3`, { method: 'HEAD' });
      if (res.ok) {
        audioExistCache.set(t, true);
        el.classList.add('has-audio');
        return true;
      }
    } catch (e) {}
  }
  audioExistCache.set(t, false);
  if (allowTTS && 'speechSynthesis' in window) el.classList.add('has-audio');
  return false;
};

export const loadPic = (w, box) => {
  const img = new Image();
  img.src = `photos/${encodeURIComponent(w)}.jpg`;
  img.onload = () => { box.innerHTML = ''; box.appendChild(img); };
  img.onerror = () => { box.textContent = iconMap[w] || '🖼️'; };
};

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopAudio();
});
window.addEventListener('pagehide', stopAudio);
window.addEventListener('beforeunload', stopAudio);
