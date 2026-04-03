-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: localhost
-- Waktu pembuatan: 15 Feb 2026 pada 04.49
-- Versi server: 10.4.28-MariaDB
-- Versi PHP: 8.0.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `sistem_klinik`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `appointments`
--

CREATE TABLE `appointments` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) NOT NULL,
  `patientName` varchar(128) NOT NULL,
  `doctorId` varchar(64) NOT NULL,
  `doctorName` varchar(128) NOT NULL,
  `serviceId` varchar(64) NOT NULL,
  `serviceName` varchar(128) NOT NULL,
  `serviceIds` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`serviceIds`)),
  `serviceNames` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`serviceNames`)),
  `date` date NOT NULL,
  `time` time NOT NULL,
  `status` enum('Menunggu','Dipanggil','Diperiksa','Selesai','Batal') NOT NULL,
  `queueNumber` int(11) NOT NULL,
  `notes` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `appointments`
--

INSERT INTO `appointments` (`id`, `patientId`, `patientName`, `doctorId`, `doctorName`, `serviceId`, `serviceName`, `serviceIds`, `serviceNames`, `date`, `time`, `status`, `queueNumber`, `notes`, `createdAt`) VALUES
('appointment-1', 'patient-1', 'Rina Aditya', 'doctor-1', 'Dr. Ahmad Setiawan, Sp.PD', 'service-1', 'Konsultasi Umum', '[\"service-1\"]', '[\"Konsultasi Umum\"]', '2026-02-11', '09:00:00', 'Menunggu', 1, 'Konsultasi keluhan demam ringan', '2026-02-11 11:14:57');

-- --------------------------------------------------------

--
-- Struktur dari tabel `appointment_services`
--

