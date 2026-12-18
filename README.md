# StatusGate: API Flow Challenge

Game edukatif HTTP status code. Kamu berperan sebagai **API Gateway**: seret setiap request masuk ke status code yang tepat sebelum timer habis. 100% client-side, tanpa database, tanpa backend, tanpa `.env`.

## Fitur

- **3 mode**: Arcade (combo + SLA), Practice (tanpa waktu, penjelasan tiap jawaban), Boss Rush (3 request bersamaan, 9 pilihan status).
- **Tutorial interaktif** dengan spotlight overlay dan 3 soal latihan tanpa timer (`200`, `401`, `404`). Muncul otomatis saat pertama kali main, atau lewat tombol *Tutorial*.
- **Incident events**: DDoS Spike (`429`), Database Down (`503`/`504`), Expired JWT Wave (`401`).
- **Request inspector**: ikon mata untuk raw JSON, ikon terminal untuk cURL.
- **SLA uptime meter** mulai 99.99%, turun saat salah atau timeout.
- **Combo x2/x3/x4** dan power-up **Auto-Cache** (bekukan timer 5 detik) serta **Hint** (hapus 2 opsi salah).
- **Weakness insights**: akurasi per kategori 2xx/3xx/4xx/5xx dan status code yang paling sering meleset.
- **Local Hall of Fame** (localStorage): filter All, Arcade, Boss Rush, Riwayat, plus Reset Scores.
- **Cheat sheet** slide-over berisi 14 status code dan contoh use-case.
- **Efek suara Web Audio** dengan tombol mute, plus efek glow merah/hijau.
- **Share**: salin ringkasan skor, simpan kartu PNG, export/import JSON, dan shareable code `SG1.…`.
- **Jeda dan keluar** saat bermain (`P`), badge **Rekor baru**, dan log `[DEBUG]` saat memakai Hint.
- **10 fitur tambahan**: Daily Challenge (soal sama untuk semua pemain, sekali sehari, streak harian), Sudden Death, Weakness Drill, 9 lencana, level dan XP, peta penguasaan per status code, pencari status code (decision tree), tinjau kesalahan di layar hasil, pilihan kesulitan, dan panel pengaturan (volume, kurangi efek kilat).
- Perbaikan: impor JSON divalidasi ketat, game otomatis dijeda saat tab disembunyikan, filter profil di Hall of Fame, riwayat dibatasi 500 run.
- **Backup lengkap** (skor, statistik, lencana, XP) yang bisa diimpor ke perangkat lain, **latihan per kategori** (2xx/3xx/4xx/5xx), statistik waktu respons, grafik tren akurasi, getar di HP saat salah, tombol hapus semua data, serta **PWA**: bisa di-install dan tetap jalan offline setelah dibuka sekali.
- 36 skenario request yang realistis.

## Kontrol

Seret kartu ke bucket, atau klik bucket. Keyboard: `1`–`9` memilih bucket, `C` Auto-Cache, `H` Hint, `P` jeda, `←`/`→` pindah kartu (Boss Rush), `Enter` lanjut (Practice).

## Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS · Framer Motion · @dnd-kit/core · Lucide React

## Menjalankan lokal

```bash
npm install
npm run dev   # http://localhost:3000
```

## Deploy ke Vercel

1. Push repo ini ke GitHub.
2. Buka [vercel.com/new](https://vercel.com/new), impor repo, lalu klik **Deploy**. Tidak ada environment variable yang perlu diisi.

## Struktur

```
app/           layout, halaman, CSS global
components/    Game, RequestCard, Tour, Panels, Signature
lib/           codes, scenarios, storage, sound
```

Menambah skenario: tambahkan satu baris `S(...)` di `lib/scenarios.ts`.

---
Built with ♥ by [Farel Bayone Meijabar](https://github.com/farelbayone)
