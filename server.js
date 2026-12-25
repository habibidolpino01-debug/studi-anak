'use strict';
/**
 * Studi Anak — server kecil tanpa dependensi tambahan (cukup Node.js 20.12+).
 *  - Menyajikan aplikasi web dari folder /public
 *  - Meneruskan permintaan AI ke Google Gemini API (ada kuota gratis) atau Claude API (Anthropic)
 * API key HANYA disimpan di server (file .env / Environment Variables) dan tidak pernah dikirim ke browser.
 */
const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

try { process.loadEnvFile(path.join(__dirname, '.env')); } catch { /* file .env opsional */ }

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const GEMINI_KEY = (process.env.GEMINI_API_KEY || '').trim();
const GEMINI_MODEL = (process.env.GEMINI_MODEL || 'gemini-flash-latest').trim();
const CLAUDE_KEY = (process.env.ANTHROPIC_API_KEY || '').trim();
const CLAUDE_MODEL = (process.env.CLAUDE_MODEL || 'claude-haiku-4-5').trim();
const WANTED_PROVIDER = (process.env.AI_PROVIDER || '').trim().toLowerCase();

const PROVIDER = (() => {
  if (WANTED_PROVIDER === 'claude' && CLAUDE_KEY) return 'claude';
  if (WANTED_PROVIDER === 'gemini' && GEMINI_KEY) return 'gemini';
  if (GEMINI_KEY) return 'gemini';
  if (CLAUDE_KEY) return 'claude';
  return null;
})();
const MODEL = PROVIDER === 'gemini' ? GEMINI_MODEL : PROVIDER === 'claude' ? CLAUDE_MODEL : null;
const AI_ON = PROVIDER !== null;
const RATE_LIMIT = Number(process.env.RATE_LIMIT_PER_MINUTE) || 40;
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_BODY = 10 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

/* ------------------------------------------------------------------ */
/*  Pengaturan tingkat usia                                            */
/* ------------------------------------------------------------------ */
const LEVELS = {
  kecil: {
    label: 'anak usia 4–6 tahun (TK) yang baru belajar membaca',
    kalimat: '3–4 kalimat sangat pendek (3–5 kata per kalimat) dengan kata-kata 2 suku kata yang umum',
    soal: 2,
    kata: 'kata benda sehari-hari yang terdiri dari 2 suku kata (contoh: bola, buku, sapi)',
    math: 'penjumlahan atau pengurangan dengan angka 1–10, hasil tidak lebih dari 10',
  },
  sedang: {
    label: 'anak usia 7–9 tahun (SD kelas 1–3)',
    kalimat: '5–7 kalimat sederhana (5–10 kata per kalimat)',
    soal: 3,
    kata: 'kata yang terdiri dari 3 suku kata (contoh: kelinci, sepatu, jendela)',
    math: 'penjumlahan/pengurangan sampai 100 atau perkalian sederhana (1–10)',
  },
  besar: {
    label: 'anak usia 10–12 tahun (SD kelas 4–6)',
    kalimat: '8–10 kalimat dengan kosakata yang lebih kaya',
    soal: 3,
    kata: 'kata yang lebih menantang dengan 4–5 suku kata (contoh: perpustakaan, matahari)',
    math: 'soal cerita dua langkah memakai perkalian, pembagian, penjumlahan, atau pengurangan; hasil bilangan bulat sampai 1000',
  },
};

const WORD_THEMES = ['hewan', 'buah dan sayur', 'benda di rumah', 'kendaraan', 'alam', 'makanan', 'alat sekolah', 'anggota tubuh', 'pekerjaan', 'tempat'];
const MATH_THEMES = ['pasar', 'kebun', 'sekolah', 'pesta ulang tahun', 'kebun binatang', 'dapur', 'taman bermain', 'perpustakaan', 'pantai', 'toko kue', 'lomba 17 Agustus'];

