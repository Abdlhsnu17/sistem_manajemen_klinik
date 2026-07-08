-- phpMyAdmin SQL Dump
--
-- Database: `sistem_klinik`
--

CREATE DATABASE IF NOT EXISTS `sistem_klinik` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `sistem_klinik`;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `vital_signs`;
DROP TABLE IF EXISTS `prescriptions`;
DROP TABLE IF EXISTS `pharmacy_requests`;
DROP TABLE IF EXISTS `payment_records`;
DROP TABLE IF EXISTS `billing_records`;
DROP TABLE IF EXISTS `patient_notifications`;
DROP TABLE IF EXISTS `satisfaction_surveys`;
DROP TABLE IF EXISTS `medical_record_equipments`;
DROP TABLE IF EXISTS `lab_results`;
DROP TABLE IF EXISTS `lab_orders`;
DROP TABLE IF EXISTS `medical_records`;
DROP TABLE IF EXISTS `appointment_services`;
DROP TABLE IF EXISTS `appointments`;
DROP TABLE IF EXISTS `doctor_visit_notes`;
DROP TABLE IF EXISTS `inpatient_admissions`;
DROP TABLE IF EXISTS `beds`;
DROP TABLE IF EXISTS `insurance_bridge_members`;
DROP TABLE IF EXISTS `insurance_profiles`;
DROP TABLE IF EXISTS `doctor_schedules`;
DROP TABLE IF EXISTS `doctors`;
DROP TABLE IF EXISTS `medical_equipments`;
DROP TABLE IF EXISTS `medicines`;
DROP TABLE IF EXISTS `services`;
DROP TABLE IF EXISTS `communications`;
DROP TABLE IF EXISTS `password_reset_requests`;
DROP TABLE IF EXISTS `patients`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `documents`;
DROP TABLE IF EXISTS `clinic_settings`;
DROP TABLE IF EXISTS `audit_logs`;
DROP TABLE IF EXISTS `collections`;

SET FOREIGN_KEY_CHECKS = 1;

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
  `date` date NOT NULL,
  `time` time NOT NULL,
  `status` enum('Menunggu','Dipanggil','Diperiksa','Selesai','Batal') NOT NULL,
  `queueNumber` int(11) NOT NULL,
  `notes` text DEFAULT NULL,
  `triage` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`triage`)),
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `appointment_services`
--

CREATE TABLE `appointment_services` (
  `appointmentId` varchar(64) NOT NULL,
  `serviceId` varchar(64) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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
-- Struktur dari tabel `billing_records`
--

CREATE TABLE `billing_records` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) NOT NULL,
  `appointmentId` varchar(64) DEFAULT NULL,
  `medicalRecordId` varchar(64) DEFAULT NULL,
  `items` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`items`)),
  `totalAmount` decimal(14,2) NOT NULL,
  `paidAmount` decimal(14,2) NOT NULL DEFAULT 0.00,
  `status` enum('unpaid','partially_paid','paid','void') NOT NULL DEFAULT 'unpaid',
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

-- --------------------------------------------------------

--
-- Struktur dari tabel `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` varchar(64) NOT NULL,
  `collection` varchar(100) NOT NULL,
  `itemId` varchar(64) NOT NULL,
  `action` enum('create','update','delete','lock','status-change') NOT NULL,
  `userId` varchar(64) DEFAULT NULL,
  `username` varchar(64) DEFAULT NULL,
  `role` varchar(64) DEFAULT NULL,
  `beforeSnapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`beforeSnapshot`)),
  `afterSnapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`afterSnapshot`)),
  `reason` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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
  `patientId` varchar(64) DEFAULT NULL,
  `medicalRecordId` varchar(64) DEFAULT NULL,
  `labOrderId` varchar(64) DEFAULT NULL,
  `insuranceClaimId` varchar(64) DEFAULT NULL,
  `uploadedAt` datetime NOT NULL DEFAULT current_timestamp(),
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
-- Struktur dari tabel `lab_orders`
--

CREATE TABLE `lab_orders` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) NOT NULL,
  `patientName` varchar(128) NOT NULL,
  `medicalRecordId` varchar(64) NOT NULL,
  `doctorId` varchar(64) NOT NULL,
  `doctorName` varchar(128) NOT NULL,
  `tests` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`tests`)),
  `priority` enum('routine','urgent') NOT NULL DEFAULT 'routine',
  `status` enum('requested','sample_taken','processing','completed','reviewed','cancelled') NOT NULL DEFAULT 'requested',
  `notes` text DEFAULT NULL,
  `reviewedAt` datetime DEFAULT NULL,
  `reviewedByDoctorId` varchar(64) DEFAULT NULL,
  `reviewedByDoctorName` varchar(128) DEFAULT NULL,
  `requestedAt` datetime NOT NULL DEFAULT current_timestamp(),
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `lab_results`
--

