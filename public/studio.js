'use strict';
/* =============================================================
   STUDIO REKAM SUARA SENDIRI (100% gratis, offline di perangkat)
   - Menyimpan rekaman di IndexedDB browser (tidak dikirim ke server)
   - Otomatis dipakai Unyil saat memutar suku kata, huruf, atau pujian
   - Mendukung Export / Import cadangan agar bisa dipindah ke HP lain
   ============================================================= */

const VOICE_PHRASES = [
  ['phr:hebat', 'Hebat!'],
  ['phr:pintar', 'Pintar sekali!'],
  ['phr:coba', 'Belum tepat, coba lagi ya!'],
  ['phr:ikuti', 'Ayo ikuti aku!'],
  ['phr:dengar', 'Dengarkan contohnya, ya!'],
  ['phr:hore', 'Hore, selesai!'],
];

const myVoice = (() => {
  const DB_NAME = 'studi-anak-voice';
  const STORE = 'clips';
  let dbPromise = null;
  const cache = new Map(); // key -> { blob, url, mime }
  let activeAudio = null;
  let activeSeq = 0;

  function openDB() {
    if (dbPromise) return dbPromise;
    if (!('indexedDB' in window)) return Promise.resolve(null);
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return dbPromise;
  }

  function remember(key, blob) {
    const prev = cache.get(key);
    if (prev?.url) URL.revokeObjectURL(prev.url);
    cache.set(key, { blob, url: URL.createObjectURL(blob), mime: blob.type || 'audio/webm' });
  }

  async function loadAll() {
    const db = await openDB();
    if (!db) return 0;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readonly');
        const storeObj = tx.objectStore(STORE);
        const req = storeObj.openCursor();
        req.onsuccess = (e) => {
          const cursor = e.target.result;
          if (!cursor) { resolve(cache.size); return; }
          if (cursor.value instanceof Blob) remember(String(cursor.key), cursor.value);
          cursor.continue();
        };
        req.onerror = () => resolve(cache.size);
      } catch {
        resolve(cache.size);
      }
    });
  }

  async function saveClip(key, blob) {
    remember(key, blob);
    const db = await openDB();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(blob, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  async function deleteClip(key) {
    const prev = cache.get(key);
    if (prev?.url) URL.revokeObjectURL(prev.url);
    cache.delete(key);
    const db = await openDB();
    if (!db) return;
    await new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  function stop() {
    activeSeq++;
    if (activeAudio) {
      try { activeAudio.pause(); activeAudio.currentTime = 0; } catch { /* abaikan */ }
      activeAudio = null;
    }
    if (typeof bgm !== 'undefined') bgm.setDuck(false);
    if (document?.body) document.body.classList.remove('is-speaking');
  }

  const enabled = () => state.useMyVoice !== false;
  const has = (key) => enabled() && cache.has(key);
  const hasRaw = (key) => cache.has(key);
  const count = () => cache.size;

  function playRaw(key, { onend, force = false } = {}) {
    if ((!state.sound && !force) || (!enabled() && !force)) return false;
    const entry = cache.get(key);
    if (!entry) return false;
    if (typeof stopReading === 'function') stopReading();
    stop();
    const seq = activeSeq;
    const audio = new Audio(entry.url);
    activeAudio = audio;
    document.body.classList.add('is-speaking');
    if (typeof bgm !== 'undefined') bgm.setDuck(true);
    let done = false;
    const fin = () => {
      if (done) return;
      done = true;
      if (seq === activeSeq) {
        activeAudio = null;
        document.body.classList.remove('is-speaking');
        if (typeof bgm !== 'undefined') bgm.setDuck(false);
      }
      if (onend) onend();
    };
    audio.onended = fin;
    audio.onerror = fin;
    audio.play().catch(fin);
    return true;
  }

  function playSeq(keys, { onend, gapMs = 240 } = {}) {
    if (!state.sound || !enabled()) return false;
    const valid = keys.filter((k) => cache.has(k));
    if (!valid.length || valid.length !== keys.length) return false;
    if (typeof stopReading === 'function') stopReading();
    stop();
    const seq = activeSeq;
    let i = 0;
    const step = () => {
      if (seq !== activeSeq) return;
      if (i >= valid.length) {
        document.body.classList.remove('is-speaking');
        if (typeof bgm !== 'undefined') bgm.setDuck(false);
        if (onend) onend();
        return;
      }
      const entry = cache.get(valid[i]);
      const audio = new Audio(entry.url);
      activeAudio = audio;
      document.body.classList.add('is-speaking');
      if (typeof bgm !== 'undefined') bgm.setDuck(true);
      let done = false;
      const next = () => {
        if (done) return;
        done = true;
        i++;
        if (seq === activeSeq) setTimeout(step, gapMs);
      };
      audio.onended = next;
      audio.onerror = next;
      audio.play().catch(next);
    };
    step();
    return true;
  }

  function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }

  async function dataURLToBlob(dataUrl, fallbackMime) {
    const res = await fetch(dataUrl);
    const b = await res.blob();
    return b.type ? b : new Blob([b], { type: fallbackMime || 'audio/webm' });
  }

  async function exportAll() {
    const items = {};
    for (const [key, entry] of cache.entries()) {
      items[key] = { mime: entry.mime, data: await blobToDataURL(entry.blob) };
    }
    return { app: 'studi-anak-voice', version: 1, createdAt: new Date().toISOString(), items };
  }

  async function importAll(json) {
    if (!json || json.app !== 'studi-anak-voice' || !json.items || typeof json.items !== 'object') {
      throw new Error('File cadangan suara tidak valid.');
    }
    let added = 0;
    for (const [key, val] of Object.entries(json.items)) {
      if (!/^(syl|let|phr):[a-z0-9]{1,20}$/.test(key) || !val?.data) continue;
      if (!/^data:audio\//i.test(String(val.data))) continue;
      const blob = await dataURLToBlob(val.data, val.mime);
      await saveClip(key, blob);
      added++;
    }
    return added;
  }

  loadAll();
  return { loadAll, saveClip, deleteClip, stop, has, hasRaw, count, playRaw, playSeq, exportAll, importAll };
})();

/* =============================================================
   Layar Studio Rekam Suara
   ============================================================= */
let studioRecorder = null;
let studioStream = null;
let studioAutoStop = null;
let studioKey = null;
let studioTab = 'awal'; // 'awal' | 'semua' | 'frasa' | 'huruf'

function stopStudioRec() {
  clearTimeout(studioAutoStop);
  studioAutoStop = null;
  if (studioRecorder && studioRecorder.state !== 'inactive') {
    try { studioRecorder.stop(); } catch { /* abaikan */ }
  }
  studioRecorder = null;
  if (studioStream) {
    try { studioStream.getTracks().forEach((t) => t.stop()); } catch { /* abaikan */ }
    studioStream = null;
  }
  studioKey = null;
  if (typeof bgm !== 'undefined') bgm.setMicPause(false);
}

leaveHooks.push(() => { stopStudioRec(); myVoice.stop(); });

function pickRecMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']) {
    if (MediaRecorder.isTypeSupported?.(m)) return m;
  }
  return '';
}

