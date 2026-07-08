# Deskripsi dan Struktur Aplikasi SIMKLAB

SIMKLAB (Sistem Informasi Manajemen Klinik Abdi) merupakan aplikasi berbasis web yang dikembangkan untuk mendukung pengelolaan layanan klinik secara terintegrasi, terstruktur, dan terdokumentasi. Sistem ini dirancang sebagai solusi atas kebutuhan digitalisasi proses administrasi klinik, mulai dari pengelolaan data pasien, dokter, layanan, antrian, rekam medis, laboratorium, farmasi, rawat inap, pembayaran, hingga dokumen pendukung.

Pengembangan SIMKLAB menggunakan pendekatan pengembangan perangkat lunak terstruktur, dengan pemisahan tanggung jawab antara frontend, backend, dan database dalam satu monorepo. Dengan pendekatan ini, sistem lebih mudah dikembangkan, diuji, dan dipelihara secara bertahap sesuai kebutuhan operasional klinik.

## Tujuan Pengembangan Sistem

Tujuan dari pengembangan sistem SIMKLAB adalah sebagai berikut:

- Menyediakan sistem informasi klinik yang terpusat dan mudah dikelola.
- Mendukung proses pelayanan pasien dari pendaftaran hingga pembayaran secara digital.
- Memudahkan pencatatan hasil pemeriksaan (rekam medis), hasil laboratorium, serta permintaan farmasi.
- Mendukung pengelolaan data dokter, layanan, alat medis, dan obat secara terstruktur.
- Meningkatkan akurasi data, efisiensi kerja, dan keterlacakan aktivitas operasional klinik.
- Menyediakan aplikasi berbasis web yang dapat diakses sesuai hak akses masing-masing pengguna.

## Ruang Lingkup Sistem

Ruang lingkup pengembangan SIMKLAB meliputi:

- Pengelolaan data pasien
- Pengelolaan data dokter dan layanan klinik
- Pengelolaan jadwal dan antrian kunjungan
- Pengelolaan hasil pemeriksaan (rekam medis) pasien
- Pengelolaan hasil laboratorium
- Pengelolaan obat dan permintaan farmasi
- Pengelolaan alat medis
- Pengelolaan rawat inap dan tempat tidur
- Pengelolaan pembayaran layanan
- Pengelolaan asuransi/penjamin pasien
- Pengelolaan komunikasi pasien dan survei kepuasan
- Pengelolaan unggahan dokumen
- Manajemen pengguna dan hak akses

Sistem ini berfungsi sebagai aplikasi operasional klinik berbasis web yang memusatkan data layanan dalam satu sistem agar proses administrasi dan pelayanan lebih konsisten.

## Arsitektur Sistem

SIMKLAB menggunakan arsitektur three-tier architecture:

```text
Presentation Layer (Frontend - Next.js)
            │
Application Layer (Backend API - Node.js & Express)
            │
Data Layer (MySQL + JSON fallback + Redis cache opsional)
```

Pendekatan ini memudahkan pengembangan, pemeliharaan, serta pengujian sistem secara terpisah. Pada implementasi saat ini, backend menggunakan MySQL sebagai penyimpanan utama, file JSON sebagai fallback/seed data lokal, dan Redis sebagai cache opsional bila tersedia.

## Struktur Direktori Utama

