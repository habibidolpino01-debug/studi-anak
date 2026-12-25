# 🧢 Studi Anak — Belajar Membaca & Berhitung bersama Unyil

Aplikasi web belajar untuk anak usia **4–12 tahun** (bisa diatur), ditemani maskot **Unyil** dengan otak AI **Google Gemini (kuota gratis resmi)** atau **Claude (Anthropic)**.
Bisa dibuka di laptop maupun HP (lewat browser), dan dilengkapi **Studio Rekam Suara Sendiri**!

## ✨ Fitur

| Menu | Fitur | Perlu AI? |
|---|---|---|
| 🎤 Membaca Bertahap | Peta huruf sesuai tabel suku kata (`a i u e o` → `ba bi bu be bo` → `ca ci cu ce co` → …): kenalan suku kata, acak, baca kata, hingga baca kalimat. **Unyil mendengarkan lewat mikrofon**, menegur lembut bagian yang keliru, dan memberi arahan sabar | Bisa tanpa AI (bank kata & arahan bawaan); dengan AI, Unyil membuat kata/kalimat baru sesuai tahap dan memberi bimbingan khusus |
| 📖 Membaca | 🔤 **Huruf** A–Z dengan suara + game *Tebak Huruf* | Tidak |
| | 🧩 **Suku Kata**: susun suku kata menjadi kata | Bisa tanpa AI, atau kata baru dari Unyil |
| | 📚 **Cerita**: cerita sesuai tema pilihan anak, dibacakan dengan sorotan kalimat, ketuk kata untuk mendengar/menanyakan artinya, plus kuis pemahaman | Cerita contoh tanpa AI; cerita baru dari Unyil |
| 🔢 Berhitung | ✏️ **Latihan**: menghitung gambar, tambah, kurang, kali, bagi (otomatis sesuai usia) | Tidak |
| | 🧮 **Soal Cerita** dengan keypad angka | Soal acak tanpa AI; soal baru dari Unyil |
| | 🤔 **Penjelasan langkah demi langkah** dari Unyil saat jawaban salah | Ya (tanpa AI muncul petunjuk biasa) |

Fitur lain: 🧢 maskot animasi Unyil (mulut gerak saat bicara, mata berkedip & ekspresi senang), 🎵 efek suara kartun,
🗣️ gaya suara Unyil + pemilih suara browser (buka di **Microsoft Edge** untuk suara *Microsoft Gadis Natural* gratis, bukan suara Google!),
⭐ bintang hadiah + konfeti, 🔒 pengaturan dikunci soal perkalian khusus orang tua, dan konten AI dijaga agar aman untuk anak.

## 💰 Soal biaya (penting)

- **Aplikasinya gratis** dan bisa dipakai **tanpa AI sama sekali** (semua latihan dasar + rekaman suara sendiri tetap jalan).
- **Google Gemini API (disarankan — GRATIS):** buat API key gratis di https://aistudio.google.com/apikey lalu isi `GEMINI_API_KEY`.
- **Claude API resmi (opsional — berbayar sesuai pemakaian):** butuh saldo prabayar minimal US$5 di console.anthropic.com; isi `ANTHROPIC_API_KEY`.
- Server membatasi 40 permintaan AI per menit per perangkat agar kuota/saldo aman.

## 🚀 Cara menjalankan (Windows)

1. Pasang **Node.js** versi 20.12 atau lebih baru dari https://nodejs.org
2. (Opsional, untuk AI) Buat API key di https://console.anthropic.com/settings/keys, isi saldo di menu *Billing*.
3. Buka file **`.env`** dengan Notepad, lalu tempel API key:
   ```
   ANTHROPIC_API_KEY=sk-ant-xxxxxxxx
   ```
4. Klik dua kali **`mulai.bat`** — browser akan terbuka di http://localhost:3000

Atau lewat terminal: `node server.js`

### 📱 Deploy online gratis (agar bisa dibuka di HP kapan saja & mikrofon jalan!)

Karena browser HP mewajibkan alamat `https://` agar mikrofon aktif, cara paling enak adalah **deploy gratis ke Vercel** (tidak pernah sleep) atau **Render**:

#### Pilihan 1: Vercel (Disarankan — gratis, cepat, tidak pernah tidur)
1. Upload folder proyek ini ke **GitHub** (buat repository baru, misalnya `studi-anak` — pastikan file `.env` **tidak ikut di-upload**, sudah otomatis dikecualikan `.gitignore`).
2. Daftar/masuk gratis ke https://vercel.com memakai akun GitHub.
3. Klik **Add New → Project**, pilih repository `studi-anak`.
4. Di bagian **Environment Variables**, tambahkan (opsional jika ingin AI aktif):
   - `ANTHROPIC_API_KEY` = `sk-ant-...`
   - `CLAUDE_MODEL` = `claude-haiku-4-5`
