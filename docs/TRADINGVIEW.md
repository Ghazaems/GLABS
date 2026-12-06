# Integrasi TradingView Data API

GLABS memakai **TradingView Data API** pihak ketiga
(`https://api.tradingviewapi.com`). Ini **bukan** API resmi TradingView
dan bukan Advanced Charts. Provider ini menyediakan candle OHLCV,
quote, dan batch.

> Catatan lisensi: provider menyatakan dirinya tidak berafiliasi dengan
> TradingView, Inc. Sebelum data ditampilkan publik, pastikan paket Anda
> mengizinkan redistribusi. Untuk saat ini integrasi hanya dipakai
> sebagai sumber data internal screening.

## 1. Siapkan API key

Ambil key dari Console provider (`console.tvapis.com`) atau dari
RapidAPI jika Anda berlangganan di sana.

- Key Console dipakai dengan header `Authorization: Bearer ...`.
- Key RapidAPI hanya berlaku di host RapidAPI dan memakai header
  `X-RapidAPI-Key`.

Jangan pernah menempelkan key ke chat, issue, commit, atau file repo.

## 2. Tambahkan key ke GitHub

Buka:

`https://github.com/Ghazaems/GLABS/settings/secrets/actions/new`

Isi:

| Field | Nilai |
|---|---|
| Name | `TRADINGVIEW_API_KEY` |
| Secret | API key Anda |

Klik **Add secret**.

Jika memakai RapidAPI:

1. Masih di halaman yang sama, buka tab **Variables**.
2. Tambah variable `TRADINGVIEW_API_MODE` = `rapidapi`.
3. Opsional `TRADINGVIEW_RAPIDAPI_HOST` =
   `tradingview-data1.p.rapidapi.com`.

Jika memakai Console langsung, tidak perlu variable apa pun
(default `direct`).

## 3. Jalankan tes

Buka:

`https://github.com/Ghazaems/GLABS/actions/workflows/tradingview-probe.yml`

Klik **Run workflow** pada branch `main`.

Workflow akan:

1. Menjalankan unit test adapter.
2. Mengambil candle harian `BBCA`, `BBRI`, `BMRI`, `TLKM`, `ASII`,
   `^JKSE`, dan `^JKLQ45`.
3. Membandingkan bar terakhir `BBCA` dengan Yahoo.
4. Mengunggah `tradingview_probe.json` sebagai artifact.

Key tidak pernah dicetak. Jika secret belum ada, job berhenti dengan
pesan yang jelas.

## 4. Membaca hasil probe

Yang paling penting adalah bagian **Perbandingan dengan Yahoo (BBCA)**:

- `Rasio stabil = True` dan `Volume bar terakhir identik = True`
  berarti bar TradingView sama dengan Yahoo setelah penyesuaian
  dividen. Bar terbaru aman dipakai untuk *latest-bar splice*.
- `Rasio tidak stabil` berarti ada perbedaan data. Jangan jadikan
  TradingView sumber utama sebelum diselidiki.
- `Tanggal terakhir` harus sama dengan sesi bursa yang diharapkan.
  Jika TradingView masih tertinggal, berarti feed IDX-nya juga delay.

## 5. Setelah probe lolos

Langkah berikutnya (belum diaktifkan):

1. Tambah pemilih sumber `PRICE_SOURCE=tradingview` di pipeline.
2. Histori adjusted tetap dari Yahoo; hanya bar terbaru yang diambil
   dari TradingView (splice), sehingga skor dan histori tidak berubah.
3. Fallback otomatis ke Yahoo bila TradingView gagal atau belum
   menerbitkan sesi.
4. Perbarui probe freshness agar memeriksa sumber yang sedang aktif.
5. Jalankan screening bayangan dan bandingkan output sebelum
   mengganti sumber produksi.

## Biaya dan kuota

| Paket | Request/bulan | Cukup untuk |
|---|---:|---|
| Basic (gratis 1 bulan) | 150–200 | probe saja |
| Pro ($10/bln) | 40.000 | 500 ticker/hari secara individual |
| Ultra ($30/bln) | 160.000 | buffer besar + streaming |

Dengan batch 10 ticker, 500 emiten hanya butuh ~50 request/hari.
Namun endpoint batch harus diuji dulu karena parameter per-item belum
tentu didukung; adapter otomatis fallback ke request individual.

## Perintah lokal (opsional)

Jika Python tersedia:

```bash
# Windows PowerShell
$env:TRADINGVIEW_API_KEY = "isi-key-anda"
python -m unittest discover -s tests -p "test_tradingview_fetcher.py" -v
python -m automation.tradingview_probe
```

Jangan menyimpan key di file `.env` yang ter-commit.
