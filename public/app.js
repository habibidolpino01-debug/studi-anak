'use strict';
/* =============================================================
   Studi Anak — Belajar Membaca & Berhitung bersama Unyil
   ============================================================= */

/* ---------- Utilitas ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const isShown = (el) => el.isConnected && el.offsetParent !== null;

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Membuat elemen DOM. Teks selalu dimasukkan sebagai teks (aman dari HTML injection). */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  }
  return el;
}

const store = {
  get(key, def) {
    try { const v = localStorage.getItem('studi.' + key); return v === null ? def : JSON.parse(v); } catch { return def; }
  },
  set(key, val) { try { localStorage.setItem('studi.' + key, JSON.stringify(val)); } catch { /* abaikan */ } },
};

const state = {
  name: store.get('nama', ''),
  level: store.get('level', 'sedang'),
  sound: store.get('suara', true),
  sfx: store.get('sfx', true),
  music: store.get('musik', true),
  song: store.get('lagu', 'ceria'),
  voiceStyle: store.get('gayaSuara', 'unyil'),
  voiceName: store.get('namaSuara', ''),
  stars: store.get('bintang', 0),
  autoMic: store.get('autoMic', true),
  unlockAll: store.get('bukaSemua', false),
  useMyVoice: store.get('pakaiSuaraku', true),
  screen: 'home',
  ai: false,
  provider: null,
  model: null,
};

const VOICE_STYLES = {
  unyil: { label: 'Unyil Ceria', emoji: '🧢', pitch: 1.18, rateMul: 1.0 },
  lucu: { label: 'Super Imut', emoji: '🐿️', pitch: 1.32, rateMul: 1.04 },
  kakak: { label: 'Kakak Ramah', emoji: '😊', pitch: 1.06, rateMul: 0.96 },
  normal: { label: 'Normal', emoji: '🎙️', pitch: 1.0, rateMul: 0.95 },
};
if (!VOICE_STYLES[state.voiceStyle]) state.voiceStyle = 'unyil';

/* ---------- Data ---------- */
const LEVELS = {
  kecil: { label: '4–6 tahun', desc: 'TK / baru belajar', emoji: '🐣' },
  sedang: { label: '7–9 tahun', desc: 'SD kelas 1–3', emoji: '🐥' },
  besar: { label: '10–12 tahun', desc: 'SD kelas 4–6', emoji: '🦅' },
};
if (!LEVELS[state.level]) state.level = 'sedang';

const PRAISE = ['Hebat!', 'Pintar sekali!', 'Benar! Kamu keren!', 'Luar biasa!', 'Mantap!', 'Bagus sekali!', 'Wah, hebat!'];
const ENCOURAGE = ['Belum tepat, coba lagi ya!', 'Hampir! Ayo coba lagi.', 'Tidak apa-apa, coba sekali lagi!'];

const ALPHABET = [
  ['A', 'Apel', '🍎'], ['B', 'Bola', '⚽'], ['C', 'Cicak', '🦎'], ['D', 'Domba', '🐑'], ['E', 'Elang', '🦅'],
  ['F', 'Foto', '📷'], ['G', 'Gajah', '🐘'], ['H', 'Harimau', '🐯'], ['I', 'Ikan', '🐟'], ['J', 'Jeruk', '🍊'],
  ['K', 'Kucing', '🐱'], ['L', 'Lampu', '💡'], ['M', 'Mobil', '🚗'], ['N', 'Nanas', '🍍'], ['O', 'Obat', '💊'],
  ['P', 'Pisang', '🍌'], ['Q', 'Quran', '📖'], ['R', 'Rumah', '🏠'], ['S', 'Sapi', '🐄'], ['T', 'Topi', '🎩'],
  ['U', 'Ular', '🐍'], ['V', 'Vas', '🏺'], ['W', 'Wortel', '🥕'], ['X', 'Xilofon', '🎼'], ['Y', 'Yoyo', '🪀'],
  ['Z', 'Zebra', '🦓'],
];

const w = (kata, suku, emoji, kalimat) => ({ kata, suku, emoji, kalimat });
const OFFLINE_WORDS = {
  kecil: [
    w('bola', ['bo', 'la'], '⚽', 'Adi bermain bola.'), w('buku', ['bu', 'ku'], '📘', 'Ini buku Ani.'),
    w('sapi', ['sa', 'pi'], '🐄', 'Sapi makan rumput.'), w('topi', ['to', 'pi'], '🧢', 'Topi Budi biru.'),
    w('roti', ['ro', 'ti'], '🍞', 'Ibu membeli roti.'), w('kuda', ['ku', 'da'], '🐴', 'Kuda itu berlari.'),
    w('susu', ['su', 'su'], '🥛', 'Dodi minum susu.'), w('ikan', ['i', 'kan'], '🐟', 'Ikan berenang di kolam.'),
    w('kaki', ['ka', 'ki'], '🦶', 'Kakiku ada dua.'), w('mata', ['ma', 'ta'], '👀', 'Mata untuk melihat.'),
    w('gigi', ['gi', 'gi'], '🦷', 'Sikat gigi setiap hari.'), w('bebek', ['be', 'bek'], '🦆', 'Bebek suka berenang.'),
  ],
  sedang: [
    w('kelinci', ['ke', 'lin', 'ci'], '🐰', 'Kelinci suka makan wortel.'), w('sepatu', ['se', 'pa', 'tu'], '👟', 'Sepatu Rina berwarna merah.'),
    w('pisang', ['pi', 'sang'], '🍌', 'Monyet makan pisang.'), w('jendela', ['jen', 'de', 'la'], '🪟', 'Ayah membuka jendela.'),
    w('sekolah', ['se', 'ko', 'lah'], '🏫', 'Aku berangkat ke sekolah.'), w('harimau', ['ha', 'ri', 'mau'], '🐯', 'Harimau tinggal di hutan.'),
    w('semangka', ['se', 'mang', 'ka'], '🍉', 'Semangka rasanya manis.'), w('pelangi', ['pe', 'la', 'ngi'], '🌈', 'Pelangi muncul setelah hujan.'),
    w('kereta', ['ke', 're', 'ta'], '🚆', 'Kereta berjalan di atas rel.'), w('payung', ['pa', 'yung'], '☂️', 'Bawa payung saat hujan.'),
    w('boneka', ['bo', 'ne', 'ka'], '🧸', 'Adik memeluk boneka.'),
  ],
  besar: [
    w('perpustakaan', ['per', 'pus', 'ta', 'ka', 'an'], '📚', 'Kami meminjam buku di perpustakaan.'),
    w('matahari', ['ma', 'ta', 'ha', 'ri'], '☀️', 'Matahari bersinar sangat terang.'),
    w('komputer', ['kom', 'pu', 'ter'], '💻', 'Kakak belajar dengan komputer.'),
    w('astronot', ['as', 'tro', 'not'], '🧑‍🚀', 'Astronot terbang ke luar angkasa.'),
    w('dinosaurus', ['di', 'no', 'sau', 'rus'], '🦕', 'Dinosaurus hidup jutaan tahun lalu.'),
    w('helikopter', ['he', 'li', 'kop', 'ter'], '🚁', 'Helikopter terbang di atas kota.'),
    w('teleskop', ['te', 'les', 'kop'], '🔭', 'Kami melihat bulan dengan teleskop.'),
    w('kangguru', ['kang', 'gu', 'ru'], '🦘', 'Kangguru membawa anaknya di kantong.'),
    w('ensiklopedia', ['en', 'sik', 'lo', 'pe', 'di', 'a'], '📖', 'Ensiklopedia berisi banyak pengetahuan.'),
    w('termometer', ['ter', 'mo', 'me', 'ter'], '🌡️', 'Ibu mengukur suhu dengan termometer.'),
  ],
};

