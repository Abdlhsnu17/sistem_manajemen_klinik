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
├── .github/              # Workflow CI/CD
├── apps/
│   ├── backend/          # REST API Express + TypeScript
│   └── frontend/         # Aplikasi web Next.js
├── docker/               # Dockerfile dan Compose terpusat
├── docs/                 # Dokumentasi produk dan teknis
├── packages/
│   ├── config/           # Konfigurasi bersama
│   ├── database/         # Client dan artefak database
│   ├── types/            # Tipe TypeScript bersama
│   └── utils/            # Utilitas bersama
├── reports/              # Hasil laporan yang dibuat secara lokal
├── scripts/              # Script otomasi repository
├── .dockerignore
├── .env.example
├── .gitignore
├── .nvmrc
├── package.json
├── package-lock.json
├── railway.json
├── tsconfig.json
└── README.md
```

### 1. `apps/backend/`

**Fungsi:** Menyediakan REST API, otentikasi, logika bisnis, unggahan dokumen, serta akses data ke MySQL, Redis, dan file JSON cadangan.

**Struktur:**

```text
apps/backend/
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

### 2. `apps/frontend/`

**Fungsi:** Menyediakan antarmuka pengguna berbasis web dengan Next.js App Router.

**Struktur:**

```text
apps/frontend/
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

### 3. `packages/database/`

**Fungsi:** Menyediakan koneksi pool MySQL yang dipakai backend (`src/client.ts`).

> **Skema database dibuat otomatis oleh backend saat start** (lihat `apps/backend/src/models/store.ts`, fungsi `initDataStore`) — backend menjalankan `CREATE TABLE IF NOT EXISTS` untuk seluruh tabel setiap kali dijalankan, jadi **tidak perlu** import SQL manual pada instalasi baru.
>
> Folder `packages/database/schema/` berisi `schema.sql` yang merupakan dump lama (phpMyAdmin) dan **sudah tidak dipakai** — strukturnya berbeda dari skema yang dibuat `store.ts` (mis. kolom `total` vs `totalAmount`, enum status berbeda) dan akan menyebabkan error/crash saat backend mencoba menyinkronkan billing jika file itu di-import ke database kosong. Jangan gunakan file ini untuk inisialisasi database.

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

- `apps/backend/.env`
- `apps/frontend/.env.local`

Nilai penting yang digunakan saat ini:

```env
# apps/backend/.env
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
# apps/frontend/.env.local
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
cd apps/backend
npm run dev
```

```bash
cd apps/frontend
npm run dev
```

## Local MySQL + phpMyAdmin

Jika ingin menjalankan MySQL lokal sementara beserta phpMyAdmin, gunakan file `docker/compose.yml`.

1. Jalankan service database (dan opsional phpMyAdmin) dari root project:

   ```bash
   docker compose -f docker/compose.yml up -d mysql
   # phpMyAdmin (opsional): docker compose -f docker/compose.yml --profile tools up -d phpmyadmin
   ```

2. MySQL akan tersedia di host di port `3307` (dipetakan ke port `3306` di dalam container, lihat `MYSQL_HOST_PORT` di `docker/compose.yml`). phpMyAdmin (jika dijalankan) ada di `http://localhost:8082`, login `root` tanpa password.

3. Salin `apps/backend/.env.example` menjadi `apps/backend/.env`, lalu sesuaikan port database ke port host Docker:

   ```env
   DB_USER=root
   DB_PASSWORD=
   DB_HOST=127.0.0.1
   DB_PORT=3307
   DB_NAME=sistem_klinik
   ```

4. **Tidak perlu import schema manual.** Cukup jalankan backend (`npm run dev:backend`) — `initDataStore()` akan otomatis membuat seluruh tabel yang dibutuhkan di database kosong tersebut. Jangan import `packages/database/schema/schema.sql`, file itu usang dan strukturnya tidak cocok dengan kode backend saat ini.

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
npm run lint
npm run lint:frontend
npm test
npm run docker:up
npm run docker:dev
npm run docker:down
```

Catatan: root project sudah menyediakan script build backend dan frontend. Test package tetap dijalankan dari package masing-masing, misalnya `npm test --prefix apps/backend` dan `npm test --prefix apps/frontend`.

## Ringkasan Implementasi Kode

Secara umum, kode aplikasi ini dibangun dengan pola berikut:

- Frontend Next.js menangani navigasi halaman, form input, dashboard, dan interaksi pengguna.
- Frontend menggunakan helper `api-client.ts` untuk berkomunikasi dengan backend melalui endpoint `/api`.
- Backend Express memisahkan routing, controller, dan service agar logika bisnis tidak tercampur dengan handler HTTP.
- Registrasi publik membuat akun `pasien`; pembuatan dan perubahan akun petugas dilakukan oleh admin melalui modul pengguna.
- Data utama diupayakan tersimpan ke MySQL, lalu dicache ke Redis bila tersedia.
- Backend juga menyimpan backup/fallback data ke file JSON dalam `apps/backend/src/data`.
- Dokumen diunggah ke folder `apps/backend/uploads` melalui endpoint dokumen khusus dengan validasi tipe file.

## Ringkasan Struktur Halaman Frontend

Halaman utama yang tersedia pada folder `apps/frontend/app` meliputi:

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