function getStudioItems(tab) {
  if (tab === 'frasa') return VOICE_PHRASES.map(([key, label]) => ({ key, label, sub: 'Frasa penyemangat' }));
  if (tab === 'huruf') {
    return ALPHABET.map(([L]) => ({ key: `let:${L.toLowerCase()}`, label: `${L} ${L.toLowerCase()}`, sub: `Nama huruf ${L}` }));
  }
  const stages = tab === 'awal' ? STAGES.slice(0, 4) : STAGES;
  return stages.flatMap((s) => s.suku.map((sy) => ({ key: `syl:${sy}`, label: sy, sub: `Huruf ${s.huruf}` })));
}

function renderStudio() {
  const el = $('#studioBody');
  if (!el) return;
  const canRec = !!(navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined');
  const items = getStudioItems(studioTab);
  const doneCount = items.filter((it) => myVoice.hasRaw(it.key)).length;
  const totalCount = myVoice.count();

  const toggle = h('input', {
    type: 'checkbox',
    checked: state.useMyVoice !== false,
    onchange: (e) => {
      state.useMyVoice = e.target.checked;
      store.set('pakaiSuaraku', state.useMyVoice);
      toast(state.useMyVoice ? '🎙️ Suara rekaman aktif!' : '🔊 Memakai suara Unyil bawaan.');
    },
  });

  const fileInput = h('input', {
    type: 'file',
    accept: 'application/json,.json',
    class: 'hidden',
    onchange: async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const added = await myVoice.importAll(JSON.parse(await f.text()));
        toast(`✅ Berhasil memuat ${added} rekaman suara!`);
        renderStudio();
      } catch (err) {
        toast('😅 ' + (err?.message || 'Gagal membaca file cadangan.'));
      } finally {
        fileInput.value = '';
      }
    },
  });

  const tabs = h('div', { class: 'tabs' }, [
    ['awal', '⭐ A–D (Mulai dulu)'],
    ['semua', '🔤 Semua A–Z'],
    ['frasa', '💬 Pujian'],
    ['huruf', '🅰️ Nama Huruf'],
  ].map(([k, label]) => h('button', {
    class: 'tab' + (studioTab === k ? ' active' : ''),
    onclick: () => { stopStudioRec(); studioTab = k; renderStudio(); },
  }, label)));

  const list = h('div', { class: 'studio-grid' }, items.map((it) => {
    const saved = myVoice.hasRaw(it.key);
    const recording = studioKey === it.key;
    return h('div', { class: 'rec-card' + (saved ? ' saved' : '') + (recording ? ' rec' : '') },
      h('div', { class: 'rec-label' }, it.label),
      h('div', { class: 'rec-sub' }, recording ? '🔴 Merekam...' : saved ? '✅ Tersimpan' : it.sub),
      h('div', { class: 'rec-actions' },
        canRec
          ? h('button', {
            class: 'rec-btn' + (recording ? ' stop' : ''),
            onclick: () => (recording ? stopStudioRec() : startStudioRec(it.key)),
          }, recording ? '⏹ Stop' : saved ? '🔁 Ulang' : '🎙️ Rekam')
          : null,
        saved ? h('button', { class: 'rec-btn play', onclick: () => { stopStudioRec(); myVoice.playRaw(it.key, { force: true }); } }, '▶') : null,
        saved ? h('button', {
          class: 'rec-btn del',
          title: 'Hapus rekaman',
          onclick: async () => { await myVoice.deleteClip(it.key); renderStudio(); },
        }, '🗑') : null));
  }));

  el.replaceChildren(
    h('div', { class: 'card' },
      h('p', { class: 'card-title' }, '🎙️ Rekam suaramu sendiri (100% gratis)'),
      h('p', { class: 'hint-text' }, 'Rekaman disimpan langsung di HP ini (offline, tidak dikirim ke internet). Suku kata yang sudah direkam otomatis menggantikan suara Unyil — yang belum direkam tetap memakai Unyil.'),
      h('label', { class: 'field check' }, toggle, h('span', {}, `Pakai suara rekaman saya (${totalCount} tersimpan)`)),
      h('p', { class: 'ai-status' }, `📊 Tab ini: ${doneCount} / ${items.length} sudah direkam · Tips: rekam di tempat tenang, jarak ~15 cm, ucapkan jelas ~1 detik lalu tekan Stop.`),
      h('div', { class: 'row' },
        h('button', {
          class: 'btn small',
          onclick: async () => {
            if (!myVoice.count()) { toast('Belum ada rekaman untuk disimpan.'); return; }
            const data = await myVoice.exportAll();
            const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
            const a = h('a', { href: URL.createObjectURL(blob), download: 'suara-studi-anak.json' });
            document.body.append(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 2000);
            toast('💾 File cadangan suara diunduh!');
          },
        }, '💾 Unduh Cadangan'),
        h('button', { class: 'btn small', onclick: () => fileInput.click() }, '📂 Muat Cadangan'),
        fileInput)),
    !canRec ? h('div', { class: 'banner' }, '🎤 Browser ini tidak mendukung perekaman suara langsung. Buka di Google Chrome atau Safari terbaru lewat alamat https://.') : null,
    tabs,
    list);
}