const OFFLINE_STORIES = {
  kecil: [
    {
      judul: 'Kiki si Kucing', emoji: '🐱',
      kalimat: ['Ini Kiki.', 'Kiki kucing kecil.', 'Kiki suka susu.', 'Kiki main bola.'],
      soal: [
        { tanya: 'Siapa Kiki?', pilihan: ['Kucing', 'Ikan', 'Sapi'], jawaban: 0 },
        { tanya: 'Kiki suka apa?', pilihan: ['Roti', 'Susu', 'Kue'], jawaban: 1 },
      ],
    },
    {
      judul: 'Bola Merah', emoji: '🔴',
      kalimat: ['Budi punya bola.', 'Bola itu merah.', 'Budi main dengan Sari.', 'Mereka senang.'],
      soal: [
        { tanya: 'Apa warna bola Budi?', pilihan: ['Biru', 'Hijau', 'Merah'], jawaban: 2 },
        { tanya: 'Budi main dengan siapa?', pilihan: ['Sari', 'Kiki', 'Ayah'], jawaban: 0 },
      ],
    },
  ],
  sedang: [
    {
      judul: 'Semut yang Rajin', emoji: '🐜',
      kalimat: [
        'Di sebuah taman, tinggal seekor semut bernama Semi.',
        'Setiap pagi, Semi mengumpulkan makanan.',
        'Temannya, Belalang, hanya bernyanyi sepanjang hari.',
        'Saat musim hujan tiba, Belalang kelaparan.',
        'Semi dengan baik hati berbagi makanan dengan Belalang.',
        'Belalang berterima kasih dan berjanji akan rajin bekerja.',
      ],
      soal: [
        { tanya: 'Siapa nama semut dalam cerita?', pilihan: ['Semi', 'Sari', 'Belalang'], jawaban: 0 },
        { tanya: 'Apa yang dilakukan Belalang setiap hari?', pilihan: ['Mengumpulkan makanan', 'Bernyanyi', 'Tidur'], jawaban: 1 },
        { tanya: 'Apa yang dilakukan Semi saat Belalang lapar?', pilihan: ['Marah', 'Pergi', 'Berbagi makanan'], jawaban: 2 },
      ],
    },
    {
      judul: 'Pohon Mangga Kakek', emoji: '🥭',
      kalimat: [
        'Kakek menanam pohon mangga di halaman rumah.',
        'Dina membantu menyiram pohon itu setiap sore.',
        'Lama-lama pohon itu tumbuh tinggi dan berbuah lebat.',
        'Kakek dan Dina memetik mangga bersama.',
        'Mereka membagikan mangga kepada para tetangga.',
      ],
      soal: [
        { tanya: 'Pohon apa yang ditanam Kakek?', pilihan: ['Jambu', 'Mangga', 'Rambutan'], jawaban: 1 },
        { tanya: 'Kapan Dina menyiram pohon?', pilihan: ['Setiap sore', 'Setiap malam', 'Setiap pagi'], jawaban: 0 },
        { tanya: 'Kepada siapa mangga dibagikan?', pilihan: ['Guru', 'Teman sekolah', 'Tetangga'], jawaban: 2 },
      ],
    },
  ],
  besar: [
    {
      judul: 'Rahasia Hutan Bakau', emoji: '🌿',
      kalimat: [
        'Saat liburan, Raka dan ayahnya mengunjungi hutan bakau di tepi pantai.',
        'Akar-akar pohon bakau tampak mencuat dari lumpur seperti kaki-kaki raksasa.',
        'Ayah menjelaskan bahwa akar itu membantu menahan ombak agar pantai tidak terkikis.',
        'Raka juga melihat kepiting kecil dan ikan glodok yang bersembunyi di sela akar.',
        '"Hutan bakau adalah rumah bagi banyak hewan," kata Ayah.',
        'Sayangnya, Raka melihat beberapa sampah plastik tersangkut di akar bakau.',
        'Bersama ayahnya, Raka memungut sampah itu dan membuangnya ke tempat sampah.',
        'Raka berjanji akan selalu menjaga kebersihan alam.',
      ],
      soal: [
        { tanya: 'Di mana letak hutan bakau yang dikunjungi Raka?', pilihan: ['Di puncak gunung', 'Di tepi pantai', 'Di tengah kota'], jawaban: 1 },
        { tanya: 'Apa fungsi akar bakau menurut Ayah?', pilihan: ['Menahan ombak agar pantai tidak terkikis', 'Menjadi tempat bermain', 'Menghasilkan buah'], jawaban: 0 },
        { tanya: 'Apa yang dilakukan Raka saat melihat sampah?', pilihan: ['Membiarkannya', 'Memotretnya', 'Memungut dan membuangnya ke tempat sampah'], jawaban: 2 },
      ],
    },
  ],
};

const COUNT_ITEMS = [['🍎', 'apel'], ['🐟', 'ikan'], ['⭐', 'bintang'], ['🎈', 'balon'], ['🐤', 'anak ayam'],
  ['🍓', 'stroberi'], ['🚗', 'mobil'], ['🌸', 'bunga'], ['🐞', 'kepik'], ['🍪', 'kue']];
const NAMES = ['Dika', 'Sinta', 'Budi', 'Rina', 'Ayu', 'Raka', 'Nadia', 'Bima', 'Putri', 'Fajar'];
const ITEMS = [['apel', '🍎'], ['kelereng', '🔵'], ['permen', '🍬'], ['buku', '📚'], ['bunga', '🌸'],
  ['kue', '🧁'], ['pensil', '✏️'], ['balon', '🎈'], ['jeruk', '🍊'], ['stiker', '⭐']];

/* ---------- Maskot Unyil (SVG bocah berpeci, mulut gerak saat bicara) ---------- */
const UNYIL_SVG = `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="60" cy="64" r="52" fill="#fff4d6" stroke="#ffd23f" stroke-width="4"/>
  <!-- Gelombang saat mendengarkan -->
  <g class="listen-waves" fill="none" stroke="#2bb673" stroke-width="3.5" stroke-linecap="round">
    <path d="M10 56 Q4 66 10 76"/><path d="M110 56 Q116 66 110 76"/>
  </g>
  <!-- Baju kuning ceria & kerah putih -->
  <path d="M24 108 Q60 90 96 108 L92 115 Q60 120 28 115 Z" fill="#ff9f1c"/>
  <path d="M46 95 L60 106 L74 95" fill="#fff" stroke="#ffd23f" stroke-width="2" stroke-linejoin="round"/>
  <!-- Telinga -->
  <circle cx="24" cy="68" r="9" fill="#ffd5b0"/><circle cx="24" cy="68" r="4.5" fill="#f7b792"/>
  <circle cx="96" cy="68" r="9" fill="#ffd5b0"/><circle cx="96" cy="68" r="4.5" fill="#f7b792"/>
  <!-- Kepala & poni rambut -->
  <circle cx="60" cy="64" r="35" fill="#ffd5b0"/>
  <path d="M25 58 Q28 34 60 34 Q92 34 95 58 Q88 46 78 46 Q69 40 60 47 Q50 40 42 46 Q32 46 25 58 Z" fill="#2d2424"/>
  <!-- Peci hitam khas Unyil dengan garis emas -->
  <path d="M27 42 Q60 28 93 42 L89 19 Q60 9 31 19 Z" fill="#23232e"/>
  <path d="M35 23 Q58 17 82 22" fill="none" stroke="#424256" stroke-width="3" stroke-linecap="round"/>
  <path d="M27 38 Q60 27 93 38 L92 43 Q60 32 28 43 Z" fill="#ffd23f"/>
  <!-- Alis -->
  <path d="M39 54 Q45 50 51 54" fill="none" stroke="#2d2424" stroke-width="3" stroke-linecap="round"/>
  <path d="M69 54 Q75 50 81 54" fill="none" stroke="#2d2424" stroke-width="3" stroke-linecap="round"/>
  <!-- Pipi merona -->
  <ellipse cx="36" cy="74" rx="7" ry="4.5" fill="#ff9eb5" opacity=".7"/>
  <ellipse cx="84" cy="74" rx="7" ry="4.5" fill="#ff9eb5" opacity=".7"/>
  <!-- Mata biasa (berkedip) -->
  <g class="eyes-open">
    <circle cx="45" cy="64" r="6" fill="#23232e"/><circle cx="43" cy="62" r="2.2" fill="#fff"/>
    <circle cx="75" cy="64" r="6" fill="#23232e"/><circle cx="73" cy="62" r="2.2" fill="#fff"/>
  </g>
  <!-- Mata senang (^ ^) -->
  <g class="eyes-happy" fill="none" stroke="#23232e" stroke-width="3.8" stroke-linecap="round">
    <path d="M38 66 Q45 57 52 66"/><path d="M68 66 Q75 57 82 66"/>
  </g>
  <!-- Hidung kecil -->
  <circle cx="60" cy="71" r="2.4" fill="#ebaa82"/>
  <!-- Mulut diam -->
  <path class="mouth-idle" d="M49 80 Q60 90 71 80" fill="none" stroke="#b53b47" stroke-width="3.6" stroke-linecap="round"/>
  <!-- Mulut bicara (animasi buka-tutup) -->
  <g class="mouth-talk">
    <ellipse cx="60" cy="83" rx="9" ry="7" fill="#b53b47"/>
    <ellipse cx="60" cy="87" rx="5.5" ry="3" fill="#ff758f"/>
  </g>
  <!-- Mulut tertawa senang -->
  <g class="mouth-happy">
    <path d="M46 78 Q60 96 74 78 Z" fill="#b53b47"/>
    <path d="M51 86 Q60 92 69 86 Q60 82 51 86 Z" fill="#ff758f"/>
  </g>
</svg>`;

function makeUnyil(size = '') {
  const wrap = document.createElement('div');
  wrap.innerHTML = UNYIL_SVG;
  const svg = wrap.firstElementChild;
  svg.setAttribute('class', 'unyil' + (size ? ' ' + size : ''));
  return svg;
}

let happyTimer;
function flashHappy(ms = 1200) {
  document.body.classList.add('is-happy');
  clearTimeout(happyTimer);
  happyTimer = setTimeout(() => document.body.classList.remove('is-happy'), ms);
}

/* ---------- Efek suara kartun (Web Audio API, gratis & offline) ---------- */
let audioCtx = null;
function playNotes(notes, type = 'triangle', vol = 0.14) {
  if (!state.sfx || !state.sound) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    let t = audioCtx.currentTime;
    for (const [f1, dur, f2] of notes) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, t);
      if (f2) osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
      t += dur * 0.85;
    }
  } catch { /* abaikan */ }
}

