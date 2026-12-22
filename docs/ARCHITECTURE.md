# Arsitektur

## Peran tiap layanan

| Layanan | Menyimpan | Tidak menyimpan |
| --- | --- | --- |
| **Telegram** (2 channel) | File asli (channel Telegram Drive) dan versi web WebP (channel penyimpanan) | — |
| **Supabase** | Metadata: karya, urutan foto, ukuran, `file_id` Telegram, placeholder 200 byte | Byte gambar apa pun. Supabase Storage tidak dipakai. |
| **Vercel** | Halaman HTML statis + cache CDN untuk gambar | Gambar asli. Image Optimization tidak dipakai. |

### Kenapa Telegram Drive tidak dipanggil langsung oleh situs

Telegram Drive adalah aplikasi desktop (Tauri). REST API dan WebDAV-nya sengaja hanya mendengarkan `127.0.0.1` dan hanya hidup selama aplikasinya terbuka, jadi Vercel tidak bisa memanggilnya, dan dokumentasinya melarang membuka port itu ke internet. Karena itu pembagiannya:

- **Telegram Drive = alat kerja fotografer.** Unggah, susun, dan cadangkan file asli di channel Telegram seperti biasa.
- **Bot Telegram = jembatan situs.** Bot jadi admin di channel yang sama, menerima setiap posting baru lewat webhook, dan membaca file lewat Bot API resmi.

Kode Telegram Drive (GPL-3.0) tidak disalin ke repo ini; yang dipakai hanya channel Telegram yang sama.

## Alur unggah

```
Telegram Drive ──(File mode, caption #slug)──▶ channel "Cinemichi Commission"
                                                     │ channel_post
                                                     ▼
                                  /api/telegram/webhook  (Vercel, jawab 200 dulu, proses di after())
                                                     │ getFile (≤ 20 MB)
                                                     ▼
                         sharp: 4 ukuran WebP + placeholder ──▶ channel "Cinemichi Web"
                                                     │
                                                     ▼
                          Supabase: baris assets status=ready ──▶ revalidateTag("works")
```

`npm run ingest` menjalankan langkah yang sama di komputer lokal (`src/lib/media/ingest.ts` dipakai bersama), lalu juga mengunggah file asli ke channel Telegram Drive.

Tombol **Upload photos** di halaman edit karya (`src/components/admin/upload-photos.tsx`) jalur ketiga: browser mengecilkan tiap foto ke sisi panjang 2560 px (JPEG q 0,92; foto yang sudah ≤ 2560 px dan ≤ 4 MB dikirim apa adanya), lalu mengirimnya satu per satu ke `/api/admin/works/[id]/photos`. Route itu memeriksa sesi member dan pemilik karya, lalu memanggil `ingestImage` yang sama. Batasnya karena body request Vercel maksimal 4,5 MB: file asli resolusi penuh tetap lewat Telegram atau `npm run ingest`. Foto baru ditaruh di urutan terakhir.

Impor idempoten: SHA-256 file asli disimpan di `assets.content_hash`, jadi retry webhook atau menjalankan ulang skrip tidak menggandakan foto.

## Kompresi

Diatur di `src/lib/media/config.ts`. Ukuran dihitung dari **sisi terpanjang** supaya foto portrait tidak membengkak.

| Sisi terpanjang | Kualitas WebP | Dipakai untuk |
| --- | --- | --- |
| 480 | 76 | grid, kartu di ponsel |
| 960 | 80 | kartu, lebar penuh di ponsel |
| 1600 | 82 | lebar penuh di desktop, lightbox ponsel |
| 2560 | 82 | lightbox HD, layar retina |

- Profil warna dikonversi ke sRGB dan ditandai, supaya warna di semua browser sama (foto Display P3 / Adobe RGB tidak pudar).
- Metadata dibuang (GPS, nomor seri kamera). Yang ditulis ulang hanya `Artist` dan `Copyright`.
- Sharpening ringan setelah downscale.
- Kalau satu file melewati 4 MB (batas respons Vercel Functions 4,5 MB), kualitas diturunkan bertahap sampai minimal 64.
- Tidak ada upscaling: foto yang lebih kecil dari 2560 hanya mendapat ukuran yang bisa diisinya.

Coba di foto sendiri sebelum memutuskan angka: `npm run media:preview -- foto.jpg`.

## Lapisan cache

