# Rencana tahap berikutnya

Ditulis 2026-12-21, setelah PR #3 (login Google + panel admin). Urutan disusun agar tiap tahap bisa diuji sebelum tahap berikutnya.
Tandai **[Anda]** untuk langkah yang hanya bisa dikerjakan pemilik akun (secret, login, billing).

## 0. Tutup tahap admin (kecil)

- [ ] CI PR #3 hijau, lalu merge. Fix build tanpa env sudah di-push (commit `988247c`).
- [ ] **[Anda]** Kirim Gmail Vincent, Audie, Richie, Daud. Claude mengisi `members.email` (huruf kecil) lewat SQL.
- [x] Uji panel dengan sesi Deny (2026-12-22): buat draft, edit, publish, hapus. Lolos setelah perbaikan daftar karya (aggregate `count` PostgREST mati secara default; sekarang menghitung id). Belum: ubah slug, set cover, urutkan foto (butuh foto dari Telegram). Cek bahwa `/` dan `/works/<slug>` ikut berubah setelah publish (stale-while-revalidate: muat dua kali).
- [ ] **[Anda]** Cek banner Supabase "Grace period is over" di Billing organisasi denslab. Kalau kuota habis, situs dan login berhenti melayani.

Selesai bila: 5 member bisa login, satu karya draft → published tampil di galeri.

### Profil member: Instagram

Data sudah di database (migrasi `0700`, belum di-commit): kolom publik `members.instagram`, tanpa `@`, terisi untuk kelima member — Deny `deny_desu`, Vincent `auschene`, Audie `auz_memoire`, Richie `richie_dump_file`, Daud `daudputra.t`.

- [x] Commit migrasi `20261221000700_member_instagram.sql`.
- [x] Baca lewat `getMemberHandles()` di `src/lib/data.ts` (tag `members`). Trigger database belum me-revalidate tag ini; ganti handle = tunggu safety net mingguan atau panggil `/api/revalidate` dengan tag `members`.
- [x] Halaman karya: baris "Photographer" dan "Client" (username klien tanpa @) link ke Instagram, tab baru.
- [ ] Blok Index Tiffany saat tab member dipilih: tampilkan `@handle` juga.
- [ ] Opsional: member bisa mengubah handle sendiri dari panel (perlu policy update kolom `instagram` milik sendiri).

## 1. Pipa foto Telegram hidup (lokal)

Kode sudah ada (`/api/telegram/webhook`, `npm run ingest`, `npm run telegram:webhook`). Yang belum: kredensial.

- [ ] **[Anda]** Buat bot lewat @BotFather. Buat 2 channel privat: *sumber* (tempat member posting foto, dipakai Telegram-Drive) dan *storage* (rendisi WebP). Jadikan bot admin di keduanya.
- [ ] `npm run telegram:chats` (setelah token diisi dan satu pesan diposting di tiap channel) menampilkan id kedua channel. Tanpa mencetak token.
- [ ] **[Anda]** Isi `.env.local`: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_SOURCE_CHAT_ID`, `TELEGRAM_STORAGE_CHAT_ID`, dan `SUPABASE_SECRET_KEY` (Supabase → Settings → API Keys). Claude tidak mengetik secret.
- [x] Uji lokal (2026-12-22): 6 foto dari `test-upload/` lewat `npm run ingest` (~30 dtk/foto), cover, urutan, publish, ganti slug. Perbaikan: panel tidak memperbarui daftar foto setelah Set cover/urutan (redirect hanya beda #photos), kini `revalidatePath` dulu.
- [x] Rendisi: sisi panjang 480/960/1600/2560 (foto < 2560 px dapat 3), 2560 ≈ 0,5 MB, tajam. `/m/` = WebP, `public, max-age=31536000, immutable`; tanda tangan palsu → 404.

- [x] Tombol **Upload photos** di panel (2026-12-22): kecilkan ke 2560 px di browser, satu foto per request, duplikat terdeteksi.

Selesai bila: satu karya punya foto nyata, cover, dan urutan dari panel.

## 2. Deploy ke Vercel

- [ ] **[Anda]** Import repo `denslab/cinemichi-commission` di Vercel, region sin1. Catatan: Hobby tidak boleh untuk komersial; komisi berbayar mungkin perlu Pro.
- [ ] **[Anda]** Isi env di Vercel: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, semua `TELEGRAM_*`, `MEDIA_SIGNING_SECRET`, `REVALIDATE_SECRET`, `SITE_URL=https://<domain>`. Secret dari `.env.local` boleh dipakai ulang atau dibuat baru (`openssl rand -hex 32`).
- [ ] **[Anda]** Domain: Google Cloud → client "Cinemichi site (Supabase)" → tambah origin `https://<domain>`. Supabase → URL Configuration: Site URL `https://<domain>`, Redirect URL `https://<domain>/auth/callback`.
- [ ] Claude: buat 2 Vault secret (`site_revalidate_url`, `site_revalidate_secret`) agar trigger pg_net memanggil `/api/revalidate`. Pasang webhook Telegram ke `https://<domain>/api/telegram/webhook` (`npm run telegram:webhook`).
- [ ] Uji produksi: login, posting foto ke Telegram → muncul otomatis, publish → galeri berubah. Cek render desktop dan ponsel.