const sfx = {
  tap: () => playNotes([[520, 0.06, 700]], 'sine', 0.1),
  correct: () => playNotes([[523, 0.1], [659, 0.1], [784, 0.18]], 'triangle', 0.16),
  wrong: () => playNotes([[310, 0.14, 210], [220, 0.14, 255]], 'sine', 0.12),
  star: () => playNotes([[784, 0.08], [988, 0.08], [1175, 0.14]], 'triangle', 0.13),
  fanfare: () => playNotes([[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.3]], 'triangle', 0.18),
  micOn: () => playNotes([[440, 0.09, 660]], 'sine', 0.11),
  micOff: () => playNotes([[580, 0.08, 390]], 'sine', 0.09),
};

/* ---------- Musik latar ceria anak-anak (Web Audio marimba + bass, gratis & offline) ---------- */
const NOTE_HZ = {
  C3: 130.8, D3: 146.8, E3: 164.8, F3: 174.6, G3: 196.0, A3: 220.0, B3: 246.9,
  C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392.0, A4: 440.0, B4: 493.9,
  C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784.0, A5: 880.0, B5: 987.8, C6: 1046.5,
};

const SONGS = {
  ceria: {
    label: '🎵 Ceria Pagi',
    stepMs: 240,
    melody: [
      'C5', 'E5', 'G5', 'E5', 'A5', 'G5', 'E5', '',
      'F5', 'A5', 'G5', 'E5', 'D5', 'E5', 'D5', '',
      'C5', 'E5', 'G5', 'C6', 'A5', 'G5', 'E5', 'G5',
      'F5', 'E5', 'D5', 'G5', 'C5', '', 'C5', '',
    ],
    bass: [
      'C3', '', 'G3', '', 'C3', '', 'G3', '',
      'F3', '', 'C4', '', 'G3', '', 'D3', '',
      'C3', '', 'G3', '', 'F3', '', 'C4', '',
      'F3', '', 'G3', '', 'C3', '', 'G3', '',
    ],
  },
  bintang: {
    label: '⭐ Bintang Riang',
    stepMs: 270,
    melody: [
      'G4', 'C5', 'E5', 'G5', 'E5', 'C5', 'D5', '',
      'A4', 'D5', 'F5', 'A5', 'G5', 'F5', 'E5', '',
      'E5', 'G5', 'C6', 'B5', 'A5', 'G5', 'F5', 'E5',
      'D5', 'F5', 'E5', 'D5', 'C5', '', '', '',
    ],
    bass: [
      'C3', '', 'E3', '', 'G3', '', 'G3', '',
      'F3', '', 'A3', '', 'C4', '', 'C3', '',
      'C3', '', 'E3', '', 'F3', '', 'A3', '',
      'G3', '', 'G3', '', 'C3', '', 'G3', '',
    ],
  },
  lompat: {
    label: '🎈 Lompat Gembira',
    stepMs: 215,
    melody: [
      'E5', 'G5', 'G5', 'A5', 'G5', 'E5', 'C5', 'D5',
      'E5', 'E5', 'D5', 'C5', 'D5', '', 'G4', '',
      'E5', 'G5', 'G5', 'A5', 'C6', 'A5', 'G5', 'E5',
      'D5', 'F5', 'E5', 'D5', 'C5', '', 'C5', '',
    ],
    bass: [
      'C3', 'G3', 'C3', 'G3', 'C3', 'G3', 'C3', 'G3',
      'F3', 'C4', 'F3', 'C4', 'G3', 'D3', 'G3', '',
      'C3', 'G3', 'C3', 'G3', 'F3', 'C4', 'E3', 'C4',
      'F3', 'C4', 'G3', 'D3', 'C3', '', 'C3', '',
    ],
  },
};
if (!SONGS[state.song]) state.song = 'ceria';

const bgm = (() => {
  let timer = null;
  let step = 0;
  let gainNode = null;
  let ducked = false;
  let micPaused = false;
  let hidden = false;

  const targetVol = () => {
    if (!state.music || !state.sound || micPaused || hidden) return 0;
    return ducked ? 0.025 : 0.11;
  };

  function ensureAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!audioCtx) audioCtx = new AC();
    if (!gainNode) {
      gainNode = audioCtx.createGain();
      gainNode.gain.value = targetVol();
      gainNode.connect(audioCtx.destination);
    }
    return true;
  }

  function applyGain() {
    if (!gainNode || !audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setTargetAtTime(targetVol(), now, 0.08);
    } catch { /* abaikan */ }
  }

  function pluck(freq, dur, isBass) {
    if (!audioCtx || !gainNode || targetVol() <= 0.001) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();
    osc.type = isBass ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    const peak = isBass ? 0.55 : 0.7;
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(env);
    env.connect(gainNode);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function tick() {
    if (!state.music || !state.sound || micPaused || hidden) return;
    if (!audioCtx || audioCtx.state !== 'running') return;
    const s = SONGS[state.song] || SONGS.ceria;
    const m = s.melody[step % s.melody.length];
    const b = s.bass[step % s.bass.length];
    if (m && NOTE_HZ[m]) pluck(NOTE_HZ[m], s.stepMs / 1000 * 0.9, false);
    if (b && NOTE_HZ[b]) pluck(NOTE_HZ[b], s.stepMs / 1000 * 1.4, true);
    step++;
  }

  function updateBtn() {
    const btn = $('#btnMusic');
    if (!btn) return;
    const on = state.music && state.sound;
    btn.textContent = on ? '🎵' : '🔇';
    btn.classList.toggle('on', on);
    btn.classList.toggle('playing', on && !!timer && !micPaused && !hidden);
    btn.title = on ? 'Matikan musik latar' : 'Nyalakan musik ceria anak';
  }

  function resumeAudio() {
    if (!audioCtx || audioCtx.state !== 'suspended') return;
    audioCtx.resume().catch(() => {});
  }

  function suspendAudio() {
    if (!audioCtx || audioCtx.state !== 'running') return;
    audioCtx.suspend().catch(() => {});
  }

  function syncLoop() {
    const shouldRun = state.music && state.sound && !micPaused && !hidden;
    if (!shouldRun) {
      if (timer) { clearInterval(timer); timer = null; }
      applyGain();
      // Lepas fokus audio MEDIA di Android saat mikrofon aktif supaya pendengaran maksimal
      if (micPaused || hidden) suspendAudio();
      updateBtn();
      return;
    }
    if (!ensureAudio()) { updateBtn(); return; }
    resumeAudio();
    applyGain();
    if (!timer) {
      const s = SONGS[state.song] || SONGS.ceria;
      timer = setInterval(tick, s.stepMs);
    }
    updateBtn();
  }

  function start() {
    if (timer) { clearInterval(timer); timer = null; }
    syncLoop();
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    applyGain();
    updateBtn();
  }

  return {
    start,
    stop,
    restart() { step = 0; if (state.music && state.sound) start(); else stop(); },
    toggle() {
      state.music = !state.music;
      store.set('musik', state.music);
      if (state.music) { start(); toast('🎵 Musik ceria dinyalakan!'); }
      else { stop(); toast('🔇 Musik latar dimatikan.'); }
    },
    setDuck(on) { ducked = !!on; applyGain(); },
    setMicPause(on) { micPaused = !!on; syncLoop(); },
    setHidden(on) { hidden = !!on; syncLoop(); },
    unlock() {
      if (state.music && state.sound) syncLoop();
      else updateBtn();
    },
    updateBtn,
  };
})();
document.addEventListener('visibilitychange', () => bgm.setHidden(document.hidden));

/* ---------- Ejaan fonetik khusus untuk suara TTS Bahasa Indonesia ----------
   Tampilan di layar tetap bersih (misal "C bertemu e, dibaca ce"),
   tetapi teks yang dikirim ke mesin suara memakai ejaan agar tidak salah baca
   seperti huruf C → "si"/"ka" atau "ce" → "ci". */
const SPEAK_LETTER = {
  a: 'a', b: 'bé', c: 'cé', d: 'dé', e: 'é', f: 'èf', g: 'gé', h: 'ha', i: 'i', j: 'jé', k: 'ka', l: 'èl', m: 'èm',
  n: 'èn', o: 'o', p: 'pé', q: 'ki', r: 'èr', s: 'ès', t: 'té', u: 'u', v: 'vé', w: 'wé', x: 'èks', y: 'yé', z: 'zèt',
};
const sayLetter = (ch) => SPEAK_LETTER[String(ch || '').toLowerCase()] || ch;
function saySyl(s) {
  const k = String(s || '').toLowerCase();
  if (k.length === 1) return sayLetter(k);
  // Ubah vokal akhir "e" menjadi "é" agar mesin suara membaca /e/ jelas (bukan "i" / pepet kabur)
  if (k.length === 2 && k[1] === 'e') return k[0] + 'é';
  return k;
}

/* ---------- Suara (Text-to-Speech bawaan browser, gratis) ---------- */
const canSpeak = 'speechSynthesis' in window;
let idVoice = null;

