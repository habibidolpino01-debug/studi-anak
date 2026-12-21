'use strict';
/* =============================================================
   BELAJAR MEMBACA BERTAHAP
   Mengikuti tabel suku kata: a i u e o → ba bi bu be bo → ca ci cu ce co → ...
   - Kak Claude membuat kata latihan yang HANYA memakai suku kata yang sudah dipelajari
   - Kak Claude mendengarkan anak membaca (mikrofon), menegur dengan lembut, dan memberi arahan
   (File ini memakai fungsi bersama dari app.js: h, speak, api, addStar, toast, store, state, dll.)
   ============================================================= */

const VOWELS = ['a', 'i', 'u', 'e', 'o'];
const STAGE_COLORS = ['#ef3e4a', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#7cb342'];
const STAGE_ICONS = {
  A: '🍎', B: '⚽', C: '🐱', D: '🦆', F: '🐟', G: '🦒', H: '🏠', J: '🍉', K: '🚗', L: '🦁', M: '🥭',
  N: '🍍', P: '✏️', Q: '👑', R: '🐰', S: '☀️', T: '🌳', V: '🚐', W: '🥕', X: '🎼', Y: '🪀', Z: '🦓',
};
// Baris E, I, O, U pada tabel (ea ei eu ..., ia ii iu ...) hanyalah gabungan vokal,
// jadi sudah tercakup di tahap A. Tahap konsonan mengikuti urutan tabel.
const STAGES = [
  { huruf: 'A', suku: VOWELS },
  ...'bcdfghjklmnpqrstvwxyz'.split('').map((c) => ({ huruf: c.toUpperCase(), suku: VOWELS.map((v) => c + v) })),
].map((s, i) => ({ ...s, color: STAGE_COLORS[i % STAGE_COLORS.length], icon: STAGE_ICONS[s.huruf] || '' }));

/* Pengenal suara kadang menulis bunyi suku kata sebagai nama huruf (misal "ka" → "K"),
   atau melengkapi vokal/suku kata terbuka menjadi kata pendek ("a" → "ah", "ka" → "kak"). */
const LETTER_NAMES = {
  a: ['a'], b: ['be'], c: ['ce'], d: ['de'], e: ['e'], f: ['ef', 'fe'], g: ['ge'], h: ['ha'], i: ['i'],
  j: ['je'], k: ['ka'], l: ['el'], m: ['em'], n: ['en'], o: ['o'], p: ['pe'], q: ['ki', 'qi'], r: ['er'],
  s: ['es'], t: ['te'], u: ['u'], v: ['fe', 've'], w: ['we'], x: ['eks', 'xe'], y: ['ye'], z: ['zet', 'ze'],
};
const VOWEL_ALIASES = {
  a: ['a', 'ah', 'ha', 'ak'],
  i: ['i', 'ih', 'hi', 'yi', 'iya', 'ini'],
  u: ['u', 'uh', 'hu', 'wu'],
  e: ['e', 'eh', 'he', 'ey'],
  o: ['o', 'oh', 'ho', 'ok'],
};
const SYL_EXTRA = {
  ba: ['mba', 'mbak'],
  bu: ['ibu'],
  ci: ['cie'],
  ga: ['nggak', 'engga'],
  ya: ['iya'],
};
const NUM_WORDS = { 0: 'nol', 1: 'satu', 2: 'dua', 3: 'tiga', 4: 'empat', 5: 'lima', 6: 'enam', 7: 'tujuh', 8: 'delapan', 9: 'sembilan', 10: 'sepuluh' };

/* Bank kata cadangan (dipakai jika AI tidak aktif). Hanya kata berpola konsonan+vokal. */
const WORD_BANK = [
  ['ibu', '👩'], ['abu', ''], ['bau', '👃'], ['bibi', '👩'], ['bobo', '😴'], ['ubi', '🍠'], ['aba', ''],
  ['cabe', '🌶️'], ['cuci', '🧼'], ['cucu', '👶'], ['baca', '📖'], ['coba', ''],
  ['dadu', '🎲'], ['dua', '✌️'], ['dia', ''], ['ide', '💡'], ['dada', ''], ['budi', '👦'], ['adu', ''],
  ['foto', '📷'], ['sofa', '🛋️'], ['kafe', '☕'],
  ['gigi', '🦷'], ['gua', ''], ['guci', '🏺'], ['bagi', ''], ['dagu', ''], ['gado', ''],
  ['hiu', '🦈'], ['bahu', ''], ['hobi', ''], ['jahe', ''], ['dahi', ''],
  ['baju', '👕'], ['jaga', ''], ['jadi', ''], ['juga', ''],
  ['kaki', '🦶'], ['kuda', '🐴'], ['buku', '📚'], ['kado', '🎁'], ['kue', '🍰'], ['kaca', ''], ['kuku', ''], ['koki', '👨‍🍳'],
  ['lagu', '🎵'], ['bola', '⚽'], ['bulu', '🪶'], ['lucu', ''], ['lada', ''], ['labu', '🎃'], ['lele', '🐟'], ['gula', '🍬'], ['palu', '🔨'],
  ['madu', '🍯'], ['mama', '👩'], ['meja', ''], ['muka', ''], ['lima', '🖐️'], ['mie', '🍜'], ['cumi', '🦑'], ['kamu', ''], ['malu', ''],
  ['nasi', '🍚'], ['nama', ''], ['nada', '🎵'], ['dana', ''], ['kelapa', '🥥'], ['naga', '🐉'],
  ['papa', '👨'], ['paku', '📌'], ['padi', '🌾'], ['pipi', ''], ['pepaya', '🍈'], ['apa', ''], ['kopi', '☕'], ['pita', '🎀'],
  ['roti', '🍞'], ['rusa', '🦌'], ['raja', '👑'], ['biru', '🔵'], ['jari', '✋'], ['baru', ''], ['duri', ''], ['rapi', ''], ['roda', '🛞'],
  ['sapi', '🐄'], ['susu', '🥛'], ['sapu', '🧹'], ['soto', '🍲'], ['sate', '🍢'], ['sore', '🌇'], ['suka', ''], ['satu', '☝️'], ['dasi', '👔'], ['siku', ''],
  ['topi', '🧢'], ['tali', '🪢'], ['tiga', ''], ['toko', '🏪'], ['batu', '🪨'], ['mata', '👀'], ['kota', '🏙️'], ['tamu', ''], ['sepatu', '👟'], ['tisu', '🧻'], ['tahu', ''],
  ['lava', '🌋'], ['video', '📹'], ['vila', '🏡'], ['diva', ''],
  ['sawi', '🥬'], ['cuaca', '☁️'], ['bawa', ''], ['jiwa', ''], ['dewa', ''],
  ['yoyo', '🪀'], ['kayu', '🪵'], ['buaya', '🐊'], ['saya', ''],
  ['zona', ''], ['gizi', '🥗'],
].map(([kata, emoji]) => ({ kata, emoji }));

const SENTENCE_BANK = [
  'ibu baca', 'bibi cuci', 'ada dadu', 'dia coba', 'ini ibu budi', 'budi baca buku', 'mata ada dua',
  'aku suka susu', 'ibu beli sapu', 'topi budi biru', 'baju bibi baru', 'saya suka kue', 'meja ini rapi',
  'kuda itu lucu', 'kita ke kota', 'ibu ke toko', 'lagu ini lucu', 'sapi itu lucu', 'papa suka kopi',
];

const STEP_LABEL = {
  kenal: 'Langkah 1 · Kenalan dengan suku kata',
  acak: 'Langkah 2 · Baca suku kata acak',
  kata: 'Langkah 3 · Baca kata',
  kalimat: 'Langkah 4 · Baca kalimat',
};

/* ---------- Pengenal suara (Web Speech API bawaan browser) ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const micSupported = !!SR && window.isSecureContext;

/* ---------- Kemajuan belajar ---------- */
const tahap = {
  get() { return store.get('tahap', { unlocked: 0, stars: {} }); },
  save(p) { store.set('tahap', p); },
};
const isUnlocked = (i) => state.unlockAll || i <= tahap.get().unlocked;

/* ---------- Pembantu ---------- */
function allowedUpTo(idx) { return new Set(STAGES.slice(0, idx + 1).flatMap((s) => s.suku)); }

function segment(word, allowed) {
  const memo = new Map();
  const go = (i) => {
    if (i === word.length) return [];
    if (memo.has(i)) return memo.get(i);
    let res = null;
    for (const len of [2, 1]) {
      const s = word.slice(i, i + len);
      if (s.length === len && allowed.has(s)) {
        const rest = go(i + len);
        if (rest) { res = [s, ...rest]; break; }
      }
    }
    memo.set(i, res);
    return res;
  };
  return go(0);
}

function normText(s) {
  return String(s || '').toLowerCase()
    .replace(/\d+/g, (d) => (NUM_WORDS[d] ? ` ${NUM_WORDS[d]} ` : d))
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function lev(a, b) {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** Apakah yang terdengar sesuai target? (sedikit longgar karena pengenal suara tidak sempurna) */
function judge(item, alts) {
  const target = normText(item.text);
  const T = target.replace(/ /g, '');
  const Tsq = T.replace(/(.)\1+/g, '$1');
  for (const alt of alts) {
    const n = normText(alt);
    if (!n) continue;
    const flat = n.replace(/ /g, '');
    const flatSq = flat.replace(/(.)\1+/g, '$1');
    const tokens = n.split(' ');
    if (flat === T || flatSq === Tsq) return true;
    if (item.type === 'suku') {
      if (tokens.some((t) => {
        const sq = t.replace(/(.)\1+/g, '$1');
        return t === target || sq === target
          || t === target + 'h' || sq === target + 'h'
          || t === target + 'k' || sq === target + 'k'
          || (t.length === 1 && LETTER_NAMES[t]?.includes(target))
          || VOWEL_ALIASES[target]?.includes(t) || VOWEL_ALIASES[target]?.includes(sq)
          || SYL_EXTRA[target]?.includes(t) || SYL_EXTRA[target]?.includes(sq);
      })) return true;
      if (flat === target + target) return true;
    } else if (item.type === 'kata') {
      if (tokens.includes(target)) return true;
      if (T.length >= 5 && lev(flat, T) <= 1) return true;
    } else if (lev(flat, T) <= Math.max(1, Math.floor(T.length * 0.14))) {
      return true;
    }
  }
  return false;
}

/** Indeks suku kata (atau kata, untuk kalimat) pertama yang tidak terdengar. */
function firstMissing(item, heard) {
  const hh = normText(heard).replace(/ /g, '');
  let pos = 0;
  for (let i = 0; i < item.suku.length; i++) {
    const at = hh.indexOf(item.suku[i], pos);
    if (at < 0 || at > pos + 1) return i;
    pos = at + item.suku[i].length;
  }
  return -1;
}

const modelReading = (item) => (item.type === 'kata' ? `${item.suku.join('... ')}... ${item.text}` : item.text);

function localFeedback(item, heard) {
  if (item.type === 'suku') {
    const t = item.text;
    return t.length === 2
      ? `Hampir! Unyil mendengar "${heard}". Huruf ${t[0].toUpperCase()} bertemu ${t[1]}, dibaca ${t}. Ayo coba lagi!`
      : `Hampir! Ini huruf ${t.toUpperCase()}, dibaca ${t}. Buka mulutmu lebar-lebar, lalu coba lagi ya!`;
  }
  const i = firstMissing(item, heard);
  const part = item.suku[Math.max(0, i)];
  if (item.type === 'kata') {
    return `Bagus, kamu sudah berani mencoba! Coba perhatikan bagian "${part}". Baca pelan-pelan: ${item.suku.join('... ')}. Ayo coba lagi!`;
  }
  return `Hebat, sudah mencoba! Perhatikan kata "${part}". Ayo baca pelan-pelan, satu kata demi satu kata.`;
}

function instructionText(item) {
  const t = item.text;
  if (item.mode === 'kenal') {
    return t.length === 1
      ? `Ini huruf ${t.toUpperCase()}, dibaca ${t}. Ayo ikuti Unyil: ${t}!`
      : `${t[0].toUpperCase()} bertemu ${t[1]}, dibaca ${t}. Ayo ikuti Unyil: ${t}!`;
  }
  if (item.retry) return 'Kita coba lagi yang tadi, ya. Kamu pasti bisa!';
  if (item.mode === 'acak') return 'Coba baca suku kata ini, ya!';
  if (item.mode === 'kata') return 'Sekarang baca kata ini. Pelan-pelan saja, satu suku kata demi satu suku kata.';
  return 'Wah, sekarang kita baca kalimat! Baca satu kata demi satu kata, ya.';
}

/* ---------- Menyusun sesi latihan ---------- */
async function buildSession(idx) {
  const stage = STAGES[idx];
  const allowed = allowedUpTo(idx);
  const mk = (type, mode, text, extra = {}) => ({
    type, mode, text, ...extra,
    suku: type === 'suku' ? [text] : type === 'kata' ? segment(text, allowed) : text.split(' '),
  });

  // Langkah 1: kenalan (dicontohkan dulu), Langkah 2: acak + ulangan huruf sebelumnya
  const items = stage.suku.map((s) => mk('suku', 'kenal', s));
  const review = idx > 0 ? shuffle([...allowed].filter((s) => !stage.suku.includes(s))).slice(0, 2) : [];
  shuffle([...shuffle(stage.suku).slice(0, 5 - review.length), ...review]).forEach((s) => items.push(mk('suku', 'acak', s)));

  if (idx > 0) {
    let aiWords = [];
    let aiSentences = [];
    if (state.ai) {
      try {
        const d = await api('reading-words', { allowed: [...allowed], baru: stage.suku });
        aiWords = d.kata || [];
        aiSentences = d.kalimat || [];
      } catch (e) {
        console.warn('Kata dari AI gagal, memakai kata cadangan:', e.message);
      }
    }
    const hasNew = (wd) => segment(wd, allowed)?.some((s) => stage.suku.includes(s));
    const offline = shuffle(WORD_BANK.filter((wd) => segment(wd.kata, allowed)));
    offline.sort((a, b) => hasNew(b.kata) - hasNew(a.kata));
    const seen = new Set();
    const words = [...aiWords, ...offline]
      .filter((wd) => wd && wd.kata && !seen.has(wd.kata) && seen.add(wd.kata) && segment(wd.kata, allowed)?.length >= 2)
      .slice(0, 5);
    words.forEach((wd) => items.push(mk('kata', 'kata', wd.kata, { emoji: wd.emoji })));

    if (idx >= 3) {
      const okSentence = (k) => k.split(' ').every((wd) => segment(wd, allowed));
      const sentences = aiSentences.filter(okSentence);
      if (sentences.length < 2) sentences.push(...shuffle(SENTENCE_BANK.filter(okSentence)));
      [...new Set(sentences)].slice(0, 2).forEach((k) => items.push(mk('kalimat', 'kalimat', k)));
    }
  }
  return items;
}

/* =============================================================
   Layar peta tahap
   ============================================================= */
function micNotice() {
  if (micSupported) return null;
  const why = !SR
    ? 'Browser ini belum bisa mendengar suara. Pakai Google Chrome atau Microsoft Edge agar Unyil bisa mendengarkan.'
    : 'Mikrofon hanya bisa dipakai lewat alamat http://localhost atau https. Lihat README untuk membukanya di HP.';
  return h('div', { class: 'banner' }, '🎤 ' + why + ' Sementara itu, adek tetap bisa berlatih dengan tombol "Sudah kubaca".');
}

function renderPath() {
  const el = $('#tahapBody');
  const p = tahap.get();
  const nextIdx = Math.min(p.unlocked, STAGES.length - 1);
  el.replaceChildren(
    h('div', { class: 'coach' },
      h('div', { class: 'coach-avatar' }, makeUnyil('sm')),
      h('div', { class: 'bubble' }, `Halo! Aku Unyil! Ayo belajar membaca bertahap seperti tabel ini. Sekarang giliran huruf ${STAGES[nextIdx].huruf}. Unyil akan mendengarkan kamu membaca, ya!`)),
    micNotice(),
    h('div', { class: 'stage-grid' }, STAGES.map((s, i) => {
      const open = isUnlocked(i);
      const st = p.stars[i] || 0;
      return h('button', {
        class: 'stage-tile' + (open ? '' : ' locked') + (i === nextIdx ? ' current' : ''),
        style: `--c:${s.color}`,
        onclick: () => {
          if (open) return startLesson(i);
          toast('🔒 Selesaikan huruf sebelumnya dulu, ya!');
          speak('Selesaikan huruf sebelumnya dulu, ya!');
        },
      },
      h('div', { class: 'stage-head' }, `${s.huruf} ${s.huruf.toLowerCase()}`, s.icon ? h('span', { class: 'stage-icon' }, s.icon) : null),
      h('div', { class: 'stage-suku' }, s.suku.join(' ')),
      h('div', { class: 'stage-stars' }, !open ? '🔒' : st ? '⭐'.repeat(st) + '☆'.repeat(3 - st) : i === nextIdx ? '▶ Mulai' : '☆☆☆'));
    })));
}
screenHooks.tahap = renderPath;

/* =============================================================
   Layar pelajaran
   ============================================================= */
let L = null;          // sesi yang sedang berjalan
let recog = null;      // pengenal suara aktif
let recogStartAt = 0;  // waktu mulai dengar (cegah klik berulang membatalkan rekaman)
let listenTimer = null;
let retryTimer = null;
let listenToken = 0;   // untuk membatalkan callback lama
let loadToken = 0;     // untuk membatalkan startLesson yang tersusul

function stopListening() {
  listenToken++;
  clearTimeout(listenTimer); listenTimer = null;
  clearTimeout(retryTimer); retryTimer = null;
  if (recog) { try { recog.abort(); } catch { /* abaikan */ } recog = null; }
  if (typeof bgm !== 'undefined') bgm.setMicPause(false);
  document.body.classList.remove('is-listening');
  if (L?.ui) setMicUI(false);
}
leaveHooks.push(() => { stopListening(); loadToken++; });

async function startLesson(idx) {
  go('lesson');
  const myLoad = ++loadToken;
  const body = $('#lessonBody');
  body.replaceChildren(h('div', { class: 'card center' },
    makeUnyil('md'),
    h('p', {}, idx === 0 || !state.ai ? 'Unyil sedang menyiapkan pelajaran...' : '✨ Unyil sedang menyiapkan kata latihan untukmu...')));
  const items = await buildSession(idx);
  if (myLoad !== loadToken || state.screen !== 'lesson') return;
  L = { idx, stage: STAGES[idx], items, total: items.length, pos: 0, attempts: 0, firstTry: 0, busy: false };
  showItem();
}

function showItem() {
  stopListening();
  if (L.pos >= L.items.length) return finishLesson();
  L.item = L.items[L.pos];
  L.attempts = 0;
  L.busy = false;
  renderLesson();
  coach(instructionText(L.item), { listenAfter: true });
}

/** Unyil berbicara (teks + suara). Setelah selesai memberi jeda 450ms agar saluran audio Android siap untuk mikrofon. */
function coach(text, { listenAfter = false, then = null } = {}) {
  if (!L?.ui) return;
  L.ui.bubble.textContent = text;
  const tok = listenToken;
  let done = false;
  const after = () => {
    if (done) return;
    done = true;
    if (!L || tok !== listenToken || state.screen !== 'lesson') return;
    if (then) then();
    else if (listenAfter && state.autoMic && micSupported) {
      clearTimeout(listenTimer);
      listenTimer = setTimeout(() => {
        if (tok === listenToken && L && !L.busy && state.screen === 'lesson') startListening({ auto: true });
      }, 450);
    }
  };
  if (!state.sound || !canSpeak) {
    setTimeout(after, then ? 1400 : 300);
  } else {
    speak(text, { onend: after });
    setTimeout(after, 3000 + text.length * 110); // cadangan bila suara macet
  }
}

function renderTarget(item, { reveal = false, bad = -1 } = {}) {
  if (item.type === 'suku') return h('div', { class: 'target-suku' }, item.text);
  if (item.type === 'kata') {
    return h('div', { class: 'target-kata' },
      reveal && item.emoji ? h('div', { class: 'target-emoji' }, item.emoji) : null,
      h('div', { class: 'target-syl' }, item.suku.map((s, i) => [
        i ? h('span', { class: 'dot' }, '·') : null,
        h('button', { class: 'syl' + (i === bad ? ' bad' : ''), title: 'Ketuk untuk mendengar', onclick: () => { stopListening(); speak(s, { rate: 0.7 }); } }, s),
      ])),
      reveal ? h('div', { class: 'target-word' }, item.text) : null);
  }
  return h('div', { class: 'target-kalimat' }, item.suku.map((wd, i) => h('span', { class: 'kw' + (i === bad ? ' bad' : '') }, wd)));
}

function setMicUI(on) {
  document.body.classList.toggle('is-listening', !!on);
  const b = L?.ui?.mic;
  if (!b || !micSupported) return;
  b.classList.toggle('listening', on);
  b.replaceChildren(h('span', { class: 'mic-icon' }, on ? '👂' : '🎤'), on ? 'Unyil mendengarkan...' : 'Tekan, lalu baca');
}

function renderLesson() {
  const item = L.item;
  const pct = Math.round((L.pos / L.items.length) * 100);
  const bubble = h('div', { class: 'bubble' });
  const target = h('div', { class: 'target-card', style: `--c:${L.stage.color}` }, renderTarget(item));
  const heard = h('div', { class: 'heard' });
  const mic = micSupported
    ? h('button', { class: 'mic-btn', onclick: onMicTap })
    : h('button', { class: 'mic-btn self', onclick: () => correct() }, h('span', { class: 'mic-icon' }, '✔'), 'Sudah kubaca');
  const accept = micSupported
    ? h('button', { class: 'btn small', title: 'Ketuk jika adek sudah membacanya dengan benar', onclick: () => { stopListening(); correct(); } }, '✔ Sudah kubaca')
    : null;

  L.ui = { bubble, target, heard, mic, accept };
  $('#lessonBody').replaceChildren(
    h('div', { class: 'lesson-top' },
      h('div', { class: 'lesson-title', style: `--c:${L.stage.color}` }, `Huruf ${L.stage.huruf}`),
      h('div', { class: 'progress' }, h('div', { class: 'progress-bar', style: `width:${pct}%` })),
      h('span', { class: 'progress-num' }, `${Math.min(L.pos + 1, L.items.length)}/${L.items.length}`)),
    h('div', { class: 'step-label' }, item.retry ? '🔁 Mengulang yang tadi' : STEP_LABEL[item.mode]),
    h('div', { class: 'coach' }, h('div', { class: 'coach-avatar' }, makeUnyil('sm')), bubble),
    target,
    heard,
    h('div', { class: 'row center' }, mic),
    h('div', { class: 'row center' },
      h('button', { class: 'btn small', onclick: () => { stopListening(); speak(modelReading(item), { rate: 0.7 }); } }, '🔊 Dengar contoh'),
      accept,
      h('button', { class: 'btn small', onclick: () => { stopListening(); next(); } }, 'Lewati ➜')),
    h('div', { class: 'stage-strip' },
      h('span', { class: 'hint-text' }, 'Suku kata huruf ini (ketuk untuk mendengar):'),
      h('div', { class: 'row center' }, L.stage.suku.map((s) => h('button', { class: 'mini-syl', style: `--c:${L.stage.color}`, onclick: () => { stopListening(); speak(s, { rate: 0.7 }); } }, s)))));
  setMicUI(false);
  micNotice() && $('#lessonBody').append(micNotice());
}

function onMicTap() {
  if (!L || L.busy || !micSupported) return;
  if (recog) {
    // Cegah klik berulang/spam dalam < 800ms langsung memutus rekaman yang baru mulai
    if (Date.now() - recogStartAt < 800) return;
    try { recog.stop(); } catch { /* abaikan */ }
    return;
  }
  const wasSpeaking = canSpeak && (speechSynthesis.speaking || speechSynthesis.pending);
  stopListening();
  stopReading();
  if (wasSpeaking) {
    // Beri jeda singkat agar audio TTS Android benar-benar berhenti sebelum membuka mikrofon
    const tok = listenToken;
    L.ui.heard.textContent = '🎤 Menyiapkan mikrofon...';
    listenTimer = setTimeout(() => {
      if (tok === listenToken && L && !L.busy && state.screen === 'lesson') startListening({ auto: false });
    }, 300);
  } else {
    startListening({ auto: false });
  }
}

function startListening({ auto = false, retry = 0, seen = null } = {}) {
  if (!L || recog || L.busy || !micSupported) return;
  if (typeof bgm !== 'undefined') bgm.setMicPause(true);
  const tok = listenToken;
  const allSeen = seen || new Set();
  const rec = new SR();
  rec.lang = 'id-ID';
  rec.interimResults = true;
  rec.maxAlternatives = 5;
  rec.continuous = false;
  let err = null;
  let timer = null;
  let wonEarly = false;

  rec.onaudiostart = () => {
    if (tok !== listenToken || !L?.ui) return;
    L.ui.heard.classList.add('active');
    if (!allSeen.size) L.ui.heard.textContent = retry ? '🎤 Masih mendengarkan... baca lebih keras ya!' : '🎤 Mikrofon aktif — ayo baca yang keras!';
  };
  const onSound = () => {
    if (tok !== listenToken || !L?.ui || allSeen.size) return;
    L.ui.heard.classList.add('active');
    L.ui.heard.textContent = '🔊 Suara masuk! Teruskan...';
  };
  rec.onsoundstart = onSound;
  rec.onspeechstart = onSound;

  rec.onresult = (e) => {
    if (tok !== listenToken || !L || wonEarly) return;
    let latest = '';
    const results = [...e.results];
    const maxAlt = Math.max(1, ...results.map((r) => r.length));
    for (let k = 0; k < maxAlt; k++) {
      const joined = results.map((r) => (r[k] || r[0]).transcript).join(' ').trim();
      if (joined) {
        allSeen.add(joined);
        if (k === 0) latest = joined;
      }
    }
    for (const r of results) {
      for (let k = 0; k < r.length; k++) {
        const t = r[k].transcript.trim();
        if (t) allSeen.add(t);
      }
    }
    if (latest && L?.ui) {
      L.ui.heard.classList.add('active');
      L.ui.heard.textContent = `👂 "${latest}"`;
    }
    if (allSeen.size && judge(L.item, [...allSeen])) {
      wonEarly = true;
      clearTimeout(timer);
      recog = null;
      try { rec.abort(); } catch { /* abaikan */ }
      if (typeof bgm !== 'undefined') bgm.setMicPause(false);
      correct();
    }
  };

  rec.onerror = (e) => { err = e.error; };
  rec.onend = () => {
    clearTimeout(timer);
    if (recog === rec) recog = null;
    if (wonEarly || tok !== listenToken || !L) return;
    if (L.ui) L.ui.heard.classList.remove('active');
    if (err === 'aborted') {
      if (typeof bgm !== 'undefined') bgm.setMicPause(false);
      setMicUI(false);
      return;
    }
    if (err === 'not-allowed' || err === 'service-not-allowed') {
      if (typeof bgm !== 'undefined') bgm.setMicPause(false);
      setMicUI(false);
      if (auto) {
        L.ui.heard.textContent = '👆 Ketuk tombol mikrofon di bawah, lalu baca ya!';
      } else {
        coach('Unyil belum diizinkan memakai mikrofon. Minta bantuan orang tua mengizinkan mikrofon di browser, ya.');
      }
      return;
    }
    if (err === 'audio-capture') {
      if (typeof bgm !== 'undefined') bgm.setMicPause(false);
      setMicUI(false);
      coach('Mikrofon HP tidak terdeteksi atau sedang dipakai aplikasi lain. Coba tutup aplikasi lain lalu tekan mikrofon lagi, ya.');
      return;
    }
    if (err === 'language-not-supported') {
      if (typeof bgm !== 'undefined') bgm.setMicPause(false);
      setMicUI(false);
      coach('Pengenal suara Bahasa Indonesia belum aktif di HP ini. Kamu bisa pakai tombol "Sudah kubaca" di bawah, ya.');
      return;
    }
    if (err === 'network') {
      if (typeof bgm !== 'undefined') bgm.setMicPause(false);
      setMicUI(false);
      coach('Pendengaran Unyil butuh internet. Periksa koneksi internet, lalu coba lagi, ya.');
      return;
    }
    // Android Chrome sering memutus otomatis setelah 1-2 detik diam: ulangi diam-diam hingga 2 kali
    if ((err === 'no-speech' || (!err && allSeen.size === 0)) && retry < 2) {
      L.ui.heard.classList.add('active');
      L.ui.heard.textContent = '🎤 Masih mendengarkan... baca lebih dekat ke mikrofon ya!';
      retryTimer = setTimeout(() => {
        if (tok === listenToken && L && !L.busy && state.screen === 'lesson') {
          startListening({ auto, retry: retry + 1, seen: allSeen });
        }
      }, 250);
      return;
    }
    if (typeof bgm !== 'undefined') bgm.setMicPause(false);
    setMicUI(false);
    handleHeard([...allSeen]);
  };

  recog = rec;
  recogStartAt = Date.now();
  try {
    rec.start();
    setMicUI(true);
    if (!retry && L?.ui) L.ui.heard.textContent = '🎤 Menyiapkan mikrofon...';
    timer = setTimeout(() => { try { rec.stop(); } catch { /* abaikan */ } }, 7500);
  } catch {
    recog = null;
    if (typeof bgm !== 'undefined') bgm.setMicPause(false);
    setMicUI(false);
    if (auto && L?.ui) L.ui.heard.textContent = '👆 Ketuk tombol mikrofon di bawah, lalu baca ya!';
  }
}

async function handleHeard(alts) {
  const item = L.item;
  const heard = (alts[0] || '').trim();
  L.ui.heard.textContent = heard ? `👂 Unyil mendengar: "${heard}"` : '';
  if (heard && judge(item, alts)) return correct();
  if (!heard) {
    coach('Unyil belum mendengar suaramu. Tekan tombol mikrofon, lalu baca pelan dan keras dekat HP ya — atau ketuk "Sudah kubaca".');
    return;
  }

  L.attempts++;
  sfx.wrong();
  L.ui.target.replaceChildren(renderTarget(item, { bad: item.type === 'suku' ? -1 : firstMissing(item, heard) }));
  L.ui.target.classList.remove('shake'); void L.ui.target.offsetWidth; L.ui.target.classList.add('shake');

  if (L.attempts >= 3) {
    // Sudah 3 kali: contohkan dengan sabar, ulangi lagi di akhir sesi (sekali saja).
    const willRetry = !item.retry;
    if (willRetry) L.items.push({ ...item, retry: true });
    L.busy = true;
    if (item.type === 'kata') L.ui.target.replaceChildren(renderTarget(item, { reveal: true }));
    coach(`Tidak apa-apa, yang ini memang agak sulit. Dengarkan Unyil, ya: ${modelReading(item)}. ${willRetry ? 'Nanti kita coba lagi.' : 'Kita lanjut dulu, ya.'}`,
      { then: () => setTimeout(next, 500) });
    return;
  }

  let text = localFeedback(item, heard);
  if (state.ai) {
    L.busy = true;
    L.ui.bubble.textContent = '🤔 Unyil sedang memikirkan cara membantumu...';
    try {
      const d = await api('reading-feedback', { target: item.text, suku: item.suku, heard, jenis: item.type, percobaan: L.attempts });
      if (d.teks) text = d.teks;
    } catch (e) {
      console.warn('Tanggapan AI gagal, memakai tanggapan bawaan:', e.message);
    }
    if (!L || L.item !== item || state.screen !== 'lesson') return;
    L.busy = false;
  }
  coach(text, { listenAfter: true });
}

function correct() {
  if (!L || L.busy) return;
  stopListening();
  const item = L.item;
  if (L.attempts === 0) {
    addStar();
    if (!item.retry) L.firstTry++;
  } else {
    sfx.correct();
    flashHappy();
  }
  L.busy = true;
  L.ui.target.replaceChildren(renderTarget(item, { reveal: true }));
  L.ui.target.classList.add('ok');
  const praise = L.attempts === 0
    ? pick(PRAISE)
    : pick(['Nah, begitu! Kamu berhasil!', 'Yeay, sekarang sudah benar!', 'Hebat, kamu tidak menyerah!']);
  coach(item.type === 'kalimat' ? `${praise} ${item.text}.` : `${praise} ${item.text}!`, { then: () => setTimeout(next, 400) });
}

function next() {
  if (!L) return;
  L.busy = false;
  L.pos++;
  showItem();
}

function finishLesson() {
  stopListening();
  const ratio = L.total ? L.firstTry / L.total : 1;
  const stars = ratio >= 0.85 ? 3 : ratio >= 0.5 ? 2 : 1;
  const p = tahap.get();
  p.stars[L.idx] = Math.max(p.stars[L.idx] || 0, stars);
  p.unlocked = Math.max(p.unlocked, Math.min(L.idx + 1, STAGES.length - 1));
  tahap.save(p);

  const idx = L.idx;
  const nextStage = STAGES[idx + 1];
  sfx.fanfare();
  flashHappy(2400);
  confetti(45);
  $('#lessonBody').replaceChildren(h('div', { class: 'card center finish' },
    makeUnyil('md'),
    h('div', { class: 'finish-stars' }, '⭐'.repeat(stars) + '☆'.repeat(3 - stars)),
    h('h2', {}, `Hore! Huruf ${L.stage.huruf} selesai!`),
    h('p', {}, `${L.firstTry} dari ${L.total} langsung benar pada percobaan pertama.`),
    h('div', { class: 'row center' },
      h('button', { class: 'btn', onclick: () => startLesson(idx) }, '🔁 Ulangi'),
      h('button', { class: 'btn', onclick: () => go('tahap') }, '🗺️ Peta'),
      nextStage ? h('button', { class: 'btn btn-primary', onclick: () => startLesson(idx + 1) }, `Lanjut huruf ${nextStage.huruf} ➜`) : null)));
  speak(`Hore! Kamu sudah menyelesaikan huruf ${L.stage.huruf}. ${nextStage ? `Berikutnya kita belajar huruf ${nextStage.huruf}.` : 'Kamu sudah menyelesaikan semua huruf. Luar biasa!'}`);
  L = null;
}