```text
.
├── packages/
│   ├── backend/   # Kode sisi server (Backend API)
│   ├── frontend/  # Kode sisi klien (Frontend web)
│   └── db/        # Skema database SQL
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

### 1. `packages/backend/`

**Fungsi:** Menyediakan REST API, otentikasi, logika bisnis, unggahan dokumen, serta akses data ke MySQL, Redis, dan file JSON cadangan.

**Struktur:**

```text
packages/backend/
├── src/
│   ├── config/         # Konfigurasi aplikasi, logger, MySQL, Redis
│   ├── controllers/    # Penghubung request/response ke service
│   ├── data/           # File JSON fallback/seed data lokal
│   ├── middlewares/    # Error handler dan middleware lain
│   ├── models/         # Store data, default data, abstraksi koleksi
│   ├── routes/         # Endpoint API Express
│   ├── services/       # Logika bisnis utama aplikasi
│   ├── types/          # Definisi tipe data TypeScript
│   ├── utils/          # Helper utilitas umum
│   └── index.ts        # Entry point backend
├── docker-compose.yml
├── package.json
└── uploads/            # File hasil unggahan dokumen
```

- `config/`: Menyimpan konfigurasi aplikasi seperti port, koneksi MySQL, Redis, dan logger.
- `controllers/`: Menangani request dari client dan meneruskan ke layer service.
- `data/`: Berisi file JSON untuk data awal dan fallback jika akses database tidak tersedia.
- `middlewares/`: Berisi handler error dan fungsi middleware backend.
- `models/`: Mengelola inisialisasi datastore, default collection, dan sinkronisasi data.
- `routes/`: Mendefinisikan endpoint seperti auth, laporan, asuransi, rawat inap, komunikasi, dan dokumen.
- `services/`: Berisi logika bisnis untuk modul pasien, dokter, farmasi, laporan, dokumen, asuransi, dan lain-lain.
- `types/`: Definisi struktur data utama seperti `Patient`, `Doctor`, `MedicalRecord`, `Medicine`, `PaymentRecord`, dan lainnya.
- `index.ts`: File utama untuk bootstrap server Express.

### 2. `packages/frontend/`

**Fungsi:** Menyediakan antarmuka pengguna berbasis web dengan Next.js App Router.

**Struktur:**

```text
packages/frontend/
├── app/                # Halaman, layout, dan route aplikasi
├── components/         # Komponen UI reusable
├── hooks/              # Custom hooks frontend
├── lib/                # API client, auth helper, utilitas, brand config
├── public/             # Asset statis
├── scripts/            # Script pendukung frontend
├── styles/             # Style tambahan
├── package.json
└── tsconfig.json
```

- `app/`: Berisi halaman utama seperti login, dashboard, pasien, dokter, antrian, rekam medis, laboratorium, obat, farmasi, rawat inap, pembayaran, asuransi, komunikasi, laporan, pengaturan, dan unggahan.
- `components/`: Komponen UI dan layout seperti sidebar, header, form, dialog, tabel, dan komponen `shadcn/ui`.
- `hooks/`: Custom hooks untuk interaksi data dan utilitas UI.
- `lib/`: API client, helper autentikasi, type frontend, dan utility functions.
- `public/`: Logo, ilustrasi, dan aset visual lain.

### 3. `packages/db/`

**Fungsi:** Menyimpan skema atau dump SQL utama yang digunakan untuk inisialisasi database aplikasi.

**Struktur:**

```text
packages/db/
├── schema.sql   # Skema utama untuk struktur tabel
└── 01-seed.sql  # (File seed lama, data awal kini dikelola oleh backend)
```

### 4. File Konfigurasi Root

- `package.json`: Konfigurasi workspace monorepo dan script utama.
- `package-lock.json`: Lockfile dependensi NPM.
- `tsconfig.json`: Konfigurasi TypeScript root.
- `README.md`: Dokumentasi proyek.

## Modul yang Tersedia di Aplikasi

Berdasarkan route backend dan halaman frontend yang ada, modul utama aplikasi ini meliputi:

- Dashboard
- Login, registrasi, dan reset password
- Manajemen pasien
- Manajemen dokter
- Manajemen layanan klinik
- Jadwal dan antrian pasien
- Rekam medis
- Hasil laboratorium
- Manajemen obat
- Manajemen alat medis
- Farmasi dan permintaan resep
- Rawat inap, bed, dan visit dokter
- Pembayaran
- Penjamin/asuransi
- Komunikasi pasien dan survei kepuasan
- Unggahan dan manajemen dokumen
- Laporan klinis
- Manajemen pengguna
- Pengaturan klinik

## Endpoint Backend Utama

Backend mengekspos API utama melalui prefix `/api`, di antaranya:

- `/api/auth`
- `/api/patients`
- `/api/doctors`
- `/api/services`
- `/api/appointments`
- `/api/medical-records`
- `/api/medicines`
- `/api/medical-equipments`
- `/api/lab-orders`
- `/api/lab-results`
- `/api/pharmacy-requests`
- `/api/payments`
- `/api/billing-records`
- `/api/reports`
- `/api/insurance`
- `/api/hospital`
- `/api/communications`
- `/api/documents`

Health check tersedia di endpoint `/health`.

## Hak Akses Pengguna

Role yang digunakan pada aplikasi saat ini antara lain:

- `admin`
- `admin-ruangan`
- `dokter`
- `bidan`
- `perawat`
- `apoteker`
- `analis-lab`
- `resepsionis`
- `kasir`
- `manajemen`
- `pasien`
- `super-admin`

Tidak semua menu tersedia untuk seluruh role. Sidebar frontend memfilter menu berdasarkan role pengguna yang sedang login.

## Teknologi yang Digunakan

- Backend: Node.js, Express, TypeScript
- Frontend: Next.js, React, TypeScript
- UI: Tailwind CSS, Radix UI, shadcn/ui, Lucide Icons
- Basis Data: MySQL
- Cache: Redis (opsional)
- Upload file: Multer
- Auth dan keamanan: bcryptjs, JSON Web Token
- Container lokal: Docker Compose

## Menjalankan Aplikasi

### 1. Prasyarat

Pastikan perangkat sudah memiliki:

- Node.js 18 atau lebih baru
- NPM
- MySQL 8.x atau MariaDB
- Redis (opsional)
- Docker dan Docker Compose (opsional, untuk setup lokal cepat)

### 2. Instalasi Dependensi

```bash
npm install
```

Root project sudah menggunakan NPM workspaces untuk `backend`, `frontend`, dan `db`.

### 3. Konfigurasi Environment

Repo ini sudah memiliki file environment lokal:

- `packages/backend/.env`
- `packages/frontend/.env.local`

Nilai penting yang digunakan saat ini:

```env
# packages/backend/.env
PORT=4004
FRONTEND_URL=http://localhost:3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=sistem_klinik
DB_USER=root
DB_PASSWORD=
JWT_SECRET=your_jwt_secret_here
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

