-- Dump struktur (tanpa data) yang di-generate dari database yang dibootstrap otomatis
-- oleh apps/backend/src/models/store.ts (initDataStore -> CREATE TABLE IF NOT EXISTS).
-- Disediakan sebagai REFERENSI/DOKUMENTASI struktur tabel saat ini.
-- Sumber kebenaran (source of truth) skema tetap store.ts, bukan file ini — backend
-- membuat tabelnya sendiri saat start, jadi file ini TIDAK WAJIB di-import untuk
-- instalasi baru. Regenerasi: mysqldump --no-data --skip-comments sistem_klinik
--
-- Tabel dikelompokkan mengikuti alur bisnis klinik:
--   1. Master data (pengguna, dokter, layanan, obat, alat, tempat tidur)
--   2. Pendaftaran & antrean pasien
--   3. Penanganan dokter / rekam medis
--   4. Farmasi & obat
--   5. Pemeriksaan penunjang: laboratorium
--   6. Pemeriksaan penunjang: radiologi (ronsen)
--   7. Rawat inap
--   8. Pembayaran, tagihan & asuransi
--   9. Lain-lain (notifikasi, dokumen, survei, audit, dsb.)
--
CREATE DATABASE IF NOT EXISTS `sistem_klinik` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `sistem_klinik`;


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