function voiceScore(v) {
  const n = v.name.toLowerCase();
  if (/gadis/.test(n) && /natural|online/.test(n)) return 100;
  if (/damayanti|siti|putri|ayu/.test(n)) return 85;
  if (/natural|online/.test(n) && !/google/.test(n)) return 80;
  if (/andika|ardi/.test(n)) return 70;
  if (!/google/.test(n)) return 60;
  return 20; // Google Bahasa Indonesia paling terakhir karena cenderung datar
}

function getIdVoices() {
  if (!canSpeak) return [];
  // Android Chrome kadang memakai underscore ("id_ID") bukan tanda hubung ("id-ID")
  return speechSynthesis.getVoices()
    .filter((v) => /^id(?:[-_]|$)/i.test(String(v.lang || '')) || /indones|bahasa\s*id/i.test(v.name || ''))
    .sort((a, b) => voiceScore(b) - voiceScore(a));
}

function hasIdVoice() {
  return getIdVoices().length > 0;
}

function voicesLoaded() {
  return canSpeak && speechSynthesis.getVoices().length > 0;
}

function pickVoice() {
  const list = getIdVoices();
  idVoice = (state.voiceName && list.find((v) => v.name === state.voiceName)) || list[0] || null;
}
if (canSpeak) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

let speakSeq = 0;
function speak(text, { rate = 0.85, onend, style, voiceName, force = false } = {}) {
  if ((!state.sound && !force) || !canSpeak || !text) { if (onend) setTimeout(onend, 0); return; }
  speechSynthesis.cancel();
  if (!idVoice) pickVoice(); // coba lagi jika daftar suara HP baru selesai dimuat
  const seq = ++speakSeq;
  const st = VOICE_STYLES[style || state.voiceStyle] || VOICE_STYLES.unyil;
  const u = new SpeechSynthesisUtterance(text);
  const chosen = voiceName !== undefined
    ? (voiceName ? getIdVoices().find((v) => v.name === voiceName) : getIdVoices()[0])
    : idVoice;
  u.lang = chosen?.lang ? String(chosen.lang).replace('_', '-') : 'id-ID';
  if (chosen) u.voice = chosen;
  u.rate = Math.min(1.4, Math.max(0.55, rate * st.rateMul));
  u.pitch = st.pitch;
  let done = false;
  const fin = () => {
    if (done) return;
    done = true;
    if (seq === speakSeq) {
      document.body.classList.remove('is-speaking');
      bgm.setDuck(false);
    }
    if (onend) onend();
  };
  u.onstart = () => {
    if (seq === speakSeq) {
      document.body.classList.add('is-speaking');
      bgm.setDuck(true);
    }
  };
  u.onend = fin;
  u.onerror = fin;
  speechSynthesis.speak(u);
}