const SYSTEM_PROMPT = `Kamu adalah "Unyil", teman belajar membaca dan berhitung yang ceria, lucu, sabar, dan penyayang untuk anak-anak Indonesia.
Aturan wajib:
- Selalu gunakan Bahasa Indonesia yang baik, sederhana, akrab, dan mudah dipahami anak.
- Konten 100% aman untuk anak: tanpa kekerasan, hal menakutkan, kata kasar, konten dewasa, SARA, atau merek dagang.
- Jangan pernah meminta atau menyebut data pribadi (alamat, sekolah, nomor telepon, dan sebagainya).
- Selalu positif dan menyemangati. Jangan pernah mengejek kesalahan anak.
- Jika diminta format JSON, balas HANYA dengan JSON valid, tanpa teks tambahan dan tanpa blok kode markdown.`;

/* ------------------------------------------------------------------ */
/*  Pembantu                                                           */
/* ------------------------------------------------------------------ */
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const arr = (v) => (Array.isArray(v) ? v : []);
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

class ClientError extends Error {
  constructor(status, message) { super(message); this.clientStatus = status; this.clientMsg = message; }
}
const badAI = () => Object.assign(new Error('Format jawaban AI tidak sesuai'), { badAI: true });

async function askClaude(prompt, maxTokens = 1024) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': CLAUDE_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: maxTokens,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: prompt }],
    }),
    signal: AbortSignal.timeout(45_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return arr(data.content).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
}

async function askGemini(prompt, maxTokens = 1024, { json = false } = {}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent`;
  const generationConfig = {
    maxOutputTokens: Math.max(maxTokens, 1024),
  };
  if (json) generationConfig.responseMimeType = 'application/json';
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-goog-api-key': GEMINI_KEY,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig,
    }),
    signal: AbortSignal.timeout(45_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const parts = arr(data?.candidates?.[0]?.content?.parts);
  const text = parts.filter((p) => typeof p?.text === 'string' && !p?.thought).map((p) => p.text).join('').trim();
  if (!text) throw badAI();
  return text;
}

function askAI(prompt, maxTokens = 1024, opts = {}) {
  return PROVIDER === 'gemini' ? askGemini(prompt, maxTokens, opts) : askClaude(prompt, maxTokens);
}

function parseJSON(text) {
  const t = String(text).replace(/```(?:json)?/gi, '');
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start < 0 || end <= start) throw badAI();
  try { return JSON.parse(t.slice(start, end + 1)); } catch { throw badAI(); }
}

/** Menghitung ekspresi aritmetika sederhana (hanya angka & + - * / ( )) untuk memeriksa jawaban AI. */
function safeEval(expr) {
  const e = String(expr || '').replace(/×/g, '*').replace(/[÷:]/g, '/').trim();
  if (!e || e.length > 80 || !/^[\d\s+\-*/().]+$/.test(e)) return null;
  try {
    const v = Function(`"use strict"; return (${e});`)();
    return Number.isFinite(v) ? v : null;
  } catch { return null; }
}

/* ---------- Pembantu membaca bertahap ---------- */
const SYL_RE = /^[a-z]{1,2}$/;
const BLOCKED = new Set(['babi', 'bego', 'bodo', 'tai', 'tahi', 'sabu']);

/** Memecah kata menjadi suku kata yang SUDAH dikenal anak. Mengembalikan null jika tidak bisa. */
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

function friendlyError(e) {
  const msg = String(e?.message || '');
  const label = PROVIDER === 'gemini' ? 'Gemini' : 'Claude';
  const keyName = PROVIDER === 'gemini' ? 'GEMINI_API_KEY' : 'ANTHROPIC_API_KEY';
  const modelVar = PROVIDER === 'gemini' ? 'GEMINI_MODEL' : 'CLAUDE_MODEL';
  if (e?.name === 'TimeoutError') return 'Unyil terlalu lama menjawab. Coba lagi ya.';
  if (e?.status === 401 || (e?.status === 400 && /api[_ ]?key/i.test(msg))) return `API key ${label} tidak valid. Minta orang tua memeriksa ${keyName}.`;
  if (e?.status === 403) return `API key ${label} tidak punya izin. Periksa pengaturan akun ${label}.`;
  if (e?.status === 404) return `Model "${MODEL}" tidak ditemukan. Periksa ${modelVar} di pengaturan server.`;
  if (/credit balance/i.test(msg)) return 'Saldo kredit Claude habis. Orang tua bisa mengisi ulang di console.anthropic.com atau ganti ke Gemini gratis.';
  if (e?.status === 429 || e?.status === 529) return 'Kuota AI lagi penuh atau sibuk. Tunggu sebentar lalu coba lagi ya.';
  if (e?.badAI) return 'Jawaban Unyil kurang rapi. Coba sekali lagi ya.';
  return 'Unyil sedang tidak bisa dihubungi. Periksa internet lalu coba lagi.';
}