5. Klik **Deploy** → tunggu ~30 detik, lalu buka alamat `https://studi-anak-xxx.vercel.app` di **Chrome HP**!

#### Pilihan 2: Render (Gratis, pakai `render.yaml`)
1. Upload folder proyek ini ke **GitHub**.
2. Daftar/masuk gratis ke https://render.com memakai akun GitHub.
3. Klik **New → Blueprint** (atau **Web Service**), pilih repository `studi-anak` → Render otomatis membaca `render.yaml`.
4. Isi `ANTHROPIC_API_KEY` (atau kosongkan untuk mode tanpa AI), lalu klik **Apply / Deploy**.
   *(Catatan: paket gratis Render "tidur" kalau 15 menit tidak dipakai, jadi bukaan pertama bisa menunggu ~30–50 detik.)*

#### 📲 Pasang jadi ikon aplikasi di layar utama HP (PWA)
- **Android (Chrome):** buka link `https://...` tadi → ketuk tombol **"📲 Pasang"** yang muncul di beranda aplikasi (atau menu titik tiga `⋮` → **Instal aplikasi / Tambahkan ke layar utama**).
- **iPhone (Safari):** buka link `https://...` → ketuk tombol **Bagikan (↑)** → **Tambah ke Layar Utama (Add to Home Screen)**.

### 🏠 Membuka di HP lewat Wi-Fi rumah (tanpa deploy)
- **Di laptop (`http://localhost:3000`):** mikrofon langsung bisa dipakai di Google Chrome atau Microsoft Edge.
- **Di HP (Wi-Fi yang sama):** buka alamat `http://192.168.x.x:3000` yang tampil di terminal. Karena bukan `https://`, mikrofon diblokir browser HP sehingga mode membaca bertahap memakai tombol **"✔ Sudah kubaca"** (kecuali Anda memasang sertifikat HTTPS lokal dengan `HTTPS_KEY` & `HTTPS_CERT`).

## 🔐 Keamanan

- API key **hanya disimpan di server** (file `.env`) dan tidak pernah dikirim ke browser.
- Jangan bagikan file `.env` ke siapa pun. File ini sudah dikecualikan dari Git.
- Nama anak hanya disimpan di browser perangkat itu sendiri dan **tidak dikirim ke AI**.

## 🗂️ Struktur

```
server.js                   Server Node.js (tanpa dependensi) + penghubung ke Claude API
api/[name].js               Entry point serverless untuk Vercel (/api/*)
vercel.json                 Konfigurasi deploy Vercel
render.yaml                 Konfigurasi deploy Render (Blueprint)
public/index.html           Halaman aplikasi (+ meta PWA)
public/style.css            Tampilan ramah anak & HP
public/app.js               Logika aplikasi, maskot Unyil, gaya suara, efek kartun, PWA
public/tahap.js             Mode Belajar Membaca Bertahap (peta huruf, mikrofon, bimbingan)
public/manifest.webmanifest Konfigurasi PWA (ikon & tampilan layar penuh di HP)
public/sw.js                Service Worker untuk instalasi PWA & cache offline
public/icon-*.png, icon.svg Ikon aplikasi Unyil
.env                        API key & pengaturan (rahasia, tidak masuk Git)
mulai.bat                   Klik dua kali untuk menjalankan di Windows
```

## ⚙️ Pengaturan `.env`

| Nama | Keterangan | Bawaan |
|---|---|---|
| `GEMINI_API_KEY` | API key gratis Google Gemini (disarankan) | – |
| `GEMINI_MODEL` | Model Gemini yang dipakai | `gemini-flash-latest` |
| `ANTHROPIC_API_KEY` | (Opsional) API key Claude (berbayar prabayar) | – |
| `CLAUDE_MODEL` | Model Claude yang dipakai | `claude-haiku-4-5` |
| `AI_PROVIDER` | (Opsional) Paksa `gemini` atau `claude` jika kedua key diisi | otomatis (prioritas `gemini`) |
| `PORT` | Port server | `3000` |
| `RATE_LIMIT_PER_MINUTE` | Batas permintaan AI per menit per perangkat | `40` |
| `HTTPS_KEY`, `HTTPS_CERT` | (Opsional) Lokasi file sertifikat HTTPS agar mikrofon bisa dipakai dari HP | – |