-- =====================================================================
-- 1. MASTER DATA
-- =====================================================================

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `username` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `email` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `role` enum('admin','dokter','bidan','perawat','teknis','umum') COLLATE utf8mb4_general_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `avatarUrl` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `clinic_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `clinic_settings` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `address` text COLLATE utf8mb4_general_ci NOT NULL,
  `phone` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `email` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `operationalHours` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `description` text COLLATE utf8mb4_general_ci,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `doctors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `doctors` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `specialization` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `phone` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `email` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `doctor_schedules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `doctor_schedules` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `doctorId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `day` varchar(16) COLLATE utf8mb4_general_ci NOT NULL,
  `startTime` time NOT NULL,
  `endTime` time NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `services` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `category` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `price` decimal(14,2) NOT NULL DEFAULT '0.00',
  `duration` int NOT NULL DEFAULT '0',
  `description` text COLLATE utf8mb4_general_ci,
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `medicines`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medicines` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `code` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `genericName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `brandName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `category` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `form` varchar(64) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Tablet',
  `strength` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `unit` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `group` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `stock` int NOT NULL DEFAULT '0',
  `minStock` int NOT NULL DEFAULT '0',
  `maxStock` int DEFAULT NULL,
  `price` decimal(14,2) NOT NULL DEFAULT '0.00',
  `buyPrice` decimal(14,2) NOT NULL DEFAULT '0.00',
  `sellPrice` decimal(14,2) NOT NULL DEFAULT '0.00',
  `manufacturer` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `supplier` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `batchNumber` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `expiryDate` date NOT NULL,
  `location` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `barcode` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `description` text COLLATE utf8mb4_general_ci,
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'Tersedia',
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `requiresPrescription` tinyint(1) NOT NULL DEFAULT '0',
  `lastStockOpname` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `stockOpnameNotes` text COLLATE utf8mb4_general_ci,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `medical_equipments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_equipments` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `code` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `category` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `brand` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `model` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `quantity` int NOT NULL DEFAULT '0',
  `condition` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `location` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `purchaseDate` date NOT NULL,
  `lastMaintenanceDate` date DEFAULT NULL,
  `nextMaintenanceDate` date DEFAULT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  `status` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `beds`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `beds` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `bedNumber` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `ward` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'available',
  `lastCleanedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `assignedPatientId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

-- =====================================================================
-- 2. PENDAFTARAN & ANTREAN PASIEN
-- =====================================================================

DROP TABLE IF EXISTS `patients`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `patients` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `noRM` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `nik` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `birthDate` date NOT NULL,
  `gender` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `address` text COLLATE utf8mb4_general_ci NOT NULL,
  `phone` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `email` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `bloodType` varchar(8) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `allergies` text COLLATE utf8mb4_general_ci,
  `emergencyContact` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `emergencyPhone` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `appointments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `appointments` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `doctorId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `doctorName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `serviceId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `serviceName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `date` date NOT NULL,
  `time` time NOT NULL,
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `queueNumber` int NOT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `appointment_services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `appointment_services` (
  `appointmentId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `serviceId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`appointmentId`,`serviceId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `appointment_triage`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `appointment_triage` (
  `appointmentId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `bloodPressure` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `heartRate` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `temperature` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `bloodGlucose` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `oxygenSaturation` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `weight` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `height` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `respiratoryRate` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `complaints` text COLLATE utf8mb4_general_ci,
  `notes` text COLLATE utf8mb4_general_ci,
  `nurseName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `recordedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`appointmentId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

-- =====================================================================
-- 3. PENANGANAN DOKTER / REKAM MEDIS
-- =====================================================================

DROP TABLE IF EXISTS `medical_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_records` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `appointmentId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `doctorId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `doctorName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `date` date NOT NULL,
  `diagnosis` text COLLATE utf8mb4_general_ci NOT NULL,
  `symptoms` text COLLATE utf8mb4_general_ci NOT NULL,
  `treatment` text COLLATE utf8mb4_general_ci NOT NULL,
  `soap` longtext COLLATE utf8mb4_general_ci,
  `diagnosisCodes` longtext COLLATE utf8mb4_general_ci,
  `procedureCodes` longtext COLLATE utf8mb4_general_ci,
  `clinicalHistory` longtext COLLATE utf8mb4_general_ci,
  `clinicalDecision` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `referralDestination` varchar(256) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `observationNotes` text COLLATE utf8mb4_general_ci,
  `status` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `lockedAt` datetime DEFAULT NULL,
  `lockedBy` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `vital_signs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vital_signs` (
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `bloodPressure` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `heartRate` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `temperature` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `bloodGlucose` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `oxygenSaturation` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `weight` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `height` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `respiratoryRate` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`medicalRecordId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `medical_record_equipments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medical_record_equipments` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `equipmentId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `equipmentName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `usageNotes` text COLLATE utf8mb4_general_ci,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `doctor_visit_notes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `doctor_visit_notes` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `admissionId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `doctorId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `doctorName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `date` datetime NOT NULL,
  `note` text COLLATE utf8mb4_general_ci NOT NULL,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `clinical_documents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `clinical_documents` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `type` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `title` varchar(160) COLLATE utf8mb4_general_ci NOT NULL,
  `content` longtext COLLATE utf8mb4_general_ci NOT NULL,
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'draft',
  `signedBy` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `signedAt` datetime DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

-- =====================================================================
-- 4. FARMASI & OBAT
-- =====================================================================

DROP TABLE IF EXISTS `prescriptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `prescriptions` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `medicineId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `medicineName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `dosage` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `frequency` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `duration` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `quantity` int NOT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `pharmacy_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pharmacy_requests` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `patientName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `requestedBy` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `doctorId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `doctorName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'requested',
  `verificationNotes` text COLLATE utf8mb4_general_ci,
  `dispensingNotes` text COLLATE utf8mb4_general_ci,
  `requestedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fulfilledAt` datetime DEFAULT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `pharmacy_request_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pharmacy_request_items` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `pharmacyRequestId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `medicineId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `medicineName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `dosage` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `frequency` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `duration` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `quantity` int NOT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `stock_movements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_movements` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `medicineId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `batchId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `quantityChange` int NOT NULL,
  `reason` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `referenceId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_stock_movements_medicineId` (`medicineId`),
  KEY `idx_stock_movements_batchId` (`batchId`),
  KEY `idx_stock_movements_createdAt` (`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Satu baris = satu batch obat yang diterima dari supplier, dengan nomor batch
-- dan tanggal kedaluwarsanya sendiri. `medicines.stock` tetap dipertahankan
-- sebagai total agregat (SUM dari `quantity` di sini) supaya modul lain yang
-- sudah membaca `medicines.stock` tidak perlu ikut berubah.
--
-- Penyerahan resep mengambil batch dengan `expiryDate` paling dekat lebih dulu
-- (FEFO), sehingga obat yang hampir kedaluwarsa tidak mengendap di rak.
--
DROP TABLE IF EXISTS `medicine_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medicine_batches` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `medicineId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `batchNumber` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `expiryDate` date NOT NULL,
  `quantity` int NOT NULL DEFAULT '0',
  `initialQuantity` int NOT NULL DEFAULT '0',
  `buyPrice` decimal(14,2) NOT NULL DEFAULT '0.00',
  `supplier` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  `receivedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_medicine_batches_medicineId` (`medicineId`),
  KEY `idx_medicine_batches_fefo` (`medicineId`,`expiryDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

-- =====================================================================
-- 5. PEMERIKSAAN PENUNJANG: LABORATORIUM (CEK LAB)
-- =====================================================================

DROP TABLE IF EXISTS `lab_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lab_orders` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `doctorId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `doctorName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `priority` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'routine',
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'requested',
  `notes` text COLLATE utf8mb4_general_ci,
  `reviewedAt` datetime DEFAULT NULL,
  `reviewedByDoctorId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `reviewedByDoctorName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `requestedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `lab_order_tests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lab_order_tests` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `labOrderId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `testName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `lab_results`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lab_results` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `labOrderId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `testName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `resultValue` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `unit` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  `reviewedAt` datetime DEFAULT NULL,
  `reviewedByDoctorId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `reviewedByDoctorName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `performedAt` datetime NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

-- =====================================================================
-- 6. PEMERIKSAAN PENUNJANG: RADIOLOGI (RONSEN)
-- =====================================================================

DROP TABLE IF EXISTS `radiology_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `radiology_orders` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `doctorId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `doctorName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `study` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `priority` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'routine',
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'requested',
  `indication` text COLLATE utf8mb4_general_ci,
  `findings` text COLLATE utf8mb4_general_ci,
  `impression` text COLLATE utf8mb4_general_ci,
  `reviewedAt` datetime DEFAULT NULL,
  `reviewedByDoctorId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `reviewedByDoctorName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `requestedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

-- =====================================================================
-- 7. RAWAT INAP
-- =====================================================================

DROP TABLE IF EXISTS `inpatient_admissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inpatient_admissions` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `bedId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `bedNumber` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `ward` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `admittedAt` datetime NOT NULL,
  `expectedDischarge` datetime DEFAULT NULL,
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'ongoing',
  `attendingDoctorId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `attendingDoctorName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  `dischargedAt` datetime DEFAULT NULL,
  `dischargeDisposition` varchar(32) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

-- =====================================================================
-- 8. PEMBAYARAN, TAGIHAN & ASURANSI
-- =====================================================================

DROP TABLE IF EXISTS `billing_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `billing_records` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientName` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `serviceCost` decimal(14,2) NOT NULL DEFAULT '0.00',
  `medicineCost` decimal(14,2) NOT NULL DEFAULT '0.00',
  `labCost` decimal(14,2) NOT NULL DEFAULT '0.00',
  `inpatientCost` decimal(14,2) NOT NULL DEFAULT '0.00',
  `equipmentCost` decimal(14,2) NOT NULL DEFAULT '0.00',
  `adminCost` decimal(14,2) NOT NULL DEFAULT '0.00',
  `discount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `insuranceCoverage` decimal(14,2) NOT NULL DEFAULT '0.00',
  `total` decimal(14,2) NOT NULL DEFAULT '0.00',
  `paidAmount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'draft',
  `notes` text COLLATE utf8mb4_general_ci,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `payment_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_records` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `amount` decimal(14,2) NOT NULL DEFAULT '0.00',
  `method` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `notes` text COLLATE utf8mb4_general_ci,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `paidAt` datetime NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `insurance_profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `insurance_profiles` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `provider` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `policyNumber` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `planName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `validUntil` date NOT NULL,
  `rateMultiplier` decimal(8,4) NOT NULL DEFAULT '1.0000',
  `coverageNotes` text COLLATE utf8mb4_general_ci,
  `lastVerifiedAt` datetime DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `insurance_bridge_members`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `insurance_bridge_members` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `participantNumber` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `name` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `facility` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `coverageLevel` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `lastClaimDate` date NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

-- =====================================================================
-- 9. LAIN-LAIN (NOTIFIKASI, DOKUMEN, SURVEI, AUDIT, DSB.)
-- =====================================================================

DROP TABLE IF EXISTS `password_reset_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_requests` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `userId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `email` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `token` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `expiresAt` datetime NOT NULL,
  `used` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `patient_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `patient_notifications` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `channel` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `message` text COLLATE utf8mb4_general_ci NOT NULL,
  `targetAt` datetime NOT NULL,
  `status` varchar(32) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'pending',
  `attempts` int NOT NULL DEFAULT '0',
  `sentAt` datetime DEFAULT NULL,
  `lastError` text COLLATE utf8mb4_general_ci,
  `providerMessageId` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `sourceType` varchar(32) COLLATE utf8mb4_general_ci DEFAULT 'manual',
  `sourceId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `satisfaction_surveys`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `satisfaction_surveys` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `patientName` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `rating` tinyint NOT NULL,
  `comments` text COLLATE utf8mb4_general_ci,
  `submittedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `documents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `documents` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `title` varchar(256) COLLATE utf8mb4_general_ci NOT NULL,
  `category` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `description` text COLLATE utf8mb4_general_ci,
  `filename` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `originalName` varchar(255) COLLATE utf8mb4_general_ci NOT NULL,
  `mimeType` varchar(128) COLLATE utf8mb4_general_ci NOT NULL,
  `size` bigint NOT NULL,
  `patientId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `medicalRecordId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `labOrderId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `insuranceClaimId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `uploadedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `uploader` varchar(128) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `id` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `collection` varchar(100) COLLATE utf8mb4_general_ci NOT NULL,
  `itemId` varchar(64) COLLATE utf8mb4_general_ci NOT NULL,
  `action` varchar(32) COLLATE utf8mb4_general_ci NOT NULL,
  `userId` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `username` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `role` varchar(64) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `beforeSnapshot` longtext COLLATE utf8mb4_general_ci,
  `afterSnapshot` longtext COLLATE utf8mb4_general_ci,
  `reason` text COLLATE utf8mb4_general_ci,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;