/* ------------------------------------------------------------------ */
/*  Endpoint AI                                                        */
/* ------------------------------------------------------------------ */
const handlers = {
  /** Cerita pendek + soal pemahaman */
  async story(body, lv) {
    const topic = clean(body.topic, 60) || 'bebas (pilih tema yang ceria dan mendidik)';
    const prompt = `Buat satu cerita pendek untuk latihan membaca ${lv.label}.
Tema: ${topic}
Panjang: ${lv.kalimat}.
Sisipkan pesan moral yang baik secara halus.
Lalu buat ${lv.soal} pertanyaan pemahaman pilihan ganda tentang isi cerita, masing-masing dengan 3 pilihan jawaban singkat.

Format JSON:
{"judul":"...","emoji":"satu emoji yang cocok","kalimat":["kalimat 1","kalimat 2"],"soal":[{"tanya":"...","pilihan":["...","...","..."],"jawaban":0}]}
"jawaban" adalah indeks (0, 1, atau 2) dari pilihan yang benar. Acak posisi jawaban yang benar.`;
    const d = parseJSON(await askAI(prompt, 2000, { json: true }));
    const kalimat = arr(d.kalimat).map((s) => clean(s, 300)).filter(Boolean).slice(0, 12);
    const soal = arr(d.soal)
      .map((q) => ({
        tanya: clean(q?.tanya, 200),
        pilihan: arr(q?.pilihan).map((p) => clean(p, 100)).filter(Boolean).slice(0, 4),
        jawaban: Number(q?.jawaban),
      }))
      .filter((q) => q.tanya && q.pilihan.length >= 2 && Number.isInteger(q.jawaban) && q.jawaban >= 0 && q.jawaban < q.pilihan.length);
    if (!kalimat.length) throw badAI();
    return { judul: clean(d.judul, 100) || 'Cerita untukmu', emoji: clean(d.emoji, 12) || '📖', kalimat, soal };
  },

  /** Daftar kata yang dipecah menjadi suku kata */
  async words(body, lv) {
    const theme = pick(WORD_THEMES);
    const prompt = `Buat 6 kata untuk latihan mengeja suku kata bagi ${lv.label}.
Jenis kata: ${lv.kata}. Tema: ${theme}.
Pecah setiap kata menjadi suku kata sesuai kaidah Bahasa Indonesia, beri satu emoji yang cocok, dan satu kalimat contoh yang pendek.

Format JSON:
{"kata":[{"kata":"buku","suku":["bu","ku"],"emoji":"📘","kalimat":"Adi membaca buku."}]}
Gabungan semua suku kata harus sama persis dengan katanya. Gunakan huruf kecil.`;
    const d = parseJSON(await askAI(prompt, 1200, { json: true }));
    const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
    const kata = arr(d.kata)
      .map((k) => ({
        kata: clean(k?.kata, 30).toLowerCase(),
        suku: arr(k?.suku).map((s) => clean(s, 10).toLowerCase()).filter(Boolean),
        emoji: clean(k?.emoji, 12) || '🔤',
        kalimat: clean(k?.kalimat, 150),
      }))
      .filter((k) => k.kata && k.suku.length >= 2 && norm(k.suku.join('')) === norm(k.kata));
    if (!kata.length) throw badAI();
    return { kata };
  },

  /** Soal cerita matematika */
  async 'word-problem'(body, lv) {
    const theme = pick(MATH_THEMES);
    const prompt = `Buat 1 soal cerita matematika untuk ${lv.label}.
Tingkat kesulitan: ${lv.math}.
Latar cerita: ${theme}. Gunakan nama tokoh Indonesia dan benda sehari-hari. Jawaban akhir harus bilangan bulat positif.

Format JSON:
{"soal":"teks soal cerita","hitungan":"ekspresi matematika memakai angka dan + - * / ( ) saja, contoh: (4 * 6) - 5","jawaban":19,"emoji":"satu emoji","petunjuk":"petunjuk singkat tanpa menyebut jawabannya"}`;
    const d = parseJSON(await askAI(prompt, 600, { json: true }));
    const soal = clean(d.soal, 400);
    let jawaban = Number(d.jawaban);
    const hasil = safeEval(d.hitungan);
    if (hasil !== null && Number.isInteger(hasil) && hasil >= 0) jawaban = hasil; // percayai hitungan, bukan tebakan AI
    if (!soal || !Number.isInteger(jawaban) || jawaban < 0) throw badAI();
    return { soal, jawaban, emoji: clean(d.emoji, 12) || '🧮', petunjuk: clean(d.petunjuk, 200) };
  },

  /** Penjelasan langkah demi langkah saat anak menjawab salah */
  async explain(body, lv) {
    const soal = clean(body.soal, 400);
    const anak = clean(body.jawabanAnak, 20);
    const benar = clean(body.jawabanBenar, 20);
    if (!soal || !benar) throw new ClientError(400, 'Data soal tidak lengkap.');
    const prompt = `Seorang ${lv.label} sedang mengerjakan soal ini:
"${soal}"
Jawaban anak: ${anak || '(belum menjawab)'}
Jawaban yang benar: ${benar}
Jelaskan cara menemukan jawaban yang benar langkah demi langkah dalam 2–4 kalimat pendek. Awali dengan kalimat yang menyemangati. Tulis sebagai teks biasa tanpa markdown, tanpa tanda bintang, dan tanpa daftar bernomor.`;
    return { teks: clean(await askAI(prompt, 500), 1200) };
  },

  /** Kata & kalimat latihan yang HANYA memakai suku kata yang sudah dipelajari (belajar bertahap) */
  async 'reading-words'(body) {
    const allowed = new Set(arr(body.allowed).map((s) => String(s).toLowerCase()).filter((s) => SYL_RE.test(s)).slice(0, 140));
    const baru = arr(body.baru).map((s) => String(s).toLowerCase()).filter((s) => allowed.has(s)).slice(0, 5);
    if (allowed.size < 5 || !baru.length) throw new ClientError(400, 'Data suku kata tidak lengkap.');
    const prompt = `Seorang anak sedang belajar membaca secara bertahap memakai tabel suku kata (a i u e o, ba bi bu be bo, ca ci cu ce co, dan seterusnya).
Suku kata yang SUDAH dikenal anak: ${[...allowed].join(', ')}.
Suku kata yang BARU dipelajari hari ini: ${baru.join(', ')}.

Tugas:
1. Buat 10 kata Bahasa Indonesia yang umum dan mudah dipahami anak. Setiap kata HARUS tersusun seluruhnya dari suku kata yang sudah dikenal (hanya pola konsonan+vokal atau vokal saja, tanpa huruf mati di akhir, tanpa ng/ny), terdiri dari 2–3 suku kata, dan sebisa mungkin mengandung suku kata baru.
2. Buat 3 kalimat sangat pendek (2–4 kata) yang setiap katanya juga hanya tersusun dari suku kata yang sudah dikenal.

Format JSON:
{"kata":[{"kata":"baju","emoji":"👕"}],"kalimat":["ibu cuci baju"]}`;
    const d = parseJSON(await askAI(prompt, 900, { json: true }));
    const seen = new Set();
    const kata = arr(d.kata)
      .map((k) => ({ kata: clean(k?.kata, 20).toLowerCase(), emoji: clean(k?.emoji, 12) }))
      .filter((k) => {
        if (!/^[a-z]+$/.test(k.kata) || seen.has(k.kata) || BLOCKED.has(k.kata)) return false;
        const s = segment(k.kata, allowed);
        if (!s || s.length < 2) return false; // AI kadang keliru: pastikan benar-benar sesuai tahap
        seen.add(k.kata);
        k.baru = s.some((x) => baru.includes(x));
        return true;
      })
      .sort((a, b) => b.baru - a.baru);
    const kalimat = arr(d.kalimat)
      .map((k) => clean(k, 60).toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim())
      .filter((k) => {
        const ws = k.split(' ');
        return ws.length >= 2 && ws.length <= 5 && ws.every((wd) => !BLOCKED.has(wd) && segment(wd, allowed));
      });
    return { kata: kata.slice(0, 10), kalimat: kalimat.slice(0, 3) };
  },

  /** Tanggapan sabar setelah mendengar anak membaca */
  async 'reading-feedback'(body, lv) {
    const target = clean(body.target, 80);
    const heard = clean(body.heard, 120);
    const suku = arr(body.suku).map((s) => clean(s, 20)).filter(Boolean).slice(0, 20);
    const jenis = ['suku', 'kata', 'kalimat'].includes(body.jenis) ? body.jenis : 'kata';
    const percobaan = Math.min(5, Math.max(1, Number(body.percobaan) || 1));
    if (!target || !heard) throw new ClientError(400, 'Data tidak lengkap.');
    const jenisTeks = { suku: 'suku kata', kata: 'kata', kalimat: 'kalimat' }[jenis];
    const pecahan = jenis === 'suku' ? '' : ` (dipecah: ${suku.join(jenis === 'kata' ? ' - ' : ' / ')})`;
    const prompt = `Kamu sedang mendengarkan ${lv.label} yang baru belajar membaca. Anak itu membaca sebuah ${jenisTeks} dengan suara.
Yang harus dibaca: "${target}"${pecahan}
Yang terdengar dari mikrofon: "${heard}"
Ini percobaan ke-${percobaan}.

Tanggapi sebagai guru yang sangat sabar dan lembut:
- Tegur dengan halus bagian yang keliru (sebutkan suku kata atau hurufnya), lalu beri arahan cara membacanya dengan benar (misalnya bunyi hurufnya, bentuk mulut, atau baca pelan per suku kata).
- ${percobaan >= 2 ? 'Boleh mencontohkan cara membacanya.' : 'Beri petunjuk dulu, jangan langsung membacakan seluruh jawabannya.'}
- Akhiri dengan ajakan mencoba lagi.
- Hasil mikrofon kadang kurang tepat, jadi jangan menuduh anak.
- Maksimal 2 kalimat pendek (paling banyak 30 kata). Teks biasa tanpa markdown dan tanpa emoji.`;
    return { teks: clean(await askAI(prompt, 200), 400) };
  },

  /** Arti sebuah kata dalam cerita */
  async meaning(body, lv) {
    const kata = clean(body.kata, 30);
    const kalimat = clean(body.kalimat, 300);
    if (!kata) throw new ClientError(400, 'Kata tidak boleh kosong.');
    const prompt = `Jelaskan arti kata "${kata}" (dari kalimat: "${kalimat}") untuk ${lv.label}.
Gunakan 1–2 kalimat yang sangat sederhana, lalu beri satu contoh kalimat lain. Teks biasa tanpa markdown.`;
    return { teks: clean(await askAI(prompt, 300), 800) };
  },
};