let readToken = 0;
function stopReading() {
  readToken++;
  speakSeq++;
  document.body.classList.remove('is-speaking');
  bgm.setDuck(false);
  if (canSpeak) speechSynthesis.cancel();
  $$('.sentence.reading').forEach((x) => x.classList.remove('reading'));
}
function readSentences(els, texts) {
  if (!state.sound || !canSpeak) { toast('🔇 Suara sedang mati atau tidak didukung browser ini.'); return; }
  stopReading();
  const my = ++readToken;
  let i = 0;
  const step = () => {
    if (my !== readToken) return;
    els.forEach((e) => e.classList.remove('reading'));
    if (i >= texts.length) return;
    els[i].classList.add('reading');
    els[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
    speak(texts[i], { rate: 0.8, onend: () => { i++; setTimeout(step, 300); } });
  };
  step();
}

/* ---------- API ---------- */
async function api(name, body = {}) {
  if (!state.ai) throw new Error('AI belum aktif. Minta orang tua mengisi GEMINI_API_KEY (gratis) atau ANTHROPIC_API_KEY.');
  const res = await fetch('/api/' + name, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...body, level: state.level }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan, coba lagi ya.');
  return data;
}

function setBusy(btn, busy, text) {
  if (busy) { btn.dataset.label = btn.textContent; btn.textContent = text; btn.disabled = true; }
  else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
}

let toastTimer;
function toast(msg, ms = 3000) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/* ---------- Bintang & perayaan ---------- */
function renderStars() { $('#starCount').textContent = state.stars; }
function addStar(n = 1) {
  const before = state.stars;
  state.stars += n;
  store.set('bintang', state.stars);
  renderStars();
  const s = $('#stars');
  s.classList.remove('pop'); void s.offsetWidth; s.classList.add('pop');
  sfx.correct();
  flashHappy();
  confetti();
  if (Math.floor(before / 10) < Math.floor(state.stars / 10)) {
    setTimeout(() => {
      sfx.fanfare();
      toast(`🏆 Hebat! Kamu sudah mengumpulkan ${state.stars} bintang!`, 4000);
      speak(`Hebat! Kamu sudah mengumpulkan ${state.stars} bintang!`);
      confetti(40);
    }, 1200);
  }
}
function confetti(count = 18) {
  const items = ['⭐', '🌟', '✨', '🎉', '🎈', '💖'];
  for (let i = 0; i < count; i++) {
    const c = h('span', { class: 'confetti' }, pick(items));
    c.style.left = rand(3, 95) + 'vw';
    c.style.fontSize = rand(20, 42) + 'px';
    c.style.animationDelay = (Math.random() * 0.4).toFixed(2) + 's';
    document.body.append(c);
    setTimeout(() => c.remove(), 2600);
  }
}

/* ---------- Navigasi ---------- */
const panels = {};
const inited = new Set();
const screenHooks = {}; // dipanggil saat layar dibuka (diisi oleh tahap.js)
const leaveHooks = [];  // dipanggil saat pindah layar

const PARENT_SCREEN = { lesson: 'tahap', tahap: 'home', studio: 'home', read: 'home', math: 'home' };

function go(screen, { fromPop = false } = {}) {
  const prev = state.screen;
  stopReading();
  leaveHooks.forEach((f) => f());
  state.screen = screen;
  $$('.screen').forEach((s) => s.classList.toggle('hidden', s.id !== 'screen-' + screen));
  $('#btnBack').classList.toggle('hidden', screen === 'home');
  $('#btnHome').classList.toggle('hidden', screen !== 'home' && screen !== 'lesson');
  document.body.classList.toggle('in-lesson', screen === 'lesson');
  const scr = $('#screen-' + screen);
  const active = $('.tab.active', scr);
  if (active) showPanel(scr, active.dataset.tab);
  if (screenHooks[screen]) screenHooks[screen]();
  if (!fromPop && screen !== prev) {
    try { history.pushState({ screen }, ''); } catch { /* abaikan */ }
  }
  window.scrollTo({ top: 0 });
}
function goBack() {
  if (!$('#modal').classList.contains('hidden')) {
    if (store.get('setup', false)) closeModal();
    return;
  }
  go(PARENT_SCREEN[state.screen] || 'home');
}
function showPanel(scr, name) {
  $$('.tab', scr).forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
  $$('.panel', scr).forEach((p) => p.classList.toggle('hidden', p.id !== 'panel-' + name));
  if (!inited.has(name)) {
    inited.add(name);
    const el = $('#panel-' + name);
    el.replaceChildren();
    panels[name](el);
  }
}
function resetPanels() { inited.clear(); $$('.panel').forEach((p) => p.replaceChildren()); }
function applyLevelDefaults() {
  const def = state.level === 'kecil' ? 'huruf' : 'suku';
  $$('#screen-read .tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === def));
}
function updateHello() {
  $('#helloText').textContent = state.name ? `Halo, ${state.name}!` : 'Halo, teman!';
  const lv = LEVELS[state.level];
  $('#levelText').textContent = `${lv.emoji} ${lv.label} · ${lv.desc}`;
}

/* =============================================================
   PANEL: Huruf
   ============================================================= */
panels.huruf = (el) => {
  const display = h('div', { class: 'card letter-display' });
  const game = h('div', { class: 'card game hidden' });
  let locked = false;

  function showLetter([L, word, emoji], silent) {
    const say = () => {
      if (typeof myVoice !== 'undefined' && myVoice.playRaw(`let:${L.toLowerCase()}`)) return;
      speak(`${sayLetter(L)}. ${sayLetter(L)} untuk ${word}`);
    };
    display.replaceChildren(
      h('div', { class: 'big-letter' }, L, h('span', { class: 'lower' }, L.toLowerCase())),
      h('div', { class: 'letter-info' },
        h('div', { class: 'letter-emoji' }, emoji),
        h('div', { class: 'letter-word' }, h('b', {}, word[0]), word.slice(1)),
        h('button', { class: 'btn', onclick: say }, '🔊 Dengar')));
    if (!silent) say();
  }

  function startGame() {
    if (!isShown(el)) return;
    locked = false;
    game.classList.remove('hidden');
    const target = pick(ALPHABET);
    const options = shuffle([target, ...shuffle(ALPHABET.filter((a) => a !== target)).slice(0, 3)]);
    const ask = () => speak(`Mana huruf ${sayLetter(target[0])}?`);
    game.replaceChildren(
      h('p', { class: 'game-title' }, '👂 Dengarkan, lalu pilih hurufnya!'),
      h('button', { class: 'btn', onclick: ask }, '🔊 Ulangi'),
      h('div', { class: 'opt-grid four' }, options.map((o) => h('button', {
        class: 'opt letter-opt',
        onclick: (ev) => {
          if (locked) return;
          const b = ev.currentTarget;
          if (o === target) {
            locked = true;
            b.classList.add('correct');
            addStar();
            speak(`${pick(PRAISE)} Itu huruf ${sayLetter(o[0])}, ${sayLetter(o[0])} untuk ${o[1]}.`);
            setTimeout(startGame, 2600);
          } else {
            b.classList.add('wrong');
            b.disabled = true;
            sfx.wrong();
            speak(pick(ENCOURAGE));
          }
        },
      }, o[0], h('small', {}, o[0].toLowerCase())))));
    ask();
    game.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const grid = h('div', { class: 'letter-grid' }, ALPHABET.map((item) => h('button', {
    class: 'letter-btn',
    onclick: () => { game.classList.add('hidden'); showLetter(item); window.scrollTo({ top: 0, behavior: 'smooth' }); },
  }, item[0], h('small', {}, item[0].toLowerCase()))));

  showLetter(ALPHABET[0], true);
  el.append(
    display,
    h('div', { class: 'row center' }, h('button', { class: 'btn btn-primary', onclick: startGame }, '🎯 Main Tebak Huruf')),
    h('div', { style: 'height:12px' }),
    game,
    grid);
};

/* =============================================================
   PANEL: Suku Kata
   ============================================================= */
panels.suku = (el) => {
  let queue = [];
  let word = null;
  let built = [];
  let used = new Set();
  let order = [];
  let solved = false;

  const card = h('div', { class: 'card word-card' });
  const btnAI = h('button', { class: 'btn btn-ai needs-ai', onclick: loadAI }, '✨ Kata baru dari Unyil');
  el.append(
    h('p', { class: 'hint-text' }, '🧩 Susun suku kata menjadi kata yang benar. Ketuk suku kata untuk mendengarnya!'),
    card,
    h('div', { class: 'row center' }, btnAI));

  async function loadAI() {
    setBusy(btnAI, true, '⏳ Unyil sedang memilih kata...');
    try {
      const d = await api('words');
      queue = d.kata;
      next();
      toast('✨ Kata baru dari Unyil siap!');
    } catch (e) {
      toast('😅 ' + e.message);
    } finally {
      setBusy(btnAI, false);
    }
  }

  function next() {
    if (!queue.length) queue = shuffle(OFFLINE_WORDS[state.level]);
    word = queue.shift();
    built = []; used = new Set(); solved = false;
    order = shuffle(word.suku.map((_, i) => i));
    // usahakan urutan acak tidak sama dengan jawaban
    for (let g = 0; g < 10 && word.suku.length > 1 && order.every((v, i) => word.suku[v] === word.suku[i]); g++) {
      order = shuffle(order);
    }
    render();
  }

  const listen = () => {
    if (typeof myVoice !== 'undefined' && myVoice.playSeq(word.suku.map((s) => `syl:${s}`))) return;
    speak(word.suku.map(saySyl).join('... ') + '... ' + word.kata, { rate: 0.78 });
  };
  const resetBuilt = () => { built = []; used = new Set(); render(); };

  function render() {
    const slots = h('div', { class: 'slots' }, word.suku.map((_, i) =>
      h('div', { class: 'slot' + (built[i] ? ' filled' : '') + (solved ? ' solved' : '') }, built[i] || '')));
    const chips = h('div', { class: 'chips' }, order.map((i) =>
      h('button', { class: 'chip', disabled: used.has(i), onclick: () => tap(i) }, word.suku[i])));
    card.replaceChildren(
      h('div', { class: 'word-emoji' }, word.emoji),
      slots,
      solved
        ? h('div', { class: 'solved-box' },
          h('div', { class: 'solved-word' }, word.kata),
          word.kalimat ? h('p', { class: 'solved-sentence' }, word.kalimat) : null)
        : chips,
      h('div', { class: 'row center' },
        h('button', { class: 'btn', onclick: listen }, '🔊 Dengar'),
        solved ? null : h('button', { class: 'btn', onclick: resetBuilt }, '↺ Ulang'),
        h('button', { class: 'btn btn-primary', onclick: next }, solved ? 'Lanjut ➜' : 'Lewati ➜')));
  }

  function tap(i) {
    if (solved || used.has(i)) return;
    used.add(i);
    built.push(word.suku[i]);
    if (typeof myVoice === 'undefined' || !myVoice.playRaw(`syl:${word.suku[i]}`)) {
      speak(saySyl(word.suku[i]), { rate: 0.78 });
    }
    if (built.length < word.suku.length) return render();
    if (built.join('') === word.suku.join('')) {
      solved = true;
      render();
      addStar();
      setTimeout(() => speak(`${pick(PRAISE)} ${word.kata}. ${word.kalimat || ''}`), 600);
    } else {
      render();
      $('.slots', card).classList.add('shake');
      sfx.wrong();
      setTimeout(() => speak(pick(ENCOURAGE)), 400);
      const current = word;
      setTimeout(() => { if (word === current && !solved) resetBuilt(); }, 1100);
    }
  }

  next();
};

/* =============================================================
   PANEL: Cerita
   ============================================================= */
function renderQuiz(q, qi) {
  let done = false;
  const box = h('div', { class: 'quiz-q' });
  const opts = q.pilihan.map((p, pi) => h('button', {
    class: 'opt',
    onclick: (ev) => {
      if (done) return;
      const b = ev.currentTarget;
      if (pi === q.jawaban) {
        done = true;
        b.classList.add('correct');
        box.classList.add('done');
        addStar();
        speak(pick(PRAISE));
      } else {
        b.classList.add('wrong');
        b.disabled = true;
        sfx.wrong();
        speak(pick(ENCOURAGE));
      }
    },
  }, p));
  box.append(
    h('div', { class: 'q-row' },
      h('p', { class: 'q-text' }, `${qi + 1}. ${q.tanya}`),
      h('button', { class: 'icon-btn', 'aria-label': 'Dengarkan soal', onclick: () => speak(`${q.tanya} ${q.pilihan.join(', atau ')}?`) }, '🔊')),
    h('div', { class: 'opt-grid' }, opts));
  return box;
}

panels.cerita = (el) => {
  const TOPICS = ['🐶 Hewan peliharaan', '🌊 Laut', '🚀 Luar angkasa', '🏫 Sekolah', '👨‍👩‍👧 Keluarga',
    '🌳 Hutan', '🦖 Dinosaurus', '🥦 Makanan sehat', '🤝 Persahabatan', '🧹 Menjaga kebersihan'];
  const input = h('input', { class: 'input', maxlength: '60', placeholder: 'Atau tulis tema sendiri, misal: kucing yang suka menolong' });
  const btnAI = h('button', { class: 'btn btn-ai needs-ai', onclick: makeAI }, '✨ Buat Cerita dengan Unyil');
  const btnSample = h('button', { class: 'btn', onclick: () => renderStory(pick(OFFLINE_STORIES[state.level])) }, '📚 Cerita Contoh');
  const storyBox = h('div', { class: 'card story hidden' });
  const pop = h('div', { class: 'word-pop hidden' });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') makeAI(); });

  el.append(
    h('div', { class: 'card' },
      h('p', { class: 'card-title' }, '📚 Ayo baca cerita!'),
      h('div', { class: 'needs-ai' },
        h('p', { class: 'hint-text' }, 'Pilih tema, Unyil akan membuatkan cerita khusus untukmu:'),
        h('div', { class: 'topic-chips' }, TOPICS.map((t) => h('button', {
          class: 'topic',
          onclick: () => { input.value = t.replace(/^\S+\s/, ''); makeAI(); },
        }, t))),
        input),
      h('div', { class: 'row' }, btnAI, btnSample)),
    storyBox,
    pop);

  async function makeAI() {
    if (btnAI.disabled) return;
    setBusy(btnAI, true, '⏳ Unyil sedang menulis cerita...');
    try {
      renderStory(await api('story', { topic: input.value.trim() }));
    } catch (e) {
      toast('😅 ' + e.message);
    } finally {
      setBusy(btnAI, false);
    }
  }

  function renderStory(s) {
    stopReading();
    pop.classList.add('hidden');
    const sentEls = s.kalimat.map((k) => h('p', { class: 'sentence' },
      k.split(/\s+/).filter(Boolean).map((wd, i) => [
        i ? ' ' : null,
        h('span', { class: 'word', onclick: (ev) => tapWord(wd, k, ev.currentTarget) }, wd),
      ])));
    storyBox.replaceChildren(
      h('div', { class: 'story-head' }, h('span', { class: 'story-emoji' }, s.emoji || '📖'), h('h2', {}, s.judul)),
      h('p', { class: 'hint-text' }, '👆 Ketuk sebuah kata untuk mendengar cara membacanya.'),
      h('div', { class: 'story-text' }, sentEls),
      h('div', { class: 'row center' },
        h('button', { class: 'btn btn-primary', onclick: () => readSentences(sentEls, s.kalimat) }, '🔊 Bacakan Cerita'),
        h('button', { class: 'btn', onclick: stopReading }, '⏹ Berhenti')),
      s.soal && s.soal.length
        ? h('div', { class: 'quiz' }, h('h3', {}, '🧠 Ayo jawab pertanyaannya!'), s.soal.map(renderQuiz))
        : null);
    storyBox.classList.remove('hidden');
    storyBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function tapWord(raw, kalimat, span) {
    stopReading();
    const kata = raw.replace(/[^\p{L}\p{N}-]/gu, '');
    if (!kata) return;
    $$('.word.active', storyBox).forEach((x) => x.classList.remove('active'));
    span.classList.add('active');
    speak(kata, { rate: 0.75 });

    const answer = h('p', { class: 'pop-answer' });
    const btnMean = h('button', {
      class: 'btn btn-ai needs-ai',
      onclick: async () => {
        setBusy(btnMean, true, '⏳');
        try {
          const d = await api('meaning', { kata, kalimat });
          answer.textContent = '🧢 ' + d.teks;
          speak(d.teks);
        } catch (e) {
          answer.textContent = '😅 ' + e.message;
        } finally {
          setBusy(btnMean, false);
        }
      },
    }, '❓ Apa artinya?');
    pop.replaceChildren(
      h('div', { class: 'pop-head' },
        h('b', { class: 'pop-word' }, kata),
        h('button', { class: 'btn', 'aria-label': 'Dengar kata', onclick: () => speak(kata, { rate: 0.75 }) }, '🔊'),
        btnMean,
        h('button', { class: 'icon-btn', 'aria-label': 'Tutup', onclick: () => { pop.classList.add('hidden'); span.classList.remove('active'); } }, '✖')),
      answer);
    pop.classList.remove('hidden');
  }
};

/* =============================================================
   PANEL: Latihan Berhitung (dibuat otomatis, tanpa AI)
   ============================================================= */
function emojiRow(e, n, fadedFrom = n) {
  return h('div', { class: 'emoji-row' }, Array.from({ length: n }, (_, i) => h('span', { class: i >= fadedFrom ? 'gone' : '' }, e)));
}

function makeOptions(ans, spread) {
  const set = new Set([ans]);
  for (let g = 0; set.size < 4 && g < 100; g++) {
    const v = ans + rand(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    if (v >= 0) set.add(v);
  }
  for (let k = 1; set.size < 4; k++) set.add(ans + k);
  return shuffle([...set]);
}

function makeProblem(level) {
  const OPS = { '+': 'ditambah', '−': 'dikurangi', '×': 'dikali', '÷': 'dibagi' };
  const bin = (a, op, b, answer, hint, visual = null) => ({
    text: `${a} ${op} ${b} = ?`,
    plain: `Berapa ${a} ${op} ${b}?`,
    say: `${a} ${OPS[op]} ${b}, sama dengan berapa?`,
    answer, hint, visual,
  });
  let p;
  if (level === 'kecil') {
    const [e, name] = pick(COUNT_ITEMS);
    const type = rand(0, 2);
    if (type === 0) {
      const n = rand(1, 10);
      p = {
        text: `Ada berapa ${name}?`, plain: `Menghitung banyaknya gambar ${name}.`, say: `Ada berapa ${name}? Ayo kita hitung!`,
        answer: n, hint: 'Tunjuk gambarnya satu per satu sambil menghitung: satu, dua, tiga, dan seterusnya.', visual: emojiRow(e, n),
      };
    } else if (type === 1) {
      const a = rand(1, 5); const b = rand(1, 5);
      p = bin(a, '+', b, a + b, 'Hitung semua gambar dari kiri sampai kanan.',
        h('div', { class: 'visual-eq' }, emojiRow(e, a), h('b', {}, '+'), emojiRow(e, b)));
    } else {
      const a = rand(2, 10); const b = rand(1, a - 1);
      p = bin(a, '−', b, a - b, 'Gambar yang pudar sudah diambil. Hitung gambar yang masih terang.', emojiRow(e, a, a - b));
    }
    p.spread = 3;
  } else if (level === 'sedang') {
    const type = rand(0, 2);
    if (type === 0) { const a = rand(10, 60); const b = rand(2, 39); p = bin(a, '+', b, a + b, 'Jumlahkan satuan dulu, lalu jumlahkan puluhan.'); }
    else if (type === 1) { const a = rand(20, 99); const b = rand(2, a - 5); p = bin(a, '−', b, a - b, 'Kurangi satuan dulu, lalu kurangi puluhan.'); }
    else { const a = rand(2, 10); const b = rand(1, 10); p = bin(a, '×', b, a * b, `${a} × ${b} artinya ${a} ditambahkan sebanyak ${b} kali.`); }
    p.spread = 10;
  } else {
    const type = rand(0, 3);
    if (type === 0) { const a = rand(11, 99); const b = rand(2, 9); p = bin(a, '×', b, a * b, 'Kalikan satuan dulu, lalu puluhan, kemudian jumlahkan hasilnya.'); }
    else if (type === 1) { const b = rand(2, 12); const q = rand(2, 12); p = bin(b * q, '÷', b, q, `Cari angka yang jika dikali ${b} hasilnya ${b * q}.`); }
    else if (type === 2) {
      const a = rand(2, 50); const b = rand(2, 9); const c = rand(2, 9);
      p = {
        text: `${a} + ${b} × ${c} = ?`, plain: `Berapa ${a} + ${b} × ${c}?`, say: `${a} ditambah ${b} dikali ${c}, sama dengan berapa?`,
        answer: a + b * c, hint: 'Ingat aturannya: kerjakan perkalian dulu, baru penjumlahan.', visual: null,
      };
    } else { const a = rand(200, 999); const b = rand(50, a - 1); p = bin(a, '−', b, a - b, 'Kurangi mulai dari satuan, puluhan, lalu ratusan. Jangan lupa meminjam jika perlu.'); }
    p.spread = 20;
  }
  p.options = makeOptions(p.answer, p.spread);
  return p;
}

panels.latihan = (el) => {
  let prob;
  let streak = 0;
  let locked = false;
  const streakEl = h('div', { class: 'streak' });
  const card = h('div', { class: 'card math-card' });
  el.append(streakEl, card);

  function next(silent) {
    prob = makeProblem(state.level);
    locked = false;
    render();
    if (!silent) speak(prob.say);
  }

  function render() {
    streakEl.textContent = streak >= 2 ? `🔥 ${streak} benar berturut-turut!` : '';
    const explain = h('div', { class: 'explain hidden' });
    const btnExplain = h('button', {
      class: 'btn btn-ai hidden',
      onclick: () => doExplain(btnExplain, explain),
    }, state.ai ? '🤔 Minta penjelasan Unyil' : '💡 Lihat petunjuk');
    const opts = prob.options.map((v) => h('button', { class: 'opt num', onclick: (ev) => answer(v, ev.currentTarget, btnExplain) }, String(v)));
    card.replaceChildren(
      prob.visual ? h('div', { class: 'visual' }, prob.visual) : null,
      h('div', { class: 'q-row center' },
        h('div', { class: 'math-q' }, prob.text),
        h('button', { class: 'icon-btn', 'aria-label': 'Dengarkan soal', onclick: () => speak(prob.say) }, '🔊')),
      h('div', { class: 'opt-grid four' }, opts),
      h('div', { class: 'row center' },
        btnExplain,
        h('button', { class: 'btn', onclick: () => { streak = 0; next(); } }, 'Lewati ➜')),
      explain);
  }

  function answer(v, b, btnExplain) {
    if (locked) return;
    if (v === prob.answer) {
      locked = true;
      b.classList.add('correct');
      streak++;
      streakEl.textContent = streak >= 2 ? `🔥 ${streak} benar berturut-turut!` : '';
      addStar();
      speak(pick(PRAISE));
      setTimeout(() => next(!isShown(el)), 1700);
    } else {
      streak = 0;
      streakEl.textContent = '';
      b.classList.add('wrong');
      b.disabled = true;
      prob.lastWrong = v;
      sfx.wrong();
      speak(pick(ENCOURAGE));
      btnExplain.classList.remove('hidden');
    }
  }

  async function doExplain(btn, box) {
    box.classList.remove('hidden');
    if (!state.ai) { box.textContent = '💡 ' + prob.hint; speak(prob.hint); return; }
    setBusy(btn, true, '⏳ Unyil sedang menjelaskan...');
    try {
      const d = await api('explain', { soal: prob.plain, jawabanAnak: String(prob.lastWrong ?? ''), jawabanBenar: String(prob.answer) });
      box.textContent = '🧢 ' + d.teks;
      speak(d.teks);
    } catch (e) {
      box.textContent = '💡 ' + prob.hint;
      toast('😅 ' + e.message);
    } finally {
      setBusy(btn, false);
    }
  }

  next();
};

/* =============================================================
   PANEL: Soal Cerita
   ============================================================= */
function offlineWordProblem(level) {
  const n = pick(NAMES);
  const [item, emoji] = pick(ITEMS);
  if (level === 'kecil') {
    if (Math.random() < 0.5) {
      const a = rand(1, 5); const b = rand(1, 5);
      return { soal: `${n} punya ${a} ${item}. Ibu memberi ${b} ${item} lagi. Berapa ${item} ${n} sekarang?`, jawaban: a + b, emoji, petunjuk: `Gabungkan ${a} dan ${b}. Kamu bisa memakai jari untuk menghitung.` };
    }
    const a = rand(3, 10); const b = rand(1, a - 1);
    return { soal: `${n} punya ${a} ${item}. Sebanyak ${b} ${item} diberikan kepada temannya. Berapa sisa ${item} ${n}?`, jawaban: a - b, emoji, petunjuk: `Mulai dari ${a}, lalu ambil ${b}.` };
  }
  if (level === 'sedang') {
    const t = rand(0, 2);
    if (t === 0) {
      const a = rand(10, 50); const b = rand(5, 45);
      return { soal: `Di kelas ada ${a} ${item}. Bu Guru membawa ${b} ${item} lagi. Berapa jumlah ${item} sekarang?`, jawaban: a + b, emoji, petunjuk: 'Kata "jumlah" berarti kita memakai penjumlahan.' };
    }
    if (t === 1) {
      const a = rand(30, 99); const b = rand(5, a - 10);
      return { soal: `${n} mempunyai ${a} ${item}. Sebanyak ${b} ${item} dibagikan kepada teman-teman. Berapa ${item} yang tersisa?`, jawaban: a - b, emoji, petunjuk: 'Kata "tersisa" berarti kita memakai pengurangan.' };
    }
    const a = rand(2, 10); const b = rand(2, 10);
    return { soal: `Ada ${a} kotak. Setiap kotak berisi ${b} ${item}. Berapa jumlah semua ${item}?`, jawaban: a * b, emoji, petunjuk: `Ada ${a} kelompok yang masing-masing berisi ${b}. Pakai perkalian.` };
  }
  if (Math.random() < 0.5) {
    const a = rand(3, 9); const b = rand(4, 12); const c = rand(1, a * b - 1);
    return { soal: `${n} membeli ${a} bungkus ${item}. Setiap bungkus berisi ${b} ${item}. Kemudian ${n} memberikan ${c} ${item} kepada adiknya. Berapa ${item} yang tersisa?`, jawaban: a * b - c, emoji, petunjuk: 'Hitung dulu semua isinya dengan perkalian, lalu kurangi yang diberikan.' };
  }
  const k = rand(2, 9); const q = rand(3, 15);
  return { soal: `Ada ${k * q} ${item} yang dibagikan sama rata kepada ${k} anak. Berapa ${item} yang didapat setiap anak?`, jawaban: q, emoji, petunjuk: `Gunakan pembagian: ${k * q} dibagi ${k}.` };
}

let keypadHandler = null;
document.addEventListener('keydown', (e) => { if (keypadHandler) keypadHandler(e); });

panels.soalcerita = (el) => {
  let prob = null;
  let value = '';
  let locked = false;
  let display, feedback, explain, btnExplain;

  const card = h('div', { class: 'card' });
  const btnAI = h('button', { class: 'btn btn-ai needs-ai', onclick: () => load(true) }, '✨ Soal baru dari Unyil');
  const btnRand = h('button', { class: 'btn', onclick: () => load(false) }, '🎲 Soal acak');
  el.append(card, h('div', { class: 'row center' }, btnAI, btnRand));

  async function load(useAI) {
    if (useAI && state.ai) {
      if (btnAI.disabled) return;
      setBusy(btnAI, true, '⏳ Unyil sedang membuat soal...');
      try {
        show(await api('word-problem'));
      } catch (e) {
        toast('😅 ' + e.message);
        if (!prob) show(offlineWordProblem(state.level));
      } finally {
        setBusy(btnAI, false);
      }
    } else {
      show(offlineWordProblem(state.level));
    }
  }

  function show(p) {
    prob = p; value = ''; locked = false;
    render();
    speak(p.soal);
  }

  function render() {
    display = h('div', { class: 'answer-display' }, '?');
    feedback = h('div', { class: 'feedback' });
    explain = h('div', { class: 'explain hidden' });
    btnExplain = h('button', { class: 'btn btn-ai hidden', onclick: doExplain }, state.ai ? '🤔 Minta penjelasan Unyil' : '💡 Lihat penjelasan');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✔'].map((k) => h('button', {
      class: 'key' + (k === '✔' ? ' key-ok' : k === '⌫' ? ' key-del' : ''),
      'aria-label': k === '✔' ? 'Periksa jawaban' : k === '⌫' ? 'Hapus' : k,
      onclick: () => press(k),
    }, k));
    card.replaceChildren(
      h('div', { class: 'problem-emoji' }, prob.emoji || '🧮'),
      h('p', { class: 'problem-text' }, prob.soal),
      h('div', { class: 'row center' },
        h('button', { class: 'btn', onclick: () => speak(prob.soal) }, '🔊 Bacakan soal'),
        prob.petunjuk ? h('button', { class: 'btn', onclick: () => { explain.classList.remove('hidden'); explain.textContent = '💡 ' + prob.petunjuk; speak(prob.petunjuk); } }, '💡 Petunjuk') : null),
      display,
      h('div', { class: 'keypad' }, keys),
      feedback,
      h('div', { class: 'row center' }, btnExplain),
      explain);
  }

  function press(k) {
    if (locked || !prob) return;
    if (k === '✔') return check();
    if (k === '⌫') value = value.slice(0, -1);
    else if (value.length < 6) value = (value === '0' ? '' : value) + k;
    display.textContent = value || '?';
    display.classList.remove('wrong');
  }

  function check() {
    if (!value) { speak('Ketik jawabanmu dulu ya.'); return; }
    const v = Number(value);
    if (v === prob.jawaban) {
      locked = true;
      display.classList.add('ok');
      const msg = `${pick(PRAISE)} Jawabannya ${prob.jawaban}.`;
      feedback.replaceChildren('🎉 ' + msg, h('div', { class: 'row center' },
        h('button', { class: 'btn btn-green', onclick: () => load(state.ai) }, 'Soal berikutnya ➜')));
      addStar(2);
      speak(msg);
    } else {
      display.classList.remove('wrong'); void display.offsetWidth; display.classList.add('wrong');
      const msg = pick(ENCOURAGE);
      feedback.textContent = '🙂 ' + msg;
      sfx.wrong();
      speak(msg);
      prob.lastWrong = v;
      value = '';
      btnExplain.classList.remove('hidden');
    }
  }

  async function doExplain() {
    explain.classList.remove('hidden');
    const fallback = prob.petunjuk || 'Baca soalnya pelan-pelan, cari angka-angkanya, lalu tentukan apakah harus ditambah, dikurangi, dikali, atau dibagi.';
    if (!state.ai) { explain.textContent = '💡 ' + fallback; speak(fallback); return; }
    setBusy(btnExplain, true, '⏳ Unyil sedang menjelaskan...');
    try {
      const d = await api('explain', { soal: prob.soal, jawabanAnak: String(prob.lastWrong ?? ''), jawabanBenar: String(prob.jawaban) });
      explain.textContent = '🧢 ' + d.teks;
      speak(d.teks);
    } catch (e) {
      explain.textContent = '💡 ' + fallback;
      toast('😅 ' + e.message);
    } finally {
      setBusy(btnExplain, false);
    }
  }

  keypadHandler = (e) => {
    if (!isShown(el) || !$('#modal').classList.contains('hidden')) return;
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('⌫');
    else if (e.key === 'Enter') press('✔');
  };

  load(state.ai);
};

/* =============================================================
   Pengaturan (dengan kunci orang tua)
   ============================================================= */
function closeModal() { $('#modal').classList.add('hidden'); }

function openSettings(first = false) {
  const box = $('#modalBox');
  $('#modal').classList.remove('hidden');
  if (first) return renderSettings(box, true);

  const a = rand(3, 9); const b = rand(3, 9);
  const inp = h('input', { class: 'input', type: 'number', inputmode: 'numeric', placeholder: 'Jawaban' });
  const tryGate = () => {
    if (Number(inp.value) === a * b) return renderSettings(box, false);
    inp.value = '';
    inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryGate(); });
  box.replaceChildren(
    h('h2', {}, '🔒 Khusus Orang Tua'),
    h('p', {}, `Untuk membuka pengaturan, jawab: ${a} × ${b} = ?`),
    inp,
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: closeModal }, 'Batal'),
      h('button', { class: 'btn btn-primary', onclick: tryGate }, 'Buka')));
  setTimeout(() => inp.focus(), 50);
}