```env
# packages/frontend/.env.local
NEXT_PUBLIC_API_URL=http://localhost:4004
```

Jika menggunakan MySQL dari Docker Compose bawaan, backend memakai user `root` tanpa password.

### 4. Menjalankan Backend

```bash
npm run dev:backend
```

Backend berjalan secara default di:

```text
http://localhost:4004
```

### 5. Menjalankan Frontend

```bash
npm run dev:frontend
```

Frontend berjalan di:

```text
http://localhost:3000
```

### 6. Menjalankan Secara Manual per Package

```bash
cd packages/backend
npm run dev
```

```bash
cd packages/frontend
npm run dev
```

## Local MySQL + phpMyAdmin

Jika ingin menjalankan MySQL lokal sementara beserta phpMyAdmin, gunakan file `packages/backend/docker-compose.yml`.

1. Jalankan service database dan phpMyAdmin dari root project:

   ```bash
   docker compose -f packages/backend/docker-compose.yml up mysql phpmyadmin
   ```

2. MySQL akan tersedia di port `3306` dan phpMyAdmin di:

   ```text
   http://localhost:8081
   ```

3. Login ke phpMyAdmin menggunakan:

   - Username: `root`
   - Password: kosongkan

4. Pastikan database `sistem_klinik` tersedia, lalu import file:

   ```text
   packages/db/schema.sql
   ```

5. Ubah `packages/backend/.env` agar backend memakai kredensial Docker:

   ```env
   DB_USER=root
   DB_PASSWORD=
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_NAME=sistem_klinik
   ```

Setelah schema diimport, backend dan frontend dapat terhubung ke database lokal tersebut.

## Script Root yang Tersedia

Di root project, script utama yang tersedia adalah:

```bash
npm run dev
npm run dev:frontend
npm run dev:backend
npm run build
npm run build:backend
npm run build:frontend
npm run start:frontend
npm run lint:frontend
```

Catatan: root project sudah menyediakan script build backend dan frontend. Test package tetap dijalankan dari package masing-masing, misalnya `npm test --prefix packages/backend` dan `npm test --prefix packages/frontend`.

## Ringkasan Implementasi Kode

Secara umum, kode aplikasi ini dibangun dengan pola berikut:

- Frontend Next.js menangani navigasi halaman, form input, dashboard, dan interaksi pengguna.
- Frontend menggunakan helper `api-client.ts` untuk berkomunikasi dengan backend melalui endpoint `/api`.
- Backend Express memisahkan routing, controller, dan service agar logika bisnis tidak tercampur dengan handler HTTP.
- Registrasi publik membuat akun `pasien`; pembuatan dan perubahan akun petugas dilakukan oleh admin melalui modul pengguna.
- Data utama diupayakan tersimpan ke MySQL, lalu dicache ke Redis bila tersedia.
- Backend juga menyimpan backup/fallback data ke file JSON dalam `packages/backend/src/data`.
- Dokumen diunggah ke folder `packages/backend/uploads` melalui endpoint dokumen khusus dengan validasi tipe file.

## Ringkasan Struktur Halaman Frontend

Halaman utama yang tersedia pada folder `packages/frontend/app` meliputi:

- `dashboard`
- `login`
- `daftar`
- `lupa-password`
- `pasien`
- `dokter`
- `layanan`
- `antrian`
- `rekam-medis`
- `laboratorium`
- `obat`
- `alat-medis`
- `farmasi`
- `rawat-inap`
- `pembayaran`
- `laporan`
- `asuransi`
- `komunikasi`
- `pengguna`
- `pengaturan`
- `unggahan`

## Kesimpulan

SIMKL merupakan aplikasi monorepo berbasis web untuk mendukung operasional klinik secara terintegrasi. Dengan pemisahan frontend, backend, dan database, sistem ini dirancang modular sehingga lebih mudah dikembangkan, diuji, dan dipelihara untuk kebutuhan layanan klinik yang terus berkembang.
