# Commission by Cinemichi Production

Situs showcase hasil commission dan kolaborasi fotografi & videografi Cinemichi Production. Proyek Denslab.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS v4 · Supabase (metadata) · Telegram (penyimpanan file, dikelola lewat [Telegram Drive](https://github.com/caamer20/Telegram-Drive)) · Vercel.

Arsitektur, alur cache, dan hitungan biaya: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local   # isi nilainya
npm run dev
```

| Perintah | Fungsi |
| --- | --- |
| `npm run check` | lint + typecheck + build (sama dengan CI) |
| `npm run media:preview -- foto.jpg` | coba kompresi di foto sendiri, hasil di `.media-preview/` |
| `npm run ingest -- ./folder --work slug-karya` | impor foto dari komputer ke Telegram + Supabase |
| `npm run telegram:webhook -- https://domain` | sambungkan bot ke situs (sekali setelah deploy) |

## Setup pertama kali

1. **Supabase**: buat project di region **Singapore**. Jalankan isi `supabase/migrations/` berurutan di SQL Editor (atau `supabase db push` jika memakai CLI). Salin URL, publishable key, dan secret key ke env.
2. **Telegram**:
   - Buat bot lewat @BotFather, simpan token.
   - Di Telegram Drive, buat folder (channel) untuk file asli, misalnya *Cinemichi Commission*. Buat juga satu channel privat lain untuk versi web, misalnya *Cinemichi Web*.
   - Tambahkan bot sebagai **admin** di kedua channel (izin posting pesan).
   - Ambil ID kedua channel (diawali `-100`) dan isi `TELEGRAM_SOURCE_CHAT_ID` dan `TELEGRAM_STORAGE_CHAT_ID`.
3. **Vercel**: impor repo, isi semua env dari `.env.example`, deploy. Region function sudah diset `sin1` di `vercel.json`, dekat dengan Supabase Singapore.
4. Setelah deploy pertama:
   - `npm run telegram:webhook -- https://domain-anda`
   - Di SQL Editor Supabase, buat dua secret Vault untuk trigger revalidate (perintahnya ada di `supabase/migrations/20261221000100_revalidate_hook.sql`).

## Cara memasukkan foto

- **Lewat Telegram Drive**: unggah foto ke folder *Cinemichi Commission* dalam **File mode** (bukan Media mode, supaya file asli tidak dikompres Telegram). Tambahkan caption `#slug-karya` untuk langsung masuk ke karya itu; tanpa caption, foto masuk inbox. Batas Bot API: file **≤ 20 MB**.
- **Lewat skrip** (untuk impor banyak, atau file 20–50 MB): `npm run ingest -- ./folder --work slug-karya`. Diproses di komputer sendiri, jadi tidak memakai kuota Vercel.

Jangan aktifkan enkripsi (TDENC2) atau pemecahan file (TDMP1) Telegram Drive untuk folder ini: situs tidak bisa membacanya.