CREATE TABLE `lab_results` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) NOT NULL,
  `labOrderId` varchar(64) DEFAULT NULL,
  `testName` varchar(128) NOT NULL,
  `resultValue` varchar(128) NOT NULL,
  `unit` varchar(32) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `reviewedAt` datetime DEFAULT NULL,
  `reviewedByDoctorId` varchar(64) DEFAULT NULL,
  `reviewedByDoctorName` varchar(128) DEFAULT NULL,
  `performedAt` datetime NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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
  `clinicalDecision` varchar(64) DEFAULT NULL,
  `referralDestination` varchar(256) DEFAULT NULL,
  `observationNotes` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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

-- --------------------------------------------------------

--
-- Struktur dari tabel `medicines`
--

CREATE TABLE `medicines` (
  `id` varchar(64) NOT NULL,
  `code` varchar(32) NOT NULL,
  `name` varchar(128) NOT NULL,
  `genericName` varchar(128) DEFAULT NULL,
  `brandName` varchar(128) DEFAULT NULL,
  `category` varchar(128) NOT NULL,
  `form` varchar(64) NOT NULL DEFAULT 'Tablet',
  `strength` varchar(64) DEFAULT NULL,
  `unit` varchar(32) NOT NULL,
  `group` varchar(64) DEFAULT NULL,
  `stock` int(11) NOT NULL,
  `minStock` int(11) NOT NULL,
  `maxStock` int(11) DEFAULT NULL,
  `price` decimal(14,2) NOT NULL DEFAULT 0.00,
  `buyPrice` decimal(14,2) NOT NULL DEFAULT 0.00,
  `sellPrice` decimal(14,2) NOT NULL DEFAULT 0.00,
  `manufacturer` varchar(128) DEFAULT NULL,
  `supplier` varchar(128) DEFAULT NULL,
  `batchNumber` varchar(128) DEFAULT NULL,
  `expiryDate` date NOT NULL,
  `location` varchar(128) DEFAULT NULL,
  `barcode` varchar(128) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `status` enum('Tersedia','Stok Rendah','Habis') NOT NULL DEFAULT 'Tersedia',
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `requiresPrescription` tinyint(1) NOT NULL DEFAULT 0,
  `lastStockOpname` varchar(64) DEFAULT NULL,
  `stockOpnameNotes` text DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp(),
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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

-- --------------------------------------------------------

--
-- Struktur dari tabel `pharmacy_requests`
--

CREATE TABLE `pharmacy_requests` (
  `id` varchar(64) NOT NULL,
  `patientId` varchar(64) DEFAULT NULL,
  `patientName` varchar(128) DEFAULT NULL,
  `medicalRecordId` varchar(64) DEFAULT NULL,
  `requestedBy` varchar(64) DEFAULT NULL,
  `doctorId` varchar(64) DEFAULT NULL,
  `doctorName` varchar(128) DEFAULT NULL,
  `items` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`items`)),
  `prescription` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`prescription`)),
  `status` enum('requested','processing','fulfilled','cancelled','pending','verified','dispensed') NOT NULL DEFAULT 'requested',
  `verificationNotes` text DEFAULT NULL,
  `dispensingNotes` text DEFAULT NULL,
  `requestedAt` datetime NOT NULL DEFAULT current_timestamp(),
  `fulfilledAt` datetime DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `updatedAt` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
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
  `category` enum('Konsultasi','Pemeriksaan','Tindakan','Laboratorium','Radiologi') NOT NULL,
  `price` decimal(14,2) NOT NULL,
  `duration` int(11) NOT NULL,
  `description` text NOT NULL,
  `status` enum('Aktif','Tidak Aktif') NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `users`
--

CREATE TABLE `users` (
  `id` varchar(64) NOT NULL,
  `username` varchar(64) NOT NULL,
  `name` varchar(128) NOT NULL,
  `email` varchar(128) NOT NULL,
  `role` enum('super-admin','admin','admin-ruangan','dokter','bidan','perawat','apoteker','analis-lab','resepsionis','kasir','manajemen','pasien') NOT NULL,
  `password` varchar(255) NOT NULL,
  `avatarUrl` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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
  ADD KEY `fk_appointments_doctor` (`doctorId`);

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
-- Indeks untuk tabel `billing_records`
--
ALTER TABLE `billing_records`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_billing_patient` (`patientId`),
  ADD KEY `fk_billing_appointment` (`appointmentId`),
  ADD KEY `fk_billing_medical_record` (`medicalRecordId`);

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
  ADD CONSTRAINT `fk_appointments_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`);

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
-- Ketidakleluasaan untuk tabel `billing_records`
--
ALTER TABLE `billing_records`
  ADD CONSTRAINT `fk_billing_patient` FOREIGN KEY (`patientId`) REFERENCES `patients` (`id`),
  ADD CONSTRAINT `fk_billing_appointment` FOREIGN KEY (`appointmentId`) REFERENCES `appointments` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_billing_medical_record` FOREIGN KEY (`medicalRecordId`) REFERENCES `medical_records` (`id`) ON DELETE SET NULL;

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
