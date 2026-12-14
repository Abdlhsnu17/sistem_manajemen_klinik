# Database Structure

- `database/schema.sql` adalah dump referensi struktur tabel hasil bootstrap backend.
- `database/seed.sql` berisi data demo yang saling terhubung untuk menguji seluruh alur klinik. Jalankan setelah `schema.sql`.
- `database/migrations/` berisi migrasi SQL bertahap untuk perubahan skema yang aman.

Source of truth skema aplikasi tetap berada di `apps/backend/src/models/store.ts`.