CREATE TABLE `appointment_services` (
  `appointmentId` varchar(64) NOT NULL,
  `serviceId` varchar(64) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `appointment_services`
--

INSERT INTO `appointment_services` (`appointmentId`, `serviceId`) VALUES
('appointment-1', 'service-1');

-- --------------------------------------------------------

--
-- Struktur dari tabel `beds`
--

CREATE TABLE `beds` (
  `id` varchar(64) NOT NULL,
  `code` varchar(64) NOT NULL,
  `ward` varchar(128) DEFAULT NULL,
  `type` varchar(64) DEFAULT NULL,
  `status` enum('Kosong','Terisi','Diperbaiki','Tidak Tersedia') NOT NULL DEFAULT 'Kosong',
  `currentPatientId` varchar(64) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp(),
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `clinic_settings`
--

CREATE TABLE `clinic_settings` (
  `id` varchar(64) NOT NULL,
  `name` varchar(128) NOT NULL,
  `address` text NOT NULL,
  `phone` varchar(32) NOT NULL,
  `email` varchar(128) NOT NULL,
  `operationalHours` varchar(128) NOT NULL,
  `description` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp(),
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `collections`
--

CREATE TABLE `collections` (
  `name` varchar(100) NOT NULL,
  `data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`data`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `collections`
--

INSERT INTO `collections` (`name`, `data`) VALUES
('appointments', '[{\"id\":\"appointment-1\",\"patientId\":\"patient-1\",\"patientName\":\"Rina Aditya\",\"doctorId\":\"doctor-1\",\"doctorName\":\"Dr. Ahmad Setiawan, Sp.PD\",\"serviceId\":\"service-1\",\"serviceName\":\"Konsultasi Umum\",\"serviceIds\":[\"service-1\"],\"serviceNames\":[\"Konsultasi Umum\"],\"date\":\"2026-02-11\",\"time\":\"09:00\",\"status\":\"Menunggu\",\"queueNumber\":1,\"notes\":\"Konsultasi keluhan demam ringan\",\"createdAt\":\"2026-02-11T11:14:57.462Z\"}]'),
('beds', '[{\"id\":\"bed-1\",\"bedNumber\":\"A201\",\"ward\":\"Kamar 1 - Ward A\",\"status\":\"available\",\"lastCleanedAt\":\"2026-02-14T09:42:26.020Z\"},{\"id\":\"bed-2\",\"bedNumber\":\"A202\",\"ward\":\"Kamar 1 - Ward A\",\"status\":\"occupied\",\"lastCleanedAt\":\"2026-02-14T09:42:26.020Z\",\"assignedPatientId\":\"patient-2\"}]'),
('clinicSettings', '[{\"id\":\"clinic-settings\",\"name\":\"Klinik Anda\",\"address\":\"Jl. Kesehatan No. 12, Jakarta Selatan\",\"phone\":\"021-12345678\",\"email\":\"info@kliniksehat.com\",\"operationalHours\":\"Senin - Sabtu: 08:00 - 20:00\",\"description\":\"Klinik kesehatan terpercaya dengan layanan profesional dan peralatan modern.\",\"createdAt\":\"2026-02-14T14:56:29.263Z\",\"updatedAt\":\"2026-02-14T14:56:29.263Z\"}]'),
('doctors', '[{\"id\":\"doctor-1\",\"name\":\"Dr. Ahmad Setiawan, Sp.PD\",\"specialization\":\"Penyakit Dalam\",\"phone\":\"081234567890\",\"email\":\"dr.ahmad@kliniksehat.com\",\"schedules\":[{\"day\":\"Senin\",\"startTime\":\"08:00\",\"endTime\":\"12:00\"},{\"day\":\"Rabu\",\"startTime\":\"08:00\",\"endTime\":\"12:00\"},{\"day\":\"Jumat\",\"startTime\":\"08:00\",\"endTime\":\"12:00\"}],\"status\":\"Aktif\",\"createdAt\":\"2026-02-11T11:14:57.462Z\"},{\"id\":\"doctor-2\",\"name\":\"Dr. Dewi Kartika, Sp.A\",\"specialization\":\"Anak\",\"phone\":\"081234567891\",\"email\":\"dr.dewi@kliniksehat.com\",\"schedules\":[{\"day\":\"Selasa\",\"startTime\":\"09:00\",\"endTime\":\"14:00\"},{\"day\":\"Kamis\",\"startTime\":\"09:00\",\"endTime\":\"14:00\"},{\"day\":\"Sabtu\",\"startTime\":\"09:00\",\"endTime\":\"12:00\"}],\"status\":\"Aktif\",\"createdAt\":\"2026-02-11T11:14:57.462Z\"}]'),
('doctorVisitNotes', '[{\"id\":\"visit-1\",\"admissionId\":\"adm-1\",\"doctorId\":\"doctor-1\",\"doctorName\":\"Dr. Ahmad Setiawan, Sp.PD\",\"date\":\"2026-02-14\",\"note\":\"Pasien stabil, lanjut observasi dan fisioterapi ringan\",\"updatedAt\":\"2026-02-14T09:42:26.020Z\"}]'),
('documents', '[{\"title\":\"laporan\",\"category\":\"berita-surat-masuk\",\"description\":\"14 februari\",\"filename\":\"1771076811143-1d794995-2577-4062-ac07-026cce9a6466.pdf\",\"originalName\":\"Tugas 6.pdf\",\"mimeType\":\"application/pdf\",\"size\":80108,\"uploader\":\"Fikri Abdillah S\",\"uploadedAt\":\"2026-02-14T13:46:51.156Z\",\"updatedAt\":\"2026-02-14T13:46:51.156Z\",\"id\":\"0f056ec8-e6df-47ee-a831-f4216b1379c6\",\"createdAt\":\"2026-02-14T13:46:51.160Z\"}]'),
('inpatientAdmissions', '[{\"id\":\"adm-1\",\"patientId\":\"patient-2\",\"patientName\":\"Agus Pratama\",\"bedId\":\"bed-2\",\"bedNumber\":\"A202\",\"ward\":\"Kamar 1 - Ward A\",\"admittedAt\":\"2026-02-14T09:42:26.020Z\",\"status\":\"ongoing\",\"attendingDoctorId\":\"doctor-1\",\"attendingDoctorName\":\"Dr. Ahmad Setiawan, Sp.PD\",\"notes\":\"Pemantauan pasca rawat jalan\",\"updatedAt\":\"2026-02-14T09:42:26.020Z\"}]'),
('insuranceBridgeMembers', '[{\"id\":\"bridge-1\",\"participantNumber\":\"000123456789\",\"name\":\"Rina Aditya\",\"facility\":\"Klinik Sehat Abdi\",\"status\":\"aktif\",\"coverageLevel\":\"primer\",\"lastClaimDate\":\"2026-02-14T09:42:26.020Z\"}]'),
('insuranceProfiles', '[{\"id\":\"ins-1\",\"patientId\":\"patient-1\",\"patientName\":\"Rina Aditya\",\"provider\":\"bpjs\",\"policyNumber\":\"0001-123456789\",\"planName\":\"Program BPJS Kesehatan\",\"validUntil\":\"2027-02-14\",\"rateMultiplier\":0.8,\"coverageNotes\":\"Klaim primer untuk tindakan rawat jalan\",\"lastVerifiedAt\":\"2026-02-14T09:42:26.020Z\",\"createdAt\":\"2026-02-14T09:42:26.020Z\",\"updatedAt\":\"2026-02-14T09:42:26.020Z\"}]'),
('labResults', '[{\"id\":\"lab-1\",\"patientId\":\"patient-1\",\"testName\":\"Complete Blood Count\",\"resultValue\":\"Normal\",\"unit\":\"\",\"performedAt\":\"2026-02-11T11:14:57.463Z\",\"createdAt\":\"2026-02-11T11:14:57.462Z\"}]'),
('medicalEquipments', '[{\"id\":\"equip-1\",\"code\":\"ALT001\",\"name\":\"Stetoskop\",\"category\":\"Diagnostik\",\"brand\":\"Littmann\",\"model\":\"Classic III\",\"quantity\":5,\"condition\":\"Baik\",\"location\":\"Ruang Periksa 1\",\"purchaseDate\":\"2024-01-15\",\"lastMaintenanceDate\":\"2025-06-01\",\"nextMaintenanceDate\":\"2026-06-01\",\"status\":\"Tersedia\",\"createdAt\":\"2026-02-11T11:14:57.462Z\",\"updatedAt\":\"2026-02-11T11:14:57.462Z\"},{\"id\":\"equip-2\",\"code\":\"ALT002\",\"name\":\"Tensimeter Digital\",\"category\":\"Diagnostik\",\"brand\":\"Omron\",\"model\":\"HEM-7156\",\"quantity\":3,\"condition\":\"Baik\",\"location\":\"Ruang Periksa 1\",\"purchaseDate\":\"2024-03-20\",\"lastMaintenanceDate\":\"2025-03-20\",\"nextMaintenanceDate\":\"2026-03-20\",\"status\":\"Tersedia\",\"createdAt\":\"2026-02-11T11:14:57.462Z\",\"updatedAt\":\"2026-02-11T11:14:57.462Z\"}]'),
('medicalRecords', '[{\"id\":\"record-1\",\"patientId\":\"patient-1\",\"appointmentId\":\"appointment-1\",\"doctorId\":\"doctor-1\",\"doctorName\":\"Dr. Ahmad Setiawan, Sp.PD\",\"date\":\"2026-02-11\",\"diagnosis\":\"Demam ringan\",\"symptoms\":\"Demam, sakit kepala, badan panas\",\"treatment\":\"Istirahat, minum larutan oralit, dan kontrol kembali 3 hari\",\"notes\":\"Perlu pantau suhu setiap 6 jam\",\"prescription\":[{\"medicineId\":\"med-1\",\"medicineName\":\"Paracetamol 500mg\",\"dosage\":\"1 tablet\",\"frequency\":\"3x sehari\",\"duration\":\"3 hari\",\"quantity\":6}],\"equipmentsUsed\":[{\"equipmentId\":\"equip-1\",\"equipmentName\":\"Stetoskop\",\"usageNotes\":\"Pemeriksaan paru-paru\"}],\"vitalSigns\":{\"bloodPressure\":\"120/80\",\"heartRate\":\"88\",\"temperature\":\"37.8\",\"respiratoryRate\":\"18\"},\"createdAt\":\"2026-02-11T11:14:57.462Z\"}]'),
('medicines', '[{\"id\":\"med-1\",\"code\":\"OBT001\",\"name\":\"Paracetamol 500mg\",\"genericName\":\"Paracetamol\",\"category\":\"Obat Bebas\",\"form\":\"Tablet\",\"unit\":\"Strip (10 tablet)\",\"stock\":150,\"minStock\":50,\"price\":5000,\"manufacturer\":\"Kimia Farma\",\"expiryDate\":\"2027-12-31\",\"status\":\"Tersedia\",\"createdAt\":\"2026-02-11T11:14:57.462Z\",\"updatedAt\":\"2026-02-11T11:14:57.462Z\"},{\"id\":\"med-2\",\"code\":\"OBT002\",\"name\":\"Amoxicillin 500mg\",\"genericName\":\"Amoxicillin\",\"category\":\"Obat Keras\",\"form\":\"Kapsul\",\"unit\":\"Strip (10 kapsul)\",\"stock\":80,\"minStock\":30,\"price\":15000,\"manufacturer\":\"Sanbe Farma\",\"expiryDate\":\"2026-06-30\",\"status\":\"Tersedia\",\"createdAt\":\"2026-02-11T11:14:57.462Z\",\"updatedAt\":\"2026-02-11T11:14:57.462Z\"}]'),
('passwordResetRequests', '[{\"id\":\"efb59513-1de7-4bd0-a0ee-4fcea665a8b9\",\"userId\":\"a0e63cce-2387-496d-9d98-7e09e653a815\",\"email\":\"abdh@gmail.com\",\"token\":\"90e41896-f08\",\"expiresAt\":\"2026-02-14T13:06:00.822Z\",\"used\":true,\"createdAt\":\"2026-02-14T12:06:00.822Z\"}]'),
('patientNotifications', '[{\"id\":\"notice-1\",\"patientId\":\"patient-1\",\"patientName\":\"Rina Aditya\",\"channel\":\"whatsapp\",\"message\":\"Pengingat kontrol 3 hari untuk evaluasi demam\",\"targetAt\":\"2026-02-16T09:42:26.020Z\",\"status\":\"pending\",\"createdAt\":\"2026-02-14T09:42:26.020Z\",\"updatedAt\":\"2026-02-14T09:42:26.020Z\"},{\"patientId\":\"\",\"patientName\":\"\",\"channel\":\"whatsapp\",\"message\":\"\",\"targetAt\":\"2026-02-14\",\"id\":\"4901f882-5e41-421c-8170-f8fe2c889b4d\",\"createdAt\":\"2026-02-14T14:21:29.810Z\"},{\"patientId\":\"\",\"patientName\":\"\",\"channel\":\"whatsapp\",\"message\":\"\",\"targetAt\":\"2026-02-14\",\"id\":\"7b32e256-cb5f-4067-bd0e-aca081cad730\",\"createdAt\":\"2026-02-14T14:21:31.037Z\"},{\"patientId\":\"\",\"patientName\":\"\",\"channel\":\"whatsapp\",\"message\":\"\",\"targetAt\":\"2026-02-14\",\"id\":\"67af6924-8eeb-4feb-b2e3-d6081f6a650b\",\"createdAt\":\"2026-02-14T14:21:34.708Z\"}]'),
('patients', '[{\"id\":\"patient-1\",\"noRM\":\"RM2407001\",\"nik\":\"3274012201010001\",\"name\":\"Rina Aditya\",\"birthDate\":\"1990-07-12\",\"gender\":\"Perempuan\",\"address\":\"Jl. Melati No. 45, Tebet, Jakarta Selatan\",\"phone\":\"081212121212\",\"email\":\"rina.aditya@example.com\",\"bloodType\":\"A\",\"allergies\":\"Alergi seafood\",\"createdAt\":\"2026-02-11T11:14:57.462Z\",\"updatedAt\":\"2026-02-11T11:14:57.462Z\"},{\"id\":\"patient-2\",\"noRM\":\"RM2407002\",\"nik\":\"3274012201020002\",\"name\":\"Agus Pratama\",\"birthDate\":\"1985-11-02\",\"gender\":\"Laki-laki\",\"address\":\"Jl. Bambu Apus No. 9, Pondok Gede\",\"phone\":\"081298765432\",\"email\":\"agus.pratama@example.com\",\"bloodType\":\"O\",\"createdAt\":\"2026-02-11T11:14:57.462Z\",\"updatedAt\":\"2026-02-11T11:14:57.462Z\"}]'),
('payments', '[{\"id\":\"payment-1\",\"medicalRecordId\":\"record-1\",\"patientId\":\"patient-1\",\"amount\":125000,\"method\":\"tunai\",\"notes\":\"Pembayaran di loket\",\"createdAt\":\"2026-02-11T11:14:57.462Z\",\"paidAt\":\"2026-02-11T11:14:57.462Z\"}]'),
('pharmacyRequests', '[{\"id\":\"phar-1\",\"medicalRecordId\":\"record-1\",\"patientId\":\"patient-1\",\"patientName\":\"Rina Aditya\",\"doctorId\":\"doctor-1\",\"doctorName\":\"Dr. Ahmad Setiawan, Sp.PD\",\"prescription\":[{\"medicineId\":\"med-1\",\"medicineName\":\"Paracetamol 500mg\",\"dosage\":\"1 tablet\",\"frequency\":\"3x sehari\",\"duration\":\"3 hari\",\"quantity\":6}],\"status\":\"dispensed\",\"requestedAt\":\"2026-02-14T09:42:26.020Z\",\"updatedAt\":\"2026-02-14T10:25:18.428Z\",\"verificationNotes\":\"Verifikasi aturan pakai dan etiket\",\"dispensingNotes\":\"Obat diserahkan ke pasien\"}]'),
('preferences', '[]'),
('satisfactionSurveys', '[{\"id\":\"survey-1\",\"patientId\":\"patient-1\",\"patientName\":\"Rina Aditya\",\"rating\":4,\"comments\":\"Staf ramah, ada sedikit antrean\",\"submittedAt\":\"2026-02-14T09:42:26.020Z\"}]'),
('services', '[{\"id\":\"service-1\",\"name\":\"Konsultasi Umum\",\"category\":\"Konsultasi\",\"price\":75000,\"duration\":15,\"description\":\"Konsultasi dengan dokter umum\",\"status\":\"Aktif\"},{\"id\":\"service-2\",\"name\":\"Pemeriksaan Darah Lengkap\",\"category\":\"Laboratorium\",\"price\":250000,\"duration\":30,\"description\":\"Pemeriksaan darah lengkap termasuk hemoglobin, leukosit, trombosit\",\"status\":\"Aktif\"},{\"id\":\"service-3\",\"name\":\"Suntik Vitamin\",\"category\":\"Tindakan\",\"price\":100000,\"duration\":15,\"description\":\"Injeksi vitamin untuk meningkatkan daya tahan tubuh\",\"status\":\"Aktif\"}]'),
('users', '[{\"id\":\"a0e63cce-2387-496d-9d98-7e09e653a815\",\"username\":\"abdillahs17\",\"password\":\"$2a$10$PwWcmJ.KtMe72Kq6h7DvC.BttilDQWrxwOmQ2EoVyaZftG60FHk3S\",\"name\":\"Fikri Abdillah S\",\"email\":\"abdh@gmail.com\",\"role\":\"admin\",\"createdAt\":\"2026-02-13T22:57:57.694Z\"},{\"id\":\"affeccd6-bd1e-4c8a-9e86-c239efa7786f\",\"username\":\"Ubiquiti17\",\"password\":\"$2a$10$cLlsYAUnf6kjIEh3KcQKxeeRN.CU3v35hh0SFM914MAIwBdPsXHwS\",\"name\":\"Ubiquiti\",\"email\":\"ubiquiti@gmail.com\",\"role\":\"admin-ruangan\",\"createdAt\":\"2026-02-15T01:35:12.410Z\"}]');

-- --------------------------------------------------------

--
-- Struktur dari tabel `communications`
--

CREATE TABLE `communications` (
  `id` varchar(64) NOT NULL,
  `fromUserId` varchar(64) DEFAULT NULL,
  `toUserId` varchar(64) DEFAULT NULL,
  `channel` enum('inbox','broadcast') NOT NULL DEFAULT 'inbox',
  `subject` varchar(256) DEFAULT NULL,
  `body` text DEFAULT NULL,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `readFlag` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `doctors`
--

CREATE TABLE `doctors` (
  `id` varchar(64) NOT NULL,
  `name` varchar(128) NOT NULL,
  `specialization` varchar(128) NOT NULL,
  `phone` varchar(32) NOT NULL,
  `email` varchar(128) NOT NULL,
  `status` enum('Aktif','Tidak Aktif') NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `doctors`
--

INSERT INTO `doctors` (`id`, `name`, `specialization`, `phone`, `email`, `status`, `createdAt`) VALUES
('doctor-1', 'Dr. Ahmad Setiawan, Sp.PD', 'Penyakit Dalam', '081234567890', 'dr.ahmad@kliniksehat.com', 'Aktif', '2026-02-11 11:14:57'),
('doctor-2', 'Dr. Dewi Kartika, Sp.A', 'Anak', '081234567891', 'dr.dewi@kliniksehat.com', 'Aktif', '2026-02-11 11:14:57');

-- --------------------------------------------------------

--
-- Struktur dari tabel `doctor_schedules`
--

CREATE TABLE `doctor_schedules` (
  `id` varchar(64) NOT NULL,
  `doctorId` varchar(64) NOT NULL,
  `day` varchar(16) NOT NULL,
  `startTime` time NOT NULL,
  `endTime` time NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `doctor_schedules`
--

INSERT INTO `doctor_schedules` (`id`, `doctorId`, `day`, `startTime`, `endTime`) VALUES
('doctor-1-Jumat-08:00', 'doctor-1', 'Jumat', '08:00:00', '12:00:00'),
('doctor-1-Rabu-08:00', 'doctor-1', 'Rabu', '08:00:00', '12:00:00'),
('doctor-1-Senin-08:00', 'doctor-1', 'Senin', '08:00:00', '12:00:00'),
('doctor-2-Kamis-09:00', 'doctor-2', 'Kamis', '09:00:00', '14:00:00'),
('doctor-2-Sabtu-09:00', 'doctor-2', 'Sabtu', '09:00:00', '12:00:00'),
('doctor-2-Selasa-09:00', 'doctor-2', 'Selasa', '09:00:00', '14:00:00');

-- --------------------------------------------------------

--
-- Struktur dari tabel `doctor_visit_notes`
--

CREATE TABLE `doctor_visit_notes` (
  `id` varchar(64) NOT NULL,
  `admissionId` varchar(64) NOT NULL,
  `doctorId` varchar(64) NOT NULL,
  `visitAt` datetime NOT NULL,
  `notes` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `documents`
--

CREATE TABLE `documents` (
  `id` varchar(64) NOT NULL,
  `title` varchar(256) NOT NULL,
  `category` enum('laporan-barang-masuk','berita-surat-masuk','komunikasi-antar-unit','lainnya') NOT NULL,
  `description` text DEFAULT NULL,
  `filename` varchar(255) NOT NULL,
  `originalName` varchar(255) NOT NULL,
  `mimeType` varchar(128) NOT NULL,
  `size` bigint(20) NOT NULL,
  `uploadedAt` datetime NOT NULL,
  `uploader` varchar(128) DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp(),
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `inpatient_admissions`
--

CREATE TABLE `inpatient_admissions` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) NOT NULL,
  `bedId` varchar(64) DEFAULT NULL,
  `admittedAt` datetime NOT NULL,
  `dischargedAt` datetime DEFAULT NULL,
  `attendingDoctorId` varchar(64) DEFAULT NULL,
  `reason` text DEFAULT NULL,
  `status` enum('Dirawat','Pulang','Dirujuk','Meninggal') NOT NULL DEFAULT 'Dirawat',
  `notes` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp(),
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `insurance_bridge_members`
--

CREATE TABLE `insurance_bridge_members` (
  `id` varchar(64) NOT NULL,
  `insuranceProfileId` varchar(64) NOT NULL,
  `patientId` varchar(64) NOT NULL,
  `memberNumber` varchar(128) DEFAULT NULL,
  `holderName` varchar(128) DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `insurance_profiles`
--

CREATE TABLE `insurance_profiles` (
  `id` varchar(64) NOT NULL,
  `providerCode` varchar(64) DEFAULT NULL,
  `providerName` varchar(128) NOT NULL,
  `address` text DEFAULT NULL,
  `contact` varchar(128) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp(),
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `lab_results`
--

CREATE TABLE `lab_results` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) NOT NULL,
  `testName` varchar(128) NOT NULL,
  `resultValue` varchar(128) NOT NULL,
  `unit` varchar(32) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `performedAt` datetime NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `lab_results`
--

INSERT INTO `lab_results` (`id`, `patientId`, `testName`, `resultValue`, `unit`, `notes`, `performedAt`, `createdAt`) VALUES
('lab-1', 'patient-1', 'Complete Blood Count', 'Normal', NULL, NULL, '2026-02-11 11:14:57', '2026-02-11 11:14:57');

-- --------------------------------------------------------

--
-- Struktur dari tabel `medical_equipments`
--

CREATE TABLE `medical_equipments` (
  `id` varchar(64) NOT NULL,
  `code` varchar(32) NOT NULL,
  `name` varchar(128) NOT NULL,
  `category` enum('Diagnostik','Terapeutik','Bedah','Sterilisasi','Monitoring','Lainnya') NOT NULL,
  `brand` varchar(128) NOT NULL,
  `model` varchar(128) NOT NULL,
  `quantity` int(11) NOT NULL,
  `condition` enum('Baik','Perlu Perbaikan','Rusak') NOT NULL,
  `location` varchar(128) NOT NULL,
  `purchaseDate` date NOT NULL,
  `lastMaintenanceDate` date DEFAULT NULL,
  `nextMaintenanceDate` date DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `status` enum('Tersedia','Digunakan','Dalam Perawatan','Tidak Aktif') NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp(),
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `medical_equipments`
--

INSERT INTO `medical_equipments` (`id`, `code`, `name`, `category`, `brand`, `model`, `quantity`, `condition`, `location`, `purchaseDate`, `lastMaintenanceDate`, `nextMaintenanceDate`, `notes`, `status`, `createdAt`, `updatedAt`) VALUES
('equip-1', 'ALT001', 'Stetoskop', 'Diagnostik', 'Littmann', 'Classic III', 5, 'Baik', 'Ruang Periksa 1', '2024-01-15', '2025-06-01', '2026-06-01', NULL, 'Tersedia', '2026-02-11 11:14:57', '2026-02-11 11:14:57'),
('equip-2', 'ALT002', 'Tensimeter Digital', 'Diagnostik', 'Omron', 'HEM-7156', 3, 'Baik', 'Ruang Periksa 1', '2024-03-20', '2025-03-20', '2026-03-20', NULL, 'Tersedia', '2026-02-11 11:14:57', '2026-02-11 11:14:57');

-- --------------------------------------------------------

--
-- Struktur dari tabel `medical_records`
--

CREATE TABLE `medical_records` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) NOT NULL,
  `appointmentId` varchar(64) DEFAULT NULL,
  `doctorId` varchar(64) NOT NULL,
  `doctorName` varchar(128) NOT NULL,
  `date` date NOT NULL,
  `diagnosis` text NOT NULL,
  `symptoms` text NOT NULL,
  `treatment` text NOT NULL,
  `notes` text DEFAULT NULL,
  `prescription` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`prescription`)),
  `equipmentsUsed` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`equipmentsUsed`)),
  `vitalSigns` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`vitalSigns`)),
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `medical_records`
--

INSERT INTO `medical_records` (`id`, `patientId`, `appointmentId`, `doctorId`, `doctorName`, `date`, `diagnosis`, `symptoms`, `treatment`, `notes`, `prescription`, `equipmentsUsed`, `vitalSigns`, `createdAt`) VALUES
('record-1', 'patient-1', 'appointment-1', 'doctor-1', 'Dr. Ahmad Setiawan, Sp.PD', '2026-02-11', 'Demam ringan', 'Demam, sakit kepala, badan panas', 'Istirahat, minum larutan oralit, dan kontrol kembali 3 hari', 'Perlu pantau suhu setiap 6 jam', '[{\"medicineId\":\"med-1\",\"medicineName\":\"Paracetamol 500mg\",\"dosage\":\"1 tablet\",\"frequency\":\"3x sehari\",\"duration\":\"3 hari\",\"quantity\":6}]', '[{\"equipmentId\":\"equip-1\",\"equipmentName\":\"Stetoskop\",\"usageNotes\":\"Pemeriksaan paru-paru\"}]', '{\"bloodPressure\":\"120/80\",\"heartRate\":\"88\",\"temperature\":\"37.8\",\"respiratoryRate\":\"18\"}', '2026-02-11 11:14:57');

-- --------------------------------------------------------

--
-- Struktur dari tabel `medical_record_equipments`
--

CREATE TABLE `medical_record_equipments` (
  `id` varchar(64) NOT NULL,
  `medicalRecordId` varchar(64) NOT NULL,
  `equipmentId` varchar(64) NOT NULL,
  `equipmentName` varchar(128) NOT NULL,
  `usageNotes` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `medical_record_equipments`
--

INSERT INTO `medical_record_equipments` (`id`, `medicalRecordId`, `equipmentId`, `equipmentName`, `usageNotes`) VALUES
('record-1-equip-1', 'record-1', 'equip-1', 'Stetoskop', 'Pemeriksaan paru-paru');

-- --------------------------------------------------------

--
-- Struktur dari tabel `medicines`
--

CREATE TABLE `medicines` (
  `id` varchar(64) NOT NULL,
  `code` varchar(32) NOT NULL,
  `name` varchar(128) NOT NULL,
  `genericName` varchar(128) NOT NULL,
  `category` enum('Obat Bebas','Obat Bebas Terbatas','Obat Keras','Obat Narkotika') NOT NULL,
  `form` enum('Tablet','Kapsul','Sirup','Injeksi','Salep','Tetes','Inhaler') NOT NULL,
  `unit` varchar(32) NOT NULL,
  `stock` int(11) NOT NULL,
  `minStock` int(11) NOT NULL,
  `price` decimal(14,2) NOT NULL,
  `manufacturer` varchar(128) NOT NULL,
  `expiryDate` date NOT NULL,
  `description` text DEFAULT NULL,
  `status` enum('Tersedia','Stok Rendah','Habis') NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp(),
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `medicines`
--

INSERT INTO `medicines` (`id`, `code`, `name`, `genericName`, `category`, `form`, `unit`, `stock`, `minStock`, `price`, `manufacturer`, `expiryDate`, `description`, `status`, `createdAt`, `updatedAt`) VALUES
('med-1', 'OBT001', 'Paracetamol 500mg', 'Paracetamol', 'Obat Bebas', 'Tablet', 'Strip (10 tablet)', 150, 50, 5000.00, 'Kimia Farma', '2027-12-31', NULL, 'Tersedia', '2026-02-11 11:14:57', '2026-02-11 11:14:57'),
('med-2', 'OBT002', 'Amoxicillin 500mg', 'Amoxicillin', 'Obat Keras', 'Kapsul', 'Strip (10 kapsul)', 80, 30, 15000.00, 'Sanbe Farma', '2026-06-30', NULL, 'Tersedia', '2026-02-11 11:14:57', '2026-02-11 11:14:57');

-- --------------------------------------------------------

--
-- Struktur dari tabel `password_reset_requests`
--

CREATE TABLE `password_reset_requests` (
  `id` varchar(64) NOT NULL,
  `userId` varchar(64) NOT NULL,
  `email` varchar(128) NOT NULL,
  `token` varchar(128) NOT NULL,
  `expiresAt` datetime NOT NULL,
  `used` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `patients`
--

CREATE TABLE `patients` (
  `id` varchar(64) NOT NULL,
  `noRM` varchar(32) NOT NULL,
  `nik` varchar(32) NOT NULL,
  `name` varchar(128) NOT NULL,
  `birthDate` date NOT NULL,
  `gender` enum('Laki-laki','Perempuan') NOT NULL,
  `address` text NOT NULL,
  `phone` varchar(32) NOT NULL,
  `email` varchar(128) DEFAULT NULL,
  `bloodType` enum('A','B','AB','O','') DEFAULT NULL,
  `allergies` text DEFAULT NULL,
  `emergencyContact` varchar(128) DEFAULT NULL,
  `emergencyPhone` varchar(32) DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp(),
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `patients`
--

INSERT INTO `patients` (`id`, `noRM`, `nik`, `name`, `birthDate`, `gender`, `address`, `phone`, `email`, `bloodType`, `allergies`, `emergencyContact`, `emergencyPhone`, `createdAt`, `updatedAt`) VALUES
('patient-1', 'RM2407001', '3274012201010001', 'Rina Aditya', '1990-07-12', 'Perempuan', 'Jl. Melati No. 45, Tebet, Jakarta Selatan', '081212121212', 'rina.aditya@example.com', 'A', 'Alergi seafood', NULL, NULL, '2026-02-11 11:14:57', '2026-02-11 11:14:57'),
('patient-2', 'RM2407002', '3274012201020002', 'Agus Pratama', '1985-11-02', 'Laki-laki', 'Jl. Bambu Apus No. 9, Pondok Gede', '081298765432', 'agus.pratama@example.com', 'O', NULL, NULL, NULL, '2026-02-11 11:14:57', '2026-02-11 11:14:57');

-- --------------------------------------------------------

--
-- Struktur dari tabel `patient_notifications`
--

CREATE TABLE `patient_notifications` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) NOT NULL,
  `title` varchar(256) NOT NULL,
  `message` text NOT NULL,
  `readFlag` tinyint(1) NOT NULL DEFAULT 0,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `payment_records`
--

CREATE TABLE `payment_records` (
  `id` varchar(64) NOT NULL,
  `medicalRecordId` varchar(64) NOT NULL,
  `patientId` varchar(64) NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `method` enum('tunai','transfer-himbara','qris','asuransi-swasta','asuransi-bumn','asuransi-syariah','bpjs') NOT NULL,
  `notes` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp(),
  `paidAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `payment_records`
--

INSERT INTO `payment_records` (`id`, `medicalRecordId`, `patientId`, `amount`, `method`, `notes`, `createdAt`, `paidAt`) VALUES
('payment-1', 'record-1', 'patient-1', 125000.00, 'tunai', 'Pembayaran di loket', '2026-02-11 11:14:57', '2026-02-11 11:14:57');

-- --------------------------------------------------------

--
-- Struktur dari tabel `pharmacy_requests`
--

CREATE TABLE `pharmacy_requests` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) DEFAULT NULL,
  `medicalRecordId` varchar(64) DEFAULT NULL,
  `requestedBy` varchar(64) DEFAULT NULL,
  `items` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`items`)),
  `status` enum('requested','processing','fulfilled','cancelled') NOT NULL DEFAULT 'requested',
  `requestedAt` datetime NOT NULL DEFAULT current_timestamp(),
  `fulfilledAt` datetime DEFAULT NULL,
  `notes` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `prescriptions`
--

CREATE TABLE `prescriptions` (
  `id` varchar(64) NOT NULL,
  `medicalRecordId` varchar(64) NOT NULL,
  `medicineId` varchar(64) NOT NULL,
  `medicineName` varchar(128) NOT NULL,
  `dosage` varchar(128) NOT NULL,
  `frequency` varchar(128) NOT NULL,
  `duration` varchar(128) NOT NULL,
  `quantity` int(11) NOT NULL,
  `notes` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `prescriptions`
--

INSERT INTO `prescriptions` (`id`, `medicalRecordId`, `medicineId`, `medicineName`, `dosage`, `frequency`, `duration`, `quantity`, `notes`) VALUES
('record-1-med-1', 'record-1', 'med-1', 'Paracetamol 500mg', '1 tablet', '3x sehari', '3 hari', 6, NULL);

-- --------------------------------------------------------

--
-- Struktur dari tabel `satisfaction_surveys`
--

CREATE TABLE `satisfaction_surveys` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) DEFAULT NULL,
  `appointmentId` varchar(64) DEFAULT NULL,
  `rating` tinyint(4) NOT NULL,
  `comments` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `services`
--

CREATE TABLE `services` (
  `id` varchar(64) NOT NULL,
  `name` varchar(128) NOT NULL,
  `category` enum('Konsultasi','Pemeriksaan','Tindakan','Laboratorium') NOT NULL,
  `price` decimal(14,2) NOT NULL,
  `duration` int(11) NOT NULL,
  `description` text NOT NULL,
  `status` enum('Aktif','Tidak Aktif') NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `services`
--

INSERT INTO `services` (`id`, `name`, `category`, `price`, `duration`, `description`, `status`) VALUES
('service-1', 'Konsultasi Umum', 'Konsultasi', 75000.00, 15, 'Konsultasi dengan dokter umum', 'Aktif'),
('service-2', 'Pemeriksaan Darah Lengkap', 'Laboratorium', 250000.00, 30, 'Pemeriksaan darah lengkap termasuk hemoglobin, leukosit, trombosit', 'Aktif'),
('service-3', 'Suntik Vitamin', 'Tindakan', 100000.00, 15, 'Injeksi vitamin untuk meningkatkan daya tahan tubuh', 'Aktif');

-- --------------------------------------------------------

--
-- Struktur dari tabel `users`
--

CREATE TABLE `users` (
  `id` varchar(64) NOT NULL,
  `username` varchar(64) NOT NULL,
  `name` varchar(128) NOT NULL,
  `email` varchar(128) NOT NULL,
  `role` enum('admin','admin-ruangan','dokter','bidan','perawat','apoteker','analis-lab','resepsionis','pasien') NOT NULL,
  `password` varchar(255) NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `users`
--

INSERT INTO `users` (`id`, `username`, `name`, `email`, `role`, `password`, `createdAt`) VALUES
('a0e63cce-2387-496d-9d98-7e09e653a815', 'abdillahs17', 'Fikri Abdillah S', 'abdh@gmail.com', 'admin', '$2a$10$GiN4.LVdxYaOpsrYDcNZHe17DhGkBWJkOsSMDLAfVzlLzbH6Cdr.q', '2026-02-13 22:57:57'),
('affeccd6-bd1e-4c8a-9e86-c239efa7786f', 'Ubiquiti17', 'Ubiquiti', 'ubiquiti@gmail.com', 'admin-ruangan', '$2a$10$cLlsYAUnf6kjIEh3KcQKxeeRN.CU3v35hh0SFM914MAIwBdPsXHwS', '2026-02-15 01:35:12');

-- --------------------------------------------------------

--
-- Struktur dari tabel `vital_signs`
--

CREATE TABLE `vital_signs` (
  `medicalRecordId` varchar(64) NOT NULL,
  `bloodPressure` varchar(32) DEFAULT NULL,
  `heartRate` varchar(32) DEFAULT NULL,
  `temperature` varchar(32) DEFAULT NULL,
  `weight` varchar(32) DEFAULT NULL,
  `height` varchar(32) DEFAULT NULL,
  `respiratoryRate` varchar(32) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Indexes for dumped tables
--

--
-- Indeks untuk tabel `appointments`
--
ALTER TABLE `appointments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_appointments_queue_per_day` (`date`,`queueNumber`),
  ADD KEY `fk_appointments_patient` (`patientId`),
  ADD KEY `fk_appointments_doctor` (`doctorId`),
  ADD KEY `fk_appointments_service` (`serviceId`);

--
-- Indeks untuk tabel `appointment_services`
--
ALTER TABLE `appointment_services`
  ADD PRIMARY KEY (`appointmentId`,`serviceId`),
  ADD KEY `fk_appt_services_service` (`serviceId`);

--
-- Indeks untuk tabel `beds`
--
ALTER TABLE `beds`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`),
  ADD KEY `fk_beds_patient` (`currentPatientId`),
  ADD KEY `idx_beds_ward` (`ward`);

--
-- Indeks untuk tabel `clinic_settings`
--
ALTER TABLE `clinic_settings`
  ADD PRIMARY KEY (`id`);

--
-- Indeks untuk tabel `collections`
--
ALTER TABLE `collections`
  ADD PRIMARY KEY (`name`);

--
-- Indeks untuk tabel `communications`
--
ALTER TABLE `communications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_comm_from` (`fromUserId`),
  ADD KEY `fk_comm_to` (`toUserId`);

--
-- Indeks untuk tabel `doctors`
--
ALTER TABLE `doctors`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_doctors_specialization` (`specialization`);

--
-- Indeks untuk tabel `doctor_schedules`
--
ALTER TABLE `doctor_schedules`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_doctor_id` (`doctorId`);

--
-- Indeks untuk tabel `doctor_visit_notes`
--
ALTER TABLE `doctor_visit_notes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_dvn_admission` (`admissionId`),
  ADD KEY `fk_dvn_doctor` (`doctorId`);

--
-- Indeks untuk tabel `documents`
--
ALTER TABLE `documents`
  ADD PRIMARY KEY (`id`);

--
-- Indeks untuk tabel `inpatient_admissions`
--
ALTER TABLE `inpatient_admissions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_inpatient_doctor` (`attendingDoctorId`),
  ADD KEY `idx_inpatient_patient` (`patientId`),
  ADD KEY `idx_inpatient_bed` (`bedId`);

--
-- Indeks untuk tabel `insurance_bridge_members`
--
ALTER TABLE `insurance_bridge_members`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_ibm_profile` (`insuranceProfileId`),
  ADD KEY `idx_ibm_patient` (`patientId`);

--
-- Indeks untuk tabel `insurance_profiles`
--
ALTER TABLE `insurance_profiles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `providerCode` (`providerCode`);

--
-- Indeks untuk tabel `lab_results`
--
ALTER TABLE `lab_results`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_lab_results_patient` (`patientId`);

--
-- Indeks untuk tabel `medical_equipments`
--
ALTER TABLE `medical_equipments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indeks untuk tabel `medical_records`
--
ALTER TABLE `medical_records`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_medical_records_patient` (`patientId`),
  ADD KEY `fk_medical_records_appointment` (`appointmentId`),
  ADD KEY `fk_medical_records_doctor` (`doctorId`);

--
-- Indeks untuk tabel `medical_record_equipments`
--
ALTER TABLE `medical_record_equipments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_medrec_equipment_medical_record` (`medicalRecordId`),
  ADD KEY `fk_medrec_equipment_equipment` (`equipmentId`);

--
-- Indeks untuk tabel `medicines`
--
ALTER TABLE `medicines`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indeks untuk tabel `password_reset_requests`
--
ALTER TABLE `password_reset_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token` (`token`),
  ADD KEY `fk_password_reset_user` (`userId`);

--
-- Indeks untuk tabel `patients`
--
ALTER TABLE `patients`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `noRM` (`noRM`),
  ADD UNIQUE KEY `nik` (`nik`),
  ADD KEY `idx_patients_nik` (`nik`),
  ADD KEY `idx_patients_no_rm` (`noRM`);

--
-- Indeks untuk tabel `patient_notifications`
--
ALTER TABLE `patient_notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_notifications_patient` (`patientId`);

--
-- Indeks untuk tabel `payment_records`
--
ALTER TABLE `payment_records`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_payment_medical_record` (`medicalRecordId`),
  ADD KEY `fk_payment_patient` (`patientId`);

--
-- Indeks untuk tabel `pharmacy_requests`
--
ALTER TABLE `pharmacy_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_pharmacy_patient` (`patientId`),
  ADD KEY `fk_pharmacy_medrec` (`medicalRecordId`);

--
-- Indeks untuk tabel `prescriptions`
--
ALTER TABLE `prescriptions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_prescriptions_medical_record` (`medicalRecordId`),
  ADD KEY `fk_prescriptions_medicine` (`medicineId`);

--
-- Indeks untuk tabel `satisfaction_surveys`
--
ALTER TABLE `satisfaction_surveys`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_survey_patient` (`patientId`),
  ADD KEY `fk_survey_appointment` (`appointmentId`);

--
-- Indeks untuk tabel `services`
--
ALTER TABLE `services`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indeks untuk tabel `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_users_username` (`username`),
  ADD KEY `idx_users_email` (`email`);

--
-- Indeks untuk tabel `vital_signs`
--
ALTER TABLE `vital_signs`
  ADD PRIMARY KEY (`medicalRecordId`);

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `appointments`
--
ALTER TABLE `appointments`
  ADD CONSTRAINT `fk_appointments_doctor` FOREIGN KEY (`doctorId`) REFERENCES `doctors` (`id`),
  ADD CONSTRAINT `fk_appointments_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`),
  ADD CONSTRAINT `fk_appointments_service` FOREIGN KEY (`serviceId`) REFERENCES `services` (`id`);

--
-- Ketidakleluasaan untuk tabel `appointment_services`
--
ALTER TABLE `appointment_services`
  ADD CONSTRAINT `fk_appt_services_appointment` FOREIGN KEY (`appointmentId`) REFERENCES `appointments` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_appt_services_service` FOREIGN KEY (`serviceId`) REFERENCES `services` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `beds`
--
ALTER TABLE `beds`
  ADD CONSTRAINT `fk_beds_patient` FOREIGN KEY (`currentPatientId`) REFERENCES `patients` (`id`) ON DELETE SET NULL;

--
-- Ketidakleluasaan untuk tabel `communications`
--
ALTER TABLE `communications`
  ADD CONSTRAINT `fk_comm_from` FOREIGN KEY (`fromUserId`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_comm_to` FOREIGN KEY (`toUserId`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Ketidakleluasaan untuk tabel `doctor_schedules`
--
ALTER TABLE `doctor_schedules`
  ADD CONSTRAINT `fk_doctor_schedules_doctor` FOREIGN KEY (`doctorId`) REFERENCES `doctors` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `doctor_visit_notes`
--
ALTER TABLE `doctor_visit_notes`
  ADD CONSTRAINT `fk_dvn_admission` FOREIGN KEY (`admissionId`) REFERENCES `inpatient_admissions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_dvn_doctor` FOREIGN KEY (`doctorId`) REFERENCES `doctors` (`id`);

--
-- Ketidakleluasaan untuk tabel `inpatient_admissions`
--
ALTER TABLE `inpatient_admissions`
  ADD CONSTRAINT `fk_inpatient_bed` FOREIGN KEY (`bedId`) REFERENCES `beds` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_inpatient_doctor` FOREIGN KEY (`attendingDoctorId`) REFERENCES `doctors` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_inpatient_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`);

--
-- Ketidakleluasaan untuk tabel `insurance_bridge_members`
--
ALTER TABLE `insurance_bridge_members`
  ADD CONSTRAINT `fk_ibm_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_ibm_profile` FOREIGN KEY (`insuranceProfileId`) REFERENCES `insurance_profiles` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `lab_results`
--
ALTER TABLE `lab_results`
  ADD CONSTRAINT `fk_lab_results_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`);

--
-- Ketidakleluasaan untuk tabel `medical_records`
--
ALTER TABLE `medical_records`
  ADD CONSTRAINT `fk_medical_records_appointment` FOREIGN KEY (`appointmentId`) REFERENCES `appointments` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_medical_records_doctor` FOREIGN KEY (`doctorId`) REFERENCES `doctors` (`id`),
  ADD CONSTRAINT `fk_medical_records_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`);

--
-- Ketidakleluasaan untuk tabel `medical_record_equipments`
--
ALTER TABLE `medical_record_equipments`
  ADD CONSTRAINT `fk_medrec_equipment_equipment` FOREIGN KEY (`equipmentId`) REFERENCES `medical_equipments` (`id`),
  ADD CONSTRAINT `fk_medrec_equipment_medical_record` FOREIGN KEY (`medicalRecordId`) REFERENCES `medical_records` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `password_reset_requests`
--
ALTER TABLE `password_reset_requests`
  ADD CONSTRAINT `fk_password_reset_user` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `patient_notifications`
--
ALTER TABLE `patient_notifications`
  ADD CONSTRAINT `fk_notifications_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `payment_records`
--
ALTER TABLE `payment_records`
  ADD CONSTRAINT `fk_payment_medical_record` FOREIGN KEY (`medicalRecordId`) REFERENCES `medical_records` (`id`),
  ADD CONSTRAINT `fk_payment_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`);

--
-- Ketidakleluasaan untuk tabel `pharmacy_requests`
--
ALTER TABLE `pharmacy_requests`
  ADD CONSTRAINT `fk_pharmacy_medrec` FOREIGN KEY (`medicalRecordId`) REFERENCES `medical_records` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_pharmacy_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`) ON DELETE SET NULL;

--
-- Ketidakleluasaan untuk tabel `prescriptions`
--
ALTER TABLE `prescriptions`
  ADD CONSTRAINT `fk_prescriptions_medical_record` FOREIGN KEY (`medicalRecordId`) REFERENCES `medical_records` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_prescriptions_medicine` FOREIGN KEY (`medicineId`) REFERENCES `medicines` (`id`);

--
-- Ketidakleluasaan untuk tabel `satisfaction_surveys`
--
ALTER TABLE `satisfaction_surveys`
  ADD CONSTRAINT `fk_survey_appointment` FOREIGN KEY (`appointmentId`) REFERENCES `appointments` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_survey_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`) ON DELETE SET NULL;

--
-- Ketidakleluasaan untuk tabel `vital_signs`
--
ALTER TABLE `vital_signs`
  ADD CONSTRAINT `fk_vital_signs_record` FOREIGN KEY (`medicalRecordId`) REFERENCES `medical_records` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