Selesai bila: alur foto → panel → situs berjalan tanpa laptop.

## 3. Video

Skema sudah punya `assets.video` (embed YouTube/Vimeo) dan `FrameSequence` sudah merender iframe.

- [ ] Panel: field "Video URL" di halaman edit (validasi YouTube/Vimeo, simpan sebagai asset `kind=video`), urutkan bersama foto.
- [ ] Tile galeri untuk karya video (rasio 16:9, penanda video).

## 4. Rapikan desain (skill impeccable)

- [ ] Finish review layout Swiss/no-radius terbaru + panel admin (impeccable-finish-reviewer), terapkan perbaikan.
- [ ] Tulis `DESIGN.md` dari hasil jadi (impeccable `document`).
- [ ] **[Anda]** Konfirmasi lisensi web BF Modernista (file berasal dari zip mod game, tanpa lisensi). Bila tidak bisa, pilih font pengganti.
- [ ] Halaman 404 dan error bergaya situs; favicon/ikon.

## Catatan untuk sesi berikutnya

- Arsitektur dan aturan: `docs/ARCHITECTURE.md`, `CLAUDE.md`. Login admin dijelaskan di bagian "Login admin".
- Proyek Supabase `trwwnwxipvyqzikldrlb`; Google Cloud project `cinemichi-commission`.
- Dev server: launch.json "cinemichi-commission", port 3210.

### Featured slideshow (beranda)

- [x] Tabel `featured_slides` + kolom privat `members.can_feature` (migrasi `20261222000800`, sudah diterapkan). Hanya member dengan `can_feature` (Deny) yang bisa menambah/ubah/hapus; RLS yang menjaga, bukan hanya aplikasi.
- [x] Panel `/admin/featured`: upload baru (tanpa karya) atau pilih dari foto yang ada; ubah Photographer/Client, urutkan, hapus.
- [x] Beranda: slideshow 4:5 polos di kiri (radius 12px, kontrol dot di tepi kanan), keterangan Photographer dan Client mengambang di atas foto tanpa link; placeholder saat kosong.
- [ ] Vault secret `site_revalidate_url` belum dibuat, jadi perubahan langsung di database belum me-refresh situs produksi. Aksi panel sudah me-revalidate sendiri.

### Dark mode

- [x] Switch beside the lock. Saved in localStorage; without a saved choice it follows the system. A plain inline script in `<head>` (`theme-script.tsx`) sets `.dark` before the first paint; `next/script` runs too late for this.
- [x] `.dark` swaps graphite and lychee (same 12.9:1 contrast); Tiffany stays. Tiffany fields and text on photos carry `.keep-light` so their ink stays graphite.
- [x] Site 404 page (`src/app/not-found.tsx`) in place of Next's default.
