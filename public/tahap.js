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

/* Pengenal suara kadang menulis bunyi suku kata sebagai nama huruf (misal "ka" → "K"). */
const LETTER_NAMES = {
  a: ['a'], b: ['be'], c: ['ce'], d: ['de'], e: ['e'], f: ['ef', 'fe'], g: ['ge'], h: ['ha'], i: ['i'],
  j: ['je'], k: ['ka'], l: ['el'], m: ['em'], n: ['en'], o: ['o'], p: ['pe'], q: ['ki', 'qi'], r: ['er'],
  s: ['es'], t: ['te'], u: ['u'], v: ['fe', 've'], w: ['we'], x: ['eks', 'xe'], y: ['ye'], z: ['zet', 'ze'],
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
  for (const alt of alts) {
    const n = normText(alt);
    if (!n) continue;
    const flat = n.replace(/ /g, '');
    const tokens = n.split(' ');
    if (flat === T) return true;
    if (item.type === 'suku') {
      if (tokens.some((t) => {
        const sq = t.replace(/(.)\1+/g, '$1');
        return t === target || sq === target || t === target + 'h' || sq === target + 'h'
          || (t.length === 1 && LETTER_NAMES[t]?.includes(target));
      })) return true;
      if (flat === target + target) return true;
    } else if (item.type === 'kata') {
      if (tokens.includes(target)) return true;
      if (T.length >= 6 && lev(flat, T) <= 1) return true;
    } else if (lev(flat, T) <= Math.max(1, Math.floor(T.length * 0.12))) {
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
let listenToken = 0;   // untuk membatalkan callback lama
let loadToken = 0;     // untuk membatalkan startLesson yang tersusul

function stopListening() {
  listenToken++;
  if (recog) { try { recog.abort(); } catch { /* abaikan */ } recog = null; }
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

/** Kak Claude berbicara (teks + suara). Setelah selesai bisa otomatis mulai mendengarkan. */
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
    else if (listenAfter && state.autoMic && micSupported) startListening();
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
    ? h('button', { class: 'mic-btn', onclick: () => (recog ? recog.stop() : startListening()) })
    : h('button', { class: 'mic-btn self', onclick: () => correct() }, h('span', { class: 'mic-icon' }, '✔'), 'Sudah kubaca');
  const accept = h('button', { class: 'btn small hidden', title: 'Untuk orang tua: jika adek sebenarnya sudah benar tapi mikrofon salah dengar', onclick: () => { L.attempts = Math.max(1, L.attempts); correct(); } }, '✔ Anggap benar');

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

function startListening() {
  if (!L || recog || L.busy || !micSupported) return;
  if (canSpeak) speechSynthesis.cancel();
  const tok = listenToken;
  const rec = new SR();
  rec.lang = 'id-ID';
  rec.interimResults = true;
  rec.maxAlternatives = 5;
  rec.continuous = false;
  let alts = [];
  let err = null;
  let timer = null;
  rec.onresult = (e) => {
    const results = [...e.results];
    const n = Math.max(...results.map((r) => r.length));
    alts = Array.from({ length: n }, (_, k) => results.map((r) => (r[k] || r[0]).transcript).join(' ').trim());
    if (L?.ui) L.ui.heard.textContent = '👂 ' + alts[0];
  };
  rec.onerror = (e) => { err = e.error; };
  rec.onend = () => {
    clearTimeout(timer);
    if (recog === rec) recog = null;
    if (tok !== listenToken || !L) return;
    setMicUI(false);
    if (err === 'not-allowed' || err === 'service-not-allowed') {
      coach('Unyil belum diizinkan memakai mikrofon. Minta bantuan orang tua untuk mengizinkan mikrofon di browser, ya.');
      return;
    }
    if (err === 'network') { coach('Pendengaran Unyil butuh internet. Periksa koneksi internet, lalu coba lagi, ya.'); return; }
    if (err === 'aborted') return;
    sfx.micOff();
    handleHeard(alts);
  };
  recog = rec;
  try {
    rec.start();
    sfx.micOn();
    setMicUI(true);
    L.ui.heard.textContent = '';
    timer = setTimeout(() => { try { rec.stop(); } catch { /* abaikan */ } }, 9000);
  } catch {
    recog = null;
  }
}

async function handleHeard(alts) {
  const item = L.item;
  const heard = (alts[0] || '').trim();
  L.ui.heard.textContent = heard ? `👂 Unyil mendengar: "${heard}"` : '';
  if (heard && judge(item, alts)) return correct();
  if (!heard) {
    coach('Unyil belum mendengar suaramu. Tekan tombol mikrofon, lalu baca dengan suara yang keras dan jelas, ya.');
    return;
  }

  L.attempts++;
  sfx.wrong();
  L.ui.accept.classList.remove('hidden');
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