async function startStudioRec(key) {
  stopStudioRec();
  myVoice.stop();
  if (typeof stopReading === 'function') stopReading();
  if (typeof bgm !== 'undefined') bgm.setMicPause(true);
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    studioStream = stream;
    const mime = pickRecMime();
    const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    const chunks = [];
    studioRecorder = rec;
    studioKey = key;
    rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
    rec.onstop = async () => {
      const savedKey = key;
      const finalMime = rec.mimeType || mime || 'audio/webm';
      const blob = new Blob(chunks, { type: finalMime });
      if (studioStream) {
        try { studioStream.getTracks().forEach((t) => t.stop()); } catch { /* abaikan */ }
        studioStream = null;
      }
      studioRecorder = null;
      studioKey = null;
      clearTimeout(studioAutoStop);
      if (typeof bgm !== 'undefined') bgm.setMicPause(false);
      if (blob.size > 300) {
        await myVoice.saveClip(savedKey, blob);
        toast('✅ Rekaman tersimpan!');
        myVoice.playRaw(savedKey, { force: true });
      }
      renderStudio();
    };
    rec.start();
    renderStudio();
    // Otomatis berhenti setelah 4 detik supaya ukuran file tetap mungil
    studioAutoStop = setTimeout(() => {
      if (studioRecorder === rec && rec.state !== 'inactive') {
        try { rec.stop(); } catch { /* abaikan */ }
      }
    }, 4000);
  } catch {
    stopStudioRec();
    toast('😅 Izin mikrofon ditolak atau mikrofon sedang dipakai aplikasi lain.');
    renderStudio();
  }
}

screenHooks.studio = renderStudio;