1. **Browser**: URL gambar `/m/<tanda tangan>/<file_id>` berisi `file_id` Telegram, jadi isinya tidak pernah berubah. Header `Cache-Control: public, max-age=31536000, immutable`: dilihat ulang = 0 request.
2. **CDN Vercel**: `Vercel-CDN-Cache-Control: max-age=31536000`. Function `/m/*` hanya jalan saat cache miss di region CDN itu. Error di-cache 60 detik supaya ID rusak tidak membanjiri function.
3. **Instance function**: path file dari `getFile` disimpan 50 menit di memori, jadi miss berikutnya di instance yang sama langsung mengunduh tanpa panggilan API tambahan.
4. **Halaman (Cache Components)**: semua query Supabase lewat `src/lib/data.ts` dengan `'use cache'` + `cacheTag`. Halaman dirender statis; Supabase **tidak** dipanggil per pengunjung. Profil `catalog` (di `next.config.ts`) me-revalidate seminggu sekali hanya sebagai jaring pengaman.
5. **Invalidasi tepat sasaran**: `revalidateTag(tag, "max")` dipanggil oleh webhook, skrip ingest, dan trigger database (`pg_net`), termasuk saat data diedit manual di Table Editor Supabase. Pengunjung tetap mendapat versi lama sampai versi baru selesai dirender, jadi tidak ada yang menunggu.

Gambar dikirim dengan `<img srcset>` biasa dari komponen `src/components/photo.tsx`, bukan `next/image`, dan `images.unoptimized: true` di `next.config.ts` menjaga agar Vercel Image Optimization tidak pernah ikut terpakai.

URL gambar ditandatangani HMAC (`MEDIA_SIGNING_SECRET`), jadi route `/m/*` tidak bisa dipakai sebagai proxy terbuka untuk file lain yang bisa dibaca bot, termasuk file asli.

## Perkiraan pemakaian

Hitungan kasar dengan asumsi 1 sesi = 40 foto, orang membuka galeri lalu 10 foto di lightbox:

- Satu kunjungan galeri ≈ 40 × ~120 KB (ukuran 960) + 10 × ~600 KB (2560) ≈ 11 MB transfer dari CDN.
- Function `/m/*` jalan sekali per gambar per region CDN, bukan per kunjungan.
- Supabase: satu query per revalidasi, bukan per kunjungan. Egress database praktis nol.

Yang paling cepat habis di Vercel adalah **Fast Data Transfer** (bandwidth CDN), bukan function atau Supabase. Kalau nanti trafik besar, `MEDIA_BASE_URL` bisa diarahkan ke proxy lain (misalnya Cloudflare Worker yang sudah dipakai proyek Denslab lain) tanpa mengubah kode; URL dan tanda tangannya tetap sama.

## Login admin

- Member masuk lewat **Google** (Supabase Auth, alur PKCE di server). Tombol di `/login` memanggil Server Action `signInWithGoogle`; Google → Supabase → `/auth/callback` menukar `code` jadi cookie sesi.
- Hanya email di `members.email` yang dianggap member. Kolom ini tidak bisa dibaca anon/authenticated (grant per kolom). Fungsi `private.current_member()` (SECURITY DEFINER, di luar skema API) mencocokkan email JWT + provider `google`; `public.current_member()` adalah pembungkus INVOKER untuk RPC.
- **RLS adalah penjaga sebenarnya**: member hanya bisa membaca draf, membuat, mengubah, menghapus `works` miliknya, dan mengurutkan/memilih cover dari `assets` karyanya. `member_slug` tidak bisa diubah (grant kolom), cover harus foto dari karya yang sama (trigger).
- `src/proxy.ts` hanya berjalan di `/admin/*`: menyegarkan cookie sesi dan mengarahkan pengunjung tanpa sesi ke `/login`. Halaman publik tidak tersentuh sehingga tetap statis dan ter-cache CDN.
- Setiap halaman admin dan Server Action memanggil `requireMember()` (`src/lib/admin.ts`). Klien berbasis cookie (`supabaseSession`) tidak boleh dipakai di dalam `'use cache'`.
- Setelah perubahan, action memanggil `revalidateTag(TAGS.works / TAGS.work(slug), "max")`.
- Foto tetap masuk lewat Telegram dengan `#slug` di caption; panel hanya mengatur detail, urutan, cover, dan status publikasi.

## Batasan yang perlu diingat

- Bot API hanya bisa **mengunduh ≤ 20 MB** dan **mengunggah ≤ 50 MB**. File asli yang lebih besar diimpor lewat skrip dari file lokal (≤ 50 MB). File asli > 50 MB tetap aman di Telegram Drive, hanya tidak diproses otomatis.
- Bot bisa memposting sekitar 20 pesan per menit ke satu channel. Satu foto = 4 pesan (ukuran web), jadi impor besar berjalan ±3–4 foto per menit. `TELEGRAM_SEND_INTERVAL_MS` mengatur jedanya; error 429 ditunggu sesuai `retry_after`.
- `file_id` hanya berlaku untuk bot yang sama. Mengganti token bot yang sama aman; mengganti ke **bot lain** membuat semua `file_id` tidak berlaku. Untuk pemulihan, setiap aset menyimpan `chat_id` + `message_id`.
- **Video** belum masuk pipeline. Skema sudah punya kolom `assets.video` untuk embed YouTube/Vimeo; menyalurkan video penuh lewat Vercel akan menghabiskan bandwidth dengan cepat. Diputuskan saat fitur dibahas.
- Paket **Hobby** Vercel hanya untuk penggunaan pribadi non-komersial. Situs commission berbayar kemungkinan perlu paket Pro.