function renderSettings(box, first) {
  let level = state.level;
  let vStyle = state.voiceStyle;
  let vName = state.voiceName;
  let songKey = state.song;
  const name = h('input', { class: 'input', maxlength: '20', placeholder: 'Nama panggilan anak', value: state.name });
  const levelBtns = Object.entries(LEVELS).map(([k, v]) => h('button', {
    class: 'level-btn' + (k === level ? ' active' : ''),
    onclick: (ev) => {
      level = k;
      $$('.level-btn', ev.currentTarget.parentElement).forEach((x) => x.classList.toggle('active', x === ev.currentTarget));
    },
  }, h('span', { class: 'lv-emoji' }, v.emoji), h('b', {}, v.label), h('small', {}, v.desc)));
  const sound = h('input', { type: 'checkbox', checked: state.sound });
  const musicCheck = h('input', { type: 'checkbox', checked: state.music });
  const sfxCheck = h('input', { type: 'checkbox', checked: state.sfx });
  const autoMic = h('input', { type: 'checkbox', checked: state.autoMic });
  const unlockAll = h('input', { type: 'checkbox', checked: state.unlockAll });

  const songSelect = h('select', {
    class: 'input',
    onchange: (e) => {
      songKey = e.target.value;
      state.song = songKey;
      if (musicCheck.checked && sound.checked) bgm.restart();
    },
  }, ...Object.entries(SONGS).map(([k, v]) => h('option', { value: k }, v.label)));
  songSelect.value = songKey;

  const voiceWrap = h('label', { class: 'field hidden' });
  const voiceSelect = h('select', { class: 'input', onchange: (e) => { vName = e.target.value; } });
  const voiceTip = h('p', { class: 'voice-tip hidden' },
    '💡 Tips: Di Chrome suara bawaannya memakai Google (sering datar & tidak berubah nada). Coba buka http://localhost:3000 di Microsoft Edge — ada suara "Microsoft Gadis (Natural)" gratis yang jauh lebih ceria!');

  function fillVoices() {
    const idVoices = getIdVoices();
    if (!idVoices.length) { voiceWrap.classList.add('hidden'); return; }
    voiceWrap.classList.remove('hidden');
    voiceSelect.replaceChildren(
      h('option', { value: '' }, '✨ Otomatis (terbaik di browser ini)'),
      ...idVoices.map((v) => h('option', { value: v.name }, v.name)));
    voiceSelect.value = idVoices.some((v) => v.name === vName) ? vName : '';
    const onlyGoogle = idVoices.every((v) => /google/i.test(v.name));
    voiceTip.classList.toggle('hidden', !onlyGoogle);
  }
  voiceWrap.append(h('span', {}, '🗣️ Pilihan suara browser'), voiceSelect, voiceTip);
  fillVoices();
  if (canSpeak) speechSynthesis.addEventListener('voiceschanged', fillVoices, { once: true });

  const testVoice = () => {
    if (!sound.checked) { toast('Aktifkan centang "Suara pembaca" dulu ya.'); return; }
    sfx.tap();
    speak('Halo teman! Aku Unyil, ayo kita belajar sambil bermain!', { style: vStyle, voiceName: vName, force: true });
  };

  const styleBtns = Object.entries(VOICE_STYLES).map(([k, v]) => h('button', {
    class: 'level-btn' + (k === vStyle ? ' active' : ''),
    onclick: (ev) => {
      vStyle = k;
      $$('.level-btn', ev.currentTarget.parentElement).forEach((x) => x.classList.toggle('active', x === ev.currentTarget));
      testVoice();
    },
  }, h('span', { class: 'lv-emoji' }, v.emoji), h('b', {}, v.label)));

  function save() {
    state.name = name.value.trim().slice(0, 20);
    state.sound = sound.checked;
    state.music = musicCheck.checked;
    state.song = songKey;
    state.sfx = sfxCheck.checked;
    state.voiceStyle = vStyle;
    state.voiceName = vName;
    state.autoMic = autoMic.checked;
    state.unlockAll = unlockAll.checked;
    store.set('musik', state.music);
    store.set('lagu', state.song);
    store.set('sfx', state.sfx);
    store.set('gayaSuara', state.voiceStyle);
    store.set('namaSuara', state.voiceName);
    store.set('autoMic', state.autoMic);
    store.set('bukaSemua', state.unlockAll);
    pickVoice();
    bgm.restart();
    const changed = level !== state.level;
    state.level = level;
    store.set('nama', state.name);
    store.set('suara', state.sound);
    store.set('level', state.level);
    store.set('setup', true);
    if (changed) { resetPanels(); applyLevelDefaults(); }
    updateHello();
    closeModal();
    go('home');
    if (first) { sfx.fanfare(); speak(`Halo ${state.name || 'teman'}! Aku Unyil! Ayo kita belajar bersama!`); }
  }

  box.replaceChildren(
    h('h2', {}, first ? '👋 Halo! Kenalan sama Unyil yuk!' : '⚙️ Pengaturan'),
    h('label', { class: 'field' }, h('span', {}, 'Nama anak'), name),
    h('div', { class: 'field' }, h('span', {}, 'Usia / tingkat belajar'), h('div', { class: 'level-grid' }, levelBtns)),
    h('div', { class: 'field' },
      h('span', {}, '🧢 Gaya suara Unyil (nada dijaga agar bunyi huruf tetap jelas)'),
      h('div', { class: 'voice-grid' }, styleBtns)),
    voiceWrap,
    h('div', { class: 'row' },
      h('button', { class: 'btn small', onclick: testVoice }, '🔊 Tes Suara Unyil'),
      h('button', {
        class: 'btn btn-ai small',
        onclick: () => { save(); go('studio'); },
      }, '🎙️ Rekam Suara Sendiri (Gratis)')),
    h('label', { class: 'field check' }, sound, h('span', {}, '🔊 Suara pembaca (teks dibacakan)')),
    h('label', { class: 'field check' }, musicCheck, h('span', {}, '🎶 Musik latar ceria anak-anak')),
    h('label', { class: 'field' }, h('span', {}, '🎼 Pilih lagu latar'), songSelect),
    h('label', { class: 'field check' }, sfxCheck, h('span', {}, '🎵 Efek suara kartun (ding, boing, hore)')),
    h('label', { class: 'field check' }, autoMic, h('span', {}, '🎤 Mikrofon otomatis menyala setelah Unyil selesai bicara')),
    first ? null : h('label', { class: 'field check' }, unlockAll, h('span', {}, '🔓 Buka semua tahap huruf (tanpa harus berurutan)')),
    h('p', { class: 'ai-status' }, state.ai
      ? `✅ AI Unyil (${state.provider === 'gemini' ? 'Google Gemini' : 'Claude'}) aktif — model ${state.model}`
      : '🔌 AI belum aktif. Isi GEMINI_API_KEY (gratis dari aistudio.google.com/apikey) atau ANTHROPIC_API_KEY di Environment Variables Vercel / file .env.'),
    h('div', { class: 'row' },
      first ? null : h('button', { class: 'btn', onclick: closeModal }, 'Batal'),
      h('button', { class: 'btn btn-primary', onclick: save }, first ? 'Ayo Mulai! 🚀' : 'Simpan')));
}

