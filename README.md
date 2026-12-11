# TBR Performance

Dashboard Vanilla JavaScript untuk pencatatan closing, dokumentasi kunjungan, ranking staf, monitoring supervisor, KPI, dan administrasi pengguna. Supabase tetap menjadi backend untuk autentikasi, PostgreSQL, RPC, Row Level Security, dan penyimpanan foto.

## Menjalankan aplikasi

Aplikasi dibangun dengan **React 19 + Vite**. Supabase tetap menjadi backend (autentikasi, PostgreSQL, RPC, RLS, Storage).

1. Isi `src/config.js` dengan Project URL dan publishable key Supabase. Jangan gunakan service-role key di frontend.
2. Install dependensi lalu jalankan server pengembangan:

```bash
npm install
npm run dev        # http://localhost:5173 dengan hot reload
```

Build produksi dan pratinjau:

```bash
npm run build      # hasil di dist/
npm start          # pratinjau dist di http://127.0.0.1:4173
npm test           # pengujian utilitas dan perhitungan KPI
```

## Struktur source

```text
report-tbr/
├── index.html
├── vite.config.js
├── public/assets/            # logo dan gambar statis
├── src/
│   ├── main.jsx              # entry point
│   ├── App.jsx               # shell, auth gate, routing halaman
│   ├── config.js             # URL dan publishable key Supabase
│   ├── styles.css            # desain dasar
│   ├── motion.css            # animasi dan interaksi (menghormati prefers-reduced-motion)
│   ├── state/AppContext.jsx  # state global: sesi, data, periode, toast, aksi
│   ├── lib/                  # utils murni, kpi, services Supabase
│   ├── hooks/                # useCountUp, useElementWidth
│   ├── components/           # Shell, AuthScreen, LineChart, Modal, Toast, dll.
│   └── pages/                # Dashboard, Closing, Ranking, Visits, History, Supervisor, Admin
├── tests/core.test.js
└── supabase/migrations/
```

`lib/utils.js` dan `lib/kpi.js` berisi fungsi murni; `lib/services.js` adalah satu-satunya tempat akses Supabase; `AppContext` menghubungkan sesi, data, dan aksi; `pages/` dan `components/` hanya menampilkan state dan memanggil aksi.

Interaksi yang ditambahkan: transisi halaman, angka menghitung naik, progress bar yang tumbuh, grafik garis dengan tooltip saat hover, notifikasi toast, skeleton loading, modal beranimasi, dan efek hover/press pada kartu.

## Supabase

Jalankan migration dalam `supabase/migrations` secara berurutan untuk project baru. Migration yang sudah diterapkan tidak boleh diedit; perubahan skema berikutnya harus dibuat sebagai migration baru.

Data utama:

- `profiles`: nama, NIP, area, role, dan referensi foto profil.
- `closings`: closing per pengguna dan tanggal.
- `visits`: dokumentasi kunjungan dan referensi foto.
- bucket `visit-photos` dan `profile-photos`: penyimpanan foto private sesuai policy yang tersedia.

Autentikasi tetap memakai NIP yang dipetakan ke email internal untuk Supabase Auth. Role Staff, Supervisor, dan Admin serta seluruh RLS/RPC mengikuti migration yang sudah ada.

## Build dan deployment

`npm run build` menghasilkan folder `dist` (tidak di-commit). Vercel memakai `vercel.json` (`npm run build`, output `dist`); GitHub Pages dibangun oleh workflow `.github/workflows/pages.yml`.