/* ------------------------------------------------------------------ */
/*  HTTP                                                               */
/* ------------------------------------------------------------------ */
const hits = new Map();
function rateOk(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  const ok = list.length < RATE_LIMIT;
  if (ok) list.push(now);
  hits.set(ip, list);
  return ok;
}

function sendJSON(res, status, obj) {
  res.writeHead(status, { 'content-type': MIME['.json'], 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try { return Promise.resolve(req.body ? JSON.parse(req.body) : {}); }
      catch { return Promise.reject(new ClientError(400, 'Format data tidak valid.')); }
    }
    return Promise.resolve(req.body && typeof req.body === 'object' ? req.body : {});
  }
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(new ClientError(413, 'Data terlalu besar.')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch { reject(new ClientError(400, 'Format data tidak valid.')); }
    });
    req.on('error', reject);
  });
}

function serveStatic(pathname, res) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { res.writeHead(400); return res.end('Bad request'); }
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, p));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('Halaman tidak ditemukan'); }
    res.writeHead(200, {
      'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff',
    });
    res.end(data);
  });
}

const clientIp = (req) => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';

const handler = async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  let apiName = null;
  if (url.pathname.startsWith('/api/')) {
    const seg = url.pathname.slice(5);
    apiName = (seg === '[name]' || seg === 'index' || seg === 'index.js') && req.query?.name
      ? String(req.query.name)
      : seg;
  } else if (req.query?.name) {
    apiName = String(req.query.name);
  }

  if (apiName === 'status') {
    return sendJSON(res, 200, { ai: AI_ON, provider: PROVIDER, model: AI_ON ? MODEL : null });
  }

  if (apiName !== null) {
    const fn = Object.hasOwn(handlers, apiName) ? handlers[apiName] : null;
    if (!fn) return sendJSON(res, 404, { error: 'Tidak ditemukan.' });
    if (req.method !== 'POST') return sendJSON(res, 405, { error: 'Metode tidak diizinkan.' });
    if (!AI_ON) return sendJSON(res, 503, { error: 'AI belum aktif. Isi GEMINI_API_KEY (gratis) atau ANTHROPIC_API_KEY di pengaturan server.', offline: true });
    if (!rateOk(clientIp(req))) return sendJSON(res, 429, { error: 'Wah, cepat sekali! Istirahat sebentar, lalu coba lagi ya.' });
    try {
      const body = await readBody(req);
      const lv = LEVELS[body.level] || LEVELS.sedang;
      return sendJSON(res, 200, await fn(body, lv));
    } catch (e) {
      if (!e.clientStatus) console.error(`[AI] /api/${apiName}:`, e.status || '', e.message);
      return sendJSON(res, e.clientStatus || 502, { error: e.clientMsg || friendlyError(e) });
    }
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  serveStatic(url.pathname, res);
};