/* =============================================================
   Mulai
   ============================================================= */
async function checkAI() {
  try {
    const r = await fetch('/api/status');
    const d = await r.json();
    state.ai = !!d.ai;
    state.provider = d.provider || null;
    state.model = d.model || null;
  } catch {
    state.ai = false;
    state.provider = null;
    state.model = null;
  }
  document.body.classList.toggle('no-ai', !state.ai);
  $('#aiBanner').classList.toggle('hidden', state.ai);
}

function init() {
  renderStars();
  updateHello();
  applyLevelDefaults();
  const hm = $('#homeMascot');
  if (hm) {
    hm.replaceChildren(makeUnyil());
    hm.addEventListener('click', () => {
      sfx.tap();
      flashHappy(1400);
      speak(pick([
        `Halo ${state.name || 'teman'}! Aku Unyil! Ayo kita belajar sambil bermain!`,
        'Hore! Ayo kita membaca dan berhitung sama-sama!',
        'Hai teman pintar! Mau main tebak huruf atau membaca bertahap?',
      ]));
    });
  }
  $$('[data-go]').forEach((b) => b.addEventListener('click', () => { sfx.tap(); go(b.dataset.go); }));
  $$('.tab').forEach((t) => t.addEventListener('click', () => { stopReading(); showPanel(t.closest('.screen'), t.dataset.tab); }));
  $('#btnBack').addEventListener('click', goBack);
  $('#btnHome').addEventListener('click', () => go('home'));
  $('#btnMusic').addEventListener('click', () => bgm.toggle());
  $('#btnSettings').addEventListener('click', () => openSettings(false));
  // Browser HP mewajibkan sentuhan pertama sebelum musik bisa mulai
  const unlockOnce = () => { bgm.unlock(); };
  document.addEventListener('pointerdown', unlockOnce, { once: true });
  document.addEventListener('keydown', unlockOnce, { once: true });
  bgm.updateBtn();
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && store.get('setup', false)) closeModal(); });
  try { history.replaceState({ screen: 'home' }, ''); } catch { /* abaikan */ }
  window.addEventListener('popstate', (e) => {
    const target = e.state?.screen || 'home';
    go(target === 'lesson' ? 'tahap' : target, { fromPop: true });
  });
  setupPWA();
  checkAI().then(() => { if (!store.get('setup', false)) openSettings(true); });
}

function setupPWA() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  let deferred = null;
  const bar = $('#installBar');
  const btn = $('#btnInstall');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    if (bar) bar.classList.remove('hidden');
  });
  if (btn) {
    btn.addEventListener('click', async () => {
      if (!deferred) return;
      deferred.prompt();
      const res = await deferred.userChoice.catch(() => null);
      deferred = null;
      if (res?.outcome === 'accepted' && bar) bar.classList.add('hidden');
    });
  }
  window.addEventListener('appinstalled', () => {
    if (bar) bar.classList.add('hidden');
    toast('🎉 Studi Anak sudah terpasang di layar utama HP!');
  });
}

init();
