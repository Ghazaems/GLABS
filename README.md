# Morning Ghazker — Quant Cockpit

Dashboard decision-support untuk menyaring saham IDX secara otomatis. Sistem menghitung trend, support/resistance, Wyckoff, VWAP, comparative strength terhadap IHSG, dan skor komposit. Keputusan serta eksekusi transaksi tetap dilakukan manusia.

## Menjalankan lokal

```powershell
pip install -r requirements.txt
node web/build-data.cjs
python -m http.server 8000 --directory web/dist
```

Lalu buka `http://localhost:8000`.

Preview memakai data yang tersimpan di repo. Jalankan `python main.py` untuk
memperbarui hasil screening lokal, lalu jalankan build lagi.

## Sumber data

- Screening saham mencoba Purbaya terlebih dahulu. Yahoo Finance mengisi ticker dengan data Purbaya yang gagal, belum mencapai sesi target, atau punya kurang dari 120 candle. Satu ticker memakai satu seri harga utuh. Hasil mencatat sumber per ticker dan jumlah ticker menurut sumber.
- Purbaya (`purbayasadewa.id`) memasok riwayat IHSG dan data harga-volume untuk panel aktivitas saham. IHSG punya fallback Yahoo Finance. Panel aktivitas membutuhkan data Purbaya dari sesi yang sama dengan hasil screening.
- `web/purbaya_activity_data.json` adalah input build. Vercel menyajikan hasilnya per ticker dari `web/dist/ui-data/`.

## Fitur cockpit

- Klik ticker atau kartu analisis untuk membuka chart candlestick.
- Overlay VWAP, support/resistance, dan batas trading range.
- Marker serta penjelasan SC, BC, AR, ST, Spring, UT, SOS, SOW, LPS, dan LPSY.
- Tab Trend, VWAP, comparative strength vs IHSG, dan kontribusi skor.
- Checklist manual sebelum eksekusi; tidak ada auto-order atau koneksi broker.
- Pipeline otomatis mengekspor 180 candle terbaru per ticker ke dashboard.

## Otomatisasi

Workflow `.github/workflows/daily-screening.yml` menjalankan screening Senin–Jumat setelah bursa tutup dan memperbarui data dashboard. Detail deployment tersedia di `DEPLOY.md`.

## Batasan

Label Wyckoff bersifat heuristik dan interpretatif. Gunakan dashboard sebagai penyaring kandidat dan alat bantu keputusan, bukan rekomendasi investasi atau mesin eksekusi.
