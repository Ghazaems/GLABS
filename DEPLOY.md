# Deploy GLABS ke Vercel

## 1. Push ke GitHub
```
cd stock-screener
git init
git add .
git commit -m "initial commit"
gh repo create stock-screener --private --source=. --push
# atau bikin repo manual di github.com lalu:
# git remote add origin <url-repo-kamu>
# git push -u origin main
```

## 2. Cron job otomatis (sudah dikonfigurasi)
File `.github/workflows/daily-screening.yml` sudah ada — otomatis jalan
target pertama tiap Senin-Jumat jam 16:10 WIB (GitHub dapat terlambat), generate `web/dashboard_data.json` baru,
lalu commit balik ke repo. Gratis (GitHub Actions free tier: 2000 menit/bulan
untuk repo privat, unlimited untuk repo publik).

Test manual dulu tanpa nunggu jadwal:
GitHub repo -> tab **Actions** -> pilih "Daily Stock Screening" -> **Run workflow**

## 3. Hosting dashboard

1. Import repo di Vercel.
2. Root directory: `web`
3. Build command: `node build-data.cjs` (diatur oleh `web/vercel.json`; hanya aset runtime ditulis ke `dist/` untuk menghemat Deployment Storage)
4. Deploy otomatis tiap kali ada push baru ke `main`

## Catatan penting
- `storage/screener.db` ikut ter-commit tiap hari (histori sinyal). Kalau
  database makin besar dan bikin repo berat, pertimbangkan pindah ke
  Supabase/Postgres free tier nanti — bukan masalah mendesak di awal.
- Kalau workflow gagal (misal yfinance rate-limit/berubah struktur), GitHub
  otomatis kirim email notifikasi ke kamu — jadi tidak akan gagal diam-diam.

## Pemicu screening yang andal (opsional, disarankan)
Cron GitHub Actions bersifat best-effort: pada repo ini hanya 1-2 dari 16 slot
per hari yang benar-benar jalan, dan sering baru malam WIB. Untuk target 16:10 WIB,
aktifkan pemicu dari Vercel:

1. Buat fine-grained PAT (GitHub -> Settings -> Developer settings) untuk repo
   `Ghazaems/GLABS` dengan izin **Actions: write** dan **Contents: read**.
2. Vercel -> project `glabs-ghazaems` -> Settings -> Environment Variables:
   - `GH_DISPATCH_TOKEN` = PAT di atas
   - `CRON_SECRET` = teks acak panjang
3. Deploy ulang. `web/vercel.json` menjadwalkan `/api/cron-screening`
   Senin-Jumat 09:10 UTC (16:10 WIB) dan 10:50 UTC (17:50 WIB). Slot kedua
   adalah jaring pengaman kalau slot pertama meleset; dispatch ganda aman
   karena gate freshness di workflow tetap menentukan perlu-tidaknya screening.
   Endpoint hanya memicu `workflow_dispatch`; tidak mengubah skor/ticker/histori.
   Vercel Hobby dapat memicu kapan saja dalam jam terjadwal. Pro dan Enterprise
   memiliki presisi per menit, tetapi workflow masih bisa menunggu runner atau data.
4. Uji manual:
   `curl -H "Authorization: Bearer <CRON_SECRET>" https://glabs-ghazaems.vercel.app/api/cron-screening`
   harus menjawab `200 {"ok":true,...}`. Tanpa env var, jawabannya `503`.

Tanpa kedua env var, endpoint menjawab 503 dan tidak melakukan apa pun.

## Konfigurasi batas percobaan login dan chat

Hubungkan Redis ke proyek Vercel. Integrasi Marketplace mengisi
`KV_REST_API_URL` dan `KV_REST_API_TOKEN`. Untuk koneksi manual, gunakan
`UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN` sebagai pasangan.
Pertahankan `ACCESS_CODE` dengan empat digit dan `SESSION_SECRET` yang sudah dipakai.

Login membatasi tiga kegagalan per IP dan 30 kegagalan total dalam
jendela 15 menit. Jika batas total tercapai, login sementara ditolak
untuk semua IP. Sesi yang sudah aktif tetap bisa dipakai.
Logout mencabut cookie sesi di Redis sampai waktu kedaluwarsanya.
Middleware memeriksa status pencabutan pada permintaan bersesi dan
mengembalikan 503 jika Redis tidak dapat dihubungi.

CSP awal dikirim dalam mode report-only tanpa kolektor. Periksa
pelanggaran di konsol browser sebelum mengaktifkan enforcement.
Tanpa Redis yang dapat dijangkau, login baru dan chat menjawab 503.

Tiga kesalahan beruntun dari IP yang sama mengunci percobaan baru selama 15 menit.
Chat dibatasi 12 permintaan per menit per sesi dan 250 permintaan per hari UTC
untuk semua pengguna. Batas harian menghitung permintaan chat yang diterima, termasuk
yang gagal di penyedia. Retry internal masih dibatasi oleh handler yang sama.