module.exports = handler;

if (require.main === module) {
  // HTTPS opsional: diperlukan agar mikrofon bisa dipakai saat dibuka dari HP lewat alamat IP.
  let server = null;
  let proto = 'http';
  if (process.env.HTTPS_KEY && process.env.HTTPS_CERT) {
    try {
      server = https.createServer({
        key: fs.readFileSync(path.resolve(__dirname, process.env.HTTPS_KEY)),
        cert: fs.readFileSync(path.resolve(__dirname, process.env.HTTPS_CERT)),
      }, handler);
      proto = 'https';
    } catch (e) {
      console.error('  ⚠️  Gagal memuat sertifikat HTTPS, memakai HTTP biasa:', e.message);
    }
  }
  if (!server) server = http.createServer(handler);

  server.listen(PORT, HOST, () => {
    console.log('\n  🧢  Studi Anak (bareng Unyil) sudah berjalan!\n');
    console.log(`  Buka di komputer ini : ${proto}://localhost:${PORT}`);
    if (HOST === '0.0.0.0') {
      for (const list of Object.values(os.networkInterfaces())) {
        for (const n of list || []) {
          if (n.family === 'IPv4' && !n.internal) console.log(`  Buka di HP (Wi-Fi sama): ${proto}://${n.address}:${PORT}`);
        }
      }
    }
    console.log(AI_ON
      ? `\n  ✅ Otak AI Unyil (${PROVIDER === 'gemini' ? 'Google Gemini' : 'Claude'}) aktif — model: ${MODEL}`
      : '\n  🔌 AI belum aktif (mode tanpa AI). Isi GEMINI_API_KEY (gratis) atau ANTHROPIC_API_KEY lalu jalankan ulang.');
    console.log('\n  Tekan Ctrl+C untuk berhenti.\n');
  });
}
